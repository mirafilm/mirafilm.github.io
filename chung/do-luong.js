/* Đo lường khách dùng web (02/12/2026) – Microsoft Clarity (bản đồ nhiệt, ghi phiên, phễu).
   Chỉ gắn ở trang công khai: /, /phong/, /dat-lich/, /lay-so/, /chinh-sach/. KHÔNG gắn ở /chon-anh/ (ảnh khách), /nv.html, /ca.html, /booth/.
   Trang đặt lịch / bốc số che hết chữ + ô nhập (data-clarity-mask trên <body>) – vẫn đo được bấm ở đâu, bỏ ở bước nào.
   09/12/2026 (Luật BVDLCN 2025): CHỈ tải Clarity khi khách bấm "Đồng ý" ở thanh cookie (lưu localStorage 'mf_dl' = 'co' | 'khong').
   Chân trang (chung/phap-ly.js) có nút "Cookie" gọi window.mfCookie() để đổi lựa chọn.
   Sự kiện phễu: window.mfSK('ten_su_kien'). Mã dự án Clarity: zmnzifxz54 (không phải bí mật). */
(function () {
  var K = 'mf_dl', THAT = location.hostname === 'mirafilm.vn', daTai = false;
  function doc() { try { return localStorage.getItem(K); } catch (e) { return null; } }
  function ghi(v) { try { localStorage.setItem(K, v); } catch (e) {} }
  function lang() { try { if (window.MF && MF.L) return MF.L; var v = localStorage.getItem('mf_lang'); if (v === 'vi' || v === 'en') return v; } catch (e) {} return /^vi/i.test(navigator.language || 'vi') ? 'vi' : 'en'; }
  window.mfSK = function (ten) { if (!daTai) return; try { window.clarity('event', ten); } catch (e) {} };

  function tai() {
    if (daTai || !THAT) return; daTai = true;
    if (/^\/(dat-lich|lay-so)\//.test(location.pathname)) document.body ? document.body.setAttribute('data-clarity-mask', 'true') : document.addEventListener('DOMContentLoaded', function () { document.body.setAttribute('data-clarity-mask', 'true'); });
    (function (c, l, a, r, i, t, y) {
      c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); };
      t = l.createElement(r); t.async = 1; t.src = 'https://www.clarity.ms/tag/' + i;
      y = l.getElementsByTagName(r)[0]; y.parentNode.insertBefore(t, y);
    })(window, document, 'clarity', 'script', 'zmnzifxz54');
    try { window.clarity('consent'); } catch (e) {}
  }
  function xoaCookie() {
    ['_clck', '_clsk', 'CLID', 'MUID', 'ANONCHK', 'SM', 'MR'].forEach(function (n) {
      ['', '; domain=.mirafilm.vn', '; domain=mirafilm.vn'].forEach(function (d) { document.cookie = n + '=; Max-Age=0; path=/' + d; });
    });
  }

  // ---- thanh hỏi đồng ý cookie (giọng rạp chiếu, không che nút đặt lịch: nằm trên thanh dính đáy nếu có) ----
  var T = {
    vi: { m: 'Cho Mirafilm dùng cookie đo lường để làm web dễ dùng hơn? Chữ bạn gõ luôn được che.', ok: 'Đồng ý', no: 'Không', more: 'Chi tiết' },
    en: { m: 'Allow analytics cookies so Mirafilm can make this site easier to use? What you type is always masked.', ok: 'Accept', no: 'No thanks', more: 'Details' }
  };
  var bar = null, hen = 0, tuChon = false;   // tuChon: khách tự mở từ nút Cookie ở chân trang → không ẩn khi thấy chân trang
  function viTri() { if (!bar) return; var s = document.querySelector('.sticky-foot'), h = s && s.offsetParent !== null ? s.getBoundingClientRect().height : 0; bar.style.bottom = (h ? h + 8 : 12) + 'px';
    // 10/12 (góp ý Impeccable): không che chân trang – chân trang lộ ra thì ẩn thanh, cuộn lên lại thì hiện
    var f = document.querySelector('.mfpl'); bar.style.display = !tuChon && f && f.getBoundingClientRect().top < innerHeight - 8 ? 'none' : ''; }
  function ve() {
    var t = T[lang()] || T.vi;
    bar.innerHTML = '<p>' + t.m + ' <a href="/chinh-sach/#cookie">' + t.more + '</a></p><div><button type="button" data-dl="co" class="ok">' + t.ok + '</button><button type="button" data-dl="khong">' + t.no + '</button></div>';
  }
  function hoi() {
    if (bar) return;
    if (!document.getElementById('mf-dl-css')) {
      var st = document.createElement('style'); st.id = 'mf-dl-css';
      st.textContent = '.mf-dl{position:fixed;left:12px;right:12px;bottom:12px;z-index:60;max-width:456px;margin:0 auto;padding:10px 12px 10px 14px;border-radius:12px;display:flex;align-items:center;gap:10px;background:rgba(20,2,2,.96);border:1px solid rgba(212,169,94,.45);color:#E9E6D7;box-shadow:0 10px 30px rgba(0,0,0,.45);font:12px/17px "Mono VI",ui-monospace,Menlo,Consolas,monospace;-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}' +
        '.mf-dl p{margin:0;flex:1}.mf-dl a{color:#D4A95E;text-decoration:underline;text-underline-offset:2px}' +
        '.mf-dl div{display:flex;flex-direction:column;gap:6px;flex:0 0 auto}.mf-dl button{min-height:40px;padding:0 14px;border-radius:10px;border:1px solid rgba(233,230,215,.35);background:none;color:#E9E6D7;font:inherit;cursor:pointer}' +
        '.mf-dl button.ok{border-color:rgba(212,169,94,.7)}.mf-dl button:active{transform:scale(.96)}' +
        '@media (min-width:768px){.mf-dl{max-width:600px;padding:12px 12px 12px 16px;gap:16px}.mf-dl div{flex-direction:row;gap:8px}}html.pc .mf-dl{left:auto;right:32px;bottom:32px}@media (prefers-reduced-motion:no-preference){.mf-dl{animation:mfdl .28s ease-out}@keyframes mfdl{from{opacity:0;transform:translateY(12px)}}}';
      document.head.appendChild(st);
    }
    bar = document.createElement('div'); bar.className = 'mf-dl'; bar.setAttribute('role', 'dialog'); bar.setAttribute('aria-label', 'Cookie');
    ve(); document.body.appendChild(bar); viTri(); hen = setInterval(viTri, 500);
    if (!hoi._cuon) { hoi._cuon = true; addEventListener('scroll', viTri, { passive: true }); addEventListener('resize', viTri); }
  }
  function dong() { if (bar) { bar.remove(); bar = null; clearInterval(hen); } }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-dl]');
    if (b) { var v = b.getAttribute('data-dl'), cu = doc(); ghi(v); dong(); if (v === 'co') tai(); else { xoaCookie(); if (cu === 'co' && daTai) location.reload(); } return; }
    if (bar && e.target.closest && e.target.closest('[data-lang]')) setTimeout(function () { if (bar) ve(); }, 0);
  });
  window.mfCookie = function () { dong(); tuChon = true; hoi(); };

  var v = doc();
  if (v === 'co') tai();
  // 10/12 (góp ý Impeccable): lần đầu vào web, thanh hỏi cookie đè lên 2 nút Đặt lịch / Lấy số chờ → chỉ hỏi sau khi khách cuộn qua ~40% màn hình (Clarity vẫn chưa tải trước khi khách đồng ý)
  else if (v !== 'khong') {
    var cho = function () { if (window.scrollY > innerHeight * .4) { removeEventListener('scroll', cho); hoi(); } };
    addEventListener('scroll', cho, { passive: true });
  }

  // Bấm ở đâu → sự kiện phễu (không đổi mã từng trang)
  document.addEventListener('click', function (e) {
    if (!daTai) return;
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
