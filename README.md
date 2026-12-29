# Ôn thi Nhà nước & Pháp luật đại cương — THL1057

Website ôn tập tĩnh, không cần cài đặt hay build. Mở trực tiếp `index.html` bằng trình duyệt là dùng được.

## Nội dung

- **297 câu hỏi** chia theo 6 bài trong LMS, trong đó có **43 câu tình huống thực tế**:
  1. Nhà nước pháp quyền xã hội chủ nghĩa Việt Nam — 30 câu (3 tình huống)
  2. Bộ máy, chức năng và hình thức nhà nước CHXHCN Việt Nam — 53 câu (3 tình huống)
  3. Khái niệm, thuộc tính, nguồn và chức năng của pháp luật — 45 câu (3 tình huống)
  4. Quy phạm pháp luật, quan hệ pháp luật và thực hiện pháp luật — 34 câu (4 tình huống)
  5. Ý thức pháp luật, vi phạm pháp luật và trách nhiệm pháp lý — 62 câu (12 tình huống)
  6. Một số ngành luật chuyên ngành — 73 câu (18 tình huống)
- **Thi thử 40 câu — 60 phút** theo dạng thức đề thi kết thúc học phần (Quyết định số 4493/QĐ-ĐHQGHN ngày 24/11/2023):
  - Cấu trúc theo bài: 6 / 8 / 6 / 6 / 6 / 8 câu.
  - Độ khó: 20% dễ (8 câu) · 60% trung bình (24 câu) · 20% khó (8 câu).
  - 04 lựa chọn, 01 đáp án đúng mỗi câu; mỗi câu đúng 0,25 điểm, thang điểm 10, làm tròn đến 1 chữ số thập phân.
  - Có 18 câu tình huống thực tế trong đề thi thử.
- Câu hỏi gồm trắc nghiệm 2–5 lựa chọn trong luyện tập, nhận định Đúng/Sai và câu tình huống thực tế; có đáp án và giải thích ngắn.

Nguồn biên tập: các tệp trong thư mục `Test/` (ngân hàng câu hỏi theo bài, bộ nhận định Đúng/Sai, đề minh họa, bản ôn cuối kỳ), nội dung học phần trong `lms/`, dạng thức đề thi kết thúc học phần THL1057 và ngân hàng 218 câu tham khảo nhúng trong ứng dụng `phi-maclaurin.tretrauit.me` (đã lọc trùng, bỏ câu lỗi và kiểm tra lại đáp án trước khi đưa vào).

## Tính năng

- Luyện theo từng bài: chọn đáp án là thấy kết quả và giải thích ngay.
- Bộ lọc trong mỗi bài: Tất cả, Tình huống, Chưa làm, Câu sai, Đã lưu.
- Đánh dấu câu để xem lại; bảng câu hỏi cho biết trạng thái từng câu.
- Tổng kết cuối bài: số đúng, câu sai, câu chưa làm; làm lại nhanh câu sai.
- Thi thử 40 câu trong 60 phút: đồng hồ đếm ngược, đánh dấu câu, nộp bài, tự nộp khi hết giờ; đáp án chỉ mở sau khi nộp; kết quả quy đổi thang điểm 10.
- Lưu tiến độ, câu đã lưu và kết quả thi thử gần nhất bằng `localStorage` trên trình duyệt. Không có tài khoản, không gửi dữ liệu đi đâu.
- Phím tắt khi làm bài: `1`–`4` chọn đáp án, `←`/`→` chuyển câu, `B` lưu/đánh dấu câu.
- Giao diện responsive từ 320px; font Hanken Grotesk nhúng sẵn nên chạy được cả khi mở bằng `file://`.

## Cấu trúc

```
index.html               Trang chính (home + khung luyện tập + khung thi thử)
assets/
  styles.css             Giao diện
  fonts.css              Font Hanken Grotesk nhúng dạng data URI
  app.js                 Toàn bộ logic luyện tập / thi thử / định tuyến
  questions.js           Dữ liệu đã build (tự sinh, không sửa tay)
  favicon.svg, share.jpg
  fonts/                 File woff2 gốc dùng để sinh fonts.css
data/
  chapters.json          Thông tin 6 bài
  bai-1.json … bai-6.json
  mock.json              Đề thi thử 40 câu + ma trận chương, độ khó
scripts/
  build_data.py          Kiểm tra dữ liệu (kể cả ma trận đề) và sinh assets/questions.js
  build_fonts.py         Sinh assets/fonts.css từ assets/fonts/*.woff2
```

## Chỉnh sửa câu hỏi

1. Sửa `data/bai-1.json` … `data/bai-6.json` (mỗi câu là một object JSON; `answer` là chỉ số đáp án đúng, tính từ 0; thêm `"scenario": true` nếu là câu tình huống thực tế).
2. Sửa `data/mock.json` nếu muốn đổi danh sách câu hoặc độ khó của đề thi thử.
3. Chạy `python scripts/build_data.py`; script sẽ kiểm tra đủ 40 câu, đúng ma trận chương 6/8/6/6/6/8, độ khó 8/24/8, mỗi câu 4 lựa chọn và build lại `assets/questions.js`.
4. Nếu đổi số câu, cập nhật các số đang hiển thị tĩnh trong `index.html` (hero, thẻ bài) để trang không bị nhảy số trước khi JavaScript chạy.

## Ghi chú

- Đây là tài liệu ôn tập tham khảo, không thay thế văn bản pháp luật hiện hành.
- Kết quả thi thử chỉ lưu trên trình duyệt đang dùng; xoá dữ liệu trình duyệt hoặc đổi máy sẽ mất tiến độ.
