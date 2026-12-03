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
- Hai cách nghe (`cheDoNghe`, lưu ở `bebyo-cach-nghe`, chọn ở màn hình chính hoặc nút 🎙 trên thanh giữa): `tu-dong` nghe liên tục, mỗi câu xong tự dịch và đọc, rồi chuyển sang nghe người kia (`chayTuDong`); chạm nút bên mình để giành lượt; máy đọc thì tạm ngừng nghe để không nghe lại giọng đọc; nghe rất không chắc (`confidence` < 0,4) thì không dịch bừa mà chuyển bên. `bam`: bấm nói, bấm dừng thì dịch trọn đoạn (trình duyệt tự ngắt thì nghe tiếp, giữ phần đã nghe, tối đa 5 phút).
- Dịch MyMemory gọi kèm `mt=1&onlyprivate=1` để chỉ lấy máy dịch; kho câu chung của họ hay sai hẳn nghĩa.
- Kiểm thử micro giả: tạo tạm một bản `index.html` có `webkitSpeechRecognition` giả đọc câu từ `window.__kichBan`, thử xong thì xóa, không đẩy lên.
- Không dùng cú pháp mới mà iPhone cũ không chạy (ví dụ tìm lùi `(?<=...)` trong biểu thức chính quy).
- `thuat-ngu.js`: kho thuật ngữ theo ngành (`window.BEBYO_NGANH`). Thuật ngữ được thay trước khi dịch rồi kiểm lại sau khi dịch.
- Kiểm thử không cần micro: `window.__bebyo.batDau()` rồi `window.__bebyo.thu('vi', 'câu')`.
- Chưa có: chế độ mỗi người một điện thoại (cần máy chủ), nhận giọng từng người, dịch bằng giọng của chính mình, dịch AI chất lượng cao (cần tài khoản trả phí của chủ dự án).

## Một lệnh làm hết (từ 03/12/2026)
- Trong Claude: gõ `/bebyo <việc cần làm>` (skill ở `C:\Users\Admin\.claude\skills\bebyo\SKILL.md`).
- Trên máy: `node C:\Projects\bebyo-ghi-chu\cong-cu\bebyo.mjs "lời nhắn"` hoặc bấm đúp `C:\Projects\bebyo-ghi-chu\DAY-LEN-BEBYO.cmd`. Lệnh tự chặn file riêng tư (số điện thoại, khóa bí mật, sổ khách), thử trên khuôn điện thoại (phông chữ, VI/EN, kiểm con số, vào màn hình nói chuyện, dịch thật, trang giới thiệu, lỗi trong trang), đạt hết mới commit, đẩy lên main, chờ trang lên mạng rồi in link. `... bebyo.mjs kiem-tra` chỉ kiểm tra.
- Sổ khách hàng: `C:\Projects\bebyo-ghi-chu\khach-hang\KHACH-HANG.md`, không bao giờ vào repo.

## Giao diện (giống Bydeso)
- Phông Be Vietnam Pro lưu tại chỗ trong `phong-chu/` (giấy phép SIL OFL), không gọi Google Fonts, nên chữ hiện ổn định cả khi mạng chậm.
- Nền trắng sáng, họa tiết sóng âm vàng mờ `.nen-song` phía trên, chữ "Bebyo" nền vàng (`mark.bebyo`), chữ nhấn vàng đậm `#8a6100`, nút vàng `#fde47f` chữ đen có bóng nhẹ. Luôn giữ nền sáng kể cả khi trình duyệt bật chế độ tối (`color-scheme: only light`).

## Tính năng học từ các ứng dụng dịch khác (03/12/2026)
- Câu nói nhanh (`💬`): mỗi ngành trong `thuat-ngu.js` có `cau: [[tiếng Việt, tiếng Anh], ...]` đã dịch sẵn; bấm là hiện cho khách và đọc to, không cần mạng (`noiSan` trong app.js). Ngành khác Xã giao thì kèm cả câu Xã giao. Chỉ thêm câu đã dịch kỹ, không ghi số liệu hay pháp lý chưa chắc.
- Phóng to (`⛶`): bản dịch hiện cả màn hình, quay về phía người nghe (`phongTo`).
- Đọc chậm (`🐢`, lưu `bebyo-cham`, tốc độ x0,72) và Chép bản dịch (`📋`).

