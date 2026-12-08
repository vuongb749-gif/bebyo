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
- `gioi-thieu.html`: trang giới thiệu (trang phụ; trang đầu vào thẳng ứng dụng theo yêu cầu chủ trang 03/12/2026). Một cột theo khuôn điện thoại (rộng tối đa 520px), cùng màu và kiểu chữ với ứng dụng, không chia đôi Việt | Anh. Nút VI/EN trên cùng đổi toàn bộ chữ (lớp `.v`/`.e`, nhớ ở `bebyo-ngon-ngu`). Có ô gõ thử dịch thật bằng MyMemory và kiểm con số. Không ghi số liệu, nhận xét khách hay đối tác tự bịa.
- `index.html`: ứng dụng phiên dịch, là trang đầu. Màn hình chính có nút VI/EN (chữ hai bản trong lớp `.v`/`.e`, tên chủ đề lấy `NGANH[k].en`, hàm `datNgonNgu` trong app.js, nhớ chung `bebyo-ngon-ngu` với trang giới thiệu); màn hình nói chuyện vốn đã có nửa Việt nửa Anh nên không đổi (màn hình chính, màn hình nói chuyện chia đôi, hộp biên bản). Nền trắng, màu vàng `#fde47f` cho nút chính.
- `app.js`: nghe giọng (SpeechRecognition của trình duyệt, tự dừng sau 20 giây, không kẹt nút), gõ tay (nút ⌨, máy không nghe được giọng thì chỉ hiện ô gõ), dịch miễn phí (MyMemory, chia đoạn 450 ký tự, thử lại một lần, dự phòng bộ dịch có sẵn trong Chrome `Translator`, nhớ 300 câu đã dịch ở `bebyo-nho2`), đọc to (speechSynthesis, chia đoạn 180 ký tự, nút Tự đọc), giữ màn hình sáng (wakeLock), agent kiểm lỗi (`kiemLoi`: `giaTri` đọc con số ra giá trị thật nên "2 tỷ 5" = "2.5 billion", "15 nghìn" = "15,000"; đơn vị %, m2, đô; thuật ngữ), nút Sửa câu, Thử lại, biên bản lưu trên máy (`bebyo-cuoc`, xem lại ở màn hình chính), nút "Dịch sai?" (`bebyo-loi`).
- Hai cách nghe (`cheDoNghe`, lưu ở `bebyo-cach-nghe`, chọn trong bảng Cài đặt `#cai-dat`): `tu-dong` nghe liên tục, mỗi câu xong tự dịch và đọc, rồi chuyển sang nghe người kia (`chayTuDong`); chạm nút bên mình để giành lượt; máy đọc thì tạm ngừng nghe để không nghe lại giọng đọc; nghe rất không chắc (`confidence` < 0,4) thì không dịch bừa mà chuyển bên. `bam`: bấm nói, bấm dừng thì dịch trọn đoạn (trình duyệt tự ngắt thì nghe tiếp, giữ phần đã nghe, tối đa 5 phút).
- Dịch MyMemory gọi kèm `mt=1&onlyprivate=1` để chỉ lấy máy dịch; kho câu chung của họ hay sai hẳn nghĩa.
- Kiểm thử micro giả: tạo tạm một bản `index.html` có `webkitSpeechRecognition` giả đọc câu từ `window.__kichBan`, thử xong thì xóa, không đẩy lên.
- Không dùng cú pháp mới mà iPhone cũ không chạy (ví dụ tìm lùi `(?<=...)` trong biểu thức chính quy).
- `thuat-ngu.js`: kho thuật ngữ theo ngành (`window.BEBYO_NGANH`). `dichCau` dịch CÙNG LÚC câu sạch và câu có chèn thuật ngữ, lấy bản giữ đúng nhiều thuật ngữ hơn (`diemThuatNgu`, cách viết khác ở `DONG_NGHIA`), bằng nhau thì lấy câu sạch. Không chỉ chèn thuật ngữ: chấm thật 05/12/2026, câu chèn lẫn hai thứ tiếng làm máy dịch rối ("How much is the đặt cọc" ra "Số tiền đặt pố").
- Dịch chính là Google (`dichGoogle`, 04/12/2026: nhanh 0,2–0,6 giây), MyMemory dự phòng chạy đua khi Google chậm/hỏng. Trước khi dịch: `tienRoVi` ("3 tỷ 2" thành "3,2 tỷ đồng"), `TRUOC_VI`. Sau khi dịch: `SUA_VI_EN`, `SUA_EN_VI`, `lamMuotVi` (`MUOT_VI`: bỏ kiểu dịch từng chữ; xưng "em" thì "bạn" thành "em"). Chấm chất lượng bằng 44 câu thật hai chiều (script cham.mjs trong sổ riêng), xem câu máy đọc chứ không chỉ chữ.
- Câu hỏi và câu đáp ngắn (chấm thật 05/12/2026): bỏ "em" ở cuối rồi máy dịch hiểu "căn này còn trống không" thành câu kể, nên câu gốc là câu hỏi (`laCauHoiVi`, dùng chung các mẫu của bộ đoán lượt `VI_HOI`...) thì thêm "?" trước khi dịch (`themDauHoi`). Câu đáp ngắn ("dạ không ạ" còn "Không" ra "Are not", "Có" ra "Have") dùng bản dịch sẵn `DAP_NGAN` ("No.", "Yes.", "Not yet."...). Chiều Anh sang Việt không thêm "?" (thử thật: dịch kém hơn).
- Kiểm thử không cần micro: `window.__bebyo.batDau()` rồi `window.__bebyo.thu('vi', 'câu')`.
- Chưa có: chế độ mỗi người một điện thoại (cần máy chủ), nhận giọng từng người trên điện thoại (máy tính đã có, xem "Giọng của bạn"), dịch bằng giọng của chính mình, dịch AI chất lượng cao (cần tài khoản trả phí của chủ dự án).

