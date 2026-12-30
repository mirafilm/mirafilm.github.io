/* Phản hồi nút bấm dùng chung (17/12/2026, Hào): web khách, /booth, app NV.
 * Theo common practice UI/UX (Emil Kowalski + Apple HIG + Material):
 * 1. Nhấn: co .97 trong 120 ms (CSS từng trang) – thấy ngay tay đã chạm.
 * 2. Đang xử lý: nút vừa bấm mà gọi máy chủ thì khoá ngay (chặn bấm 2 lần), sau 150 ms hiện vòng xoay tại chỗ, giữ nguyên bề rộng.
 *    Trả lời nhanh hơn 150 ms thì không nháy vòng xoay.
 * 3. Lỗi: nút rung nhẹ + viền cam 1,2 giây; câu báo lỗi hiện ở thanh báo nổi phía dưới (không phải cuộn tìm).
 * 4. Thanh báo (toast): 1 chỗ cố định trên thanh tab, tự ẩn (4 giây, lỗi 6 giây), có nút "Hoàn tác" khi cần, đọc được bằng trình đọc màn hình.
 * Không đổi màu thương hiệu: vòng xoay theo màu chữ của nút, trạng thái dùng màu đã chốt (tốt #6FBF7E, lỗi #F08A7E).
 * Nút không muốn vòng xoay: thêm data-nut="tu-do" (thanh tab, tab con đã có cách báo riêng).
 */