## Tự động hoàn toàn và chuyển động (03/12/2026)
- Chế độ tự động: bấm "Bắt đầu" là nghe ngay. Nghe liên tục (continuous), người nói ngừng khoảng 2 giây thì tự gửi (`choChot` = 2000 trong `moBo`, chủ dự án yêu cầu), dịch và đọc bằng ngôn ngữ kia. Im lặng 6 giây (`choIm`) hoặc trình duyệt báo `no-speech` thì chuyển sang nghe ngôn ngữ bên kia, nên ai nói trước cũng được nghe và một người nói nhiều câu liền vẫn được. Có bản dịch thì rung nhẹ (Android).
- Giới hạn của bản miễn phí: trình duyệt chỉ nghe một ngôn ngữ mỗi lần, không tự nhận ra ai đang nói. Muốn tự nhận ngôn ngữ và phân biệt từng người (kể cả cùng ngôn ngữ) cần dịch vụ nhận giọng nói AI trả phí qua một máy chủ nhỏ (chủ dự án chưa quyết).
- Chuyển động: nửa màn hình đang tới lượt sáng vàng nhạt có vạch vàng; nút micro có sóng âm nhảy theo lời nói, vệt quét khi đang dịch, loa đập khi đang đọc; câu mới trượt lên; con trỏ nhấp nháy sau chữ đang nghe. Màn hình chính hiện dần, họa tiết xoay chậm, nút Bắt đầu dính sát ngón cái. Chạy cả khi máy tắt hiệu ứng (như Bydeso).
- Thanh giữa: một dòng, kéo ngang để xem hết nút, "Kết thúc" luôn ở bên phải.
- Kiểm thử tự động có micro giả trong `cong-cu/bebyo.mjs` (khách nói trước, rồi một người nói hai câu liền).

## Trò chuyện không cần bấm (03/12/2026, chủ dự án nhấn mạnh)
- Chủ dự án không muốn bấm gì trong lúc nói chuyện: chỉ chọn chế độ Trò chuyện, đặt máy giữa bàn, nói xong khoảng 2 giây là tự dịch và đọc. Đừng thêm bước bấm gửi, bấm xong, bấm nói.
- Trang đầu: chủ đề + một nút lớn "Trò chuyện" (luôn chế độ tự động). Bấm để nói, nhóm 3 người (sắp có, cần AI), mỗi người một máy (sắp có) nằm trong "Tùy chọn khác".
- Màn hình trò chuyện chế độ tự động (`#noi-chuyen.tu-dong`): MỘT thanh nghe chung `#thanh-nghe` ở dưới cùng (hàm `datThanhNghe` trong app.js), không còn nút nghe ở mỗi nửa. Thanh cho biết đang nghe tiếng nào, đang dịch, đang đọc; chạm để tạm dừng; nút VI/EN để chọn tay. Chỉ câu mới nhất hiện các nút phụ.
- Giữ đúng người đang nói (chủ dự án yêu cầu 03/12/2026): nói xong, ngừng suy nghĩ rồi nói tiếp vẫn nghe đúng ngôn ngữ đó; KHÔNG tự nhảy sang người kia khi im lặng hay sau khi dịch. Chỉ đổi ngôn ngữ khi nghe thấy ngôn ngữ kia (câu tiếng Anh không dấu lúc đang nghe tiếng Việt, hoặc máy nghe rất không chắc thì mời nói lại).
- Đã rà soát 03/12/2026: dịch tiếng Anh sang tiếng Việt (MyMemory) ra đúng nghĩa khi câu tiếng Anh nghe đúng. Chỗ hỏng là khâu NGHE: máy nghe miễn phí mỗi lúc chỉ nghe một thứ tiếng; người Việt nói lúc máy đang nghe tiếng Anh thì ra câu tiếng Anh vô nghĩa mà vẫn báo chắc chắn 100% (Edge luôn báo 1.00), dịch ra tiếng Việt vô nghĩa. Vì vậy có chạm vào phía mình (nửa màn hình / cột) để chọn tiếng, chữ hướng dẫn trên thanh nói rõ. Tự nhận tiếng thật sự cần chế độ AI (xem phương án Soniox trong sổ riêng).
- Thuật ngữ khi dịch tiếng Anh sang tiếng Việt dò cả mọi ngành; `SUA_EN_VI` sửa "cuốn sách màu hồng" thành "sổ hồng", "sách đỏ" thành "sổ đỏ".
- Không thử bằng micro thật khi chưa được chủ dự án đồng ý: Edge chạy tự động vẫn nghe micro thật của máy, không nhận file âm thanh giả.
- Máy tính (rộng từ 900px): giữ kiểu điện thoại nhưng trải ngang. Trang đầu hai cột (`.cot-trai` có ba bước `.ba-buoc`, `.cot-phai` có nút Trò chuyện); trên điện thoại hai lớp này là `display: contents` nên không đổi gì. Trò chuyện: thanh công cụ trên, hai cột Bạn · Tiếng Việt (trái) và Khách · English (phải) không lộn ngược, thanh nghe chung dưới cùng.

