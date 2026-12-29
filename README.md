# Ôn thi Nhà nước & Pháp luật đại cương — THL1057

Website ôn tập tĩnh, không cần cài đặt hay build. Mở trực tiếp `index.html` bằng trình duyệt là dùng được.

## Nội dung

- **206 câu hỏi** chia theo 6 bài trong LMS:
  1. Nhà nước pháp quyền xã hội chủ nghĩa Việt Nam — 22 câu
  2. Bộ máy, chức năng và hình thức nhà nước CHXHCN Việt Nam — 30 câu
  3. Khái niệm, thuộc tính, nguồn và chức năng của pháp luật — 33 câu
  4. Quy phạm pháp luật, quan hệ pháp luật và thực hiện pháp luật — 31 câu
  5. Ý thức pháp luật, vi phạm pháp luật và trách nhiệm pháp lý — 49 câu
  6. Một số ngành luật chuyên ngành — 41 câu
- **Đề thi minh họa THL1057**: 20 câu, 30 phút, giữ nguyên thứ tự và đáp án gốc.
- Câu hỏi gồm trắc nghiệm 2–5 lựa chọn và nhận định Đúng/Sai, có đáp án và giải thích ngắn. Các câu ngoài đề minh họa được biên tập đáp án, giải thích theo nội dung bài giảng.

Nguồn biên tập: các tệp trong thư mục `Test/` (ngân hàng câu hỏi theo bài, bộ nhận định Đúng/Sai, đề minh họa, bản ôn cuối kỳ) và nội dung học phần trong `lms/`.

## Tính năng

- Luyện theo từng bài: chọn đáp án là thấy kết quả và giải thích ngay.
- Bộ lọc trong mỗi bài: Tất cả, Chưa làm, Câu sai, Đã lưu.
- Đánh dấu câu để xem lại; bảng câu hỏi cho biết trạng thái từng câu.
- Tổng kết cuối bài: số đúng, câu sai, câu chưa làm; làm lại nhanh câu sai.
- Thi thử 20 câu trong 30 phút: đồng hồ đếm ngược, đánh dấu câu, nộp bài, tự nộp khi hết giờ; đáp án chỉ mở sau khi nộp.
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
  chapters.json          Thông tin 6 bài và danh sách ID câu của đề minh họa
  bai-1.json … bai-6.json
scripts/
  build_data.py          Kiểm tra dữ liệu và sinh assets/questions.js
  build_fonts.py         Sinh assets/fonts.css từ assets/fonts/*.woff2
```

## Chỉnh sửa câu hỏi

1. Sửa `data/bai-1.json` … `data/bai-6.json` (mỗi câu là một object JSON; `answer` là chỉ số đáp án đúng, tính từ 0).
2. Chạy `python scripts/build_data.py` để kiểm tra và build lại `assets/questions.js`.
3. Nếu đổi số câu, cập nhật các số đang hiển thị tĩnh trong `index.html` (hero, thẻ bài) để trang không bị nhảy số trước khi JavaScript chạy.

## Ghi chú

- Đây là tài liệu ôn tập tham khảo, không thay thế văn bản pháp luật hiện hành.
- Kết quả thi thử chỉ lưu trên trình duyệt đang dùng; xoá dữ liệu trình duyệt hoặc đổi máy sẽ mất tiến độ.
