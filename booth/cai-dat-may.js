// 15/12/2026 /booth › Máy booth › Cài đặt máy (chỉ admin). Chỉnh 1 số mục booth.json cho Tất cả máy → chi nhánh → riêng máy (tầng sau đè tầng trước).
// 22/12 (Hào): gõ số thẳng vào ô; "Máy đang" ghi rõ tên máy; 2 máy selfbooth là nhóm riêng 'SB' (không nhận mục của Tất cả photobooth / CN2).
// Máy chủ: btQL cdMay (xem) / cdDat {pv, k, v | xoa}. Máy nhận qua báo sống (2 phút), áp khi rảnh ở màn chờ, báo lại "đã nhận".
/* global $, esc, goi, bao, mgTen, mgTom */
/* exported veCaiDat, cdDat, cdBuoc, cdGo, cdPhim */
var CDM = { d: null, pv: '*', hang: Promise.resolve(), cho: 0, tre: null };
function cdTenPv(pv) { return pv === '*' ? 'Tất cả photobooth' : pv === 'SB' ? 'Selfbooth' : pv.indexOf('may:') === 0 ? (cdMayCua(pv.slice(4)) || {}).phong || pv.slice(4) : pv; }
function cdMayCua(ma) { return ((CDM.d || {}).may || []).filter(function (m) { return m.may === ma })[0]; }
function cdO(pv, k) { return ((CDM.d || {}).lop || []).filter(function (x) { return x.pv === pv && x.k === k })[0]; }
function cdHien(d, v) {
  if (v === undefined || v === null) return '–';
  if (d.loai === 'bat') return v ? 'Bật' : 'Tắt';
  if (d.loai === 'chon') return ((d.chon.filter(function (c) { return c[0] === v })[0]) || [0, v])[1];
  return v + (d.dv ? ' ' + d.dv : '');
}
// giá trị kế thừa ở tầng trên của phạm vi đang xem
function cdTren(pv, k) {
  var m = pv.indexOf('may:') === 0 ? cdMayCua(pv.slice(4)) || {} : null;
  var tang = pv === '*' || pv === 'SB' ? [] : m ? (m.sb ? ['SB'] : [m.cn, '*']) : ['*'];
  for (var i = 0; i < tang.length; i++) { var o = cdO(tang[i], k); if (o) return { pv: tang[i], v: o.v }; }
  return null;
}
function cdLaSb(pv) { return pv === 'SB' || (pv.indexOf('may:') === 0 && !!(cdMayCua(pv.slice(4)) || {}).sb); }
function cdDsMay(pv) { var sb = cdLaSb(pv); return CDM.d.may.filter(function (x) { return !!x.sb === sb && (pv === '*' || pv === 'SB' || x.cn === pv || 'may:' + x.may === pv) }); }
// các giá trị máy đang chạy, nhiều máy nhất đứng đầu: [{ v, t: chữ hiện, may: [tên phòng] }]
function cdDang(x, ds) {
  var o = [];
  ds.forEach(function (y) {
    if (!y.bc || !y.bc.gt || !(x.k in y.bc.gt)) return;
    var v = y.bc.gt[x.k], c = o.filter(function (z) { return z.v === v })[0];
    if (!c) { c = { v: v, t: cdHien(x, v), may: [] }; o.push(c) }
    c.may.push(y.phong || y.may);
  });
  return o.sort(function (a, b) { return b.may.length - a.may.length });
}
function cdDangHtml(x, ds, laMay) {
  var o = cdDang(x, ds), co = o.reduce(function (n, c) { return n + c.may.length }, 0);
  if (!co) return '';
  if (laMay) return '<small class="cdDang">Máy đang: ' + esc(o[0].t) + '</small>';
  if (o.length === 1 && co === ds.length) return '<small class="cdDang">' + (co > 1 ? 'Cả ' + co + ' máy' : esc(o[0].may[0])) + ' đang: ' + esc(o[0].t) + '</small>';
  return '<ul class="cdDangDs">' + o.map(function (c, i) {
    return '<li' + (i && c.may.length < o[0].may.length ? ' class="khac"' : '') + '><b>' + esc(c.t) + '</b><span>' + c.may.map(function (t) { return '<i>' + esc(t) + '</i>' }).join(', ') + '</span></li>';
  }).join('') + '</ul>';
}
function veCaiDat() {
  var o = $('mayCaiDat'); if (!o) return;
  if (!o.innerHTML) o.innerHTML = '<p class="nho">Đang tải cài đặt máy…</p>';
  goi('cdMay').then(function (d) { CDM.d = d; CDM.loi = 0; cdVeGiuO(); }, function (e) { CDM.loi = 1; mgTom('may'); o.innerHTML = '<p class="nho">' + esc(e.message) + '</p>'; });
}
// vẽ lại mà không mất ô đang gõ dở (lưu ô trước xong thì trang vẽ lại trong lúc đang gõ ô sau)
function cdVeGiuO() {
  var a = document.activeElement, k = a && a.getAttribute && a.getAttribute('data-cdk'), v = k && a.value, dau = k && a.selectionStart, cuoi = k && a.selectionEnd, goc = k && a.defaultValue;
  CDM.ve = true; try { veCaiDat2(); } finally { CDM.ve = false; }   // gỡ ô đang gõ khỏi trang cũng bắn blur: đừng coi là gõ xong
  var moi = k && document.querySelector('#mayCaiDat input[data-cdk="' + k + '"]'); if (!moi) return;
  if (v !== goc) moi.value = v;
  moi.focus({ preventScroll: true }); try { moi.setSelectionRange(v !== goc ? dau : 0, v !== goc ? cuoi : moi.value.length) } catch (e) { }
}
// 24/12 dòng tóm tắt ở mục Cài đặt máy (muc-gon.js): máy đang tắt sẽ tự nhận khi mở, nên không báo vàng
function cdTom() {
  var d = CDM.d; if (CDM.loi) return { tt: 'vang', chu: 'Chưa tải được' }; if (!d) return { tt: '', chu: 'Đang tải…' };
  var cho = d.may.filter(function (x) { return x.bc && x.v && x.bc.v !== x.v }).map(function (x) { return x.phong || x.may });
  var co = d.may.some(function (x) { return x.bc && x.v }), het = d.may.every(function (x) { return x.bc });
  return { tt: cho.length || !co ? '' : 'la', chu: d.lop.length + ' mục đang đặt' + (cho.length ? ' | ' + mgTen(cho) + ' chưa nhận' : co ? ' | ' + (het ? 'các máy đã nhận' : 'máy có hỗ trợ đã nhận') : '') };
}
function veCaiDat2() {
  var o = $('mayCaiDat'), d = CDM.d, pv = CDM.pv, laMay = pv.indexOf('may:') === 0, m = laMay ? cdMayCua(pv.slice(4)) : null;
  var bay = Date.now();
  var chip = function (p, ten, so) { return '<button class="' + (pv === p ? 'on' : '') + '" onclick="CDM.pv=\'' + esc(p) + '\';veCaiDat2()">' + esc(ten) + (so ? ' <span class="cdSo">' + so + '</span>' : '') + '</button>' };
  var soDat = function (p) { return d.lop.filter(function (x) { return x.pv === p }).length };
  var sb = cdLaSb(pv), pb = d.may.filter(function (x) { return !x.sb }), dsSb = d.may.filter(function (x) { return x.sb });
  var h = '<h2>Cài đặt máy</h2><p class="nho ghiChu">Đặt một lần cho tất cả máy photobooth, cho cả chi nhánh, hoặc riêng một máy. Tầng sau đè tầng trước: <b>Tất cả photobooth → Chi nhánh → Riêng máy</b>. Mục nào chưa đặt ở đâu thì máy tự giữ giá trị của mình. Bỏ đặt thì máy giữ luôn giá trị vừa nhận, không tự quay về số cũ. Máy nhận trong 2 phút và chỉ đổi khi đang ở màn chờ, không cắt ngang khách. Cổng tiền, máy in, xoay hình, lề và màu in vẫn chỉnh riêng trên từng máy.</p>';
  h += '<div class="cdLoai"><b>Photobooth</b><div class="chip cdPham" id="cdPb">' + chip('*', 'Tất cả photobooth', soDat('*')) + d.cn.map(function (c) { return chip(c, c, soDat(c)) }).join('') +
    '<select aria-label="Chọn riêng một máy photobooth" onchange="if(this.value){CDM.pv=this.value;veCaiDat2()}"><option value="">Riêng máy…</option>' + pb.map(function (x) { var p = 'may:' + x.may, n = soDat(p); return '<option value="' + esc(p) + '"' + (pv === p ? ' selected' : '') + '>' + esc((x.phong || x.may) + (x.cn ? ' · ' + x.cn : '') + (n ? ' (' + n + ' riêng)' : '')) + '</option>' }).join('') + '</select></div></div>';
  // có id thì gonDT() (booth.js) để nguyên hàng nút trên điện thoại
  if (dsSb.length) h += '<div class="cdLoai"><b>Selfbooth</b><div class="chip cdPham" id="cdSb">' + chip('SB', 'Cả ' + dsSb.length + ' máy', soDat('SB')) + dsSb.map(function (x) { return chip('may:' + x.may, x.phong || x.may, soDat('may:' + x.may)) }).join('') + '</div></div>';
  if (sb) h += '<p class="nho cdGhiSb">Máy selfbooth chạy bản riêng nên chỉ dùng các mục dưới đây. Mục đặt cho photobooth hay CN2 không áp sang máy selfbooth.</p>';
  // tình trạng máy thuộc phạm vi
  var dsMay = cdDsMay(pv), dm = d.dm.filter(function (x) { return !sb || x.sb });
  h += '<div class="cdMayTT">' + dsMay.map(function (x) {
    var on = x.song && bay - x.song < 10 * 60e3, tt;
    if (!x.bc) tt = '<span class="nhan">App chưa hỗ trợ</span>';
    else if (!x.v) tt = '<span class="nhan">Không có mục chung</span>';
    else if (x.bc.v === x.v) tt = '<span class="nhan la">Đã nhận</span>';
    else tt = '<span class="nhan vang">' + (on ? 'Chờ màn chờ' : 'Chờ máy mở') + '</span>';
    return '<div><b>' + esc(x.phong || x.may) + '</b><small>' + esc(x.cn || '') + (on ? '' : ' · tắt') + '</small>' + tt + '</div>';
  }).join('') + '</div>';
  var nhom = [];
  dm.forEach(function (x) { if (nhom.indexOf(x.nhom) < 0) nhom.push(x.nhom) });
  nhom.forEach(function (n) {
    h += '<div class="the cdThe"><h3>' + esc(n) + '</h3>';
    dm.filter(function (x) { return x.nhom === n }).forEach(function (x) {
      var dat = cdO(pv, x.k), tren = cdTren(pv, x.k), v = dat ? dat.v : tren ? tren.v : null, ctl;
      var nguon = dat ? '<span class="nhan vang">' + (laMay ? 'Riêng máy này' : pv === '*' ? 'Đặt cho tất cả' : pv === 'SB' ? 'Đặt cho selfbooth' : 'Riêng ' + esc(pv)) + '</span>' + ' <button class="link" onclick="cdDat(\'' + x.k + '\',null)">Bỏ đặt</button>'
        : tren ? '<span class="nhan">Theo ' + esc(cdTenPv(tren.pv)) + '</span>' : '<span class="nhan">Chưa đặt · máy tự giữ</span>';
      var mo = dat ? '' : ' cdMo';
      if (x.loai === 'bat') ctl = '<button class="gatW' + mo + (v ? ' bat' : '') + '" role="switch" aria-checked="' + !!v + '" aria-label="' + esc(x.ten) + '" onclick="cdDat(\'' + x.k + '\',' + !v + ')"></button>';
      else if (x.loai === 'chon') ctl = '<div class="cdChon' + mo + '">' + x.chon.map(function (c) { return '<button class="' + (v === c[0] ? 'on' : '') + '" onclick="cdDat(\'' + x.k + '\',\'' + c[0] + '\')">' + esc(c[1]) + '</button>' }).join('') + '</div>';
      else {
        ctl = '<div class="cdBuoc' + mo + '"><button aria-label="Giảm" ' + (v !== null && v <= x.min ? 'disabled ' : '') + 'onclick="cdBuoc(\'' + x.k + '\',-1)">−</button>' +
          '<label><input type="text" inputmode="numeric" autocomplete="off" maxlength="4" data-cdk="' + x.k + '" value="' + (v === null ? '' : v) + '" placeholder="–" aria-label="' + esc(x.ten + (x.dv ? ', ' + x.dv : '') + ', từ ' + x.min + ' đến ' + x.max) + '" onfocus="this.select()" onkeydown="cdPhim(event,this)" onblur="cdGo(this)"><small>' + esc(x.dv || '') + '</small></label>' +
          '<button aria-label="Tăng" ' + (v !== null && v >= x.max ? 'disabled ' : '') + 'onclick="cdBuoc(\'' + x.k + '\',1)">+</button></div>';
      }
      h += '<div class="cdHang"><div class="cdTen">' + esc(x.ten) + (x.mo ? '<small>' + esc(x.mo) + '</small>' : '') + cdDangHtml(x, dsMay, laMay) + '</div><div class="cdNguon">' + nguon + '</div>' + ctl + '</div>';
    });
    h += '</div>';
  });
  h += '<details class="the cdLs"><summary>Lịch sử thay đổi (' + d.ls.length + ')</summary>' + (d.ls.length ? '<table>' + d.ls.map(function (r) {
    var x = d.dm.filter(function (y) { return y.k === r.k })[0] || { ten: r.k };
    return '<tr><td>' + esc(r.luc.slice(5, 16).replace('-', '/')) + '</td><td>' + esc(cdTenPv(r.pv)) + '</td><td>' + esc(x.ten) + '</td><td>' + esc(r.cu === null ? '–' : cdHien(x, r.cu)) + ' → <b>' + esc(r.moi === null ? 'bỏ đặt' : cdHien(x, r.moi)) + '</b></td><td class="nho">' + esc(r.nguoi.split('@')[0]) + '</td></tr>';
  }).join('') + '</table>' : '<p class="nho">Chưa có thay đổi nào.</p>') + '</details>';
  o.innerHTML = h; mgTom('may');
}
// xếp hàng từng lệnh (gõ xong bấm luôn + thì số gõ lưu trước), hết hàng mới tải lại
function cdDat(k, v, pv) {
  if (CDM.tre) CDM.tre.gui();
  var a = { pv: pv || CDM.pv, k: k }; if (v === null) a.xoa = 1; else a.v = v;
  CDM.cho++;
  CDM.hang = CDM.hang.then(function () { return goi('cdDat', a) }).then(function () { bao(''); }, function (e) { bao(e.message) }).then(function () { if (!--CDM.cho) veCaiDat(); });
}
function cdMuc(k) { return CDM.d.dm.filter(function (x) { return x.k === k })[0]; }
function cdOSo(k) { return document.querySelector('#mayCaiDat input[data-cdk="' + k + '"]'); }
// số trong ô: null = trống, NaN = không hợp lệ
function cdDoc(o) { var t = o.value.trim(); return t === '' ? null : /^\d+$/.test(t) ? +t : NaN; }
function cdPhim(e, o) {
  if (e.key === 'Enter') { e.preventDefault(); o.blur(); }
  else if (e.key === 'Escape') { o.value = o.defaultValue; o.blur(); }
  else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); cdBuoc(o.getAttribute('data-cdk'), e.key === 'ArrowUp' ? 1 : -1); }
}
function cdGo(o) {
  if (CDM.ve || o.value === o.defaultValue) return;
  var k = o.getAttribute('data-cdk'), x = cdMuc(k), n = cdDoc(o);
  if (n === null) { o.value = o.defaultValue; return; }
  if (!(n >= x.min && n <= x.max)) { o.value = o.defaultValue; bao(x.ten + ': nhập từ ' + x.min + ' đến ' + x.max + ' ' + (x.dv || '')); return; }
  o.value = o.defaultValue = String(n); cdDat(k, n);
}
// bấm − / +: tính từ số trong ô; ô trống thì từ giá trị đa số máy đang chạy
function cdBuoc(k, h) {
  var x = cdMuc(k), o = cdOSo(k), n = cdDoc(o), b = x.buoc || 1;
  if (n === null || isNaN(n)) { var g = cdDang(x, cdDsMay(CDM.pv))[0]; n = g ? g.v : x.min - h * b; }
  n = Math.min(x.max, Math.max(x.min, n + h * b));
  o.value = o.defaultValue = String(n);
  // bấm liền nhiều lần: chờ dừng tay 0,7 giây mới gửi 1 số cuối (trước đây máy có thể nhận số giữa chừng, vd 1 giây)
  var t = CDM.tre, pv = CDM.pv;
  if (t && t.k === k && t.pv === pv) { clearTimeout(t.hen); CDM.cho--; CDM.tre = null; } else if (t) t.gui();
  CDM.cho++;
  t = { k: k, pv: pv, gui: function () { clearTimeout(t.hen); CDM.tre = null; CDM.cho--; cdDat(k, n, pv); } };
  t.hen = setTimeout(t.gui, 700); CDM.tre = t;
}
