// 26/12 app NV › Quản lý › Chỉnh công: thay tab "Điều chỉnh công" của 3 file Quản lý ca trên Sheets.
// 4 việc: cộng trừ giờ (đi trễ, về sớm, làm thêm) · chia ca cho 2 bạn · phạt · phụ cấp. Quản lý ghi là tính vào lương, không chờ anh Hào duyệt (Hào chốt 26/12).
// Danh sách bên dưới gồm cả dòng do Duyệt giờ, Đối chiếu công và phụ cấp tự tính sinh ra, để quản lý không ghi trùng.
// Máy chủ (chưa có, bản thử dùng demo-mock.js): btNV 'dcc' {th} → { hom, th, cns[], ca[{cn, ngay, ca, bd, kt, lg, nv[]}], nv{CNx: [tên]}, ds[{id, cn, ngay, ca, ten, loai, phut, tien, lyDo, nguoi, xoa}] }
//   'dccThem' {ds: [{cn, ngay, ca, ten, loai, phut, tien, lyDo}]} · 'dccXoa' {id} (dòng chia ca: xoá cả 2 dòng của lượt đó). loai = đúng chữ trong ô chọn cột Loại trên Sheets. Tab chỉ hiện khi 'vao' trả dcc: 1.
(function () {
  var A = null, D = null, TH = '', LOC = '', F = null, $ = function (i) { return document.getElementById(i); };
  var KIEU = [['gio', 'Cộng trừ giờ'], ['chia', 'Chia ca'], ['phat', 'Phạt'], ['pc', 'Phụ cấp']];
  var GIO = [['Đi trễ', 'Giờ vào thật'], ['Về sớm', 'Giờ ra thật'], ['Làm thêm giờ', 'Giờ ra thật']], CHIA = 'Chia ca (in/out giữa ca)';
  function e(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function tien(n) { return (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(Math.round(n || 0)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.') + 'đ'; }
  function thu(d) { var p = d.split('-'), x = new Date(+p[0], +p[1] - 1, +p[2]); return ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][x.getDay()] + ' ' + p[2] + '/' + p[1]; }
  function thTruoc(th) { var p = th.split('-'); return +p[1] === 1 ? (+p[0] - 1) + '-12' : p[0] + '-' + ('0' + (+p[1] - 1)).slice(-2); }
  function ph(g) { var m = /^(\d\d):(\d\d)/.exec(g || ''); return m ? +m[1] * 60 + +m[2] : null; }
  function hieu(a, b) { a = ph(a); b = ph(b); if (a == null || b == null) return null; var x = b - a; return x < -720 ? x + 1440 : x > 720 ? x - 1440 : x; }   // b − a, qua nửa đêm vẫn đúng
  function gioCong(g, n) { var m = ((ph(g) + n) % 1440 + 1440) % 1440; return ('0' + Math.floor(m / 60)).slice(-2) + ':' + ('0' + m % 60).slice(-2); }
  function ca() { return D.ca.filter(function (c) { return c.cn === F.cn && c.ngay === F.ngay && c.ca === F.ca; })[0]; }
  function tenLoai(l) { return l === CHIA ? 'Chia ca' : l === 'Làm thêm giờ' ? 'Làm thêm' : l; }
  function nut(ds, on, thuoc) { return '<div class="cc-chon" data-n="' + ds.length + '">' + ds.map(function (x) { var v = Array.isArray(x) ? x : [x, x]; return '<button type="button" class="' + (v[0] === on ? 'on' : '') + '" aria-pressed="' + (v[0] === on) + '" ' + thuoc + '="' + e(v[0]) + '">' + e(v[1]) + '</button>'; }).join('') + '</div>'; }

  // các dòng sẽ ghi (chia ca = 2 dòng) + lỗi nếu chưa đủ
  function dong() {
    var c = ca(), g = { cn: F.cn, ngay: F.ngay, ca: F.ca, ten: F.ten, phut: 0, tien: 0, lyDo: F.lyDo.trim() };
    if (!c) return { loi: 'Ca này chưa có chốt ca. Chốt ca xong mới chỉnh công được.' };
    if (!F.ten) return { loi: 'Chọn bạn cần chỉnh.' };
    if (F.kieu === 'gio') {
      if (!(F.phut > 0)) return { loi: 'Nhập giờ hoặc số phút.' };
      var dai = hieu(c.bd, c.kt); if (dai <= 0) dai += 1440;
      if (F.phut > (F.loai === 'Làm thêm giờ' ? 240 : dai)) return { loi: F.loai === 'Làm thêm giờ' ? 'Làm thêm tối đa 240 phút một ca.' : 'Số phút lớn hơn cả ca (' + dai + ' phút).' };
      g.loai = F.loai; g.phut = (F.loai === 'Làm thêm giờ' ? 1 : -1) * F.phut;
      return { ds: [g] };
    }
    if (F.kieu === 'chia') {
      if (!F.ten2) return { loi: 'Chọn bạn làm thay một phần ca.' };
      var a = hieu(c.bd, F.tu), b = hieu(F.den, c.kt), m = hieu(F.tu, F.den);
      if (a == null || b == null || a < 0 || b < 0 || !(m > 0)) return { loi: 'Giờ làm thay phải nằm trong ca ' + c.bd + '–' + c.kt + '.' };
      var l = F.ten2 + ' làm ' + F.tu + '–' + F.den + (g.lyDo ? '. ' + g.lyDo : '');
      return { ds: [Object.assign({}, g, { loai: CHIA, phut: -m, lyDo: l }), Object.assign({}, g, { ten: F.ten2, loai: CHIA, phut: m, lyDo: 'thay ' + F.ten + ' ' + F.tu + '–' + F.den + (g.lyDo ? '. ' + g.lyDo : '') })] };
    }
    if (!(F.tien >= 1000)) return { loi: 'Nhập số tiền.' };
    if (F.tien > 1000000) return { loi: 'Số tiền lớn hơn 1.000.000đ. Kiểm lại số.' };
    if (g.lyDo.length < 3) return { loi: 'Ghi lý do.' };
    g.loai = F.kieu === 'phat' ? 'Phạt' : 'Phụ cấp'; g.tien = (F.kieu === 'phat' ? -1 : 1) * F.tien;
    return { ds: [g] };
  }
  function tinhTien(x) { var c = ca(); return x.tien || Math.round(x.phut / 60 * (c ? c.lg : 0)); }

  function veForm() {
    var c = ca(), h = '', dsNgay = [], coCa = D.ca.filter(function (x) { return x.cn === F.cn; });
    coCa.forEach(function (x) { if (dsNgay.indexOf(x.ngay) < 0) dsNgay.push(x.ngay); }); dsNgay.sort().reverse();
    h += nut(KIEU, F.kieu, 'data-kieu') +
      (D.cns.length > 1 ? '<label>Chi nhánh</label>' + nut(D.cns, F.cn, 'data-fcn') : '') +
      '<div class="cc-2"><div><label for="ccNgay">Ngày</label><select id="ccNgay">' + dsNgay.map(function (d) { return '<option value="' + d + '"' + (d === F.ngay ? ' selected' : '') + '>' + (d === D.hom ? 'Hôm nay, ' : '') + thu(d) + '</option>'; }).join('') + '</select></div>' +
      '<div><label>Ca</label>' + nut([['Ca 1', '1'], ['Ca 2', '2'], ['Ca 3', '3']], F.ca, 'data-fca') + '</div></div>';
    if (!c) h += '<p class="cai cc-trong">Ca này chưa có chốt ca. Chốt ca xong mới chỉnh công được.</p>';
    else {
      h += '<label>' + (F.kieu === 'chia' ? 'Bạn đứng tên trong chốt ca' : 'Bạn trong chốt ca') + ' <span class="cc-gio">' + c.bd + '–' + c.kt + '</span></label>' + nut(c.nv, F.ten, 'data-ften');
      if (F.kieu === 'gio') {
        var goc = F.loai === 'Đi trễ' ? c.bd : c.kt, nhan = GIO.filter(function (x) { return x[0] === F.loai; })[0][1];
        h += '<label>Việc gì</label>' + nut(GIO.map(function (x) { return [x[0], tenLoai(x[0])]; }), F.loai, 'data-floai') +
          '<div class="cc-2"><div><label for="ccGio">' + nhan + '</label><input id="ccGio" type="time" value="' + (F.phut ? gioCong(goc, F.loai === 'Về sớm' ? -F.phut : F.phut) : '') + '"></div>' +
          '<div><label for="ccPhut">Số phút</label><input id="ccPhut" type="number" inputmode="numeric" min="1" value="' + (F.phut || '') + '" placeholder="0"></div></div>';
      } else if (F.kieu === 'chia') {
        h += '<label for="ccTen2">Bạn làm thay một phần</label><select id="ccTen2"><option value="">Chọn bạn…</option>' + (D.nv[F.cn] || []).filter(function (t) { return c.nv.indexOf(t) < 0; }).map(function (t) { return '<option' + (t === F.ten2 ? ' selected' : '') + '>' + e(t) + '</option>'; }).join('') + '</select>' +
          '<div class="cc-2"><div><label for="ccTu">Làm từ</label><input id="ccTu" type="time" value="' + F.tu + '"></div><div><label for="ccDen">đến</label><input id="ccDen" type="time" value="' + F.den + '"></div></div>';
      } else h += '<label for="ccTien">Số tiền ' + (F.kieu === 'phat' ? 'phạt' : 'phụ cấp') + '</label><input id="ccTien" inputmode="numeric" autocomplete="off" placeholder="20.000" value="' + (F.tien ? String(F.tien).replace(/\B(?=(\d{3})+(?!\d))/g, '.') : '') + '">';
      h += '<label for="ccLy">Lý do' + (F.kieu === 'gio' || F.kieu === 'chia' ? ' (không bắt buộc)' : '') + '</label><input id="ccLy" maxlength="150" autocomplete="off" value="' + e(F.lyDo) + '" placeholder="' + (F.kieu === 'phat' ? 'VD: quên khoá cửa phòng' : F.kieu === 'pc' ? 'VD: chạy qua CN2 lấy giấy in' : 'VD: kẹt xe, có báo trước') + '">' +
        '<div id="ccXem"></div><button class="chinh" id="ccLuu" type="button">Ghi vào công</button>';
    }
    $('ccForm').innerHTML = h;
    ganForm(c); if (c) veXem();
  }
  function veXem() {   // xem trước tiền + nhắc dòng đã có của ca đó
    var r = dong(), h = '', c = ca(), ten = [F.ten, F.kieu === 'chia' ? F.ten2 : ''].filter(Boolean);
    var cu = D.ds.filter(function (x) { return x.cn === F.cn && x.ngay === F.ngay && x.ca === F.ca && ten.indexOf(x.ten) >= 0; });
    if (cu.length) h += '<div class="cc-trung"><b>Ca này đã có:</b>' + cu.map(function (x) { return '<span>' + e(x.ten) + ' | ' + e(tenLoai(x.loai)) + (x.phut ? ' ' + dau(x.phut) : '') + ' | ' + tien(x.tien) + '</span>'; }).join('') + '</div>';
    if (r.ds) h += '<div class="cc-tinh">' + r.ds.map(function (x) { return '<div><span>' + e(x.ten) + (x.phut ? ' <small>' + dau(x.phut) + ' × ' + tien(c.lg).slice(1) + '/giờ</small>' : '') + '</span><b class="' + (tinhTien(x) < 0 ? 'tru' : 'cong') + '">' + tien(tinhTien(x)) + '</b></div>'; }).join('') + '</div>';
    $('ccXem').innerHTML = h;
  }
  function dau(n) { return (n > 0 ? '+' : '−') + Math.abs(n) + '′'; }
  function datCa() { var c = ca(); F.ten = c && c.nv.length === 1 ? c.nv[0] : ''; F.ten2 = ''; F.phut = 0; if (c) { F.tu = c.bd; F.den = gioCong(c.bd, 120); } }
  function ganForm(c) {
    function moi(k, f) { [].forEach.call(document.querySelectorAll('#ccForm [' + k + ']'), function (b) { b.onclick = function () { f(b.getAttribute(k)); veForm(); }; }); }
    moi('data-kieu', function (v) { F.kieu = v; }); moi('data-fcn', function (v) { F.cn = v; if (!D.ca.some(function (x) { return x.cn === v && x.ngay === F.ngay; })) F.ngay = D.hom; datCa(); });
    moi('data-fca', function (v) { F.ca = v; datCa(); }); moi('data-ften', function (v) { F.ten = v; }); moi('data-floai', function (v) { F.loai = v; F.phut = 0; });
    $('ccNgay').onchange = function () { F.ngay = this.value; datCa(); veForm(); };
    if (!c) return;
    $('ccLy').oninput = function () { F.lyDo = this.value; veXem(); };
    if ($('ccGio')) {
      $('ccGio').oninput = function () { var g = F.loai === 'Đi trễ' ? hieu(c.bd, this.value) : F.loai === 'Về sớm' ? hieu(this.value, c.kt) : hieu(c.kt, this.value); F.phut = g > 0 ? g : 0; $('ccPhut').value = F.phut || ''; veXem(); };
      $('ccPhut').oninput = function () { F.phut = Math.max(0, Math.round(+this.value || 0)); $('ccGio').value = F.phut ? gioCong(F.loai === 'Đi trễ' ? c.bd : c.kt, F.loai === 'Về sớm' ? -F.phut : F.phut) : ''; veXem(); };
    }
    if ($('ccTen2')) { $('ccTen2').onchange = function () { F.ten2 = this.value; veXem(); }; $('ccTu').oninput = function () { F.tu = this.value; veXem(); }; $('ccDen').oninput = function () { F.den = this.value; veXem(); }; }
    if ($('ccTien')) $('ccTien').oninput = function () { F.tien = +this.value.replace(/\D/g, '') || 0; this.value = F.tien ? String(F.tien).replace(/\B(?=(\d{3})+(?!\d))/g, '.') : ''; veXem(); };
    $('ccLuu').onclick = function () { var b = this, r = dong(); if (r.loi) { A.bao(r.loi); return; } b.disabled = true;
      A.nv('dccThem', { ds: r.ds }).then(function () { A.bao('Đã ghi ' + r.ds.map(function (x) { return x.ten + ' ' + tien(tinhTien(x)); }).join(', ') + '.', true); F.phut = 0; F.tien = 0; F.lyDo = ''; F.ten = ''; F.ten2 = ''; tai(); }, function (er) { A.bao(er.message); b.disabled = false; }); };
  }
  function veDS() {
    var ds = D.ds.filter(function (x) { return !LOC || x.cn === LOC; }).sort(function (a, b) { return a.ngay < b.ngay ? 1 : a.ngay > b.ngay ? -1 : a.ca < b.ca ? 1 : a.ca > b.ca ? -1 : 0; });
    var cong = 0, tru = 0; ds.forEach(function (x) { if (x.tien > 0) cong += x.tien; else tru += x.tien; });
    var hien = D.hom.slice(0, 7), h = '<div class="cc-dau"><select id="ccTh" aria-label="Tháng">' + [hien, thTruoc(hien)].map(function (t) { return '<option value="' + t + '"' + (t === D.th ? ' selected' : '') + '>Tháng ' + +t.slice(5) + '/' + t.slice(0, 4) + '</option>'; }).join('') + '</select>' +
      (D.cns.length > 1 ? '<select id="ccLoc" aria-label="Chi nhánh"><option value="">' + e(D.cns.join(' + ')) + '</option>' + D.cns.map(function (c) { return '<option' + (c === LOC ? ' selected' : '') + '>' + c + '</option>'; }).join('') + '</select>' : '') + '</div>' +
      '<div class="cc-tong"><span>' + ds.length + ' dòng</span><span class="cong">' + tien(cong) + '</span><span class="tru">' + tien(tru) + '</span></div>', truoc = '';
    h += ds.length ? ds.map(function (x) {
      var d = x.ngay !== truoc ? '<p class="cc-ngay">' + thu(truoc = x.ngay) + '</p>' : '';
      return d + '<div class="cc-r"><div><b>' + e(x.ten) + '</b><span class="cai">' + e(x.cn) + ' | ' + e(x.ca) + '</span></div><div class="cc-l"><span>' + e(tenLoai(x.loai)) + (x.phut ? ' ' + dau(x.phut) : '') + '</span><span class="cai">' + e([x.lyDo, x.nguoi].filter(Boolean).join(' | ')) + '</span></div>' +
        '<b class="cc-so ' + (x.tien < 0 ? 'tru' : 'cong') + '">' + tien(x.tien) + '</b>' + (x.xoa ? '<button class="kn2" type="button" data-xoa="' + e(x.id) + '" aria-label="Xoá dòng của ' + e(x.ten) + ' ngày ' + thu(x.ngay) + '">Xoá</button>' : '<span class="cai cc-tu">tự ghi</span>') + '</div>';
    }).join('') : '<p class="cai">Tháng này chưa có dòng nào.</p>';
    h += '<p class="cai cc-chu">Dòng "tự ghi" đến từ Cần duyệt hoặc phụ cấp full 3 ca. Không cần ghi lại lần nữa.</p>';
    $('ccDS').innerHTML = h;
    $('ccTh').onchange = function () { TH = this.value; F = null; tai(); };
    if ($('ccLoc')) $('ccLoc').onchange = function () { LOC = this.value; veDS(); };
    [].forEach.call(document.querySelectorAll('#ccDS [data-xoa]'), function (b) { b.onclick = function () { window.hai(b, 'Xoá?', function () { b.disabled = true; var x = D.ds.filter(function (y) { return y.id === b.getAttribute('data-xoa'); })[0]; A.nv('dccXoa', { id: x.id }).then(function () { A.bao(x.loai === CHIA ? 'Đã xoá cả 2 dòng chia ca.' : 'Đã xoá.', true); tai(); }, function (er) { A.bao(er.message); b.disabled = false; }); }); }; });
  }
  function ve() {
    if (!F) { var c0 = D.ca.filter(function (x) { return x.cn === D.cns[0]; }).sort(function (a, b) { return a.ngay + a.ca < b.ngay + b.ca ? 1 : -1; })[0] || {};
      F = { kieu: 'gio', cn: D.cns[0], ngay: c0.ngay || D.hom, ca: c0.ca || 'Ca 1', ten: '', ten2: '', loai: 'Đi trễ', phut: 0, tu: '', den: '', tien: 0, lyDo: '' }; datCa(); }
    if (!$('ccForm')) $('ccNoi').innerHTML = '<div class="cc-cot"><section><h2>Thêm điều chỉnh</h2><div class="the" id="ccForm"></div></section><section><h2>Đã ghi</h2><div class="the" id="ccDS"></div></section></div>';
    veForm(); veDS();
  }
  function tai() {
    if (!A || !A.NV || !A.NV.ql || !A.NV.dcc) return;
    if (!$('ccNoi').innerHTML) $('ccNoi').innerHTML = '<p class="cai">Đang tải…</p>';
    A.nv('dcc', { th: TH }).then(function (d) { D = d; ve(); }, function (er) { if (D) A.bao(er.message); else $('ccNoi').innerHTML = '<div class="the"><p class="bao">' + e(er.message) + '</p></div>'; });
  }
  window.ChinhCong = { gan: function (ctx) { A = ctx; $('nCC').classList.toggle('an', !(ctx.NV.ql && ctx.NV.dcc)); }, mo: tai };
})();