## Hai bên tách biệt (08/12/2026, MẶC ĐỊNH và là cách dùng duy nhất người dùng thấy)
- Chủ dự án: bỏ việc máy/AI đoán ai đang nói, không cần phức tạp nữa. Ai nói thì bấm nút bên mình (người Việt `#mic-vi`, khách `#mic-en`), tránh trùng lặp.
- Ngừng 3 giây (`HB_NGUNG`, đúng 3 giây theo yêu cầu) là tự dịch đoạn vừa nói. Máy VẪN NGHE trong lúc dịch và đọc (`docTo` không tắt máy nghe khi `cheDoNghe === 'hai-ben'`): nói tiếp thì đoạn sau được giữ, dịch song song nhưng ghi biên bản và đọc to đúng thứ tự (`hb.chuoiGhi`, `hb.chuoiDoc`). Bấm lại nút bên mình là dừng và dịch ngay phần vừa nói; bấm nút bên kia là dịch phần đang nói dở rồi chuyển bên (chờ 250 ms cho máy nhả micro).
- Gom phiên (chủ dự án thử thật 08/12/2026, thấy chưa ổn: không được tách nhiều đoạn ngắn): phiên 1 chạy khi ngừng 3 giây; trong lúc một phiên đang dịch và đọc (`hb.ban` > 0) thì ngừng 3 giây KHÔNG gửi, mọi lời nhận được gom lại; phiên đó xong (`hbKhiRanh`) là gửi hết một lần thành phiên 2 (người đó còn đang nói thì chờ ngừng đủ 3 giây rồi gửi hết). Bấm dừng hay đổi bên thì vẫn gửi ngay.
- Code: `hbBam`, `hbNghe` (mở lại máy nghe ngay khi trình duyệt tự ngắt, phần chưa gửi giữ ở `hb.cho`), `hbKetQua`, `hbPhanMoi` (phần mới của lần nghe, bỏ phần đã gửi theo chữ đầu, lệch thì theo số chữ), `hbGuiDoan`, `hbGui` (cũng nhận câu gõ tay qua `xuLy`).
- Tiếng vọng: máy nghe trong lúc máy đọc nên có thể nghe lại tiếng đọc. Đoạn nghe được hoàn toàn trong lúc đọc (hoặc 0,8 giây sau) mà nửa số chữ trùng với 4 câu vừa đọc, hoặc độ chắc dưới 0,6, thì bỏ (`hbLaTiengVong`). Chưa thử trên điện thoại thật; nếu vẫn nghe lại tiếng đọc thì giảm âm lượng hoặc dùng tai nghe cho khách.
- Bố cục: hai nửa giống nhau, mỗi nửa một nút lớn (đen: chờ; xanh có sóng: đang nghe, kèm dòng "Ngừng 3 giây là dịch · bấm để dừng"), nửa đang nghe sáng vàng nhạt (`.luot`), nửa đang được đọc cho nghe có nhãn "Đang đọc cho bạn" / "Reading aloud" (`.dang-doc`). Không còn thanh nghe chung; máy tính hai cột, mỗi cột một nút cùng hàng.
- Cách cũ (`tu-dong` máy tự đoán, `bam`, AI lọc tiếng, Luôn nghe tiếng Việt) bị ẩn bằng CSS, code giữ lại cho bài thử: đặt `localStorage['bebyo-cach-nghe-2']` = `"tu-dong"`. Khóa cũ `bebyo-cach-nghe` không còn đọc, nên máy người dùng nào cũng vào cách mới. Có thể xóa hẳn code cũ sau khi chủ dự án dùng ổn.
- Bài thử: `bebyo.mjs` khối "Hai bên tách biệt"; thử riêng nhanh `C:/Projects/bebyo-ghi-chu/cong-cu/thu-hai-ben.mjs` (đặt ANH_DIR để chụp màn hình).

## Một lệnh làm hết (từ 03/12/2026)
- Trong Claude: gõ `/bebyo <việc cần làm>` (skill ở `C:\Users\Admin\.claude\skills\bebyo\SKILL.md`).
- Trên máy: `node C:\Projects\bebyo-ghi-chu\cong-cu\bebyo.mjs "lời nhắn"` hoặc bấm đúp `C:\Projects\bebyo-ghi-chu\DAY-LEN-BEBYO.cmd`. Lệnh tự chặn file riêng tư (số điện thoại, khóa bí mật, sổ khách), thử trên khuôn điện thoại (phông chữ, VI/EN, kiểm con số, vào màn hình nói chuyện, dịch thật, trang giới thiệu, lỗi trong trang), đạt hết mới commit, đẩy lên main, chờ trang lên mạng rồi in link. `... bebyo.mjs kiem-tra` chỉ kiểm tra.
- Sổ khách hàng: `C:\Projects\bebyo-ghi-chu\khach-hang\KHACH-HANG.md`, không bao giờ vào repo.

## Giao diện (giống Bydeso)
- Phông Be Vietnam Pro lưu tại chỗ trong `phong-chu/` (giấy phép SIL OFL), không gọi Google Fonts, nên chữ hiện ổn định cả khi mạng chậm.
- Nền trắng, chữ `#141414`, chữ phụ `#5f5f5a`, viền `#e6e6e1`; vàng `#fde47f` làm điểm nhấn (vạch dưới tiêu đề, chủ đề đang chọn), xanh lá `#15803d` cho thanh đang nghe, nút chính màu đen. Biểu tượng là hình SVG nét mảnh (`NET`, `hinh()` trong app.js), không dùng emoji. Thiết kế lại 04/12/2026, xem mục cuối. Luôn giữ nền sáng kể cả khi trình duyệt bật chế độ tối (`color-scheme: only light`).

## Tính năng học từ các ứng dụng dịch khác (03/12/2026)
- Câu nói nhanh (nút "Câu nhanh" trên thanh công cụ): mỗi ngành trong `thuat-ngu.js` có `cau: [[tiếng Việt, tiếng Anh], ...]` đã dịch sẵn; bấm là hiện cho khách và đọc to, không cần mạng (`noiSan` trong app.js). Ngành khác Xã giao thì kèm cả câu Xã giao. Chỉ thêm câu đã dịch kỹ, không ghi số liệu hay pháp lý chưa chắc.
- Phóng to: bản dịch hiện cả màn hình, quay về phía người nghe (`phongTo`).
- Đọc chậm (trong Cài đặt, lưu `bebyo-cham`, tốc độ x0,72) và Chép bản dịch.

