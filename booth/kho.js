// 17/12 /booth › Vận hành › Kho (Hào duyệt: "xem được tồn kho mọi lúc và phụ kiện, tình hình kiểm kho của quản lý").
// Chỉ xem, không sửa số: quản lý vẫn kiểm ở app NV › Quản lý › Việc quản lý. Admin thấy 3 CN, quản lý thấy CN mình.
// Máy chủ (cloudflare/src/kho.js): btQL 'kho' → { cap, cn[{cn, tk, pk}], mon[] }
//   tk/pk = { kiem 'YYYY-MM-DD HH:MM', ai, han 'YYYY-MM-DD', kyNay, dat '' | 'DD/MM', tuan[8 ô 'dung'|'tre'|'khong'|'cho'] }  ← bản chụp vql# + lịch sử _lich_su_kho + đếm trong app
//   mon = { loai 'TK'|'PK', cn, nhom, ten, dvt, min, ton, truoc, hong (PK), hv, dung + theo (đã dùng từ lần kiểm), uoc (ước tính bây giờ), uocLoi }
//   Định mức ước tính: mirafilm.json › kho.uoc_tinh.
/* global $, esc, goi, TOI */
/* exported veKho */
var KHO_CN = '', KHO_XEM = 'can', KHO_D = null, KHO_THEO = { to_pb: ['đã in', 'tờ'], tam_nho: ['', 'tấm nhỏ'], tam_lon: ['', 'tấm lớn'], cap_nho: ['', 'cặp ảnh nhỏ'], cap_lon: ['', 'cặp ảnh lớn'], combo_sb: ['', 'combo'], ngay: ['', 'ngày'] };
var KHO_HV = { chai: '<path d="M10 3h4v3l2 3v11a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V9l2-3z"/><path d="M8 13h8"/>', hop: '<path d="M4 8l8-4 8 4v8l-8 4-8-4z"/><path d="M4 8l8 4 8-4M12 12v8"/>',
  cuon: '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.5"/>', xap: '<rect x="5" y="7" width="14" height="10" rx="1"/><path d="M7 5h10M7 19h10"/>',
  thu: '<rect x="3" y="6" width="18" height="12" rx="1"/><path d="M3 7l9 6 9-6"/>', cai: '<path d="M5 16a7 7 0 0 1 14 0"/><path d="M7 11L5 5l5 3M17 11l2-6-5 3"/>',
  mu: '<path d="M4 17h16M7 17c0-5 2-9 5-9s5 4 5 9"/>', hoa: '<circle cx="12" cy="9" r="2"/><path d="M8 9a4 4 0 0 0 8 0M12 11v9M12 16l-3-2"/>' };
