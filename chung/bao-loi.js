/* 23/12/2026 (Hào duyệt): trang nào lỗi thì tự gửi về Sổ lỗi (/booth › Máy & giá › Sổ lỗi). Nạp TRƯỚC mọi file khác để bắt cả lỗi lúc tải.
 * Chỉ gửi: câu lỗi, chỗ lỗi trong mã, đường dẫn trang (KHÔNG kèm ?… hay #…: mã album của khách nằm ở đó), tên hàm của nút vừa bấm, loại máy.
 * Không gửi chữ trên màn hình, nội dung ô nhập, tên hay số điện thoại. Mỗi lỗi 1 lần / lần mở trang, tối đa 8 lỗi.
 */
(function () {
  if (window.MF_LOI) return;
  var DICH = 'https://api.mirafilm.vn/loi', DA = {}, SO = 0, NUT = '';
  var BO = /^Script error\.?$|ResizeObserver loop|Failed to fetch|Load failed|NetworkError|network connection was lost|AbortError|The operation was aborted|signal is aborted|Importing a module script failed|play\(\) request was interrupted|request is not allowed by the user agent|WKWebView|webkit\.messageHandlers|instantSearchSDKJSBridge|_AutofillCallbackHandler|zaloJSV2|Java (object|bridge)|extension:\/\//i;
  function sach(s) { return String(s || '').replace(/(https?:\/\/[^\s?#)]+)[?#][^\s:)]*/g, '$1').replace(/https?:\/\/mirafilm\.vn/g, ''); }
  function gui(tieu, cho, nd) {
    tieu = sach(tieu).slice(0, 300); cho = sach(cho).slice(0, 200); nd = sach(nd).slice(0, 4000);
    if (!tieu || BO.test(tieu) || /extension:\/\/|static\.cloudflareinsights\.com/.test(cho + nd)) return;   // mã đếm lượt xem của Cloudflare hay bị trình chặn quảng cáo chặn, trang vẫn chạy đủ
    var k = tieu + cho; if (DA[k] || SO >= 8) return; DA[k] = 1; SO++;
    window.MF_LOI.ds.push(tieu);
    if (location.hostname !== 'mirafilm.vn') return;   // bản thử trên máy / kiểm thử: chỉ ghi vào MF_LOI.ds
    var s = document.querySelector('script[src*="?v="]:not([src*="bao-loi"])');
    try {
      fetch(DICH, { method: 'POST', keepalive: true, credentials: 'omit', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ trang: location.pathname, tieu: tieu, cho: cho, nd: nd, nut: NUT, may: navigator.userAgent.slice(0, 200), ban: s ? s.getAttribute('src').split('?v=')[1] : '' }) }).catch(function () { });
    } catch (e) { }
  }
  window.MF_LOI = { ds: [], gui: gui };
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest && e.target.closest('button,a,[onclick]'); if (!b) return;
    var f = /([\w$]+)\s*\(/.exec(b.getAttribute('onclick') || '');
    NUT = f ? f[1] : b.id || b.getAttribute('data-tab') || String(b.className || '').split(' ')[0] || b.tagName;
  }, true);
  window.addEventListener('error', function (e) {
    if (e.message) gui(e.message, (e.filename || '') + ':' + (e.lineno || 0), e.error && e.error.stack);
    else if (e.target && e.target.tagName === 'SCRIPT') gui('Không tải được file mã của trang', e.target.src);
  }, true);
  window.addEventListener('unhandledrejection', function (e) {
    var r = e.reason; if (!r || !r.stack || !(r instanceof Error)) return;   // câu báo cho người dùng (nhập sai…) không phải lỗi mã
    if (!/^(Type|Reference|Range|Syntax)Error/.test(r.name)) return;
    gui(r.name + ': ' + r.message, (r.stack.match(/https?:\/\/[^\s)]+/) || [''])[0], r.stack);
  });
})();
