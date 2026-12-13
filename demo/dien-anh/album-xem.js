// Demo 13/12 – album /a/: mở ảnh lớn bằng cú "cắt cận" (ảnh phóng ra từ đúng ô vừa chạm), đóng thì thu về ô cũ.
// WAAPI, chỉ transform + opacity. Không đổi luồng tải ảnh/viền; tắt dưới prefers-reduced-motion.
(function () {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var xem = document.getElementById('xem'), anh = document.getElementById('xemAnh'), o = null, E = 'cubic-bezier(.32,.72,0,1)';
  document.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('#anhs .anh'); if (a && !e.target.closest('.tim')) o = a.querySelector('img') || a; }, true);
  function bay(tu, nguoc, xong) {
    var r = tu.getBoundingClientRect(), d = anh.getBoundingClientRect(); if (!d.width || !r.width) { xong && xong(); return; }
    var s = Math.max(r.width / d.width, r.height / d.height), dx = r.left + r.width / 2 - (d.left + d.width / 2), dy = r.top + r.height / 2 - (d.top + d.height / 2);
    var k = [{ transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + s + ')' }, { transform: 'none' }];
    var a1 = anh.animate(nguoc ? k.reverse() : k, { duration: nguoc ? 220 : 340, easing: nguoc ? 'cubic-bezier(.23,1,.32,1)' : E });
    xem.animate([{ backgroundColor: 'rgba(0,0,0,0)' }, { backgroundColor: 'rgba(0,0,0,.96)' }][nguoc ? 'reverse' : 'slice'](), { duration: nguoc ? 200 : 260, easing: 'ease-out' });
    [].forEach.call(xem.children, function (c) { if (c !== anh) c.animate([{ opacity: 0 }, { opacity: 1 }][nguoc ? 'reverse' : 'slice'](), { duration: nguoc ? 120 : 200, delay: nguoc ? 0 : 140, fill: 'backwards' }); });
    a1.onfinish = function () { xong && xong(); };
  }
  new MutationObserver(function () { if (xem.classList.contains('on') && o) { var t = o; var chay = function () { bay(t, false); }; if (anh.complete && anh.naturalWidth) requestAnimationFrame(chay); else anh.addEventListener('load', chay, { once: true }); } }).observe(xem, { attributes: true, attributeFilter: ['class'] });
  var dong = document.getElementById('dongXem');
  dong.addEventListener('click', function (e) {
    if (dong._qua) { dong._qua = 0; o = null; return; }          // lượt bấm thật sau khi đã thu ảnh về
    if (!o) return; e.stopImmediatePropagation(); var t = o;
    bay(t, true, function () { dong._qua = 1; dong.click(); });
  }, true);
})();