(function () {
  var s = document.createElement('style');
  s.textContent = '.khoLoc{display:flex;gap:8px;margin:0 0 14px}.khoLoc select{min-width:0;flex:1 1 0;height:38px;border-radius:999px;padding:0 12px;max-width:220px}' +
    '.khoKiem{display:grid;grid-template-columns:56px 1fr 1fr;gap:0}.khoKiem>div{padding:10px 8px;border-bottom:1px solid var(--vien);min-width:0}.khoKiem>.dau{font-size:12px;color:var(--phu);padding-top:0}.khoKiem>.cn{font-weight:600;padding-left:0}' +
    '.khoKiem .tt{display:block;font-size:14px}.khoKiem .tt.tre{color:var(--do)}.khoKiem .tt.ok{color:var(--la)}.khoKiem small{display:block;color:var(--phu);font-size:12px;margin-top:2px}' +
    '.khoO{display:flex;gap:3px;margin-top:6px}.khoO i{width:12px;height:12px;border-radius:3px;background:var(--lom)}.khoO i.dung{background:var(--la)}.khoO i.tre{background:#B07A3A}.khoO i.khong{background:transparent;box-shadow:inset 0 0 0 1.5px var(--do)}.khoO i.cho{background:transparent;box-shadow:inset 0 0 0 1px var(--vien)}' +
    '.khoChu{display:flex;flex-wrap:wrap;gap:6px 14px;font-size:12px;color:var(--phu);margin-top:10px}.khoChu span{display:inline-flex;align-items:center;gap:5px}.khoChu i{width:10px;height:10px;border-radius:3px;display:inline-block}' +
    '.khoSo{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-bottom:16px}.khoSo .the{margin:0;padding:14px 16px}.khoSo b{display:block;font:600 26px/1.15 system-ui,sans-serif;font-variant-numeric:tabular-nums;margin:4px 0 2px}' +
    '.khoNhom{font-size:12px;color:var(--vang);margin:14px 0 4px;font-weight:600}.khoNhom:first-child{margin-top:0}' +
    '.khoM{display:grid;grid-template-columns:36px 1fr auto auto;gap:10px;align-items:center;padding:8px 0;border-bottom:1px solid var(--vien)}.khoM:last-child{border-bottom:0}' +
    '.khoM .a{width:36px;height:36px;border-radius:8px;background:var(--lom);display:grid;place-items:center;overflow:hidden}.khoM .a img{width:100%;height:100%;object-fit:cover}.khoM .a svg{width:20px;height:20px;fill:none;stroke:var(--phu);stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}' +
    '.khoM .t{min-width:0;font-size:14px}.khoM .t small{display:block;color:var(--phu);font-size:12px;margin-top:2px}.khoM .s{text-align:right;font-variant-numeric:tabular-nums;font-size:15px;white-space:nowrap}.khoM .s small{display:block;color:var(--phu);font-size:12px}.khoM .s.duoi{color:var(--do)}' +
    '.khoM .nhan{white-space:nowrap}.khoTrong{color:var(--phu);font-size:14px;margin:0}' +
    '@media (max-width:820px){.khoSo{gap:8px}.khoSo .the{padding:10px 12px}.khoSo b{font-size:22px}.khoKiem{grid-template-columns:44px 1fr 1fr}.khoKiem>div{padding:9px 6px}.khoM{grid-template-columns:32px 1fr auto;gap:8px}.khoM .a{width:32px;height:32px}.khoM .nhan{grid-column:2/4;justify-self:start;margin-top:-4px}}';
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
function khoO(ds) { return '<span class="khoO" aria-label="8 kỳ gần nhất">' + (ds || []).map(function (x) { return '<i class="' + x + '" title="' + ({ dung: 'Kiểm đúng hạn', tre: 'Kiểm trễ', khong: 'Không kiểm', cho: 'Kỳ này, chưa tới hạn' })[x] + '"></i>'; }).join('') + '</span>'; }
function khoO1(cn, lo, k) {
  var t = khoTinh(k), mon = KHO_D.mon.filter(function (m) { return m.cn === cn && m.loai === lo; }), can = mon.filter(khoCan).length;
  return '<div><span class="tt ' + t.lop + '">' + esc(t.chu) + '</span><small>' + (k.kiem && !k.kyNay ? 'lần cuối ' + esc(khoNgay(k.kiem)) + ' | ' : '') + esc(k.ai || '') +
    (can ? ' | <span style="color:var(--do)">' + can + ' món ' + (lo === 'TK' ? 'dưới tối thiểu' : 'thiếu') + '</span>' : '') + (k.dat ? ' | đã đặt ' + esc(k.dat) : '') + '</small>' + khoO(k.tuan) + '</div>';
}
function khoCan(m) { var c = m.uoc != null ? m.uoc : m.ton; return typeof m.min === 'number' && c < m.min; }
function khoAnh(m) { return '<span class="a">' + (m.anh ? '<img src="' + esc(m.anh) + '" alt="" loading="lazy">' : '<svg viewBox="0 0 24 24">' + (KHO_HV[m.hv] || KHO_HV.hop) + '</svg>') + '</span>'; }
function khoDong(m) {
  var can = khoCan(m), c = m.uoc != null ? m.uoc : m.ton, doi = m.truoc != null && m.truoc !== m.ton ? m.ton - m.truoc : 0;
  var phu = m.loai === 'PK' ? 'chuẩn ' + khoSl(m.min) + (m.hong ? ' | <span style="color:var(--do)">hỏng/mất ' + khoSl(m.hong) + '</span>' : '')
    : 'tối thiểu ' + khoSl(m.min) + ' ' + esc(m.dvt);
  var t = KHO_THEO[m.theo] || ['', ''];
  var so = m.uoc != null ? '≈ ' + khoSl(m.uoc) + '<small>kiểm ' + khoSl(m.ton) + ' | ' + (t[0] ? t[0] + ' ' : '') + Number(m.dung).toLocaleString('vi-VN') + ' ' + t[1] + '</small>'
    : khoSl(m.ton) + (doi ? '<small>' + (doi > 0 ? '+' : '−') + khoSl(Math.abs(doi)) + ' so lần trước</small>' : '<small>&nbsp;</small>');
  if (m.uocLoi) phu += ' | <span style="color:var(--vang)">' + esc(m.uocLoi) + '</span>';
  return '<div class="khoM">' + khoAnh(m) + '<span class="t">' + esc(m.ten) + '<small>' + phu + '</small></span>' +
    '<span class="s' + (can ? ' duoi' : '') + '">' + so + '</span>' +
    (can ? '<span class="nhan do">cần ' + khoSl(Math.ceil(m.min - c)) + '</span>' : '<span class="nhan la">đủ</span>') + '</div>';
}
function khoVe(d) {
  KHO_D = d;
  var cns = d.cn.map(function (x) { return x.cn; }), loc = function (m) { return !KHO_CN || m.cn === KHO_CN; };
  var op = function (ds, v) { return ds.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === v ? ' selected' : '') + '>' + o[1] + '</option>'; }).join(''); };
  var h = '<h2>Kho &amp; phụ kiện</h2><p class="nho" style="margin:-8px 0 14px">Số theo lần kiểm gần nhất của quản lý (app NV › Việc quản lý). Giấy in, bọc ảnh, bao thư (≈) tính tiếp tới bây giờ theo số tờ, số lượt máy đã in từ lần kiểm. Cập nhật ' + esc(String(d.cap).slice(11, 16)) + ' ' + esc(khoNgay(d.cap)) + '.</p>';
  h += '<div class="khoLoc">' + (cns.length > 1 ? '<select aria-label="Chi nhánh" onchange="KHO_CN=this.value;khoVe(KHO_D)">' + op([['', 'Tất cả chi nhánh']].concat(cns.map(function (c) { return [c, c]; })), KHO_CN) + '</select>' : '') +
    '<select aria-label="Xem" onchange="KHO_XEM=this.value;khoVe(KHO_D)">' + op([['can', 'Món cần đặt'], ['TK', 'Tồn kho'], ['PK', 'Phụ kiện']], KHO_XEM) + '</select></div>';
  // số nhanh
  var mon = d.mon.filter(loc), canTK = mon.filter(function (m) { return m.loai === 'TK' && khoCan(m); }).length, canPK = mon.filter(function (m) { return m.loai === 'PK' && khoCan(m); }).length;
  var hong = mon.reduce(function (t, m) { return t + (m.hong || 0); }, 0), tre = 0;
  d.cn.filter(function (x) { return !KHO_CN || x.cn === KHO_CN; }).forEach(function (x) { ['tk', 'pk'].forEach(function (l) { if (khoTinh(x[l]).lop === 'tre') tre++; }); });
  h += '<div class="khoSo"><div class="the"><span class="nho">Cần đặt</span><b' + (canTK + canPK ? ' style="color:var(--do)"' : '') + '>' + (canTK + canPK) + '</b><span class="nho">' + canTK + ' kho | ' + canPK + ' phụ kiện</span></div>' +
    '<div class="the"><span class="nho">Phụ kiện hỏng/mất</span><b>' + khoSl(hong) + '</b><span class="nho">tháng này</span></div>' +
    '<div class="the"><span class="nho">Kiểm trễ</span><b' + (tre ? ' style="color:var(--do)"' : ' style="color:var(--la)"') + '>' + tre + '</b><span class="nho">' + (tre ? 'lượt kiểm quá hạn' : 'đúng hạn hết') + '</span></div></div>';
  // tình hình kiểm kho
  h += '<div class="the"><h3 style="margin:0 0 10px">Tình hình kiểm kho</h3><div class="khoKiem"><div class="dau"></div><div class="dau">Tồn kho | 2 tuần/lần</div><div class="dau">Phụ kiện | cuối tháng</div>' +
    d.cn.filter(function (x) { return !KHO_CN || x.cn === KHO_CN; }).map(function (x) { return '<div class="cn">' + esc(x.cn) + '</div>' + khoO1(x.cn, 'TK', x.tk) + khoO1(x.cn, 'PK', x.pk); }).join('') + '</div>' +
    '<div class="khoChu"><span><i style="background:var(--la)"></i>đúng hạn</span><span><i style="background:#B07A3A"></i>trễ</span><span><i style="box-shadow:inset 0 0 0 1.5px var(--do)"></i>không kiểm</span><span>8 kỳ gần nhất, cũ → mới</span></div></div>';
  // danh sách món
  var ds = mon.filter(function (m) { return KHO_XEM === 'can' ? khoCan(m) : m.loai === KHO_XEM; }), nhom = null, nd = '';
  if (KHO_XEM === 'can') ds.sort(function (x, y) { return x.cn < y.cn ? -1 : x.cn > y.cn ? 1 : x.loai < y.loai ? 1 : x.loai > y.loai ? -1 : 0; });
  ds.forEach(function (m) { var g = KHO_XEM === 'can' ? (KHO_CN ? '' : m.cn + ' | ') + (m.loai === 'TK' ? 'Tồn kho' : 'Phụ kiện') : (KHO_CN ? '' : m.cn + ' | ') + m.nhom;
    if (g !== nhom) { nhom = g; nd += '<p class="khoNhom">' + esc(g) + '</p>'; } nd += khoDong(m); });
  h += '<div class="the"><h3 style="margin:0 0 10px">' + ({ can: 'Món cần đặt', TK: 'Tồn kho', PK: 'Phụ kiện' })[KHO_XEM] + '</h3>' + (nd || '<p class="khoTrong">Không có món nào dưới mức tối thiểu.</p>') + '</div>';
  $('kho').innerHTML = h;
}
function veKho() { $('kho').innerHTML = '<p class="nho">Đang tải…</p>'; goi('kho', {}).then(khoVe, function (e) { $('kho').innerHTML = '<p class="nho">' + esc(e.message) + '</p>'; }); }
void TOI;
