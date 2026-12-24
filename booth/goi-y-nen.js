// 19/12 /booth › Ảnh & khách › Gợi ý nền (Hào duyệt thẻ album 19/12): khách tả nền chụp + phụ kiện muốn có lần sau, kèm tối đa 5 ảnh inspo mỗi ô.
// Admin xem mọi chi nhánh, quản lý chỉ chi nhánh mình (máy chủ lọc). Đánh dấu: Mới → Đã xem / Sẽ làm / Đã có / Bỏ qua (+ ghi chú ngắn).
// Máy chủ: btQL goiY { cn, tt, ky } · goiYTT { id, tt, ghi } · ảnh GET /goi-y/<id>/<nen0.jpg> (cookie phiên). Dùng chung kiểu thẻ với Ảnh story (.stThe).
/* global lkKem, $, esc, goi, bao, CN, dangTai, mayChu */
/* exported veGn, gnDat, gnMoGhi */
var GN_TT = 'moi', GN_CN = '', GN_KY = '90', GN_D = null, GN_GHI = 0;
var GN_TEN = { moi: 'Mới', da_xem: 'Đã xem', se_lam: 'Sẽ làm', da_co: 'Đã có', bo_qua: 'Bỏ qua', tat_ca: 'Tất cả' };
var GN_MAU = { moi: 'var(--vang)', da_xem: 'var(--phu)', se_lam: '#8FB8E8', da_co: 'var(--la)', bo_qua: 'var(--phu)' };
function gnGoc() { return mayChu().then(function (u) { return u.replace(/\?api=1$/, '') }) }
function gnDM(s) { return s ? String(s).slice(11, 16) + ' ' + String(s).slice(8, 10) + '/' + String(s).slice(5, 7) : '' }
function veGn() {
  dangTai('gn');
  Promise.all([goi('goiY', { tt: 'tat_ca', cn: GN_CN, ky: +GN_KY }), gnGoc()]).then(function (r) { GN_D = { d: r[0], goc: r[1] }; veGn2(); }, function (e) { $('gn').innerHTML = ''; bao(e.message) });
}
function veGn2() {
  var d = GN_D.d, goc = GN_D.goc, op = function (ls, v) { return ls.map(function (x) { return '<option value="' + x[0] + '"' + (v === x[0] ? ' selected' : '') + '>' + x[1] + '</option>' }).join('') };
  var dem = {}; Object.keys(GN_TEN).forEach(function (k) { dem[k] = 0 }); d.ds.forEach(function (x) { dem[x.tt]++; dem.tat_ca++; });
  var loc = d.ds.filter(function (x) { return GN_TT === 'tat_ca' || x.tt === GN_TT });
  var h = '<h2>Gợi ý nền & phụ kiện</h2><p class="nho" style="margin:-8px 0 12px">' + GN_KY + ' ngày | ' + dem.tat_ca + ' gợi ý | ' + dem.moi + ' mới | ' + dem.se_lam + ' sẽ làm | ' + dem.da_co + ' đã có</p>' +
    '<div class="chip locTq"><select aria-label="Trạng thái" onchange="GN_TT=this.value;veGn2()">' + op(Object.keys(GN_TEN).map(function (k) { return [k, GN_TEN[k] + ' (' + dem[k] + ')'] }), GN_TT) + '</select>' +
    '<select aria-label="Thời gian" onchange="GN_KY=this.value;veGn()">' + op([['30', '30 ngày'], ['90', '90 ngày'], ['365', '12 tháng']], GN_KY) + '</select>' +
    (CN.length > 1 ? '<select aria-label="Chi nhánh" onchange="GN_CN=this.value;veGn()">' + op([['', 'Tất cả CN']].concat(CN.map(function (c) { return [c, c] })), GN_CN) + '</select>' : '') + '</div>';
  var anh = function (x, o) {
    var ds = x.tep.filter(function (t) { return t.indexOf(o) === 0 });
    return ds.length ? '<div class="dai gnDai">' + ds.map(function (t) { var u = esc(goc + '/goi-y/' + x.id + '/' + t); return '<a class="stAnh" href="' + u + '" target="_blank" rel="noopener"><img loading="lazy" decoding="async" src="' + u + '" alt="Ảnh tham khảo"></a>' }).join('') + '</div>' : '';
  };
  var o = function (x, k, ten) { var mo = x[k]; if (!mo && !x.tep.some(function (t) { return t.indexOf(k) === 0 })) return ''; return '<div class="gnO"><span class="gnNhan">' + ten + '</span>' + (mo ? '<p>' + esc(mo) + '</p>' : '') + anh(x, k) + '</div>'; };
  h += '<div class="stLuoi">' + loc.map(function (x) {
    var nut = function (tt, chinh) { return '<button' + (chinh ? ' class="vang"' : '') + ' onclick="gnDat(' + x.id + ',\'' + tt + '\',this)">' + GN_TEN[tt] + '</button>' };
    var ghi = GN_GHI === x.id;
    return '<div class="the stThe gnThe' + (x.tt === 'bo_qua' || x.tt === 'da_co' ? ' da' : '') + '"><div class="tt"><b>' + (x.chup ? lkKem('ph', { al: x.al || '', luc: x.al ? '' : x.chup, phong: x.al ? '' : x.phong, ngay: x.chup.slice(0, 10) }, esc(x.phong || x.cn)) : esc(x.phong || x.cn)) + '</b><span>' + esc(x.cn) + ' | ' + gnDM(x.luc) + '</span></div>' +
      '<div class="mt"><span style="color:' + GN_MAU[x.tt] + '">' + GN_TEN[x.tt] + '</span>' + (x.tt_boi ? ' | ' + esc(x.tt_boi) + ' ' + gnDM(x.tt_luc) : '') + (x.thieu > 0 ? ' | ' + x.thieu + ' ảnh khách gửi lỗi' : '') + (x.xoa ? ' | ảnh đã xoá theo hạn giữ' : '') + '</div>' +
      o(x, 'nen', 'Nền chụp') + o(x, 'pk', 'Phụ kiện') + (x.ghi && !ghi ? '<p class="gnGhi">Ghi chú: ' + esc(x.ghi) + '</p>' : '') +
      (ghi ? '<textarea class="gnGhiO" id="gnGhi' + x.id + '" maxlength="300" rows="2" placeholder="Ghi chú cho gợi ý này, ví dụ: đặt tường hoa tháng 1">' + esc(x.ghi) + '</textarea>' +
        '<div class="nuts"><button onclick="GN_GHI=0;veGn2()">Huỷ</button><button class="vang" onclick="gnDat(' + x.id + ',\'' + (x.tt === 'moi' ? 'da_xem' : x.tt) + '\',this,1)">Lưu ghi chú</button></div>'
        : x.tt === 'moi' ? '<div class="nuts ba">' + nut('bo_qua') + nut('se_lam') + nut('da_xem', 1) + '</div><button class="gnLk" onclick="gnMoGhi(' + x.id + ')">Thêm ghi chú</button>'
        : '<div class="nuts ba">' + (x.tt === 'se_lam' ? nut('bo_qua') + '<button onclick="gnMoGhi(' + x.id + ')">Ghi chú</button>' + nut('da_co', 1) : '<button onclick="gnDat(' + x.id + ',\'moi\',this)">Hoàn tác</button><button onclick="gnMoGhi(' + x.id + ')">Ghi chú</button>' + (x.tt === 'da_xem' ? nut('se_lam', 1) : nut('se_lam'))) + '</div>') + '</div>';
  }).join('') + '</div>';
  if (!loc.length) h = h.replace('<div class="stLuoi"></div>', '<p class="nho">' + (d.ds.length ? 'Không có gợi ý nào ở mục này.' : 'Chưa có gợi ý nào. Khách gửi ở cuối trang album sau khi chụp.') + '</p>');
  $('gn').innerHTML = h;
  if (GN_GHI) { var t = $('gnGhi' + GN_GHI); if (t) t.focus(); }
}
function gnMoGhi(id) { GN_GHI = id; veGn2(); }
function gnDat(id, tt, nut, laGhi) {
  var x = GN_D.d.ds.filter(function (y) { return y.id === id })[0]; if (!x) return;
  var ghi = laGhi ? ($('gnGhi' + id) || {}).value || '' : x.ghi, cu = { tt: x.tt, ghi: x.ghi };
  if (nut) nut.disabled = true;
  goi('goiYTT', { id: id, tt: tt, ghi: ghi }).then(function () { x.tt = tt; x.ghi = ghi; x.tt_boi = tt === 'moi' ? '' : 'Bạn'; x.tt_luc = ''; GN_GHI = 0; veGn2(); if (!laGhi && tt !== 'moi') bao('Đã chuyển sang ' + GN_TEN[tt], true); },
    function (e) { x.tt = cu.tt; x.ghi = cu.ghi; if (nut) nut.disabled = false; bao(e.message); });
}
