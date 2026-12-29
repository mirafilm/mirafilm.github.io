/* 30/12/2026 (Hào): app NV và /booth trên ĐIỆN THOẠI chỉ dùng màn hình dọc. iPad, máy tính bảng, máy tính giữ nguyên.
   - iPhone không cho trang web khoá xoay (Safari bỏ qua "orientation" trong manifest, không mở screen.orientation.lock) → xoay ngang
     thì che trang bằng lời nhắc. Trang bên dưới không bị đụng tới: xoay dọc lại là thấy đúng chỗ cũ, chữ đang gõ còn nguyên.
   - Android: thử khoá dọc thật; máy không cho khoá thì cũng hiện lời nhắc như iPhone.
   Không ghi "orientation" vào manifest vì sẽ khoá luôn máy tính bảng Android.
   Hỏi hướng của MÁY, không dùng @media (orientation): Android mở bàn phím làm khung nhìn thấp hơn rộng, CSS tưởng là đang ngang.
   Video mở toàn màn hình nằm trên lớp che nên vẫn xem ngang được. */
(function () {
  if (window !== top || !/iPhone|iPod|Android.*Mobile/.test(navigator.userAgent)) return;
  var d = document, h = screen.orientation, che = null;
  function ngang() { return h && h.type ? h.type.indexOf('landscape') === 0 : Math.abs(window.orientation || 0) === 90; }
  function khoa() {
    var f = d.fullscreenElement;
    try {
      if (f && f.tagName === 'VIDEO') h.unlock();
      else h.lock('portrait').catch(function () { });   // chỉ chạy khi máy cho phép
    } catch (e) { /* máy không có lệnh khoá */ }
  }
  function ve() {
    if (!ngang()) { if (che) che.hidden = true; return; }
    if (!che) {
      var s = d.createElement('style');
      s.textContent = '#xoayDoc{position:fixed;inset:0;z-index:2147483000;background:var(--nen,#141110);color:#F1EDE2;touch-action:none;display:flex;align-items:center;justify-content:center;gap:20px;' +
        'padding:16px max(16px,env(safe-area-inset-right)) 16px max(16px,env(safe-area-inset-left));font:15px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}' +
        '#xoayDoc[hidden]{display:none}#xoayDoc svg{width:56px;height:56px;flex:none;color:#E8B04A}#xoayDoc b{display:block;font-size:20px;font-weight:600;line-height:1.3}';
      d.head.appendChild(s);
      che = d.createElement('div'); che.id = 'xoayDoc'; che.setAttribute('role', 'alert');
      che.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<rect x="8" y="3" width="8.5" height="15" rx="1.8"/><path d="M11.3 15.6h1.9M4.5 9.5v5.2a5.8 5.8 0 0 0 5.8 5.8h1.2M2.5 11.5l2-2 2 2"/></svg><div><b>Xoay dọc điện thoại nhé</b>App chỉ dùng màn hình dọc.</div>';
      d.documentElement.appendChild(che);   // gắn vào <html>: không chờ <body>, không bị trang vẽ lại xoá mất
    }
    che.hidden = false;
  }
  if (h && h.addEventListener) h.addEventListener('change', ve);
  addEventListener('orientationchange', ve); addEventListener('resize', ve); addEventListener('pageshow', ve);
  d.addEventListener('fullscreenchange', khoa);
  khoa(); ve();
})();
