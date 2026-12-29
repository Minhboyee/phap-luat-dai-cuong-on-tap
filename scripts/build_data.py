#!/usr/bin/env python3
"""Validate chapter question files and build assets/questions.js."""
from __future__ import annotations

import json
import sys
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
OUT = ROOT / "assets" / "questions.js"


def fail(message: str) -> None:
    print(f"ERROR: {message}", file=sys.stderr)
    sys.exit(1)


def main() -> None:
    meta = json.loads((DATA / "chapters.json").read_text(encoding="utf-8"))
    chapters = meta["chapters"]
    questions: list[dict] = []
    seen: set[str] = set()
    by_chapter: dict[int, list[dict]] = defaultdict(list)

    for chapter in chapters:
        path = DATA / f"bai-{chapter['id']}.json"
        if not path.exists():
            fail(f"missing {path}")
        items = json.loads(path.read_text(encoding="utf-8"))
        if not isinstance(items, list) or not items:
            fail(f"{path.name} must be a non-empty list")
        for index, q in enumerate(items, start=1):
            required = {"id", "chapter", "kind", "prompt", "options", "answer", "explanation"}
            missing = required - set(q)
            if missing:
                fail(f"{path.name} item {index}: missing {sorted(missing)}")
            if q["id"] in seen:
                fail(f"duplicate id {q['id']}")
            seen.add(q["id"])
            if q["chapter"] != chapter["id"]:
                fail(f"{q['id']} has chapter {q['chapter']} but is in bai-{chapter['id']}.json")
            if q["kind"] not in {"mcq", "tf"}:
                fail(f"{q['id']} has invalid kind {q['kind']}")
            options = q["options"]
            if not isinstance(options, list) or len(options) < 2:
                fail(f"{q['id']} needs at least two options")
            if q["kind"] == "tf" and options != ["Đúng", "Sai"]:
                fail(f"{q['id']} is tf and must use options ['Đúng', 'Sai']")
            if not isinstance(q["answer"], int) or not 0 <= q["answer"] < len(options):
                fail(f"{q['id']} has invalid answer index {q['answer']!r}")
            if len(set(options)) != len(options):
                fail(f"{q['id']} has duplicate options")
            for field in ("prompt", "explanation"):
                if not isinstance(q[field], str) or not q[field].strip():
                    fail(f"{q['id']} has empty {field}")
            if "  " in q["prompt"]:
                fail(f"{q['id']} prompt contains double spaces")
            by_chapter[chapter["id"]].append(q)
        questions.extend(items)

    mock_data = json.loads((DATA / "mock.json").read_text(encoding="utf-8"))
    mock_items = mock_data.get("items") or []
    total_questions = mock_data.get("totalQuestions")
    if total_questions != 40 or len(mock_items) != 40:
        fail("mock must contain exactly 40 items (totalQuestions = 40)")

    mock_ids: list[str] = []
    difficulty_by_id: dict[str, str] = {}
    mock_chapter_counts: Counter[int] = Counter()
    mock_difficulty_counts: Counter[str] = Counter()
    valid_difficulties = {"easy", "medium", "hard"}
    question_by_id = {q["id"]: q for q in questions}

    for index, item in enumerate(mock_items, start=1):
        qid = item.get("id")
        difficulty = item.get("difficulty")
        if qid not in question_by_id:
            fail(f"mock item {index} references missing question {qid!r}")
        if qid in difficulty_by_id:
            fail(f"mock contains duplicate question {qid!r}")
        if difficulty not in valid_difficulties:
            fail(f"mock item {index} has invalid difficulty {difficulty!r}")
        q = question_by_id[qid]
        if q["kind"] != "mcq" or len(q["options"]) != 4:
            fail(f"mock question {qid} must be a 4-option multiple-choice question")
        mock_ids.append(qid)
        difficulty_by_id[qid] = difficulty
        mock_chapter_counts[q["chapter"]] += 1
        mock_difficulty_counts[difficulty] += 1

    expected_chapters = {int(k): v for k, v in mock_data["chapterDistribution"].items()}
    if dict(mock_chapter_counts) != expected_chapters or sum(expected_chapters.values()) != 40:
        fail(f"mock chapter distribution mismatch: got {dict(mock_chapter_counts)}, expected {expected_chapters}")
    expected_difficulty = dict(mock_data["difficultyDistribution"])
    if dict(mock_difficulty_counts) != expected_difficulty or sum(expected_difficulty.values()) != 40:
        fail(f"mock difficulty distribution mismatch: got {dict(mock_difficulty_counts)}, expected {expected_difficulty}")
    if abs(mock_data["pointsPerQuestion"] * total_questions - mock_data["maxScore"]) > 1e-9:
        fail("mock pointsPerQuestion * totalQuestions must equal maxScore")

    mock_payload = {
        "slug": mock_data["slug"],
        "title": mock_data["title"],
        "description": mock_data["description"],
        "durationMinutes": mock_data["durationMinutes"],
        "totalQuestions": total_questions,
        "pointsPerQuestion": mock_data["pointsPerQuestion"],
        "maxScore": mock_data["maxScore"],
        "chapterDistribution": mock_data["chapterDistribution"],
        "difficultyDistribution": mock_data["difficultyDistribution"],
        "questionIds": mock_ids,
        "difficultyById": difficulty_by_id,
    }

    payload = {"course": meta["course"], "chapters": chapters, "mock": mock_payload, "questions": questions}
    OUT.write_text(
        "/* Generated by scripts/build_data.py from data/*.json. Do not edit by hand. */\n"
        "window.QUIZ_DATA = "
        + json.dumps(payload, ensure_ascii=False, indent=2)
        + ";\n",
        encoding="utf-8",
    )

    scenario_total = sum(1 for q in questions if q.get("scenario"))
    mock_scenario = sum(1 for qid in mock_ids if question_by_id[qid].get("scenario"))
    print(f"Built {OUT.relative_to(ROOT)}")
    print(f"Total questions: {len(questions)} (scenario: {scenario_total})")
    for chapter in chapters:
        items = by_chapter[chapter["id"]]
        kinds = Counter(q["kind"] for q in items)
        scenarios = sum(1 for q in items if q.get("scenario"))
        print(f"  Bai {chapter['id']}: {len(items):>2}  (mcq {kinds['mcq']}, tf {kinds['tf']}, scenario {scenarios})")
    print(
        f"Mock: {len(mock_ids)} questions, {mock_data['durationMinutes']} min, "
        f"{mock_data['pointsPerQuestion']} pts/question, scenario {mock_scenario}"
    )
    print(f"Mock chapters: {dict(sorted(mock_chapter_counts.items()))}")
    print(f"Mock difficulty: {dict(mock_difficulty_counts)}")
    return None


if __name__ == "__main__":
    main()