(function () {
  if (window.MF_NUT) return;
  var d = document, CUOI = null, LUC = 0, GIU = 600;
  var css = '' +
    '[aria-busy="true"]{cursor:progress}[aria-busy="true"]:disabled,[aria-busy="true"][aria-disabled="true"]{opacity:1!important}' +
    '.nut-cho{color:transparent!important;-webkit-text-fill-color:transparent}' +
    '.nut-cho>*:not(.nut-xoay){visibility:hidden}' +
    '.nut-xoay{position:absolute;left:50%;top:50%;width:16px;height:16px;margin:-8px 0 0 -8px;border-radius:50%;border:2px solid var(--nut-mau,currentColor);border-right-color:transparent;animation:nutXoay .7s linear infinite;pointer-events:none}' +
    '@keyframes nutXoay{to{transform:rotate(360deg)}}' +
    '.nut-loi{box-shadow:0 0 0 2px #F08A7E!important;animation:nutRung .32s cubic-bezier(.23,1,.32,1)}' +
    '@keyframes nutRung{20%{transform:translateX(-3px)}40%{transform:translateX(3px)}60%{transform:translateX(-2px)}80%{transform:translateX(2px)}}' +
    '#mfToast{position:fixed;left:50%;bottom:calc(var(--nut-day,16px) + env(safe-area-inset-bottom));z-index:9999;width:max-content;max-width:min(440px,calc(100vw - 24px));' +
    'display:flex;align-items:center;gap:10px;padding:10px 10px 10px 14px;border-radius:12px;background:rgba(24,14,12,.97);border:1px solid rgba(233,230,215,.16);' +
    'color:#E9E6D7;font:500 14px/1.35 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.45);' +
    'transform:translate(-50%,12px);opacity:0;pointer-events:none;transition:transform .24s cubic-bezier(.23,1,.32,1),opacity .2s}' +
    '#mfToast.mo{transform:translate(-50%,0);opacity:1;pointer-events:auto}' +
    '#mfToast .ic{flex:none;width:18px;height:18px}#mfToast .chu{flex:1;min-width:0;text-wrap:pretty}#mfToast .nw{display:inline-block;max-width:100%;white-space:normal}' +
    '#mfToast.ok .ic{color:#6FBF7E}#mfToast.loi .ic{color:#F08A7E}#mfToast.tin .ic{display:none}' +
    '#mfToast button{flex:none;height:32px;padding:0 12px;border-radius:8px;border:1px solid rgba(233,230,215,.28);background:transparent;color:inherit;font:600 13px system-ui,-apple-system,sans-serif;cursor:pointer}' +
    '#mfToast button:active{scale:.96}' +
    '@media (prefers-reduced-motion:reduce){.nut-loi{animation:none}#mfToast{transition:opacity .15s}.nut-xoay{animation-duration:1.4s}}';
  var st = d.createElement('style'); st.textContent = css; (d.head || d.documentElement).appendChild(st);

  function laNut(t) { return t && t.closest ? t.closest('button, .btn, [role=button], input[type=submit]') : null; }
  function tuDo(b) { return b.getAttribute('data-nut') === 'tu-do' || !!b.closest('nav, [role=tablist], .thanh, .seg, #navDuoi, [data-nut-nhom="tu-do"]'); }

  // Bắt mọi lần bấm trước khi trang xử lý: nút đang chờ máy chủ thì bỏ qua lần bấm thêm
  d.addEventListener('click', function (e) {
    var b = laNut(e.target); if (!b) return;
    if (b.getAttribute('aria-busy') === 'true') { e.preventDefault(); e.stopImmediatePropagation(); return; }
    CUOI = b; LUC = Date.now();
  }, true);

  function cho(b) {
    b._nutDem = (b._nutDem || 0) + 1;
    if (b._nutDem > 1) return;
    b.setAttribute('aria-busy', 'true');
    var chu0 = b.textContent;
    clearTimeout(b._nutT);
    b._nutT = setTimeout(function () {
      // Trang tự đổi chữ nút ("Đang lưu…") hoặc nút là ảnh → không chồng vòng xoay
      if (!b.isConnected || b.textContent !== chu0 || b.querySelector('img') || !b.textContent.trim()) return;
      var cs = getComputedStyle(b);
      if (cs.position === 'static') { b.style.position = 'relative'; b._nutViTri = 1; }
      b.style.setProperty('--nut-mau', cs.color);
      var x = d.createElement('span'); x.className = 'nut-xoay'; x.setAttribute('aria-hidden', 'true');
      b.appendChild(x); b.classList.add('nut-cho');
    }, 150);
  }
  function xong(b, loi) {
    b._nutDem = Math.max(0, (b._nutDem || 1) - 1);
    if (b._nutDem) return;
    clearTimeout(b._nutT); b.removeAttribute('aria-busy'); b.classList.remove('nut-cho');
    var x = b.querySelector(':scope > .nut-xoay'); if (x) x.remove();
    if (b._nutViTri) { b.style.position = ''; b._nutViTri = 0; }
    b.style.removeProperty('--nut-mau');
    if (loi && b.isConnected) rung(b);
  }
  function rung(b) {
    b.classList.remove('nut-loi'); void b.offsetWidth; b.classList.add('nut-loi');
    clearTimeout(b._nutL); b._nutL = setTimeout(function () { b.classList.remove('nut-loi'); }, 1200);
  }

  // Gắn nút vừa bấm với lệnh gọi máy chủ ngay sau đó (trong 600 ms)
  // Lệnh chạy nền ghi { nen: true } thì không gắn: 30/12 app NV đọc cấu hình đúng lúc vừa bấm làm nút bị khoá, bấm lần sau không ăn
  var F = window.fetch;
  if (F) window.fetch = function () {
    var p = F.apply(this, arguments);
    var b = CUOI && !(arguments[1] && arguments[1].nen) && Date.now() - LUC < GIU && CUOI.isConnected && !tuDo(CUOI) ? CUOI : null;
    if (b) {
      cho(b);
      p.then(function (r) {
        if (!r.ok) return xong(b, true);
        var ct = r.headers.get('content-type') || '';
        if (ct.indexOf('json') < 0) return xong(b, false);
        return r.clone().json().then(function (j) { xong(b, !!(j && j.ok === false)); }, function () { xong(b, false); });
      }, function () { xong(b, true); });
    }
    return p;
  };

  // Thanh báo nổi
  var IC = {
    ok: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>',
    loi: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.5v.01"/></svg>'
  };
  var T = null, TH = 0;
  function toast(chu, o) {
    o = o || {};
    if (!T) {
      T = d.createElement('div'); T.id = 'mfToast'; T.setAttribute('role', 'status'); T.setAttribute('aria-live', 'polite');
      T.addEventListener('click', function (e) { if (!e.target.closest('button')) an(); });
      d.body.appendChild(T);
    }
    clearTimeout(TH);
    if (!chu) { an(); return; }
    var loai = o.loai || 'tin';
    T.className = loai; T.innerHTML = (IC[loai] || '') + '<span class="chu"></span>';
    var c = T.querySelector('.chu'); String(chu).split(' | ').forEach(function (m, i) { if (i) c.appendChild(d.createTextNode(' | ')); var sp = d.createElement('span'); sp.className = 'nw'; sp.textContent = m; c.appendChild(sp); });   // chỉ xuống dòng giữa các cụm
    if (o.hoanTac) {
      var n = d.createElement('button'); n.type = 'button'; n.textContent = o.nutChu || 'Hoàn tác'; n.setAttribute('data-nut', 'tu-do');
      n.onclick = function () { an(); o.hoanTac(); }; T.appendChild(n);
    }
    void T.offsetWidth; T.classList.add('mo');
    TH = setTimeout(an, o.giay ? o.giay * 1000 : (loai === 'loi' ? 6000 : o.hoanTac ? 5000 : 4000));
  }
  function an() { clearTimeout(TH); if (T) T.classList.remove('mo'); }
  // Câu báo cũ (bao(...) ở /booth, app NV): tự đoán loại khi trang không nói rõ
  function bao(chu, ok) {
    if (!chu) { an(); return; }
    var loai = ok === true ? 'ok' : ok === false ? 'loi' : /^(Đã|Xong|Lưu xong)/i.test(chu) ? 'ok' : /^(Đang|Chạm|Chọn|Nhập|Ghi)/i.test(chu) ? 'tin' : 'loi';
    toast(chu, { loai: loai });
  }
  window.MF_NUT = { toast: toast, bao: bao, an: an, rung: rung };
})();