## AI trên máy (03/12/2026, chủ dự án yêu cầu: tích hợp AI vào bản miễn phí, lọc âm thanh tốt hơn)
- Công tắc "AI lọc tiếng trên máy" ở trang đầu (`#nut-ai-chinh`) và nút "🧠 AI" trên thanh công cụ; nhớ ở `bebyo-ai`. Mặc định tắt vì lần đầu tải khoảng 150 MB.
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
- Cài ra màn hình chính: `manifest.webmanifest`, `sw.js` (ưu tiên mạng, mất mạng thì dùng bản đã lưu; không giữ lại yêu cầu dịch và AI), biểu tượng `bieu-tuong-*.png` (vàng `#fde47f`, chữ B đen). Đổi file nhiều thì đổi tên bộ nhớ `bebyo-v1` trong `sw.js`.
- `chinh-sach.html`: trang quyền riêng tư song ngữ (dữ liệu đi đâu). Thêm dịch vụ gửi âm thanh ra ngoài (Soniox...) hoặc giữ giọng thật thì phải sửa trang này và xin đồng ý trước.
- Bài kiểm tra mới: câu dài ba cụm nói liền (phụ đề có bản dịch trong lúc nói, ghép đúng một câu, dưới 1,5 giây), giả lập Android tự tắt máy nghe sau mỗi câu (mở lại dưới 0,4 giây, không mất câu), file cài ứng dụng, trang quyền riêng tư. Đo gần nhất: bản dịch cả câu 0,8 đến 1,4 giây sau khi ngừng nói (tùy mạng), máy nghe mở lại sau dưới 10 ms.

## Dịch bằng Microsoft Azure (04/12/2026, chủ dự án chọn để dịch không bị giới hạn 5.000 chữ/ngày của MyMemory)
- Thứ tự dịch (`dichMotDoan`): máy chủ Bebyo (`dichAzure`, Azure Translator gói F0 miễn phí 2 triệu chữ/tháng, hết thì tự dừng không trừ tiền) → MyMemory → bộ dịch có sẵn của trình duyệt. MyMemory hết lượt thì nhớ trong ngày (`bebyo-het-luot`), không hỏi lại.
- Máy chủ: `may-chu-dich/worker.js` (Cloudflare Worker, công khai được vì không chứa chìa khóa). Ô bí mật `AZURE_KEY`, chữ `AZURE_REGION`. Chỉ nhận từ trang Bebyo và localhost, câu tối đa 1.500 chữ, khoảng 90 lần mỗi phút mỗi máy. Trang gửi dạng `text/plain` để khỏi hỏi trước máy chủ.
- Địa chỉ máy chủ đặt ở `MAY_CHU_DICH` trong app.js (đang trống, chờ chủ dự án làm theo `C:\Projects\bebyo-ghi-chu\HUONG-DAN-AZURE.md`). Thử máy chủ khác: `localStorage['bebyo-may-chu-dich']`.
- Công cụ kiểm tra: MyMemory hết lượt thì dùng bộ dịch giả, mục chấm chất lượng thành lưu ý; có bài thử máy chủ dịch giả (gửi đúng, lỗi thì tự chuyển dự phòng).
