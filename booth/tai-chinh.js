// 18/12 BẢN THỬ /booth › Tài chính (CHỈ ADMIN) – Hào: "ca làm đó có đủ bù chi phí vận hành không, để điều chỉnh số nhân sự cho phù hợp nhu cầu" + "tab dòng tiền vào/ra".
// Tách khỏi tab Lương vì: quản lý xem được Lương (CN mình), còn tiền thuê, lương quản lý, dòng tiền là số riêng của chủ (Sổ thu chi).
// Hai tab con:
//   hvc "Hoà vốn ca": mỗi ca đã chốt = doanh thu − chi phí biến đổi (giấy in, bọc ảnh nilong, bọc ảnh giấy: % doanh thu)
//        − lương ca (+ thưởng) − bảo vệ trong giờ ca (CN2, CN3 theo giờ) − cố định phân bổ (chi phí cố định tháng của CN ÷ tổng giờ mở cửa tháng × giờ ca).
//        3 mức: bù đủ cả cố định (xanh) · bù lương + BV nhưng chưa bù cố định (vàng) · không bù nổi lương + BV (đỏ). Gợi ý số người theo 8 tuần.
//   dtn "Dòng tiền": tiền vào/ra theo ngày (thực tới hôm nay, dự báo tới 15 tháng sau), số dư thấp nhất, khoản sắp chi.
// Máy chủ (chưa làm): btQL 'tcHoaVon' {} / 'tcDongTien' {th} – chặn ở máy chủ nếu không phải admin. Dạng dữ liệu: booth/tai-chinh-mau.js.
/* global $, esc, goi, tien, trieu, thuNgay */
/* exported veHvc, veDtn */
var HC_D = null, HC_KY = 'tuan', HC_TU = '', HC_CN = '', HC_MO = '', DTN_D = null;
var TC_MAU = { CN1: 'var(--cn1)', CN2: 'var(--cn2)', CN3: 'var(--cn3)' };
(function () {
  var s = document.createElement('style');
  s.textContent = '.tcSo{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:16px}.tcSo .the{margin:0;padding:14px 16px}.tcSo b{display:block;font:600 26px/1.15 system-ui,sans-serif;font-variant-numeric:tabular-nums;margin:4px 0 2px}.tcSo small{color:var(--phu);font-size:12.5px;display:block}' +
    '.tcSo .am,.tcAm{color:var(--do)}.tcSo .duong,.tcDuong{color:var(--la)}.tcSeg{display:inline-flex;border:1px solid var(--vien);border-radius:999px;overflow:hidden}.tcSeg button{background:none;border:0;color:var(--phu);padding:8px 16px;font:inherit;cursor:pointer}.tcSeg button.on{background:var(--vang);color:#2A0404;font-weight:600}' +
    '.tcBa{display:flex;gap:6px;height:10px;border-radius:9px;overflow:hidden;margin-top:8px}.tcBa i{display:block;height:100%}' +
    '.tcXanh{background:rgba(111,191,126,.78)}.tcVang{background:rgba(212,169,94,.75)}.tcDo{background:rgba(240,138,126,.75)}' +
    '.tcWf{height:250px}.tcWf svg{width:100%;height:100%;overflow:visible}.tcWf text{fill:var(--phu);font:11.5px system-ui,sans-serif}' +
    '.tcBang{width:100%;display:table;border-collapse:collapse;font-variant-numeric:tabular-nums;font-size:14px}.tcBang td,.tcBang th{padding:9px 8px;border-bottom:1px solid var(--vien);text-align:right;white-space:nowrap}.tcBang th{font:400 12px system-ui,sans-serif;letter-spacing:0;text-transform:none;color:var(--phu);background:none;position:static}.tcBang td:first-child,.tcBang th:first-child{text-align:left}.tcBang tr.t td{font-weight:600;border-bottom:0}.tcBang small{display:block;color:var(--phu);font-size:11.5px}' +
    '.tcCham{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:8px}' +
    '.tcNhiet{display:grid;gap:4px;font-variant-numeric:tabular-nums}.tcNhiet .dau{font-size:12px;color:var(--phu);text-align:center;padding:2px 0 4px}.tcNhiet .ten{font-size:13px;display:flex;align-items:center;white-space:nowrap}.tcNhiet .o{border-radius:8px;padding:8px 4px;text-align:center;font-size:12.5px;line-height:1.25;cursor:pointer;border:1px solid transparent;color:#1b0705;font-weight:600;min-height:38px}.tcNhiet .o small{display:block;font-weight:400;font-size:11px;opacity:.8}.tcNhiet .o.trong{background:rgba(233,230,215,.05);color:var(--phu);cursor:default;font-weight:400}.tcNhiet .o.mo{border-color:var(--chu)}' +
    '.tcChu{display:flex;flex-wrap:wrap;gap:6px 16px;font-size:12.5px;color:var(--phu);margin-top:10px}.tcChu span{display:inline-flex;align-items:center;gap:6px}.tcChu i{display:inline-block;width:12px;height:12px;border-radius:3px}' +
    '.tcCt{margin-top:12px;padding:12px 14px;border-radius:10px;background:rgba(233,230,215,.04);border:1px solid var(--vien);font-size:13.5px}.tcCt table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}.tcCt td{padding:4px 0;border:0;text-align:right}.tcCt td:first-child{text-align:left;color:var(--phu)}.tcCt tr.t td{border-top:1px solid var(--vien);font-weight:600;padding-top:6px;color:var(--chu)}' +
    '.tcGy{display:inline-block;padding:3px 10px;border-radius:999px;font-size:12.5px;font-weight:600}.tcGy.bot{background:rgba(240,138,126,.16);color:var(--do)}.tcGy.them{background:rgba(111,191,126,.16);color:var(--la)}.tcGy.gio{background:rgba(212,169,94,.16);color:var(--vang)}.tcGy.giu{color:var(--phu);font-weight:400}' +
    '.tcHai{display:grid;grid-template-columns:1fr 1fr;gap:16px}.tcDs{display:grid;gap:10px;font-size:14px}.tcDs .h{display:flex;justify-content:space-between;gap:10px}.tcDs .h span:last-child{font-variant-numeric:tabular-nums;white-space:nowrap}.tcDs .thanh{height:6px;border-radius:9px;background:var(--lom);overflow:hidden;margin-top:4px;display:flex}.tcDs .thanh i{height:100%}' +
    '.tcDt{height:270px}.tcDt svg{width:100%;height:100%;overflow:visible}.tcDt text{fill:var(--phu);font:11px system-ui,sans-serif}' +
    '.tcSap{display:grid;grid-template-columns:auto 1fr auto;gap:0 14px;font-size:14px;font-variant-numeric:tabular-nums}.tcSap>div{padding:8px 0;border-bottom:1px solid var(--vien)}.tcSap .sNg{color:var(--phu)}.tcSap .sSo{text-align:right}' +
    '.tcKe{display:flex;align-items:flex-start;gap:10px;padding:12px 14px;border-radius:10px;border:1px solid rgba(240,138,126,.35);background:rgba(240,138,126,.07);font-size:14px;margin-bottom:16px}.tcKe b{color:var(--do)}' +
    '.tcNhiet .ngan{display:none}.tcGyDs{display:none}.tcGyDs>div{padding:10px 0;border-bottom:1px solid var(--vien)}.tcGyDs .h{display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:14px}.tcGyDs small{display:block;color:var(--phu);font-size:12.5px;margin-top:4px}.tcGyDs .tcGy{white-space:nowrap;font-size:12px}' +
    '@media (max-width:820px){.tcGyDs{display:block}.tcGyBang{display:none}.tcSo{grid-template-columns:1fr 1fr;gap:8px}.tcSo .the{padding:10px 12px}.tcSo b{font-size:21px}.tcHai{grid-template-columns:1fr}.tcWf{height:210px}.tcDt{height:220px}' +
    '.tcBang{font-size:13px}.tcBang .pc{display:none}.tcBang td,.tcBang th{padding:8px 4px;white-space:normal}.tcBang .gyNg{font-size:11.5px}.tcNhiet{gap:3px}.tcNhiet .o{padding:7px 0;font-size:11px;letter-spacing:-.02em}.tcNhiet .dai{display:none}.tcPc{display:none}.tcNhiet .ngan{display:inline}.tcNhiet .o small{display:none}.tcNhiet .ten{font-size:11.5px}.tcNhiet .tcCham{margin-right:4px;width:7px;height:7px}}';
  document.head.appendChild(s);
})();
function tcLay(lenh, a) { return window.TaiChinhMau ? Promise.resolve(window.TaiChinhMau[lenh === 'tcHoaVon' ? 'hoaVon' : 'dongTien'](a || {})) : goi(lenh, a); }
function tcCong(s, n) { var d = new Date(s + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
function tcThu(s) { return new Date(s + 'T00:00:00Z').getUTCDay(); }
function tcDm(s) { return s.slice(8, 10) + '/' + s.slice(5, 7); }
function tcKy(s) { return (s >= 0 ? '+' : '−') + trieu(Math.abs(s)); }
function tcNgan(v) { var a = Math.abs(v); return (v < 0 ? '−' : '+') + (a >= 1e6 ? (a / 1e6).toFixed(1).replace('.', ',') + 't' : Math.round(a / 1000)); }   // ô bảng nhiệt trên điện thoại: −610, +1,9t
function tcLoai(s) { var t = tcThu(s); return t === 0 || t === 6 ? 'T7-CN' : t === 5 ? 'T6' : 'T2-T5'; }

// ================= HOÀ VỐN CA =================
function veHvc() {
  $('hvc').innerHTML = '<p class="nho">Đang tải…</p>';
  tcLay('tcHoaVon', {}).then(function (d) { HC_D = d; hcTinh(d); if (!HC_TU) HC_TU = hcDsKy()[0][0]; hcVe(); }, function (e) { $('hvc').innerHTML = '<h2>Hoà vốn ca</h2><p class="nho">' + esc(e.message) + '</p>'; });
}
function hcTinh(d) {   // tính sẵn cho mỗi ca: biến đổi, phân bổ cố định (theo tháng của ca), còn lại
  var bd = d.bienDoi.reduce(function (s, x) { return s + x[1]; }, 0), gioTh = {}, cong = function (ds) { return ds.reduce(function (s, x) { return s + x[1]; }, 0); }, cdTh = {};
  Object.keys(d.coDinh).forEach(function (cn) { cdTh[cn] = cong(d.coDinh[cn]); });
  function cdCua(ym, cn) { var t = d.coDinhTh && d.coDinhTh[ym]; return t && t[cn] ? cong(t[cn]) : cdTh[cn]; }
  function gioThang(ym, cn) { if (d.gioThang && d.gioThang[ym]) return d.gioThang[ym][cn]; if (gioTh[ym]) return gioTh[ym]; var g = 0, x = ym + '-01'; while (x.slice(0, 7) === ym) { g += d.gioCa[tcLoai(x)].reduce(function (s, h) { return s + h; }, 0); x = tcCong(x, 1); } return (gioTh[ym] = g); }
  d.tiLeBd = bd; d.cdTh = cdTh; d.gioHT = function (cn) { return gioThang(d.hom.slice(0, 7), cn); };
  d.ca.forEach(function (c) {
    var ym = c.d.slice(0, 7); c.bd = Math.round(c.dt * bd); c.pb = Math.round(c.gio * cdCua(ym, c.cn) / gioThang(ym, c.cn));
    c.c1 = c.dt - c.bd - c.luong - c.thuong - c.bv; c.c2 = c.c1 - c.pb; c.tt = c.c2 >= 0 ? 'xanh' : c.c1 >= 0 ? 'vang' : 'do';
  });
}
function hcDsKy() {   // [[tu, nhãn]] – 8 tuần gần nhất hoặc 2 tháng
  var h = HC_D.hom, r = [];
  if (HC_KY === 'tuan') { var t2 = tcCong(h, -((tcThu(h) + 6) % 7)); for (var i = 0; i < 8; i++) { var tu = tcCong(t2, -7 * i), den = tcCong(tu, 6); r.push([tu, (i ? '' : 'Tuần này · ') + tcDm(tu) + ' – ' + tcDm(den)]); } }
  else { var y = +h.slice(0, 4), m = +h.slice(5, 7); for (var j = 0; j < 2; j++) { var mm = m - j, yy = y; if (mm < 1) { mm += 12; yy--; } r.push([yy + '-' + ('0' + mm).slice(-2) + '-01', 'T' + mm + '/' + yy + (j ? '' : ' (tới hôm nay)')]); } }
  return r;
}
function hcDen() { if (HC_KY === 'tuan') return tcCong(HC_TU, 6); var x = HC_TU; while (tcCong(x, 1).slice(0, 7) === HC_TU.slice(0, 7)) x = tcCong(x, 1); return x; }
function hcLoc(tu, den) { return HC_D.ca.filter(function (c) { return c.d >= tu && c.d <= den && (!HC_CN || c.cn === HC_CN); }); }
function hcCong(ds) { var S = { dt: 0, bd: 0, luong: 0, bv: 0, pb: 0, c1: 0, c2: 0, xanh: 0, vang: 0, do: 0, n: ds.length }; ds.forEach(function (c) { S.dt += c.dt; S.bd += c.bd; S.luong += c.luong + c.thuong; S.bv += c.bv; S.pb += c.pb; S.c1 += c.c1; S.c2 += c.c2; S[c.tt]++; }); return S; }
function hcKy(k) { HC_KY = k; HC_TU = hcDsKy()[0][0]; HC_MO = ''; hcVe(); }
function hcVe() {
  var d = HC_D, den = hcDen(), ds = hcLoc(HC_TU, den), S = hcCong(ds), cns = HC_CN ? [HC_CN] : Object.keys(d.coDinh);
  var h = '<h2>Hoà vốn ca</h2>' + (d.cap ? '<p class="nho" style="margin:-6px 0 10px">Số từ Sheet lúc ' + esc(d.cap) + ' · ca đã chốt tới hết hôm qua</p>' : '') + '<div class="chip locTq" style="display:flex;flex-wrap:wrap;gap:8px;align-items:center"><div class="tcSeg"><button class="' + (HC_KY === 'tuan' ? 'on' : '') + '" onclick="hcKy(\'tuan\')">Tuần</button><button class="' + (HC_KY === 'thang' ? 'on' : '') + '" onclick="hcKy(\'thang\')">Tháng</button></div>' +
    '<select onchange="HC_TU=this.value;HC_MO=\'\';hcVe()">' + hcDsKy().map(function (k) { return '<option value="' + k[0] + '"' + (k[0] === HC_TU ? ' selected' : '') + '>' + esc(k[1]) + '</option>'; }).join('') + '</select>' +
    '<select onchange="HC_CN=this.value;HC_MO=\'\';hcVe()"><option value="">Tất cả chi nhánh</option>' + Object.keys(d.coDinh).map(function (c) { return '<option' + (c === HC_CN ? ' selected' : '') + '>' + c + '</option>'; }).join('') + '</select></div>';
  // 1. bốn số lớn
  var chi = S.bd + S.luong + S.bv + S.pb, hv = (S.luong + S.bv + S.pb) / (1 - d.tiLeBd);
  h += '<div class="tcSo"><div class="the"><span class="nho">Doanh thu ' + S.n + ' ca đã chốt</span><b>' + trieu(S.dt) + '</b><small>Cần ' + trieu(hv) + ' để hoà vốn (' + Math.round(S.dt / hv * 100) + '%)</small></div>' +
    '<div class="the"><span class="nho">Chi phí phân bổ cho các ca</span><b>' + trieu(chi) + '</b><small>Lương ca ' + trieu(S.luong) + ' · cố định ' + trieu(S.pb) + '</small></div>' +
    '<div class="the"><span class="nho">Lãi sau mọi chi phí</span><b class="' + (S.c2 < 0 ? 'am' : 'duong') + '">' + tcKy(S.c2) + '</b><small>Trước cố định: ' + tcKy(S.c1) + '</small></div>' +
    '<div class="the"><span class="nho">Ca bù đủ chi phí</span><b>' + S.xanh + '<span style="font-size:16px;color:var(--phu);font-weight:400"> / ' + S.n + ' ca</span></b><small>' + S.vang + ' ca chỉ bù lương + BV · ' + S.do + ' ca lỗ cả lương</small>' +
    '<div class="tcBa">' + (S.n ? '<i class="tcXanh" style="width:' + S.xanh / S.n * 100 + '%"></i><i class="tcVang" style="width:' + S.vang / S.n * 100 + '%"></i><i class="tcDo" style="width:' + S.do / S.n * 100 + '%"></i>' : '') + '</div></div></div>';
  // 2. từ doanh thu tới lãi
  h += '<div class="the"><div class="nho">Từ doanh thu tới lãi' + (HC_CN ? ' · ' + HC_CN : ' · 3 chi nhánh') + '</div><div class="tcWf" id="hcWf"></div></div>';
  if (!HC_CN) {
    h += '<div class="the" style="padding:10px 16px 4px;overflow-x:auto"><table class="tcBang"><tr><th>CN</th><th>Doanh thu</th><th class="pc">Giấy in, bọc ảnh</th><th>Lương ca</th><th class="pc">Bảo vệ</th><th class="pc">Cố định</th><th>Lãi</th><th>Đạt hoà vốn</th></tr>';
    cns.forEach(function (cn) { var x = hcCong(ds.filter(function (c) { return c.cn === cn; })), hx = (x.luong + x.bv + x.pb) / (1 - d.tiLeBd);
      h += '<tr><td><span class="tcCham" style="background:' + TC_MAU[cn] + '"></span>' + cn + '</td><td>' + trieu(x.dt) + '</td><td class="pc">' + trieu(x.bd) + '</td><td>' + trieu(x.luong) + '</td><td class="pc">' + trieu(x.bv) + '</td><td class="pc">' + trieu(x.pb) + '</td><td class="' + (x.c2 < 0 ? 'tcAm' : 'tcDuong') + '">' + tcKy(x.c2) + '</td><td>' + Math.round(x.dt / hx * 100) + '%<small>cần ' + trieu(hx) + '</small></td></tr>'; });
    h += '</table></div>';
  }
  // 3. ca nào bù được chi phí
  h += '<h3 style="margin:18px 0 8px">Ca nào bù được chi phí</h3><div class="the">' + (HC_KY === 'tuan' ? hcNhietTuan(ds) : hcNhietThang(ds)) +
    '<div class="tcChu"><span><i class="tcXanh"></i>Bù đủ cả chi phí cố định</span><span><i class="tcVang"></i>Bù lương + bảo vệ, chưa bù cố định</span><span><i class="tcDo"></i>Không bù nổi lương + bảo vệ</span></div><div id="hcCt"></div></div>';
  // 4. gợi ý nhân sự
  h += hcGoiY();
  // 5. cách tính
  h += '<details class="the" style="padding:14px 16px"><summary style="cursor:pointer">Cách tính và chi phí cố định từng chi nhánh</summary>' + hcCachTinh() + '</details>';
  $('hvc').innerHTML = h;
  hcThac(S); if (HC_MO) hcMo(HC_MO);
}
function hcMauO(c2, c1) { return c2 >= 0 ? 'tcXanh' : c1 >= 0 ? 'tcVang' : 'tcDo'; }
function hcNhietTuan(ds) {
  var ngay = []; for (var i = 0; i < 7; i++) ngay.push(tcCong(HC_TU, i));
  var cns = HC_CN ? [HC_CN] : Object.keys(HC_D.coDinh), h = '<div class="tcNhiet" style="grid-template-columns:64px repeat(7,minmax(0,1fr))"><div></div>' + ngay.map(function (n) { return '<div class="dau">' + esc(thuNgay(n).slice(0, 2)) + '<br>' + n.slice(8) + '</div>'; }).join('');
  cns.forEach(function (cn) { ['Ca 1', 'Ca 2', 'Ca 3'].forEach(function (ca) {
    h += '<div class="ten"><span class="tcCham" style="background:' + TC_MAU[cn] + '"></span>' + (cns.length > 1 ? cn.slice(2) + '·' : '') + ca + '</div>';
    ngay.forEach(function (n) { var c = ds.filter(function (x) { return x.d === n && x.cn === cn && x.ca === ca; })[0];
      h += c ? '<div class="o ' + c.tt.replace(/^./, function (k) { return 'tc' + k.toUpperCase(); }) + '" data-k="' + n + '|' + cn + '|' + ca + '" onclick="hcMo(this.dataset.k)"><span class="dai">' + tcKy(c.c2) + '</span><span class="ngan">' + tcNgan(c.c2) + '</span><small>' + trieu(c.dt) + '</small></div>' : '<div class="o trong">·</div>'; });
  }); });
  return h + '</div><p class="nho" style="margin:8px 0 0">Số trong ô = lãi sau mọi chi phí của ca (nghìn đồng)<span class="tcPc"> · số nhỏ = doanh thu</span>. Bấm 1 ô để xem chi tiết.</p>';
}
function hcNhietThang(ds) {
  var cns = HC_CN ? [HC_CN] : Object.keys(HC_D.coDinh), L = ['T2-T5', 'T6', 'T7-CN'], h = '<div class="tcNhiet" style="grid-template-columns:64px repeat(3,minmax(0,1fr))"><div></div>' + L.map(function (l) { return '<div class="dau">' + l + '</div>'; }).join('');
  cns.forEach(function (cn) { ['Ca 1', 'Ca 2', 'Ca 3'].forEach(function (ca) {
    h += '<div class="ten"><span class="tcCham" style="background:' + TC_MAU[cn] + '"></span>' + (cns.length > 1 ? cn.slice(2) + '·' : '') + ca + '</div>';
    L.forEach(function (l) { var x = hcCong(ds.filter(function (c) { return c.cn === cn && c.ca === ca && c.loai === l; }));
      h += x.n ? '<div class="o ' + hcMauO(x.c2, x.c1) + '" data-k="' + l + '|' + cn + '|' + ca + '" onclick="hcMo(this.dataset.k)">' + tcKy(x.c2 / x.n) + ' /ca<small>' + x.xanh + ' xanh · ' + x.vang + ' vàng · ' + x.do + ' đỏ</small></div>' : '<div class="o trong">·</div>'; });
  }); });
  return h + '</div><p class="nho" style="margin:8px 0 0">Số lớn = lãi trung bình mỗi ca (sau mọi chi phí) · số nhỏ = số ca từng màu trong tháng. Bấm 1 ô để xem chi tiết.</p>';
}
function hcMo(k) {
  HC_MO = k; var p = k.split('|'), ds = HC_D.ca.filter(function (c) { return c.cn === p[1] && c.ca === p[2] && (HC_KY === 'tuan' ? c.d === p[0] : c.loai === p[0] && c.d >= HC_TU && c.d <= hcDen()); });
  [].forEach.call(document.querySelectorAll('#hvc .tcNhiet .o'), function (o) { o.classList.toggle('mo', o.dataset.k === k); });
  if (!ds.length) return; var S = hcCong(ds), n = ds.length, tb = function (v) { return n > 1 ? trieu(v / n) + '<small style="display:inline;color:var(--phu)"> /ca</small>' : tien(v); };
  var dau = HC_KY === 'tuan' ? thuNgay(p[0]) + ' · ' + p[1] + ' · ' + p[2] + ' (' + ds[0].gio + ' giờ) · ' + ds[0].nv.join(', ') : p[1] + ' · ' + p[2] + ' · ' + p[0] + ' · ' + n + ' ca, trung bình mỗi ca';
  $('hcCt').innerHTML = '<div class="tcCt"><div style="margin-bottom:6px;font-weight:600">' + esc(dau) + '</div><table class="tcCtB">' +
    [['Doanh thu', S.dt], ['Giấy in, bọc ảnh (' + (HC_D.tiLeBd * 100).toFixed(1).replace('.', ',') + '%)', -S.bd], ['Lương ca' + (S.luong > ds.reduce(function (s, c) { return s + c.luong; }, 0) ? ' (gồm thưởng)' : ''), -S.luong], ['Bảo vệ trong giờ ca', -S.bv]].map(function (r) { return '<tr><td>' + r[0] + '</td><td>' + tb(r[1]) + '</td></tr>'; }).join('') +
    '<tr class="t"><td>Còn lại sau lương + BV</td><td class="' + (S.c1 < 0 ? 'tcAm' : '') + '">' + tb(S.c1) + '</td></tr><tr><td>Chi phí cố định phân bổ</td><td>' + tb(-S.pb) + '</td></tr><tr class="t"><td>Lãi của ca</td><td class="' + (S.c2 < 0 ? 'tcAm' : 'tcDuong') + '">' + tb(S.c2) + '</td></tr></table></div>';
}
function hcThac(S) {   // biểu đồ thác: doanh thu → trừ dần → lãi
  var el = $('hcWf'); if (!el) return;
  var W = el.clientWidth || 700, H = el.clientHeight || 240, L = 44, R = 8, T = 22, B = 34;
  var nh = W < 560, buoc = [[nh ? 'DT' : 'Doanh thu', S.dt, 'tong'], [nh ? 'Giấy' : 'Giấy in, bọc ảnh', -S.bd], [nh ? 'Lương' : 'Lương ca', -S.luong], ['Bảo vệ', -S.bv], [nh ? 'Cố định' : 'Cố định phân bổ', -S.pb], ['Lãi', S.c2, 'tong']];
  var lo = Math.min(0, S.c2, S.c1), hi = S.dt, y = function (v) { return T + (hi - v) / (hi - lo || 1) * (H - T - B); }, w = (W - L - R) / buoc.length, g = '', chay = 0;
  var b5 = hi - lo > 2e8 ? 5e7 : hi - lo > 8e7 ? 2e7 : hi - lo > 3e7 ? 1e7 : 5e6;
  for (var v = Math.ceil(lo / b5) * b5; v <= hi; v += b5) g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y(v) + '" y2="' + y(v) + '" stroke="rgba(233,230,215,' + (v ? '.07' : '.3') + ')"/><text x="' + (L - 6) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + Math.round(v / 1e6) + 'tr</text>';
  buoc.forEach(function (b, i) {
    var a, z, mau; if (b[2]) { a = 0; z = b[1]; mau = i ? (b[1] < 0 ? 'var(--do)' : 'var(--la)') : 'var(--chu)'; chay = b[1]; } else { a = chay; z = chay + b[1]; chay = z; mau = 'rgba(240,138,126,.55)'; }
    var x0 = L + i * w + w * 0.18, bw = w * 0.64, y1 = y(Math.max(a, z)), y2 = y(Math.min(a, z));
    g += '<rect x="' + x0 + '" y="' + y1 + '" width="' + bw + '" height="' + Math.max(1.5, y2 - y1) + '" rx="3" fill="' + mau + '"' + (i === 0 ? ' opacity=".85"' : '') + '/>';
    if (i < buoc.length - 1) g += '<line x1="' + (x0 + bw) + '" x2="' + (x0 + w) + '" y1="' + y(chay) + '" y2="' + y(chay) + '" stroke="rgba(233,230,215,.35)" stroke-dasharray="3 3"/>';
    g += '<text x="' + (x0 + bw / 2) + '" y="' + (y1 - 6) + '" text-anchor="middle" style="fill:var(--chu);font-weight:600">' + (b[2] ? (b[1] < 0 ? '−' : '') + trieu(Math.abs(b[1])) : '−' + trieu(-b[1])) + '</text>' +
      '<text x="' + (x0 + bw / 2) + '" y="' + (H - 12) + '" text-anchor="middle">' + b[0] + '</text>';
  });
  el.innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '">' + g + '</svg>';
}
function hcGoiY() {   // gợi ý số người mỗi ca theo 8 tuần gần nhất (không theo kỳ đang xem)
  var d = HC_D, tu = tcCong(d.hom, -55), ds = d.ca.filter(function (c) { return c.d >= tu && !c.le && (!HC_CN || c.cn === HC_CN); }), nhom = {}, NGAY_TH = { 'T2-T5': 17.4, T6: 4.35, 'T7-CN': 8.7 };
  ds.forEach(function (c) { var k = c.cn + '|' + c.loai + '|' + c.ca; (nhom[k] = nhom[k] || []).push(c); });
  var dong = Object.keys(nhom).map(function (k) {
    var a = nhom[k], n = a.length, p = k.split('|'), S = hcCong(a), nv = a.reduce(function (s, c) { return s + c.nv.length; }, 0) / n, gio = a[0].gio, dm = a[0].nvDm, co = a.filter(function (c) { return c.dt > 0; }).length / n;
    var dtGioNv = S.dt / n / gio / dm, c1 = S.c1 / n, c2 = S.c2 / n, mot = gio * d.luongGio[p[0]], thang = NGAY_TH[p[1]], gy;
    if (c1 < 0 && dm > 1) gy = ['bot', 'Bớt 1 người', dm + ' → ' + (dm - 1), -mot * thang];
    else if (c1 < 0) gy = ['gio', 'Mở muộn / gộp ca', '', 0];
    else if (dtGioNv > d.nguong.them) gy = ['them', 'Thêm 1 người', dm + ' → ' + (dm + 1), mot * thang];
    else gy = ['giu', c2 < 0 ? 'Giữ (chưa bù cố định)' : 'Giữ', '', 0];
    return { cn: p[0], loai: p[1], ca: p[2], n: n, nv: nv, dm: dm, dt: S.dt / n, dtGioNv: dtGioNv, c1: c1, c2: c2, co: co, gy: gy };
  });
  var thu = { bot: 0, them: 1, gio: 2, giu: 3 };
  dong.sort(function (a, b) { return thu[a.gy[0]] - thu[b.gy[0]] || a.c1 - b.c1; });
  var tk = dong.reduce(function (s, r) { return s + (r.gy[3] < 0 ? -r.gy[3] : 0); }, 0), them = dong.reduce(function (s, r) { return s + (r.gy[3] > 0 ? r.gy[3] : 0); }, 0);
  var h = '<h3 style="margin:18px 0 8px">Gợi ý số người mỗi ca · 8 tuần gần nhất</h3><div class="the" style="padding:12px 16px 6px">' +
    '<p style="margin:2px 0 10px;font-size:14px">Làm theo gợi ý: lương ca <b class="tcDuong">giảm ~' + trieu(tk) + '/tháng</b>' + (them ? ', thêm người ở ca đông <b>~' + trieu(them) + '/tháng</b>' : '') + '. Đây là gợi ý theo số liệu, quản lý vẫn quyết khi xếp lịch.</p><div class="tcGyDs">' + dong.map(function (r) { return '<div><div class="h"><span><span class="tcCham" style="background:' + TC_MAU[r.cn] + '"></span>' + r.cn + ' · ' + r.loai + ' · ' + r.ca + '</span><span class="tcGy ' + r.gy[0] + '">' + r.gy[1] + (r.gy[2] ? ' (' + r.gy[2] + ')' : '') + '</span></div><small>' + r.dm + ' người · DT ' + trieu(r.dt) + '/ca · sau lương + BV <span class="' + (r.c1 < 0 ? 'tcAm' : '') + '">' + tcKy(r.c1) + '</span>' + (r.gy[3] ? ' · ' + (r.gy[3] < 0 ? 'tiết kiệm ' : 'chi thêm ') + trieu(Math.abs(r.gy[3])) + '/tháng' : '') + '</small></div>'; }).join('') + '</div><div class="tcGyBang" style="overflow-x:auto"><table class="tcBang"><tr><th>Ca</th><th>Người/ca</th><th>DT TB/ca</th><th class="pc">DT/giờ/người</th><th class="pc">Ngày có khách</th><th>Sau lương + BV</th><th class="pc">Sau cố định</th><th>Gợi ý</th></tr>';
  dong.forEach(function (r) {
    h += '<tr><td><span class="tcCham" style="background:' + TC_MAU[r.cn] + '"></span>' + r.cn + ' · ' + r.loai + ' · ' + r.ca + '</td><td>' + r.dm + '</td><td>' + trieu(r.dt) + '</td><td class="pc">' + trieu(r.dtGioNv) + '</td><td class="pc">' + Math.round(r.co * 100) + '%</td>' +
      '<td class="' + (r.c1 < 0 ? 'tcAm' : '') + '">' + tcKy(r.c1) + '</td><td class="pc ' + (r.c2 < 0 ? 'tcAm' : 'tcDuong') + '">' + tcKy(r.c2) + '</td><td><span class="tcGy ' + r.gy[0] + '">' + r.gy[1] + (r.gy[2] ? ' (' + r.gy[2] + ')' : '') + '</span>' + (r.gy[3] ? '<small>' + (r.gy[3] < 0 ? 'tiết kiệm ' : 'chi thêm ') + trieu(Math.abs(r.gy[3])) + '/tháng</small>' : '') + '</td></tr>';
  });
  return h + '</table></div><p class="nho" style="margin:8px 0 6px">Bớt 1 người: ca có từ 2 người mà doanh thu không trả nổi lương + bảo vệ. Thêm 1 người: doanh thu mỗi giờ mỗi người trên ' + trieu(d.nguong.them) + ' (khách đông, 1 người khó phục vụ kịp). Số liệu 8 tuần, không tính ngày lễ.</p></div>';
}
function hcCachTinh() {
  var d = HC_D, cns = Object.keys(d.coDinh), ten = [];
  cns.forEach(function (c) { d.coDinh[c].forEach(function (x) { if (ten.indexOf(x[0]) < 0) ten.push(x[0]); }); });
  var h = '<p class="nho" style="margin:10px 0">Lãi của ca = doanh thu − chi phí biến đổi (' + d.bienDoi.map(function (x) { return x[0].toLowerCase() + ' ' + (x[1] * 100).toFixed(1).replace('.', ',') + '%'; }).join(', ') + ' doanh thu) − lương ca và thưởng − bảo vệ trong giờ ca (CN2, CN3 theo giờ) − chi phí cố định phân bổ. Phân bổ = chi phí cố định tháng của chi nhánh ÷ tổng giờ mở cửa trong tháng × số giờ của ca.</p>' +
    '<div style="overflow-x:auto"><table class="tcBang"><tr><th>Chi phí cố định / tháng</th>' + cns.map(function (c) { return '<th>' + c + '</th>'; }).join('') + '</tr>';
  ten.forEach(function (t) { h += '<tr><td style="white-space:normal">' + esc(t) + '</td>' + cns.map(function (c) { var x = d.coDinh[c].filter(function (r) { return r[0] === t; })[0]; return '<td>' + (x ? trieu(x[1]) : '–') + '</td>'; }).join('') + '</tr>'; });
  h += '<tr class="t"><td>Cộng</td>' + cns.map(function (c) { return '<td>' + trieu(d.cdTh[c]) + '</td>'; }).join('') + '</tr><tr><td>Phân bổ mỗi giờ mở cửa</td>' + cns.map(function (c) { return '<td>' + trieu(d.cdTh[c] / d.gioHT(c)) + '</td>'; }).join('') + '</tr></table></div>' +
    '<p class="nho" style="margin:10px 0 0">Nguồn: tiền thuê, điện nước, bảo hiểm, vận hành từ Sổ thu chi (tab Dòng tiền, trung bình 12 tháng); lương quản lý từ Lương MB; kế toán, bảo vệ từ Lương cố định. Tỷ lệ giấy in, bọc ảnh sửa ở cấu hình (một chỗ, dùng chung với Sổ thu chi).</p>';
  return h;
}

// ================= DÒNG TIỀN =================
function veDtn() {
  $('dtn').innerHTML = '<p class="nho">Đang tải…</p>';
  tcLay('tcDongTien', {}).then(function (d) { DTN_D = d; dtnVe(); }, function (e) { $('dtn').innerHTML = '<h2>Dòng tiền</h2><p class="nho">' + esc(e.message) + '</p>'; });
}
function dtnVe() {
  var d = DTN_D, th = d.ngay.filter(function (n) { return n.d.slice(0, 7) === d.th; }), thuc = th.filter(function (n) { return n.thuc; });
  var cg = function (ds, k) { return ds.reduce(function (s, n) { return s + n[k]; }, 0); };
  var vT = cg(thuc, 'tv'), rT = cg(thuc, 'tr'), vC = cg(th, 'tv'), rC = cg(th, 'tr'), cuoi = th[th.length - 1].du, nay = thuc[thuc.length - 1].du;
  var thap = d.ngay.filter(function (n) { return !n.thuc; }).reduce(function (m, n) { return !m || n.du < m.du ? n : m; }, null);
  var h = '<h2>Dòng tiền</h2><div class="chip locTq"><select><option>T' + +d.th.slice(5) + '/' + d.th.slice(0, 4) + '</option></select></div>';
  if (thap && thap.du < 3e7) h += '<div class="tcKe"><span>⚠</span><div>Số dư dự báo xuống <b>' + trieu(thap.du) + '</b> ngày ' + thuNgay(thap.d) + ' (trả lương, bảo vệ, thuê đầu tháng). Cần chuẩn bị thêm khoảng <b>' + trieu(Math.max(0, 3e7 - thap.du)) + '</b> để giữ đệm 30tr.</div></div>';
  h += '<div class="tcSo"><div class="the"><span class="nho">Tiền vào tới hôm nay</span><b class="duong">' + trieu(vT) + '</b><small>Dự báo cả tháng ' + trieu(vC) + '</small></div>' +
    '<div class="the"><span class="nho">Tiền ra tới hôm nay</span><b class="am">' + trieu(rT) + '</b><small>Dự báo cả tháng ' + trieu(rC) + '</small></div>' +
    '<div class="the"><span class="nho">Dòng tiền ròng tháng</span><b class="' + (vT - rT < 0 ? 'am' : 'duong') + '">' + tcKy(vT - rT) + '</b><small>Dự báo cả tháng ' + tcKy(vC - rC) + '</small></div>' +
    '<div class="the"><span class="nho">Số dư hôm nay</span><b>' + trieu(nay) + '</b><small>Cuối tháng ≈ ' + trieu(cuoi) + ' · đầu tháng ' + trieu(d.dauKy) + '</small></div></div>';
  h += '<div class="the"><div class="nho">Tiền vào, tiền ra mỗi ngày và số dư · thực tới hôm nay, nét đứt là dự báo tới ' + tcDm(d.ngay[d.ngay.length - 1].d) + '</div><div class="tcDt" id="dtnBd"></div>' +
    '<div class="tcChu"><span><i style="background:rgba(111,191,126,.75)"></i>Tiền vào</span><span><i style="background:rgba(240,138,126,.75)"></i>Tiền ra</span><span><i style="background:none;border-top:2px solid var(--vang);height:0;border-radius:0;width:16px"></i>Số dư</span></div></div>';
  // nguồn vào / khoản ra
  var nhom = function (ds, loai) { var o = {}; ds.forEach(function (n) { Object.keys(n[loai]).forEach(function (k) { o[k] = (o[k] || 0) + n[loai][k]; }); }); return o; };
  var cot = function (tieu, thucO, caO, ten, mau) {
    var ks = Object.keys(caO).sort(function (a, b) { return caO[b] - caO[a]; }), mx = caO[ks[0]] || 1;
    return '<div class="the"><div class="nho" style="margin-bottom:10px">' + tieu + '</div><div class="tcDs">' + ks.map(function (k) { var a = thucO[k] || 0, c = caO[k];
      return '<div><div class="h"><span>' + esc(ten[k] || k) + '</span><span>' + trieu(a) + (c > a ? ' <span style="color:var(--phu)">/ ' + trieu(c) + '</span>' : '') + '</span></div><div class="thanh"><i style="width:' + (a / mx * 100) + '%;background:' + mau + '"></i><i style="width:' + ((c - a) / mx * 100) + '%;background:' + mau + ';opacity:.3"></i></div></div>'; }).join('') +
      '</div><p class="nho" style="margin:10px 0 0">Đậm: đã có · nhạt: dự báo tới cuối tháng</p></div>';
  };
  h += '<div class="tcHai">' + cot('Tiền vào theo nguồn', nhom(thuc, 'vao'), nhom(th, 'vao'), d.tenVao, 'var(--la)') + cot('Tiền ra theo khoản', nhom(thuc, 'ra'), nhom(th, 'ra'), d.tenRa, 'var(--do)') + '</div>';
  // sắp chi + khoản lớn đã có
  var lon = []; thuc.forEach(function (n) { n.ghi.forEach(function (g) { if (g[2] >= 1e6) lon.push([n.d, g]); }); });
  h += '<div class="tcHai"><div class="the"><div class="nho" style="margin-bottom:6px">Sắp chi (lệnh chi lớn)</div><div class="tcSap">' + d.sap.map(function (s) { return '<div class="sNg">' + tcDm(s.d) + '</div><div>' + esc(s.ten) + '</div><div class="sSo">' + trieu(s.so) + '</div>'; }).join('') + '</div></div>' +
    '<div class="the"><div class="nho" style="margin-bottom:6px">Khoản lớn tháng này</div><div class="tcSap">' + lon.reverse().map(function (x) { return '<div class="sNg">' + tcDm(x[0]) + '</div><div>' + esc(x[1][1]) + '</div><div class="sSo ' + (x[1][0] === '+' ? 'tcDuong' : '') + '">' + x[1][0].replace('-', '−') + trieu(x[1][2]) + '</div>'; }).join('') + '</div></div></div>';
  if (d.tm) h += '<div class="the"><div class="nho" style="margin-bottom:8px">Tiền mặt tháng này (không nằm trong số dư MB)</div><div class="tcSo" style="margin:0"><div><span class="nho">Thu tiền mặt</span><b style="font-size:20px">' + trieu(d.tm.thu) + '</b></div><div><span class="nho">Chi từ két</span><b style="font-size:20px">' + trieu(d.tm.chi) + '</b></div><div><span class="nho">Phong bì chưa nhận</span><b style="font-size:20px">' + trieu(d.tm.phongBi) + '</b></div><div><span class="nho">Khách chuyển khoản</span><b style="font-size:20px">' + Math.round((d.tyCK || 0) * 100) + '%</b><small>doanh thu</small></div></div></div>';
  h += '<p class="nho">' + (d.neo ? 'Số dư = tài khoản MB công ty, neo ở số dư anh nhập ở Sổ thu chi (' + trieu(d.neo.so) + ' cuối ngày ' + tcDm(d.neo.ngay) + ', tab Dự báo tháng) rồi cộng trừ dòng tiền trước, sau ngày đó. ' : 'Số dư = tài khoản MB công ty + tiền mặt két + phong bì chưa nhận. ') +
    'Tiền vào: chuyển khoản theo chốt ca, dòng MB công ty ở Sổ giao dịch. Tiền ra: Sổ giao dịch, lệnh chi lớn (tab Dòng tiền). Dự báo: doanh thu trung bình 8 tuần theo thứ, giấy in và bọc ảnh theo % doanh thu, vận hành dàn đều, tháng sau lương và bảo vệ lấy theo dự phóng tab Lương.' + (d.cap ? ' Số từ Sheet lúc ' + esc(d.cap) + '.' : '') + '</p>';
  $('dtn').innerHTML = h; dtnBieuDo();
}
function dtnBieuDo() {
  var d = DTN_D, el = $('dtnBd'); if (!el) return;
  var W = el.clientWidth || 700, H = el.clientHeight || 260, L = 48, R = 10, T = 12, B = 22, n = d.ngay.length;
  var mxB = Math.max.apply(null, d.ngay.map(function (x) { return Math.max(x.tv, x.tr); })), du = d.ngay.map(function (x) { return x.du; }), mxD = Math.max.apply(null, du), mnD = Math.min(0, Math.min.apply(null, du));
  var hi = Math.max(mxB, mxD), lo = Math.min(-mxB, mnD), y = function (v) { return T + (hi - v) / (hi - lo) * (H - T - B); }, w = (W - L - R) / n, x = function (i) { return L + i * w + w / 2; }, g = '';
  var bc = hi - lo > 3e8 ? 1e8 : 5e7;
  for (var v = Math.ceil(lo / bc) * bc; v <= hi; v += bc) g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y(v) + '" y2="' + y(v) + '" stroke="rgba(233,230,215,' + (v ? '.07' : '.3') + ')"/><text x="' + (L - 6) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + Math.round(v / 1e6) + 'tr</text>';
  var iH = -1; d.ngay.forEach(function (q, i) { if (q.thuc) iH = i; var op = q.thuc ? 1 : 0.35, bw = Math.max(1.5, w * 0.62);
    g += '<rect x="' + (x(i) - bw / 2) + '" y="' + y(q.tv) + '" width="' + bw + '" height="' + (y(0) - y(q.tv)) + '" fill="rgba(111,191,126,.75)" opacity="' + op + '"/><rect x="' + (x(i) - bw / 2) + '" y="' + y(0) + '" width="' + bw + '" height="' + (y(-q.tr) - y(0)) + '" fill="rgba(240,138,126,.75)" opacity="' + op + '"/>';
    if (q.d.slice(8) === '01' || q.d.slice(8) === '15') g += '<text x="' + x(i) + '" y="' + (H - 4) + '" text-anchor="middle">' + tcDm(q.d) + '</text>'; });
  var p = function (a, b) { return d.ngay.slice(a, b + 1).map(function (q, k) { return (k ? 'L' : 'M') + x(a + k).toFixed(1) + ' ' + y(q.du).toFixed(1); }).join(''); };
  g += '<path d="' + p(0, iH) + '" fill="none" stroke="var(--vang)" stroke-width="2.2"/><path d="' + p(iH, n - 1) + '" fill="none" stroke="var(--vang)" stroke-width="1.8" stroke-dasharray="5 4"/>';
  g += '<line x1="' + x(iH) + '" x2="' + x(iH) + '" y1="' + T + '" y2="' + (H - B) + '" stroke="rgba(233,230,215,.25)" stroke-dasharray="2 3"/><text x="' + (x(iH) + 4) + '" y="' + (T + 10) + '">hôm nay</text>';
  var iT = iH + 1; for (var k = iH + 1; k < n; k++) if (d.ngay[k].du < d.ngay[iT].du) iT = k;
  if (iT < n) g += '<circle cx="' + x(iT) + '" cy="' + y(d.ngay[iT].du) + '" r="4" fill="var(--do)"/><text x="' + (x(iT) > W * 0.6 ? x(iT) - 6 : x(iT) + 6) + '" y="' + (y(d.ngay[iT].du) + 16) + '"' + (x(iT) > W * 0.6 ? ' text-anchor="end"' : '') + ' style="fill:var(--do);font-weight:600">thấp nhất ' + trieu(d.ngay[iT].du) + ' · ' + tcDm(d.ngay[iT].d) + '</text>';
  g += '<circle cx="' + x(iH) + '" cy="' + y(d.ngay[iH].du) + '" r="3.5" fill="var(--vang)"/><text x="' + (x(iH) - 6) + '" y="' + (y(d.ngay[iH].du) - 8) + '" text-anchor="end" style="fill:var(--chu);font-weight:600">' + trieu(d.ngay[iH].du) + '</text>';
  el.innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '">' + g + '</svg>';
}
