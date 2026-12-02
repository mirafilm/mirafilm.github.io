/* Đo lường khách dùng web (02/12/2026) – Microsoft Clarity (bản đồ nhiệt, ghi phiên, phễu).
   Chỉ gắn ở trang công khai: /, /phong/, /dat-lich/, /lay-so/. KHÔNG gắn ở /chon-anh/ (ảnh khách), /nv.html, /ca.html, /booth/.
   Trang đặt lịch / bốc số che hết chữ + ô nhập (data-clarity-mask trên <body>) – vẫn đo được bấm ở đâu, bỏ ở bước nào.
   Sự kiện phễu: window.mfSK('ten_su_kien'). Mã dự án Clarity: zmnzifxz54 (không phải bí mật). */
(function () {
  if (location.hostname !== 'mirafilm.vn') { window.mfSK = function () {}; return; }  // máy thử / kiểm thử: không gửi
  if (/^\/(dat-lich|lay-so)\//.test(location.pathname)) document.body ? document.body.setAttribute('data-clarity-mask', 'true') : document.addEventListener('DOMContentLoaded', function () { document.body.setAttribute('data-clarity-mask', 'true'); });
  (function (c, l, a, r, i, t, y) {
    c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); };
    t = l.createElement(r); t.async = 1; t.src = 'https://www.clarity.ms/tag/' + i;
    y = l.getElementsByTagName(r)[0]; y.parentNode.insertBefore(t, y);
  })(window, document, 'clarity', 'script', 'zmnzifxz54');
  window.mfSK = function (ten) { try { window.clarity('event', ten); } catch (e) {} };
  // Bấm ở đâu → sự kiện phễu (không đổi mã từng trang)
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a,button,[data-gio],[data-ngay],[data-p],[data-goi]'); if (!a) return;
    var h = a.getAttribute('href') || '', d = a.dataset || {};
    if (a.matches('a.pf')) mfSK('chon_phong');
    else if (/^\/dat-lich\//.test(h)) mfSK(location.pathname.indexOf('/phong/') === 0 ? 'phong_bam_dat' : 'bam_dat_lich');
    else if (/^\/lay-so\//.test(h)) mfSK('bam_boc_so');
    else if (/maps|goo\.gl/.test(h)) mfSK('chi_duong');
    else if (/^tel:|zalo|m\.me|messenger|instagram|facebook/.test(h)) mfSK('lien_he');
    else if (d.gio) mfSK('dl_chon_gio');
    else if (d.ngay) mfSK('dl_chon_ngay');
    else if (d.p !== undefined && location.pathname.indexOf('/dat-lich/') === 0) mfSK('dl_chon_phong');
    else if (d.goi !== undefined) mfSK('dl_chon_goi');
    else if (a.id === 'go') mfSK('dl_bam_dat');
  }, true);
})();
