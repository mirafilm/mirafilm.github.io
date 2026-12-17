/* Icon chuyển động 1 lần khi bấm (18/12/2026, Hào duyệt ý tưởng từ Itshover; viết lại bằng CSS vì web không dùng React).
 * Chỉ nạp ở app NV và /booth (không nạp ở trang khách).
 * Cách dùng: thêm data-dong="<kiểu>" vào nút có icon nét (svg). Bấm → icon chạy 1 lần, ≤ 0,45 giây, không lặp.
 * Kiểu: ve (vẽ lại mọi nét) · tick (vẽ lại nét cuối) · o (các ô bật lên lần lượt) · lac (lắc nhẹ) · cham (3 chấm nảy)
 *       xoay (quay 90°) · nay (nảy lên) · chup (ống kính co lại như bấm máy) · chuong (chuông lắc + số đỏ bật).
 * Gọi tay: MF_DONG.chay(nút) (vd chuông khi có thông báo mới). Máy bật "Giảm chuyển động" → không chạy.
 * Chỉ dùng transform, opacity, stroke-dashoffset; trạng thái cuối y hệt icon tĩnh.
 */
(function () {
  if (window.MF_DONG) return;
  var d = document, it = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var E = 'cubic-bezier(.23,1,.32,1)', S = '.mfd-chay[data-dong=';
  var css = '' +
    '[data-dong] svg *{transform-box:fill-box;transform-origin:center}' +
    S + 've] svg path,' + S + 've] svg line,' + S + 'tick] svg>:last-child{stroke-dasharray:1;animation:mfdVe .42s cubic-bezier(.65,0,.35,1)}' +
    '@keyframes mfdVe{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}' +
    S + 'o] svg>*{animation:mfdO .36s cubic-bezier(.34,1.56,.64,1) both}' +
    S + 'o] svg>:nth-child(2){animation-delay:.04s}' + S + 'o] svg>:nth-child(3){animation-delay:.08s}' + S + 'o] svg>:nth-child(4){animation-delay:.12s}' +
    '@keyframes mfdO{from{transform:scale(.4);opacity:.2}}' +
    S + 'lac] svg{animation:mfdLac .42s cubic-bezier(.36,.07,.19,.97)}' +
    '@keyframes mfdLac{25%{transform:rotate(-12deg)}60%{transform:rotate(8deg)}}' +
    S + 'cham] svg>*{animation:mfdCham .4s ' + E + '}' + S + 'cham] svg>:nth-child(2){animation-delay:.05s}' + S + 'cham] svg>:nth-child(3){animation-delay:.1s}' +
    '@keyframes mfdCham{40%{transform:translateY(-4px)}}' +
    S + 'xoay] svg{animation:mfdXoay .45s ' + E + '}' +
    '@keyframes mfdXoay{from{transform:rotate(-90deg)}}' +
    S + 'nay] svg{animation:mfdNay .4s ' + E + '}' +
    '@keyframes mfdNay{40%{transform:translateY(-3px)}}' +
    S + 'chup] svg circle{animation:mfdChup .36s ' + E + '}' +
    '@keyframes mfdChup{35%{transform:scale(.55)}}' +
    S + 'chuong] svg{transform-origin:50% 8%;animation:mfdReo .6s cubic-bezier(.36,.07,.19,.97)}' +
    S + 'chuong] b{animation:mfdSo .32s cubic-bezier(.34,1.56,.64,1)}' +
    '@keyframes mfdReo{15%{transform:rotate(16deg)}35%{transform:rotate(-13deg)}55%{transform:rotate(8deg)}75%{transform:rotate(-4deg)}}' +
    '@keyframes mfdSo{from{transform:scale(0)}}' +
    '@media (prefers-reduced-motion:reduce){[data-dong] svg,[data-dong] svg *,[data-dong] b{animation:none!important}}';
  var st = d.createElement('style'); st.textContent = css; (d.head || d.documentElement).appendChild(st);
  function chay(el) {
    if (!el || it.matches || !el.getAttribute('data-dong')) return;
    [].forEach.call(el.querySelectorAll('svg path,svg line'), function (p) { if (!p.hasAttribute('pathLength')) p.setAttribute('pathLength', '1'); });
    el.classList.remove('mfd-chay'); void el.offsetWidth; el.classList.add('mfd-chay');
    clearTimeout(el._mfd); el._mfd = setTimeout(function () { el.classList.remove('mfd-chay'); }, 900);
  }
  d.addEventListener('click', function (e) { var b = e.target && e.target.closest && e.target.closest('[data-dong]'); if (b) chay(b); }, true);
  window.MF_DONG = { chay: chay };
})();
