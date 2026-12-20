// Tab Hỏi đáp (21/12, Hào duyệt): 1 kênh chung cho nhân viên 3 chi nhánh, thay ô Hỏi trong Sổ tay.
// Máy chủ (may-chu cloudflare/src/hoi-dap.js): hdKenh (kênh, lọc, doi = chỉ câu mới/vừa đổi), hdHoi (trợ lý trả lời theo Sổ tay;
// câu riêng → hỏi lại trước khi đăng), hdDG (Rõ rồi / Chưa đúng), hdTim (tìm không dấu), hdTrung (câu cũ giống ý trước khi gửi),
// quản lý: hdGot (AI gọt câu trả lời) → hdTL (đăng), hdChuyen (chuyển anh Hào).
// Câu trả lời nằm ngay dưới câu hỏi; thanh màu theo người trả lời: Trợ lý xanh lá, Quản lý xanh dương, anh Hào vàng.
// Mỗi câu trả lời có nút "làm ngay" (danh sách cố định NUT) mở đúng màn hình app + chip Sổ tay mở đúng bước.
(function () {
  var A = null, $ = function (i) { return document.getElementById(i); };
  var DS = {}, LOC = '', HET = false, META = {}, DOI = 0, T = null, TIM = null, CHO = [], DANG = false, MO = false, ST = null, LAN = 0;
  var NHAP_K = 'mfnv_hd_nhap';
  function e(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function bo(s) { return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase(); }
  var NUT = { chot_ca: 'Mở Chốt ca', hoa_don: 'Mở Chốt ca › Hoá đơn', ma_giam: 'Mở Mã giảm giá', km_cho: 'Mở KM chờ', dang_ky_ca: 'Mở Đăng ký ca', vao_ca: 'Mở Vào ca',
    su_co: 'Báo sự cố ngay', ban_giao: 'Ghi bàn giao ca sau', gui_ql: 'Ghi chú gửi quản lý', thong_bao: 'Mở Bảng thông báo', ql_duyet: 'Mở Cần duyệt', ql_viec: 'Mở Việc quản lý' };
  var IC = {
    tim: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/></svg>',
    so: '<svg viewBox="0 0 24 24"><path d="M5 4h10a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h10"/></svg>',
    gui: '<svg viewBox="0 0 24 24"><path d="M4 12l16-8-6 16-2-7z"/></svg>',
    toi: '<svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg>',
    lui: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
    len: '<svg viewBox="0 0 24 24"><path d="M12 19V5M6 11l6-6 6 6"/></svg>',
    xuong: '<svg viewBox="0 0 24 24"><path d="M12 5v14M6 13l6 6 6-6"/></svg>',
    mo: '<svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>',
    tick: '<svg viewBox="0 0 24 24"><path d="M5 12l4 4L19 6"/></svg>'
  };
  var CSS = '#tabHoiDap{--hd-the2:#252020;--hd-ok:#6FBF7E;--hd-xanh:#8FB6D9}' +
    '#tabHoiDap svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round;flex:none}' +
    '.hd-dau{display:flex;align-items:center;gap:8px;margin:4px 0 10px}.hd-dau h1{flex:1;margin:0;font-size:22px;line-height:1.2}.hd-dau h1 span{display:block;font-size:12px;font-weight:400;color:var(--phu);margin-top:2px;letter-spacing:0}' +
    '.hd-tron{all:unset;box-sizing:border-box;width:44px;height:44px;border-radius:10px;background:var(--the);border:1px solid var(--vien);display:grid;place-items:center;color:var(--kem);cursor:pointer}' +
    '.hd-tron:focus-visible,.hd-loc button:focus-visible{outline:2px solid var(--vang);outline-offset:2px}' +
    '.hd-loc{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;margin:0 -16px 6px;padding:0 16px 6px}.hd-loc::-webkit-scrollbar{display:none}' +
    '.hd-loc button{all:unset;box-sizing:border-box;flex:none;font-size:13px;padding:0 12px;min-height:34px;display:inline-flex;align-items:center;gap:5px;border-radius:99px;background:var(--the);border:1px solid var(--vien);color:var(--phu);cursor:pointer;white-space:nowrap}' +
    '.hd-loc button.on{background:rgba(232,176,74,.14);border-color:rgba(232,176,74,.5);color:var(--vang)}.hd-loc b{color:var(--kem);font-weight:600}' +
    '.hd-luong{display:flex;flex-direction:column;gap:16px;padding:6px 0 12px}' +
    '.hd-cu{all:unset;align-self:center;cursor:pointer;font-size:13px;color:var(--phu);border:1px solid var(--vien);border-radius:99px;padding:6px 12px;min-height:20px}' +
    '.hd-ngay{align-self:center;font-size:12px;color:var(--phu);background:var(--the);border:1px solid var(--vien);padding:2px 10px;border-radius:99px}' +
    '.hd-cap{display:flex;flex-direction:column;gap:4px;max-width:88%;scroll-margin:90px 0 140px}.hd-cap.ban{align-self:flex-end;align-items:flex-end}' +
    '.hd-cap.sang .hd-hoi{box-shadow:0 0 0 2px var(--vang)}' +
    '.hd-ai{font-size:12px;color:var(--phu);display:flex;gap:6px;align-items:center;flex-wrap:wrap}.hd-ai b{font-weight:600;color:var(--kem)}' +
    '.hd-cn{font-size:11px;padding:0 5px;border-radius:4px;border:1px solid var(--vien);color:var(--phu);line-height:16px}' +
    '.hd-hoi{background:var(--the);border:1px solid var(--vien);border-radius:14px 14px 14px 4px;padding:9px 12px;font-size:15px;line-height:1.42;white-space:pre-wrap;word-break:break-word;transition:box-shadow .3s}' +
    '.ban .hd-hoi{background:#3A2E1A;border-color:#5A4522;border-radius:14px 14px 4px 14px}' +
    '.hd-dap{margin:2px 0 0 10px;border-left:2px solid var(--vien);padding-left:10px;display:flex;flex-direction:column;gap:6px;align-self:stretch;text-align:left}' +
    '.hd-dap.bot{border-left-color:#2F5A3A}.hd-dap.ql{border-left-color:#35506A}.hd-dap.hao{border-left-color:#6A5020}' +
    '.hd-noi{font-size:14.5px;line-height:1.45;word-break:break-word}.hd-noi p{margin:0 0 4px}.hd-noi ol{margin:3px 0 0;padding-left:20px}.hd-noi li{margin:2px 0;padding:0;border:0;display:list-item;font-size:14.5px}' +
    '.hd-vai{font-size:12px;font-weight:600;display:flex;gap:6px;align-items:center}.hd-vai span{font-weight:400;color:var(--phu)}' +
    '.hd-vai.bot{color:var(--hd-ok)}.hd-vai.ql{color:var(--hd-xanh)}.hd-vai.hao{color:var(--vang)}' +
    '.hd-tt{font-size:12px;display:inline-flex;align-items:center;gap:5px;padding:3px 8px;border-radius:6px;font-weight:600;align-self:flex-start}' +
    '.hd-tt.ql{background:rgba(143,182,217,.13);color:var(--hd-xanh)}.hd-tt.hao{background:rgba(232,176,74,.13);color:var(--vang)}' +
    '.hd-tt.gap{background:rgba(240,138,126,.14);color:var(--cam)}.hd-tt.xong{background:rgba(111,191,126,.12);color:var(--hd-ok)}.hd-tt.rieng{background:var(--the);color:var(--phu);border:1px solid var(--vien)}' +
    '.hd-hanh{display:flex;gap:6px;flex-wrap:wrap;margin-top:2px}' +
    '.hd-lam{all:unset;box-sizing:border-box;cursor:pointer;display:inline-flex;align-items:center;gap:4px;font-size:14px;font-weight:600;color:#1A1408;background:var(--vang);border-radius:9px;padding:0 10px 0 12px;min-height:40px}' +
    '.hd-lam svg{width:16px!important;height:16px!important}.hd-lam.do{background:var(--cam);color:#2A0F0B}' +
    '.hd-chip{all:unset;box-sizing:border-box;cursor:pointer;display:inline-flex;align-items:center;gap:6px;font-size:13px;color:var(--vang);background:rgba(232,176,74,.1);border:1px solid rgba(232,176,74,.35);border-radius:9px;padding:0 10px;min-height:40px;max-width:100%}' +
    '.hd-chip svg{width:15px!important;height:15px!important}.hd-chip span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '.hd-duoi{display:flex;gap:6px;align-items:center;flex-wrap:wrap}' +
    '.hd-duoi button{all:unset;box-sizing:border-box;cursor:pointer;font-size:13px;color:var(--phu);border:1px solid var(--vien);border-radius:99px;padding:0 12px;min-height:34px;display:inline-flex;align-items:center;gap:5px}' +
    '.hd-duoi button.ok{color:var(--hd-ok);border-color:#2C4A33}.hd-duoi button:disabled{opacity:.5}' +
    '.hd-kt{font-size:12px;color:var(--vang);display:flex;gap:5px;align-items:center}.hd-kt svg{width:14px!important;height:14px!important}' +
    '.hd-dang{font-size:13px;color:var(--phu);display:flex;align-items:center;gap:8px}' +
    '.hd-cham{display:inline-flex;gap:3px}.hd-cham i{width:5px;height:5px;border-radius:50%;background:var(--hd-ok);animation:hdNhay 1.2s infinite}.hd-cham i:nth-child(2){animation-delay:.2s}.hd-cham i:nth-child(3){animation-delay:.4s}' +
    '@keyframes hdNhay{0%,100%{opacity:.3}50%{opacity:1}}@media (prefers-reduced-motion:reduce){.hd-cham i{animation:none;opacity:.8}}' +
    '.hd-loi{font-size:13px;color:var(--cam);display:flex;gap:8px;align-items:center}.hd-loi button{all:unset;cursor:pointer;color:var(--kem);border:1px solid var(--vien);border-radius:8px;padding:0 10px;min-height:32px;display:inline-flex;align-items:center;background:var(--the)}' +
    '.hd-gon{all:unset;box-sizing:border-box;cursor:pointer;font-size:13px;color:var(--phu);display:flex;gap:6px;align-items:center;padding:6px 10px;border:1px dashed var(--vien);border-radius:10px;align-self:flex-start;min-height:36px}.hd-gon svg{width:15px!important;height:15px!important}' +
    '.hd-khach{font:italic 15px/22px Georgia,"Times New Roman",serif;border-left:2px solid var(--vien);padding-left:10px;margin:0}' +
    '.hd-nho{font-size:12px;color:var(--phu)}' +
    /* ô gửi dính đáy, trên thanh nút */
    '.hd-goi{position:sticky;bottom:var(--hd-day,64px);z-index:5;background:var(--nen);border-top:1px solid var(--vien);margin:0 -16px;padding:8px 16px 8px}' +
    'body.dangGo .hd-goi{bottom:0}' +
    '.hd-o{display:flex;gap:8px;align-items:flex-end}' +
    '.hd-o textarea{flex:1;min-height:46px;max-height:140px;margin:0;resize:none;font-size:16px;line-height:1.4;padding:11px 12px;border-radius:12px;background:var(--the)}' +
    '.hd-gui{all:unset;box-sizing:border-box;cursor:pointer;width:46px;height:46px;border-radius:12px;background:var(--vang);display:grid;place-items:center;color:#1A1408;flex:none}.hd-gui:disabled{opacity:.45;cursor:default}' +
    '.hd-han{font-size:12px;color:var(--phu);margin:5px 2px 0}' +
    /* thẻ câu giống, gọt, bảng riêng */
    '.hd-trung{background:var(--the);border:1px solid #2C4A33;border-radius:14px;padding:12px;margin:0 0 8px;max-height:52vh;overflow:auto}.hd-trung h3{font-size:13.5px;color:var(--hd-ok);font-weight:600;margin:0 0 8px}' +
    '.hd-trung .hd-cap{max-width:100%}' +
    '.hd-nuts{display:flex;gap:8px;margin-top:10px}.hd-nuts button{all:unset;box-sizing:border-box;cursor:pointer;flex:1;text-align:center;font-size:14.5px;font-weight:600;min-height:44px;padding:0 6px;border-radius:10px;border:1px solid var(--vien);background:var(--hd-the2);color:var(--kem);display:grid;place-items:center}' +
    '.hd-nuts button.chinh{background:var(--vang);color:#1A1408;border-color:var(--vang);margin:0;width:auto}.hd-nuts button:disabled{opacity:.5}' +
    '.hd-got{background:var(--the);border:1px solid var(--vien);border-radius:14px;padding:12px;align-self:stretch;max-width:100%}.hd-got h3{font-size:12.5px;font-weight:600;color:var(--phu);margin:0 0 6px}' +
    '.hd-got textarea{margin:0;min-height:84px;font-size:15px}.hd-got textarea[id^=hdGotB]{min-height:150px}.hd-got .canh{font-size:13px;color:var(--cam);margin:8px 0 0}' +
    '.hd-nen{position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:30}' +
    '.hd-chan{position:fixed;left:0;right:0;bottom:0;z-index:31;max-width:460px;margin:0 auto;background:#1A1715;border-top:1px solid var(--vien);border-radius:18px 18px 0 0;padding:16px 16px calc(18px + env(safe-area-inset-bottom));box-shadow:0 -12px 40px rgba(0,0,0,.6)}' +
    '.hd-chan h3{font-size:17px;margin:0 0 6px}.hd-chan p{font-size:14px;color:var(--phu);line-height:1.45;margin:0}.hd-chan .hd-nuts{flex-direction:column}' +
    '.hd-chan .hd-nuts button.nhe{border:0;background:none;color:var(--phu);font-weight:500}' +
    '.hd-nhay{all:unset;box-sizing:border-box;cursor:pointer;position:fixed;left:50%;transform:translateX(-50%);top:calc(12px + env(safe-area-inset-top));z-index:20;background:var(--vang);color:#1A1408;font-size:13px;font-weight:600;padding:0 14px;min-height:36px;border-radius:99px;display:flex;gap:6px;align-items:center;box-shadow:0 6px 18px rgba(0,0,0,.5);white-space:nowrap}' +
    '.hd-nhay.duoi{top:auto;bottom:calc(var(--hd-day,64px) + 96px)}.hd-nhay svg{width:16px!important;height:16px!important}' +
    /* màn trống + tìm */
    '.hd-trong{padding:12px 0 8px}.hd-trong h2{font-size:20px;line-height:1.3;font-weight:650;margin:0}.hd-trong p{font-size:14px;color:var(--phu);line-height:1.5;margin:6px 0 0}' +
    '.hd-tieu{font-size:13px;color:var(--phu);margin:20px 0 8px;font-weight:600}' +
    '.hd-goiy{display:flex;flex-direction:column;gap:8px}.hd-goiy button{all:unset;box-sizing:border-box;cursor:pointer;font-size:14.5px;padding:11px 12px;border:1px solid var(--vien);background:var(--the);border-radius:12px;display:flex;justify-content:space-between;gap:10px;align-items:center;min-height:44px}' +
    '.hd-goiy i{font-style:normal;font-size:12px;color:var(--phu);white-space:nowrap}' +
    '.hd-tim{display:flex;gap:8px;align-items:center;background:var(--the);border:1px solid rgba(232,176,74,.5);border-radius:12px;padding:0 12px;margin:0 0 8px}.hd-tim input{border:0;background:none;padding:12px 0;margin:0;outline:none;font-size:16px}' +
    '.hd-dem{font-size:12.5px;color:var(--phu);margin:8px 2px 2px}' +
    '.hd-kq{all:unset;box-sizing:border-box;display:block;width:100%;cursor:pointer;padding:12px 0;border-bottom:1px solid var(--vien)}' +
    '.hd-kq .h{font-size:15px;line-height:1.4}.hd-kq .t{font-size:13.5px;color:var(--phu);margin-top:4px;line-height:1.4}.hd-kq .m{font-size:12px;color:var(--phu);margin-top:6px;display:flex;gap:8px;align-items:center;flex-wrap:wrap}' +
    '.hd-kq mark{background:rgba(232,176,74,.25);color:var(--kem);border-radius:3px;padding:0 2px}' +
    '.hd-mo-kq{padding:8px 0 12px;border-bottom:1px solid var(--vien)}.hd-mo-kq .hd-cap{max-width:100%}';

  // ---------- tiện ích ----------
  function cnToi() { var N = A.NV; return (N.dangCa && N.dangCa.cn) || (N.cn && N.cn[0]) || (N.qlCN && N.qlCN[0]) || ''; }
  function qlCua(cn) { var N = A.NV; return !!N.ql && (!N.qlCN || !N.qlCN.length || N.qlCN.indexOf(cn) >= 0); }
  function gio(s) { var d = new Date(s * 1000); return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
  function ngay(s) {
    var d = new Date(s * 1000), h = new Date(); h.setHours(0, 0, 0, 0);
    var k = Math.round((h - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5);
    return k === 0 ? 'Hôm nay' : k === 1 ? 'Hôm qua' : ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][d.getDay()] + ' ' + ('0' + d.getDate()).slice(-2) + '/' + ('0' + (d.getMonth() + 1)).slice(-2);
  }
  function luc(s) { var n = ngay(s); return (n === 'Hôm nay' ? '' : n.toLowerCase() + ' ') + gio(s); }
  function chu(t) {   // chữ trả lời: dòng "1. …" liền nhau → danh sách số
    var dong = String(t || '').split('\n'), h = '', ol = '';
    dong.forEach(function (d) {
      var m = /^\s*\d+[.)]\s+(.*)$/.exec(d);
      if (m) { ol += '<li>' + e(m[1]) + '</li>'; return; }
      if (ol) { h += '<ol>' + ol + '</ol>'; ol = ''; }
      if (d.trim()) h += '<p>' + e(d) + '</p>';
    });
    return h + (ol ? '<ol>' + ol + '</ol>' : '');
  }
  function tenMuc(m) {
    var id = String(m || '').split(':')[0], x = ST && ST.muc && ST.muc.filter(function (y) { return y.id === id; })[0];
    return x ? x.ten : '';
  }
  function taiST() {   // tên chủ đề Sổ tay cho chip (dùng chung bản lưu với tab Sổ tay)
    if (ST) return;
    var c = A.nhoDoc && A.nhoDoc('soTay', { chung: 1 }); if (c && c.muc) ST = c;
    A.nho('soTay', { chung: 1 }, function (d) { ST = d; if (MO) veLuong(); }).catch(function () { });
  }
  function bao(t, ok) { if (window.MF_NUT) window.MF_NUT.bao(t, ok ? true : undefined); else A.bao(t, ok); }

  // ---------- 1 câu hỏi + câu trả lời ----------
  function vaiCua(r) { return r.vai_tl === 'ql' ? 'ql' : r.vai_tl === 'hao' ? 'hao' : 'bot'; }
  function hanh(r) {
    var h = '';
    if (r.nut && NUT[r.nut] && (r.nut.indexOf('ql_') !== 0 || A.NV.ql)) h += '<button type="button" class="hd-lam' + (r.nut === 'su_co' ? ' do' : '') + '" data-lam="' + e(r.nut) + '" data-id="' + r.id + '">' + e(NUT[r.nut]) + IC.toi + '</button>';
    var tm = tenMuc(r.muc);
    if (tm) h += '<button type="button" class="hd-chip" data-muc="' + e(r.muc) + '" data-id="' + r.id + '">' + IC.so + '<span>Sổ tay: ' + e(tm) + '</span></button>';
    return h ? '<div class="hd-hanh">' + h + '</div>' : '';
  }
  function duoi(r) {
    var h = '';
    if (r.tt === 'xong' || (r.tt === 'da_tra' && r.loai !== 'gap')) {
      h += '<button type="button" class="' + (r.toi_ro ? 'ok' : '') + '" data-ro="' + r.id + '"' + (r.toi_ro ? ' disabled' : '') + '>' + (r.toi_ro ? IC.tick.replace('<svg', '<svg style="width:14px;height:14px"') : '') + 'Rõ rồi' + (r.ro ? ' · ' + r.ro : '') + '</button>';
      if (r.cua_toi && r.vai_tl === 'bot' && r.danh_gia !== 'sai') h += '<button type="button" data-sai="' + r.id + '">Chưa đúng</button>';
    }
    return h ? '<div class="hd-duoi">' + h + '</div>' : '';
  }
  function dap(r) {
    var v = vaiCua(r), h = '';
    if (r.tt === 'dang') return '<div class="hd-dap bot"><div class="hd-dang"><span class="hd-cham"><i></i><i></i><i></i></span>Trợ lý đang đọc Sổ tay…</div></div>';
    if (r.tt === 'bo') return '<div class="hd-dap"><span class="hd-tt rieng">Đã đóng</span>' + (r.dong ? '<div class="hd-noi hd-nho">' + e(r.dong) + '</div>' : '') + '</div>';
    if (r.tt === 'xong' || r.tt === 'da_tra') {
      var noi = r.tt === 'xong' && r.vai_tl !== 'bot' ? chu(r.anh) : chu([r.tra_loi].concat((r.buoc || []).map(function (b, i) { return (i + 1) + '. ' + b; })).join('\n')) || chu(r.anh);
      h += '<div class="hd-vai ' + v + '">' + e(r.nguoi_tl || 'Trợ lý') + (v === 'ql' ? '<span>Quản lý</span>' : '') + '<span>' + (r.luc_tl ? gio(r.luc_tl) : '') + '</span></div>';
      if (r.loai === 'gap') h += '<span class="hd-tt gap">Gấp, đã báo quản lý ' + e(r.cn || '') + '</span>';
      h += '<div class="hd-noi">' + noi + '</div>' + hanh(r) + duoi(r);
      if (r.faq && r.tt === 'xong') h += '<div class="hd-kt">' + IC.tick + 'Đã vào kiến thức chung</div>';
      return '<div class="hd-dap ' + v + '">' + h + '</div>';
    }
    // đang chờ người trả lời: trợ lý nói trước phần đã biết
    var cho = r.tt === 'cho_ql' ? '<span class="hd-tt ql">Chờ quản lý ' + e(r.cn || '') + ' trả lời</span>' : '<span class="hd-tt hao">Chờ anh Hào trả lời</span>';
    if (r.kenh === 'rieng') cho = '<span class="hd-tt rieng">Câu riêng · chỉ ' + (r.cap === 'ql' ? 'quản lý ' + e(r.cn || '') : 'anh Hào') + ' thấy</span>' + cho;
    h += '<div class="hd-duoi">' + cho + '</div>';
    if (r.tra_loi) h += '<div class="hd-vai bot">Trợ lý<span>' + gio(r.luc) + '</span></div><div class="hd-noi">' + chu([r.tra_loi].concat((r.buoc || []).map(function (b, i) { return (i + 1) + '. ' + b; })).join('\n')) + '</div>';
    if (r.noi_khach && r.cua_toi) h += '<div class="hd-nho">Bây giờ bạn nói với khách</div><p class="hd-khach">' + e(r.noi_khach) + '</p>';
    h += hanh(r);
    if (r.cua_toi && r.tt === 'cho') h += '<div class="hd-nho">Có câu trả lời app sẽ báo bạn.</div>';
    if (r.tt === 'cho_ql' && qlCua(r.cn) && !r.cua_toi) h += '<div class="hd-nuts" data-tlo="' + r.id + '"><button type="button" data-tl="' + r.id + '" class="chinh">Trả lời</button><button type="button" data-chuyen="' + r.id + '">Chuyển anh Hào</button></div><div id="hdGot' + r.id + '"></div>';
    return '<div class="hd-dap ' + (r.tt === 'cho_ql' ? 'ql' : 'hao') + '">' + h + '</div>';
  }
  function cap(r, rieng) {
    if (r.tt === 'ngoai' && !r.cua_toi && !r._mo) return '<button type="button" class="hd-gon" data-gon="' + r.id + '" id="hdC' + (rieng || '') + r.id + '">' + IC.mo + e(r.ten || 'Một bạn') + (r.cn ? ' (' + e(r.cn) + ')' : '') + ' nhắn 1 tin ngoài việc tiệm, đã thu gọn</button>';
    var h = '<div class="hd-cap' + (r.cua_toi ? ' ban' : '') + '" id="hdC' + (rieng || '') + r.id + '">';
    h += '<div class="hd-ai">' + (r.cua_toi ? 'Bạn · ' + luc(r.luc) : '<b>' + e(r.ten || 'Nhân viên') + '</b>' + (r.cn ? '<span class="hd-cn">' + e(r.cn) + '</span>' : '') + luc(r.luc)) + '</div>';
    h += '<div class="hd-hoi">' + e(r.hoi) + '</div>';
    if (r.tt === 'ngoai') h += '<div class="hd-dap bot"><div class="hd-noi hd-nho">' + e(r.tra_loi || 'Kênh này để hỏi việc ở tiệm.') + '</div></div>';
    else h += dap(r);
    return h + '</div>';
  }
  function capCho(c) {   // câu đang gửi / gửi lỗi (chưa có trên máy chủ)
    return '<div class="hd-cap ban" id="hdT' + c.k + '"><div class="hd-ai">Bạn · ' + gio(c.luc) + '</div><div class="hd-hoi">' + e(c.hoi) + '</div>' +
      (c.loi ? '<div class="hd-loi">' + e(c.loi) + '<button type="button" data-lai="' + c.k + '">Gửi lại</button><button type="button" data-xoa="' + c.k + '">Bỏ</button></div>'
        : '<div class="hd-dap bot"><div class="hd-dang"><span class="hd-cham"><i></i><i></i><i></i></span>Trợ lý đang đọc Sổ tay…</div></div>') + '</div>';
  }

  // ---------- kênh ----------
  function ds() { return Object.keys(DS).map(function (k) { return DS[k]; }).sort(function (a, b) { return a.id - b.id; }); }
  function locOK(r) {
    if (LOC === 'cua') return r.cua_toi;
    if (LOC === 'chua') return ['cho', 'cho_ql', 'dang'].indexOf(r.tt) >= 0;
    if (LOC === 'cho_toi') return r.tt === 'cho_ql' && qlCua(r.cn);
    return true;
  }
  function veLoc() {
    var o = $('hdLoc'); if (!o) return;
    var l = [['', 'Tất cả'], ['cua', 'Của bạn'], ['chua', 'Chưa trả lời' + (META.chua ? ' <b>' + META.chua + '</b>' : '')]];
    if (A.NV.ql) l.splice(1, 0, ['cho_toi', 'Chờ bạn trả lời' + (META.cho_toi ? ' <b>' + META.cho_toi + '</b>' : '')]);
    o.innerHTML = l.map(function (x) { return '<button type="button" data-loc="' + x[0] + '" class="' + (LOC === x[0] ? 'on' : '') + '">' + x[1] + '</button>'; }).join('');
  }
  function veLuong() {
    var o = $('hdLuong'); if (!o) return;
    var l = ds().filter(locOK), h = '', nCu = '';
    if (!l.length && !CHO.length) {
      if (LOC) { o.innerHTML = '<p class="cai" style="text-align:center;margin:24px 0">' + (LOC === 'cho_toi' ? 'Không có câu nào chờ bạn trả lời.' : LOC === 'chua' ? 'Câu nào cũng đã có người trả lời.' : 'Bạn chưa hỏi câu nào.') + '</p>'; return; }
      var g = META.goi_y || [];
      o.innerHTML = '<div class="hd-trong"><h2>Chưa chắc làm sao? Hỏi ở đây.</h2><p>Trợ lý trả lời theo Sổ tay. Câu Sổ tay chưa có thì quản lý hoặc anh Hào trả lời, cả nhóm cùng thấy.</p>' +
        (g.length ? '<p class="hd-tieu">Hay được hỏi gần đây</p><div class="hd-goiy">' + g.map(function (x) { return '<button type="button" data-goiy="' + e(x.hoi) + '">' + e(x.hoi) + (x.n ? '<i>' + x.n + ' người thấy rõ</i>' : '') + '</button>'; }).join('') + '</div>' : '') + '</div>';
      return;
    }
    if (!HET) h += '<button type="button" class="hd-cu" data-cu>Xem câu cũ hơn</button>';
    l.forEach(function (r) { var n = ngay(r.luc); if (n !== nCu) { h += '<span class="hd-ngay">' + n + '</span>'; nCu = n; } h += cap(r); });
    if (CHO.length && LOC !== 'cho_toi') { if (nCu !== 'Hôm nay') h += '<span class="hd-ngay">Hôm nay</span>'; h += CHO.map(capCho).join(''); }
    // giữ ô gọt đang gõ (quản lý) khi vẽ lại
    var giu = {}; [].forEach.call(o.querySelectorAll('[id^=hdGot]'), function (x) { if (x.innerHTML) giu[x.id] = x; });
    o.innerHTML = h;
    Object.keys(giu).forEach(function (k) { var x = $(k); if (x) { x.parentNode.replaceChild(giu[k], x); var n = giu[k].previousElementSibling; if (n && n.hasAttribute('data-tlo')) n.classList.add('an'); } });
  }
  function veHan() { var o = $('hdHan'); if (o) o.textContent = META.con == null ? '' : META.con > 0 ? 'Hôm nay trợ lý trả lời bạn thêm ' + META.con + ' câu' : 'Hôm nay bạn đã hỏi đủ ' + (META.toi_da || 15) + ' câu, câu mới chuyển quản lý trả lời'; }
  function gopVao(d, giuMoi) {   // gộp kết quả máy chủ; trả về id câu vừa có câu trả lời mới
    var moi = [];
    (d.ds || []).forEach(function (r) {
      var cu = DS[r.id];
      if (giuMoi && cu && cu.tt !== r.tt && ['xong', 'da_tra'].indexOf(r.tt) >= 0) moi.push(r.id);
      if (cu && cu._mo) r._mo = true;
      DS[r.id] = r; if (r.sua > DOI) DOI = r.sua;
    });
    ['con', 'toi_da', 'cho_toi', 'chua', 'goi_y'].forEach(function (k) { if (d[k] != null) META[k] = d[k]; });
    return moi;
  }
  function cuoiDay() { return window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 160; }
  function xuongDay() { window.scrollTo(0, document.documentElement.scrollHeight); }
  function tai(dau) {
    var a = { loc: LOC }, gan = cuoiDay();
    if (!dau && !LOC && DOI) a.doi = DOI;
    return A.nv('hdKenh', a).then(function (d) {
      if (dau) { DS = {}; DOI = 0; HET = !!d.het; }
      var moi = gopVao(d, !dau);
      veLoc(); veHan();
      if (TIM) return;
      veLuong();
      if (dau) { xuongDay(); return; }
      var tren = moi.filter(function (id) { var x = $('hdC' + id); return x && x.getBoundingClientRect().bottom < 60; });
      if (tren.length) nhay(tren[tren.length - 1], tren.length + ' câu trả lời mới ở trên', true);
      else if (moi.length && !gan) nhay(moi[moi.length - 1], 'Câu trả lời mới ở dưới', false);
      else if (gan) xuongDay();
    });
  }
  function nhay(id, chuT, len) {
    var o = $('hdNhay'); if (!o) return;
    o.className = 'hd-nhay' + (len ? '' : ' duoi'); o.innerHTML = (len ? IC.len : IC.xuong) + e(chuT); o.setAttribute('data-den', id); o.classList.remove('an');
    clearTimeout(o._t); o._t = setTimeout(function () { o.classList.add('an'); }, 12000);
  }
  function den(id) {
    var x = $('hdC' + id); if (!x) return;
    x.scrollIntoView({ block: 'center', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    x.classList.add('sang'); setTimeout(function () { x.classList.remove('sang'); }, 2200);
  }
  function taiCu() {
    var l = ds(); if (!l.length) return;
    var b = document.querySelector('[data-cu]'); if (b) { b.disabled = true; b.textContent = 'Đang tải…'; }
    var h0 = document.documentElement.scrollHeight;
    A.nv('hdKenh', { loc: LOC, truoc: l[0].id }).then(function (d) {
      HET = !!d.het; (d.ds || []).forEach(function (r) { if (!DS[r.id]) DS[r.id] = r; }); veLuong();
      window.scrollBy(0, document.documentElement.scrollHeight - h0);   // giữ chỗ đang đọc
    }, function (er) { bao(er.message); if (b) { b.disabled = false; b.textContent = 'Xem câu cũ hơn'; } });
  }
  function hen() { clearTimeout(T); T = setTimeout(function () { if (!MO || document.hidden) return; tai(false).catch(function () { }).then(hen); }, 20000); }

  // ---------- gửi ----------
  function nhap() { return $('hdNhap'); }
  function coGian() { var t = nhap(); if (!t) return; t.style.height = 'auto'; t.style.height = Math.min(140, t.scrollHeight + 2) + 'px'; var g = $('hdGui'); if (g) g.disabled = t.value.trim().length < 4; }
  function luuNhap() { try { localStorage.setItem(NHAP_K, nhap().value); } catch (x) { } }
  function bat() {   // bấm gửi: tìm câu cũ giống ý trước (không tốn lượt), rồi mới gửi
    var t = nhap(), q = t.value.trim(); if (q.length < 4 || DANG) return;
    if (q.length < 10) return gui(q);
    DANG = true;
    A.nv('hdTrung', { q: q }).then(function (d) {
      DANG = false;
      if (!d.trung) return gui(q);
      var o = $('hdTrung'); DS[d.trung.id] = DS[d.trung.id] || d.trung;
      o.innerHTML = '<div class="hd-trung"><h3>Câu này đã có người hỏi</h3>' + cap(d.trung, 'tr') +
        '<div class="hd-nuts"><button type="button" class="chinh" data-trung-ro="' + d.trung.id + '">Rõ rồi, không hỏi nữa</button><button type="button" data-trung-van>Vẫn hỏi</button></div></div>';
      o.classList.remove('an');
    }, function () { DANG = false; gui(q); });
  }
  function gui(q, them) {
    var c = { k: Date.now(), hoi: q, luc: Math.floor(Date.now() / 1000), them: them || {} };
    CHO.push(c); nhap().value = ''; luuNhap(); coGian(); $('hdTrung').classList.add('an');
    if (LOC && LOC !== 'cua') { LOC = ''; veLoc(); }
    veLuong(); xuongDay(); guiMot(c);
  }
  function guiMot(c) {
    c.loi = ''; veLuong();
    A.nv('hdHoi', Object.assign({ cn: cnToi(), hoi: c.hoi }, c.them)).then(function (r) {
      CHO = CHO.filter(function (x) { return x !== c; });
      if (r.hoi_rieng) { veLuong(); hoiRieng(r); return; }
      DS[r.id] = r; if (r.sua > DOI) DOI = r.sua; if (META.con) META.con--; veHan(); veLuong(); xuongDay();
      tai(false).catch(function () { });
    }, function (er) {
      c.loi = /Mất kết nối|Failed|network/i.test(er.message) ? 'Chưa gửi được, mạng yếu.' : er.message; veLuong();
    });
  }
  function hoiRieng(r) {   // câu chuyện riêng: hỏi trước khi đăng vào nhóm
    var ai = r.rieng_cho === 'ql' ? 'quản lý ' + (cnToi() || 'chi nhánh') : 'anh Hào';
    var o = document.createElement('div');
    o.innerHTML = '<div class="hd-nen" data-rieng="huy"></div><div class="hd-chan" role="dialog" aria-modal="true" aria-labelledby="hdRiengT"><h3 id="hdRiengT">Gửi riêng cho ' + e(ai) + '?</h3>' +
      '<p>Câu <b style="color:var(--kem)">"' + e(r.hoi) + '"</b> là chuyện riêng của bạn. Gửi riêng thì chỉ ' + e(ai) + ' thấy, không hiện trong nhóm.</p>' +
      '<div class="hd-nuts"><button type="button" class="chinh" data-rieng="gui">Gửi riêng</button><button type="button" data-rieng="nhom">Vẫn đăng vào nhóm</button><button type="button" class="nhe" data-rieng="huy">Huỷ</button></div></div>';
    document.body.appendChild(o);
    o.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-rieng]'); if (!b) return;
      var k = b.getAttribute('data-rieng'); o.remove();
      if (k === 'gui') gui(r.hoi, { rieng: r.rieng_cho === 'ql' ? 'ql' : 'hao' });
      else if (k === 'nhom') gui(r.hoi, { van_dang: 1 });
      else { nhap().value = r.hoi; luuNhap(); coGian(); nhap().focus(); }
    });
    var g = o.querySelector('.chinh'); if (g) g.focus();
  }

  // ---------- quản lý trả lời: gõ tự nhiên → AI gọt → đăng ----------
  function moGot(id) {
    var o = $('hdGot' + id); if (!o) return;
    var n = o.previousElementSibling; if (n) n.classList.add('an');
    o.innerHTML = '<div class="hd-got"><h3>Bạn trả lời</h3><textarea id="hdGotN' + id + '" maxlength="1200" placeholder="Gõ tự nhiên như nhắn tin. AI sẽ gọt gọn, đúng câu hỏi trước khi đăng."></textarea>' +
      '<div class="hd-nuts"><button type="button" data-got-huy="' + id + '">Huỷ</button><button type="button" class="chinh" data-got="' + id + '">Gọt câu trả lời</button></div></div>';
    $('hdGotN' + id).focus();
  }
  function got(id, b) {
    var t = $('hdGotN' + id), v = t && t.value.trim(); if (!v || v.length < 2) { if (t) t.focus(); return; }
    b.disabled = true; b.textContent = 'AI đang gọt…';
    A.nv('hdGot', { id: id, nhap: v }).then(function (g) {
      var o = $('hdGot' + id); o._g = g; o._nhap = v;
      var mau = { id: id, nut: g.nut, muc: g.muc };
      o.innerHTML = '<div class="hd-got"><h3>Bạn gõ</h3><p class="hd-nho" style="margin:0;font-size:13.5px;line-height:1.4">' + e(v) + '</p>' +
        '<h3 style="margin-top:12px">' + (g.khong_got ? 'Bản sẽ đăng (AI đang nghỉ, chưa gọt được)' : 'Bản gọn sẽ đăng, sửa được') + '</h3><textarea id="hdGotB' + id + '" maxlength="900">' + e(g.ban_gon) + '</textarea>' +
        (g.lech ? '<p class="canh">AI thấy câu trả lời chưa đúng câu hỏi: ' + e(g.lech_ly_do || 'thiếu ý chính') + '</p>' : '') + hanh(mau) +
        '<div class="hd-nuts"><button type="button" data-got-lai="' + id + '">Sửa câu gốc</button><button type="button" class="chinh" data-dang="' + id + '">Đăng bản gọn</button></div></div>';
    }, function (er) { bao(er.message); b.disabled = false; b.textContent = 'Gọt câu trả lời'; });
  }
  function dang(id, b) {
    var o = $('hdGot' + id), g = o._g || {}, t = $('hdGotB' + id), v = t && t.value.trim(); if (!v) return;
    b.disabled = true; b.textContent = 'Đang đăng…';
    A.nv('hdTL', { id: id, tra_loi: v, nut: g.nut, muc: g.muc, cau_gon: g.cau_gon }).then(function (r) {
      DS[r.id] = r; o.innerHTML = ''; if (META.cho_toi) META.cho_toi--; bao('Đã đăng câu trả lời.', true);
      if (LOC === 'cho_toi') { LOC = ''; DS = {}; DOI = 0; veLoc(); tai(true).then(function () { den(r.id); }, function () { }); } else { veLoc(); veLuong(); den(r.id); }
    },
      function (er) { bao(er.message); b.disabled = false; b.textContent = 'Đăng bản gọn'; });
  }

  // ---------- tìm ----------
  function danh(t, tu) {   // tô từ khoá (không dấu) trong chữ có dấu: bỏ dấu từng ký tự giữ nguyên vị trí
    var s = String(t || ''), f = s.split('').map(function (c) { return bo(c).charAt(0) || c; }).join(''), mk = new Array(s.length + 1).join('0').split('');
    (tu || []).forEach(function (w) { var i = -1; while ((i = f.indexOf(w, i + 1)) >= 0) for (var j = i; j < i + w.length; j++) mk[j] = '1'; });
    var h = '', on = false;
    for (var i = 0; i < s.length; i++) { if (mk[i] === '1' && !on) { h += '<mark>'; on = true; } if (mk[i] !== '1' && on) { h += '</mark>'; on = false; } h += e(s[i]); }
    return h + (on ? '</mark>' : '');
  }
  function veTim() {
    var t = $('tabHoiDap');
    t.innerHTML = '<div class="hd-dau"><button type="button" class="hd-tron" data-tim-dong aria-label="Quay lại kênh">' + IC.lui + '</button><h1>Tìm trong Hỏi đáp</h1></div>' +
      '<label class="hd-tim">' + IC.tim + '<input id="hdTimO" type="search" enterkeyhint="search" autocomplete="off" placeholder="Gõ không dấu cũng được: doi tien, ket lech…" value="' + e(TIM.q) + '"></label>' +
      '<div class="hd-loc" id="hdTimLoc">' + [['', 'Tất cả'], ['tra', 'Đã trả lời'], ['so_tay', 'Có trong Sổ tay'], ['cua', 'Của bạn']].map(function (x) { return '<button type="button" data-tloc="' + x[0] + '" class="' + (TIM.loc === x[0] ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</div>' +
      '<div id="hdTimKQ"></div>';
    var i = $('hdTimO'); i.oninput = function () { TIM.q = i.value; clearTimeout(TIM.t); TIM.t = setTimeout(timNgay, 300); };
    i.onkeydown = function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); i.blur(); timNgay(); } };
    if (TIM.q) timNgay(); else i.focus();
  }
  function timNgay() {
    var o = $('hdTimKQ'), q = TIM.q.trim(), lan = ++LAN; if (!o) return;
    if (q.length < 2) { o.innerHTML = '<p class="hd-dem">Gõ ít nhất 2 chữ. Tìm cả câu hỏi lẫn câu trả lời.</p>'; return; }
    o.innerHTML = '<p class="hd-dem">Đang tìm…</p>';
    A.nv('hdTim', { q: q, loc: TIM.loc }).then(function (d) {
      if (lan !== LAN || !$('hdTimKQ')) return;
      var l = d.ds || []; TIM.ds = l;
      o.innerHTML = '<p class="hd-dem">' + (l.length ? l.length + (l.length >= 40 ? '+' : '') + ' câu, mới nhất trước' : 'Không thấy câu nào. Thử từ khác, hoặc quay lại kênh để hỏi.') + '</p>' + l.map(function (r) {
        var tra = r.tt === 'xong' ? r.anh : r.tra_loi, ai = r.tt === 'xong' || r.tt === 'da_tra' ? (r.nguoi_tl || 'Trợ lý') + ': ' : '';
        var tt = r.tt === 'cho_ql' ? '<span class="hd-tt ql">Chờ quản lý ' + e(r.cn) + '</span>' : r.tt === 'cho' ? '<span class="hd-tt hao">Chờ anh Hào</span>' : r.vai_tl === 'hao' ? '<span class="hd-tt hao">Anh Hào trả lời</span>' : r.vai_tl === 'ql' ? '<span class="hd-tt ql">Quản lý trả lời</span>' : r.ro ? '<span class="hd-tt xong">' + r.ro + ' người thấy rõ</span>' : '';
        return '<button type="button" class="hd-kq" data-kq="' + r.id + '"><div class="h">' + danh(r.hoi, d.tu) + '</div><div class="t">' + (tra ? e(ai) + danh(String(tra).slice(0, 160), d.tu) : 'Chưa có câu trả lời') + '</div>' +
          '<div class="m"><span>' + (r.cua_toi ? 'Bạn' : e(r.ten || '')) + (r.cn ? ', ' + e(r.cn) : '') + ', ' + luc(r.luc) + '</span>' + tt + '</div></button><div id="hdKqMo' + r.id + '"></div>';
      }).join('');
    }, function (er) { if (lan === LAN) o.innerHTML = '<p class="bao">' + e(er.message) + '</p>'; });
  }

  // ---------- nút làm ngay ----------
  function lam(k, id) {
    var r = DS[id] || {}, tab = window.chonTabNV;
    function caCN(fn) {   // Ghi chú, Báo sự cố nằm trong khối "đang trong ca" của tab Ca
      tab('tabCa'); var cnK = $('khoiCN');
      if (cnK && cnK.classList.contains('an')) { bao('Ghi chú và Báo sự cố hiện khi bạn đang trong ca. Vào ca trước, hoặc gọi quản lý.'); return; }
      setTimeout(fn, 30);
    }
    if (k === 'chot_ca' || k === 'hoa_don') tab('tabChot');
    else if (k === 'ma_giam' || k === 'km_cho') { if (window.UuDai.chon) window.UuDai.chon(k === 'km_cho' ? 'km' : 'ma'); tab('tabUuDai'); }
    else if (k === 'dang_ky_ca') tab('tabLich');
    else if (k === 'vao_ca') tab('tabCa');
    else if (k === 'thong_bao') window.MoTB();
    else if (k === 'ql_duyet' || k === 'ql_viec') { tab('tabDuyet'); var b = document.querySelector('#segQL [data-q="' + (k === 'ql_duyet' ? 'dyNoi' : 'vqlNoi') + '"]'); if (b) b.click(); }
    else if (k === 'su_co') caCN(function () {
      var f = $('fSuCo'); if (f.classList.contains('an')) $('nSuCo').click();
      if (!$('sMo').value.trim()) $('sMo').value = r.hoi || '';
      f.scrollIntoView({ block: 'center' });
    });
    else if (k === 'ban_giao' || k === 'gui_ql') caCN(function () {
      var b = document.querySelector('#segGhi [data-l="' + (k === 'gui_ql' ? 'ql' : 'ca') + '"]'); if (b) b.click();
      $('fGhi').scrollIntoView({ block: 'center' }); $('gND').focus();
    });
  }

  // ---------- khung tab ----------
  function khung() {
    var t = $('tabHoiDap');
    t.innerHTML = '<div class="hd-dau"><h1>Hỏi đáp<span>Hỏi việc ở tiệm, cả 3 chi nhánh cùng xem</span></h1>' +
      '<button type="button" class="hd-tron" data-tim aria-label="Tìm trong Hỏi đáp">' + IC.tim + '</button><button type="button" class="hd-tron" data-sotay aria-label="Mở Sổ tay">' + IC.so + '</button></div>' +
      '<div class="hd-loc" id="hdLoc"></div><div class="hd-luong" id="hdLuong"><p class="cai" style="text-align:center">Đang tải…</p></div>' +
      '<div class="hd-goi"><div id="hdTrung" class="an"></div><div class="hd-o"><textarea id="hdNhap" rows="1" maxlength="400" enterkeyhint="send" placeholder="Hỏi việc ở tiệm…" aria-label="Câu hỏi"></textarea>' +
      '<button type="button" class="hd-gui" id="hdGui" aria-label="Gửi câu hỏi" disabled>' + IC.gui + '</button></div><p class="hd-han" id="hdHan"></p></div>' +
      '<button type="button" class="hd-nhay an" id="hdNhay"></button>';
    var n = nhap(); try { n.value = localStorage.getItem(NHAP_K) || ''; } catch (x) { }
    n.oninput = function () { coGian(); luuNhap(); $('hdTrung').classList.add('an'); };
    n.onkeydown = function (ev) { if (ev.key === 'Enter' && !ev.shiftKey && !ev.isComposing && window.matchMedia('(hover: hover)').matches) { ev.preventDefault(); bat(); } };
    $('hdGui').onclick = bat;
    coGian(); veLoc(); veHan();
    var th = $('thanh'); if (th) t.style.setProperty('--hd-day', (th.offsetHeight || 64) + 'px');
  }
  function mo() {
    if (!A || !A.NV) return;
    if (!$('hdCss')) { var s = document.createElement('style'); s.id = 'hdCss'; s.textContent = CSS; document.head.appendChild(s); }
    MO = true; TIM = null; taiST();
    var c = A.nhoDoc && A.nhoDoc('hdKenh', { loc: '' });
    khung();
    if (c && c.ds && !Object.keys(DS).length) { gopVao(c); HET = !!c.het; veLoc(); veHan(); veLuong(); xuongDay(); }
    else if (Object.keys(DS).length) { veLuong(); xuongDay(); }
    tai(true).catch(function (er) { if (!Object.keys(DS).length) $('hdLuong').innerHTML = '<div class="the"><p class="bao">' + e(er.message) + '</p></div>'; }).then(hen);
    if (LOC === '' && A.nho) A.nho('hdKenh', { loc: '' }).catch(function () { });   // bản lưu để lần sau mở ngay
  }
  function dung() { MO = false; clearTimeout(T); var o = $('hdNhay'); if (o) o.classList.add('an'); }
  function quayVe(id) { window.chonTabNV('tabHoiDap'); setTimeout(function () { den(id); }, 120); }

  document.addEventListener('visibilitychange', function () { if (MO && !document.hidden && !TIM) tai(false).catch(function () { }).then(hen); });
  document.addEventListener('click', function (ev) {
    var t = $('tabHoiDap'), b; if (!t || t.classList.contains('an')) return;
    if (ev.target.closest('#hdNhay')) { var nh = $('hdNhay'); nh.classList.add('an'); den(nh.getAttribute('data-den')); return; }
    if (!t.contains(ev.target)) return;
    if ((b = ev.target.closest('[data-loc]'))) { LOC = b.getAttribute('data-loc'); DS = {}; DOI = 0; veLoc(); $('hdLuong').innerHTML = '<p class="cai" style="text-align:center">Đang tải…</p>'; tai(true).catch(function (er) { bao(er.message); }); return; }
    if (ev.target.closest('[data-tim]')) { TIM = { q: '', loc: '' }; veTim(); return; }
    if (ev.target.closest('[data-tim-dong]')) { TIM = null; khung(); veLuong(); xuongDay(); return; }
    if ((b = ev.target.closest('[data-tloc]'))) { TIM.loc = b.getAttribute('data-tloc'); [].forEach.call(document.querySelectorAll('#hdTimLoc button'), function (x) { x.classList.toggle('on', x === b); }); timNgay(); return; }
    if ((b = ev.target.closest('[data-kq]'))) {
      var id = +b.getAttribute('data-kq'), o = $('hdKqMo' + id), r = (TIM.ds || []).filter(function (x) { return x.id === id; })[0];
      if (o.innerHTML) { o.innerHTML = ''; o.className = ''; return; }
      DS[id] = DS[id] || r; o.className = 'hd-mo-kq'; o.innerHTML = cap(r, 'k'); return;
    }
    if (ev.target.closest('[data-sotay]')) { window.chonTabNV('tabSoTay'); return; }
    if ((b = ev.target.closest('[data-goiy]'))) { TIM = { q: b.getAttribute('data-goiy'), loc: '' }; veTim(); return; }
    if (ev.target.closest('[data-cu]')) { taiCu(); return; }
    if ((b = ev.target.closest('[data-gon]'))) { var g = DS[b.getAttribute('data-gon')]; if (g) { g._mo = true; veLuong(); } return; }
    if ((b = ev.target.closest('[data-lam]'))) { lam(b.getAttribute('data-lam'), b.getAttribute('data-id')); return; }
    if ((b = ev.target.closest('[data-muc]'))) {
      var m = b.getAttribute('data-muc').split(':'), qid = b.getAttribute('data-id');
      window.chonTabNV('tabSoTay'); window.SoTay.mo(m[0], +m[1] || 0, function () { quayVe(qid); }); return;
    }
    if ((b = ev.target.closest('[data-ro],[data-sai],[data-trung-ro]'))) {
      var ro = !b.hasAttribute('data-sai'), rid = +(b.getAttribute('data-ro') || b.getAttribute('data-sai') || b.getAttribute('data-trung-ro'));
      var lam2 = function () {
        b.disabled = true;
        A.nv('hdDG', { id: rid, ro: ro }).then(function (r) {
          DS[r.id] = r;
          if (b.hasAttribute('data-trung-ro')) { $('hdTrung').classList.add('an'); nhap().value = ''; luuNhap(); coGian(); bao('Cảm ơn bạn. Câu cũ đã trả lời rồi.', true); }
          if (!ro) bao('Đã chuyển câu này cho anh Hào xem lại.', true);
          if (TIM) { var o2 = $('hdKqMo' + r.id); if (o2 && o2.innerHTML) o2.innerHTML = cap(r, 'k'); } else veLuong();
        }, function (er) { b.disabled = false; bao(er.message); });
      };
      if (ro) lam2(); else window.hai(b, 'Bấm lần nữa: gửi anh Hào', lam2);
      return;
    }
    if (ev.target.closest('[data-trung-van]')) { var q = nhap().value.trim(); $('hdTrung').classList.add('an'); if (q) gui(q); return; }
    if ((b = ev.target.closest('[data-lai]'))) { var c = CHO.filter(function (x) { return String(x.k) === b.getAttribute('data-lai'); })[0]; if (c) guiMot(c); return; }
    if ((b = ev.target.closest('[data-xoa]'))) { CHO = CHO.filter(function (x) { return String(x.k) !== b.getAttribute('data-xoa'); }); veLuong(); return; }
    if ((b = ev.target.closest('[data-tl]'))) { moGot(+b.getAttribute('data-tl')); return; }
    if ((b = ev.target.closest('[data-chuyen]'))) {
      var cb = b; window.hai(cb, 'Bấm lần nữa để chuyển', function () {
        cb.disabled = true;
        A.nv('hdChuyen', { id: +cb.getAttribute('data-chuyen') }).then(function (r) { DS[r.id] = r; if (META.cho_toi) META.cho_toi--; veLoc(); veLuong(); bao('Đã chuyển anh Hào.', true); }, function (er) { cb.disabled = false; bao(er.message); });
      });
      return;
    }
    if ((b = ev.target.closest('[data-got]'))) { got(+b.getAttribute('data-got'), b); return; }
    if ((b = ev.target.closest('[data-got-huy]'))) { var gid = b.getAttribute('data-got-huy'), go = $('hdGot' + gid); go.innerHTML = ''; var p = go.previousElementSibling; if (p) p.classList.remove('an'); return; }
    if ((b = ev.target.closest('[data-got-lai]'))) { var lid = +b.getAttribute('data-got-lai'), lo = $('hdGot' + lid), cu = lo._nhap; moGot(lid); $('hdGotN' + lid).value = cu || ''; return; }
    if ((b = ev.target.closest('[data-dang]'))) { dang(+b.getAttribute('data-dang'), b); return; }
  });
  window.HoiDap = { gan: function (ctx) { A = ctx; }, mo: mo, dung: dung };
})();
