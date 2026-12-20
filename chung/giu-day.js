// 20/12/2026 (Hào, iPhone, app ngoài màn hình chính): thanh nút đáy (/booth #navDuoi, app NV .thanh) bị bung lên giữa trang,
// cách đáy ~đúng 1 bàn phím. Lỗi của iOS Safari: sau khi bàn phím / bánh xe chọn (ô lọc, ngày, số tiền…) đóng lại, phần tử
// position:fixed; bottom:0 vẫn tính theo khung nhìn cũ (lúc còn bàn phím) → lơ lửng giữa trang cho tới khi tắt hẳn app.
// Cách sửa: (a) iPhone/iPad đang gõ/chọn thì body có class dangGo → CSS mỗi trang ẩn thanh (iOS khỏi phải dời nó theo bàn phím);
// (b) mỗi khi khung nhìn đổi / cuộn / đóng bàn phím / quay lại app: đo đáy thật của màn hình (visualViewport) và kéo thanh xuống đúng chỗ.
/* exported giuThanhDay */
function giuThanhDay(nav) {
  var vv = window.visualViewport, lech = 0, hen = 0;
  var ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);   // Android tự co trang khi có bàn phím → giữ thanh, không ẩn
  if (!nav || !vv) return;
  function dangGo() { var a = document.activeElement; return !!(a && a.matches && a.matches('input:not([type=checkbox]):not([type=radio]):not([type=button]),textarea,select,[contenteditable=""],[contenteditable=true]')); }
  function giuDay() {
    hen = 0;
    document.body.classList.toggle('dangGo', ios && dangGo());
    if (getComputedStyle(nav).display === 'none' || dangGo() || vv.scale > 1.01) { datLech(0); return; }
    var r = nav.getBoundingClientRect(), duoi = parseFloat(getComputedStyle(nav).bottom) || 0;
    var can = Math.round(vv.offsetTop + vv.height - duoi - (r.bottom - lech));   // thanh cần xuống thêm bao nhiêu px
    datLech(can > 2 && can < vv.height * 0.8 ? can : 0);
  }
  function datLech(px) { if (px === lech) return; lech = px; nav.style.transform = px ? 'translateY(' + px + 'px)' : ''; }
  function hen1() { if (!hen) hen = requestAnimationFrame(giuDay); }
  function hen2() { hen1(); setTimeout(hen1, 350); setTimeout(hen1, 900); }   // bàn phím iOS đóng có hiệu ứng ~0,3 giây
  vv.addEventListener('resize', hen1); vv.addEventListener('scroll', hen1);
  addEventListener('scroll', hen1, { passive: true }); addEventListener('resize', hen1);
  document.addEventListener('focusin', hen1); document.addEventListener('focusout', hen2);
  addEventListener('pageshow', hen2); addEventListener('orientationchange', hen2);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) hen2(); });
  hen2();
}
