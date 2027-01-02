/* exported laMay, gom, soDo, ghepTq, taiCungThu, chuCungThu, gomTB, kyCua, kyThieu, gioSo */
// 25/12: phần tính doanh thu trong ngày, tách khỏi booth.js để Tổng quan và dãy số đầu trang Bản đồ (/booth/ban-do/) luôn ra cùng một số.
function laMay(p) { return !/^(In (thêm|lại)|Test|Chụp bù|Hoàn tiền|Chưa in)/.test(p.tt || ''); }   // 06/12: lượt test 0đ không tính
function gom(ds) { var r = { tm: 0, ck: 0, giam: 0, tam: 0, n: 0, them: 0, ca: 0 }; ds.forEach(function (p) { r.tm += p.tm || 0; r.ck += p.ck || 0; if (p.them) { r.them += (p.tm || 0) + (p.ck || 0); r.ca += p.ca ? 1 : 0; return; } r.giam += p.giam || 0; r.tam += p.tam || ((p.tm || 0) + (p.ck || 0) + (p.giam || 0)); r.n++; }); r.dt = r.tm + r.ck; return r; }
// 17/12 (Hào OK): mỗi ca đã chốt thêm 1 dòng "them" = chốt ca − tiền máy trong khung giờ ca. Ca 3 qua 0h: phần sau 0h trừ vào ngày sau.
function ngayKe(s) { var p = s.split('-'), d = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2] + 1)); return d.toISOString().slice(0, 10); }
function caChotDs(may, ca) {
  var ds = [];
  (ca || []).forEach(function (c) {
    var nua = ngayKe(c.ngay) + ' 00:00:00', m1 = { tm: 0, ck: 0 }, m2 = { tm: 0, ck: 0 };
    may.forEach(function (p) { if (p.cn !== c.cn || p.luc < c.tu || p.luc >= c.den) return; var m = p.luc < nua ? m1 : m2; m.tm += p.tm || 0; m.ck += p.ck || 0; });
    ds.push({ cn: c.cn, luc: c.den < nua ? c.den : c.ngay + ' 23:59:58', tm: c.tm - m1.tm, ck: c.ck - m1.ck, them: 1, ca: c.ca });
    if (m2.tm || m2.ck) ds.push({ cn: c.cn, luc: nua, tm: -m2.tm, ck: -m2.ck, them: 1 });
  });
  return ds;
}
function soDo(c) {   // { cn: [{ma, dc, live, phong:[tên pb/oh]}], phongCn: {phòng: 'CN1'}, tt: {phòng: thứ tự} }
  var r = { cn: [], phongCn: {}, tt: {} }, i = 0;
  (c.chi_nhanh || []).forEach(function (x) {
    var o = { ma: x.ma_noi_bo, dc: (x.dia_chi && x.dia_chi.vi) || '', live: x.go_live_booth || '', phong: [] };
    (x.phong || []).forEach(function (p) { r.phongCn[p.ten] = o.ma; r.tt[p.ten] = i++; if (p.loai !== 'sb') o.phong.push(p.ten); });
    r.cn.push(o);
  });
  return r;
}
// phiên trên máy (chỉ từ lúc chi nhánh go live app MRF: 07/12) + dòng bù của ca đã chốt, xếp theo giờ
function ghepTq(phien, sd, ca) {
  var live = {}; sd.cn.forEach(function (c) { if (c.live) live[c.ma] = c.live; });
  var ds = phien.filter(function (p) { var cn = p.cn = p.cn || sd.phongCn[p.phong] || '', l = live[cn]; return laMay(p) && l && p.luc >= l; });
  return ds.concat(caChotDs(ds, ca)).sort(function (x, y) { return x.luc < y.luc ? -1 : 1 });
}
// 01/01 (Hào "chỉ nên so với hôm qua thôi"): xem Hôm nay thì so hôm qua tới cùng giờ, kể cả ngày lễ. Cùng thứ chỉ còn dùng khi xem Hôm qua.
// 30/12 (Hào): so với CÙNG THỨ của tối đa 4 tuần trước, bỏ ngày lễ (mirafilm.json › van_phong.tai_chinh). So hôm qua thì thứ Hai luôn đỏ, so đúng tuần trước thì tuần sau Noel luôn đỏ. Máy chủ tính bản tin y hệt: may-chu src/ngay-thuong.js
function luiNgay(s, n) { var p = s.split('-'); return new Date(Date.UTC(+p[0], +p[1] - 1, +p[2] - n)).toISOString().slice(0, 10); }
function laNgayKhac(cfg, n) { var t = ((cfg || {}).van_phong || {}).tai_chinh || {}; return (t.ngay_le || []).indexOf(n) >= 0 || (t.dong_cua || []).indexOf(n) >= 0 || !!(t.ngay_dac_biet || {})[n.slice(5)] || (t.tet_mo || []).some(function (x) { return n >= x[0] && n <= x[1]; }); }
function cungThu(cfg, n) {   // chỉ lấy ngày mọi chi nhánh đã chạy app trọn ngày: trước đó không có giờ của từng lượt nên không so được cùng giờ
  var live = (cfg.chi_nhanh || []).reduce(function (m, c) { var l = (c.go_live_booth || '').slice(0, 10); return l > m ? l : m; }, ''), r = [];
  for (var i = 1; i <= 8 && r.length < 4; i++) { var d = luiNgay(n, 7 * i); if (d <= live) break; if (!laNgayKhac(cfg, d)) r.push(d); } return r;
}
var CUNG_THU = {};   // mỗi ngày chỉ tải một lần: số của ngày cũ không đổi nữa
function taiCungThu(goi, cfg, n) {
  if (CUNG_THU[n]) return CUNG_THU[n]; Object.keys(CUNG_THU).sort().slice(0, -3).forEach(function (k) { delete CUNG_THU[k]; });   // trang mở nhiều ngày: chỉ giữ vài ngày gần nhất
  var ng = cungThu(cfg, n); if (!ng.length) return Promise.resolve({ ngay: [], ds: [] });
  return (CUNG_THU[n] = Promise.all(ng.map(function (d) { return goi('phien', { tu: luiNgay(d, 1), den: d, gon: 1 }); }).concat([goi('caChot', { tu: luiNgay(ng[ng.length - 1], 1), den: ng[0] })])).then(function (r) {
    var ca = r.pop(), ds = ghepTq([].concat.apply([], r), soDo(cfg), ca).filter(function (p) { return ng.indexOf(p.luc.slice(0, 10)) >= 0; });
    var co = ng.filter(function (d) { return ds.some(function (p) { return p.luc.slice(0, 10) === d; }); }); return { ngay: co, ds: ds };
  }, function (e) { delete CUNG_THU[n]; throw e; }));
}
function chuCungThu(ng) { if (!ng.length) return ''; if (ng.length === 1) return ng[0].slice(8) + '/' + ng[0].slice(5, 7); return ng.length + ' ' + ['Chủ Nhật', 'thứ Hai', 'thứ Ba', 'thứ Tư', 'thứ Năm', 'thứ Sáu', 'thứ Bảy'][new Date(ng[0] + 'T00:00:00Z').getUTCDay()] + ' trước'; }
// 01/01: kỳ trước có ngày chi nhánh chưa chạy app thì thiếu phiên (Chốt ca vẫn đủ tiền), so số phiên ra +186%. phien = không so phiên. tien = cả kỳ trước nằm trước ngày đó, doanh thu tới giờ này cũng chưa so được
function kyThieu(k, lives) { var l = lives.reduce(function (m, x) { x = (x || '').slice(0, 10); return x > m ? x : m; }, ''); return { phien: !k.thu && k.stu <= l, tien: !k.thu && k.sden <= l }; }
function gomTB(ds, n) { var r = gom(ds); if (n > 1) Object.keys(r).forEach(function (k) { r[k] = Math.round(r[k] / n); }); return r; }   // trung bình một ngày
function gioSo(luc) { var d = new Date(), l = new Date(luc || 0); return (l.toDateString() === d.toDateString() ? l : d).toTimeString().slice(0, 8); }   // cắt kỳ để so theo giờ LẤY số, không theo đồng hồ: số cũ (mất mạng, để màn lâu) mà so tới giờ này thì phần trăm tụt giả
function kyCua(k, hn, gio) {   // kỳ đang xem và kỳ để so: thu = so với trung bình cùng thứ; tháng so tới cùng ngày của tháng trước
  if (k === 'qua') return { tu: luiNgay(hn, 1), den: luiNgay(hn, 1), thu: 1 };
  if (k === '7') return { tu: luiNgay(hn, 6), den: hn, stu: luiNgay(hn, 13), sden: luiNgay(hn, 7), sgio: gio, chu: '7 ngày trước đó (cùng giờ)' };
  if (k === 'thang') { var dau = hn.slice(0, 8) + '01', cuoi = luiNgay(dau, 1), den = cuoi.slice(0, 8) + hn.slice(8); return { tu: dau, den: hn, stu: cuoi.slice(0, 8) + '01', sden: den > cuoi ? cuoi : den, sgio: gio, chu: 'cùng kỳ tháng trước' }; }
  return { tu: hn, den: hn, stu: luiNgay(hn, 1), sden: luiNgay(hn, 1), sgio: gio, chu: 'hôm qua cùng giờ' };
}
