/* Đo lường web khách (chung/do-luong.js).
   02/12/2026–18/12/2026 từng dùng Microsoft Clarity (ghi phiên, bản đồ nhiệt) sau khi khách đồng ý cookie.
   18/12/2026 Hào chọn BỎ Clarity: NĐ 356/2025 xếp dữ liệu theo dõi hành vi trực tuyến vào nhóm nhạy cảm → dễ mất miễn trừ
   doanh nghiệp siêu nhỏ/nhỏ (Luật 91/2025 Điều 38). Web không còn cookie đo lường hay quảng cáo nào, nên không còn thanh hỏi cookie.
   Lượt xem: Cloudflare Web Analytics (không cookie, không theo từng người). Phễu đặt lịch: đếm từ đơn đặt lịch trên máy chủ.
   File này chỉ còn: xoá cookie Clarity cũ + lựa chọn 'mf_dl' trên máy khách, và giữ window.mfSK (không làm gì) cho các trang đang gọi. */
(function () {
  window.mfSK = function () {};
  try { localStorage.removeItem('mf_dl'); } catch (e) {}
  ['_clck', '_clsk', 'CLID', 'MUID', 'ANONCHK', 'SM', 'MR'].forEach(function (n) {
    ['', '; domain=.mirafilm.vn', '; domain=mirafilm.vn'].forEach(function (d) { document.cookie = n + '=; Max-Age=0; path=/' + d; });
  });
})();
