// Tab Ca › thẻ "Phòng selfbooth" (12/12 demo, 14/12 chạy thật CN2 – Hào duyệt): nhân viên đang trong ca ở chi nhánh có phòng selfbooth (CN2)
// xem đồng hồ từng phòng và bấm nhanh Tạm dừng / Tiếp tục / Chạy giờ ngay / Bù giờ – không phải chạy qua PC admin.
// Bắt đầu, Kết thúc, in, chọn ảnh vẫn làm ở app Mirafilm Selfbooth trên PC quầy (tránh bấm nhầm khi khách đông).
// Máy chủ (may-chu selfbooth.js sbNV): btNV 'sbPhong' {cn} → {bay, ds:[{may, phong, tt:{…trạng thái app phòng}, giay, tuoi, nk:[…]}]} · 'sbLenh' {cn, may, lenh, phut, ly}
// tt từ app PC phòng (booth/Selfbooth.cs TrangThaiSb): tt ranh|thu|chay|dung|het|dong, ten, goi, so (ảnh), chup, chup_thu, con (giây), them (phút đã bù), obs, tether, thu (test máy), cuoi.
(function () {
  var A = null, CN = '', D = null, LAY = 0, HEN = 0, DEM = 0, MO_BU = '', MO_TEST = '', ADM = false, $ = function (i) { return document.getElementById(i); };
  function e(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function mmss(s) { s = Math.max(0, Math.ceil(s || 0)); return ('0' + Math.floor(s / 60)).slice(-2) + ':' + ('0' + s % 60).slice(-2); }
  function con(p) { var t = p.tt; return t.con == null ? null : Math.max(0, t.con - (t.tt === 'chay' ? p.tuoi + (Date.now() - LAY) / 1000 : 0)); }
  var NHAN = { ranh: 'Trống', cho: 'Chờ mở phòng', thu: 'Chụp thử', chay: 'Đang chụp', dung: 'Tạm dừng', het: 'Hết giờ', dong: 'Đang gom ảnh' };
  function so(p) {
    var t = p.tt, c = con(p);
    if (t.tt === 'thu') return (t.chup || 0) + '/' + (t.chup_thu || 0);
    if (t.tt === 'chay' || t.tt === 'dung') return mmss(c);
    if (t.tt === 'het' || t.tt === 'dong') return '00:00';
    return '';
  }
  function suc(p) {   // sức khoẻ phòng: app, Tether App + máy ảnh, OBS
    var t = p.tt, x = [];
    if (p.giay > 10) return '<span class="sb-k do">PC phòng mất kết nối</span>';
    if (t.tether && !/^(ok|vừa mở lại|giả lập)/.test(t.tether)) x.push('Tether'); if (t.obs && t.obs !== 'ok') x.push('OBS');
    return x.length ? '<span class="sb-k do">Lỗi ' + x.join(' + ') + '</span>' : '<span class="sb-k">Tether · OBS ổn</span>';
  }
  function ve() {
    var k = $('thePSB'); if (!k || !D) return;
    var dau = '<div class="hang2"><h2>Phòng selfbooth<button type="button" class="hoi" data-hoi="' + (ADM ? 'Chế độ Admin: xem phòng mọi chi nhánh, chỉ bấm được Chụp test (phòng trống). Quầy nhận yêu cầu, ghi sheet TEST 0đ rồi mở phòng; ảnh đi đủ luồng chọn ảnh, ghép frame, Canva.' : 'Quầy thu tiền xong thì màn phòng khoá. Dẫn khách vào rồi bấm Mở phòng: khách được chụp thử đủ tấm, sau đó mới tính giờ. Khi khách gọi trong phòng: Tạm dừng (máy lỗi, khách cần chỉnh đồ), Tiếp tục, Chạy giờ ngay, Bù giờ. Thu tiền, kết thúc, in ảnh vẫn làm ở PC quầy. Phòng trống thì bấm Chụp test để thử đủ luồng như khách (không tính doanh thu).') + '">?</button></h2><span class="cai">' + CN + '</span></div>';
    var h = D.ds.map(function (p) {
      var t = p.tt, m = e(p.may), tt = t.tt, c = con(p), mat = p.giay > 10;
      var nut = function (l, ten, cls, a) { if (ADM && l !== 'test' && l !== 'sbTest') return ''; return '<button type="button" class="sb-n' + (cls ? ' ' + cls : '') + '" data-sb="' + m + '" data-l="' + l + '"' + (a ? ' data-a="' + a + '"' : '') + (mat ? ' disabled' : '') + '>' + ten + '</button>'; };
      var dong = '<li class="sb-p' + (tt === 'ranh' ? ' ranh' : '') + '"><div class="sb-dau"><b>' + e(String(p.phong).replace(/^The /, '')) + '</b><span class="sb-tt ' + tt + '">' + NHAN[tt] + '</span>' + suc(p) + '</div>';
      if (tt === 'ranh') {
        var cu = t.cuoi;
        dong += '<div class="cai">' + (cu ? 'Lượt trước: ' + (cu.thu ? 'Test máy' : e(cu.ten)) + ' · ' + (cu.so || 0) + ' ảnh' : 'Chưa có lượt nào từ lúc mở app phòng') + '</div>';
        // 14/12 (Hào): Chụp test đủ luồng như photobooth – quầy ghi dòng "TEST <tên>" 0đ, ảnh lên Drive, chọn ảnh, ghép frame, Canva
        if (p.yc) return dong + '<div class="sb-yc">⏳ Đã gửi yêu cầu Chụp test của ' + e(p.yc.ai) + ' (gói ' + p.yc.goi + '′). Đang chờ app quầy nhận' + (p.yc.giay > 20 ? ': kiểm tra app quầy trên PC admin có đang mở' : '') + '…</div></li>';
        dong += '<div class="sb-nut">' + nut('test', '📸 Chụp test', MO_TEST === p.may ? 'vang' : '') + '</div>';
        if (MO_TEST === p.may) dong += '<div class="sb-bu"><p class="cai" style="margin:0 0 6px">Lượt test đi đủ luồng như khách thật: ảnh lên Drive, chọn ảnh, ghép frame, Canva. Ghi sheet tên <b>TEST ' + e(A.NV.ten || '') + '</b>, 0đ, không tính doanh thu. Phòng mở ngay, không khoá. Chọn gói (5′ = 1 combo, 10′ = 2, 15′ = 3):</p><div class="sb-nut">' +
          (D.goi || [{ phut: 5, combo: 1 }, { phut: 10, combo: 2 }, { phut: 15, combo: 3 }]).map(function (g) { return nut('sbTest', g.phut + '′', '', g.phut); }).join('') + '</div></div>';
        return dong + '</li>';
      }
      if (tt === 'cho') {   // 14/12 (Hào): quầy đã thu tiền, màn phòng khoá tới khi nhân viên dẫn khách vào và bấm Mở phòng
        return dong + '<div class="sb-than"><div class="sb-tin"><div>' + e(t.ten) + '</div><div class="cai">Đã thu tiền · gói ' + t.goi + '′ · màn phòng đang khoá' + (t.cho ? ' · khách đã bấm ' + t.cho + ' ảnh trước khi mở (không tính)' : '') + '</div></div></div>' +
          '<div class="sb-nut">' + nut('moPhong', '🔓 Mở phòng cho ' + e(t.ten), 'vang sb-mo') + '</div>' +
          (p.nk && p.nk.length ? '<div class="sb-nk">' + p.nk.slice(0, 2).map(function (x) { return '<div>' + e(x) + '</div>'; }).join('') + '</div>' : '') + '</li>';
      }
      dong += '<div class="sb-than"><div class="sb-so' + ((tt === 'chay' && c <= 60) || tt === 'het' ? ' do' : '') + (tt === 'thu' ? ' sb-thu' : '') + '" id="sbSo' + m + '">' + so(p) + '</div>' +
        '<div class="sb-tin"><div>' + (t.thu ? 'Test máy' : e(t.ten)) + '</div><div class="cai">Gói ' + t.goi + '′' + (t.them ? ' + bù ' + t.them + '′' : '') + ' · <b>' + (t.so || 0) + ' ảnh</b></div></div></div>';
      var ds = [];
      if (tt === 'thu') ds.push(nut('chayNgay', 'Chạy giờ ngay', 'vang'));
      if (tt === 'dung') ds.push(nut('tiepTuc', '▶ Tiếp tục', 'vang'));
      else if (tt === 'thu' || tt === 'chay') ds.push(nut('tamDung', '⏸ Tạm dừng'));
      if (tt === 'chay' || tt === 'dung' || tt === 'het') ds.push(nut('bu', '+ Bù giờ'));
      dong += ds.length ? '<div class="sb-nut">' + ds.join('') + '</div>' : '';
      if (MO_BU === p.may) dong += '<div class="sb-bu"><p class="cai" style="margin:0 0 6px">Bù giờ miễn phí khi có sự cố, tối đa ' + (p.tt.bu_toi_da || 5) + ' phút mỗi lượt (quản lý thấy trong nhật ký):</p><div class="sb-nut">' +
        [1, 2, 3].map(function (n) { return nut('buGio', '+' + n + ' phút', '', n); }).join('') + '</div>' +
        '<div class="sb-ly">' + ['Máy ảnh / remote lỗi', 'Chờ nhân viên', 'Khác'].map(function (l, i) { return '<label><input type="radio" name="sbLy' + m + '" value="' + e(l) + '"' + (i ? '' : ' checked') + '> ' + l + '</label>'; }).join('') + '</div></div>';
      if (p.nk && p.nk.length) dong += '<div class="sb-nk">' + p.nk.slice(0, 2).map(function (x) { return '<div>' + e(x) + '</div>'; }).join('') + '</div>';
      return dong + '</li>';
    }).join('');
    k.innerHTML = dau + '<ul class="sb-ds">' + h + '</ul>';
    k.classList.remove('an');
    [].forEach.call(k.querySelectorAll('[data-sb]'), function (b) {
      b.onclick = function () {
        var may = b.getAttribute('data-sb'), l = b.getAttribute('data-l');
        if (l === 'bu') { MO_BU = MO_BU === may ? '' : may; ve(); return; }
        if (l === 'test') { MO_TEST = MO_TEST === may ? '' : may; ve(); return; }
        if (l === 'sbTest') { window.hai(b, 'Bấm lần nữa để gửi', function () { b.disabled = true; A.nv('sbTest', { cn: CN, may: may, goi: +b.getAttribute('data-a') }).then(function () { MO_TEST = ''; tai(CN); }, function (x) { A.bao(x.message); b.disabled = false; }); }); return; }
        var a = { cn: CN, may: may, lenh: l };
        if (l === 'buGio') { a.phut = +b.getAttribute('data-a'); var r = k.querySelector('input[name="sbLy' + may + '"]:checked'); a.ly = r ? r.value : ''; }
        var lam = function () { b.disabled = true; A.nv('sbLenh', a).then(function () { MO_BU = ''; tai(CN); }, function (x) { A.bao(x.message); b.disabled = false; }); };
        if (l === 'tamDung' || l === 'tiepTuc') lam(); else window.hai(b, 'Bấm lần nữa', lam);   // tạm dừng phải nhanh; còn lại bấm 2 lần cho chắc
      };
    });
  }
  function dem() {
    if (!D) return;
    D.ds.forEach(function (p) { var x = $('sbSo' + p.may); if (!x) return; x.textContent = so(p); var c = con(p); x.classList.toggle('do', (p.tt.tt === 'chay' && c <= 60) || p.tt.tt === 'het'); });
  }
  function tai(cn, dsCN) {
    var k = $('thePSB'); if (!k || !A) return;
    if (ADM) {   // 14/12 (Hào): chế độ Admin – xem phòng selfbooth mọi chi nhánh (hiện chi nhánh đầu tiên có phòng), chỉ bấm được Chụp test
      if (!dsCN || !dsCN.length) dsCN = CN ? [CN] : ['CN1', 'CN2', 'CN3'];
      var thu = function (i) {
        if (i >= dsCN.length) { k.classList.add('an'); return; }
        A.nv('sbPhong', { cn: dsCN[i] }).then(function (d) { if (d && d.ds && d.ds.length) { CN = dsCN[i]; chay(d); } else thu(i + 1); }, function () { thu(i + 1); });
      };
      return thu(CN && dsCN.indexOf(CN) >= 0 ? dsCN.indexOf(CN) : 0);
    }
    CN = cn;
    if (!cn || !(A.NV.dangCa && A.NV.dangCa.cn === cn)) { k.classList.add('an'); clearInterval(HEN); clearInterval(DEM); return; }   // chỉ người đang trong ca ở chi nhánh đó
    A.nv('sbPhong', { cn: cn }).then(chay, function () { k.classList.add('an'); });
  }
  function chay(d) {
    var k = $('thePSB');
    {
      if (!d.ds.length) { k.classList.add('an'); return; }
      D = d; LAY = Date.now(); ve();
      clearInterval(HEN); clearInterval(DEM);
      HEN = setInterval(function () { if (document.hidden || $('tabCa').classList.contains('an')) return; A.nv('sbPhong', { cn: CN }).then(function (d2) { D = d2; LAY = Date.now(); if (!MO_BU && !MO_TEST) ve(); }, function () { }); }, 2000);
      DEM = setInterval(dem, 250);
    }
  }
  window.PhongSB = { gan: function (a) { A = a; ADM = !!a.admin; }, tai: tai };
})();