## Tự động hoàn toàn và chuyển động (03/12/2026)
- Chế độ tự động: bấm "Bắt đầu" là nghe ngay, ngừng nói là dịch rồi đọc bằng ngôn ngữ kia. Cách chờ và cách đoán người nói tiếp đã thay (xem "Tốc độ" và "Rà soát lớn 04/12/2026"). Có bản dịch thì rung nhẹ (Android).
- Giới hạn của bản miễn phí: trình duyệt chỉ nghe một ngôn ngữ mỗi lần, không tự nhận ra ai đang nói. Muốn tự nhận ngôn ngữ và phân biệt từng người (kể cả cùng ngôn ngữ) cần dịch vụ nhận giọng nói AI trả phí qua một máy chủ nhỏ (chủ dự án chưa quyết).
- Chuyển động: nửa màn hình đang tới lượt sáng vàng nhạt có vạch vàng; nút micro có sóng âm nhảy theo lời nói, vệt quét khi đang dịch, loa đập khi đang đọc; câu mới trượt lên; con trỏ nhấp nháy sau chữ đang nghe. Màn hình chính hiện dần; trên điện thoại nút Bắt đầu dính sát cuối màn hình. Chạy cả khi máy tắt hiệu ứng (như Bydeso): không thêm luật `prefers-reduced-motion` tắt chuyển động.
- Thanh giữa: một dòng, kéo ngang để xem hết nút, "Kết thúc" luôn ở bên phải.
- Kiểm thử tự động có micro giả trong `cong-cu/bebyo.mjs` (khách nói trước, rồi một người nói hai câu liền).

## Trò chuyện không cần bấm (03/12/2026, chủ dự án nhấn mạnh)
- Chủ dự án không muốn bấm gì trong lúc nói chuyện: chỉ chọn chế độ Trò chuyện, đặt máy giữa bàn, nói xong khoảng 2 giây là tự dịch và đọc. Đừng thêm bước bấm gửi, bấm xong, bấm nói.
- Trang đầu: chủ đề + một nút lớn "Trò chuyện" (luôn chế độ tự động). Bấm để nói, nhóm 3 người (sắp có, cần AI), mỗi người một máy (sắp có) nằm trong "Tùy chọn khác".
- Màn hình trò chuyện chế độ tự động (`#noi-chuyen.tu-dong`): MỘT thanh nghe chung `#thanh-nghe` ở dưới cùng (hàm `datThanhNghe` trong app.js), không còn nút nghe ở mỗi nửa (trừ nút English phía khách ở chế độ Luôn nghe tiếng Việt, xem cuối file). Thanh cho biết đang nghe tiếng nào, đang dịch, đang đọc; chạm để tạm dừng; nút VI/EN để chọn tay. Chỉ câu mới nhất hiện các nút phụ.
- Giữ đúng người đang nói (chủ dự án yêu cầu 03/12/2026): nói xong, ngừng suy nghĩ rồi nói tiếp vẫn nghe đúng ngôn ngữ đó; KHÔNG tự nhảy sang người kia khi im lặng hay sau khi dịch. Chỉ đổi ngôn ngữ khi nghe thấy ngôn ngữ kia (câu tiếng Anh không dấu lúc đang nghe tiếng Việt, hoặc máy nghe rất không chắc thì mời nói lại).
- Đã rà soát 03/12/2026: dịch tiếng Anh sang tiếng Việt (MyMemory) ra đúng nghĩa khi câu tiếng Anh nghe đúng. Chỗ hỏng là khâu NGHE: máy nghe miễn phí mỗi lúc chỉ nghe một thứ tiếng; người Việt nói lúc máy đang nghe tiếng Anh thì ra câu tiếng Anh vô nghĩa mà vẫn báo chắc chắn 100% (Edge luôn báo 1.00), dịch ra tiếng Việt vô nghĩa. Vì vậy có chạm vào phía mình (nửa màn hình / cột) để chọn tiếng, chữ hướng dẫn trên thanh nói rõ. Tự nhận tiếng thật sự cần chế độ AI (xem phương án Soniox trong sổ riêng).
- Thuật ngữ khi dịch tiếng Anh sang tiếng Việt dò cả mọi ngành; `SUA_EN_VI` sửa "cuốn sách màu hồng" thành "sổ hồng", "sách đỏ" thành "sổ đỏ".
- Không thử bằng micro thật khi chưa được chủ dự án đồng ý: Edge chạy tự động vẫn nghe micro thật của máy, không nhận file âm thanh giả.
- Máy tính (rộng từ 900px): giữ kiểu điện thoại nhưng trải ngang. Trang đầu hai cột (`.cot-trai` có ba bước `.ba-buoc`, `.cot-phai` có nút Trò chuyện); trên điện thoại hai lớp này là `display: contents` nên không đổi gì. Trò chuyện: thanh công cụ trên, hai cột Bạn · Tiếng Việt (trái) và Khách · English (phải) không lộn ngược, thanh nghe chung dưới cùng.

## AI trên máy (03/12/2026, chủ dự án yêu cầu: tích hợp AI vào bản miễn phí, lọc âm thanh tốt hơn)
- Công tắc "AI lọc tiếng trên máy" ở trang đầu (`#nut-ai-chinh`) và mục AI trong bảng Cài đặt (`#nut-ai`); nhớ ở `bebyo-ai`. Mặc định tắt vì lần đầu tải khoảng 150 MB.
- `ai-nghe.js` (worker): Whisper base fp16 (onnx-community, giấy phép MIT) qua transformers.js 4.3.2 từ jsdelivr, chạy trên chip đồ họa (WebGPU có shader-f16). Không có thì báo "chưa chạy AI nhanh được", không chạy bằng bộ xử lý thường (đo 6 giây trở lên một câu, quá chậm).
- Micro thứ hai (getUserMedia: lọc ồn, khử vọng, tự cân âm lượng, cắt dưới 85 Hz) chạy song song với máy nghe của trình duyệt, giữ 30 giây gần nhất trong bộ nhớ (`aiLayDoan`). Mỗi câu: dịch trước, đồng thời AI nghe lại đoạn âm thanh. AI thấy nhầm tiếng thì: khách nói tiếng Anh thì dùng chữ AI ghi lại (`muc.ai`); người Việt nói lúc máy nghe tiếng Anh thì chuyển sang tiếng Việt và mời nói lại (AI ghi tiếng Việt còn kém). Đo trên máy chủ dự án: nhận tiếng khoảng 2 giây, ghi lại câu tiếng Anh khoảng 4 giây.
- Chưa thử trên điện thoại thật: một số điện thoại không cho hai bên cùng nghe micro; khi đó `aiLayDoan` thấy im lặng, báo một lần và dùng cách nghe thường.
- Kiểm tra: `bebyo.mjs` dùng hồ sơ trình duyệt `cong-cu/.ho-so-ai` (giữ bộ AI đã tải) và mẫu âm thanh `cong-cu/mau-am-thanh/` (nguồn trong NGUON.txt); móc thử `__bebyo.aiKiem`, `aiDoanThu`.

