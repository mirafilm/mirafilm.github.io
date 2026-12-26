// 18/12 BẢN THỬ /booth › Tài chính (CHỈ ADMIN) – Hào: "ca làm đó có đủ bù chi phí vận hành không, để điều chỉnh số nhân sự cho phù hợp nhu cầu" + "tab dòng tiền vào/ra".
// Tách khỏi tab Lương vì: quản lý xem được Lương (CN mình), còn tiền thuê, lương quản lý, dòng tiền là số riêng của chủ (Sổ thu chi).
// Hai tab con:
//   hvc "Hoà vốn ca": mỗi ca đã chốt = doanh thu − chi phí biến đổi (giấy in, bọc ảnh nilong, bọc ảnh giấy: % doanh thu)
//        − lương ca (+ thưởng) − bảo vệ trong giờ ca (CN2, CN3 theo giờ) − cố định phân bổ (chi phí cố định tháng của CN ÷ tổng giờ mở cửa tháng × giờ ca).
//        3 mức: bù đủ cả cố định (xanh) · bù lương + BV nhưng chưa bù cố định (vàng) · không bù nổi lương + BV (đỏ). Gợi ý số người theo 8 tuần.
//   dtn "Dòng tiền": tiền vào/ra theo ngày (thực tới hôm nay, dự báo tới 15 tháng sau), số dư thấp nhất, khoản sắp chi.
// Máy chủ (chưa làm): btQL 'tcHoaVon' {} / 'tcDongTien' {th} – chặn ở máy chủ nếu không phải admin. Dạng dữ liệu: booth/tai-chinh-mau.js.
/* global lkKem, $, esc, goi, tien, trieu, thuNgay, mucGon, DT_HEP, mbThe, pbThe, pbTom */
/* exported veHvc, veDtn */
var HC_D = null, HC_KY = 'tuan', HC_TU = '', HC_CN = '', HC_MO = '', DTN_D = null;
var TC_MAU = { CN1: 'var(--cn1)', CN2: 'var(--cn2)', CN3: 'var(--cn3)' };
(function () {
  var s = document.createElement('style');
  s.textContent = '.tcLoc{display:flex;gap:8px;align-items:center;margin-bottom:12px}.tcLoc .tcSeg{flex:none}.tcLoc select{min-width:0;flex:0 1 auto;margin:0;width:auto}' +
    '.tcSo{display:grid;grid-template-columns:repeat(3,1fr);gap:0;padding:12px 4px;margin-bottom:12px}.tcSo>div{padding:0 14px;border-left:1px solid var(--vien);min-width:0}.tcSo>div:first-child{border-left:0}.tcSo span{font-size:12.5px;color:var(--phu)}.tcSo b{display:block;font:600 24px/1.2 system-ui,sans-serif;font-variant-numeric:tabular-nums;margin:2px 0;white-space:nowrap}.tcSo b em{font-style:normal;font-size:15px;color:var(--phu);font-weight:400}.tcSo small{color:var(--phu);font-size:12px;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.tcTieu{font-weight:600;margin-bottom:8px}.tcTieu span{font-weight:400;font-size:12.5px;color:var(--phu);margin-left:6px}.tcCuon{overflow-x:auto}' +
    '.tcLlB{max-width:720px}.tcLlB td,.tcLlB th{padding:5px 8px}.tcLlB tr.dt td,.tcLlB tr.nh td,.tcLlB tr.tg td{font-weight:600}.tcLlB tr.nh td{padding-top:12px;border-bottom:0}.tcLlB tr.con td{color:var(--phu);font-size:13px;border-bottom:0;padding-top:3px;padding-bottom:3px}.tcLlB tr.con td:first-child{padding-left:16px}.tcLlB tr.tg td{border-top:1px solid var(--vien);padding-top:10px}.tcLlB tr.ln td{font-size:16px;border-bottom:0}.tcLlB tr.hv td{color:var(--phu);font-size:12.5px;border-bottom:0}.tcLlB td:last-child,.tcLlB th:last-child{padding-right:2px}.tcLlB td:first-child{white-space:nowrap}' +
    '.tcGyTong{margin:0 0 6px;font-size:14px}.tcGyD{display:grid;grid-template-columns:1fr auto;gap:2px 8px;align-items:center;padding:8px 0;border-bottom:1px solid var(--vien);font-size:14px}.tcGyD small{color:var(--phu);font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.tcGyD .tcGyS{text-align:right;font-weight:600;color:var(--chu)}.tcGyT{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.tcGiu summary,.tcCach summary{cursor:pointer;color:var(--phu);font-size:13.5px;padding:8px 0}.tcCach{padding:12px 16px}.tcCach summary{padding:0;color:var(--chu)}' +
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
    '.tcNhiet .ngan{display:none}.tcGy{white-space:nowrap;font-size:12px;padding:2px 9px}' +
    '@media (max-width:820px){.tcSo{padding:10px 0;grid-template-columns:1.25fr 1fr .8fr}.tcSo>div{padding:0 8px}.tcSo b{font-size:19px}.tcSo span,.tcSo small{font-size:11.5px}.tcLoc{gap:6px}.tcLoc .tcSeg button{padding:7px 11px}.tcLoc select{font-size:14px;padding-left:8px;padding-right:22px}.tcLlB{table-layout:fixed}.tcLlB td,.tcLlB th{padding:4px 1px;white-space:nowrap;font-size:12px;letter-spacing:-.02em;overflow:hidden;text-overflow:ellipsis}.tcLlB td:first-child,.tcLlB th:first-child{width:26%}.tcLlB tr.con td{font-size:11px}.tcLlB tr.ln td{font-size:13px}.tcLl{padding-left:10px;padding-right:10px}.tcLl .tcCuon{overflow:visible}.tcLlB tr.con td:first-child{padding-left:8px}.tcLlB .tcCham{display:none}.tcTieu span{display:block;margin:2px 0 0}.tcHai{grid-template-columns:1fr}.tcWf{height:210px}.tcDt{height:220px}' +
    '.tcBang{font-size:13px}.tcBang .pc{display:none}.tcBang td,.tcBang th{padding:8px 4px;white-space:normal}.tcBang .gyNg{font-size:11.5px}.tcNhiet{gap:3px}.tcNhiet .o{padding:7px 0;font-size:11px;letter-spacing:-.02em}.tcNhiet .dai{display:none}.tcPc{display:none}.tcNhiet .ngan{display:inline}.tcNhiet .o small{display:none}.tcNhiet .ten{font-size:11.5px}.tcNhiet .tcCham{margin-right:4px;width:7px;height:7px}}';
  document.head.appendChild(s);
})();
function tcLay(lenh, a) { return window.TaiChinhMau ? Promise.resolve(window.TaiChinhMau[{ tcHoaVon: 'hoaVon', tcDongTien: 'dongTien' }[lenh] || lenh](a || {})) : goi(lenh, a); }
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
  d.gioTh = gioThang; d.cdDs = function (ym, cn) { var t = d.coDinhTh && d.coDinhTh[ym]; return t && t[cn] ? t[cn] : d.coDinh[cn]; };
  function mot(c) {
    var ym = c.d.slice(0, 7); c.bd = Math.round(c.dt * bd); c.pb = Math.round(c.gio * cdCua(ym, c.cn) / gioThang(ym, c.cn));
    c.c1 = c.dt - c.bd - c.luong - c.thuong - c.bv; c.c2 = c.c1 - c.pb; c.tt = c.c2 >= 0 ? 'xanh' : c.c1 >= 0 ? 'vang' : 'do';
  }
  d.ca.forEach(mot);
  // 19/12 Dự phóng tháng: ngày còn lại của tháng = trung bình 8 tuần cùng CN · loại ngày · ca (doanh thu, lương, thưởng, bảo vệ)
  var tu8 = tcCong(d.hom, -56), mau = {}; d.duBao = [];
  d.ca.forEach(function (c) { if (c.d >= tu8 && !c.le) { var k = c.cn + '|' + c.loai + '|' + c.ca; (mau[k] = mau[k] || []).push(c); } });
  for (var x = d.hom; x.slice(0, 7) === d.hom.slice(0, 7); x = tcCong(x, 1)) {
    Object.keys(d.coDinh).forEach(function (cn) { ['Ca 1', 'Ca 2', 'Ca 3'].forEach(function (ca) {
      var a = mau[cn + '|' + tcLoai(x) + '|' + ca]; if (!a) return;
      var tb = function (k) { return Math.round(a.reduce(function (s, c) { return s + c[k]; }, 0) / a.length); };
      var c = { d: x, cn: cn, ca: ca, loai: tcLoai(x), gio: a[a.length - 1].gio, nv: [], nvDm: a[a.length - 1].nvDm, dt: tb('dt'), luong: tb('luong'), thuong: tb('thuong'), bv: tb('bv'), du: true };
      mot(c); d.duBao.push(c);
    }); });
  }
}
function hcDsKy() {   // [[tu, nhãn]] – 8 tuần gần nhất hoặc 2 tháng
  var h = HC_D.hom, r = [];
  if (HC_KY === 'dp') r.push([h.slice(0, 8) + '01', 'T' + +h.slice(5, 7) + '/' + h.slice(0, 4) + ' cả tháng']);
  else if (HC_KY === 'tuan') { var t2 = tcCong(h, -((tcThu(h) + 6) % 7)); for (var i = 0; i < 8; i++) { var tu = tcCong(t2, -7 * i), den = tcCong(tu, 6); r.push([tu, (i ? '' : 'Tuần này · ') + tcDm(tu) + ' – ' + tcDm(den)]); } }
  else { var y = +h.slice(0, 4), m = +h.slice(5, 7); for (var j = 0; j < 2; j++) { var mm = m - j, yy = y; if (mm < 1) { mm += 12; yy--; } r.push([yy + '-' + ('0' + mm).slice(-2) + '-01', 'T' + mm + '/' + yy + (j ? '' : ' (tới hôm nay)')]); } }
  return r;
}
function hcDen() { if (HC_KY === 'tuan') return tcCong(HC_TU, 6); var x = HC_TU; while (tcCong(x, 1).slice(0, 7) === HC_TU.slice(0, 7)) x = tcCong(x, 1); return x; }
function hcLoc(tu, den) { return (HC_KY === 'dp' ? HC_D.ca.concat(HC_D.duBao) : HC_D.ca).filter(function (c) { return c.d >= tu && c.d <= den && (!HC_CN || c.cn === HC_CN); }); }
function hcCong(ds) { var S = { dt: 0, bd: 0, luong: 0, bv: 0, pb: 0, c1: 0, c2: 0, xanh: 0, vang: 0, do: 0, n: ds.length }; ds.forEach(function (c) { S.dt += c.dt; S.bd += c.bd; S.luong += c.luong + c.thuong; S.bv += c.bv; S.pb += c.pb; S.c1 += c.c1; S.c2 += c.c2; S[c.tt]++; }); return S; }
function hcKy(k) { HC_KY = k; HC_TU = hcDsKy()[0][0]; HC_MO = ''; hcVe(); }
function hcVe() {
  var d = HC_D, den = hcDen(), ds = hcLoc(HC_TU, den), S = hcCong(ds), cns = HC_CN ? [HC_CN] : Object.keys(d.coDinh);
  var h = '<h2>Hoà vốn ca</h2>' + (d.cap ? '<p class="nho" style="margin:-6px 0 10px">Cập nhật ' + esc(d.cap) + ' · ca chốt tới hôm qua</p>' : '') + '<div class="tcLoc"><div class="tcSeg"><button class="' + (HC_KY === 'tuan' ? 'on' : '') + '" onclick="hcKy(\'tuan\')">Tuần</button><button class="' + (HC_KY === 'thang' ? 'on' : '') + '" onclick="hcKy(\'thang\')">Tháng</button><button class="' + (HC_KY === 'dp' ? 'on' : '') + '" onclick="hcKy(\'dp\')">Dự phóng</button></div>' +
    (HC_KY === 'dp' ? '' : '<select onchange="HC_TU=this.value;HC_MO=\'\';hcVe()">' + hcDsKy().map(function (k) { return '<option value="' + k[0] + '"' + (k[0] === HC_TU ? ' selected' : '') + '>' + esc(k[1].replace('Tuần này · ', '').replace(' (tới hôm nay)', '')) + '</option>'; }).join('') + '</select>') +
    '<select onchange="HC_CN=this.value;HC_MO=\'\';hcVe()"><option value="">3 CN</option>' + Object.keys(d.coDinh).map(function (c) { return '<option' + (c === HC_CN ? ' selected' : '') + '>' + c + '</option>'; }).join('') + '</select></div>';
  // 1. ba số chính (một hàng)
  var hv = (S.luong + S.bv + S.pb) / (1 - d.tiLeBd);
  h += '<div class="the tcSo"><div><span>' + (HC_KY === 'dp' ? 'Lãi dự phóng' : 'Lãi kỳ này') + '</span><b class="' + (S.c2 < 0 ? 'tcAm' : 'tcDuong') + '">' + tcKy(S.c2) + '</b><small>trước cố định ' + tcKy(S.c1) + '</small></div>' +
    '<div><span>Doanh thu</span><b>' + trieu(S.dt) + '</b><small>cần ' + trieu(hv) + ' · ' + (hv ? Math.round(S.dt / hv * 100) : 0) + '%</small></div>' +
    '<div><span>Ca bù đủ</span><b>' + S.xanh + '<em>/' + S.n + '</em></b><div class="tcBa">' + (S.n ? '<i class="tcXanh" style="width:' + S.xanh / S.n * 100 + '%"></i><i class="tcVang" style="width:' + S.vang / S.n * 100 + '%"></i><i class="tcDo" style="width:' + S.do / S.n * 100 + '%"></i>' : '') + '</div></div></div>';
  // 2. lãi lỗ kiểu BCTC
  h += hcLaiLo(ds, cns, den);
  // 3. ca nào bù được chi phí
  h += '<div class="the"><div class="tcTieu">Ca nào bù được chi phí <span>' + (HC_KY === 'tuan' ? 'số = lãi của ca sau mọi chi phí, nghìn đ' : 'số = lãi TB mỗi ca, nhỏ = số ca từng màu') + ' · bấm ô xem chi tiết</span></div>' + (HC_KY === 'tuan' ? hcNhietTuan(ds) : hcNhietThang(HC_KY === 'dp' ? ds.filter(function (c) { return !c.du; }) : ds)) +
    '<div class="tcChu"><span><i class="tcXanh"></i>Bù đủ</span><span><i class="tcVang"></i>Chỉ bù lương + BV</span><span><i class="tcDo"></i>Lỗ cả lương</span></div><div id="hcCt"></div></div>';
  // 4. gợi ý nhân sự
  h += hcGoiY();
  // 5. cách tính
  h += '<details class="the tcCach"><summary>Cách tính</summary>' + hcCachTinh() + '</details>';
  $('hvc').innerHTML = h;
  // 24/12: điện thoại giữ 3 số chính, phần còn lại thành 4 dòng (muc-gon.js). Bấm sang tuần khác thì mục đang mở vẫn mở
  var the = [].slice.call($('hvc').querySelectorAll(':scope > .the')).slice(1), ln = [].filter.call(the[0].querySelectorAll('tr'), function (r) { return /^Lợi nhuận/.test(r.textContent.trim()) })[0], gt = the[2].querySelector('.tcGyTong');
  mucGon('hvc', [
    { k: 'll', ten: 'Lãi lỗ theo chi nhánh', el: [the[0]], tom: function () { return { chu: ln ? cns.map(function (c, i) { return c + ' ' + ln.cells[i + 1].textContent.trim() }).join(' | ') : '' } } },
    { k: 'ca', ten: 'Ca nào bù được chi phí', el: [the[1]], tom: function () { return { chu: S.xanh + ' ca bù đủ | ' + S.do + ' ca lỗ cả lương' } } },
    { k: 'ng', ten: 'Gợi ý số người mỗi ca', el: [the[2]], tom: function () { return { chu: gt ? gt.textContent.replace(' · ', ' | ') : '' } } },
    { k: 'ct', ten: 'Cách tính', el: [the[3]], tom: function () { return { chu: 'Công thức và nguồn số' } } }], { chiHep: true });
  if (DT_HEP.matches) the[3].open = true;
  if (HC_MO) hcMo(HC_MO);
}
function tcTen(t) { return t.replace('Bọc ảnh, phong bì, seal', 'Bọc ảnh').replace('Lương quản lý', 'Lương QL').replace('Bảo hiểm quản lý', 'Bảo hiểm QL').replace('Chị Hằng trả điện', 'Chị Hằng trả').replace('Wings trả lại', 'Wings trả'); }
function tcSoK(v) { return v < 0 ? '−' + trieu(-v) : trieu(v); }
// Lãi lỗ kỳ đang xem theo mẫu BCTC rút gọn: Doanh thu → Chi phí biến đổi → Chi phí cố định (khoản lớn trước) → Điều chỉnh (được trả lại) → Lợi nhuận.
// Cố định tháng tính cho kỳ theo giờ đã mở: số tháng × giờ các ca đã chốt trong kỳ ÷ giờ mở cửa cả tháng (cả tháng đủ = đúng số tháng).
function hcLaiLo(ds, cns, den) {
  var d = HC_D, cot = cns.length > 1 ? cns.concat(['Cộng']) : cns, M = {}, them = function (nhom, ten, cn, so) { var k = nhom + '|' + ten; (M[k] = M[k] || { nhom: nhom, ten: ten, v: {} }).v[cn] = (M[k].v[cn] || 0) + so; };
  var dt = {};
  cns.forEach(function (cn) {
    var xs = ds.filter(function (c) { return c.cn === cn; }), gioTh = {};
    dt[cn] = xs.reduce(function (s, c) { return s + c.dt; }, 0);
    d.bienDoi.forEach(function (b) { them('bd', b[0] + ' ' + (b[1] * 100).toFixed(1).replace('.', ',') + '%', cn, Math.round(dt[cn] * b[1])); });
    them('cd', 'Lương NV', cn, xs.reduce(function (s, c) { return s + c.luong + c.thuong; }, 0));
    them('cd', 'Bảo vệ', cn, xs.reduce(function (s, c) { return s + c.bv; }, 0));
    xs.forEach(function (c) { var ym = c.d.slice(0, 7); gioTh[ym] = (gioTh[ym] || 0) + c.gio; });
    Object.keys(gioTh).forEach(function (ym) { var f = HC_KY === 'dp' ? 1 : gioTh[ym] / d.gioTh(ym, cn); d.cdDs(ym, cn).forEach(function (x) { them(x[2] || (x[1] < 0 ? 'dc' : 'cd'), x[0], cn, Math.round(x[1] * f)); }); });
  });
  var tong = function (r) { return cns.reduce(function (s, c) { return s + (r.v[c] || 0); }, 0); };
  var nhom = function (n) { return Object.keys(M).map(function (k) { return M[k]; }).filter(function (r) { return r.nhom === n && tong(r); }).sort(function (a, b) { return Math.abs(tong(b)) - Math.abs(tong(a)); }); };
  var cong = function (rs, cn) { return rs.reduce(function (s, r) { return s + (cn === 'Cộng' ? tong(r) : r.v[cn] || 0); }, 0); }, gt = function (r, cn) { return cn === 'Cộng' ? tong(r) : r.v[cn] || 0; };
  var BD = nhom('bd'), CD = nhom('cd'), DC = nhom('dc'), dtC = function (cn) { return cn === 'Cộng' ? cns.reduce(function (s, c) { return s + dt[c]; }, 0) : dt[cn]; };
  var chi = function (cn) { return cong(BD, cn) + cong(CD, cn) + cong(DC, cn); };
  var dong = function (cls, ten, f) { return '<tr class="' + cls + '"><td>' + ten + '</td>' + cot.map(function (cn) { return '<td>' + f(cn) + '</td>'; }).join('') + '</tr>'; };
  var ky = HC_KY === 'dp' ? 'dự phóng cả T' + +HC_TU.slice(5, 7) : HC_KY === 'tuan' ? 'tuần ' + tcDm(HC_TU) + '–' + tcDm(den) : 'T' + +HC_TU.slice(5, 7) + (den >= d.hom ? ' tới ' + tcDm(tcCong(d.hom, -1)) : '');
  var h = '<div class="the tcLl"><div class="tcTieu">Lãi lỗ ' + ky + ' <span>' + (HC_KY === 'dp' ? 'thực tới ' + tcDm(tcCong(d.hom, -1)) + ', sau đó TB 8 tuần' : 'mẫu BCTC · cố định tính theo giờ đã mở') + '</span></div><div class="tcCuon"><table class="tcBang tcLlB"><tr><th></th>' + cot.map(function (c) { return '<th>' + (c === 'Cộng' ? c : '<span class="tcCham" style="background:' + TC_MAU[c] + '"></span>' + c) + '</th>'; }).join('') + '</tr>' +
    dong('dt', 'Doanh thu', function (cn) { return trieu(dtC(cn)); });
  [['Biến đổi', BD], ['Cố định', CD], ['Được trả lại', DC]].forEach(function (g) {
    if (!g[1].length) return;
    h += dong('nh', g[0], function (cn) { var v = cong(g[1], cn); return v ? tcSoK(v) : '–'; });
    g[1].forEach(function (r) { h += dong('con', esc(tcTen(r.ten)), function (cn) { var v = gt(r, cn); return v ? tcSoK(v) : '–'; }); });
  });
  h += dong('tg', 'Tổng chi phí', function (cn) { return tcSoK(chi(cn)); }) +
    dong('ln', 'Lợi nhuận', function (cn) { var v = dtC(cn) - chi(cn); return '<b class="' + (v < 0 ? 'tcAm' : 'tcDuong') + '">' + tcKy(v) + '</b>'; }) +
    dong('hv', 'Đạt hoà vốn', function (cn) { var cd = cong(CD, cn) + cong(DC, cn), hv = cd / (1 - d.tiLeBd); return hv > 0 ? Math.round(dtC(cn) / hv * 100) + '%' : '–'; });
  return h + '</table></div></div>';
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
  return h + '</div>';
}
function hcNhietThang(ds) {
  var cns = HC_CN ? [HC_CN] : Object.keys(HC_D.coDinh), L = ['T2-T5', 'T6', 'T7-CN'], h = '<div class="tcNhiet" style="grid-template-columns:64px repeat(3,minmax(0,1fr))"><div></div>' + L.map(function (l) { return '<div class="dau">' + l + '</div>'; }).join('');
  cns.forEach(function (cn) { ['Ca 1', 'Ca 2', 'Ca 3'].forEach(function (ca) {
    h += '<div class="ten"><span class="tcCham" style="background:' + TC_MAU[cn] + '"></span>' + (cns.length > 1 ? cn.slice(2) + '·' : '') + ca + '</div>';
    L.forEach(function (l) { var x = hcCong(ds.filter(function (c) { return c.cn === cn && c.ca === ca && c.loai === l; }));
      h += x.n ? '<div class="o ' + hcMauO(x.c2, x.c1) + '" data-k="' + l + '|' + cn + '|' + ca + '" onclick="hcMo(this.dataset.k)">' + tcKy(x.c2 / x.n) + ' /ca<small>' + x.xanh + ' xanh · ' + x.vang + ' vàng · ' + x.do + ' đỏ</small></div>' : '<div class="o trong">·</div>'; });
  }); });
  return h + '</div>';
}
function hcMo(k) {
  HC_MO = k; var p = k.split('|'), ds = HC_D.ca.filter(function (c) { return c.cn === p[1] && c.ca === p[2] && (HC_KY === 'tuan' ? c.d === p[0] : c.loai === p[0] && c.d >= HC_TU && c.d <= hcDen()); });
  [].forEach.call(document.querySelectorAll('#hvc .tcNhiet .o'), function (o) { o.classList.toggle('mo', o.dataset.k === k); });
  if (!ds.length) return; var S = hcCong(ds), n = ds.length, tb = function (v) { return n > 1 ? trieu(v / n) + '<small style="display:inline;color:var(--phu)"> /ca</small>' : tien(v); };
  var dau = HC_KY === 'tuan' ? thuNgay(p[0]) + ' · ' + p[1] + ' · ' + p[2] + ' (' + ds[0].gio + ' giờ) · ' + ds[0].nv.join(', ') : p[1] + ' · ' + p[2] + ' · ' + p[0] + ' · ' + n + ' ca, trung bình mỗi ca';
  $('hcCt').innerHTML = '<div class="tcCt"><div style="margin-bottom:6px;font-weight:600">' + esc(dau) + '</div>' + (HC_KY === 'tuan' ? '<div class="lkHang">' + lkKem('ph', { cn: p[1], ngay: p[0], ca: p[2] }, 'Phiên trong ca ›', 'n') + lkKem('ds', { cn: p[1], ngay: p[0], ca: p[2] }, 'Đối soát ca ›', 'n') + lkKem('vc', { cn: p[1], ngay: p[0] }, 'Lịch ca tuần đó ›', 'n') + '</div>' : '') + '<table class="tcCtB">' +
    [['Doanh thu', S.dt], ['Giấy in, bọc ảnh (' + (HC_D.tiLeBd * 100).toFixed(1).replace('.', ',') + '%)', -S.bd], ['Lương ca' + (S.luong > ds.reduce(function (s, c) { return s + c.luong; }, 0) ? ' (gồm thưởng)' : ''), -S.luong], ['Bảo vệ trong giờ ca', -S.bv]].map(function (r) { return '<tr><td>' + r[0] + '</td><td>' + tb(r[1]) + '</td></tr>'; }).join('') +
    '<tr class="t"><td>Còn lại sau lương + BV</td><td class="' + (S.c1 < 0 ? 'tcAm' : '') + '">' + tb(S.c1) + '</td></tr><tr><td>Chi phí cố định phân bổ</td><td>' + tb(-S.pb) + '</td></tr><tr class="t"><td>Lãi của ca</td><td class="' + (S.c2 < 0 ? 'tcAm' : 'tcDuong') + '">' + tb(S.c2) + '</td></tr></table></div>';
}
function hcGoiY() {   // gợi ý số người mỗi ca theo 8 tuần gần nhất (không theo kỳ đang xem) – chỉ hiện ca cần đổi, ca giữ nguyên gom lại
  var d = HC_D, tu = tcCong(d.hom, -55), ds = d.ca.filter(function (c) { return c.d >= tu && !c.le && (!HC_CN || c.cn === HC_CN); }), nhom = {}, NGAY_TH = { 'T2-T5': 17.4, T6: 4.35, 'T7-CN': 8.7 };
  ds.forEach(function (c) { var k = c.cn + '|' + c.loai + '|' + c.ca; (nhom[k] = nhom[k] || []).push(c); });
  var dong = Object.keys(nhom).map(function (k) {
    var a = nhom[k], n = a.length, p = k.split('|'), S = hcCong(a), gio = a[0].gio, dm = a[0].nvDm;
    var dtGioNv = S.dt / n / gio / dm, c1 = S.c1 / n, c2 = S.c2 / n, mot = gio * d.luongGio[p[0]], thang = NGAY_TH[p[1]], gy;
    if (c1 < 0 && dm > 1) gy = ['bot', 'Bớt 1 · ' + dm + '→' + (dm - 1), -mot * thang];
    else if (c1 < 0) gy = ['gio', 'Mở muộn / gộp ca', 0];
    else if (dtGioNv > d.nguong.them) gy = ['them', 'Thêm 1 · ' + dm + '→' + (dm + 1), mot * thang];
    else gy = ['giu', c2 < 0 ? 'Giữ · chưa bù cố định' : 'Giữ', 0];
    return { cn: p[0], loai: p[1], ca: p[2], dm: dm, dt: S.dt / n, dtGioNv: dtGioNv, c1: c1, c2: c2, gy: gy };
  });
  var thu = { bot: 0, them: 1, gio: 2, giu: 3 };
  dong.sort(function (a, b) { return thu[a.gy[0]] - thu[b.gy[0]] || a.c1 - b.c1; });
  var tk = dong.reduce(function (s, r) { return s + (r.gy[2] < 0 ? -r.gy[2] : 0); }, 0), them = dong.reduce(function (s, r) { return s + (r.gy[2] > 0 ? r.gy[2] : 0); }, 0);
  var mot = function (r) { return '<div class="tcGyD"><span class="tcGyT"><span class="tcCham" style="background:' + TC_MAU[r.cn] + '"></span>' + r.cn + ' · ' + r.loai + ' · ' + r.ca + '</span><span class="tcGy ' + r.gy[0] + '">' + r.gy[1] + '</span>' +
    '<small>' + r.dm + ' người · DT ' + trieu(r.dt) + ' · còn <span class="' + (r.c1 < 0 ? 'tcAm' : '') + '">' + tcKy(r.c1) + '</span></small><small class="tcGyS">' + (r.gy[2] ? (r.gy[2] < 0 ? '−' : '+') + trieu(Math.abs(r.gy[2])) + '/th' : '') + '</small></div>'; };
  var doi = dong.filter(function (r) { return r.gy[0] !== 'giu'; }), giu = dong.filter(function (r) { return r.gy[0] === 'giu'; });
  return '<div class="the"><div class="tcTieu">Gợi ý số người mỗi ca <span>TB 8 tuần · còn = sau lương + BV</span></div>' +
    '<p class="tcGyTong">Bớt người <b class="tcDuong">−' + trieu(tk) + '/th</b>' + (them ? ' · thêm người <b>+' + trieu(them) + '/th</b>' : '') + '</p>' +
    '<div class="tcGyDs">' + doi.map(mot).join('') + '</div>' +
    (giu.length ? '<details class="tcGiu"><summary>' + giu.length + ' ca giữ nguyên</summary><div class="tcGyDs">' + giu.map(mot).join('') + '</div></details>' : '') +
    '<p class="nho" style="margin:8px 0 2px">Bớt 1: ca từ 2 người mà doanh thu không trả nổi lương + bảo vệ. Thêm 1: doanh thu trên ' + trieu(d.nguong.them) + '/giờ/người. Quản lý vẫn quyết khi xếp lịch.</p></div>';
}
function hcCachTinh() {
  var d = HC_D, cns = Object.keys(d.coDinh);
  return '<p class="nho" style="margin:10px 0">Lãi của ca = doanh thu − chi phí biến đổi (' + d.bienDoi.map(function (x) { return x[0].toLowerCase() + ' ' + (x[1] * 100).toFixed(1).replace('.', ',') + '%'; }).join(', ') + ' doanh thu) − lương ca, thưởng − bảo vệ trong giờ ca − chi phí cố định phân bổ theo giờ: chi phí cố định tháng ÷ giờ mở cửa cả tháng × giờ của ca (' + cns.map(function (c) { return c + ' ' + trieu(d.cdTh[c] / d.gioHT(c)) + '/giờ'; }).join(', ') + ').</p>' +
    '<p class="nho" style="margin:0">Nguồn: thuê, điện nước, bảo hiểm, vận hành từ Sổ thu chi (tab Dòng tiền; vận hành là trung bình 12 tháng); thuê CN3 tách khỏi hoá đơn GS25 theo dòng Thuê mặt bằng của BCTC CN3; lương ca từ Công ca; lương quản lý từ Lương MB; kế toán, bảo vệ CN1 từ Lương cố định; bảo vệ CN2, CN3 theo giờ trong ca.</p>';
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
  if (d.mb) h += mbThe(d, nay, cuoi);
  h += '<div class="tcSo' + (d.mb ? ' ba' : '') + '"><div class="the"><span class="nho">Tiền vào tới hôm nay</span><b class="duong">' + trieu(vT) + '</b><small>Dự báo cả tháng ' + trieu(vC) + '</small></div>' +
    '<div class="the"><span class="nho">Tiền ra tới hôm nay</span><b class="am">' + trieu(rT) + '</b><small>Dự báo cả tháng ' + trieu(rC) + '</small></div>' +
    '<div class="the"><span class="nho">Dòng tiền ròng tháng</span><b class="' + (vT - rT < 0 ? 'am' : 'duong') + '">' + tcKy(vT - rT) + '</b><small>Dự báo cả tháng ' + tcKy(vC - rC) + '</small></div>' +
    (d.mb ? '' : '<div class="the"><span class="nho">Số dư hôm nay</span><b>' + trieu(nay) + '</b><small>Cuối tháng ≈ ' + trieu(cuoi) + ' · đầu tháng ' + trieu(d.dauKy) + '</small></div>') + '</div>';
  h += '<div class="the"><div class="nho">Tiền vào, tiền ra mỗi ngày và số dư · thực tới hôm nay, nét đứt là dự báo tới ' + tcDm(d.ngay[d.ngay.length - 1].d) + '</div><div class="tcDt" id="dtnBd"></div>' +
    '<div class="tcChu"><span><i style="background:rgba(111,191,126,.75)"></i>Tiền vào</span><span><i style="background:rgba(240,138,126,.75)"></i>Tiền ra</span><span><i style="background:none;border-top:2px solid var(--vang);height:0;border-radius:0;width:16px"></i>Số dư</span></div></div>';
  if (d.pb) h += pbThe(d);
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
  h += '<p class="nho">' + (d.mb ? 'Số dư = số anh nhập, cộng trừ tiếp bằng giao dịch của tài khoản MB công ty. ' + (d.mb.tu ? 'Từ ' + tcDm(d.mb.tu) + ' dùng giao dịch ngân hàng thật, trước đó ước theo chốt ca và Sổ thu chi. ' : '') : d.neo ? 'Số dư = tài khoản MB công ty, neo ở số dư anh nhập ở Sổ thu chi (' + trieu(d.neo.so) + ' cuối ngày ' + tcDm(d.neo.ngay) + ', tab Dự báo tháng) rồi cộng trừ dòng tiền trước, sau ngày đó. ' : 'Số dư = tài khoản MB công ty + tiền mặt két + phong bì chưa nhận. ') +
    (d.mb && d.mb.tu ? '' : 'Tiền vào: chuyển khoản theo chốt ca, dòng MB công ty ở Sổ giao dịch. Tiền ra: Sổ giao dịch, lệnh chi lớn (tab Dòng tiền). ') + 'Dự báo: doanh thu trung bình 8 tuần theo thứ, giấy in và bọc ảnh theo % doanh thu, vận hành dàn đều, tháng sau lương và bảo vệ lấy theo dự phóng tab Lương.' + (d.cap ? ' Số từ Sheet lúc ' + esc(d.cap) + '.' : '') + '</p>';
  $('dtn').innerHTML = h; dtnBieuDo();
  // 24/12: điện thoại giữ cảnh báo, 4 số, biểu đồ; các bảng thành dòng (muc-gon.js)
  var hai = $('dtn').querySelectorAll('.tcHai'), top = function (o, ten) { var k = Object.keys(o).sort(function (a, b) { return o[b] - o[a] })[0]; return { chu: k ? 'Nhiều nhất: ' + (ten[k] || k) + ' ' + trieu(o[k]) : 'Chưa có' } }, sap = d.sap[0];
  var pbEl = $('dtn').querySelector('.pbThe');
  mucGon('dtn', [
    { k: 'pb', ten: 'Phong bì chưa nhận', el: [pbEl], tom: function () { return pbTom(d) } },
    { k: 'sap', ten: 'Sắp chi', el: [hai[1].children[0]], tom: function () { return { chu: sap ? tcDm(sap.d) + ' ' + sap.ten + ' ' + trieu(sap.so) + (d.sap.length > 1 ? ' | thêm ' + (d.sap.length - 1) + ' khoản' : '') : 'Chưa có lệnh chi nào' } } },
    { k: 'vao', ten: 'Tiền vào theo nguồn', el: [hai[0].children[0]], tom: function () { return top(nhom(thuc, 'vao'), d.tenVao) } },
    { k: 'ra', ten: 'Tiền ra theo khoản', el: [hai[0].children[1]], tom: function () { return top(nhom(thuc, 'ra'), d.tenRa) } },
    { k: 'lon', ten: 'Khoản lớn tháng này', el: [hai[1].children[1]], tom: function () { return { chu: lon.length + ' khoản từ 1tr' } } },
    { k: 'tm', ten: 'Tiền mặt tháng này', el: d.tm ? [hai[1].nextElementSibling] : [], tom: function () { return { chu: 'Thu ' + trieu(d.tm.thu) + ' | chi từ két ' + trieu(d.tm.chi) + ' | không nằm trong số dư MB' } } }],
    { chiHep: true, truoc: pbEl || hai[0], bo: DT_HEP.matches ? [].slice.call(hai) : [] });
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
