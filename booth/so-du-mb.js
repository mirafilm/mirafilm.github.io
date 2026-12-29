// 26/12 (Hào chọn): Dòng tiền có thêm 2 khối. Số dư MB công ty: gõ số trên app MB, máy cộng trừ tiếp bằng giao dịch thật.
// Phong bì chưa nhận: ghé tiệm đếm rồi bấm Đã nhận, lệch thì ghi số đếm được. Lệnh máy chủ (chỉ admin): tcMBSoDu {so} · tcMBBo {id} · tcPBNhan {ds, nhan, dem, ghi} · tcPBNop {ds} · tcPBNopBo {id}.
// Máy chủ cũ chưa trả d.mb / d.pb thì hai khối tự ẩn, trang như trước.
/* global $, TOI, esc, tien, trieu, thuNgay, tcDm, tcLay, dtnVe, DTN_D:writable */
/* exported mbThe, pbThe, pbTom, mbMo, mbGo, mbLuu, pbMo, pbNhan, pbNhanCN, pbBo, pbNop, pbNopBo */
var MB_MO = false, PB_MO = '', PB_GUI = null;
(function () {
  var s = document.createElement('style');
  s.textContent = '.mbThe .mbDau{display:flex;align-items:flex-end;justify-content:space-between;gap:12px;flex-wrap:wrap}.mbThe .mbSo{display:block;font-size:30px;font-weight:600;line-height:1.15;font-variant-numeric:tabular-nums;white-space:nowrap}' +
    '.mbThe button.n,.pbThe button.n{min-height:44px}.mbThe p{margin:8px 0 0}.mbForm{display:flex;gap:8px;align-items:flex-end;flex-wrap:wrap;margin-top:14px;padding-top:14px;border-top:1px solid var(--vien)}.mbForm label{flex:1 1 200px;min-width:0;font-size:13px;color:var(--phu)}' +
    '.mbForm input{display:block;width:100%;height:44px;margin:4px 0 0;font-size:18px;font-variant-numeric:tabular-nums}.mbThe .cam,.pbThe .cam{color:var(--do)}' +
    '.pbLuoi{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,270px),1fr));gap:4px 28px;align-items:start}.pbCN{display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:48px}.pbCN b{font-variant-numeric:tabular-nums}.pbCN small{display:block;color:var(--phu);font-size:13px}' +
    '.pbD{display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:0 6px;align-items:center;padding:4px 0;border-top:1px solid var(--vien);font-size:14px}.pbD .t{min-width:0}.pbD .t b{display:block;font-weight:600;font-variant-numeric:tabular-nums}.pbD .t small{color:var(--phu);font-size:12px}.pbD button.n{padding:0 10px;font-size:13px;white-space:nowrap}.pbD button.phuN{background:none;border-color:transparent;color:var(--phu)}' +
    '.pbD .mbForm{grid-column:1/-1;margin:4px 0 8px;padding-top:0;border:0}.pbD .mbForm label:first-child{flex:1 1 100%}.pbD .mbForm label{flex:1 1 120px}.pbDa{margin-top:12px}.pbDa summary{cursor:pointer;color:var(--phu);font-size:13px;line-height:44px}' +
    '.pbLech{margin-top:14px;font-size:14px}.pbLech p{margin:4px 0 0}#dtn .pbNut{width:100%;margin-top:12px}@media (min-width:821px){#dtn .pbNut{width:auto}}#dtn .pbNut.phuN{background:none;border-color:transparent;color:var(--phu)}.pbTuan{margin-top:20px;padding-top:16px;border-top:1px solid var(--vien)}.pbDa .pbTuan:first-of-type{margin-top:0}.pbTuan summary{display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:48px;cursor:pointer;list-style:none}.pbTong{display:flex;align-items:baseline;justify-content:space-between;gap:10px;margin-top:8px;padding-top:12px;border-top:1px solid var(--vien)}.pbTong b{font-size:20px;color:var(--vang);font-variant-numeric:tabular-nums;white-space:nowrap}.pbTuan summary::-webkit-details-marker{display:none}.pbTuan summary b{font-variant-numeric:tabular-nums}.pbTuan summary small{display:block;color:var(--phu);font-size:13px}.pbTuan summary small.cam{color:var(--do)}.pbTuan summary>b:last-child::after{content:"";display:inline-block;width:7px;height:7px;margin:0 3px 3px 12px;border:solid var(--phu);border-width:0 1.5px 1.5px 0;transform:rotate(45deg)}.pbTuan details[open]>summary>b:last-child::after{transform:rotate(225deg);margin-bottom:0}' +
    '@media (min-width:821px){#dtn>.tcSo.ba{gap:12px;padding:0}#dtn>.tcSo.ba>.the{margin:0;padding:12px 16px;border:1px solid var(--vien)}}#dtn .pbThe{margin-bottom:16px}@media (max-width:820px){.pbLuoi{grid-template-columns:1fr;gap:14px}.mg .pbThe{background:none;border:0;box-shadow:none;padding:0;margin:0!important}}';
  document.head.appendChild(s);
})();
// vai điều hành chỉ xem: máy chủ chỉ nhận số dư và tick của anh Hào
function mbXem() { return !!(TOI && TOI.dh); }
function mbKy(n) { return (n < 0 ? 'thiếu ' : 'dư ') + tien(Math.abs(n)); }
function mbCao(n) { return (n < 0 ? 'thấp hơn ' : 'cao hơn ') + tien(Math.abs(n)); }
function mbGio(l) { l = String(l || ''); return l.slice(11, 16) + ' ngày ' + tcDm(l); }
// số tiền gõ hoặc dán: nhận 58400000 | 58.400.000 | 58,400,000 | 58.400.000,00 | 58,400,000.00 kèm đ, VND. Chữ khác hay quá 10 tỷ → NaN (báo lỗi, không tự sửa số)
function mbSoGo(v) {
  var s = String(v || '').replace(/\s|đ|₫|vnd/gi, '').replace(/,\d{0,2}$/, ''); if (/,\d{3}/.test(s)) s = s.replace(/\.\d{0,2}$/, '');
  if (!/^\d[\d.,]*$/.test(s)) return NaN; var n = Number(s.replace(/[.,]/g, '')); return n <= 1e10 ? n : NaN;
}
function mbGo(el) { var n = mbSoGo(el.value); if (n >= 0) el.value = n.toLocaleString('vi-VN'); }   // gõ tới đâu chấm hàng nghìn tới đó
function mbThe(d, nay, cuoi) {
  var m = d.mb, moi = m.ds[0], cu = d.neo && d.neo.ngay ? Math.round((Date.parse(d.hom) - Date.parse(d.neo.ngay)) / 864e5) : null, h = '<div class="the mbThe"><div class="mbDau"><div><span class="nho">Số dư MB công ty hôm nay</span><b class="mbSo">' + tien(Math.round(nay)) + '</b></div>' +
    (mbXem() ? '' : '<button class="n' + (MB_MO || (cu != null && cu <= 7) ? '' : ' chinh') + '" onclick="mbMo()" aria-expanded="' + MB_MO + '" data-nut="tu-do">' + (MB_MO ? 'Đóng' : 'Nhập số dư') + '</button>') + '</div>';
  var cuaApp = moi && d.neo && d.neo.so === moi.so && moi.luc.slice(0, 10) === d.neo.ngay;
  h += '<p class="nho">' + (cuaApp ? 'Anh nhập ' + tien(moi.so) + ' lúc ' + mbGio(moi.luc) + '.' : d.neo && d.neo.so ? 'Tính từ số dư ' + tien(d.neo.so) + ' cuối ngày ' + tcDm(d.neo.ngay) + ' trong Sổ thu chi.' : 'Chưa có số dư nào được nhập.') + ' Cuối tháng còn khoảng ' + trieu(cuoi) + '.</p>';
  if (cuaApp && moi.tinh != null && moi.tinh !== moi.so) h += '<p class="nho">Lúc đó máy tính ra ' + tien(moi.tinh) + ', số thật ' + mbCao(moi.so - moi.tinh) + '.</p>';
  if (cu > 7 && !mbXem()) h += '<p class="nho cam">Số dư nhập đã ' + cu + ' ngày, nên nhập lại cho đúng.</p>';
  h += m.thayRa ? '<p class="nho">Tiền ra đọc thẳng từ ngân hàng' + (m.tot ? ', cập nhật ' + mbGio(new Date(m.tot + 7 * 36e5).toISOString()) : '') + '.</p>' : '<p class="nho">Chưa thấy khoản tiền ra nào từ SePay. Tiền ra đang ước theo Sổ thu chi.</p>';
  if ((d.chuaKhop || []).length) h += '<p class="nho cam">Đã tick lệnh chi nhưng ngân hàng chưa trừ: ' + d.chuaKhop.map(function (x) { return esc(x.ten) + ' ' + trieu(x.so) + ' (' + tcDm(x.d) + ')'; }).join(', ') + '.</p>';
  if (MB_MO) h += '<form class="mbForm" onsubmit="mbLuu();return false"><label for="mbO">Số dư đang hiện trên app MB<input id="mbO" inputmode="numeric" autocomplete="off" placeholder="50.000.000" oninput="mbGo(this)"></label><button class="n chinh" type="submit">Lưu số dư</button></form>';
  return h + '</div>';
}
function mbVe(f) {   // vẽ lại mà không mất chỗ đang cuộn và số đang gõ dở
  var y = scrollY, giu = ['mbO', 'pbO', 'pbG'].map(function (i) { var e = $(i); return e && [i, e.value, e.form.dataset.k]; }).filter(Boolean), mo = [].map.call(document.querySelectorAll('.pbThe details[open]'), function (e) { return e.dataset.m; }); dtnVe();
  [].forEach.call(document.querySelectorAll('.pbThe details'), function (e) { if (mo.indexOf(e.dataset.m) >= 0) e.open = true; });
  giu.forEach(function (g) { var e = $(g[0]); if (e && e.form.dataset.k === g[2]) e.value = g[1]; });
  scrollTo(0, y); var e = f && $(f); if (e) e.focus({ preventScroll: true });
}
function mbMo() { MB_MO = !MB_MO; mbVe('mbO'); }
function mbLoi(e) { window.MF_NUT.toast(e.message || 'Chưa lưu được, thử lại', { loai: 'loi' }); }
// số dư và phong bì cùng một hàng: câu trả lời cũ không đè lên phong bì vừa nhận
function xepHang(viec) { var p = (PB_GUI || Promise.resolve()).then(viec); PB_GUI = p.catch(function () { }); return p; }
function mbLuu() {
  var so = mbSoGo($('mbO').value); if (!(so >= 0)) return mbLoi({ message: 'Số chưa đúng | nhập lại như trên app MB' });
  return xepHang(function () { return tcLay('tcMBSoDu', { so: so }); }).then(function (d) {
    var v = d.vua; DTN_D = d; MB_MO = false; mbVe();
    window.MF_NUT.toast('Đã lưu số dư' + (v.lech ? ' | số thật ' + mbCao(v.lech) : ''), { loai: 'ok', hoanTac: function () { return xepHang(function () { return tcLay('tcMBBo', { id: v.id }); }).then(function (d2) { DTN_D = d2; mbVe(); }, mbLoi); } });
  }, mbLoi);
}
// ── phong bì ──
function pbK(x) { return x.cn + '|' + x.ngay + '|' + x.ca; }
function pbTach(k) { var p = k.split('|'); return { cn: p[0], ngay: p[1], ca: p[2] }; }
function pbTom(d) { var n = d.pb.cho.length; return { tt: n ? 'vang' : 'la', chu: n ? n + ' phong bì, ' + trieu(d.pb.tong) : 'Đã nhận hết' }; }
function pbTen(x) { return thuNgay(x.ngay) + (x.ca === 'Ca 3' ? '' : ' | ' + esc(x.ca)); }
function pbDaD(x, kemCN) {   // một phong bì đã nhận
  return '<div class="pbD"><span class="t"><b>' + tien(pbSo(x)) + '</b><small>' + (kemCN ? x.cn + ' | ' : '') + pbTen(x) + (x.dem != null ? ' | <span class="cam">' + mbKy(x.dem - x.so) + '</span>' : '') + (x.ghi ? ' | ' + esc(x.ghi) : '') + '</small></span><span></span>' + (mbXem() ? '' : '<button class="n phuN" data-k="' + esc(pbK(x)) + '" onclick="pbBo(this.dataset.k)">Bỏ tick</button>') + '</div>';
}
// máy chủ cũ chỉ trả 12 phong bì gần nhất: không đủ để cộng tổng, giữ danh sách như trước
function pbDaCu(p, cns) {
  return p.da.length ? '<details class="pbDa" data-m="cu"><summary>Đã nhận gần đây</summary><div class="pbLuoi">' + cns.map(function (cn) { return '<div>' + p.da.filter(function (x) { return x.cn === cn; }).map(function (x) { return pbDaD(x, 1); }).join('') + '</div>'; }).join('') + '</div></details>' : '';
}
// 29/12 (Hào): mang tiền đi nộp thì cần tổng để so với số ngân hàng đếm. Cộng dồn mọi phong bì đã tick từng chi nhánh, thu ngày nào cũng được, tới khi bấm Đã nộp. Đếm khác thì lấy số đếm
function pbSo(x) { return x.dem != null ? x.dem : x.so; }
function pbCong(ds) { return tien(ds.reduce(function (s, x) { return s + pbSo(x); }, 0)); }
function pbKhoang(ds) { var n = ds.map(function (x) { return x.ngay; }).sort(), a = n[0], b = n[n.length - 1]; return ds.length + ' phong bì, ' + (a === b ? thuNgay(a) : tcDm(a) + ' đến ' + tcDm(b)); }
function pbNhom(ds, cns, m, dong) {   // mỗi chi nhánh một dòng, bấm mở ra từng phong bì
  return '<div class="pbLuoi">' + cns.map(function (cn) { var c = ds.filter(function (x) { return x.cn === cn; });
    return c.length ? '<details data-m="' + m + cn + '"><summary><span><b>' + cn + '</b><small>' + pbKhoang(c) + '</small></span><b>' + pbCong(c) + '</b></summary>' + c.map(dong).join('') + '</details>'
      : '<div class="pbCN"><span><b>' + cn + '</b><small>Không có phong bì nào</small></span></div>'; }).join('') + '</div><div class="pbTong"><span>Tổng 3 chi nhánh</span><b>' + pbCong(ds) + '</b></div>';
}
function pbNopVe(p, cns) {
  var h = '<section class="pbTuan"><div class="tcTieu">Đã nhận, chưa nộp ngân hàng <span>' + (p.da.length ? p.da.length + ' phong bì' : 'không còn phong bì nào') + '</span></div>';
  if (p.da.length) h += pbNhom(p.da, cns, 'da', function (x) { return pbDaD(x); }) + (mbXem() ? '' : '<button class="n pbNut" onclick="pbNop()">Đã nộp ngân hàng</button>');
  // sổ sửa số hoặc bỏ tick sau khi đã nhận: tiền thật không đổi theo, chỉ báo để đối chiếu
  if (p.lech && p.lech.length) h += '<div class="pbLech"><b>Sổ ghi khác số đã nhận</b>' + p.lech.map(function (x) { return '<p>' + x.cn + ' | ' + pbTen(x) + ': đã ' + (x.nop ? 'nộp ' : 'nhận ') + tien(x.nhan) + ', <span class="cam">' + (x.bo ? 'sổ đã bỏ tick' + (x.so !== x.nhan ? ' và ghi ' + tien(x.so) : '') : 'sổ đang ghi ' + tien(x.so)) + '</span></p>'; }).join('') + '</div>';
  h += '</section>';
  if (p.nop.length) h += '<details class="pbDa" data-m="nop"><summary>Các lần nộp trước</summary>' + p.nop.map(function (r, i) {
    var ds = r.ds.map(function (x) { return { cn: x[0], ngay: x[1], ca: x[2], so: x[3] }; });
    return '<section class="pbTuan"><div class="tcTieu">Nộp lúc ' + mbGio(r.luc) + ' <span>' + ds.length + ' phong bì</span></div>' + pbNhom(ds, cns, 'n' + r.id, function (x) { return '<div class="pbD"><span class="t"><b>' + tien(x.so) + '</b><small>' + pbTen(x) + '</small></span></div>'; }) +
      (i || mbXem() ? '' : '<button class="n phuN pbNut" onclick="pbNopBo(' + r.id + ')">Bỏ lần nộp này</button>') + '</section>'; }).join('') + '</details>';
  return h;
}
function pbMoi(p) { DTN_D.pb = p; if (DTN_D.tm) DTN_D.tm.phongBi = p.tong; }
function pbNop() {   // gửi đúng các phong bì đang hiện kèm số tiền, máy chủ thấy khác thì từ chối
  var ds = DTN_D.pb.da.map(function (x) { return { cn: x.cn, ngay: x.ngay, ca: x.ca, so: pbSo(x) }; });
  return xepHang(function () { return tcLay('tcPBNop', { ds: ds }); }).then(function (r) {
    pbMoi(r.pb); mbVe(); window.MF_NUT.toast('Đã ghi nộp ' + r.n + ' phong bì | ' + tien(r.tong), { loai: 'ok', hoanTac: function () { return pbNopBo(r.id); } });
  }, mbLoi);
}
function pbNopBo(id) { return xepHang(function () { return tcLay('tcPBNopBo', { id: id }); }).then(function (r) { pbMoi(r.pb); mbVe(); window.MF_NUT.toast('Đã bỏ lần nộp', { loai: 'ok' }); }, mbLoi); }
function pbThe(d) {
  var p = d.pb, cns = ['CN1', 'CN2', 'CN3'], h = '<div class="the pbThe"><div class="tcTieu">Phong bì chưa nhận <span>' + (p.cho.length ? p.cho.length + ' phong bì, ' + tien(p.tong) : 'đã nhận hết') + '</span></div>';
  h += '<div class="pbLuoi">' + cns.map(function (cn) {
    var ds = p.cho.filter(function (x) { return x.cn === cn; }), t = ds.reduce(function (s, x) { return s + x.so; }, 0);
    return '<div><div class="pbCN"><span><b>' + cn + '</b><small>' + (ds.length ? ds.length + ' phong bì, ' + tien(t) : 'Không còn phong bì nào') + '</small></span>' + (ds.length > 1 && !mbXem() ? '<button class="n" onclick="pbNhanCN(\'' + cn + '\')">Nhận cả ' + ds.length + '</button>' : '') + '</div>' +
      ds.map(function (x) { var k = esc(pbK(x)), mo = PB_MO === pbK(x);
        return '<div class="pbD"><span class="t"><b>' + tien(x.so) + '</b><small>' + pbTen(x) + (x.doi ? ' | <span class="cam">lúc tick là ' + tien(x.doi) + ', sổ đã sửa</span>' : '') + '</small></span>' + (mbXem() ? '' : '<button class="n phuN" data-nut="tu-do" data-k="' + k + '" aria-expanded="' + mo + '" onclick="pbMo(this.dataset.k)">' + (mo ? 'Đóng' : 'Đếm khác') + '</button>' + (mo ? '<span></span>' : '<button class="n" data-k="' + k + '" onclick="pbNhan(this.dataset.k)">Đã nhận</button>')) +
          (mo ? '<form class="mbForm" data-k="' + k + '" onsubmit="pbNhan(this.dataset.k,1);return false"><label for="pbO">Đếm được<input id="pbO" inputmode="numeric" autocomplete="off" oninput="mbGo(this)"></label><label for="pbG">Lý do (nếu biết)<input id="pbG" maxlength="80" autocomplete="off" style="font-size:16px"></label><button class="n chinh" type="submit">Lưu</button></form>' : '') + '</div>'; }).join('') + '</div>';
  }).join('') + '</div>';
  return h + (p.nop ? pbNopVe(p, cns) : pbDaCu(p, cns)) + '</div>';
}
function pbMo(k) { PB_MO = PB_MO === k ? '' : k; mbVe('pbO'); }
function pbGui(a, chu) {   // từng lượt một: bấm nhanh nhiều phong bì thì lượt sau chờ lượt trước
  return xepHang(function () {
    if (a.nhan && a.ca) { a.ds = a.ds.filter(function (x) { return DTN_D.pb.cho.some(function (y) { return pbK(y) === pbK(x); }); }); if (!a.ds.length) return null; }   // Nhận cả: bỏ phong bì vừa nhận riêng ở lượt trước
    return tcLay('tcPBNhan', { ds: a.ds, nhan: a.nhan, dem: a.dem, ghi: a.ghi });
  }).then(function (r) {
    if (!r) return;
    pbMoi(r.pb); if (!r.pb.cho.some(function (x) { return pbK(x) === PB_MO; })) PB_MO = ''; mbVe();
    window.MF_NUT.toast(chu(r), { loai: 'ok', hoanTac: a.nhan ? function () { return pbGui({ ds: a.ds, nhan: 0 }, function () { return 'Đã bỏ tick'; }); } : null });
  }).catch(mbLoi);
}
function pbNhan(k, dem) {
  var a = { ds: [pbTach(k)], nhan: 1 }; if (dem) { a.dem = mbSoGo($('pbO').value); a.ghi = $('pbG').value.trim(); if (!(a.dem >= 0)) return mbLoi({ message: 'Nhập số tiền đếm được' }); }
  return pbGui(a, function (r) { return 'Đã nhận ' + a.ds[0].cn + ' ' + thuNgay(a.ds[0].ngay) + (r.lech ? ' | ' + mbKy(r.lech) : ''); });
}
function pbNhanCN(cn) { var ds = DTN_D.pb.cho.filter(function (x) { return x.cn === cn; }).map(function (x) { return pbTach(pbK(x)); }); return pbGui({ ds: ds, nhan: 1, ca: 1 }, function (r) { return 'Đã nhận ' + r.n + ' phong bì ' + cn + ' | ' + tien(r.tong); }); }
function pbBo(k) { return pbGui({ ds: [pbTach(k)], nhan: 0 }, function () { return 'Đã bỏ tick'; }); }
