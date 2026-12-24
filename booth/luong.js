// 18/12 BẢN THỬ /booth › Nhân viên › Lương (Hào: "quan tâm nhất là tổng lương hiện tại/theo chi nhánh và dự phóng").
// Chỉ xem: tổng lương tạm tính (ca đã chốt) + dự phóng cả tháng, theo chi nhánh, so tháng trước, tiến độ duyệt theo tuần.
// Duyệt lương làm ở app NV › Quản lý › Lương (điện thoại). Admin thấy 3 CN, quản lý thấy CN mình (máy chủ lọc).
// Máy chủ (chưa làm): btQL 'luong' {th} → cùng dạng nhan-vien/luong-mau.js.
//   Dự phóng NV ca = đã chốt + ca đã xếp lịch còn lại (người × giờ × lương/giờ Bảng ca) + ca chưa xếp (định mức) + thưởng ước (TB thưởng/ca × ca còn lại).
//   Dự phóng tổng = NV ca + bảo vệ + kế toán (Lương cố định) + lương quản lý (Lương MB ở Sổ thu chi, máy chủ CHỈ trả cho admin).
/* global lkKem, $, esc, goi, tien, trieu, thuNgay */
/* exported veLg */
var LG_TH = '', LG_D = null, LG_CN = '', LG_MAU = { CN1: 'var(--cn1)', CN2: 'var(--cn2)', CN3: 'var(--cn3)' };
(function () {
  var s = document.createElement('style');
  s.textContent = '.lgSo{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-bottom:16px}.lgSo .the{margin:0;padding:14px 16px}.lgSo b{display:block;font:600 28px/1.15 system-ui,sans-serif;font-variant-numeric:tabular-nums;margin:4px 0 2px}.lgSo small{color:var(--phu);font-size:12.5px;display:block}.lgSo .tang{color:var(--do)}.lgSo .giam{color:var(--la)}' +
    '.lgBd{height:220px;margin:6px 0 2px}.lgBd svg{width:100%;height:100%;overflow:visible}.lgBd text{fill:var(--phu);font:11px system-ui,sans-serif}.lgChu{display:flex;flex-wrap:wrap;gap:6px 16px;font-size:12.5px;color:var(--phu)}.lgChu span{display:inline-flex;align-items:center;gap:6px}.lgChu i{display:inline-block;width:16px;height:0;border-top:2px solid}' +
    '.lgCn{display:grid;grid-template-columns:110px repeat(4,minmax(0,1fr)) 150px;gap:0;font-variant-numeric:tabular-nums}.lgCn>div{padding:11px 8px;border-bottom:1px solid var(--vien);font-size:14.5px;text-align:right;min-width:0}.lgCn>div.l{text-align:left}.lgCn>.dau{font-size:12px;color:var(--phu);padding-top:0}.lgCn>.tong{font-weight:600;border-bottom:0}' +
    '.lgCn .cham{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:8px}.lgCn small{display:block;color:var(--phu);font-size:12px}.lgCn .thanh{height:6px;border-radius:9px;background:var(--lom);margin-top:6px;overflow:hidden;display:flex}.lgCn .thanh i{height:100%}' +
    '.lgDuyet{display:grid;gap:0;font-size:13.5px;font-variant-numeric:tabular-nums}.lgDuyet>div{padding:9px 6px;border-bottom:1px solid var(--vien);text-align:center}.lgDuyet>.l{text-align:left;font-weight:600}.lgDuyet>.dau{font-size:12px;color:var(--phu);padding-top:0}.lgDuyet .ok{color:var(--la)}.lgDuyet .cho{color:var(--vang)}.lgDuyet .doi{color:var(--do)}' +
    '.lgDp{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums;font-size:14px}.lgDp td,.lgDp th{padding:8px 6px;border-bottom:1px solid var(--vien);text-align:right}.lgDp th{font-weight:400;color:var(--phu);font-size:12px}.lgDp td:first-child,.lgDp th:first-child{text-align:left}.lgDp tr.t td{font-weight:600;border-bottom:0}' +
    '@media (max-width:820px){.lgSo{grid-template-columns:1fr 1fr;gap:8px}.lgSo .the{padding:10px 12px}.lgSo .the:first-child{grid-column:1/3}.lgSo b{font-size:22px}.lgBd{height:180px}' +
    '.lgCn{grid-template-columns:52px repeat(3,minmax(0,1fr))}.lgCn>.pc{display:none}.lgCn>div{padding:10px 4px;font-size:13.5px}.lgDp{font-size:13px}.lgDp .pc{display:none}}';
  document.head.appendChild(s);
})();
function lgCd(x) { return x.du.baoVe + x.du.keToan + (x.du.quanLy || 0); }   // lương cố định: bảo vệ + kế toán (+ quản lý, chỉ admin)
function lgThNhan(th) { return 'T' + +th.slice(5) + '/' + th.slice(0, 4); }
function lgThLui(th, n) { var p = th.split('-'), d = new Date(+p[0], +p[1] - 1 - n, 1); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2); }
function veLg() { $('lg').innerHTML = '<p class="nho">Đang tải…</p>'; goi('luong', { th: LG_TH }).then(function (d) { if (!d || !d.cn || !d.nguoi) { $('lg').innerHTML = '<h2>Lương</h2><p class="nho">Chưa có dữ liệu lương.</p>'; return; } LG_D = d; LG_TH = d.th; lgVe(); }, function (e) { $('lg').innerHTML = '<h2>Lương</h2><p class="nho">' + esc(e.message) + '</p>'; }); }
function lgTt(t, w) { if (!t || w.tt !== 'xong') return ''; if (!t.duyet) return 'cho'; return Math.round(t.duyet.so) === Math.round(t.tong) ? 'ok' : 'doi'; }
function lgVe() {
  var d = LG_D, cns = Object.keys(d.cn), xem = LG_CN && d.cn[LG_CN] ? [LG_CN] : cns, chay = d.dangChay;
  var S = { tam: 0, du: 0, nv: 0, cd: 0, truoc: 0, cungKy: 0, ca: 0 };
  xem.forEach(function (c) { var x = d.cn[c]; S.tam += x.tam.tong; S.ca += x.tam.ca; S.nv += x.du.nv; S.cd += lgCd(x); S.du += x.du.tong; S.truoc += x.truoc.caThang + x.truoc.coDinh; S.cungKy += x.truoc.cungKy; });
  var ss = S.truoc ? (S.du - S.truoc) / S.truoc * 100 : 0, ssCk = S.cungKy ? (S.tam - S.cungKy) / S.cungKy * 100 : 0;
  var h = '<h2>Lương</h2><div class="chip locTq"><select id="lgTh" onchange="LG_TH=this.value;veLg()">' + [0, 1, 2].map(function (n) { var t = lgThLui(d.hom.slice(0, 7), n); return '<option value="' + t + '"' + (t === d.th ? ' selected' : '') + '>' + lgThNhan(t) + '</option>'; }).join('') + '</select>' +
    (cns.length > 1 ? '<select onchange="LG_CN=this.value;lgVe()"><option value="">Tất cả chi nhánh</option>' + cns.map(function (c) { return '<option' + (c === LG_CN ? ' selected' : '') + '>' + c + '</option>'; }).join('') + '</select>' : '') + '</div>';
  // 1. ba số lớn
  h += '<div class="lgSo"><div class="the"><span class="nho">' + (chay ? 'Lương NV ca tạm tính' : 'Lương NV ca cả tháng') + '</span><b>' + tien(S.tam) + '</b><small>' + S.ca + ' ca' + (chay ? ' đã chốt tới hết ' + thuNgay(d.den) + ' · cùng kỳ ' + lgThNhan(lgThLui(d.th, 1)) + ' ' + trieu(S.cungKy) + ' (' + (ssCk >= 0 ? '+' : '') + ssCk.toFixed(0) + '%)' : '') + '</small></div>' +
    '<div class="the"><span class="nho">' + (chay ? 'Dự phóng tổng lương cả tháng' : 'Tổng lương cả tháng') + '</span><b>' + trieu(chay ? S.du : S.tam + S.cd) + '</b><small>NV ca ' + trieu(chay ? S.nv : S.tam) + ' + cố định ' + trieu(S.cd) + (d.cn[xem[0]].du.quanLy != null ? ' (bảo vệ, kế toán, quản lý)' : ' (bảo vệ, kế toán)') + '</small></div>' +
    '<div class="the"><span class="nho">So ' + lgThNhan(lgThLui(d.th, 1)) + ' cả tháng</span><b class="' + (ss > 0 ? 'tang' : 'giam') + '">' + (ss >= 0 ? '+' : '') + ss.toFixed(1).replace('.', ',') + '%</b><small>' + lgThNhan(lgThLui(d.th, 1)) + ': ' + trieu(S.truoc) + '</small></div></div>';
  // 2. biểu đồ lũy kế
  if (chay) h += '<div class="the"><div class="nho">Lương NV ca lũy kế theo ngày' + (xem.length === 1 ? ' · ' + xem[0] : '') + '</div><div class="lgBd" id="lgBd"></div><div class="lgChu"><span><i style="border-color:var(--chu)"></i>' + lgThNhan(d.th) + ' đã chốt</span><span><i style="border-color:var(--chu);border-top-style:dashed"></i>Dự phóng</span><span><i style="border-color:var(--xam)"></i>' + lgThNhan(lgThLui(d.th, 1)) + '</span></div></div>';
  // 3. theo chi nhánh
  h += '<h3 style="margin:18px 0 8px">Theo chi nhánh</h3><div class="the" style="padding:14px 16px 6px"><div class="lgCn"><div class="dau l">CN</div><div class="dau">' + (chay ? 'Tạm tính' : 'NV ca') + '</div><div class="dau">' + (chay ? 'Dự phóng' : 'Tổng') + '</div><div class="dau pc">Cố định</div><div class="dau">' + lgThNhan(lgThLui(d.th, 1)) + '</div><div class="dau pc">Đã duyệt</div>';
  var maxDu = Math.max.apply(null, cns.map(function (c) { return d.cn[c].du.tong; }));
  cns.forEach(function (c) {
    var x = d.cn[c], du = chay ? x.du.tong : x.tam.tong + lgCd(x), tr = x.truoc.caThang + x.truoc.coDinh, ds = d.nguoi.filter(function (p) { return p.cn === c; }), ok = 0, tong = 0;
    ds.forEach(function (p) { d.tuan.forEach(function (w) { var k = lgTt(p.tuan[w.tu], w); if (k) { tong++; if (k === 'ok') ok++; } }); });
    h += '<div class="l"><span class="cum"><span class="cham" style="background:' + LG_MAU[c] + '"></span>' + lkKem('vc', { cn: c }, c) + '</span><div class="thanh pc" style="width:' + (du / maxDu * 100).toFixed(0) + '%"><i style="width:' + (x.tam.tong / du * 100).toFixed(1) + '%;background:' + LG_MAU[c] + '"></i></div></div>' +
      '<div>' + trieu(x.tam.tong) + '<small>' + x.tam.ca + ' ca</small></div><div>' + trieu(du) + '<small>' + (du > tr ? '+' : '') + ((du - tr) / tr * 100).toFixed(0) + '%</small></div><div class="pc">' + trieu(lgCd(x)) + '</div><div>' + trieu(tr) + '</div>' +
      '<div class="pc">' + (tong ? ok + '/' + tong + ' <small>người·tuần</small>' : '–') + '</div>';
  });
  if (cns.length > 1) { var tt = 0, tu = 0, tc = 0, tcd = 0, ttr = 0; cns.forEach(function (c) { var x = d.cn[c]; tt += x.tam.tong; tu += chay ? x.du.tong : x.tam.tong + lgCd(x); tcd += lgCd(x); ttr += x.truoc.caThang + x.truoc.coDinh; tc += x.tam.ca; });
    h += '<div class="l tong">Tổng</div><div class="tong">' + trieu(tt) + '</div><div class="tong">' + trieu(tu) + '</div><div class="tong pc">' + trieu(tcd) + '</div><div class="tong">' + trieu(ttr) + '</div><div class="tong pc"></div>'; }
  h += '</div></div>';
  // 4. tiến độ duyệt theo tuần
  var tuan = d.tuan.filter(function (w) { return w.tt !== 'sau'; });
  h += '<h3 style="margin:18px 0 8px">Duyệt lương theo tuần</h3><div class="the" style="padding:14px 16px 6px"><div class="lgDuyet" style="grid-template-columns:60px repeat(' + tuan.length + ',minmax(0,1fr))"><div class="dau l"></div>' + tuan.map(function (w) { return '<div class="dau">' + esc(w.nhan) + '</div>'; }).join('');
  cns.forEach(function (c) {
    h += '<div class="l">' + c + '</div>' + tuan.map(function (w) {
      if (w.tt === 'chay') return '<div class="nho">đang chạy</div>';
      var ok = 0, cho = 0, doi = 0; d.nguoi.forEach(function (p) { if (p.cn !== c) return; var k = lgTt(p.tuan[w.tu], w); if (k === 'ok') ok++; else if (k === 'cho') cho++; else if (k === 'doi') doi++; });
      return '<div>' + [ok ? '<span class="ok">✓ ' + ok + '</span>' : '', cho ? '<span class="cho">' + cho + ' chờ</span>' : '', doi ? '<span class="doi">' + doi + ' lương đổi</span>' : ''].filter(String).join(' · ') + '</div>';
    }).join('');
  });
  h += '</div><p class="nho" style="margin:8px 0 6px">Quản lý duyệt trên điện thoại: app NV › Quản lý › Lương. Mỗi tuần (T2→CN) duyệt từ thứ Hai tuần sau; lương đổi sau khi duyệt (thêm điều chỉnh, sửa chốt ca) hiện lại để duyệt lại.</p></div>';
  // 5. dự phóng tính thế nào
  if (chay) {
    var dong = [['Đã chốt (tạm tính)', function (x) { return x.tam.tong; }], ['Ca đã xếp lịch còn lại', function (x) { return x.du.daXep; }], ['Ca chưa xếp lịch (theo định mức)', function (x) { return x.du.chuaXep; }], ['Thưởng ước tính', function (x) { return x.du.thuongUoc; }], ['Bảo vệ', function (x) { return x.du.baoVe; }, function (x) { return x.du.bv ? x.du.bv.cach : ''; }], ['Kế toán', function (x) { return x.du.keToan; }]];
    if (d.cn[cns[0]].du.quanLy != null) dong.push(['Quản lý (Sổ thu chi)', function (x) { return x.du.quanLy; }]);
    h += '<details class="the" style="padding:14px 16px"><summary style="cursor:pointer">Dự phóng tính thế nào</summary><table class="lgDp" style="margin-top:10px"><tr><th></th>' + cns.map(function (c) { return '<th>' + c + '</th>'; }).join('') + (cns.length > 1 ? '<th>Tổng</th>' : '') + '</tr>' +
      dong.map(function (r) { var tg = 0; return '<tr><td>' + r[0] + '</td>' + cns.map(function (c) { var v = r[1](d.cn[c]); tg += v; return '<td>' + trieu(v) + (r[2] && r[2](d.cn[c]) ? '<small style="display:block;color:var(--phu);font-size:11.5px">' + esc(r[2](d.cn[c])) + '</small>' : '') + '</td>'; }).join('') + (cns.length > 1 ? '<td>' + trieu(tg) + '</td>' : '') + '</tr>'; }).join('') +
      '<tr class="t"><td>Dự phóng</td>' + cns.map(function (c) { return '<td>' + trieu(d.cn[c].du.tong) + '</td>'; }).join('') + (cns.length > 1 ? '<td>' + trieu(cns.reduce(function (s, c) { return s + d.cn[c].du.tong; }, 0)) + '</td>' : '') + '</tr></table>' +
      '<p class="nho" style="margin:10px 0 0">Ca đã xếp: lịch đã công bố (tới hết tuần sau) × số giờ ca × lương/giờ ở Bảng ca (lễ ×3). Ca chưa xếp: định mức người/ca. Thưởng ước tính: thưởng trung bình mỗi ca đã chốt tháng này × số ca còn lại. Bảo vệ: CN1 cố định tháng (lấy tháng trước); CN2 27k, CN3 30k mỗi giờ × 1,08 VAT, giờ theo lịch bảo vệ T2–T5 12h–22h, T6 12h–23h, T7–CN 10h–23h. Lương quản lý lấy từ Sổ thu chi, chỉ tài khoản admin thấy.</p></details>';
  }
  $('lg').innerHTML = h;
  if (chay) lgBieuDo(xem);
}
function lgBieuDo(xem) {
  var d = LG_D, el = $('lgBd'); if (!el) return;
  var W = el.clientWidth || 600, H = el.clientHeight || 200, L = 44, R = 8, T = 8, B = 22, n = +d.cuoi.slice(8);
  var thuc = d.cn[xem[0]].ngay.map(function (v, i) { return xem.reduce(function (s, c) { return s + (d.cn[c].ngay[i] || 0); }, 0); });
  var truoc = d.cn[xem[0]].truocNgay.map(function (v, i) { return xem.reduce(function (s, c) { return s + (d.cn[c].truocNgay[i] || 0); }, 0); });
  var duCuoi = xem.reduce(function (s, c) { return s + d.cn[c].du.nv; }, 0), maxY = Math.max(duCuoi, truoc[truoc.length - 1] || 0) * 1.05;
  var buoc = maxY > 6e7 ? 2e7 : maxY > 3e7 ? 1e7 : 5e6, x = function (i) { return L + i / (n - 1) * (W - L - R); }, y = function (v) { return T + (1 - v / maxY) * (H - T - B); };
  var duong = function (ds) { return ds.map(function (v, i) { return (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1); }).join(''); };
  var g = '';
  for (var v = 0; v <= maxY; v += buoc) g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y(v) + '" y2="' + y(v) + '" stroke="rgba(233,230,215,.08)"/><text x="' + (L - 6) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + (v / 1e6) + 'tr</text>';
  [1, 8, 15, 22, n].forEach(function (dd) { g += '<text x="' + x(dd - 1) + '" y="' + (H - 4) + '" text-anchor="middle">' + ('0' + dd).slice(-2) + '/' + d.th.slice(5) + '</text>'; });
  var i0 = thuc.length - 1;
  g += '<path d="' + duong(truoc.slice(0, n)) + '" fill="none" stroke="var(--xam)" stroke-width="1.6"/>' +
    '<path d="M' + x(i0) + ' ' + y(thuc[i0]) + 'L' + x(n - 1) + ' ' + y(duCuoi) + '" fill="none" stroke="var(--chu)" stroke-width="1.8" stroke-dasharray="5 4" opacity=".8"/>' +
    '<path d="' + duong(thuc) + '" fill="none" stroke="var(--chu)" stroke-width="2.2"/>' +
    '<circle cx="' + x(i0) + '" cy="' + y(thuc[i0]) + '" r="3.5" fill="var(--chu)"/><text x="' + (x(i0) - 6) + '" y="' + (y(thuc[i0]) - 8) + '" text-anchor="end" style="fill:var(--chu);font-weight:600">' + trieu(thuc[i0]) + '</text>' +
    '<circle cx="' + x(n - 1) + '" cy="' + y(duCuoi) + '" r="3.5" fill="none" stroke="var(--chu)" stroke-width="1.6"/><text x="' + (x(n - 1) - 6) + '" y="' + (y(duCuoi) - 8) + '" text-anchor="end" style="fill:var(--chu)">≈ ' + trieu(duCuoi) + '</text>';
  el.innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '">' + g + '</svg>';
}
