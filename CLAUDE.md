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
- `gioi-thieu.html`: trang giới thiệu (trang phụ, chủ trang muốn trang đầu vào thẳng ứng dụng, 03/12/2026) (làm bằng skill scroll-craft, bố cục hai cột Việt | Anh với vạch giữa; câu chạy qua vạch thì đổi tiếng; phần cuối cho gõ thử một câu, dịch thật bằng MyMemory và kiểm con số). Dùng `scrollcraft.js`/`scrollcraft.css` (bộ máy cuộn, không sửa). Bản nháp và ảnh kiểm tra nằm ngoài repo ở `C:/Projects/bebyo-ghi-chu/scrollcraft/builds/bebyo/`. Không ghi số liệu, nhận xét khách hay đối tác tự bịa.
- `index.html`: ứng dụng phiên dịch, là trang đầu (màn hình chính, màn hình nói chuyện chia đôi, hộp biên bản). Nền trắng, màu vàng `#fde47f` cho nút chính.
- `app.js`: nghe giọng (SpeechRecognition của trình duyệt, tự dừng sau 20 giây, không kẹt nút), gõ tay (nút ⌨, máy không nghe được giọng thì chỉ hiện ô gõ), dịch miễn phí (MyMemory, chia đoạn 450 ký tự, thử lại một lần, dự phòng bộ dịch có sẵn trong Chrome `Translator`, nhớ 300 câu đã dịch ở `bebyo-nho2`), đọc to (speechSynthesis, chia đoạn 180 ký tự, nút Tự đọc), giữ màn hình sáng (wakeLock), agent kiểm lỗi (`kiemLoi`: `giaTri` đọc con số ra giá trị thật nên "2 tỷ 5" = "2.5 billion", "15 nghìn" = "15,000"; đơn vị %, m2, đô; thuật ngữ), nút Sửa câu, Thử lại, biên bản lưu trên máy (`bebyo-cuoc`, xem lại ở màn hình chính), nút "Dịch sai?" (`bebyo-loi`).
- Hai cách nghe (`cheDoNghe`, lưu ở `bebyo-cach-nghe`, chọn ở màn hình chính hoặc nút 🎙 trên thanh giữa): `tu-dong` nghe liên tục, mỗi câu xong tự dịch và đọc, rồi chuyển sang nghe người kia (`chayTuDong`); chạm nút bên mình để giành lượt; máy đọc thì tạm ngừng nghe để không nghe lại giọng đọc; nghe rất không chắc (`confidence` < 0,4) thì không dịch bừa mà chuyển bên. `bam`: bấm nói, bấm dừng thì dịch trọn đoạn (trình duyệt tự ngắt thì nghe tiếp, giữ phần đã nghe, tối đa 5 phút).
- Dịch MyMemory gọi kèm `mt=1&onlyprivate=1` để chỉ lấy máy dịch; kho câu chung của họ hay sai hẳn nghĩa.
- Kiểm thử micro giả: tạo tạm một bản `index.html` có `webkitSpeechRecognition` giả đọc câu từ `window.__kichBan`, thử xong thì xóa, không đẩy lên.
- Không dùng cú pháp mới mà iPhone cũ không chạy (ví dụ tìm lùi `(?<=...)` trong biểu thức chính quy).
- `thuat-ngu.js`: kho thuật ngữ theo ngành (`window.BEBYO_NGANH`). Thuật ngữ được thay trước khi dịch rồi kiểm lại sau khi dịch.
- Kiểm thử không cần micro: `window.__bebyo.batDau()` rồi `window.__bebyo.thu('vi', 'câu')`.
- Chưa có: chế độ mỗi người một điện thoại (cần máy chủ), nhận giọng từng người, dịch bằng giọng của chính mình, dịch AI chất lượng cao (cần tài khoản trả phí của chủ dự án).
