/* Bebyo: cho phép cài ra màn hình chính và mở được khi mạng chập chờn.
   Luôn lấy bản mới trên mạng trước; chỉ khi mất mạng mới dùng bản đã lưu. Không lưu giọng nói hay biên bản ở đây. */
var KHO = 'bebyo-v8';
var CO_BAN = ['./', 'index.html', 'app.js', 'thuat-ngu.js', 'goi-y.js', 'giong.js', 'giong-nhan.js', 'dich-may.js', 'phong-chu/be-vietnam-pro.css', 'bieu-tuong-192.png'];
// Thư viện chạy bộ dịch trên máy (bản cố định, không đổi): lưu lại một lần để mất mạng vẫn dịch được.
// Tên kho không bắt đầu bằng "bebyo-" để không bị xóa khi Bebyo lên bản mới. Bộ dịch (khoảng 320 MB) do thư viện tự lưu.
var THU_VIEN = 'thu-vien-dich-1';
var LA_THU_VIEN = /^\/npm\/(@huggingface\/transformers|onnxruntime-web)@\d/;
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(KHO).then(function (c) { return c.addAll(CO_BAN); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ds) { return Promise.all(ds.filter(function (k) { return k.indexOf('bebyo-') === 0 && k !== KHO; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (u.hostname === 'cdn.jsdelivr.net' && LA_THU_VIEN.test(u.pathname)) {
    e.respondWith(caches.open(THU_VIEN).then(function (c) {
      return c.match(e.request).then(function (r) {
        return r || fetch(e.request).then(function (moi) { if (moi.ok) c.put(e.request, moi.clone()); return moi; });
      });
    }));
    return;
  }
  if (u.origin !== location.origin) return; // dịch, bộ AI: đi thẳng, không qua đây
  // Luôn hỏi lại máy chủ (GitHub Pages cho trình duyệt giữ file 10 phút): vừa đẩy bản mới lên là mở ra có ngay.
  // File không đổi thì máy chủ chỉ trả lời "vẫn vậy" (304), rất nhẹ.
  var yc; try { yc = new Request(e.request, { cache: 'no-cache' }); } catch (x) { yc = e.request; }
  e.respondWith(fetch(yc).then(function (r) {
    if (r.ok) { var ban = r.clone(); caches.open(KHO).then(function (c) { c.put(e.request, ban); }); }
    return r;
  }).catch(function () { return caches.match(e.request).then(function (r) { return r || caches.match('index.html'); }); }));
});
