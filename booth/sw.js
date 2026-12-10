// Service worker trang quản trị booth (05/12): chỉ để cài được như app (PWA). Không giữ dữ liệu – mọi yêu cầu đi thẳng mạng.
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', function (e) {   // 10/12: trang (HTML) luôn lấy bản mới từ mạng, không dùng bộ nhớ đệm 10 phút của trình duyệt → không chạy lại bản cũ
  if (e.request.mode !== 'navigate') return;
  e.respondWith(fetch(e.request, { cache: 'no-store' }).catch(function () { return fetch(e.request); }));
});
