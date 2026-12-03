/* Bebyo: cho phép cài ra màn hình chính và mở được khi mạng chập chờn.
   Luôn lấy bản mới trên mạng trước; chỉ khi mất mạng mới dùng bản đã lưu. Không lưu giọng nói hay biên bản ở đây. */
var KHO = 'bebyo-v2';
var CO_BAN = ['./', 'index.html', 'app.js', 'thuat-ngu.js', 'phong-chu/be-vietnam-pro.css', 'bieu-tuong-192.png'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(KHO).then(function (c) { return c.addAll(CO_BAN); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ds) { return Promise.all(ds.filter(function (k) { return k.indexOf('bebyo-') === 0 && k !== KHO; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return; // dịch, bộ AI: đi thẳng, không qua đây
  e.respondWith(fetch(e.request).then(function (r) {
    if (r.ok) { var ban = r.clone(); caches.open(KHO).then(function (c) { c.put(e.request, ban); }); }
    return r;
  }).catch(function () { return caches.match(e.request).then(function (r) { return r || caches.match('index.html'); }); }));
});
