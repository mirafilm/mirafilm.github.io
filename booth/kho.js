// 17/12 /booth › Vận hành › Kho (Hào duyệt: "xem được tồn kho mọi lúc và phụ kiện, tình hình kiểm kho của quản lý").
// Chỉ xem, không sửa số: quản lý vẫn kiểm ở app NV › Quản lý › Việc quản lý. Admin thấy 3 CN, quản lý thấy CN mình.
// Máy chủ (cloudflare/src/kho.js): btQL 'kho' → { cap, cn[{cn, tk, pk}], mon[] }
//   tk/pk = { kiem 'YYYY-MM-DD HH:MM', ai, han 'YYYY-MM-DD', kyNay, dat '' | 'DD/MM', tuan[8 ô 'dung'|'tre'|'khong'|'cho'] }  ← bản chụp vql# + lịch sử _lich_su_kho + đếm trong app
//   mon = { loai 'TK'|'PK', cn, nhom, ten, dvt, min, ton, truoc, hong (PK), hv, dung + theo (đã dùng từ lần kiểm), uoc (ước tính bây giờ), uocLoi }
//   Định mức ước tính: mirafilm.json › kho.uoc_tinh.
/* global $, esc, goi, TOI */
/* exported veKho */
var KHO_LO = 'TK', KHO_CHI = false, KHO_MO = '', KHO_D = null, KHO_THEO = { to_pb: ['đã in', 'tờ'], tam_nho: ['', 'tấm nhỏ'], tam_lon: ['', 'tấm lớn'], cap_nho: ['', 'cặp ảnh nhỏ'], cap_lon: ['', 'cặp ảnh lớn'], combo_sb: ['', 'combo'], ngay: ['', 'ngày'], dt_to_pb: ['ước theo doanh thu booth', 'tờ'], dt_tam_nho: ['ước theo doanh thu booth', 'tấm nhỏ'], dt_tam_lon: ['ước theo doanh thu booth', 'tấm lớn'] };
// 18/12 (Hào): điện thoại khó xem → dạng lưới như tab Tồn kho của Tổng hợp tuần: mỗi món 1 dòng, cột chi nhánh, cột Đặt; bấm dòng mở chi tiết ngay dưới + góp ý cho quản lý.
(function () {
  var s = document.createElement('style');
  s.textContent = '.khoDau{display:flex;align-items:baseline;justify-content:space-between;gap:8px;margin:0 0 10px}.khoDau h2{margin:0}.khoDau small{color:var(--phu);font-size:12px}' +
    '.khoCn{display:grid;grid-template-columns:repeat(var(--n,3),1fr);gap:8px;margin-bottom:6px}.khoCn>div{border:1px solid var(--vien);border-radius:12px;padding:8px 10px;min-width:0;font-size:12px;line-height:1.5}' +
    '.khoCn b{display:block;font-size:14px;margin-bottom:2px}.khoCn .tre{color:var(--do)}.khoCn .ok{color:var(--la)}.khoCn .l{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--phu)}' +
    '.khoLs{margin:0 0 12px;font-size:12px;color:var(--phu)}.khoLs summary{cursor:pointer;padding:4px 0}' +
    '.khoKiem{display:grid;grid-template-columns:40px 1fr 1fr;margin-top:6px}.khoKiem>div{padding:6px 4px;border-bottom:1px solid var(--vien);min-width:0}.khoKiem>.dau{font-size:11px}' +
    '.khoO{display:flex;gap:3px;margin-top:3px}.khoO i{width:11px;height:11px;border-radius:3px;background:var(--lom)}.khoO i.dung{background:var(--la)}.khoO i.tre{background:#B07A3A}.khoO i.khong{background:transparent;box-shadow:inset 0 0 0 1.5px var(--do)}.khoO i.cho{background:transparent;box-shadow:inset 0 0 0 1px var(--vien)}' +
    '.khoTab{display:flex;gap:6px;align-items:center;margin:0 0 6px;flex-wrap:wrap}.khoTab button{height:34px;border-radius:999px;padding:0 14px;border:1px solid var(--vien);background:none;color:inherit;font:inherit;font-size:14px}' +
    '.khoTab button.on{background:var(--lom);border-color:var(--vang);color:var(--vang)}.khoTab button i{font-style:normal;color:var(--do);margin-left:5px;font-weight:600}.khoTab .chi{margin-left:auto;font-size:13px;padding:0 12px}' +
    '.khoBang{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums;font-size:14px;table-layout:fixed}.khoBang th{position:sticky;top:0;background:var(--nen,#1b1411);z-index:1;font-size:12px;color:var(--phu);font-weight:500;padding:6px 2px;text-align:center;border-bottom:1px solid var(--vien)}' +
    '.khoBang th:first-child{text-align:left;padding-left:0}.khoBang td{padding:7px 2px;border-bottom:1px solid var(--vien);text-align:center;vertical-align:middle}.khoBang td.t{text-align:left;padding:7px 6px 7px 0;line-height:1.3;white-space:normal;overflow-wrap:break-word}' +
    '.khoBang td.t small{display:block;color:var(--phu);font-size:11px}.khoBang .g td{color:var(--vang);font-size:12px;font-weight:600;text-align:left;padding:12px 0 4px;border-bottom:0}' +
    '.khoBang td.n{font-size:15px}.khoBang td.n small{display:block;font-size:11px;color:var(--phu);line-height:1.1}.khoBang td.duoi{color:var(--do);background:rgba(200,60,50,.14)}.khoBang td.trong{color:var(--phu);opacity:.5}' +
    '.khoBang td.d{font-weight:600;color:var(--phu)}.khoBang td.d.co{color:var(--do)}.khoBang tr.r{cursor:pointer}.khoBang tr.r.mo td{border-bottom:0;background:var(--lom)}.khoBang .gy{display:inline-block;width:7px;height:7px;border-radius:50%;background:var(--vang);margin-left:5px;vertical-align:2px}' +
    '.khoBang tr.ct td{background:var(--lom);text-align:left;white-space:normal;padding:2px 10px 12px;font-size:13px;line-height:1.5}.khoCt p{margin:0 0 4px}.khoCt .ln{color:var(--phu)}.khoCt .bl{border-top:1px solid var(--vien);margin-top:8px;padding-top:8px}' +
    '.khoCt .bl p{margin:0 0 6px}.khoCt .bl small{color:var(--phu)}.khoCt textarea{width:100%;min-height:54px;border-radius:10px;padding:8px;font:inherit;font-size:16px;box-sizing:border-box}' +
    '.khoCt .n{margin-top:6px;display:block}.khoTrong{color:var(--phu);font-size:14px;margin:8px 0}' +
    '.kgTom{font-size:13px;color:var(--phu);margin:4px 0 6px;line-height:1.5}.kgTom b{color:inherit}' +
    '.kgTuan{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums;font-size:13px;margin-top:4px}.kgTuan th{font-size:11px;color:var(--phu);font-weight:500;text-align:right;padding:4px 2px;border-bottom:1px solid var(--vien)}.kgTuan th:first-child,.kgTuan td:first-child{text-align:left}' +
    '.kgTuan td{text-align:right;padding:5px 2px;border-bottom:1px solid var(--vien)}.kgTuan tr.tet td{color:var(--vang);font-weight:600}.kgTuan td small{color:var(--phu);font-weight:400;font-size:11px}' +
    '@media (min-width:821px){.khoBang,.khoCn,.khoTab,.khoLs,.kgTom{max-width:760px}}';
  document.head.appendChild(s);
})();
function khoSl(n) { return n == null ? '–' : String(Math.round(n * 100) / 100).replace('.', ','); }
function khoNgay(s) { var p = String(s).slice(0, 10).split('-'), x = new Date(+p[0], +p[1] - 1, +p[2]); return ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][x.getDay()] + ' ' + p[2] + '/' + p[1]; }
function khoHom() { var d = new Date(Date.now() + 7 * 3600e3); return d.toISOString().slice(0, 10); }
function khoCach(a, b) { return Math.round((new Date(b) - new Date(a)) / 864e5); }
function khoTinh(k) {   // trạng thái kỳ kiểm của 1 loại ở 1 CN
  var hom = khoHom();
  if (!k.kiem) return { lop: 'tre', chu: 'Chưa kiểm lần nào' };
  if (k.kyNay) return { lop: 'ok', chu: '✓ ' + khoNgay(k.kiem) + ' ' + k.kiem.slice(11, 16) };
  if (k.han < hom) return { lop: 'tre', chu: 'Trễ ' + khoCach(k.han, hom) + ' ngày' };
  return { lop: '', chu: 'Hạn ' + khoNgay(k.han) };
}
function khoCan(m) { var c = m.uoc != null ? m.uoc : m.ton; return typeof m.min === 'number' && c < m.min; }
function khoCot() { return KHO_D.cn.map(function (x) { return x.cn; }); }
function khoGom(lo) {   // món theo tên: { nhom, ten, dvt, min, o: { CN1: món, … }, dat: tổng cần đặt }
  var ds = [], theo = {};
  KHO_D.mon.forEach(function (m) { if (m.loai !== lo) return; if (!theo[m.ten]) { theo[m.ten] = { nhom: m.nhom, ten: m.ten, dvt: m.dvt, min: m.min, o: {}, dat: 0 }; ds.push(theo[m.ten]); } theo[m.ten].o[m.cn] = m; });
  ds.forEach(function (g) { Object.keys(g.o).forEach(function (c) { var m = g.o[c]; if (khoCan(m)) g.dat += Math.ceil(m.min - (m.uoc != null ? m.uoc : m.ton)); }); });
  return ds;
}
function khoO(ds) { return '<span class="khoO">' + (ds || []).map(function (x) { return '<i class="' + x + '" title="' + ({ dung: 'Kiểm đúng hạn', tre: 'Kiểm trễ', khong: 'Không kiểm', cho: 'Kỳ này, chưa tới hạn' })[x] + '"></i>'; }).join('') + '</span>'; }
function khoO1(k) {   // ô ngắn: ✓ 14/12 | Trễ 3 ngày | Hạn 31/12
  var t = khoTinh(k), chu = t.lop === 'ok' ? '✓ ' + k.kiem.slice(8, 10) + '/' + k.kiem.slice(5, 7) : /^Hạn/.test(t.chu) ? 'hạn ' + k.han.slice(8, 10) + '/' + k.han.slice(5, 7) : t.chu;
  return '<span class="' + t.lop + '">' + esc(chu) + '</span>';
}
function khoK(k) { return esc(k).replace(/'/g, '\\\''); }
function khoMoDong(k) { KHO_MO = KHO_MO === k ? '' : k; khoVe(KHO_D); }
function khoGui(k) {
  var o = $('khoGyNd'), nd = o ? o.value.trim() : '';
  if (!nd) { if (o) o.focus(); return; }
  goi('khoGy', { k: k, nd: nd }).then(function (r) { KHO_D.gy = r.gy; khoVe(KHO_D); }, function (e) { alert(e.message); });
}
function khoChiTiet(g, cot) {
  var k = KHO_LO + '|' + g.ten, h = '<div class="khoCt">';
  cot.forEach(function (c) {
    var m = g.o[c]; if (!m) return;
    var t = KHO_THEO[m.theo] || ['', ''], v = m.uoc != null ? m.uoc : m.ton, dong = '<b>' + c + '</b>: ';
    if (m.uoc != null) dong += 'kiểm ' + khoSl(m.ton) + ', ' + (t[0] ? t[0] + ' ' : '') + Number(m.dung).toLocaleString('vi-VN') + ' ' + t[1] + ' → còn ≈ ' + khoSl(m.uoc);
    else dong += 'còn ' + khoSl(m.ton) + (m.truoc != null && m.truoc !== m.ton ? ' (lần trước ' + khoSl(m.truoc) + ')' : '');
    if (KHO_LO === 'PK') dong += ', chuẩn ' + khoSl(m.min) + (m.hong ? ', <span style="color:var(--do)">hỏng/mất ' + khoSl(m.hong) + '</span>' : '');
    if (khoCan(m)) dong += ', <span style="color:var(--do)">cần ' + khoSl(Math.ceil(m.min - v)) + '</span>';
    if (m.uocLoi) dong += ' <span class="ln">(' + esc(m.uocLoi) + ')</span>';
    h += '<p>' + dong + '</p>';
  });
  var gy = (KHO_D.gy || {})[k] || [];
  h += '<div class="bl" onclick="event.stopPropagation()">' + gy.map(function (x) { return '<p><b>' + esc(x.ai) + '</b> <small>' + esc(x.luc) + (x.cn ? ' | ' + esc(x.cn) : '') + '</small><br>' + esc(x.nd) + '<br><small style="color:' + (x.xem ? 'var(--la)">✓ ' + esc(x.nguoiXem) + ' đã xem ' + esc(x.lucXem) + (x.tl ? ': ' + esc(x.tl) : '') : 'var(--vang)">Quản lý chưa xem') + '</small></p>'; }).join('') +
    '<textarea id="khoGyNd" placeholder="Góp ý cho quản lý về món này (hiện ở app NV › Việc quản lý)"></textarea>' +
    '<button class="n chinh" onclick="khoGui(\'' + khoK(k) + '\')">Gửi góp ý</button></div>';
  return h + '</div>';
}
// 19/12 (Hào): Dự phóng = mỗi món tự trừ (mirafilm.json › kho.uoc_tinh) dùng bao nhiêu/tuần, hết khi nào, cần đặt bao nhiêu tới hết Tết.
// Máy chủ src/giay.js (lệnh kho → dp): doanh thu 4 tuần gần nhất × mùa vụ (±3 tuần quanh Tết) × số dùng / 1 triệu đo từ máy.
function kgN(s) { return s.slice(8, 10) + '/' + s.slice(5, 7); }
function kgDv(L, n) { return khoSl(Math.round(n / L.moiDv * 10) / 10) + ' ' + esc(String(L.dvt || '').toLowerCase()); }
function khoDpHet(ten) {   // ngày hết sớm nhất (trước mốc dự phóng) của 1 món – dùng cho lưới Tồn kho
  var G = KHO_D && KHO_D.dp; if (!G || !G.mon) return null;
  var L = G.mon.filter(function (x) { return x.ten === ten; })[0]; if (!L) return null;
  return L.cn.map(function (x) { return x.het; }).filter(Boolean).sort()[0] || null;
}
function khoDpCt(L) {
  var G = KHO_D.dp, hom = khoHom(), h = '<div class="khoCt">';
  L.cn.forEach(function (x) {
    var t = '<b>' + esc(x.cn) + '</b>: ';
    if (x.ton == null) t += '<span style="color:var(--do)">' + esc(x.loi) + '</span>, dùng ≈ ' + kgDv(L, x.tuan) + '/tuần';
    else {
      t += 'còn ≈ ' + khoSl(x.ton) + ', dùng ≈ ' + kgDv(L, x.tuan) + '/tuần, tới ' + kgN(G.den) + ' ≈ ' + kgDv(L, x.denTet);
      if (x.het) t += ', <span style="color:var(--do)">hết khoảng ' + kgN(x.het) + '</span> → ' + (x.datTruocNgay <= hom ? '<span style="color:var(--do)">đặt ngay ' + khoSl(x.can) + '</span>' : 'đặt ' + khoSl(x.can) + ' trước ' + kgN(x.datTruocNgay));
      else if (x.can) t += ' → thêm ' + khoSl(x.can) + ' dự phòng trước ' + kgN(G.datTruoc);
      else t += ', đủ';
    }
    if (x.moiTrieu != null) t += ' <span class="ln">(' + khoSl(x.moiTrieu) + ' ' + esc((KHO_THEO[L.theo] || ['', ''])[1]) + '/1tr DT' + (x.nguon === 'may' ? ', đo ' + x.doNgay + ' ngày' : x.nguon === 'chung' ? ', theo CN khác' : ', số mặc định') + ')</span>';
    h += '<p>' + t + '</p>';
  });
  h += '<table class="kgTuan"><tr><th>Tuần từ</th><th>Mùa vụ</th><th>Dùng (' + esc(String(L.dvt || '').toLowerCase()) + ')</th></tr>' + G.tuan.map(function (w, i) {
    var nhan = w.tet === 0 ? ' Tết' : w.tet != null ? ' <small>Tết' + (w.tet > 0 ? '+' : '') + w.tet + '</small>' : '';
    return '<tr' + (w.tet === 0 ? ' class="tet"' : '') + '><td>' + (i ? kgN(w.t2) : 'Tuần này') + nhan + '</td><td>' + (L.theo === 'ngay' ? '' : '×' + khoSl(w.hs)) + '</td><td>' + khoSl(Math.round(L.tuan[i] / L.moiDv * 10) / 10) + '</td></tr>';
  }).join('') + '</table>';
  return h + '</div>';
}
function khoDp(cot) {
  var G = KHO_D.dp, n = cot.length;
  if (!G || G.loi || !(G.mon || []).length) return '<p class="khoTrong">' + (G && G.loi ? esc(G.loi) : 'Chưa có dữ liệu dự phóng.') + '</p>';
  var hetTruoc = G.mon.filter(function (L) { return L.cn.some(function (x) { return x.het; }); }).length;
  var h = '<p class="kgTom">Tết ' + kgN(G.tet) + '. Tính tới ' + kgN(G.den) + ' + ' + G.duPhong + ' tuần dự phòng. Đơn cuối trước Tết đặt trước <b>' + kgN(G.datTruoc) + '</b> (nhà cung cấp nghỉ Tết).' +
    (hetTruoc ? ' <span style="color:var(--do)">' + hetTruoc + ' món sẽ hết trước ' + kgN(G.den) + '.</span>' : '') + '</p>';
  var nhom = null, rows = '';
  G.mon.forEach(function (L) {
    if (L.nhom !== nhom) { nhom = L.nhom; rows += '<tr class="g"><td colspan="' + (n + 2) + '">' + esc(nhom) + '</td></tr>'; }
    var k = 'DP|' + L.ten, mo = KHO_MO === k, tuan = L.cn.reduce(function (s, x) { return s + x.tuan; }, 0), coLoi = L.cn.some(function (x) { return x.ton == null; });
    rows += '<tr class="r' + (mo ? ' mo' : '') + '" onclick="khoMoDong(\'' + khoK(k) + '\')"><td class="t">' + esc(L.ten) + '<small>≈ ' + kgDv(L, tuan) + '/tuần</small></td>' +
      cot.map(function (c) {
        var x = L.cn.filter(function (y) { return y.cn === c; })[0];
        if (!x) return '<td class="n trong">·</td>';
        if (x.ton == null) return '<td class="n trong" title="' + esc(x.loi) + '">?</td>';
        return x.het ? '<td class="n duoi">' + kgN(x.het) + '<small>hết</small></td>' : '<td class="n">✓<small>đủ</small></td>';
      }).join('') + '<td class="d' + (L.can ? ' co' : '') + '">' + (L.can ? khoSl(L.can) : coLoi ? '?' : '–') + '</td></tr>';
    if (mo) rows += '<tr class="ct"><td colspan="' + (n + 2) + '">' + khoDpCt(L) + '</td></tr>';
  });
  h += '<table class="khoBang"><colgroup><col><col span="' + n + '" style="width:' + (n > 1 ? 54 : 72) + 'px"><col style="width:44px"></colgroup><thead><tr><th>Món</th>' + cot.map(function (c) { return '<th>' + esc(c) + '</th>'; }).join('') + '<th>Đặt</th></tr></thead><tbody>' + rows + '</tbody></table>';
  return h + '<p class="nho" style="margin-top:10px">Ô đỏ: ngày dự kiến hết. ?: chưa có số kiểm đúng đơn vị. Đặt: cần thêm để đủ tới ' + kgN(G.den) + ' và 1 tuần dự phòng (đơn vị như cột ĐVT ở Tồn kho). Cách tính: doanh thu 4 tuần gần nhất × mùa vụ (cùng tuần các năm trước, tuần quanh Tết theo khoảng cách tới mùng 1) × số dùng trên 1 triệu đo từ máy. Bấm 1 dòng xem từng chi nhánh và từng tuần.</p>';
}
function khoVe(d) {
  KHO_D = d;
  var cot = khoCot(), n = cot.length;
  var h = '<div class="khoDau"><h2>Kho</h2><small>cập nhật ' + esc(String(d.cap).slice(11, 16)) + ' ' + esc(khoNgay(d.cap)) + '</small></div>';
  // 1. tình hình kiểm: 1 hàng, mỗi chi nhánh 1 ô
  h += '<div class="khoCn" style="--n:' + n + '">' + d.cn.map(function (x) { return '<div><b>' + esc(x.cn) + '</b><div class="l">Kho ' + khoO1(x.tk) + '</div><div class="l">PK ' + khoO1(x.pk) + '</div></div>'; }).join('') + '</div>';
  h += '<details class="khoLs"><summary>Ai kiểm, 8 kỳ gần nhất</summary><div class="khoKiem"><div class="dau"></div><div class="dau">Tồn kho (2 tuần/lần)</div><div class="dau">Phụ kiện (cuối tháng)</div>' +
    d.cn.map(function (x) { return '<div><b>' + esc(x.cn) + '</b></div>' + ['tk', 'pk'].map(function (l) { var k = x[l]; return '<div>' + esc(k.ai || '–') + (k.kiem ? ' ' + esc(khoNgay(k.kiem)) : '') + (k.dat ? ', đặt ' + esc(k.dat) : '') + khoO(k.tuan) + '</div>'; }).join(''); }).join('') +
    '</div></details>';
  // 2. lưới món × chi nhánh
  var tk = khoGom('TK'), pk = khoGom('PK'), dem = function (ds) { var c = ds.filter(function (g) { return (g.dat || g.can) > 0; }).length; return c ? '<i>' + c + '</i>' : ''; };
  h += '<div class="khoTab"><button class="' + (KHO_LO === 'TK' ? 'on' : '') + '" onclick="KHO_LO=\'TK\';KHO_MO=\'\';khoVe(KHO_D)">Tồn kho' + dem(tk) + '</button>' +
    '<button class="' + (KHO_LO === 'PK' ? 'on' : '') + '" onclick="KHO_LO=\'PK\';KHO_MO=\'\';khoVe(KHO_D)">Phụ kiện' + dem(pk) + '</button>' +
    '<button class="' + (KHO_LO === 'DP' ? 'on' : '') + '" onclick="KHO_LO=\'DP\';KHO_MO=\'\';khoVe(KHO_D)">Dự phóng' + (d.dp && d.dp.mon ? dem(d.dp.mon) : '') + '</button>' +
    (KHO_LO === 'DP' ? '' : '<button class="chi' + (KHO_CHI ? ' on' : '') + '" onclick="KHO_CHI=!KHO_CHI;khoVe(KHO_D)">Chỉ món cần đặt</button>') + '</div>';
  if (KHO_LO === 'DP') { $('kho').innerHTML = h + khoDp(cot); return; }
  var ds = (KHO_LO === 'TK' ? tk : pk).filter(function (g) { return !KHO_CHI || g.dat > 0; }), nhom = null, rows = '';
  ds.forEach(function (g) {
    if (g.nhom !== nhom) { nhom = g.nhom; rows += '<tr class="g"><td colspan="' + (n + 2) + '">' + esc(nhom) + '</td></tr>'; }
    var k = KHO_LO + '|' + g.ten, mo = KHO_MO === k, coGy = ((d.gy || {})[k] || []).length;
    rows += '<tr class="r' + (mo ? ' mo' : '') + '" onclick="khoMoDong(\'' + khoK(k) + '\')"><td class="t">' + esc(g.ten) + (coGy ? '<span class="gy" title="Có góp ý"></span>' : '') +
      '<small>' + (KHO_LO === 'TK' ? 'min ' + khoSl(g.min) + ' ' + esc(g.dvt).toLowerCase() + (khoDpHet(g.ten) ? ' · <span style="color:var(--do);white-space:nowrap">hết ~' + kgN(khoDpHet(g.ten)) + '</span>' : '') : 'chuẩn ' + khoSl(g.min)) + '</small></td>' +
      cot.map(function (c) {
        var m = g.o[c]; if (!m) return '<td class="n trong">·</td>';
        var v = m.uoc != null ? m.uoc : m.ton;
        return '<td class="n' + (khoCan(m) ? ' duoi' : '') + '">' + (m.uoc != null ? '≈' : '') + khoSl(v) + (KHO_LO === 'PK' && m.hong ? '<small>hỏng ' + khoSl(m.hong) + '</small>' : '') + '</td>';
      }).join('') + '<td class="d' + (g.dat ? ' co' : '') + '">' + (g.dat ? khoSl(g.dat) : '–') + '</td></tr>';
    if (mo) rows += '<tr class="ct"><td colspan="' + (n + 2) + '">' + khoChiTiet(g, cot) + '</td></tr>';
  });
  h += '<table class="khoBang"><colgroup><col><col span="' + n + '" style="width:' + (n > 1 ? 54 : 72) + 'px"><col style="width:44px"></colgroup><thead><tr><th>Món</th>' + cot.map(function (c) { return '<th>' + esc(c) + '</th>'; }).join('') + '<th>Đặt</th></tr></thead><tbody>' +
    (rows || '<tr><td colspan="' + (n + 2) + '"><p class="khoTrong">Không có món nào cần đặt.</p></td></tr>') + '</tbody></table>' +
    '<p class="nho" style="margin-top:10px">Ô đỏ: dưới mức tối thiểu. ≈: số kiểm gần nhất trừ phần máy đã in từ lúc kiểm. Chấm vàng: có góp ý. Bấm 1 dòng để xem chi tiết và góp ý cho quản lý.</p>';
  $('kho').innerHTML = h;
}
function veKho() { $('kho').innerHTML = '<p class="nho">Đang tải…</p>'; goi('kho', {}).then(khoVe, function (e) { $('kho').innerHTML = '<p class="nho">' + esc(e.message) + '</p>'; }); }
void TOI;