## Tốc độ và điện thoại (03/12/2026, chủ dự án: có tiếng đọc trong khoảng 3 giây, chạy tốt trên điện thoại)
- Ngừng nói: câu đã chốt gửi sau 0,8 giây, câu còn nghe dở gửi sau 1,2 giây; gửi ngay bằng chữ đang có và tắt máy nghe (abort), không chờ trình duyệt báo xong. Ngừng ngắn 0,5 giây thì dịch trước và cho AI nghe trước (`lamTruoc`), `dich` dùng chung lần gọi đang dở (`dangDichDo`). Dịch chờ tối đa 6 giây rồi thử lại sau 0,3 giây. Đo trong bài kiểm tra: khoảng 1,2 giây từ lúc ngừng nói tới lúc có bản dịch.
- Điện thoại (`LA_DT`): không mở micro thứ hai cho AI vì điện thoại chỉ cho một bên nghe micro (mở thêm thì máy nghe giọng nói không nghe được gì). AI chỉ dùng trên máy tính; trên điện thoại ô AI ghi rõ lý do.
- Mở trong Zalo, Facebook, TikTok... hoặc trình duyệt không nghe được: khung đỏ `#mo-trinh-duyet` chỉ cách mở bằng Chrome (Android) hoặc Safari (iPhone), có nút chép đường dẫn.

## Dịch cuốn chiếu, phụ đề, cài ứng dụng (03/12/2026, chủ dự án: nghe nhạy và trả kết quả ngay như nói chuyện với Claude)
- Chủ dự án dùng điện thoại Android, mở bằng Chrome: ưu tiên sửa và đo trên Android Chrome. Khách sẽ trả theo gói tháng (bản miễn phí để thử). Làm giai đoạn 1 (miễn phí) trước, giai đoạn 2 (Soniox, giọng đọc Việt tự nhiên) khi chủ dự án có chìa khóa.
- Trong `chayTuDong`: trình duyệt chốt cụm nào (`kq.ds`) là `dichCum` dịch ngay cụm đó. Phụ đề trực tiếp `.tin.cua-ban.phu-de` bên người nghe (bản dịch các cụm + chữ gốc đang nghe dở `.pd-goc`), bỏ đi khi câu đã gửi.
- Câu nhiều cụm: lúc ngừng 0,5 giây (`lamTruoc`) dịch luôn cả câu; khi gửi (`dichSan`) ưu tiên bản cả câu (liền mạch hơn), quá 0,6 giây chưa có thì ghép các cụm. Câu một cụm dùng bản đã dịch sẵn.
- Không đọc to: nghe lại ngay khi gửi câu, không chờ dịch (`tiep`), và `xuLy` chỉ khóa nghe (`dangDich`) khi có đọc to hoặc không ở chế độ tự động. Mỗi bước chỉ mở khóa `dangDich` do chính nó khóa (lỗi cũ: dịch xong mở khóa lúc AI đang kiểm câu sau).
- Đo thời gian thật: mỗi câu lưu `treDich` (từ lúc ngừng nói tới có bản dịch) và `treDoc` (tới lúc bắt đầu đọc), chỉ là con số. Biên bản hiện dòng trung bình `.bb-so` và số của từng câu, để chủ dự án đọc trên điện thoại thật.
- Cài ra màn hình chính: `manifest.webmanifest`, `sw.js` (ưu tiên mạng, mất mạng thì dùng bản đã lưu; không giữ lại yêu cầu dịch và AI), biểu tượng `bieu-tuong-*.png` (vàng `#fde47f`, chữ B đen). Đổi file nhiều thì đổi tên bộ nhớ trong `sw.js` (đang là `bebyo-v2`, đổi 04/12/2026).
- `chinh-sach.html`: trang quyền riêng tư song ngữ (dữ liệu đi đâu). Thêm dịch vụ gửi âm thanh ra ngoài (Soniox...) hoặc giữ giọng thật thì phải sửa trang này và xin đồng ý trước.
- Bài kiểm tra mới: câu dài ba cụm nói liền (phụ đề có bản dịch trong lúc nói, ghép đúng một câu, dưới 1,5 giây), giả lập Android tự tắt máy nghe sau mỗi câu (mở lại dưới 0,4 giây, không mất câu), file cài ứng dụng, trang quyền riêng tư. Đo gần nhất: bản dịch cả câu 0,8 đến 1,4 giây sau khi ngừng nói (tùy mạng), máy nghe mở lại sau dưới 10 ms.

## Dịch bằng Microsoft Azure (04/12/2026, chủ dự án chọn để dịch không bị giới hạn 5.000 chữ/ngày của MyMemory)
- Thứ tự dịch (`dichMotDoan`): máy chủ Bebyo (`dichAzure`, Azure Translator gói F0 miễn phí 2 triệu chữ/tháng, hết thì tự dừng không trừ tiền) → MyMemory → bộ dịch có sẵn của trình duyệt. MyMemory hết lượt thì nhớ trong ngày (`bebyo-het-luot`), không hỏi lại.
- Máy chủ: `may-chu-dich/worker.js` (Cloudflare Worker, công khai được vì không chứa chìa khóa). Ô bí mật `AZURE_KEY`, chữ `AZURE_REGION`. Chỉ nhận từ trang Bebyo và localhost, câu tối đa 1.500 chữ, khoảng 90 lần mỗi phút mỗi máy. Trang gửi dạng `text/plain` để khỏi hỏi trước máy chủ.
- Địa chỉ máy chủ đặt ở `MAY_CHU_DICH` trong app.js (đang trống, chờ chủ dự án làm theo `C:\Projects\bebyo-ghi-chu\HUONG-DAN-AZURE.md`). Thử máy chủ khác: `localStorage['bebyo-may-chu-dich']`.
- Công cụ kiểm tra: MyMemory hết lượt thì dùng bộ dịch giả, mục chấm chất lượng thành lưu ý; có bài thử máy chủ dịch giả (gửi đúng, lỗi thì tự chuyển dự phòng).

