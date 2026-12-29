// BẢN THỬ 18/12 – dữ liệu MẪU cho /booth › Tài chính (tai-chinh.js). Chỉ dùng cho demo/kiểm thử, không gọi máy chủ.
// Mọi con số là BỊA, chỉ đúng về dạng dữ liệu. Doanh thu từng ca là số ngẫu nhiên quanh mức trung bình bịa.
//   window.TaiChinhMau.hoaVon()  → cùng dạng máy chủ sẽ trả cho lệnh 'tcHoaVon'
//   window.TaiChinhMau.dongTien({th}) → cùng dạng lệnh 'tcDongTien'
(function () {
  function p2(n) { return ('0' + n).slice(-2); }
  function iso(d) { return d.getUTCFullYear() + '-' + p2(d.getUTCMonth() + 1) + '-' + p2(d.getUTCDate()); }
  function nd(s) { return new Date(s + 'T00:00:00Z'); }
  function cong(s, n) { return iso(new Date(nd(s).getTime() + n * 864e5)); }
  function thu(s) { return nd(s).getUTCDay(); }
  function loai(s) { var t = thu(s); return t === 0 || t === 6 ? 'T7-CN' : t === 5 ? 'T6' : 'T2-T5'; }
  var seed = 7; function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
  var HOM = '2026-12-18';
  // Kho công khai: không chép số hay tên thật vào đây.
  // [giờ, NV định mức, DT TB ca, % ngày có khách, giờ BV trong ca]
  var CA = {
    CN1: { 'T2-T5': [[4, 1, 60000, .6, 0], [4, 1, 100000, .8, 0], [5, 2, 200000, 1, 0]], T6: [[4, 1, 900000, .8, 0], [4, 1, 500000, .9, 0], [6, 2, 1000000, .9, 0]], 'T7-CN': [[5, 1, 300000, .9, 0], [4, 2, 400000, 1, 0], [6, 2, 1000000, 1, 0]] },
    CN2: { 'T2-T5': [[4, 2, 50000, .7, 1.5], [4, 2, 120000, .9, 4], [5, 2, 250000, 1, 4.5]], T6: [[4, 2, 700000, .8, 1.5], [4, 2, 650000, 1, 4], [6, 3, 1800000, .9, 5.5]], 'T7-CN': [[5, 2, 500000, 1, 3.5], [4, 3, 550000, 1, 4], [6, 4, 1700000, 1, 5.5]] },
    CN3: { 'T2-T5': [[4, 1, 120000, .9, 1.5], [4, 2, 220000, 1, 4], [5, 2, 350000, 1, 4.5]], T6: [[4, 1, 1100000, 1, 1.5], [4, 2, 1500000, .9, 4], [6, 2, 2000000, .9, 5.5]], 'T7-CN': [[5, 2, 1000000, 1, 3.5], [4, 2, 1500000, 1, 4], [6, 2, 1800000, 1, 5.5]] }
  };
  var LUONG_GIO = { CN1: 20000, CN2: 20000, CN3: 20000 }, BV_GIO = { CN2: 25000, CN3: 25000 };
  var NV = { CN1: ['Bạn A', 'Bạn B', 'Bạn C', 'Bạn D', 'Bạn E'], CN2: ['Bạn G', 'Bạn H', 'Bạn I', 'Bạn K', 'Bạn L'], CN3: ['Bạn M', 'Bạn N', 'Bạn O', 'Bạn P', 'Bạn Q'] };
  // Chi phí cố định THÁNG theo chi nhánh (không gồm lương ca và bảo vệ theo giờ). [tên, số, nhóm] cd cố định · dc điều chỉnh
  var CO_DINH = {
    CN1: [['Thuê mặt bằng', 20000000, 'cd'], ['Điện nước', 4000000, 'cd'], ['Bảo hiểm quản lý', 500000, 'cd'], ['Vận hành', 5000000, 'cd'], ['Bảo vệ', 6000000, 'cd'], ['Kế toán', 500000, 'cd'], ['Lương quản lý', 5000000, 'cd'], ['Chị Hằng trả điện', -500000, 'dc']],
    CN2: [['Điện nước', 8000000, 'cd'], ['Thuê mặt bằng', 30000000, 'cd'], ['Bảo hiểm quản lý', 500000, 'cd'], ['Vận hành', 7000000, 'cd'], ['Kế toán', 500000, 'cd'], ['Lương quản lý', 5000000, 'cd'], ['Wings trả lại', -10000000, 'dc']],
    CN3: [['Thuê mặt bằng', 10000000, 'cd'], ['Điện nước', 5000000, 'cd'], ['Bảo hiểm quản lý', 500000, 'cd'], ['Vận hành', 9000000, 'cd'], ['Kế toán', 500000, 'cd'], ['Lương quản lý', 5000000, 'cd']]
  };
  function hoaVon() {
    seed = 7; var ds = [], tu = '2026-10-19';
    for (var d = tu; d <= HOM; d = cong(d, 1)) {
      Object.keys(CA).forEach(function (cn) {
        CA[cn][loai(d)].forEach(function (r, i) {
          if (d === HOM && i > 0) return;   // hôm nay mới chốt Ca 1
          var co = rnd() < r[3], heSo = 0.45 + rnd() * 1.1, mua = d >= '2026-12-01' ? 1.08 : 1, dt = co ? Math.round(r[2] * 1.75 * heSo * mua / 10000) * 10000 : 0;
          var nv = r[1] + (r[1] > 1 && rnd() < 0.08 ? -1 : 0), ten = [], o = Math.floor(rnd() * NV[cn].length);
          for (var k = 0; k < nv; k++) ten.push(NV[cn][(o + k) % NV[cn].length]);
          var thuong = dt >= 1500000 ? 20000 * nv : 0;
          ds.push({ d: d, cn: cn, ca: 'Ca ' + (i + 1), loai: loai(d), gio: r[0], nv: ten, luong: r[0] * LUONG_GIO[cn] * nv, thuong: thuong, dt: dt, bv: cn === 'CN1' ? 0 : Math.round(r[4] * BV_GIO[cn] * 1.08), nvDm: r[1] });
        });
      });
    }
    return { hom: HOM, cap: HOM + ' 09:20:00', tu: tu, ca: ds, coDinh: CO_DINH, bienDoi: [['Giấy in', 0.05], ['Bọc ảnh, phong bì, seal', 0.01]],
      gioCa: { 'T2-T5': [4, 4, 5], T6: [4, 4, 6], 'T7-CN': [5, 4, 6] }, luongGio: LUONG_GIO, nguong: { them: 250000 } };
  }
  // Dòng tiền công ty = TK MB công ty + tiền mặt két + phong bì chưa nhận. Thực tới hôm nay, dự báo tới 15 tháng sau.
  function dongTien() {
    seed = 11; var ngay = [], du = 110000000, thang = '2026-12';
    var LICH = {   // khoản ra cố định theo ngày (số bịa)
      '2026-12-01': [['giay', 15000000, 'Giấy in lô 01/12']],
      '2026-12-03': [['luong', 60000000, 'Lương T11'], ['bv', 20000000, 'Bảo vệ T11'], ['dn', 4000000, 'Điện CN1 T11'], ['dn', 8000000, 'Điện CN2 T11'], ['thue', 30000000, 'Thuê CN2 T12']],
      '2026-12-05': [['vh', 2000000, 'Bảo hiểm quản lý']],
      '2026-12-08': [['boc', 3000000, 'Bọc ảnh, phong bì, seal']],
      '2026-12-10': [['thue', 15000000, 'Thuê, điện, nước CN3']],
      '2026-12-15': [['thue', 20000000, 'Thuê CN1 T12']],
      '2026-12-22': [['giay', 10000000, 'Giấy in (dự kiến)']],
      '2027-01-03': [['luong', 70000000, 'Lương T12 (dự phóng tab Lương)'], ['bv', 20000000, 'Bảo vệ T12'], ['dn', 4000000, 'Điện CN1 T12'], ['dn', 8000000, 'Điện CN2 T12'], ['thue', 30000000, 'Thuê CN2 T1']],
      '2027-01-10': [['thue', 15000000, 'Thuê CN3 T1']],
      '2027-01-15': [['thue', 20000000, 'Thuê CN1 T1']]
    };
    var VAO = { '2026-12-03': [['von', 90000000, 'Chủ nộp thêm']], '2026-12-05': [['khac', 12000000, 'Wings + chị Hằng trả']], '2027-01-05': [['khac', 12000000, 'Wings + chị Hằng trả (dự kiến)']] };
    for (var d = thang + '-01'; d <= '2027-01-15'; d = cong(d, 1)) {
      var l = loai(d), tb = l === 'T7-CN' ? 9000000 : l === 'T6' ? 8000000 : 4000000, thuc = d <= HOM;
      var dt = thuc ? Math.round(tb * (0.7 + rnd() * 0.6) / 1e4) * 1e4 : tb * (d >= '2027-01-01' ? 0.8 : 1);
      if (d === HOM) dt = Math.round(dt * 0.35);
      var v = { ck: dt - Math.round(dt * 0.02), coc: Math.round(dt * 0.02) }, r = { vh: thuc ? Math.round((500000 + rnd() * 900000) / 1e4) * 1e4 : 900000 }, ghi = [];
      (VAO[d] || []).forEach(function (x) { v[x[0]] = (v[x[0]] || 0) + x[1]; ghi.push(['+', x[2], x[1]]); });
      (LICH[d] || []).forEach(function (x) { r[x[0]] = (r[x[0]] || 0) + x[1]; ghi.push(['-', x[2], x[1]]); });
      var tv = 0, tr = 0; Object.keys(v).forEach(function (k) { tv += v[k]; }); Object.keys(r).forEach(function (k) { tr += r[k]; });
      du += tv - tr; ngay.push({ d: d, thuc: thuc, vao: v, ra: r, tv: tv, tr: tr, du: du, ghi: ghi });
    }
    var sap = []; Object.keys(LICH).forEach(function (d) { if (d > HOM) LICH[d].forEach(function (x) { sap.push({ d: d, ten: x[2], so: x[1], loai: x[0] }); }); });
    var N = ngay.filter(function (x) { return x.d === HOM; })[0], b = MB.ds[0], dau = ngay.filter(function (x) { return x.d === '2026-12-02'; })[0], bu = b ? b.so - N.du : 61200000 - dau.du; ngay.forEach(function (x) { x.du += bu; });
    return { th: thang, hom: HOM, dauKy: 110000000, ngay: ngay, sap: sap, neo: b ? { so: b.so, ngay: HOM } : { so: 61200000, ngay: '2026-12-02' }, tyCK: 0.62, tm: { thu: 41300000, chi: 2150000, phongBi: pbXem().tong },
      chuaKhop: b ? [{ d: '2026-12-15', ten: 'Phí dịch vụ kế toán', so: 2000000 }] : [], mb: { ds: MB.ds.slice(), thayRa: !!b, tu: b ? '2026-12-17' : '', tot: b ? Date.parse(HOM + 'T14:00:00+07:00') : 0 }, pb: pbXem(),
      tenVao: { ck: 'Khách chuyển khoản', coc: 'Cọc đặt lịch', khac: 'Wings, chị Hằng trả', von: 'Chủ nộp thêm' },
      tenRa: { luong: 'Lương NV + quản lý', bv: 'Bảo vệ', thue: 'Thuê mặt bằng', dn: 'Điện nước', giay: 'Giấy in', boc: 'Bọc ảnh, phong bì', vh: 'Vận hành (wifi, phần mềm, marketing, sửa chữa, bảo hiểm)' } };
  }
  // 26/12 số dư MB + phong bì (số bịa). Giữ trạng thái trong trang để bấm thử
  var MB = { ds: [], id: 0 }, PB = [['CN1', 12, 1200000], ['CN1', 14, 850000], ['CN1', 17, 2310000], ['CN2', 13, 940000], ['CN2', 16, 1500000], ['CN3', 11, 3100000], ['CN3', 13, 4250000], ['CN3', 15, 760000], ['CN3', 17, 2900000], ['CN1', 7, 1010000, 1], ['CN1', 8, 990000, 1], ['CN2', 9, 1130000, 1], ['CN3', 9, 2000000, 1],
    ['CN1', 1, 1300000, 1], ['CN1', 5, 2650000, 1], ['CN2', 2, 720000, 1], ['CN2', 6, 1880000, 1], ['CN3', 4, 3300000, 1], ['CN3', 6, 5120000, 1], ['CN1', -1, 1450000, 1], ['CN3', -2, 2700000, 1]]
    .map(function (x) { return { cn: x[0], ngay: new Date(Date.UTC(2026, 11, x[1])).toISOString().slice(0, 10), ca: 'Ca 3', so: x[2], dem: null, nhan: !!x[3], ghi: '' }; });
  var NOP = [{ id: 1, luc: '2026-12-07 10:20:00', tong: 4150000, ds: [['CN1', '2026-11-29', 'Ca 3', 1450000], ['CN3', '2026-11-28', 'Ca 3', 2700000]] }];
  var nopId = 1;
  function tcPBNop(a) {
    var da = pbXem().da, khop = a.ds.length && a.ds.length === da.length && a.ds.every(function (x) { return da.some(function (y) { return y.cn === x.cn && y.ngay === x.ngay && y.ca === x.ca && (y.dem != null ? y.dem : y.so) === x.so; }); });
    if (!khop) throw new Error('Danh sách phong bì vừa đổi, tải lại trang rồi bấm lại');   // như máy chủ
    var t = a.ds.reduce(function (s, x) { return s + x.so; }, 0), id = ++nopId; NOP.unshift({ id: id, luc: HOM + ' 15:30:00', tong: t, ds: a.ds.map(function (x) { return [x.cn, x.ngay, x.ca, x.so]; }) }); return { pb: pbXem(), id: id, n: a.ds.length, tong: t };
  }
  function tcPBNopBo(a) { if (!NOP.length || NOP[0].id !== a.id) throw new Error('Lần nộp này không bỏ được nữa, tải lại trang'); NOP = NOP.filter(function (x) { return x.id !== a.id; }); return { pb: pbXem() }; }
  function pbXem() { var c = PB.filter(function (x) { return !x.nhan; }); return { tong: c.reduce(function (s, x) { return s + x.so; }, 0), cho: c, da: PB.filter(function (x) { return x.nhan && !NOP.some(function (n) { return n.ds.some(function (y) { return y[0] === x.cn && y[1] === x.ngay; }); }); }), nop: NOP.slice(), lech: [] }; }
  function tcMBSoDu(a) { var t = dongTien().ngay.filter(function (x) { return x.d === HOM; })[0].du; MB.ds.unshift({ id: ++MB.id, so: a.so, luc: HOM + ' 14:05:00', tinh: Math.round(t) }); var d = dongTien(); d.vua = { id: MB.id, so: a.so, tinh: Math.round(t), lech: a.so - Math.round(t) }; return d; }
  function tcMBBo(a) { MB.ds = MB.ds.filter(function (x) { return x.id !== a.id; }); return dongTien(); }
  function tcPBNhan(a) {
    var c = PB.filter(function (x) { return a.ds.some(function (y) { return y.cn === x.cn && y.ngay === x.ngay && y.ca === x.ca; }); }), t = c.reduce(function (s, x) { return s + x.so; }, 0);
    if (!a.nhan && !c.every(function (x) { return pbXem().da.indexOf(x) >= 0; })) throw new Error('Phong bì này đã nộp ngân hàng, bỏ lần nộp đó trước rồi mới bỏ tick');
    c.forEach(function (x) { x.nhan = !!a.nhan; x.dem = a.nhan && a.dem != null && a.dem !== x.so ? a.dem : null; x.ghi = a.nhan && a.ghi || ''; });
    return { pb: pbXem(), nhan: a.nhan, n: c.length, tong: t, lech: a.dem != null ? a.dem - t : 0 };
  }
  window.TaiChinhMau = { hoaVon: hoaVon, dongTien: dongTien, tcMBSoDu: tcMBSoDu, tcMBBo: tcMBBo, tcPBNhan: tcPBNhan, tcPBNop: tcPBNop, tcPBNopBo: tcPBNopBo };
})();
