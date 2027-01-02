// Service worker trang quản trị booth (05/12): để cài được như app (PWA). Không giữ dữ liệu: số liệu từ api.mirafilm.vn không đi qua đây, trang luôn lấy từ mạng.
// 02/01/2027: giữ file .js/.css có ?v=<băm> trên máy. Trước đây mở lại sau 4 giờ là hỏi lại máy chủ hơn 30 file.
// Chỉ giữ khi nội dung đúng với số băm trong địa chỉ (tools/phien-ban.py: 8 ký tự đầu của SHA-1), nên không bao giờ kẹt bản cũ dưới số mới.
var KHO = 'mf-booth-v1';
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', function (e) {
  if (e.request.mode === 'navigate') {   // 10/12: trang (HTML) luôn lấy bản mới từ mạng, không dùng bộ nhớ đệm 10 phút của trình duyệt → không chạy lại bản cũ
    e.respondWith(fetch(e.request, { cache: 'no-store' }).catch(function () { return fetch(e.request); })); return;
  }
  var u = new URL(e.request.url), bam = (/^\?v=([0-9a-f]{8})$/.exec(u.search) || [])[1];
  if (!bam || e.request.method !== 'GET' || u.origin !== location.origin || !/\.(js|css)$/.test(u.pathname)) return;
  e.respondWith(caches.open(KHO).then(function (c) { return c.match(u.href); }).catch(function () { return null; }).then(function (co) {
    if (co) return co;
    return fetch(e.request).then(function (r) { if (r.ok) e.waitUntil(giu(u, bam, r.clone()).catch(function () { })); return r; });
  }));
});
function giu(u, bam, r) {
  return r.clone().arrayBuffer().then(function (b) { return crypto.subtle.digest('SHA-1', b); }).then(function (h) {
    var s = [].map.call(new Uint8Array(h), function (x) { return ('0' + x.toString(16)).slice(-2); }).join('').slice(0, 8);
    if (s !== bam) return;
    return caches.open(KHO).then(function (c) {
      return c.put(u.href, r).then(function () { return c.keys(); }).then(function (ks) {   // file đổi bản thì bỏ bản cũ
        return Promise.all(ks.map(function (k) { var x = new URL(k.url); return x.pathname === u.pathname && x.search !== u.search ? c.delete(k) : 0; }));
      });
    });
  });
}