## Rà soát lớn 04/12/2026 (chủ dự án: thiết kế lại, chạy thử tự động tìm chỗ chậm, kẹt, ngắt quãng; thuật ngữ nha khoa, y tế, bất động sản; nói chen tiếng Anh)
- **Im lặng khi làm việc** (chủ dự án dặn): mọi lần chạy thử phải tắt tiếng. `bebyo.mjs`, `chay-dai.mjs` và `xem-nhanh.mjs` mở trình duyệt với `--mute-audio` và thay `speechSynthesis` bằng giọng giả (vẫn đo được lúc đọc). Đừng bỏ hai chỗ này.
- **Giao diện mới**:
  - Trang đầu: dòng nhãn, tiêu đề lớn "Bạn nói tiếng Việt, khách nghe tiếng Anh." (máy tính 46px để vừa hai dòng; "tiếng Anh." không bị tách dòng nhờ `.nw`), năm thẻ chủ đề có biểu tượng và mô tả ngắn (`mo: [vi, en]` trong `thuat-ngu.js`), ba bước cách dùng, nút đen "Bắt đầu trò chuyện" (điện thoại: dính cuối màn hình). Thẻ AI chỉ hiện trên máy tính.
  - Màn hình nói chuyện: thanh công cụ gồm Câu nhanh, Biên bản, Cài đặt (biểu tượng) và Kết thúc. Các nút nhỏ dưới mỗi câu nằm riêng một hàng (`.nut-hang`).
  - Bảng Cài đặt `#cai-dat`: cách xưng hô, tự đọc to, đọc chậm, cách nghe, AI, xoay chữ phía khách (`#nut-xoay`, lớp `khong-xoay`).
  - Biên bản có nút Chia sẻ (`#bb-chia-se`, chỉ hiện khi máy có `navigator.share`).
- **Chủ đề**: Xã giao, Du lịch, Bất động sản, Nha khoa, Y tế. Nha khoa và Y tế có `luuY` (hiện khi bắt đầu). Y tế ghi rõ bản dịch máy chỉ hỗ trợ giao tiếp; chẩn đoán, liều thuốc, giấy tờ quan trọng cần người phiên dịch. Thêm thuật ngữ: chỉ dùng từ chuẩn ngành, không ghi giá hay pháp lý chưa chắc.
- **Nói chen tiếng Anh và xưng hô** (trước khi dịch):
  - `chuanHoaNghe` đổi chữ tiếng Anh máy nghe thành phiên âm ("ô kê", "thanh kiu"...) về lại tiếng Anh.
  - `chuanXungHo` theo cách xưng hô chọn trong Cài đặt (`bebyo-xung-ho`: `em`, `anh-chi`, `toi`, `giu` = giữ nguyên), bảng `XH_CHUNG` và `XH`. Phân biệt "anh" gọi người nghe với "anh" là tân ngữ nhờ danh sách `TRUOC_NGOI`. Bỏ "chị/anh/em" trước tên riêng ("chị Lan" thành "Lan"). Không dùng cờ `i` với `\p{Lu}` (sẽ khớp cả chữ thường).
  - Thử nhanh các hàm chữ không cần trình duyệt: tách đoạn từ `var CO_DAU` tới trước `var AI =` và từ `function chuanHoaNghe` tới `function dichCau`, chạy bằng node.
- **Lượt nói** (học ngay trong cuộc, `DOAN` trong app.js):
  - Sau mỗi lượt, đoán ai nói tiếp bằng số đếm `DOAN.sau`. Chỉ nghe tiếng Anh khi khá chắc khách sẽ nói (`benSau`, ngưỡng 0,66), vì máy nghe tiếng Anh gặp tiếng Việt chỉ ra chữ vô nghĩa.
  - Nhịp chờ trước khi đọc `nhipCho()` từ 0,5 đến 1,4 giây, dài hơn với người hay ngừng rồi nói tiếp (`DOAN.noiTiep`). Máy nghe phải đã mở được ít nhất 0,45 giây (`r.tMo`) rồi mới đọc hoặc đổi bên.
  - Người đang nói tiếp thì chưa đọc. Nửa câu sau khi ngừng suy nghĩ không tính là một lượt mới (`DOAN.tBanGiao`).
  - Nghe tiếng Anh quá 9 giây không ai nói thì về nghe tiếng Việt.
- **Mạng yếu**: thời gian chờ dịch và lúc gửi thêm yêu cầu thứ hai tính từ trung vị và phân vị 90 của 15 lần dịch gần nhất (`ghiToc`, `henCho`, `henHoiThem`), không dùng trung bình (một lần chậm làm hỏng cả chuỗi).
- **Chạy thử dài**: `C:\Projects\bebyo-ghi-chu\cong-cu\chay-dai.mjs`, 10 tình huống: máy tính, Android, có và không đọc to, ngừng suy nghĩ, nói tiếp, độ chắc 0, mạng yếu, lỗi giọng đọc, tắt màn hình. Kết quả lưu ở `ket-qua-*.json` cạnh công cụ.

  | Tình huống | Trước | Sau |
  |---|---|---|
  | Android tự đọc | 9 câu phải nói lại, mất 11% chữ | 0, mất 0% |
  | Android không đọc | 11 câu phải nói lại | 0 |
  | Ngừng suy nghĩ rồi nói tiếp | đúng 10/12, mất 31% chữ | đúng 11/12, mất 14% |
  | Độ chắc 0 | đúng 7/12, 5 bản dịch rác | 12/12, 0 |
  | Mạng yếu | đúng 10/12, 2 lần kẹt | 12/12, 0 kẹt, dịch trung vị 0,7 giây |
  | Tắt màn hình rồi mở lại | đúng 4/12 | 12/12 |

  Tiếng đọc bắt đầu khoảng 1,4 giây (máy tính) đến 1,8 giây (Android) sau khi ngừng nói: đó là nhịp chờ cố ý, chủ dự án chấp nhận 1 đến 2 giây.
- **Giới hạn còn lại**: Android tắt máy nghe sau mỗi câu, nên ngừng suy nghĩ quá khoảng 0,75 giây có thể mất chữ đầu sau chỗ ngừng. Giai đoạn 2 (nghe liên tục qua dịch vụ trả phí) mới hết hẳn.
- **Tìm kiếm Google**: `index.html` có mô tả, Open Graph, JSON-LD `WebApplication` (giá 0, không ghi đánh giá tự bịa), canonical. `gioi-thieu.html` và `chinh-sach.html` có mô tả và canonical. `sitemap.xml` liệt kê ba trang; thêm trang mới thì thêm vào đây. Không dùng `robots.txt`: trang nằm ở thư mục con `/bebyo/` nên máy tìm kiếm không đọc. Gửi sitemap trong Google Search Console phải do chủ dự án làm bằng tài khoản của mình.
- **Xem nhanh giao diện**: `node C:\Projects\bebyo-ghi-chu\cong-cu\xem-nhanh.mjs <thư mục>` chụp phần đang thấy của trang đầu trên điện thoại (trên cùng, cuộn, cuối) và máy tính. Ảnh chụp cả trang của `bebyo.mjs` vẽ nút dính sai chỗ, đừng dựa vào đó để xem nút dính.

