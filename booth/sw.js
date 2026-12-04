// Service worker trang quản trị booth (05/12): chỉ để cài được như app (PWA). Không giữ dữ liệu – mọi yêu cầu đi thẳng mạng.
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', function () { });
