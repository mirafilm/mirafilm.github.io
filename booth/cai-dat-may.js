// 15/12/2026 /booth › Máy booth › Cài đặt máy (chỉ admin). Chỉnh 1 số mục booth.json cho Tất cả máy → chi nhánh → riêng máy (tầng sau đè tầng trước).
// Máy chủ: btQL cdMay (xem) / cdDat {pv, k, v | xoa}. Máy nhận qua báo sống (2 phút), áp khi rảnh ở màn chờ, báo lại "đã nhận".
/* global $, esc, goi, bao */
/* exported veCaiDat, cdDat */
var CDM = { d: null, pv: '*' };
function cdTenPv(pv) { return pv === '*' ? 'Tất cả máy' : pv.indexOf('may:') === 0 ? (cdMayCua(pv.slice(4)) || {}).phong || pv.slice(4) : pv; }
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
  var tang = pv === '*' ? [] : pv.indexOf('may:') === 0 ? [(cdMayCua(pv.slice(4)) || {}).cn, '*'] : ['*'];
  for (var i = 0; i < tang.length; i++) { var o = cdO(tang[i], k); if (o) return { pv: tang[i], v: o.v }; }
  return null;
}
function veCaiDat() {
  var o = $('mayCaiDat'); if (!o) return;
  if (!o.innerHTML) o.innerHTML = '<p class="nho">Đang tải cài đặt máy…</p>';
  goi('cdMay').then(function (d) { CDM.d = d; veCaiDat2(); }, function (e) { o.innerHTML = '<p class="nho">' + esc(e.message) + '</p>'; });
}
function veCaiDat2() {
  var o = $('mayCaiDat'), d = CDM.d, pv = CDM.pv, laMay = pv.indexOf('may:') === 0, m = laMay ? cdMayCua(pv.slice(4)) : null;
  var bay = Date.now();
  var chip = function (p, ten, so) { return '<button class="' + (pv === p ? 'on' : '') + '" onclick="CDM.pv=\'' + esc(p) + '\';veCaiDat2()">' + esc(ten) + (so ? ' <span class="cdSo">' + so + '</span>' : '') + '</button>' };
  var soDat = function (p) { return d.lop.filter(function (x) { return x.pv === p }).length };
  var h = '<h2>Cài đặt máy</h2><p class="nho">Đặt một lần cho tất cả máy, cho cả chi nhánh, hoặc riêng một máy. Tầng sau đè tầng trước: <b>Tất cả máy → Chi nhánh → Riêng máy</b>. Mục nào chưa đặt ở đâu thì máy tự giữ giá trị của mình như trước. Máy nhận trong 2 phút và chỉ đổi khi đang ở màn chờ, không cắt ngang khách. Cổng tiền, máy in, xoay hình, lề và màu in vẫn chỉnh riêng trên từng máy.</p>';
  h += '<div class="chip cdPham">' + chip('*', 'Tất cả máy', soDat('*')) + d.cn.map(function (c) { return chip(c, c, soDat(c)) }).join('') +
    '<select onchange="if(this.value){CDM.pv=this.value;veCaiDat2()}"><option value="">Riêng máy…</option>' + d.may.map(function (x) { var p = 'may:' + x.may, n = soDat(p); return '<option value="' + esc(p) + '"' + (pv === p ? ' selected' : '') + '>' + esc((x.phong || x.may) + (x.cn ? ' · ' + x.cn : '') + (n ? ' (' + n + ' riêng)' : '')) + '</option>' }).join('') + '</select></div>';
  // tình trạng máy thuộc phạm vi
  var dsMay = d.may.filter(function (x) { return pv === '*' || x.cn === pv || 'may:' + x.may === pv });
  h += '<div class="cdMayTT">' + dsMay.map(function (x) {
    var on = x.song && bay - x.song < 10 * 60e3, tt;
    if (!x.bc) tt = '<span class="nhan">App chưa hỗ trợ</span>';
    else if (!x.v) tt = '<span class="nhan">Không có mục chung</span>';
    else if (x.bc.v === x.v) tt = '<span class="nhan la">Đã nhận</span>';
    else tt = '<span class="nhan vang">' + (on ? 'Chờ màn chờ' : 'Chờ máy mở') + '</span>';
    return '<div><b>' + esc(x.phong || x.may) + '</b><small>' + esc(x.cn || '') + (on ? '' : ' · tắt') + '</small>' + tt + '</div>';
  }).join('') + '</div>';
  var nhom = [];
  d.dm.forEach(function (x) { if (nhom.indexOf(x.nhom) < 0) nhom.push(x.nhom) });
  nhom.forEach(function (n) {
    h += '<div class="the cdThe"><h3>' + esc(n) + '</h3>';
    d.dm.filter(function (x) { return x.nhom === n }).forEach(function (x) {
      var dat = cdO(pv, x.k), tren = cdTren(pv, x.k), v = dat ? dat.v : tren ? tren.v : null, ctl;
      var nguon = dat ? '<span class="nhan vang">' + (laMay ? 'Riêng máy này' : pv === '*' ? 'Đặt cho tất cả' : 'Riêng ' + esc(pv)) + '</span>' + ' <button class="link" onclick="cdDat(\'' + x.k + '\',null)">Bỏ đặt</button>'
        : tren ? '<span class="nhan">Theo ' + esc(cdTenPv(tren.pv)) + '</span>' : '<span class="nhan">Chưa đặt · máy tự giữ</span>';
      var mo = dat ? '' : ' cdMo';
      if (x.loai === 'bat') ctl = '<button class="gatW' + mo + (v ? ' bat' : '') + '" role="switch" aria-checked="' + !!v + '" aria-label="' + esc(x.ten) + '" onclick="cdDat(\'' + x.k + '\',' + !v + ')"></button>';
      else if (x.loai === 'chon') ctl = '<div class="cdChon' + mo + '">' + x.chon.map(function (c) { return '<button class="' + (v === c[0] ? 'on' : '') + '" onclick="cdDat(\'' + x.k + '\',\'' + c[0] + '\')">' + esc(c[1]) + '</button>' }).join('') + '</div>';
      else {
        var b = x.buoc || 1, gt = v === null ? null : v;
        ctl = '<div class="cdBuoc' + mo + '"><button aria-label="Giảm" ' + (gt !== null && gt <= x.min ? 'disabled ' : '') + 'onclick="cdDat(\'' + x.k + '\',' + (gt === null ? x.min : Math.max(x.min, gt - b)) + ')">−</button><span>' + (gt === null ? '–' : gt) + '<small>' + esc(x.dv || '') + '</small></span><button aria-label="Tăng" ' + (gt !== null && gt >= x.max ? 'disabled ' : '') + 'onclick="cdDat(\'' + x.k + '\',' + (gt === null ? x.min : Math.min(x.max, gt + b)) + ')">+</button></div>';
      }
      // máy đang chạy giá trị gì
      var dang = '';
      if (laMay) { if (m && m.bc && m.bc.gt && x.k in m.bc.gt) dang = 'Máy đang: ' + cdHien(x, m.bc.gt[x.k]); }
      else {
        var dem = {}, thu = [];
        dsMay.forEach(function (y) { if (y.bc && y.bc.gt && x.k in y.bc.gt) { var t = cdHien(x, y.bc.gt[x.k]); if (!dem[t]) { dem[t] = 0; thu.push(t) } dem[t]++ } });
        if (thu.length) dang = 'Máy đang: ' + thu.map(function (t) { return t + (thu.length > 1 ? ' (' + dem[t] + ')' : '') }).join(' · ');
      }
      h += '<div class="cdHang"><div class="cdTen">' + esc(x.ten) + (x.mo ? '<small>' + esc(x.mo) + '</small>' : '') + '<small class="cdDang">' + esc(dang) + '</small></div><div class="cdNguon">' + nguon + '</div>' + ctl + '</div>';
    });
    h += '</div>';
  });
  h += '<details class="the cdLs"><summary>Lịch sử thay đổi (' + d.ls.length + ')</summary>' + (d.ls.length ? '<table>' + d.ls.map(function (r) {
    var x = d.dm.filter(function (y) { return y.k === r.k })[0] || { ten: r.k };
    return '<tr><td>' + esc(r.luc.slice(5, 16).replace('-', '/')) + '</td><td>' + esc(cdTenPv(r.pv)) + '</td><td>' + esc(x.ten) + '</td><td>' + esc(r.cu === null ? '–' : cdHien(x, r.cu)) + ' → <b>' + esc(r.moi === null ? 'bỏ đặt' : cdHien(x, r.moi)) + '</b></td><td class="nho">' + esc(r.nguoi.split('@')[0]) + '</td></tr>';
  }).join('') + '</table>' : '<p class="nho">Chưa có thay đổi nào.</p>') + '</details>';
  o.innerHTML = h;
}
function cdDat(k, v) {
  var a = { pv: CDM.pv, k: k }; if (v === null) a.xoa = 1; else a.v = v;
  goi('cdDat', a).then(function () { bao(''); veCaiDat(); }, function (e) { bao(e.message) });
}