## Dịch không giới hạn, tự nhận diện, gợi ý trả lời (04/12/2026, chủ dự án: mở ngay bản miễn phí không giới hạn; tự nhận diện là quan trọng nhất; tư vấn trôi chảy, mềm mại)
- **Bộ dịch trên máy** (`dich-may.js`, chạy trong worker): envit5 của VietAI (`huuquyet/envit5-translation`, khóa phiên bản `65be5275a7a47cfe74d16223e24c3b6aec7d6882`, bản q8, khoảng 320 MB, giấy phép OpenRAIL-M), thư viện transformers.js 4.3.2 (WASM), câu đưa vào có tiền tố "vi: " hay "en: ".
  - Thứ tự dịch: Azure → MyMemory → bộ dịch có sẵn của Chrome → bộ dịch trên máy (`dichNoiBo`, `dichBoMay`).
  - Tự tải khi hết lượt MyMemory hôm nay mà đang dùng Wi-Fi (`mangThoaiMai`), khi đã tải trên máy này (`bebyo-bm-da-tai`), hoặc khi người dùng bấm "Tải bộ dịch trên máy" (`bebyo-bm-cho-tai`). Dùng quá nửa lượt MyMemory trong ngày thì tải sẵn khi có Wi-Fi (`demChuMM`). Dữ liệu di động thì chỉ tải khi người dùng bấm.
  - `baoVe` / `traLai`: thay số tiền, tên riêng (Zalo, WhatsApp...), email, số điện thoại bằng [1], [2]... rồi trả lại giá trị đã viết sẵn bằng ngôn ngữ đích. Thuật ngữ KHÔNG giữ chỗ (đã thử: câu dịch cứng, sai ngữ pháp). Bộ dịch làm mất chỗ giữ thì dịch lại với giá trị viết thẳng vào câu. `gonBoMay` gộp "two - bedroom", "9: 00".
  - `sw.js` lưu thư viện (`thu-vien-dich-1`); mô hình do thư viện tự lưu. `chinh-sach.html` có dòng bộ dịch trên máy.
  - Bài thử trong `bebyo.mjs` dùng hồ sơ trình duyệt riêng `.ho-so-ai` để giữ bộ dịch đã tải. Mặc định `bebyo.mjs` dùng bộ dịch giả (không tốn lượt MyMemory thật của chủ dự án); `BEBYO_DICH_THAT=1` để dịch thật.
- **Tự đọc to BẬT SẴN, đọc ngay khi dịch xong** (`bebyo-doc-to`; `bebyo-doc-to-2` đặt lại một lần cho máy cũ còn lưu "không đọc"). Bebyo là phần mềm đọc: nói xong là hiện chữ, dịch và đọc to luôn, không cần bấm (chủ dự án nói rõ 04/12/2026; chữ "tắt" trước đó là tắt tiếng của Claude trong lúc làm việc, không phải tiếng của Bebyo, đừng tắt tự đọc lần nữa).
  - `tuDong.docNgay`: câu hỏi, hay câu trọn của người ít nói nhiều câu liền (`DOAN.sau[người].tiep` dưới một nửa), thì không mở lại máy nghe ở giữa (đỡ một tiếng bíp trên Android), dịch xong là đọc. Câu bỏ lửng, hay người hay nói tiếp sau khi máy đọc, thì vẫn nghe tiếp người đó một nhịp rồi mới đọc như cũ. Bản dịch chậm quá 3 giây thì mở lại máy nghe (`henNghe`); dịch lỗi hay vừa tắt tự đọc thì `thaDocNgay`.
  - Bài thử muốn "không đọc" thì đặt cả `bebyo-doc-to-2`, không thì Bebyo bật lại tự đọc. Bài "Tự đọc bật sẵn" trong `bebyo.mjs` đo từ lúc máy nghe tắt tới lúc bắt đầu đọc (mục tiêu dưới 0,5 giây).
- **Đoán lượt theo nội dung câu** (`tinHieuLuot`, `benDoan`, `nhipCho`, `choDoiBen`):
  - 'trao' (câu hỏi: "căn này còn không ạ", "giá bao nhiêu", "để ở hay để đầu tư ạ", "How much is it"): nghe người kia ngay, nhịp chờ tối đa 0,6 giây. Người Việt hỏi khi đang tắt tự đọc thì chuyển sang nghe khách luôn.
  - 'tiep' (bỏ lửng: "... và", "... thì", "thứ nhất là", "and", "because", dấu phẩy cuối): chờ người đó nói tiếp (tối thiểu 1,8 giây; tắt tự đọc thì 3 giây). Khách bỏ lửng rồi im 3,5 giây thì về nghe tiếng Việt.
  - Câu thường: theo nhịp hai người đã nói trong cuộc (như cũ). Máy nghe không có dấu câu nên dò chữ ở cuối câu.
  - Thử nhanh không cần trình duyệt: `node C:\Projects\bebyo-ghi-chu\cong-cu\thu-luot.cjs` (49 câu mẫu).
- **Tự nhận chủ đề khi chưa chọn** (để "Xã giao"): dò thuật ngữ tiếng Việt của mọi chủ đề, trừ các cách nói trong `CHI_TRONG_NGANH` (giỏ hàng, hóa đơn, sau ăn, hướng đông nam...) vốn chỉ là thuật ngữ trong đúng chủ đề. `chuDeCuoc` đếm thuật ngữ hai bên đã nói (12 câu gần nhất) để nhận chủ đề, hiện "Tự nhận: Bất động sản" trên đầu nửa màn hình người Việt, và dùng câu nói nhanh, gợi ý, các cách nói riêng của chủ đề đó.
- **Gợi ý trả lời** (`goi-y.js`, `cacGoiY`, `veGoiY`):
  - Khách nói xong, dưới bản dịch bên người Việt hiện 2 đến 3 câu trả lời dịch sẵn; bấm là khách thấy bản tiếng Anh ngay (đọc to nếu bật), không cần mạng. Câu cũ tự ẩn, bấm một câu thì mọi gợi ý biến mất.
  - Nhận chuyện khách nói qua mẫu chữ `y` (thứ tự là ưu tiên: chưa hiểu → chuyện chính → chào, cảm ơn, tạm biệt); không rõ chuyện mà là câu hỏi thì câu nối `hoi`, kể chuyện thì câu đáp `nghe`.
  - Lúc bắt đầu có "Mở lời nhanh" (`veMoLoi`). Câu viết theo xưng "em, anh chị"; chọn "tôi, bạn" thì `theoXungHo` đổi khi hiện.
  - Chỉ viết câu đúng ở mọi nơi (hẹn gửi tài liệu, hỏi lại, xếp lịch), không hứa điều cụ thể của dự án, phòng khám. Không dùng "nhìn lùi" `(?<=` trong mẫu chữ (iPhone cũ hỏng cả file).
  - Thử nhanh: `node C:\Projects\bebyo-ghi-chu\cong-cu\thu-goi-y.cjs`.
  - Cách hiện: một hàng ngang vuốt sang (`.goi-y-ds`), câu sau ló ra một phần; máy dùng chuột thì xuống dòng hiện đủ. Nửa màn hình điện thoại thấp, xếp dọc thì gợi ý bị khuất (đã thử). `veGoiY` cuộn cho thấy hàng gợi ý nhưng không đẩy đầu câu dịch ra khỏi khung.
