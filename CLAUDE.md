# Bebyo: ghi chú cho Claude

Trang web tĩnh. Repo https://github.com/vuongb749-gif/bebyo, nhánh `main`, làm thẳng trên main.
Lên mạng tại https://vuongb749-gif.github.io/bebyo/ (GitHub Pages, lấy từ nhánh `main`, thư mục gốc). Đổi xong chờ khoảng 1 đến 2 phút trang mới cập nhật.

## Làm việc với chủ trang
- Chủ trang nói tiếng Việt, không phải lập trình viên: trả lời tiếng Việt, đơn giản, không thuật ngữ.
- Sửa xong là commit và đẩy thẳng lên `main` luôn, không cần hỏi trước, không cần link xem trước (chủ trang yêu cầu ngày 03/12/2026). Đẩy xong gửi chủ trang link trang trên mạng.
- Trước khi đẩy, tự mở trang trên máy kiểm tra không lỗi.
- Không đưa mật khẩu, khóa bí mật hay thông tin cá nhân của khách vào repo vì trang công khai.

## Ghi nhớ lời chủ trang
- Sổ ghi nhớ nằm ngoài repo: `C:\Projects\bebyo-ghi-chu\GHI-NHO.md`. Trước khi làm việc gì cho Bebyo, đọc file đó và làm theo.
- Mỗi khi chủ trang nói điều gì về Bebyo, ghi ngay vào file đó kèm ngày. Không chép nội dung file đó vào repo vì repo công khai.

## Các file
- `index.html`: giao diện (màn hình chính, màn hình nói chuyện chia đôi, hộp biên bản). Nền trắng, màu vàng `#fde47f` cho nút chính.
- `app.js`: nghe giọng (SpeechRecognition của trình duyệt), dịch (MyMemory, miễn phí, bản thử), đọc to (speechSynthesis), agent kiểm lỗi (`kiemLoi`: con số, thuật ngữ), biên bản, nút "Dịch sai?" lưu trên máy (`bebyo-loi`).
- `thuat-ngu.js`: kho thuật ngữ theo ngành (`window.BEBYO_NGANH`). Thuật ngữ được thay trước khi dịch rồi kiểm lại sau khi dịch.
- Kiểm thử không cần micro: `window.__bebyo.batDau()` rồi `window.__bebyo.thu('vi', 'câu')`.
- Chưa có: chế độ mỗi người một điện thoại (cần máy chủ), nhận giọng từng người, dịch bằng giọng của chính mình, dịch AI chất lượng cao (cần tài khoản trả phí của chủ dự án).
