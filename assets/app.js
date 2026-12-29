/* ==========================================================================
   Pháp luật đại cương — Ôn tập THL1057
   Vanilla JS quiz app: chapter practice, saved progress, timed mock exam.
   ========================================================================== */
(function () {
  'use strict';

  const DATA = window.QUIZ_DATA;
  if (!DATA || !Array.isArray(DATA.questions) || !Array.isArray(DATA.chapters)) {
    document.getElementById('main').innerHTML = '<div class="wrap" style="padding:120px 0"><h1>Không tải được dữ liệu câu hỏi.</h1><p>Hãy mở lại trang hoặc kiểm tra tệp assets/questions.js.</p></div>';
    return;
  }

  /* ---------------------------------------------------------------------
     Constants & tiny helpers
     --------------------------------------------------------------------- */
  const STORAGE_KEY = 'pldc-thl1057-v1';
  const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];
  const BASE_TITLE = 'Ôn thi Nhà nước & Pháp luật đại cương | THL1057';

  const ICON = {
    arrowRight: '<svg class="icon" aria-hidden="true" viewBox="0 0 20 20" fill="none"><path d="M4.5 10h11m0 0-4-4m4 4-4 4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    arrowLeft: '<svg class="icon" aria-hidden="true" viewBox="0 0 20 20" fill="none"><path d="M15.5 10h-11m0 0 4-4m-4 4 4 4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    check: '<svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="m4.5 10.5 3.2 3.2 7.8-7.4" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    close: '<svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="m5 5 10 10M15 5 5 15" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>',
    bookmark: '<svg class="icon" aria-hidden="true" viewBox="0 0 20 20" fill="none"><path d="M5.5 3.5h9a1 1 0 0 1 1 1v12l-5.5-3.4L4.5 16.5v-12a1 1 0 0 1 1-1Z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>',
    flag: '<svg class="icon" aria-hidden="true" viewBox="0 0 20 20" fill="none"><path d="M5 16.8V3.5m0 .6h9.6l-2.2 3.4 2.2 3.4H5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    chevron: '<svg class="icon" aria-hidden="true" viewBox="0 0 20 20" fill="none"><path d="m5.5 8 4.5 4.5L14.5 8" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    clock: '<svg class="icon" aria-hidden="true" viewBox="0 0 20 20" fill="none"><circle cx="10" cy="10" r="6.8" stroke="currentColor" stroke-width="1.4"/><path d="M10 6.3V10l2.6 1.6" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  };

  const escMap = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const esc = (value) => String(value).replace(/[&<>"']/g, (ch) => escMap[ch]);
  const pad2 = (n) => String(n).padStart(2, '0');
  const clamp = (n, min, max) => Math.min(Math.max(n, min), max);
  const plural = (n, word) => `${n} ${word}`;
  const answerLabel = (q, index) => (q.kind === 'tf' ? q.options[index] : LETTERS[index]);
  const scoreFromCorrect = (correct) => Math.round(correct * EXAM_POINTS * 10) / 10;
  const formatScore = (score) => score.toFixed(1).replace('.', ',');
  const formatMaxScore = () => String(EXAM_MAX_SCORE).replace('.', ',');
  const formatPoints = () => String(EXAM_POINTS).replace('.', ',');

  /* ---------------------------------------------------------------------
     Data indexes
     --------------------------------------------------------------------- */
  const chapters = DATA.chapters.slice().sort((a, b) => a.id - b.id);
  const questions = DATA.questions;
  const mock = DATA.mock;
  const byId = new Map(questions.map((q) => [q.id, q]));
  const chapterById = new Map(chapters.map((c) => [c.id, c]));
  const chapterQuestions = new Map(chapters.map((c) => [c.id, questions.filter((q) => q.chapter === c.id)]));
  const mockQuestions = mock.questionIds.map((id) => byId.get(id)).filter(Boolean);
  const EXAM_TOTAL = mockQuestions.length;
  const EXAM_DURATION_MS = mock.durationMinutes * 60 * 1000;
  const EXAM_POINTS = Number(mock.pointsPerQuestion) || 0.25;
  const EXAM_MAX_SCORE = Number(mock.maxScore) || 10;

  /* ---------------------------------------------------------------------
     Storage
     --------------------------------------------------------------------- */
  function loadStore() {
    const empty = { progress: {}, bookmarks: [], lastResult: null };
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return empty;
      const parsed = JSON.parse(raw);
      const progress = {};
      if (parsed && typeof parsed.progress === 'object' && parsed.progress) {
        Object.entries(parsed.progress).forEach(([id, val]) => {
          const q = byId.get(id);
          if (!q || !val || !Number.isInteger(val.selected)) return;
          if (val.selected < 0 || val.selected >= q.options.length) return;
          progress[id] = { selected: val.selected, correct: val.selected === q.answer, at: val.at || 0 };
        });
      }
      const bookmarks = Array.isArray(parsed && parsed.bookmarks)
        ? Array.from(new Set(parsed.bookmarks.filter((id) => byId.has(id))))
        : [];
      let lastResult = null;
      const lr = parsed && parsed.lastResult;
      if (lr && Array.isArray(lr.answers) && lr.answers.length === EXAM_TOTAL) {
        const answers = lr.answers.map((a, i) => {
          if (a === null || a === undefined) return null;
          const q = mockQuestions[i];
          return Number.isInteger(a) && a >= 0 && a < q.options.length ? a : null;
        });
        const elapsed = Number.isFinite(lr.elapsedSec) ? Math.max(0, Math.round(lr.elapsedSec)) : 0;
        lastResult = computeExamResult(answers, elapsed, typeof lr.date === 'string' ? lr.date : new Date().toISOString(), !!lr.auto);
      }
      return { progress, bookmarks, lastResult };
    } catch (err) {
      return empty;
    }
  }

  let store = loadStore();

  function saveStore() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        progress: store.progress,
        bookmarks: store.bookmarks,
        lastResult: store.lastResult
      }));
    } catch (err) {
      /* localStorage may be unavailable; the app still works for this session. */
    }
  }

  /* ---------------------------------------------------------------------
     Progress helpers
     --------------------------------------------------------------------- */
  function chapterStats(chapterId) {
    const qs = chapterQuestions.get(chapterId) || [];
    let answered = 0;
    let correct = 0;
    qs.forEach((q) => {
      const p = store.progress[q.id];
      if (p) {
        answered += 1;
        if (p.correct) correct += 1;
      }
    });
    return { total: qs.length, answered, correct, wrong: answered - correct, unanswered: qs.length - answered };
  }

  function overallStats() {
    let total = 0;
    let answered = 0;
    let correct = 0;
    chapters.forEach((c) => {
      const s = chapterStats(c.id);
      total += s.total;
      answered += s.answered;
      correct += s.correct;
    });
    return { total, answered, correct, wrong: answered - correct };
  }

  function listStats(ids) {
    let answered = 0;
    let correct = 0;
    ids.forEach((id) => {
      const p = store.progress[id];
      if (p) {
        answered += 1;
        if (p.correct) correct += 1;
      }
    });
    return { answered, correct, wrong: answered - correct };
  }

  function getFilteredIds(chapterId, filter) {
    const qs = chapterQuestions.get(chapterId) || [];
    switch (filter) {
      case 'todo': return qs.filter((q) => !store.progress[q.id]).map((q) => q.id);
      case 'wrong': return qs.filter((q) => store.progress[q.id] && !store.progress[q.id].correct).map((q) => q.id);
      case 'saved': return qs.filter((q) => store.bookmarks.includes(q.id)).map((q) => q.id);
      case 'scenario': return qs.filter((q) => q.scenario === true).map((q) => q.id);
      default: return qs.map((q) => q.id);
    }
  }

  function isBookmarked(id) { return store.bookmarks.includes(id); }

  function toggleBookmark(id) {
    if (isBookmarked(id)) store.bookmarks = store.bookmarks.filter((x) => x !== id);
    else store.bookmarks.push(id);
    saveStore();
  }

  function firstUnfinishedChapter() {
    for (const c of chapters) {
      const s = chapterStats(c.id);
      if (s.answered < s.total) return c;
    }
    return null;
  }

  /* ---------------------------------------------------------------------
     DOM references & app state
     --------------------------------------------------------------------- */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const els = {
    views: {
      home: $('#view-home'),
      practice: $('#view-practice'),
      exam: $('#view-exam')
    },
    studySidebar: $('#studySidebar'),
    mobileSwitcher: $('#mobileChapterSwitcher'),
    studyMain: $('#studyMain'),
    examRoot: $('#examRoot'),
    menuToggle: $('.menu-toggle'),
    mobileMenu: $('#mobileMenu'),
    dialog: $('#appDialog'),
    dialogTitle: $('#dialogTitle'),
    dialogBody: $('#dialogBody'),
    dialogConfirm: $('#dialogConfirm'),
    dialogCancel: $('#dialogCancel'),
    dialogForm: $('#dialogForm'),
    liveRegion: $('#liveRegion')
  };

  const state = {
    view: 'home',
    chapterId: null,
    filter: 'all',
    listIds: [],
    index: 0,
    summary: false,
    exam: {
      phase: 'intro',
      index: 0,
      answers: Array(EXAM_TOTAL).fill(null),
      flagged: new Set(),
      startedAt: 0,
      endsAt: 0,
      timerId: null,
      result: null
    }
  };

  let dialogHandler = null;
  let lastFocusedBeforeDialog = null;

  /* ---------------------------------------------------------------------
     Live region + dialog
     --------------------------------------------------------------------- */
  function announce(message) {
    if (!els.liveRegion) return;
    els.liveRegion.textContent = '';
    window.setTimeout(() => { els.liveRegion.textContent = message; }, 40);
  }

  function askDialog(opts) {
    if (!els.dialog || typeof els.dialog.showModal !== 'function') {
      if (window.confirm(opts.body || opts.title || '')) {
        if (typeof opts.onConfirm === 'function') opts.onConfirm();
      }
      return;
    }
    lastFocusedBeforeDialog = document.activeElement;
    els.dialogTitle.textContent = opts.title || 'Xác nhận';
    els.dialogBody.textContent = opts.body || '';
    els.dialogConfirm.textContent = opts.confirmLabel || 'Đồng ý';
    els.dialogCancel.textContent = opts.cancelLabel || 'Hủy';
    dialogHandler = typeof opts.onConfirm === 'function' ? opts.onConfirm : null;
    els.dialog.returnValue = '';
    if (els.dialog.open) els.dialog.close('');
    els.dialog.showModal();
    els.dialogCancel.focus();
  }

  if (els.dialogForm) {
    els.dialogForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const value = e.submitter ? e.submitter.value : 'cancel';
      els.dialog.close(value);
    });
  }
  if (els.dialog) {
    els.dialog.addEventListener('close', () => {
    if (els.dialog.returnValue === 'confirm' && dialogHandler) {
      const fn = dialogHandler;
      dialogHandler = null;
      fn();
    } else if (lastFocusedBeforeDialog && typeof lastFocusedBeforeDialog.focus === 'function' && document.contains(lastFocusedBeforeDialog) && lastFocusedBeforeDialog.offsetParent !== null) {
      lastFocusedBeforeDialog.focus({ preventScroll: true });
    } else if (els.menuToggle && els.menuToggle.offsetParent !== null) {
      els.menuToggle.focus({ preventScroll: true });
    }
    lastFocusedBeforeDialog = null;
    });
  }

  /* ---------------------------------------------------------------------
     Mobile menu
     --------------------------------------------------------------------- */
  function setMenu(open) {
    if (!els.mobileMenu || !els.menuToggle) return;
    els.menuToggle.setAttribute('aria-expanded', String(open));
    els.menuToggle.setAttribute('aria-label', open ? 'Đóng menu' : 'Mở menu');
    els.mobileMenu.hidden = !open;
    document.body.classList.toggle('menu-open', open);
  }
  function closeMenu() { setMenu(false); }

  /* ---------------------------------------------------------------------
     Home dynamic text
     --------------------------------------------------------------------- */
  function updateHomeDynamic() {
    const total = questions.length;
    $$('[data-total-count]').forEach((el) => { el.textContent = String(total); });

    chapters.forEach((c) => {
      const s = chapterStats(c.id);
      const countEl = $(`[data-chapter-count="${c.id}"]`);
      if (countEl) countEl.textContent = String(s.total);
      const statusEl = $(`[data-chapter-status="${c.id}"]`);
      if (statusEl) {
        if (s.answered === 0) statusEl.textContent = 'Chưa làm';
        else if (s.answered === s.total) statusEl.textContent = `Xong · ${s.correct}/${s.total} đúng`;
        else statusEl.textContent = `Đã làm ${s.answered}/${s.total}`;
      }
      const barEl = $(`[data-chapter-bar="${c.id}"]`);
      if (barEl) barEl.style.width = `${s.total ? (s.answered / s.total) * 100 : 0}%`;
    });

    const overall = overallStats();
    const overallEl = $('[data-overall-progress]');
    if (overallEl) {
      if (overall.answered === 0) overallEl.textContent = `Chưa làm câu nào trong ${total} câu.`;
      else if (overall.answered === total) overallEl.textContent = `Đã làm hết ${total} câu · đúng ${overall.correct}.`;
      else overallEl.textContent = `Đã làm ${overall.answered}/${total} câu · đúng ${overall.correct}.`;
    }

    const noteEl = $('[data-last-result-note]');
    if (noteEl) {
      if (store.lastResult) noteEl.textContent = `Lần gần nhất: ${formatScore(scoreFromCorrect(store.lastResult.correct))}/${formatMaxScore()} điểm (${store.lastResult.correct}/${store.lastResult.total} câu).`;
      else noteEl.textContent = 'Không cần đăng nhập.';
    }
  }

  function getContinueInfo() {
    const anyProgress = Object.keys(store.progress).length > 0;
    const next = firstUnfinishedChapter();
    if (!anyProgress) {
      return { id: 1, heroLabel: 'Bắt đầu ôn bài 1', shortLabel: 'Bắt đầu ôn', practiceId: 1 };
    }
    if (next) {
      const s = chapterStats(next.id);
      return { id: next.id, heroLabel: `Tiếp tục ôn bài ${next.id}`, shortLabel: 'Tiếp tục ôn', practiceId: next.id, partial: s.answered > 0 };
    }
    return { id: 1, heroLabel: 'Ôn lại từ bài 1', shortLabel: 'Ôn lại', practiceId: 1 };
  }

  function updateContinueLinks() {
    const info = getContinueInfo();
    $$('[data-continue-link]').forEach((a) => {
      a.setAttribute('href', `#bai-${info.id}`);
      const labelEl = $('[data-continue-label]', a);
      if (!labelEl) return;
      if (a.closest('.hero-actions')) labelEl.textContent = info.heroLabel;
      else labelEl.textContent = info.shortLabel;
    });
    const practiceHref = state.view === 'practice' && state.chapterId ? `#bai-${state.chapterId}` : `#bai-${info.practiceId}`;
    $$('[data-practice-link]').forEach((a) => a.setAttribute('href', practiceHref));
  }

  function refreshGlobalUI() {
    updateHomeDynamic();
    updateContinueLinks();
    const mobileReset = $('.mobile-menu__reset');
    if (mobileReset) {
      const hasData = Object.keys(store.progress).length > 0 || store.bookmarks.length > 0 || !!store.lastResult;
      mobileReset.hidden = !hasData;
    }
  }

  /* ---------------------------------------------------------------------
     Routing
     --------------------------------------------------------------------- */
  function parseHash() {
    const raw = location.hash.replace(/^#\/?/, '');
    if (/^bai-[1-6]$/.test(raw)) return { view: 'practice', chapterId: Number(raw.split('-')[1]) };
    if (raw === 'thi-thu') return { view: 'exam' };
    const anchors = ['lo-trinh', 'cach-on', 'thi-thu-gioi-thieu'];
    return { view: 'home', anchor: anchors.includes(raw) ? raw : null };
  }

  function updateNavCurrent(view) {
    $$('.main-nav a').forEach((a) => {
      if (a.dataset.nav === view) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
  }

  function navigate(hash) {
    const nextHash = hash && hash.startsWith('#') ? hash : `#${hash || 'trang-chu'}`;
    if (location.hash === nextHash) {
      if (state.view === 'home') {
        const target = document.getElementById(nextHash.slice(1));
        if (target) target.scrollIntoView({ block: 'start' });
        else window.scrollTo(0, 0);
      } else {
        window.scrollTo(0, 0);
      }
      return;
    }
    location.hash = nextHash;
  }

  function focusViewHeading() {
    const view = state.view;
    let target = null;
    if (view === 'practice') target = $('.summary-title', els.studyMain) || $('.study-title', els.studyMain);
    if (view === 'exam') target = $('.result-title, .exam-intro__title, .exam-title', els.examRoot);
    if (target) target.focus({ preventScroll: true });
  }

  function handleRoute(isInitial) {
    const r = parseHash();
    if (r.view !== 'exam' && state.exam.phase === 'active') {
      abandonExam();
    }
    if (state.view === 'exam' && r.view !== 'exam') {
      stopTicker();
    }
    state.view = r.view;
    closeMenu();

    els.views.home.hidden = r.view !== 'home';
    els.views.practice.hidden = r.view !== 'practice';
    els.views.exam.hidden = r.view !== 'exam';
    updateNavCurrent(r.view);

    if (r.view === 'home') {
      stopTicker();
      state.chapterId = null;
      refreshGlobalUI();
      document.title = BASE_TITLE;
      if (r.anchor) {
        window.requestAnimationFrame(() => {
          const target = document.getElementById(r.anchor);
          if (target) target.scrollIntoView({ block: 'start' });
          else window.scrollTo(0, 0);
        });
      } else {
        window.scrollTo(0, 0);
      }
      if (!isInitial) focusViewHeading();
      return;
    }

    if (r.view === 'practice') {
      openChapter(r.chapterId, { focus: !isInitial });
      return;
    }

    // exam
    showExam({ focus: !isInitial });
  }

  /* ---------------------------------------------------------------------
     Icons for question UI
     --------------------------------------------------------------------- */
  const OPTION_ICON = {
    check: '<svg viewBox="0 0 20 20" fill="none"><path d="m4.5 10.5 3.2 3.2 7.8-7.4" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    wrong: '<svg viewBox="0 0 20 20" fill="none"><path d="m5 5 10 10M15 5 5 15" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>'
  };

  /* ---------------------------------------------------------------------
     Practice: sidebar, switcher, chapter, toolbar
     --------------------------------------------------------------------- */
  function buildSidebarHTML(activeId) {
    const overall = overallStats();
    const pct = overall.total ? Math.round((overall.answered / overall.total) * 100) : 0;
    const items = chapters.map((c) => {
      const s = chapterStats(c.id);
      const active = c.id === activeId;
      return `<a class="sidebar-item${active ? ' is-active' : ''}" href="#${c.slug}"${active ? ' aria-current="page"' : ''}>
        <span class="sidebar-num">${pad2(c.id)}</span>
        <span class="sidebar-label">${esc(c.short)}</span>
        <span class="sidebar-count">${s.answered}/${s.total}</span>
      </a>`;
    }).join('');
    return `
      <div class="sidebar-block">
        <p class="eyebrow">Lộ trình</p>
        <p class="sidebar-total">Đã làm <strong>${overall.answered}</strong>/${overall.total} câu</p>
        <div class="bar" aria-hidden="true"><span style="width:${pct}%"></span></div>
      </div>
      <nav class="sidebar-list" aria-label="Các bài học">${items}</nav>
      <div class="sidebar-links">
        <a class="sidebar-exam" href="#thi-thu"><span>Thi thử 40 câu</span>${ICON.arrowRight}</a>
        <a class="sidebar-home" href="#trang-chu">Về trang chủ</a>
        <button class="text-btn" type="button" data-act="reset-all">Xoá toàn bộ tiến độ</button>
      </div>`;
  }

  function buildSwitcherHTML(activeId) {
    const options = chapters.map((c) => `<option value="bai-${c.id}"${c.id === activeId ? ' selected' : ''}>${pad2(c.id)} · ${esc(c.short)}</option>`).join('');
    return `
      <label class="mobile-switcher__label" for="mobileChapterSelect">Đang học</label>
      <div class="mobile-switcher__row">
        <div class="select-wrap">
          <select id="mobileChapterSelect">${options}</select>
          ${ICON.chevron}
        </div>
        <a class="btn btn--secondary btn--compact" href="#thi-thu">Thi thử</a>
      </div>`;
  }

  function buildStudyHeadHTML(chapter) {
    return `
      <header class="study-head">
        <p class="eyebrow">Bài ${pad2(chapter.id)} / 06</p>
        <h1 class="study-title" tabindex="-1">${esc(chapter.title)}</h1>
        <p class="study-blurb">${esc(chapter.blurb)}</p>
      </header>`;
  }

  function buildToolbarHTML(chapter) {
    const qs = chapterQuestions.get(chapter.id) || [];
    const counts = {
      all: qs.length,
      todo: qs.filter((q) => !store.progress[q.id]).length,
      wrong: qs.filter((q) => store.progress[q.id] && !store.progress[q.id].correct).length,
      saved: qs.filter((q) => store.bookmarks.includes(q.id)).length,
      scenario: qs.filter((q) => q.scenario === true).length
    };
    const filters = [
      ['all', 'Tất cả'],
      ['scenario', 'Tình huống'],
      ['todo', 'Chưa làm'],
      ['wrong', 'Câu sai'],
      ['saved', 'Đã lưu']
    ];
    const tabs = filters.map(([key, label]) => {
      const active = state.filter === key;
      return `<button class="filter-tab${active ? ' is-active' : ''}" type="button" role="tab" aria-selected="${active}" data-act="filter" data-filter="${key}">${label} <span class="count">${counts[key]}</span></button>`;
    }).join('');
    const hasProgress = qs.some((q) => store.progress[q.id]);
    return `
      <div class="study-toolbar">
        <div class="filter-tabs" role="tablist" aria-label="Lọc câu hỏi">${tabs}</div>
        ${hasProgress ? '<button class="text-btn reset-chapter" type="button" data-act="reset-chapter">Đặt lại bài</button>' : ''}
      </div>`;
  }

  function buildEmptyHTML(chapter) {
    const content = {
      todo: {
        label: 'Chưa làm',
        title: 'Bạn đã làm hết các câu trong bài này.',
        body: 'Không còn câu nào đang chờ. Xem lại câu sai hoặc chuyển sang bài tiếp theo để giữ nhịp.'
      },
      wrong: {
        label: 'Câu sai',
        title: 'Chưa có câu sai nào.',
        body: 'Những câu làm sai sẽ được giữ lại ở đây để bạn xem lại trước khi thi. Cứ làm tiếp, hệ thống tự đánh dấu.'
      },
      saved: {
        label: 'Đã lưu',
        title: 'Chưa lưu câu nào.',
        body: 'Bấm “Lưu câu này” ở góc phải mỗi câu hỏi để gom những câu cần xem lại vào đây.'
      },
      scenario: {
        label: 'Tình huống',
        title: 'Bài này chưa có câu tình huống.',
        body: 'Các câu hỏi tình huống thực tế sẽ xuất hiện ở đây để bạn luyện vận dụng.'
      }
    }[state.filter] || { label: 'Danh sách trống', title: 'Chưa có câu hỏi.', body: 'Thử chọn một bộ lọc khác.' };
    return `
      <div class="empty-state">
        <p class="eyebrow">${esc(content.label)}</p>
        <h2 tabindex="-1">${esc(content.title)}</h2>
        <p>${esc(content.body)}</p>
        <button class="btn btn--secondary" type="button" data-act="filter" data-filter="all">Xem tất cả câu ${ICON.arrowRight}</button>
      </div>`;
  }

  /* ---------------------------------------------------------------------
     Practice: question card
     --------------------------------------------------------------------- */
  function buildPracticeCardHTML(q, index, total) {
    const p = store.progress[q.id];
    const answered = !!p;
    const selected = p ? p.selected : null;
    const kindLabel = q.scenario === true ? 'Tình huống thực tế' : (q.kind === 'tf' ? 'Đúng / Sai' : 'Trắc nghiệm');
    const saved = isBookmarked(q.id);
    const options = q.options.map((text, i) => {
      let cls = 'option';
      let mark = '';
      if (answered) {
        if (i === q.answer) {
          cls += ' is-correct';
          mark = OPTION_ICON.check;
        } else if (i === selected) {
          cls += ' is-wrong';
          mark = OPTION_ICON.wrong;
        } else {
          cls += ' is-muted';
        }
      }
      return `<button class="${cls}" type="button" data-act="answer" data-index="${i}" aria-disabled="${answered ? 'true' : 'false'}">
        <span class="option-key" aria-hidden="true">${LETTERS[i]}</span>
        <span class="option-text">${esc(text)}</span>
        <span class="option-mark" aria-hidden="true">${mark}</span>
      </button>`;
    }).join('');

    let feedback = '';
    if (answered) {
      const ok = p.correct;
      const correctLabel = answerLabel(q, q.answer);
      const chosenLabel = answerLabel(q, selected);
      const answerNote = ok
        ? `Đáp án đúng: <strong>${correctLabel}</strong>`
        : `Đáp án đúng: <strong>${correctLabel}</strong> · Bạn chọn ${chosenLabel}`;
      feedback = `
        <div class="feedback ${ok ? 'is-correct' : 'is-wrong'}" id="feedback" role="status">
          <div class="feedback-head">
            <span class="feedback-icon" aria-hidden="true">${ok ? OPTION_ICON.check : OPTION_ICON.wrong}</span>
            <span class="feedback-title">${ok ? 'Chính xác' : 'Chưa đúng'}</span>
            <span class="feedback-answer">${answerNote}</span>
          </div>
          <p class="feedback-text"><strong>Vì sao:</strong> ${esc(q.explanation)}</p>
          <div class="feedback-foot">
            <button class="text-btn" type="button" data-act="reset-question">Làm lại câu này</button>
          </div>
        </div>`;
    }

    const isLast = index === total - 1;
    const prevBtn = index > 0
      ? `<button class="btn btn--secondary" type="button" data-act="prev">${ICON.arrowLeft} Câu trước</button>`
      : '';
    const nextBtn = `<button class="btn btn--primary btn--next" type="button" data-act="next">${isLast ? 'Xem tổng kết' : 'Câu tiếp theo'} ${ICON.arrowRight}</button>`;

    return `
      <article class="question-card" aria-labelledby="questionPrompt">
        <div class="q-top">
          <div class="q-meta">
            <span class="q-number">Câu ${pad2(index + 1)}</span>
            <span class="q-sep" aria-hidden="true"></span>
            <span>${kindLabel}</span>
          </div>
          <button class="bookmark-btn" type="button" data-act="bookmark" aria-pressed="${saved}" aria-label="${saved ? 'Đã lưu câu này, bấm để bỏ lưu' : 'Lưu câu này để xem lại'}">
            ${ICON.bookmark}<span>${saved ? 'Đã lưu' : 'Lưu câu này'}</span>
          </button>
        </div>
        <h2 class="question-prompt" id="questionPrompt" tabindex="-1">${esc(q.prompt)}</h2>
        <div class="options" role="group" aria-label="Các đáp án">${options}</div>
        ${feedback}
        <div class="question-actions">
          ${prevBtn}
          ${nextBtn}
        </div>
      </article>
      <div class="key-hints" aria-hidden="true">
        <span><kbd>1</kbd>–<kbd>4</kbd> chọn đáp án</span>
        <span><kbd>←</kbd><kbd>→</kbd> chuyển câu</span>
        <span><kbd>B</kbd> lưu câu</span>
      </div>`;
  }

  function buildPracticeMapHTML(index) {
    const legend = `
      <div class="qmap-legend" aria-hidden="true">
        <span class="legend-item"><span class="legend-dot is-correct"></span>Đúng</span>
        <span class="legend-item"><span class="legend-dot is-wrong"></span>Sai</span>
        <span class="legend-item"><span class="legend-dot"></span>Chưa làm</span>
        <span class="legend-item"><span class="legend-dot is-current"></span>Đang xem</span>
      </div>`;
    const buttons = state.listIds.map((id, i) => {
      const p = store.progress[id];
      const classes = ['qmap-btn'];
      if (p) classes.push(p.correct ? 'is-correct' : 'is-wrong');
      if (i === index) classes.push('is-current');
      const stateText = p ? (p.correct ? 'đúng' : 'sai') : 'chưa làm';
      const savedText = isBookmarked(id) ? ', đã lưu' : '';
      return `<button class="${classes.join(' ')}" type="button" data-act="qmap" data-index="${i}" aria-label="Câu ${i + 1}: ${stateText}${savedText}"${i === index ? ' aria-current="true"' : ''}>${i + 1}</button>`;
    }).join('');
    return `
      <div class="qmap">
        <div class="qmap-head">
          <span class="qmap-title">Bảng câu hỏi · ${state.listIds.length} câu</span>
          ${legend}
        </div>
        <div class="qmap-grid">${buttons}</div>
      </div>`;
  }

  function buildQuestionAreaHTML() {
    const total = state.listIds.length;
    const idx = clamp(state.index, 0, total - 1);
    state.index = idx;
    const q = byId.get(state.listIds[idx]);
    if (!q) return buildEmptyHTML(chapterById.get(state.chapterId));
    const stats = listStats(state.listIds);
    const pct = Math.round(((idx + 1) / total) * 100);
    return `
      <div class="study-progress">
        <div class="study-progress__text">
          <strong>Câu ${idx + 1}</strong> / ${total}
          <span class="q-sep" aria-hidden="true"></span> Đúng ${stats.correct}
          <span class="q-sep" aria-hidden="true"></span> Sai ${stats.wrong}
        </div>
        <div class="bar" role="progressbar" aria-label="Vị trí câu hỏi" aria-valuemin="1" aria-valuemax="${total}" aria-valuenow="${idx + 1}"><span style="width:${pct}%"></span></div>
      </div>
      ${buildPracticeCardHTML(q, idx, total)}
      ${buildPracticeMapHTML(idx)}`;
  }

  function buildSummaryHTML(chapter) {
    const s = chapterStats(chapter.id);
    const idx = chapters.findIndex((c) => c.id === chapter.id);
    const nextChapter = idx >= 0 && idx < chapters.length - 1 ? chapters[idx + 1] : null;
    let title;
    if (s.answered === s.total) title = `Bạn đã làm hết ${s.total} câu của bài ${chapter.id}.`;
    else if (s.answered === 0) title = `Bài ${chapter.id} chưa có câu nào được làm.`;
    else title = `Bạn đã làm ${s.answered}/${s.total} câu của bài ${chapter.id}.`;

    let note;
    if (s.answered === 0) note = 'Quay lại làm từ câu đầu tiên để bắt đầu ghi nhận kết quả cho bài này.';
    else if (s.wrong === 0 && s.unanswered === 0) note = 'Không sai câu nào. Bạn có thể chuyển sang bài tiếp theo hoặc thử sức với đề thi thử 40 câu.';
    else if (s.wrong > 0 && s.unanswered === 0) note = `Còn ${plural(s.wrong, 'câu sai')} cần xem lại. Làm lại ngay khi còn nhớ lý do, rồi chuyển bài.`;
    else note = `Còn ${plural(s.unanswered, 'câu chưa làm')}. Hoàn thành nốt để bảng tổng kết đủ cả bài.`;

    const nextLabel = nextChapter ? `Sang bài ${nextChapter.id}` : 'Thi thử 40 câu';
    const nextHref = nextChapter ? `#${nextChapter.slug}` : '#thi-thu';

    let primary = '';
    if (s.unanswered > 0) {
      primary = `<button class="btn btn--primary" type="button" data-act="summary-todo">Làm nốt ${plural(s.unanswered, 'câu')} ${ICON.arrowRight}</button>`;
    } else if (s.wrong > 0) {
      primary = `<button class="btn btn--primary" type="button" data-act="summary-wrong">Làm lại ${plural(s.wrong, 'câu sai')} ${ICON.arrowRight}</button>`;
    } else {
      primary = `<a class="btn btn--primary" href="${nextHref}">${nextLabel} ${ICON.arrowRight}</a>`;
    }
    const secondary = s.unanswered > 0 || s.wrong > 0
      ? `<a class="btn btn--secondary" href="${nextHref}">${nextLabel}</a>`
      : (nextChapter ? '<a class="btn btn--secondary" href="#thi-thu">Thi thử 40 câu</a>' : '<a class="btn btn--secondary" href="#lo-trinh">Về lộ trình</a>');

    return `
      <section class="summary-card" aria-labelledby="summaryTitle">
        <p class="eyebrow">Bài ${pad2(chapter.id)} · Tổng kết</p>
        <h2 class="summary-title" id="summaryTitle" tabindex="-1">${esc(title)}</h2>
        <div class="summary-score" aria-label="${s.correct} trên ${s.total} câu đúng">
          <span class="summary-number">${s.correct}</span>
          <span class="summary-denom">/ ${s.total} câu đúng</span>
        </div>
        <p class="summary-note">${esc(note)}</p>
        <dl class="summary-stats">
          <div class="summary-stat"><dt>Đã làm</dt><dd>${s.answered}/${s.total}</dd></div>
          <div class="summary-stat"><dt>Đúng</dt><dd>${s.correct}</dd></div>
          <div class="summary-stat"><dt>Sai</dt><dd>${s.wrong}</dd></div>
          <div class="summary-stat"><dt>Chưa làm</dt><dd>${s.unanswered}</dd></div>
        </dl>
        <div class="summary-actions">
          ${primary}
          ${secondary}
          <a class="btn btn--secondary" href="#lo-trinh">Về lộ trình</a>
        </div>
      </section>`;
  }

  function renderPractice() {
    const chapter = chapterById.get(state.chapterId);
    if (!chapter) return;
    els.studySidebar.innerHTML = buildSidebarHTML(chapter.id);
    els.mobileSwitcher.innerHTML = buildSwitcherHTML(chapter.id);

    let html = buildStudyHeadHTML(chapter) + buildToolbarHTML(chapter);
    if (state.summary) {
      html += buildSummaryHTML(chapter);
    } else if (state.listIds.length === 0) {
      html += buildEmptyHTML(chapter);
    } else {
      html += buildQuestionAreaHTML();
    }
    els.studyMain.innerHTML = html;
    refreshGlobalUI();
  }

  function openChapter(chapterId, opts = {}) {
    const chapter = chapterById.get(chapterId);
    if (!chapter) { navigate('#lo-trinh'); return; }
    stopTicker();
    state.view = 'practice';
    state.chapterId = chapterId;
    state.filter = 'all';
    state.listIds = getFilteredIds(chapterId, 'all');
    state.summary = false;
    const firstTodo = state.listIds.findIndex((id) => !store.progress[id]);
    state.index = firstTodo >= 0 ? firstTodo : 0;
    document.title = `Bài ${chapterId}: ${chapter.short} — Ôn thi PLĐC`;
    renderPractice();
    window.scrollTo(0, 0);
    if (opts.focus) focusViewHeading();
    updateBeforeUnloadGuard();
  }

  function applyFilter(filter) {
    if (!state.chapterId) return;
    state.filter = filter;
    state.listIds = getFilteredIds(state.chapterId, filter);
    state.index = 0;
    state.summary = false;
    renderPractice();
    const tab = $(`.filter-tab[data-filter="${filter}"]`, els.studyMain);
    if (tab) tab.focus({ preventScroll: true });
  }

  function scrollToQuestionCard() {
    const card = $('.question-card', els.studyMain);
    if (card) card.scrollIntoView({ block: 'start' });
  }

  function focusQuestionPrompt() {
    const prompt = $('.question-prompt', els.studyMain);
    if (prompt) prompt.focus({ preventScroll: true });
  }

  function focusPracticeOption(index) {
    const btn = $(`.option[data-index="${index}"]`, els.studyMain);
    if (btn) btn.focus({ preventScroll: true });
  }

  function answerPractice(index) {
    if (!state.chapterId || state.summary) return;
    const q = byId.get(state.listIds[state.index]);
    if (!q || store.progress[q.id]) return;
    if (index < 0 || index >= q.options.length) return;
    const correct = index === q.answer;
    store.progress[q.id] = { selected: index, correct, at: Date.now() };
    saveStore();
    renderPractice();
    focusPracticeOption(index);
    announce(correct ? `Chính xác. Đáp án đúng là ${answerLabel(q, q.answer)}.` : `Chưa đúng. Đáp án đúng là ${answerLabel(q, q.answer)}.`);
  }

  function goNextQuestion() {
    if (state.summary) return;
    if (state.index >= state.listIds.length - 1) {
      state.summary = true;
      renderPractice();
      const title = $('.summary-title', els.studyMain);
      const card = $('.summary-card', els.studyMain);
      if (card) card.scrollIntoView({ block: 'start' });
      if (title) title.focus({ preventScroll: true });
      return;
    }
    state.index += 1;
    renderPractice();
    scrollToQuestionCard();
    focusQuestionPrompt();
  }

  function goPrevQuestion() {
    if (state.summary || state.index <= 0) return;
    state.index -= 1;
    renderPractice();
    scrollToQuestionCard();
    focusQuestionPrompt();
  }

  function goToQuestion(i) {
    if (i < 0 || i >= state.listIds.length) return;
    state.summary = false;
    state.index = i;
    renderPractice();
    scrollToQuestionCard();
    focusQuestionPrompt();
  }

  function resetCurrentQuestion() {
    if (!state.chapterId || state.summary) return;
    const q = byId.get(state.listIds[state.index]);
    if (!q) return;
    delete store.progress[q.id];
    saveStore();
    renderPractice();
    scrollToQuestionCard();
    focusQuestionPrompt();
    announce('Đã xoá câu trả lời. Bạn có thể làm lại câu này.');
  }

  function resetChapter() {
    if (!state.chapterId) return;
    const chapter = chapterById.get(state.chapterId);
    if (!chapter) return;
    askDialog({
      title: `Đặt lại bài ${chapter.id}?`,
      body: `Toàn bộ câu đã làm trong bài “${chapter.short}” sẽ trở về trạng thái chưa làm. Câu đã lưu vẫn được giữ.`,
      confirmLabel: 'Đặt lại bài',
      cancelLabel: 'Giữ nguyên',
      onConfirm: () => {
        (chapterQuestions.get(chapter.id) || []).forEach((q) => { delete store.progress[q.id]; });
        saveStore();
        state.filter = 'all';
        state.listIds = getFilteredIds(chapter.id, 'all');
        state.index = 0;
        state.summary = false;
        renderPractice();
        window.scrollTo(0, 0);
        announce(`Đã đặt lại bài ${chapter.id}.`);
      }
    });
  }

  function resetAll() {
    askDialog({
      title: 'Xoá toàn bộ tiến độ?',
      body: 'Tất cả câu đã làm, câu đã lưu và kết quả thi thử gần nhất sẽ bị xoá khỏi trình duyệt này.',
      confirmLabel: 'Xoá toàn bộ',
      cancelLabel: 'Giữ lại',
      onConfirm: () => {
        store = { progress: {}, bookmarks: [], lastResult: null };
        saveStore();
        if (state.view === 'practice' && state.chapterId) {
          state.filter = 'all';
          state.listIds = getFilteredIds(state.chapterId, 'all');
          state.index = 0;
          state.summary = false;
          renderPractice();
        } else {
          refreshGlobalUI();
        }
        announce('Đã xoá toàn bộ tiến độ.');
      }
    });
  }

  /* ---------------------------------------------------------------------
     Exam logic
     --------------------------------------------------------------------- */
  function computeExamResult(answers, elapsedSec, date, auto) {
    const normalized = Array.from({ length: EXAM_TOTAL }, (_, i) => {
      const a = answers && answers[i];
      return Number.isInteger(a) ? a : null;
    });
    let correct = 0;
    const byChapter = new Map();
    mockQuestions.forEach((q, i) => {
      const sel = normalized[i];
      const ok = sel !== null && sel === q.answer;
      if (ok) correct += 1;
      const row = byChapter.get(q.chapter) || { correct: 0, total: 0 };
      row.total += 1;
      if (ok) row.correct += 1;
      byChapter.set(q.chapter, row);
    });
    return {
      answers: normalized,
      correct,
      total: EXAM_TOTAL,
      score: scoreFromCorrect(correct),
      elapsedSec: Math.max(0, Math.round(elapsedSec || 0)),
      date: date || new Date().toISOString(),
      auto: !!auto,
      byChapter
    };
  }

  function stopTicker() {
    if (state.exam.timerId) {
      window.clearInterval(state.exam.timerId);
      state.exam.timerId = null;
    }
  }

  function ensureTicker() {
    if (state.exam.phase === 'active' && state.view === 'exam') {
      if (!state.exam.timerId) state.exam.timerId = window.setInterval(tick, 250);
    } else {
      stopTicker();
    }
  }

  function formatSec(totalSec) {
    const s = Math.max(0, Math.floor(totalSec));
    const m = Math.floor(s / 60);
    return `${pad2(m)}:${pad2(s % 60)}`;
  }

  function formatClock(ms) {
    const sec = Math.max(0, Math.ceil(ms / 1000));
    return formatSec(sec);
  }

  function formatElapsed(sec) {
    return formatSec(sec);
  }

  function formatDate(iso) {
    try {
      const d = new Date(iso);
      if (Number.isNaN(d.getTime())) return '';
      return d.toLocaleDateString('vi-VN');
    } catch (err) { return ''; }
  }

  function tick() {
    const e = state.exam;
    if (e.phase !== 'active') { stopTicker(); return; }
    const remaining = e.endsAt - Date.now();
    if (remaining <= 0) {
      submitExam(true);
      return;
    }
    const timerEl = $('[data-timer]', els.examRoot);
    if (timerEl) {
      timerEl.textContent = formatClock(remaining);
      timerEl.classList.toggle('is-low', remaining <= 5 * 60 * 1000);
    }
  }

  function startExam() {
    stopTicker();
    const now = Date.now();
    state.exam = {
      phase: 'active',
      index: 0,
      answers: Array(EXAM_TOTAL).fill(null),
      flagged: new Set(),
      startedAt: now,
      endsAt: now + EXAM_DURATION_MS,
      timerId: null,
      result: null
    };
    renderExam();
    window.scrollTo(0, 0);
    ensureTicker();
    updateBeforeUnloadGuard();
    const prompt = $('.question-prompt', els.examRoot);
    if (prompt) prompt.focus({ preventScroll: true });
  }

  function abandonExam() {
    stopTicker();
    state.exam = {
      phase: 'intro',
      index: 0,
      answers: Array(EXAM_TOTAL).fill(null),
      flagged: new Set(),
      startedAt: 0,
      endsAt: 0,
      timerId: null,
      result: null
    };
    updateBeforeUnloadGuard();
  }

  function submitExam(auto) {
    if (state.exam.phase !== 'active') return;
    stopTicker();
    if (auto && els.dialog && els.dialog.open) els.dialog.close('cancel');
    const elapsedSec = Math.min(EXAM_DURATION_MS, Math.max(0, Date.now() - state.exam.startedAt)) / 1000;
    const result = computeExamResult(state.exam.answers, elapsedSec, new Date().toISOString(), !!auto);
    store.lastResult = {
      date: result.date,
      elapsedSec: result.elapsedSec,
      answers: result.answers.slice(),
      auto: result.auto,
      correct: result.correct,
      total: result.total
    };
    saveStore();
    state.exam.phase = 'result';
    state.exam.result = result;
    state.exam.timerId = null;
    renderExam();
    window.scrollTo(0, 0);
    refreshGlobalUI();
    updateBeforeUnloadGuard();
    const title = $('.result-title', els.examRoot);
    if (title) title.focus({ preventScroll: true });
    announce(`Đã nộp bài. Kết quả ${result.correct} trên ${result.total} câu đúng, ${formatScore(result.score)} trên ${formatMaxScore()} điểm.`);
  }

  function updateBeforeUnloadGuard() {
    /* listener is registered once in init(); this function is a semantic hook */
  }

  function viewLastResult() {
    if (!store.lastResult) return;
    state.exam.phase = 'result';
    state.exam.result = computeExamResult(store.lastResult.answers, store.lastResult.elapsedSec, store.lastResult.date, store.lastResult.auto);
    renderExam();
    window.scrollTo(0, 0);
    const title = $('.result-title', els.examRoot);
    if (title) title.focus({ preventScroll: true });
  }

  function showExam(opts = {}) {
    state.view = 'exam';
    if (state.exam.phase === 'active') {
      if (Date.now() >= state.exam.endsAt) {
        submitExam(true);
        return;
      }
      renderExam();
      window.scrollTo(0, 0);
      ensureTicker();
    } else {
      renderExam();
      window.scrollTo(0, 0);
      stopTicker();
      if (opts.focus) focusViewHeading();
    }
    updateBeforeUnloadGuard();
  }

  function renderExam() {
    if (!els.examRoot) return;
    if (state.exam.phase === 'active') els.examRoot.innerHTML = buildExamActiveHTML();
    else if (state.exam.phase === 'result') els.examRoot.innerHTML = buildExamResultHTML();
    else els.examRoot.innerHTML = buildExamIntroHTML();
    document.title = state.exam.phase === 'active'
      ? 'Đang làm bài thi thử — Ôn thi PLĐC'
      : (state.exam.phase === 'result' ? 'Kết quả thi thử — Ôn thi PLĐC' : 'Thi thử 40 câu — Ôn thi PLĐC');
    refreshGlobalUI();
    if (state.exam.phase === 'active' && state.view === 'exam') {
      const remaining = state.exam.endsAt - Date.now();
      if (remaining <= 0) { submitExam(true); return; }
      const timerEl = $('[data-timer]', els.examRoot);
      if (timerEl) {
        timerEl.textContent = formatClock(remaining);
        timerEl.classList.toggle('is-low', remaining <= 5 * 60 * 1000);
      }
    }
  }

  function buildExamIntroHTML() {
    const lr = store.lastResult;
    const lastBlock = lr
      ? `<div class="last-result">
          <p>Lần gần nhất: <strong>${formatScore(scoreFromCorrect(lr.correct))}/${formatMaxScore()} điểm</strong> · ${lr.correct}/${lr.total} câu · ${formatElapsed(lr.elapsedSec)}${formatDate(lr.date) ? ` · ${formatDate(lr.date)}` : ''}</p>
          <button class="text-btn" type="button" data-act="view-last-result">Xem lại kết quả gần nhất</button>
        </div>`
      : '';
    const blueprintRows = chapters.map((c) => {
      const count = mock.chapterDistribution ? mock.chapterDistribution[String(c.id)] || 0 : 0;
      return `<li>
        <span class="blueprint-num">${pad2(c.id)}</span>
        <span class="blueprint-name">${esc(c.short)}</span>
        <span class="blueprint-count">${count} câu</span>
      </li>`;
    }).join('');
    return `
      <div class="exam-intro">
        <p class="eyebrow">Thi thử · ${esc(DATA.course.code)}</p>
        <h1 class="exam-intro__title" tabindex="-1">${esc(mock.title)}.</h1>
        <p class="exam-intro__lead">${esc(mock.description)}</p>
        <dl class="exam-facts">
          <div><dt>Số câu hỏi</dt><dd>${EXAM_TOTAL} câu</dd></div>
          <div><dt>Thời gian</dt><dd>${mock.durationMinutes} phút</dd></div>
          <div><dt>Điểm mỗi câu đúng</dt><dd>${formatPoints()} điểm</dd></div>
        </dl>
        <section class="exam-blueprint" aria-labelledby="examBlueprintTitle">
          <div class="exam-blueprint__head">
            <h2 id="examBlueprintTitle">Cấu trúc đề</h2>
            <p>${EXAM_TOTAL} câu · ${mock.durationMinutes} phút · 20% dễ, 60% trung bình, 20% khó</p>
          </div>
          <ol class="blueprint-list">${blueprintRows}</ol>
        </section>
        <div class="exam-rules">
          <h2>Trước khi bắt đầu</h2>
          <ol>
            <li><span>01</span><p>Mỗi câu có 04 lựa chọn và 01 đáp án đúng. Bạn có thể đổi đáp án trước khi nộp bài.</p></li>
            <li><span>02</span><p>Đánh dấu câu để xem lại; bảng câu hỏi cho biết câu nào đã trả lời.</p></li>
            <li><span>03</span><p>Mỗi câu đúng được ${formatPoints()} điểm; câu sai hoặc bỏ trống được 0 điểm. Điểm bài thi làm tròn đến một chữ số thập phân.</p></li>
            <li><span>04</span><p>Hết ${mock.durationMinutes} phút, bài được nộp tự động. Đáp án và giải thích chỉ mở sau khi nộp.</p></li>
          </ol>
        </div>
        <div class="exam-intro__actions">
          <button class="btn btn--primary" type="button" data-act="start-exam">Bắt đầu làm bài ${ICON.arrowRight}</button>
        </div>
        ${lastBlock}
        <p class="exam-source">Dạng thức theo Quyết định số 4493/QĐ-ĐHQGHN ngày 24/11/2023 của Giám đốc Đại học Quốc gia Hà Nội. Bộ câu hỏi thử được biên tập từ ngân hàng ôn tập học phần.</p>
      </div>`;
  }

  function buildExamActiveHTML() {
    const e = state.exam;
    const idx = clamp(e.index, 0, EXAM_TOTAL - 1);
    state.exam.index = idx;
    const q = mockQuestions[idx];
    const selected = e.answers[idx];
    const answeredCount = e.answers.filter((a) => a !== null).length;
    const flagged = e.flagged.has(idx);
    const remaining = Math.max(0, e.endsAt - Date.now());
    const kindLabel = q.scenario === true ? 'Tình huống thực tế' : (q.kind === 'tf' ? 'Đúng / Sai' : 'Trắc nghiệm');

    const options = q.options.map((text, i) => {
      const isSel = selected === i;
      return `<button class="option${isSel ? ' is-selected' : ''}" type="button" data-act="exam-option" data-index="${i}" aria-pressed="${isSel}">
        <span class="option-key" aria-hidden="true">${LETTERS[i]}</span>
        <span class="option-text">${esc(text)}</span>
        <span class="option-mark" aria-hidden="true"></span>
      </button>`;
    }).join('');

    const prevBtn = idx > 0
      ? `<button class="btn btn--secondary" type="button" data-act="exam-prev">${ICON.arrowLeft} Câu trước</button>`
      : '';
    const nextBtn = idx < EXAM_TOTAL - 1
      ? `<button class="btn btn--primary btn--next" type="button" data-act="exam-next">Câu tiếp theo ${ICON.arrowRight}</button>`
      : `<button class="btn btn--primary btn--next" type="button" data-act="submit-exam">Nộp bài ${ICON.arrowRight}</button>`;

    const sheetButtons = mockQuestions.map((mq, i) => {
      const cls = ['sheet-btn'];
      if (e.answers[i] !== null) cls.push('is-answered');
      if (i === idx) cls.push('is-current');
      if (e.flagged.has(i)) cls.push('is-flagged');
      const bits = [];
      if (e.answers[i] !== null) bits.push('đã trả lời');
      if (e.flagged.has(i)) bits.push('đã đánh dấu');
      if (i === idx) bits.push('đang xem');
      return `<button class="${cls.join(' ')}" type="button" data-act="exam-sheet" data-index="${i}" aria-label="Câu ${i + 1}${bits.length ? `, ${bits.join(', ')}` : ', chưa trả lời'}"${i === idx ? ' aria-current="true"' : ''}>${i + 1}</button>`;
    }).join('');

    const mobileMapButtons = mockQuestions.map((mq, i) => {
      const cls = ['qmap-btn'];
      if (e.answers[i] !== null) cls.push('is-answered');
      if (i === idx) cls.push('is-current');
      if (e.flagged.has(i)) cls.push('is-flagged');
      const bits = [];
      if (e.answers[i] !== null) bits.push('đã trả lời');
      if (e.flagged.has(i)) bits.push('đã đánh dấu');
      if (i === idx) bits.push('đang xem');
      return `<button class="${cls.join(' ')}" type="button" data-act="exam-sheet" data-index="${i}" aria-label="Câu ${i + 1}${bits.length ? `, ${bits.join(', ')}` : ', chưa trả lời'}"${i === idx ? ' aria-current="true"' : ''}>${i + 1}</button>`;
    }).join('');

    const answeredPct = Math.round((answeredCount / EXAM_TOTAL) * 100);

    return `
      <div class="exam-active">
        <div class="exam-active__top">
          <div>
            <p class="eyebrow">Đang làm bài · ${answeredCount}/${EXAM_TOTAL} câu</p>
            <h1 class="exam-title" tabindex="-1">${esc(mock.title)}</h1>
          </div>
          <button class="text-btn" type="button" data-act="exit-exam">Thoát bài thi</button>
        </div>
        <div class="exam-layout">
          <div class="exam-main">
            <article class="question-card question-card--exam" aria-labelledby="examQuestionPrompt">
              <div class="q-top">
                <div class="q-meta">
                  <span class="q-number">Câu ${pad2(idx + 1)} / ${EXAM_TOTAL}</span>
                  <span class="q-sep" aria-hidden="true"></span>
                  <span>${kindLabel}</span>
                </div>
                <button class="bookmark-btn" type="button" data-act="exam-flag" aria-pressed="${flagged}" aria-label="${flagged ? 'Đã đánh dấu câu này, bấm để bỏ đánh dấu' : 'Đánh dấu xem lại câu này'}">
                  ${ICON.flag}<span>${flagged ? 'Đã đánh dấu' : 'Đánh dấu xem lại'}</span>
                </button>
              </div>
              <h2 class="question-prompt" id="examQuestionPrompt" tabindex="-1">${esc(q.prompt)}</h2>
              <div class="options" role="group" aria-label="Các đáp án">${options}</div>
              <div class="question-actions">
                ${prevBtn}
                ${nextBtn}
              </div>
            </article>
            <div class="key-hints" aria-hidden="true">
              <span><kbd>1</kbd>–<kbd>4</kbd> chọn đáp án</span>
              <span><kbd>←</kbd><kbd>→</kbd> chuyển câu</span>
              <span><kbd>B</kbd> đánh dấu</span>
            </div>
            <div class="qmap qmap--mobile">
              <div class="qmap-head">
                <span class="qmap-title">Bảng câu hỏi · ${EXAM_TOTAL} câu</span>
                <div class="qmap-legend" aria-hidden="true">
                  <span class="legend-item"><span class="legend-dot is-answered"></span>Đã trả lời</span>
                  <span class="legend-item"><span class="legend-dot is-current"></span>Đang xem</span>
                  <span class="legend-item"><span class="legend-dot is-flagged"></span>Đánh dấu</span>
                </div>
              </div>
              <div class="qmap-grid">${mobileMapButtons}</div>
            </div>
          </div>
          <aside class="exam-panel" aria-label="Điều khiển bài thi">
            <div class="exam-panel__timer">
              <div class="timer-label">Còn lại</div>
              <div class="timer${remaining <= 5 * 60 * 1000 ? ' is-low' : ''}" role="timer" aria-label="Thời gian còn lại" data-timer>${formatClock(remaining)}</div>
            </div>
            <div class="exam-panel__progress">
              <div><span>Đã trả lời</span><strong data-answered>${answeredCount}/${EXAM_TOTAL}</strong></div>
              <div class="bar bar--light" role="progressbar" aria-label="Số câu đã trả lời" aria-valuemin="0" aria-valuemax="${EXAM_TOTAL}" aria-valuenow="${answeredCount}"><span style="width:${answeredPct}%"></span></div>
            </div>
            <div class="exam-sheet">
              <div class="exam-sheet__title">Bảng câu hỏi</div>
              <div class="sheet-grid">${sheetButtons}</div>
              <div class="sheet-legend" aria-hidden="true">
                <span class="legend-item"><span class="legend-dot is-answered"></span>Đã trả lời</span>
                <span class="legend-item"><span class="legend-dot is-current"></span>Đang xem</span>
                <span class="legend-item"><span class="legend-dot is-flagged"></span>Đánh dấu</span>
              </div>
            </div>
            <button class="btn btn--cream btn--block" type="button" data-act="submit-exam">Nộp bài</button>
          </aside>
        </div>
      </div>`;
  }

  function buildExamResultHTML() {
    const result = state.exam.result || computeExamResult([], 0, new Date().toISOString(), false);
    const answeredCount = result.answers.filter((a) => a !== null).length;
    const unanswered = result.total - answeredCount;
    const scoreValue = result.score != null ? result.score : scoreFromCorrect(result.correct);
    const scoreText = formatScore(scoreValue);
    const leadPrefix = result.auto ? 'Hết giờ làm bài. ' : '';
    const lead = `${leadPrefix}Đúng ${result.correct}/${result.total} câu, trả lời ${answeredCount}/${result.total} câu trong ${formatElapsed(result.elapsedSec)}. Đáp án và giải thích ở bên dưới; câu sai được mở sẵn.`;

    const breakdownRows = chapters.map((c) => {
      const row = result.byChapter && result.byChapter.get(c.id);
      if (!row || row.total === 0) return '';
      const barPct = Math.round((row.correct / row.total) * 100);
      return `<div class="breakdown-row">
        <span class="breakdown-num">${pad2(c.id)}</span>
        <span class="breakdown-name">${esc(c.short)}</span>
        <span class="breakdown-bar" aria-hidden="true"><span style="width:${barPct}%"></span></span>
        <span class="breakdown-score">${row.correct}/${row.total}</span>
      </div>`;
    }).join('');

    const reviewItems = mockQuestions.map((q, i) => {
      const sel = result.answers[i];
      const correct = sel !== null && sel === q.answer;
      const statusText = correct ? 'Đúng' : (sel === null ? 'Bỏ trống' : 'Sai');
      const chapter = chapterById.get(q.chapter);
      const chosenText = sel === null ? '—' : answerLabel(q, sel);
      const correctText = answerLabel(q, q.answer);
      const options = q.options.map((text, oi) => {
        let cls = 'r-option';
        if (oi === q.answer) cls += ' is-correct';
        else if (oi === sel) cls += ' is-wrong';
        else cls += ' is-muted';
        return `<div class="${cls}"><span class="r-key" aria-hidden="true">${LETTERS[oi]}</span><span>${esc(text)}</span></div>`;
      }).join('');
      return `<details class="review-item ${correct ? 'is-correct' : 'is-wrong'}"${correct ? '' : ' open'}>
        <summary>
          <span class="review-num">${pad2(i + 1)}</span>
          <span class="review-status ${correct ? 'is-correct' : 'is-wrong'}">${statusText}</span>
          <span class="review-prompt">${esc(q.prompt)}</span>
          <span class="review-caret" aria-hidden="true">${ICON.chevron}</span>
        </summary>
        <div class="review-body">
          <p class="review-answers">Bài ${pad2(q.chapter)} · ${esc(chapter ? chapter.short : '')}${q.scenario === true ? ' · Tình huống' : ''} <span class="q-sep" aria-hidden="true"></span> Bạn chọn <strong>${chosenText}</strong> <span class="q-sep" aria-hidden="true"></span> Đáp án đúng <strong>${correctText}</strong></p>
          <div class="review-options">${options}</div>
          <div class="feedback ${correct ? 'is-correct' : 'is-wrong'}">
            <div class="feedback-head">
              <span class="feedback-icon" aria-hidden="true">${correct ? OPTION_ICON.check : OPTION_ICON.wrong}</span>
              <span class="feedback-title">${correct ? 'Đáp án đúng' : 'Vì sao'}</span>
            </div>
            <p class="feedback-text">${esc(q.explanation)}</p>
          </div>
        </div>
      </details>`;
    }).join('');

    return `
      <div class="result">
        <div class="result-head">
          <div>
            <p class="eyebrow">Kết quả thi thử · ${esc(DATA.course.code)}</p>
            <h1 class="result-title" tabindex="-1">Bạn được <span>${scoreText}</span>/${formatMaxScore()} điểm.</h1>
            <p class="result-lead">${esc(lead)}</p>
          </div>
          <div class="result-actions">
            <button class="btn btn--primary" type="button" data-act="retake-exam">Làm lại đề ${ICON.arrowRight}</button>
            <a class="btn btn--secondary" href="#lo-trinh">Về lộ trình</a>
          </div>
        </div>
        <dl class="result-stats">
          <div class="result-stat"><dt>Điểm bài thi</dt><dd>${scoreText}/${formatMaxScore()}</dd></div>
          <div class="result-stat"><dt>Số câu đúng</dt><dd>${result.correct}/${result.total}</dd></div>
          <div class="result-stat"><dt>Thời gian làm bài</dt><dd>${formatElapsed(result.elapsedSec)}</dd></div>
          <div class="result-stat"><dt>Bỏ trống</dt><dd>${unanswered}</dd></div>
        </dl>
        <div class="result-breakdown" aria-label="Kết quả theo bài">${breakdownRows}</div>
        <div class="review-head">
          <h2>Xem lại bài làm</h2>
          <p>Mở từng câu để xem đáp án và giải thích. Câu sai được mở sẵn.</p>
        </div>
        <div class="review-list">${reviewItems}</div>
      </div>`;
  }

  /* ---------------------------------------------------------------------
     Exam interactions
     --------------------------------------------------------------------- */
  function selectExamOption(index) {
    if (state.exam.phase !== 'active') return;
    const idx = state.exam.index;
    const q = mockQuestions[idx];
    if (!q || index < 0 || index >= q.options.length) return;
    state.exam.answers[idx] = index;
    renderExam();
    ensureTicker();
    const btn = $(`.option[data-index="${index}"]`, els.examRoot);
    if (btn) btn.focus({ preventScroll: true });
    announce(`Đã chọn ${answerLabel(q, index)}.`);
  }

  function goExamQuestion(i, opts = {}) {
    if (state.exam.phase !== 'active') return;
    if (i < 0 || i >= EXAM_TOTAL) return;
    state.exam.index = i;
    renderExam();
    ensureTicker();
    if (opts.scroll !== false) {
      const card = $('.question-card', els.examRoot);
      if (card) card.scrollIntoView({ block: 'start' });
    }
    const prompt = $('.question-prompt', els.examRoot);
    if (prompt) prompt.focus({ preventScroll: true });
  }

  function toggleExamFlag() {
    if (state.exam.phase !== 'active') return;
    const idx = state.exam.index;
    if (state.exam.flagged.has(idx)) state.exam.flagged.delete(idx);
    else state.exam.flagged.add(idx);
    renderExam();
    ensureTicker();
    const btn = $('[data-act="exam-flag"]', els.examRoot);
    if (btn) btn.focus({ preventScroll: true });
    announce(state.exam.flagged.has(idx) ? 'Đã đánh dấu câu để xem lại.' : 'Đã bỏ đánh dấu câu.');
  }

  function confirmSubmitExam() {
    if (state.exam.phase !== 'active') return;
    const unanswered = state.exam.answers.filter((a) => a === null).length;
    askDialog({
      title: 'Nộp bài thi?',
      body: unanswered > 0
        ? `Còn ${unanswered} câu chưa trả lời. Bạn vẫn muốn nộp bài và xem kết quả?`
        : `Bạn đã trả lời đủ ${EXAM_TOTAL} câu. Nộp bài để xem kết quả và đáp án.`,
      confirmLabel: 'Nộp bài',
      cancelLabel: 'Làm tiếp',
      onConfirm: () => submitExam(false)
    });
  }

  function confirmExitExam() {
    if (state.exam.phase !== 'active') return;
    askDialog({
      title: 'Thoát bài thi?',
      body: 'Bài thi đang làm dở sẽ bị hủy và không được tính kết quả.',
      confirmLabel: 'Thoát bài thi',
      cancelLabel: 'Ở lại làm tiếp',
      onConfirm: () => {
        abandonExam();
        renderExam();
        window.scrollTo(0, 0);
        const title = $('.exam-intro__title', els.examRoot);
        if (title) title.focus({ preventScroll: true });
      }
    });
  }

  /* ---------------------------------------------------------------------
     Global click handling (delegation)
     --------------------------------------------------------------------- */
  document.addEventListener('click', (e) => {
    const actionEl = e.target.closest('[data-act]');
    if (actionEl) {
      const act = actionEl.dataset.act;
      if (act !== 'filter' && act !== 'summary-todo' && act !== 'summary-wrong' && e.target.closest('summary')) return;
      switch (act) {
        case 'answer': answerPractice(Number(actionEl.dataset.index)); break;
        case 'prev': goPrevQuestion(); break;
        case 'next': goNextQuestion(); break;
        case 'bookmark': {
          if (!state.chapterId || state.summary) break;
          const q = byId.get(state.listIds[state.index]);
          if (!q) break;
          toggleBookmark(q.id);
          renderPractice();
          const btn = $('[data-act="bookmark"]', els.studyMain);
          if (btn) btn.focus({ preventScroll: true });
          break;
        }
        case 'reset-question': resetCurrentQuestion(); break;
        case 'qmap': goToQuestion(Number(actionEl.dataset.index)); break;
        case 'filter': applyFilter(actionEl.dataset.filter || 'all'); break;
        case 'reset-chapter': resetChapter(); break;
        case 'reset-all': closeMenu(); resetAll(); break;
        case 'summary-todo': {
          state.filter = 'todo';
          state.listIds = getFilteredIds(state.chapterId, 'todo');
          state.index = 0;
          state.summary = false;
          renderPractice();
          scrollToQuestionCard();
          focusQuestionPrompt();
          break;
        }
        case 'summary-wrong': {
          state.filter = 'wrong';
          state.listIds = getFilteredIds(state.chapterId, 'wrong');
          state.index = 0;
          state.summary = false;
          renderPractice();
          scrollToQuestionCard();
          focusQuestionPrompt();
          break;
        }
        case 'start-exam': startExam(); break;
        case 'view-last-result': viewLastResult(); break;
        case 'exam-option': selectExamOption(Number(actionEl.dataset.index)); break;
        case 'exam-prev': goExamQuestion(state.exam.index - 1); break;
        case 'exam-next': goExamQuestion(state.exam.index + 1); break;
        case 'exam-flag': toggleExamFlag(); break;
        case 'exam-sheet': {
          const i = Number(actionEl.dataset.index);
          goExamQuestion(i);
          break;
        }
        case 'submit-exam': confirmSubmitExam(); break;
        case 'exit-exam': confirmExitExam(); break;
        case 'retake-exam': startExam(); break;
        default: break;
      }
      return;
    }

    const anchor = e.target.closest('a[href^="#"]');
    if (!anchor) return;
    if (anchor.classList.contains('skip-link')) {
      e.preventDefault();
      const main = document.getElementById('main');
      if (main) { main.focus({ preventScroll: true }); main.scrollIntoView({ block: 'start' }); }
      return;
    }
    if (anchor.target === '_blank') return;
    e.preventDefault();
    const hash = anchor.getAttribute('href') || '#trang-chu';
    closeMenu();
    if (state.exam.phase === 'active' && hash !== '#thi-thu') {
      askDialog({
        title: 'Rời bài thi?',
        body: 'Bài thi đang làm dở sẽ bị hủy và không được tính kết quả.',
        confirmLabel: 'Rời bài thi',
        cancelLabel: 'Ở lại làm tiếp',
        onConfirm: () => {
          abandonExam();
          navigate(hash);
        }
      });
      return;
    }
    navigate(hash);
  });

  /* Change: mobile chapter switcher */
  document.addEventListener('change', (e) => {
    if (e.target && e.target.id === 'mobileChapterSelect') {
      const val = e.target.value;
      closeMenu();
      navigate('#' + val);
    }
  });

  /* Mobile menu toggle */
  if (els.menuToggle) {
    els.menuToggle.addEventListener('click', () => {
      const open = els.menuToggle.getAttribute('aria-expanded') !== 'true';
      setMenu(open);
    });
  }

  /* Keyboard shortcuts */
  document.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
    if (els.dialog && els.dialog.open) return;
    const target = e.target;
    const tag = target && target.tagName ? target.tagName.toLowerCase() : '';
    if (tag === 'input' || tag === 'select' || tag === 'textarea' || (target && target.isContentEditable)) return;

    if (e.key === 'Escape') {
      if (els.menuToggle && els.menuToggle.getAttribute('aria-expanded') === 'true') {
        closeMenu();
        els.menuToggle.focus();
        e.preventDefault();
      }
      return;
    }

    if (state.view === 'practice' && state.chapterId) {
      if (state.summary || state.listIds.length === 0) return;
      const q = byId.get(state.listIds[state.index]);
      if (!q) return;
      const key = e.key.toLowerCase();
      const digitIndex = /^[1-9]$/.test(key) ? Number(key) - 1 : -1;
      if (digitIndex >= 0 && digitIndex < q.options.length) {
        if (!store.progress[q.id]) {
          e.preventDefault();
          answerPractice(digitIndex);
        }
        return;
      }
      if (e.key === 'ArrowRight') { e.preventDefault(); goNextQuestion(); return; }
      if (e.key === 'ArrowLeft') { e.preventDefault(); goPrevQuestion(); return; }
      if (key === 'b') {
        e.preventDefault();
        toggleBookmark(q.id);
        renderPractice();
        const btn = $('[data-act="bookmark"]', els.studyMain);
        if (btn) btn.focus({ preventScroll: true });
        return;
      }
    }

    if (state.view === 'exam' && state.exam.phase === 'active') {
      const q = mockQuestions[state.exam.index];
      if (!q) return;
      const key = e.key.toLowerCase();
      const digitIndex = /^[1-9]$/.test(key) ? Number(key) - 1 : -1;
      if (digitIndex >= 0 && digitIndex < q.options.length) { e.preventDefault(); selectExamOption(digitIndex); return; }
      if (e.key === 'ArrowRight') { e.preventDefault(); goExamQuestion(state.exam.index + 1); return; }
      if (e.key === 'ArrowLeft') { e.preventDefault(); goExamQuestion(state.exam.index - 1); return; }
      if (key === 'b') { e.preventDefault(); toggleExamFlag(); return; }
    }
  });

  /* Before unload guard while an exam is active */
  window.addEventListener('beforeunload', (e) => {
    if (state.view === 'exam' && state.exam.phase === 'active') {
      e.preventDefault();
      e.returnValue = '';
    }
  });

  /* Close the mobile menu when resizing to desktop */
  window.addEventListener('resize', () => {
    if (window.innerWidth > 900 && els.mobileMenu && !els.mobileMenu.hidden) closeMenu();
  });

  /* Pause the visible timer when the page is hidden, resync on return */
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && state.exam.phase === 'active' && state.view === 'exam') {
      tick();
    }
  });

  window.addEventListener('hashchange', () => handleRoute(false));

  /* ---------------------------------------------------------------------
     Init
     --------------------------------------------------------------------- */
  refreshGlobalUI();
  handleRoute(true);
})();