- **Kiểm con số** (`giaTri(s, laBanDich)`, `kiemLoi`): ở bản dịch đọc cả số viết bằng chữ tiếng Việt ("hai phòng ngủ", "ba tỷ", "tầng mười hai": `RE_SO_VI`, `RE_SO_VI_SAU`), chỉ khi đứng cạnh từ chỉ đơn vị đếm ("năm nay", "ba mẹ" không phải số). Ở câu gốc, "one" chỉ là số khi đứng trước từ chỉ số lượng (`RE_ONE`), vì "which one", "this one" rất hay gặp; số 0 bỏ qua. Không đọc chữ số tiếng Việt ở câu gốc ("hai lần" dịch thành "twice" sẽ báo nhầm). Thử nhanh: `node C:\Projects\bebyo-ghi-chu\cong-cu\thu-so.cjs`.
- **Câu bấm sẵn khi tắt tự đọc**: bấm xong thì nghe luôn người được đoán sẽ đáp (câu hỏi thì nghe khách ngay).
- **Chữ mượn tiếng Anh bị máy nghe ghi theo cách đọc** (`PHAT_AM`): "viu" → view, "sóp hao" → shophouse, "da lô" → Zalo, "oát sáp" → WhatsApp, "im pờ lăng" → implant... Chỉ thêm cách ghi không phải chữ tiếng Việt có nghĩa.

## Luôn nghe tiếng Việt, khách bấm để nói (04/12/2026 chiều, MẶC ĐỊNH)
- Chủ dự án thử thật: nói xong nghỉ rồi nói tiếp thì máy tưởng đến lượt khách, nghe tiếng Việt bằng máy nghe tiếng Anh rồi ghi thành câu tiếng Anh; đang nói thì nhảy bên loạn xạ. Yêu cầu: nhận ra giọng (lưu giọng để biết ai nói); khó quá thì chia phần: tiếng Việt luôn nghe, khách bấm mới nghe khách.
- `trangThai.giuViet` (`bebyo-giu-viet`, mặc định bật; nút `#nut-giu-viet` trong Cài đặt; `giuViet()` chỉ đúng ở chế độ tự động):
  - Máy luôn nghe tiếng Việt, KHÔNG bao giờ tự sang tiếng Anh (không đoán theo nhịp, không theo câu hỏi). Câu nào xong cũng đọc ngay (`docNgay`, trừ câu bỏ lửng), đọc xong về tiếng Việt (`benSauDoc = 'vi'`).
  - Phía khách hiện nút `#mic-en` "Tap to speak English" (CSS `#noi-chuyen.tu-dong.giu-viet`). Khách bấm thì nghe tiếng Anh; khách nói xong máy đọc tiếng Việt rồi về tiếng Việt; bấm lần nữa khi đang nghe (`xongKhach`) là nói xong, dịch ngay; bấm mà 15 giây không nói thì về tiếng Việt.
  - Máy nghe tiếng Việt mà ra chữ tiếng Anh (khách nói luôn, không bấm) thì vẫn dịch như câu tiếng Anh. Ra chữ vô nghĩa (độ chắc thấp) thì không dịch, không đổi bên, nhắc cả hai phía (`nhacKhachBam`): khách bấm nút English rồi nói lại.
  - Người Việt hỏi khách thì nút English nhấp nháy (`tuDong.moiKhach`, class `.moi`).
  - Tắt thì về chế độ máy tự đoán như cũ (thử nghiệm). Bài thử của chế độ tự đoán phải đặt `bebyo-giu-viet` là false.
- Sóng xanh trên thanh nghe chỉ hiện khi máy nghe đã thật sự nghe (`r.daNghe`, sự kiện start; 1 giây không báo thì vẫn hiện). Android mở lại máy nghe mất khoảng nửa giây sau mỗi câu: nhìn sóng nhảy rồi nói tiếp thì không mất chữ đầu.
- "Lưu giọng để biết ai nói": máy nghe miễn phí của Android giữ micro riêng, trang web không nghe song song được, nên trên điện thoại không nhận ra giọng từng người. Đường làm thật: dịch vụ nghe trả phí có tách người nói (Soniox, xem sổ riêng) hoặc AI trên máy tính. Đã giải thích cho chủ dự án.
- Bài thử: `bebyo.mjs` mục "Luôn nghe tiếng Việt" (nói, nghỉ, nói tiếp, hỏi khách, khách bấm, khách quên bấm, bấm nói xong); `chay-dai.mjs gv-` 6 tình huống (82/82 câu đúng bên, không câu nào nhầm tiếng); `thu-giu-viet.mjs` in từng mốc, đặt `ANH_DIR=<thư mục>` để chụp màn hình.

## Giọng của bạn (05/12/2026, chủ dự án: lưu tên và giọng từng người, đọc khoảng 30 giây, học cách phát âm của chính người đó, càng dùng càng nghe đúng)
- `giong.js` (giao diện và bộ học, `window.BebyoGiong(api)`, móc thử `window.__giong`) và `giong-nhan.js` (worker rút dấu giọng). CSS khối `.gi*` trong `index.html`. app.js gọi qua biến `G` (null nếu chưa tải giong.js). `sw.js` có cả hai file.
- Lưu trên máy ở `bebyo-giong`: `{phienBan, dang: {vi, en}, ds: [hồ sơ]}`, không gửi đi đâu, không giữ âm thanh. Hồ sơ: tên, ngôn ngữ, giọng vùng, chủ đề, `hoc` (cách sửa), `tu` (từ hay dùng), `tk` (độ chắc máy nghe, nhịp ngừng, kiểu nhầm), `bai` (kết quả bài đọc), `nhatKy`, `dau` (dấu giọng 256 số).
- Lưu giọng 3 bước: tên, ngôn ngữ, giọng vùng, chủ đề, ô đồng ý (dấu giọng là dữ liệu sinh trắc học) → đọc bài khoảng 30 giây (`BAI`, bài 0 có tên người đọc; chữ nghe đúng chuyển xanh, nghe nhầm gạch sóng vàng; tự cuộn theo chỗ đang đọc; đọc hết thì tự dừng) → trả lời 2 câu hỏi (`CAU_HOI`, khoảng 8 giây mỗi câu) để tạo dấu giọng, bỏ qua được.
- Học từ bài đọc: căn từng chữ bài với chữ máy nghe (`canChinh`), chỗ nhầm thành cách sửa "nghe → đúng" (`hocMot`): số lần thấy `n`, số lần sửa nhầm `sai`, ngữ cảnh `ngu` (chữ đứng sát bên, không tính qua dấu câu). Chữ thật hay gặp (`laTuChung`, "hàng" trong "ngân hàng") hoặc mới thấy một lần thì chỉ sửa khi đúng ngữ cảnh (`luatManh`); màn hình ghi rõ "chỉ sửa khi đi cùng ...". Bỏ qua số và tên riêng.
- Khi nói chuyện: `G.sua` sửa câu theo cách đã học; người đã học từ 40 chữ thì xin máy nghe 3 cách nghe (`maxAlternatives`) và `G.chon` chọn cách hợp với từ người đó hay dùng. Ngưỡng độ chắc theo người (`nguongTinCay`, đo lúc đọc bài), nhịp ngừng ban đầu theo người (`nhipBanDau`, `luuNhip`).
- Sửa tay một câu (Sửa câu rồi gửi) là học thêm (`hocSua`, chỉ khi đổi ít chữ); đổi ngược một cách sửa thì bớt tin, sai nhiều thì bỏ (`donDep`). Mỗi cuộc nói chuyện ghi một dòng nhật ký (`ketThucCuoc`).
- Dấu giọng: WeSpeaker ResNet34 (`onnx-community/wespeaker-voxceleb-resnet34-LM`, khóa phiên bản, bản q8 6,7 MB, CC BY 4.0) qua transformers.js 4.3.2, chạy WASM được cả trên điện thoại. Lần đầu tải tổng khoảng 12 MB (cả phần chạy). So bằng cosin, ngưỡng `NGUONG_GIONG` 0,45 (đo 05/12/2026: cùng người 0,75–0,91, câu ngắn thấp nhất 0,62; khác người cao nhất 0,24). Nhận chắc (từ 0,7) thì cập nhật dấu giọng.
- Ghi tên người nói lên câu (`G.ganTen`): chỉ trên máy tính, nhờ micro thứ hai mở song song (`aiMoMicro`). Điện thoại chỉ cho một bên dùng micro nên không mở; bước trả lời câu hỏi ghi âm sau khi máy nghe đã tắt.
- Lối vào: thẻ "Giọng của bạn" ở màn hình chính (`#nut-giong`), Cài đặt → Giọng của bạn (`#nut-giong-cd`). Bảng hồ sơ: đọc bài kiểm tra, tạo dấu giọng, dùng giọng này, Bebyo đã học gì (cách sửa, nhật ký), xóa (bấm hai lần). `chinh-sach.html` có dòng dữ liệu giọng.
- Bảng trạng thái (08/12/2026, chủ dự án thấy phần giọng "hiện cho có", không biết có chạy ổn định không): mỗi người có "Kiểm tra hoạt động" (`bangTrangThai`: đang dùng hay chưa, đã lưu đủ trên máy bằng cách đọc lại `localStorage` (`daLuuDu`), số cách sửa đang bật/tạm tắt, lần dùng gần nhất `p.dungLuc` và số cuộc `p.tk.cuoc`, dấu giọng), "Mức quen giọng" 4 bậc (`mucQuen`: Mới lưu, Đã đọc bài, Đang học khi nói từ 20 câu, Đã quen giọng khi đủ 2 bài, 100 câu, lần đọc gần nhất từ 90%) kèm việc nên làm tiếp, 4 ô số, cột độ nghe đúng 8 lần đọc gần nhất, 3 dòng nhật ký gần nhất. Thẻ màn hình chính có chấm xanh "Đang dùng · <mức>" (`ngoaiTT`). Chỉ ghi điều đo được, không ghi điều chưa xảy ra. Thử riêng: `cong-cu/giong/thu-trang-thai.mjs`. Hộp thông báo `.thong-bao` nằm ở mép trên (trước ở giữa, che bảng).
- Bài thử: `bebyo.mjs` mục "Giọng của bạn" (điện thoại, máy nghe giả kiểu Android), "Dấu giọng" (hồ sơ `.ho-so-ai`, giọng đọc Windows Zira/David ghi ra file), "Câu hỏi và câu đáp ngắn". Thử riêng trong `C:\Projects\bebyo-ghi-chu\cong-cu\giong\`: `thu-thuat-toan.cjs` (node, không cần trình duyệt), `thu-giong.mjs`, `thu-nhan-ten.mjs` (máy tính, ghi tên người nói), `thu-dau.mjs` (đo độ giống giữa các mẫu); hai bài sau dùng chung hồ sơ `.ho-so-ai` nên đừng chạy cùng lúc với `bebyo.mjs`.

## Công thái học (05/12/2026)
- Đo: `node C:\Projects\bebyo-ghi-chu\cong-cu\cong-thai-hoc.mjs` (điện thoại 390×844 và máy tính 1366×768): vùng bấm, chữ dưới 13 px, độ tương phản WCAG, cỡ chữ bản dịch, vị trí thanh nghe. Ảnh ở `anh-kiem-tra/ctl-*.png`.
- Quy tắc: vùng bấm thật tối thiểu 44 px (nút nhỏ giữ khung gọn, nới vùng bấm bằng `::after` như `.tin .nut-nho`, `.doi-ng button`); chữ tối thiểu 13 px; chữ phụ nhạt `--ink3` là `#6f6c64` (đạt 4,8:1 trên mọi nền; màu cũ `#8a877e` chỉ 3,3–3,6:1); nút VI/EN cạnh thanh nghe nằm ngang, cao 58 px (xếp chồng chỉ cao 27 px, khoảng 5 mm trên máy thật, dễ bấm nhầm).
- Kết quả 05/12/2026 sau khi sửa: không còn chỗ nào dưới mức trên cả hai khuôn (trừ liên kết nằm trong câu và ô đồng ý, cả dòng chữ bấm được).
