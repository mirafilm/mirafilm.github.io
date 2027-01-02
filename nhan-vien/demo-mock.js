// BẢN THỬ app nhân viên với DỮ LIỆU MẪU – chạy hoàn toàn trong trình duyệt, không gọi máy chủ, không ghi Sheets.
// Nạp trước script chính của nhan-vien/index.html; api() thấy window.MF_DEMO thì gọi vào đây.
(function () {
  var p2 = function (n) { return ('0' + n).slice(-2); };
  function bayVN() { return new Date(Date.now() + 7 * 3600e3); }
  function hom() { return bayVN().toISOString().slice(0, 10); }
  function luc() { return bayVN().toISOString().replace('T', ' ').slice(0, 19); }
  function gioNay() { return bayVN().toISOString().slice(11, 16); }
  function cong(d, n) { return new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10); }
  function ngayNhan(d) { var x = new Date(d + 'T00:00:00Z'); return ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][x.getUTCDay()] + ' ' + d.slice(8, 10) + '/' + d.slice(5, 7); }
  function phutCong(g, n) { var m = +g.slice(0, 2) * 60 + +g.slice(3, 5) + n; return p2(Math.floor(m / 60) % 24) + ':' + p2(m % 60); }
  function caHT() { var g = gioNay(); return g < '04:00' ? { ngay: cong(hom(), -1), ca: 'Ca 3' } : { ngay: hom(), ca: g >= '17:30' ? 'Ca 3' : g >= '13:30' ? 'Ca 2' : 'Ca 1' }; }
  function loi(t) { throw new Error(t); }
  // Mốc thưởng mẫu (bản thật máy chủ đọc từ tab Danh mục thưởng)
  function mocMau(k) { var m = {}; [['A', 3, 0], ['B', 3, 0], ['C', 4, 0], ['D', 4, 0], ['E', 4, 0], ['F', 5, 1], ['Nghỉ bù ca 1&2', 4.5, 2], ['Nghỉ bù ca 3', 6, 2], ['Lễ ca 1&2', 6, 1], ['Lễ ca 3', 8, 1]].forEach(function (x) { m[x[0]] = [[30, 50, 100], [60, 100, 150], [45, 75, 125]][x[2]].map(function (t, i) { return [Math.round((x[1] + i / 2) * k * 1e6), t * 1000]; }); }); return m; }
  var MOC = { CN1: mocMau(1), CN2: mocMau(1.2), CN3: mocMau(1) };
  // 29/12 giờ cả năm (gio-nam.js), số bịa: ?gio=thieu | du | moi | ql | t1 (sang tháng 1, thiếu giờ) | t1du (tháng 1, đang được cộng)
  function kyMau(thang, tu, gio, qua) { return { thang: thang, tu: tu, gio: gio, con: Math.max(0, 500 - gio), muc: 1000, qua: !!qua }; }
  function namMau(nam, tong, ky, truoc, cong) { return { nam: nam, tong: tong, truoc: truoc ? { nam: nam - 1, tong: truoc } : null, tn: ky ? { min: 500, cong: cong || 0, ky: ky } : null }; }
  var GIO_NAM = {
    thieu: namMau(2026, 380, [kyMau('2027-01', '2026-01', 380), kyMau('2027-07', '2026-07', 180)]),
    du: namMau(2026, 1010, [kyMau('2027-01', '2026-01', 1010), kyMau('2027-07', '2026-07', 525)]),
    moi: namMau(2026, 320, [kyMau('2027-10', '2026-10', 270)]),
    ql: namMau(2026, 1020, null),
    t1: namMau(2027, 24, [kyMau('2027-01', '2026-01', 380, true), kyMau('2027-07', '2026-07', 204), kyMau('2028-01', '2027-01', 24)], 380),
    t1du: namMau(2027, 24, [kyMau('2027-01', '2026-01', 1010, true), kyMau('2027-07', '2026-07', 549), kyMau('2028-01', '2027-01', 24)], 1010, 1000)
  };
  var VAI = 'nv'; try { VAI = localStorage.getItem('mfdemo_vai') || 'nv'; } catch (e) { }
  var S = {
    dangNhap: true, ten: VAI === 'ql' ? 'Ngọc Anh' : VAI === 'ql2' ? 'Hoa Trúc' : 'Vân Uyên', ql: VAI === 'ql' || VAI === 'ql2', qlCN: VAI === 'ql' ? ['CN1', 'CN3'] : VAI === 'ql2' ? ['CN2'] : [], dangCa: null,
    caCu: [{ thieu: 1, id: 51, cn: 'CN1', ngay: cong(hom(), -1), ca: 'Ca 3', bao: '' }, { cn: 'CN1', ngay: cong(hom(), -1), vao: cong(hom(), -1) + ' 09:31:00', ra: cong(hom(), -1) + ' 13:30:00', ghi: '' }, { cn: 'CN1', ngay: cong(hom(), -1), vao: cong(hom(), -1) + ' 13:28:00', ra: cong(hom(), -1) + ' 17:34:00', ghi: '' }, { cn: 'CN3', ngay: cong(hom(), -2), vao: cong(hom(), -2) + ' 09:25:00', ra: cong(hom(), -2) + ' 13:31:00', ghi: '' }],
    ghi: [{ id: 1, luc: hom() + ' 13:30:00', ten: 'Hoa Trúc', cn: 'CN1', loai: 'ca', nd: 'Khách Linh (0912…) hẹn 19h quay lại lấy ảnh in thêm, ảnh để ở ngăn kéo quầy.', xong: '', xong_boi: '' },
      { id: 2, luc: hom() + ' 11:05:00', ten: 'Bảo Hân', cn: 'CN1', loai: 'ql', nd: 'Còn 1 xấp bọc ảnh 6x9, kẹp tóc nơ đỏ hết.', xong: '', xong_boi: '' }],
    tb: [{ id: 3, luc: hom() + ' 14:10:00', cn: 'CN1', nd: '🖨️ Máy in The Elevator còn 28 tờ, chuẩn bị thay giấy.', xong: '' }, { id: 2, luc: hom() + ' 09:41:00', cn: 'CN3', nd: '✅ The Marquee (CN3) đã mở', xong: '' }, { id: 1, luc: hom() + ' 09:32:00', cn: 'CN3', nd: '✅ The Spotlight (CN3) đã mở', xong: '' }],
    suCo: [], cc: {}, chi: {}, idChi: 10, idGhi: 10, ht: null,
    doi: [{ id: 99, luc: hom() + ' 12:40:00', ten: 'Huỳnh Như', cn: 'CN1', ngay: hom(), ca: 'Ca 3', gio: '17:30 - 22:30', loai: 'doi', thay: 'Bảo Hân', ly_do: 'Bảo Hân ốm', sau_bd: 0, tt: 'cho', ql_gc: '' }],
    dk: {}, // 'CN|r' → [{ten, tt}]
  };
  // 12/12 bản thử Phòng selfbooth: ?sb=1 → nhân viên Thu Tâm đang trong ca CN2, 2 phòng selfbooth giả lập
  var SB = null;
  try { if (/[?&]sb=1/.test(location.search) || localStorage.getItem('mfdemo_sb')) {
    S.ten = 'Thu Tâm'; S.dangCa = { id: 3, cn: 'CN2', vao: hom() + ' 13:31:00', ca: 'Ca 2', kt: hom() + ' 17:30:00', vt: 'ok' };
    var t0 = Date.now() / 1000;
    var hm = function (gy) { return new Date(Date.now() + gy * 1000).toLocaleTimeString('en-GB', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit' }); };
    SB = [{ may: 'DESKTOP-P5FLIU4', phong: 'The Prologue', tt: 'chay', ten: 'Chị Lan', goi: 10, so: 38, chup: 3, het: t0 + 412, bu: 0, nk: [hm(-188) + ' Bắt đầu (quầy)'] },
      { may: 'DRAMA-CN2', phong: 'The Drama', tt: 'cho', ten: 'Nhóm Minh Thư', goi: 15, so: 0, chup: 0, het: null, bu: 0, nk: [hm(-60) + ' Bắt đầu Nhóm Minh Thư (quầy)'] }];
  } } catch (e) { }
  // 14/12 bản thử chế độ Admin: ?sb=1&adm=1 → admin Hào, không trong ca, Prologue trống (bấm Chụp test), Drama đang chụp
  var ADM = /[?&]adm=1/.test(location.search);
  if (ADM && SB) { S.ten = 'Hào'; S.dangCa = null; S.ql = true; S.qlCN = ['CN1', 'CN2', 'CN3'];
    SB[0] = { may: 'DESKTOP-P5FLIU4', phong: 'The Prologue', tt: 'ranh', cuoi: { ten: 'Quang', so: 23 }, goi: 0, so: 0, chup: 0, het: null, bu: 0, nk: [] };
    SB[1] = { may: 'DRAMA-CN2', phong: 'The Drama', tt: 'chay', ten: 'Nhóm Minh Thư', goi: 15, so: 41, chup: 5, het: Date.now() / 1000 + 523, bu: 0, nk: [] }; }
  function sbXem() {
    var bay = Date.now() / 1000;
    return { bay: Date.now(), ds: SB.map(function (r) {
      var con = r.tt === 'dung' ? r.conDung : r.het != null ? Math.max(0, r.het - bay) : null;
      if (r.tt === 'chay' && con <= 0) { r.tt = 'het'; }
      return { may: r.may, phong: r.phong, giay: 1, tuoi: 0, nk: r.nk.slice().reverse(), yc: r.yc ? { ai: r.yc.ai, goi: r.yc.goi, giay: Math.round(Date.now() / 1000 - r.yc.luc) } : null, tt: { tt: r.tt, cuoi: r.cuoi, ten: r.ten, goi: r.goi, so: r.so, chup: r.chup, chup_thu: 5, con: con, them: r.bu, bu_toi_da: 5, tether: 'ok', obs: 'ok' } };
    }) };
  }
  function sbLenh(a) {
    var r = SB.filter(function (x) { return x.may === a.may; })[0], bay = Date.now() / 1000, g = gioNay();
    if (a.lenh === 'moPhong') { r.tt = 'thu'; r.nk.push(g + ' Mở phòng (' + S.ten + ')'); }
    if (a.lenh === 'tamDung') { r.conDung = Math.max(0, r.het - bay); r.tt = 'dung'; r.nk.push(g + ' Tạm dừng (' + S.ten + ')'); }
    if (a.lenh === 'tiepTuc') { r.het = bay + r.conDung; r.tt = 'chay'; r.nk.push(g + ' Tiếp tục (' + S.ten + ')'); }
    if (a.lenh === 'chayNgay') { r.het = bay + r.goi * 60 + 15; r.tt = 'chay'; r.nk.push(g + ' Chạy giờ ngay (' + S.ten + ')'); }
    if (a.lenh === 'buGio') { if (r.bu + a.phut > 5) loi('Bù tối đa 5 phút mỗi lượt – cần thêm thì báo quản lý'); r.bu += a.phut; if (r.tt === 'dung') r.conDung += a.phut * 60; else { r.het = Math.max(r.het, bay) + a.phut * 60; r.tt = 'chay'; } r.nk.push(g + ' Bù +' + a.phut + '′ – ' + a.ly + ' (' + S.ten + ')'); }
    return { ok: true };
  }
  try { if (localStorage.getItem('mfdemo_noi')) S.dangCa = { id: 2, cn: 'CN1', vao: hom() + ' 17:30:00', ca: 'Ca 3', kt: hom() + ' 22:30:00', vt: 'ok', noi: 'Ca 2' }; } catch (e) { }   // 10/12 bản thử nối ca tự động
  var MAY = [{ phong: 'The Pop Art - Grunge', cn: 'CN1', man: 'cho', giay: 612, loi: '', phut: 1 }, { phong: 'The Velvet Noir', cn: 'CN1', man: 'cho', giay: 340, loi: '', phut: 1 },
    { phong: 'The Elevator', cn: 'CN1', man: 'in', giay: 28, loi: '', phut: 2 }, { phong: 'The Spotlight', cn: 'CN3', man: 'cho', giay: 700, loi: '', phut: 1 }, { phong: 'The Marquee', cn: 'CN3', man: '', giay: -1, loi: '', phut: 47 }];
  var DS_NV = { CN1: ['Vân Uyên', 'Hoa Trúc', 'Bảo Hân', 'Huỳnh Như', 'Ngọc Anh'], CN2: ['Thế Hùng', 'Thu Tâm', 'Bích Ngọc', 'Ngọc Anh'], CN3: ['Vân Uyên', 'Kim Thoa', 'Tuấn Kiệt', 'Ngọc Anh'] };
  var VIEC = [{ c: 'E', ten: 'MỞ TIỆM', mo: 'Đèn đúng màu · Chụp thông số camera · Gửi ảnh đầu ca', ca: 'Ca 1', loai: 'tick', ds: [] },
    { c: 'F', ten: 'TRONG CA', mo: 'Xịt khử mùi phụ kiện · Lau gương', ca: 'Mọi ca', loai: 'tick', ds: [] },
    { c: 'G', ten: 'CA 3 – TỐI', mo: 'Bật đèn bảng hiệu · Về: gửi ảnh, tắt công tắc, khoá cổng', ca: 'Ca 3', loai: 'tick', ds: [] },
    { c: 'H', ten: 'HÓA ĐƠN', mo: 'Máy tự xuất, không cần tick', ca: 'Máy tự xuất', loai: 'tick', ds: [] },   // 02/01: máy chủ tự xuất hoá đơn CK, dòng 2 tab Tick không phải tên ca → app không hiện
    { c: 'I', ten: 'ẢNH KHÁCH', mo: 'Chọn 1 trong 3, không để trống', ca: 'Mọi ca', loai: 'tick', ds: [], tu: 'story', st: { album: 12, dongY: 5, khong: 2, chua: 5 }, gt: 'Story 5/12 đồng ý' }];   // 15/12: máy tự điền
  var KHOAN = ['Rác', 'Sửa chữa & Bảo trì', 'Bọc ảnh/phong bì/seal wax', 'Mua hàng Shopee', 'Khác'];
  // lượt khách
  var PHONG = { CN1: ['The Pop Art - Grunge', 'The Velvet Noir', 'The Elevator'], CN3: ['The Marquee', 'The Cabin', 'The Spotlight'], CN2: ['The Prologue (Self-booth)', 'The Drama', 'The Reverie', 'The Classic'] };
  var K = {};
  function khoiTaoK(cn) {
    if (K[cn]) return K[cn];
    var g = gioNay(), so = 1, ve = function (p, tt, phutTruoc, ten, sdt) { var n = so++; return { ma: cn + 'v' + n, p: p, nhan: p + '.' + p2(n), ten: ten || '', sdt: sdt || '', tt: tt, bc: phutCong(g, -phutTruoc) + ':00', thu: n }; };
    var lich = function (p, gio, ten, tt, tien) { return { ma: 'MF' + cn.slice(2) + '-' + hom().slice(5, 7) + hom().slice(8, 10) + '-' + p2(Math.floor(Math.random() * 90) + 10), p: p, phong: PHONG[cn][p - 1], ten: ten, sdt: '09** *** ' + Math.floor(100 + Math.random() * 899), gio: gio, phut: 10, tien: tien || 50000, tt: tt, ngay: hom() }; };
    K[cn] = {
      ve: [ve(1, 'goi', 9, 'Hà', '0903 *** 111'), ve(1, 'cho', 6, 'Chị Hà', '0912 *** 452'), ve(1, 'cho', 3), ve(2, 'cho', 5, 'Minh Thư', '0938 *** 207'), ve(1, 'xong', 40), ve(2, 'xong', 30)],
      lich: [lich(1, phutCong(g, 12), 'Linh', 'da_xn'), lich(3, phutCong(g, 25), 'Quốc Bảo', 'da_xn'), lich(2, phutCong(g, -2), 'An Nhiên', 'checkin')],
      choCK: [lich(3, phutCong(g, 70), 'Minh', 'cho_ck'), Object.assign(lich(1, phutCong(g, 95), 'Thảo Vy', 'cho_ck'), { gy: phutCong(g, -4) })],
      sap: [Object.assign(lich(1, '10:00', 'Gia Hân', 'da_xn'), { ngay: cong(hom(), 1) }), Object.assign(lich(2, '15:30', 'Đức Anh', 'da_xn'), { ngay: cong(hom(), 1) }), Object.assign(lich(3, '19:00', 'Khánh Linh', 'da_xn'), { ngay: cong(hom(), 2) })],
      soTiep: so, xongP: {}
    };
    K[cn].ve[0].gg = phutCong(g, -9) + ':00';
    return K[cn];
  }
  function mdl(v) { return { ma: v.ma, ten: v.ten, sdt: v.sdt, gio: v.gio, phut: v.phut, tien: v.tien, tt: v.tt, ttNhan: v.tt, gy: v.gy || '', phong: v.phong, ngayNhan: v.ngay === hom() ? 'Hôm nay' : ngayNhan(v.ngay), ra: v.tt === 'goi' || v.tt === 'checkin' ? phutCong(v.gio, 10) : '', xh: false, tq: 0, maDoi: v.tt === 'da_xn' ? 'K7P2XM' : '' }; }
  function bsNV(cn) {
    var k = khoiTaoK(cn);
    return { ten: { CN1: 'CN 169 Đinh Tiên Hoàng, Q1', CN2: 'CN 270F Võ Thị Sáu, Q3', CN3: 'CN Q5' }[cn], ngay: hom(), maQuay: String(4000 + (+hom().slice(8, 10)) * 37 % 999), url: 'https://mirafilm.vn/', site: '', gio: gioNay() + ':00',
      phong: PHONG[cn].map(function (ten, i) {
        var p = i + 1, cung = k.ve.filter(function (x) { return x.p === p; }), dlP = k.lich.filter(function (v) { return v.p === p; });
        var dgDL = dlP.filter(function (v) { return v.tt === 'goi'; })[0], dg = cung.filter(function (x) { return x.tt === 'goi'; });
        var t = gioNay(), cho = cung.filter(function (x) { return x.tt === 'cho'; }).sort(function (a, b) { return a.thu - b.thu; });
        return { p: p, ten: ten, sb: /self-booth/i.test(ten) ? [5, 10, 15] : [],
          dangGoi: dgDL ? [{ ma: dgDL.ma, nhan: 'Đặt ' + dgDL.gio, ten: dgDL.ten, sdt: dgDL.sdt, vao: t, ra: phutCong(t, 10) }] : dg.map(function (x) { return { ma: x.ma, nhan: x.nhan, ten: x.ten, sdt: x.sdt, vao: String(x.gg || '').slice(0, 5), ra: phutCong(String(x.gg || t).slice(0, 5), 10), p: x.pc }; }),
          cho: cho.map(function (x, j) { return { ma: x.ma, nhan: x.nhan, ten: x.ten, sdt: x.sdt, bc: x.bc, gg: '', vao: phutCong(t, 10 * (j + 1)), ra: phutCong(t, 10 * (j + 2)) }; }),
          boQua: cung.filter(function (x) { return x.tt === 'boqua'; }).map(function (x) { return { ma: x.ma, nhan: x.nhan, ten: x.ten, sdt: x.sdt }; }),
          xong: cung.filter(function (x) { return x.tt === 'xong'; }).length + (k.xongP[p] || 0), lich: dlP.filter(function (v) { return v.tt !== 'huy'; }).sort(function (a, b) { return a.gio < b.gio ? -1 : 1; }).map(mdl) };
      }),
      choCK: k.choCK.map(mdl), sap: k.sap.map(mdl) };
  }
  function bsLenh(cn, l, p, ma, x) {
    var k = khoiTaoK(cn), t = gioNay();
    var dong = function (tt) {
      k.ve.filter(function (v) { return v.p === p && v.tt === 'goi'; }).forEach(function (v) { v.tt = tt; });
      k.lich.filter(function (v) { return v.p === p && v.tt === 'goi'; }).forEach(function (v) { if (tt === 'boqua') v.tt = 'checkin'; else { v.tt = 'huy'; k.xongP[p] = (k.xongP[p] || 0) + 1; } });
    };
    var tiep = function () {
      var dl = k.lich.filter(function (v) { return v.p === p && v.tt === 'checkin'; })[0]; if (dl) { dl.tt = 'goi'; return; }
      var n = k.ve.filter(function (v) { return v.p === p && v.tt === 'cho'; }).sort(function (a, b) { return a.thu - b.thu; })[0]; if (n) { n.tt = 'goi'; n.gg = t + ':00'; }
    };
    var ve = k.ve.filter(function (v) { return v.ma === ma; })[0], dlv = k.lich.concat(k.choCK, k.sap).filter(function (v) { return v.ma === ma; })[0];
    if (l === 'goi') { dong('xong'); tiep(); }
    else if (l === 'boqua') { dong('boqua'); tiep(); }
    else if (l === 'goilai' && ve) { dong('xong'); ve.tt = 'goi'; ve.gg = t + ':00'; }
    else if (l === 'don' && ve) { ve.thu = Math.min.apply(null, k.ve.map(function (v) { return v.thu; })) - 1; }
    else if (l === 'checkin' && dlv) dlv.tt = 'checkin';
    else if (l === 'goidl' && dlv) { dong('xong'); dlv.tt = 'goi'; }
    else if ((l === 'xn' || l === 'xnql') && dlv) { if (!S.ql) loi('Chỉ quản lý được xác nhận cọc'); k.choCK = k.choCK.filter(function (v) { return v !== dlv; }); dlv.tt = 'da_xn'; dlv.gy = ''; k.lich.push(dlv); }
    else if (l === 'boxn' && dlv) { if (!S.ql) loi('Chỉ quản lý'); if (dlv.tt === 'da_xn') { k.lich = k.lich.filter(function (v) { return v !== dlv; }); dlv.tt = 'cho_ck'; k.choCK.push(dlv); } else dlv.tt = 'da_xn'; }
    else if (l === 'phut' && ve) ve.pc = +x;
    return bsNV(cn);
  }
  // chốt ca
  function keyCC(a) { return a.cn + '|' + a.ngay + '|' + a.ca; }
  function caTruoc(cn, ngay, ca) {
    var i = ['Ca 1', 'Ca 2', 'Ca 3'].indexOf(ca), tr = i > 0 ? { ngay: ngay, ca: 'Ca ' + i } : { ngay: cong(ngay, -1), ca: 'Ca 3' }, g = S.cc[cn + '|' + tr.ngay + '|' + tr.ca];
    return g ? { so: g.v.banGiao - (g.v.chuLay || 0), nguon: 'app' } : { so: 8000000, nguon: 'sheets' };
  }
  function ccMo(a) {
    var ht = caHT(), cn = S.ql ? (a.cn || 'CN1') : 'CN1', ngay = S.ql ? (a.ngay || ht.ngay) : ht.ngay, ca = S.ql ? (a.ca || ht.ca) : ht.ca, k = keyCC({ cn: cn, ngay: ngay, ca: ca }), tr = caTruoc(cn, ngay, ca), g = S.cc[k];
    return { cn: cn, ngay: ngay, ca: ca, hienTai: ht, cn2: cn === 'CN2', caTruoc: cn === 'CN3' ? 8720000 : tr.so, nguonTruoc: tr.nguon, ckBooth: ca === 'Ca 1' ? 180000 : ca === 'Ca 2' ? 90000 : 270000, ckBoothLuot: ca === 'Ca 2' ? 1 : ca === 'Ca 1' ? 2 : 3, ckTD: cn === 'CN3', doiTien: cn === 'CN3' ? { t: 80000, ds: [{ tien: 20000, gio: '18:34', caNhan: true }, { tien: 60000, gio: '20:09' }], tong: 2270000, n: 25, may: 2190000, mayN: 23, coc: 0, cocN: 0, hd: 2250000, hdN: 24, caNhan: 20000, hdMG: [[60000, 1], [80000, 11], [90000, 1], [110000, 10], [120000, 1]] } : cn === 'CN1' ? { t: 690000, ds: [{ tien: 160000, gio: '10:12' }, { tien: 50000, gio: '10:40', caNhan: true }, { tien: 240000, gio: '11:05' }, { tien: 80000, gio: '11:52' }, { tien: 160000, gio: '12:30' }], tong: 690000, n: 5, may: 0, mayN: 0, coc: 0, cocN: 0, hd: 640000, hdN: 4, caNhan: 50000, hdMG: [[80000, 1], [160000, 2], [240000, 1]] } : { t: 520000, ds: [{ tien: 200000, gio: '14:05' }, { tien: 100000, gio: '15:20', caNhan: true }, { tien: 220000, gio: '16:48' }], tong: 720000, n: 4, may: 0, mayN: 0, coc: 200000, cocN: 1, hd: 620000, hdN: 3, caNhan: 100000, hdMG: [[200000, 2], [220000, 1]] }, mayTM: cn === 'CN3' ? 410000 : 0, mayLuot: cn === 'CN3' ? 27 : 0,
      sb: cn === 'CN2' ? { tm: 250000, ck: 550000 } : null, sheetsDaGui: false, sheetsLuc: luc(), viec: VIEC.filter(function (v) { return v.ca === 'Mọi ca' || v.ca === ca; }), khoan: KHOAN,
      chi: (S.chi[k] || []).filter(function (c) { return !c.xoa; }), dangCa: S.dangCa && S.dangCa.cn === cn ? [S.ten, cn === 'CN1' ? 'Bảo Hân' : 'Kim Thoa'] : [cn === 'CN1' ? 'Bảo Hân' : 'Kim Thoa'], dsNV: DS_NV[cn] || [], lechToiDa: 10000, dsMay: { CN1: ['The Elevator', 'The Pop Art', 'The Velvet Noir'], CN2: ['The Classic', 'The Reverie'], CN3: ['The Cabin', 'The Marquee', 'The Spotlight'] }[cn], lyHoan: ['Khách không đợi được', 'Máy hỏng, không chụp được', 'Thu nhầm tiền', 'Lý do khác'],
      ketGiu: 8000000, tenCN: { CN1: '169 Đinh Tiên Hoàng, Q1', CN2: '270F Võ Thị Sáu, Q3', CN3: 'Q5' }[cn], gio: { 'Ca 1': '09:30 – 13:30', 'Ca 2': '13:30 – 17:30', 'Ca 3': '17:30 – 22:30' }[ca],
      moCa: S.ql ? null : [{ cn: cn, ngay: ngay, ca: ca, gio: { 'Ca 1': '09:30 – 13:30', 'Ca 2': '13:30 – 17:30', 'Ca 3': '17:30 – 22:30' }[ca] }], khoa: !!g && !S.ql, thuong: g ? thuongMau(g.v, cn) : undefined, ghi: g ? { v: g.v, ten: g.ten, luc: g.luc, sua_luc: g.sua_luc || '', sua_boi: g.sua_boi || '' } : null };
  }
  function thuongMau(v, cn) {   // bản thử: mốc mẫu như ca 1 ngày thường; máy chủ thật tính theo ngày, ca, chi nhánh
    var dt = [v.dtTM, v.ckBooth, v.pkTM, v.pkCK].reduce(function (t, x) { return t + (+x || 0); }, cn === 'CN2' ? 800000 : 0), m = (MOC[cn] || MOC.CN1).A, dat = m.filter(function (x) { return x[0] <= dt; }).pop();
    return dat ? { tien: dat[1], moc: dat[0] } : null;
  }
  function ccGui(a) {
    if (S.cc[keyCC(a)] && !S.ql) loi('Ca này đã gửi chốt ca, chỉ quản lý được sửa');
    var d = ccMo(a), x = a.v || {}, n = function (v) { return +v || 0; }, k = keyCC(a), tongChi = d.chi.reduce(function (t, c) { return t + c.so; }, 0);
    if (!x.nv || !x.nv.length) loi('Chọn người trong ca'); if (x.nhan === '') loi('Nhập Nhận két'); if (x.banGiao === '') loi('Nhập Bàn giao két (đếm thật)');
    var phaiCon = n(x.nhan) + n(x.dtTM) + n(x.pkTM) + (d.cn2 ? d.sb.tm : 0) - (d.ckTD && d.doiTien ? Math.max(0, d.doiTien.t - n(x.pkCK)) : n(x.ckDoi)) - tongChi, lech = n(x.banGiao) - phaiCon, lechNhan = n(x.nhan) !== d.caTruoc;
    if ((lech || lechNhan) && String(x.giaiTrinh || '').trim().length < 8) loi('Còn LỆCH. Ghi giải trình trước khi gửi');
    var v = Object.assign({}, x, { ck2: 1, ckBooth: d.ckBooth, caTruoc: d.caTruoc, phaiCon: phaiCon, tongChi: tongChi, nhan: n(x.nhan), banGiao: n(x.banGiao), chuLay: a.ca === 'Ca 3' ? n(x.chuLay) : 0 });
    var cu = S.cc[k]; S.cc[k] = cu ? Object.assign(cu, { v: v, sua_luc: luc(), sua_boi: S.ten }) : { v: v, ten: S.ten, luc: luc(), cn: a.cn, ngay: a.ngay, ca: a.ca };
    return { ok: true, phaiCon: phaiCon, lech: lech, lechNhan: lechNhan, sua: !!cu };
  }
  // đăng ký ca
  var T0 = (function () { var d = new Date(hom() + 'T00:00:00Z'), w = (d.getUTCDay() + 6) % 7; return cong(hom(), -w); })();
  function dkTuan(tuan, ql) {
    var cns = {};
    ['CN1', 'CN2', 'CN3'].forEach(function (cn, ci) {
      var ngay = [];
      for (var i = 0; i < 7; i++) {
        var d = cong(tuan, i), cas = [];
        for (var c = 0; c < 3; c++) {
          var r = 5 + Math.round((Date.parse(d) - Date.parse('2026-11-02')) / 864e5) * 3 + c, key = cn + '|' + r;
          if (!S.dk[key]) { var ds = []; DS_NV[cn].forEach(function (t, j) { if ((i * 3 + c + j + ci) % 4 === 0 && t !== S.ten) ds.push({ ten: t, tt: tuan > hom() ? 'ĐK' : 'XẾP' }); }); S.dk[key] = ds.slice(0, 2); }
          cas.push({ r: r, ca: 'Ca ' + (c + 1), gio: ['09:30 - 13:30', '13:30 - 17:30', '17:30 - 22:30'][c], dm: c === 2 ? 2 : 1, ds: S.dk[key].map(function (x) { return Object.assign({}, x); }), gc: (S.dk[key + '|gc'] || '') });
        }
        ngay.push({ d: d, nhan: ngayNhan(d), qua: d < hom(), ca: cas, le: d.slice(5) === '01-01' ? { ten: 'Tết Dương lịch', loai: 'Lễ' } : null, nghi: NGHI_TET[d] });
      }
      cns[cn] = { ngay: ngay, nv: DS_NV[cn] };
    });
    var trung = [];   // 06/12: trùng giờ ở 2 chi nhánh (như máy chủ: tl = 'do' khi đã xếp cả 2, 'vang' khi còn đăng ký)
    cns.CN1.ngay.forEach(function (n0, i) { [0, 1, 2].forEach(function (c) { var gap = {}; ['CN1', 'CN2', 'CN3'].forEach(function (cn) { cns[cn].ngay[i].ca[c].ds.forEach(function (x) { if (x.tt !== 'ĐỔI/NGHỈ') (gap[x.ten] = gap[x.ten] || []).push([cn, x]); }); });
      Object.keys(gap).forEach(function (t) { var g = gap[t]; if (g.length < 2) return; var muc = g.every(function (y) { return y[1].tt !== 'ĐK'; }) ? 'do' : 'vang'; g.forEach(function (y) { y[1].tl = muc; }); trung.push({ ten: t, ngay: n0.nhan, ca: 'Ca ' + (c + 1), o: g.map(function (y) { return y[0] + ' (' + y[1].tt + ')'; }).join(' + '), muc: muc }); }); }); });
    return { tuan: tuan, tt: tuan >= '2027-02-01' && tuan <= '2027-02-08' ? 'ĐANG MỞ đăng ký Tết – hạn 22:00 thứ Hai 04/01' : tuan > hom() ? 'ĐANG MỞ, hạn 22:00 thứ Tư' : 'Tuần này', mo: true, conHan: true, cns: cns, trung: trung };
  }
  function dkTim(r) { for (var k in S.dk) if (/\|\d+$/.test(k) && +k.split('|')[1] === r) return k.split('|')[0]; return ''; }
  var NGHI_TET = { '2027-02-04': 'Nghỉ Tết (28 Tết)', '2027-02-05': 'Nghỉ Tết (29 Tết)', '2027-02-06': 'Nghỉ Tết (mùng 1)' };   // 22/12: đợt đăng ký sớm (mirafilm.json › dang_ky_ca)
  var TUAN = function () { return [{ d: T0, nhan: 'Tuần này · ' + T0.slice(8, 10) + '/' + T0.slice(5, 7) }, { d: cong(T0, 7), nhan: 'Tuần sau · ' + cong(T0, 7).slice(8, 10) + '/' + cong(T0, 7).slice(5, 7) }, { d: '2027-02-01', nhan: 'Tết · 01/02–07/02', dot: 'Tết' }, { d: '2027-02-08', nhan: 'Tết · 08/02–14/02', dot: 'Tết' }]; };
  var TUAN_XEM = T0;

  function btNV(lenh, a) {
    a = a || {};
    var ht = caHT(), GIO = { 'Ca 1': ['09:30', '13:30'], 'Ca 2': ['13:30', '17:30'], 'Ca 3': ['17:30', '22:30'] };
    if (lenh === 'vao') return { admin: ADM || undefined, chiXem: ADM || undefined, email: 'demo@nv.mirafilm.vn', ten: S.ten, cn: S.ql ? ['CN1', 'CN2', 'CN3'] : ['CN1', 'CN3'], ql: S.ql, qlCN: S.qlCN, dangCa: S.dangCa, phaiDoi: false, vtCfg: { bk: 150, batBuoc: true },
      caMo: [{ cn: 'CN1', ngay: ht.ngay, ca: ht.ca, gio: GIO[ht.ca].join(' – ') }] };
    if (lenh === 'vaoCa') {   // 11/12: bắt buộc xác minh vị trí (giống máy chủ)
      if (!a.vt && !a.khongXM) return { canXacMinh: true, tb: 'Chưa lấy được vị trí' + (a.vtLoi ? ' (' + a.vtLoi + ')' : ''), choKXM: true, bk: 150 };
      if (a.khongXM && String(a.lyDoXM || '').length < 5) loi('Ghi lý do rõ hơn một chút (vì sao không bật được định vị)');
      S.dangCa = { id: 1, cn: a.cn, vao: luc(), ca: ht.ca, kt: ht.ngay + ' ' + GIO[ht.ca][1] + ':00', vt: a.vt ? 'ok' : 'khong', xm: a.vt ? '' : 'cho' }; return S.dangCa; }
    if (lenh === 'raCa') { var c = S.dangCa; if (!c) loi('Bạn chưa vào ca');
      var lech = Math.round((Date.parse(luc().replace(' ', 'T') + 'Z') - Date.parse(c.kt.replace(' ', 'T') + 'Z')) / 60e3), them = lech > 15 ? lech : 0, som = lech < -15 ? -lech : 0;
      if ((them || som) && String(a.lyDo || '').length < 5) return { canLyDo: true, them: them, som: som, kt: c.kt };
      S.dangCa = null; S.caCu.unshift({ cn: c.cn, ngay: c.vao.slice(0, 10), vao: c.vao, ra: luc(), ghi: a.lyDo || '' }); return Object.assign({}, c, { ra: luc(), them: them, som: som }); }
    if (lenh === 'toaDo') return S.toaDo || (S.toaDo = { CN1: { boi: 'Ngọc Anh', luc: hom() + ' 09:00:00' } });
    if (lenh === 'ghimViTri') { (S.toaDo = S.toaDo || {})[a.cn] = { boi: S.ten, luc: luc() }; return { ok: true }; }
    if (lenh === 'dsGio') return S.gio || (S.gio = [{ id: 7, ten: 'Bảo Hân', cn: 'CN1', ngay: hom(), ca: 'Ca 2', vao: hom() + ' 13:25:00', ra: hom() + ' 18:10:00', kt: hom() + ' 17:30:00', vt: { tt: 'ok' }, ly_do: 'Khách đông, chị Trúc nhờ ở lại', them: 40, som: 0, duyet: 'cho', ghi: '' },
      { id: 8, ten: 'Thế Hùng', cn: 'CN2', ngay: hom(), ca: 'Ca 1', vao: hom() + ' 09:25:00', ra: hom() + ' 12:40:00', kt: hom() + ' 13:30:00', vt: { tt: 'ok' }, ly_do: 'Ốm, Thu Tâm trông thay', them: 0, som: 50, duyet: 'cho', ghi: '' },
      { id: 9, ten: 'Tú', cn: 'CN2', ngay: hom(), ca: 'Ca 1', vao: hom() + ' 09:27:00', ra: '', kt: hom() + ' 13:30:00', vt: { tt: 'khong', loi: 'chưa cho phép định vị', nv: 'Điện thoại em bị khoá định vị cho Chrome, Wi-Fi tiệm đang mất mạng' }, ly_do: '', them: 0, som: 0, duyet: '', ghi: '', xm: 'cho' },
      { id: 10, ten: 'Kim Thoa', cn: 'CN3', ngay: hom(), ca: 'Ca 2', vao: hom() + ' 13:41:00', ra: '', kt: hom() + ' 17:30:00', vt: { tt: 'xa', kc: 2400, acc: 35, nv: 'GPS báo sai, em đang ở tiệm rồi ạ' }, ly_do: '', them: 0, som: 0, duyet: '', ghi: '', xm: 'cho' }]);
    // 10/12 đối chiếu công (bản thử): mục 2 + 3 lấy từ dữ liệu thật 08–09/12, mục 1 + 4 là ví dụ
    if (lenh === 'doiChieu') return S.dc || (S.dc = [
      { id: 31, loai: 'thieu_chot', ten: 'Bảo Hân', cn: 'CN1', ngay: cong(hom(), -1), ca: 'Ca 3', gio: '17:30–22:30', lich: 'XẾP', chot: false, vao: '17:28', chiTiet: 'Có giờ vào 17:28, ra 22:41 nhưng chốt ca chỉ ghi Huỳnh Như.', nvBao: '', tt: 'cho' },
      { id: 32, loai: 'quen_vao', ten: 'Trúc Anh', cn: 'CN2', ngay: '2026-12-09', ca: 'Ca 3', gio: '17:30–22:30', lich: 'XẾP', chot: true, vao: '', chiTiet: 'Ca 2 vào 13:21, tự ra 17:29 khi gửi chốt Ca 2. Ca 3 không có giờ vào (bấm 22:27, ra 22:28).', nvBao: 'Em làm liền Ca 2 sang Ca 3, chốt ca 2 xong quên bấm vào lại ạ', tt: 'cho' },
      { id: 33, loai: 'vao_muon', ten: 'Khiết Miêu', cn: 'CN3', ngay: '2026-12-08', ca: 'Ca 3', gio: '17:30–22:30', lich: 'XẾP', chot: true, vao: '18:23', phut: 53, chiTiet: 'Vào 18:23, ca bắt đầu 17:30. Muộn ≤ 15′ app tự tính đủ ca, không hiện ở đây.', nvBao: '', tt: 'cho' },
      { id: 34, loai: 'ngoai_lich', ten: 'Hoa Trúc', cn: 'CN1', ngay: cong(hom(), -2), ca: 'Ca 2', gio: '13:30–17:30', lich: '', chot: true, vao: '13:26', chiTiet: 'Lịch xếp Huỳnh Như, chưa có yêu cầu đổi ca / làm thay.', nvBao: '', tt: 'cho' }]);
    if (lenh === 'dcDuyet') { (S.dc || []).forEach(function (r) { if (r.id === a.id) r.tt = a.kq; }); return { ok: true }; }
    if (lenh === 'baoQuenVao') { S.caCu.forEach(function (r) { if (r.thieu && r.id === a.id) r.bao = 'cho'; }); return { ok: true }; }
    if (lenh === 'duyetVT') { (S.gio || []).forEach(function (r) { if (r.id === a.id) r.xm = a.coMat ? 'dong' : 'tuchoi'; }); return { ok: true }; }
    if (lenh === 'duyetGio') { (S.gio || []).forEach(function (r) { if (r.id === a.id) r.duyet = a.dong ? 'dong' : 'tuchoi'; }); return { ok: true }; }
    if (lenh === 'lichSu') return S.caCu;
    if (lenh === 'doiMK') return { tok: 'demo', vai: 'nv' };
    if (lenh === 'sbPhong') { if (!SB || a.cn !== 'CN2') return { ds: [] }; return sbXem(); }
    if (lenh === 'sbLenh') { if (ADM) loi('Tài khoản admin chỉ XEM – chỉ được bấm Chụp test selfbooth (ở chế độ Admin)'); return sbLenh(a); }
    if (lenh === 'sbTest') { var rr = SB.filter(function (x) { return x.may === a.may; })[0]; if (rr.tt !== 'ranh') loi(rr.phong + ' đang có lượt – đợi phòng trống rồi chụp test'); rr.yc = { ai: S.ten, goi: a.goi, luc: Date.now() / 1000 }; return { ok: true }; }
    if (lenh === 'dsXem') return [{ email: 'tt@x', ten: 'Thu Tâm', cn: 'CN2' }, { email: 'ht@x', ten: 'Hoa Trúc', cn: 'CN1', ql: true, qlCN: ['CN2'] }];
    if (lenh === 'tinhHinh') { var dsCN = ADM ? ['CN1', 'CN2', 'CN3'] : SB ? ['CN2'] : S.ql ? ['CN1', 'CN2', 'CN3'] : ['CN1', 'CN3']; return { cn: dsCN, ql: S.ql, may: SB ? [{ phong: 'The Reverie', cn: 'CN2', man: 'cho', giay: 410, loi: '', phut: 1 }, { phong: 'The Classic', cn: 'CN2', man: 'chup', giay: 236, loi: '', phut: 1 }] : MAY.filter(function (m) { return dsCN.indexOf(m.cn) >= 0; }), tb: S.tb, ghi: S.ghi }; }
    if (lenh === 'ghiChu') { if (String(a.nd || '').trim().length < 3) loi('Ghi rõ hơn một chút'); S.ghi.unshift({ id: ++S.idGhi, luc: luc(), ten: S.ten, cn: a.cn, loai: a.loai, nd: a.nd, xong: '', xong_boi: '' }); return { id: S.idGhi }; }
    if (lenh === 'xongGhiChu') { var g = S.ghi.filter(function (x) { return x.id === a.id; })[0]; if (g.loai === 'ql' && !S.ql) loi('Chỉ quản lý đánh dấu đã xử lý'); g.xong = luc(); g.xong_boi = S.ten; return { ok: true }; }
    if (lenh === 'xongTB') { S.tb.forEach(function (t) { if (t.id === a.id) t.xong = luc(); }); return { ok: true }; }
    if (lenh === 'baoSuCo') { if (String(a.mo || '').length < 8) loi('Mô tả cụ thể hơn một chút (chuyện gì, lúc nào)'); S.suCo.unshift({ id: S.suCo.length + 1, luc: luc(), ten: S.ten, cn: a.cn, phong: a.phong, mo: a.mo, anh: '' }); return { id: S.suCo.length, anh: '' }; }
    if (lenh === 'ccMo') return ccMo(a);
    if (lenh === 'ccXem') {   // 08/12: bảng xem lại – hôm qua dùng số thật CN3 07/12
      var hq = cong(hom(), -1), mk = function (ngay, ca, nv, nhan, dt, doi, bg, chu, ck, pkck, gio) { return { ngay: ngay, ca: ca, nv: nv, nhan: nhan, dtTM: dt, pkTM: 0, ckDoi: doi, chi: 0, phaiCon: nhan + dt - doi, banGiao: bg, lech: bg - (nhan + dt - doi), chuLay: chu, ckBooth: ck, pkCK: pkck, giaiTrinh: '', luc: gio, boi: nv[0] }; };
      return { cn: 'CN3', dsCN: ['CN3'], ngay: [hom(), hq], ds: [mk(hq, 'Ca 1', ['Trang Anh'], 8000000, 610000, 110000, 8500000, 0, 330000, 0, '13:31'), mk(hq, 'Ca 2', ['Trang Anh', 'Ngọc Ngà'], 8500000, 220000, 0, 8720000, 0, 370000, 0, '17:24'),
        mk(hq, 'Ca 3', ['Trúc Anh', 'Ngọc Bích'], 8720000, 410000, 60000, 9070000, 1070000, 2100000, 20000, '22:58'), mk(hom(), 'Ca 1', ['Trang Anh'], 8000000, 240000, 0, 8240000, 0, 410000, 0, '13:30')] };
    }
    if (lenh === 'ccGui') return ccGui(a);
    if (lenh === 'chiThem') { var kk = keyCC(a); if (!(+a.so >= 1000)) loi('Nhập số tiền chi'); if (a.khoan === 'Khác' && String(a.nd || '').length < 3) loi('Ghi nội dung khoản chi');
      (S.chi[kk] = S.chi[kk] || []).push({ id: ++S.idChi, so: +a.so, khoan: a.khoan, nd: a.nd || '', nguoi: S.ten, gio: gioNay(), anh: '', cuaToi: true, _anh: !!a.anh }); return { id: S.idChi }; }
    if (lenh === 'hoanThem') { if (!(+a.so >= 1000)) loi('Nhập số tiền chi'); if (!a.ly) loi('Chọn lý do hoàn tiền'); if (!a.may) loi('Chọn máy khách đã trả tiền');
      var kh = S.chi[keyCC(a)] = S.chi[keyCC(a)] || [], tr = kh.filter(function (c) { return !c.xoa && c.hoan && c.so === +a.so && c.khoan === 'Hoàn ' + a.may; }).pop(); if (tr && !(tr.id <= +a.chac)) return { trung: true, id: tr.id, gio: tr.gio, nguoi: tr.nguoi };
      kh.push({ id: ++S.idChi, so: +a.so, khoan: 'Hoàn ' + a.may, hoan: true, nd: a.ly, nguoi: S.ten, gio: gioNay(), anh: '', cuaToi: true }); return { id: S.idChi }; }
    if (lenh === 'chiXoa') { (S.chi[keyCC(a)] || []).forEach(function (c) { if (c.id === a.id) c.xoa = 1; }); return { ok: true }; }
    if (lenh === 'khach') {
      var ar = a.args || [];
      if (a.fn === 'bsNhanVien') return bsNV(a.cn);
      if (a.fn === 'hoanTac') { if (!S.ht || S.ht.id !== a.id) loi('Hết thời gian hoàn tác (5 phút), nhờ quản lý'); K[a.cn] = JSON.parse(S.ht.k); S.ht = null; return bsNV(a.cn); }
      if (a.fn === 'bsLenh' || a.fn === 'moiVao') {
        var truoc = JSON.stringify(khoiTaoK(a.cn)), kq;
        if (a.fn === 'moiVao') { bsLenh(a.cn, 'checkin', ar[0], ar[1]); kq = bsLenh(a.cn, 'goidl', ar[0], ar[1]); } else kq = bsLenh(a.cn, ar[0], ar[1], ar[2], ar[3]);
        S.ht = { id: 'ht' + Date.now(), k: truoc }; kq.hoanTac = S.ht.id; return kq;
      }
      if (a.fn === 'bsDoiInfo') { if (!S.ql) loi('Chỉ quản lý'); var v = khoiTaoK(a.cn).sap.concat(khoiTaoK(a.cn).lich).filter(function (x) { return x.ma === ar[0]; })[0];
        return { ma: v.ma, ten: v.ten, phong: v.phong, gio: v.gio, ngayNhan: ngayNhan(v.ngay), ngay: [0, 1, 2, 3].map(function (i) { return { d: cong(hom(), i), nhan: i ? ngayNhan(cong(hom(), i)) : 'Hôm nay' }; }) }; }
      if (a.fn === 'bsDoiSlots') return ['10:00', '10:30', '11:00', '14:00', '15:30', '16:00', '19:30'];
      if (a.fn === 'bsDoiDL') { var k2 = khoiTaoK(a.cn); k2.sap.concat(k2.lich).forEach(function (x) { if (x.ma === ar[0]) { x.ngay = ar[1]; x.gio = ar[2]; } }); return bsNV(a.cn); }
    }
    if (lenh === 'dk') {
      var ar2 = a.args || [];
      if (a.fn === 'dkThongTin3') return { nv: Object.keys(DS_NV).reduce(function (m, cn) { DS_NV[cn].forEach(function (t) { var x = m.filter(function (y) { return y.ten === t; })[0]; if (!x) { x = { ten: t, cns: [] }; m.push(x); } x.cns.push(cn); }); return m; }, []), tuan: TUAN(), ten: { CN1: 'Q1', CN2: 'Q3', CN3: 'Q5' } };
      if (a.fn === 'dkTuan3') { TUAN_XEM = ar2[0]; return dkTuan(ar2[0], a.ql); }
      if (a.fn === 'dkBam') { var key = ar2[0] + '|' + ar2[1], ds = S.dk[key] || [], co = ds.filter(function (x) { return x.ten === S.ten; })[0];
        if (co && co.tt !== 'ĐK') loi('Ca này quản lý đã xếp (' + co.tt + '), muốn đổi hãy nhắn quản lý');
        S.dk[key] = co ? ds.filter(function (x) { return x !== co; }) : ds.concat([{ ten: S.ten, tt: 'ĐK' }]); return dkTuan(TUAN_XEM, false); }
      if (a.fn === 'dkQL') { if (!S.ql || S.qlCN.indexOf(ar2[0]) < 0) loi('Chỉ quản lý được xếp ca'); var k3 = ar2[0] + '|' + ar2[1], d3 = (S.dk[k3] || []).filter(function (x) { return x.ten !== ar2[2]; }); if (ar2[3]) d3.push({ ten: ar2[2], tt: ar2[3] }); S.dk[k3] = d3; return dkTuan(TUAN_XEM, true); }
    }
    if (lenh === 'viecQL') {   // 09/12: Việc quản lý (thay Bảng điều hành sheet) – mẫu theo Ngọc Anh CN1 + CN3, cùng dạng máy chủ trả về
      if (!S.ql) loi('Chỉ quản lý');
      if (!S.vq) {
        var dem = 0, C = function (so, xong) { return { can: true, so: so, xong: xong }; }, M = function (xong) { return { can: true, xong: xong, key: 'N|' + (++dem) + '|9' }; }, K0 = { can: false };
        var h0 = hom(), h1 = cong(h0, -1), h2 = cong(h0, -2), h5 = cong(h0, -5);
        var KHO_DS = [['Dụng cụ vệ sinh', 'Nước lau sàn', 'Chai', 1, 'chai', [3, 0.5]], ['Dụng cụ vệ sinh', 'Xịt thơm phòng & phụ kiện', 'Chai', 2, 'chai', [3, 1]], ['Dụng cụ vệ sinh', 'Giấy cồn', 'Hộp', 2, 'hop', [3, 0.5]],
          ['Khăn giấy', 'Khăn giấy khô', 'Bịch', 5, 'hop', [9, 1]], ['Khăn giấy', 'Giấy vệ sinh cuộn lớn', 'Cuộn', 5, 'cuon', [8, 3]],
          ['Giấy in & bọc ảnh', 'Film DNP 4x6', 'Thùng', 2, 'xap', [0.5, 1]], ['Giấy in & bọc ảnh', 'Bọc ảnh nhỏ', 'Xấp', 5, 'xap', [10, 2]], ['Giấy in & bọc ảnh', 'Bọc ảnh lớn', 'Xấp', 5, 'xap', [10, 2]], ['Giấy in & bọc ảnh', 'Bao thư trắng', 'Bọc', 2, 'thu', [1, 0.5]]];
        var KHO = function (cn) { var j2 = cn === 'CN1' ? 0 : 1; return KHO_DS.map(function (r, i) { return { link: i % 3 === 2 ? [] : ['https://vn.shp.ee/demo' + i], ncc: i % 3 === 2 ? 'Nhóm Zalo · Thế giới giấy' : 'Shopee', dong: 7 + i, nhom: r[0], ten: r[1], dvt: r[2], min: r[3], hv: r[4], ton: r[5][j2], dat: Math.max(0, Math.ceil(r[3] - r[5][j2])) }; }); };
        var PK_DS = [['Cài tóc', 'Cài Mickey', 14, 'cai'], ['Cài tóc', 'Cài nơ', 17, 'cai'], ['Cài tóc', 'Cài tai mèo, thỏ', 30, 'cai'], ['Đội đầu', 'Nón lá', 4, 'mu'], ['Đội đầu', 'Voan cô dâu', 4, 'mu'], ['Đội đầu', 'Mũ hải tặc', 4, 'mu'], ['Đội đầu', 'Vương miện', 10, 'mu'],
          ['Phụ kiện nhỏ', 'Hoa cầm tay', 2, 'hoa'], ['Phụ kiện nhỏ', 'Mắt kính', 46, 'hop'], ['Phụ kiện nhỏ', 'Hoa cài tóc', 12, 'hoa']];
        var PK = function (co) { return PK_DS.map(function (r, i) { return { dong: 7 + i, nhom: r[0], ten: r[1], dvt: 'Cái', min: r[2], hv: r[3], ton: co[i], dat: Math.max(0, r[2] - co[i]) }; }); };
        var KH = function (cn, lo, kiem, kiemKy, mon) { return { key: lo + '|' + cn, loai: lo, cn: cn, ten: lo === 'TK' ? 'Tồn kho' : 'Phụ kiện', nhanMin: lo === 'TK' ? 'tối thiểu' : 'chuẩn', kiem: kiem, kiemKy: kiemKy, han: lo === 'TK' ? cong(h0, 5) : '2026-12-31', dKey: 'K|' + (lo === 'TK' ? 'DT' : 'DP') + '|' + cn, dat: '', mon: mon }; };
        S.vq = { hom: h0, luc: h0 + 'T' + gioNay() + ':00', tuanNhan: ngayNhan(cong(h0, -2)).slice(3) + ' – ' + ngayNhan(cong(h0, 4)).slice(3), kyKho: 'T2 14/12', chotThang: '31/12', tuanSau: '14/12 – 20/12', hanLich: 'T5 10/12',
          ngay: [
            { ngay: h5, cn: 'CN3', chot: C('3/3', true), viecCa: C('1/3', false), hd: M(true), chi: M(true), cong: M(false), ghi: 'Việc ca: Ca 2 (Tuấn Kiệt): Ảnh khách · Đ.chỉnh công: Kiệt về 21h' },
            { ngay: h2, cn: 'CN3', chot: C('3/3', true), viecCa: C('3/3', true), hd: M(true), chi: K0, cong: M(true) },
            { ngay: h1, cn: 'CN1', chot: C('3/3', true), viecCa: C('3/3', true), hd: M(false), chi: K0, cong: K0 },
            { ngay: h1, cn: 'CN3', chot: C('3/3', true), viecCa: C('2/3', false), hd: M(true), chi: M(false), cong: M(true), ghi: 'Việc ca: Ca 1 (Vân Uyên): Mở tiệm' },
            { ngay: h0, cn: 'CN1', chot: C('1/3', false), viecCa: C('1/3', false), hd: M(false), chi: K0, cong: M(false), ghi: 'Đ.chỉnh công: Bảo Hân làm thêm 40′' },
            { ngay: h0, cn: 'CN3', chot: C('1/3', false), viecCa: C('1/3', false), hd: M(false), chi: K0, cong: K0 }],
          lech: [{ key: 'S|CN1|30|Ngọc Anh', ngay: cong(h0, -3), cn: 'CN1', lech: 60000, lyDo: '' }, { key: 'S|CN3|31|Ngọc Anh', ngay: cong(h0, -3), cn: 'CN3', lech: 90000, lyDo: '' }, { key: 'S|CN3|33|Ngọc Anh', ngay: h2, cn: 'CN3', lech: -40000, lyDo: '' },
            { key: 'S|CN3|32|Ngọc Anh', ngay: cong(h0, -4), cn: 'CN3', lech: 180000, lyDo: 'Khách in thêm trả CK vào TK chị Hào, Lark không báo' }],
          tuan: [{ key: 'T|1|5,6', han: cong(h0, -2), ten: 'Thả file Bella/Unibooth', xong: true },
            { key: 'T|1|8', han: h1, ten: 'Giải trình lệch (mục 2)', xong: false },
            { key: 'T|1|9', han: h0, ten: '22h nhắc chưa đăng kí', xong: false },
            { key: 'T|1|10', han: cong(h0, 1), ten: 'Phân ca & công bố lịch', xong: false, nut: ['Bảng ca', 'lich'] }],
          kho: [KH('CN1', 'TK', '30/11', false, KHO('CN1')), KH('CN1', 'PK', '06/12', true, PK([14, 17, 30, 4, 4, 4, 10, 2, 46, 12])),
            KH('CN3', 'TK', '30/11', false, KHO('CN3')), KH('CN3', 'PK', '06/12', true, PK([12, 15, 26, 1, 4, 3, 10, 0, 40, 9]))],
          lichSau: [{ cn: 'CN1', thieu: 3, ds: 'T2 ca 3, T4 ca 2, T7 ca 1' }, { cn: 'CN3', thieu: 1, ds: 'T2 ca 3' }] };
      }
      // 14/12 bản thử: soi camera giao cho quản lý + ghi số điện nước theo lịch (điện ngày 1 lúc 10:00 CN1, CN2 | nước CN1 ngày 11, CN2 ngày 1 | CN3 GS25 gửi email)
      if (!S.vq.soiCau) {
        S.vq.soiCau = ['Có mặt ở quầy khi khách tới', 'Két, máy, phòng không bỏ trống', 'Quầy gọn, phòng sẵn sàng', 'Không dùng điện thoại riêng khi có khách', 'Làm đúng thứ tự check-in', 'Chủ động chào khách', 'Hướng dẫn tạo dáng', 'Tiễn khách'];
        S.vq.soiTD = [5, 6, 7];
        S.vq.soi = S.qlCN.indexOf('CN1') >= 0 ? [{ id: 71, ngay: cong(hom(), -1), cn: 'CN3', ca: 'Ca 3', tu: '19:40', den: '19:50', het: hom() }] : [{ id: 72, ngay: cong(hom(), -1), cn: 'CN1', ca: 'Ca 2', tu: '15:10', den: '15:20', het: hom() }];
        var CT = [{ cn: 'CN1', loai: 'dien', ten: 'công tơ phụ Mirafilm', dv: 'kWh', ngay: 1, gio: '10:00', truoc: 12480, tb: 760 }, { cn: 'CN1', loai: 'nuoc', ten: 'đồng hồ nước', dv: 'm³', ngay: 11, gio: '10:00', truoc: 1532, tb: 18 },
          { cn: 'CN2', loai: 'dien', ten: 'công tơ phụ WINGS', dv: 'kWh', ngay: 1, gio: '10:00', truoc: 5450.7, tb: 780 }, { cn: 'CN2', loai: 'nuoc', ten: 'đồng hồ nước', dv: 'm³', ngay: 1, gio: '10:00', truoc: 884, tb: 14 }].filter(function (c) { return S.qlCN.indexOf(c.cn) >= 0; });
        var hn = hom(), thg = hn.slice(0, 8), toi = [];
        S.vq.dn = { ky: [], gs25: S.qlCN.indexOf('CN3') >= 0 ? 'Điện T11: 1.680 kWh | nước trọn gói' : '' };
        CT.forEach(function (c) { var han = thg + p2(c.ngay), sau = cong(thg + '01', 40).slice(0, 8) + p2(c.ngay), kt = cong(thg + '01', -5).slice(0, 8) + p2(c.ngay);
          if (han <= hn) S.vq.dn.ky.push({ key: 'DN|' + c.cn + '|' + c.loai + '|' + han.slice(0, 7), cn: c.cn, loai: c.loai, ten: c.ten, dv: c.dv, han: han, gio: c.gio, truoc: { so: c.truoc, ngay: kt.slice(8, 10) + '/' + kt.slice(5, 7) }, tb: c.tb, xong: null });
          toi.push([han <= hn ? sau : han, (c.loai === 'nuoc' ? 'Nước ' : 'Điện ') + c.cn]); });
        toi.sort(function (a, b) { return a[0] < b[0] ? -1 : 1; });
        S.vq.dn.toi = toi.filter(function (t, i) { return !i || t[0] === toi[0][0] || i < 2; }).map(function (t) { return t[1] + ' ' + ngayNhan(t[0]); }).join(' | ');
      }
      return S.vq;
    }
    if (lenh === 'soiGui') { S.vq.soi = S.vq.soi.filter(function (x) { return x.id !== a.id; }); return { ok: true }; }
    if (lenh === 'dnGhi') { S.vq.dn.ky.forEach(function (x) { if (x.key === a.key) x.xong = { so: a.so, anh: a.anh, luc: gioNay(), ten: S.ten }; }); return { ok: true }; }
    if (lenh === 'vqlTick') { var t1 = function (x) { if (x && x.key === a.key) x.xong = !!a.xong; };
      S.vq.ngay.forEach(function (r) { t1(r.hd); t1(r.chi); t1(r.cong); }); S.vq.tuan.forEach(t1);
      S.vq.kho.forEach(function (x) { if (x.dKey === a.key) x.dat = 'đã đặt ' + hom().slice(8, 10) + '/' + hom().slice(5, 7); }); return { ok: true }; }
    if (lenh === 'vqlKiem') { S.vq.kho.forEach(function (x) { if (x.loai !== a.loai || x.cn !== a.cn) return; x.kiemKy = true; x.kiem = hom().slice(8, 10) + '/' + hom().slice(5, 7); x.dat = '';
      x.mon.forEach(function (m) { if (a.so[m.dong] !== undefined) m.ton = a.so[m.dong]; m.dat = Math.max(0, Math.ceil(m.min - m.ton)); }); }); return { ok: true }; }
    if (lenh === 'vqlLink') { S.vq.kho.forEach(function (x) { if (x.loai !== a.loai || (a.loai === 'PK' && x.cn !== a.cn)) return; x.mon.forEach(function (m) { if (m.dong === a.dong) m.link = a.link ? [a.link] : []; }); }); return { ok: true }; }
    if (lenh === 'vqlLyDo') { S.vq.lech.forEach(function (x) { if (x.key === a.key) x.lyDo = a.nd; }); return { ok: true }; }
    if (lenh === 'duyet') {
      if (!S.ql) loi('Chỉ quản lý');
      var cc = Object.keys(S.cc).map(function (k) { var g = S.cc[k], v = g.v; return { cn: g.cn, ngay: g.ngay, ca: g.ca, ten: g.ten, luc: g.luc, nv: v.nv, banGiao: v.banGiao, phaiCon: v.phaiCon, lech: v.banGiao - v.phaiCon, lechNhan: v.nhan - v.caTruoc, giaiTrinh: v.giaiTrinh || '', chuLay: v.chuLay, tongChi: v.tongChi }; });
      cc.push({ cn: 'CN3', ngay: cong(hom(), -1), ca: 'Ca 3', ten: 'Kim Thoa', luc: '', nv: ['Kim Thoa'], banGiao: 8350000, phaiCon: 8400000, lech: -50000, lechNhan: 0, giaiTrinh: 'Thối nhầm khách 50k lúc 20:40, đã báo chị Trúc', chuLay: 350000, tongChi: 0 });
      return { hom: hom(), cc: cc, sheets: { CN2: [{ ca: 'Ca 1', daGui: true, nv: ['Thế Hùng'] }], CN3: [{ ca: 'Ca 1', daGui: true, nv: ['Tuấn Kiệt'] }] },
        dangCa: [{ ten: 'Bảo Hân', cn: 'CN1', vao: hom() + ' 13:28:00' }, { ten: 'Thế Hùng', cn: 'CN2', vao: hom() + ' 13:31:00' }].concat(S.dangCa ? [{ ten: S.ten, cn: S.dangCa.cn, vao: S.dangCa.vao }] : []),
        ghiQL: S.ghi.filter(function (g) { return g.loai === 'ql' && !g.xong; }), tb: S.tb.filter(function (t) { return !t.xong; }), suCo: S.suCo };
    }
    // 02/01/2027 lương cuối (luong-toi.js), số bịa. ?luong=cu: máy chủ cũ chưa gửi điều chỉnh · ?luong=lech: khác Bảng lương
    var LT = (/[?&]luong=(\w+)/.exec(location.search) || [])[1];
    if (lenh === 'caToi' && LT !== 'cu') return { ten: S.ten, du: 1, nam: GIO_NAM[(/[?&]gio=(\w+)/.exec(location.search) || [])[1]] || GIO_NAM.t1, luc: '09:10 12/01', moc: MOC, thang: [
      { ym: '2027-01', nhan: 'Tháng 1/2027', chay: true, ca: [{ d: '2027-01-01', cn: 'CN1', ca: 'Ca 3', loai: 'Lễ', gio: 6, luong: 495000, thuong: 60000 }, { d: '2027-01-05', cn: 'CN1', ca: 'Ca 1', loai: 'T2-T5', gio: 4, luong: 110000, thuong: 0 }, { d: '2027-01-06', cn: 'CN3', ca: 'Ca 3', loai: 'T2-T5', gio: 5, luong: 137500, thuong: 30000 }, { d: '2027-01-11', cn: 'CN1', ca: 'Ca 2', loai: 'T2-T5', gio: 4, luong: 110000, thuong: 0 }],
        dc: [{ d: '2027-01-05', cn: 'CN1', ca: 'Ca 1', loai: 'Đi trễ', phut: -20, tien: -9167, ly: 'Vào 09:50, ca bắt đầu 09:30' }, { d: '2027-01-06', cn: 'CN3', ca: 'Ca 3', loai: 'Làm thêm giờ', phut: 45, tien: 20625, ly: 'Khách đông, ở lại dọn phòng (ra 23:15, hết ca 22:30)' }],
        tong: { ca: 4, gio: 19, luong: 852500, thuong: 90000, dcGio: 11458, phuCap: 0, tong: 953958 }, tuan: [{ tu: '2027-01-01', den: '2027-01-03', nhan: '01–03/01', tong: 555000, d: 'ok' }, { tu: '2027-01-04', den: '2027-01-10', nhan: '04–10/01', tong: 288958, d: 'mot', ok: ['CN1'] }, { tu: '2027-01-11', den: '2027-01-17', nhan: '11–17/01', tong: 110000, d: 'chay' }] },
      { ym: '2026-12', nhan: 'Tháng 12/2026', chay: false, ca: [{ d: '2026-12-27', cn: 'CN1', ca: 'Ca 1', loai: 'T7-CN', gio: 5, luong: 125000, thuong: 0 }, { d: '2026-12-27', cn: 'CN1', ca: 'Ca 2', loai: 'T7-CN', gio: 4, luong: 100000, thuong: 30000 }, { d: '2026-12-27', cn: 'CN1', ca: 'Ca 3', loai: 'T7-CN', gio: 6, luong: 150000, thuong: 0 }, { d: '2026-12-30', cn: 'CN1', ca: 'Ca 3', loai: 'T2-T5', gio: 5, luong: 125000, thuong: 0 }],
        dc: [{ d: '2026-12-27', cn: 'CN1', ca: 'Ca 3', loai: 'Phụ cấp', phut: 0, tien: 20000, ly: 'Làm đủ 3 ca trong ngày' }, { d: '2026-12-30', cn: 'CN1', ca: 'Ca 3', loai: 'Đi trễ', phut: -30, tien: -12500, ly: 'Vào 18:00, ca bắt đầu 17:30' }],
        tong: { ca: 4, gio: 20, luong: 500000, thuong: 30000, dcGio: -12500, phuCap: 20000, tong: 537500 }, tuan: [{ tu: '2026-12-21', den: '2026-12-27', nhan: '21–27/12', tong: 425000, d: 'ok' }, { tu: '2026-12-28', den: '2026-12-31', nhan: '28–31/12', tong: 112500, d: 'doi' }], lech: LT === 'lech' ? 12500 : 0 }] };
    if (lenh === 'caToi') return { ten: S.ten, nam: GIO_NAM[(/[?&]gio=(\w+)/.exec(location.search) || [])[1]] || GIO_NAM.thieu, luc: gioNay() + ' ' + hom().slice(8, 10) + '/' + hom().slice(5, 7), moc: MOC, thang: [
      { ym: hom().slice(0, 7), nhan: 'Tháng ' + hom().slice(5, 7) + '/' + hom().slice(0, 4), ca: S.caCu.map(function (c, i) { return { d: c.ngay, cn: c.cn, ca: i ? 'Ca 1' : 'Ca 2', loai: 'T2-T5', gio: 4, luong: 100000, thuong: i ? 0 : 20000 }; }), tong: { ca: S.caCu.length, gio: 4 * S.caCu.length, luong: 100000 * S.caCu.length, thuong: 20000 } },
      { ym: 'truoc', nhan: 'Tháng trước', ca: [{ d: cong(hom(), -30), cn: 'CN1', ca: 'Ca 3', loai: 'T6', gio: 6, luong: 150000, thuong: 50000 }], tong: { ca: 1, gio: 6, luong: 150000, thuong: 50000 } }] };
    // 18/12 bản thử tab Lương (luong-mau.js): quản lý xem + duyệt theo tuần, chỉ CN mình phụ trách
    if (lenh === 'luong') { if (!S.ql) loi('Chỉ quản lý xem được bảng lương'); if (!window.LuongMau) loi('Thiếu luong-mau.js'); return window.LuongMau({ th: a.th, cn: a.cn && S.qlCN.indexOf(a.cn) >= 0 ? [a.cn] : S.qlCN }); }
    if (lenh === 'luongDuyet') { if (!S.ql) loi('Chỉ quản lý được duyệt'); (a.ds || []).forEach(function (x) { if (S.qlCN.indexOf(x.cn) < 0) loi('Không phụ trách ' + x.cn); }); return window.LuongMau.duyet(a.ds || [], S.ten); }
    if (lenh === 'dsDoi') return (S.doi || []).filter(function (x) { return S.ql || x.ten === S.ten; });
    if (lenh === 'xinDoi') { S.doi = S.doi || []; if (S.doi.some(function (x) { return x.ten === S.ten && x.ngay === a.ngay && x.ca === a.ca && x.tt === 'cho'; })) loi('Bạn đã gửi yêu cầu cho ca này, chờ quản lý duyệt');
      var bd = a.ngay === hom() && gioNay() >= ({ 'Ca 1': '09:30', 'Ca 2': '13:30', 'Ca 3': '17:30' })[a.ca];
      S.doi.unshift({ id: S.doi.length + 1, luc: luc(), ten: S.ten, cn: a.cn, ngay: a.ngay, ca: a.ca, gio: ({ 'Ca 1': '09:30 - 13:30', 'Ca 2': '13:30 - 17:30', 'Ca 3': '17:30 - 22:30' })[a.ca], loai: a.loai, thay: a.thay || '', ly_do: a.lyDo || '', sau_bd: bd ? 1 : 0, tt: 'cho', ql_gc: '' });
      if (!S.doi.some(function (x) { return x.ten === 'Huỳnh Như'; })) S.doi.push({ id: 99, luc: luc(), ten: 'Huỳnh Như', cn: 'CN1', ngay: hom(), ca: 'Ca 3', gio: '17:30 - 22:30', loai: 'doi', thay: 'Bảo Hân', ly_do: 'Bảo Hân ốm', sau_bd: 0, tt: 'cho', ql_gc: '' });
      return { id: 1, sauBD: bd }; }
    if (lenh === 'duyetDoi') { if (!S.ql) loi('Chỉ quản lý được duyệt'); var y = (S.doi || []).filter(function (x) { return x.id === a.id; })[0]; if (a.dong && y.sau_bd && String(a.gc || '').length < 5) loi('Ca đã bắt đầu khi xin. Ghi chú cho phép trước khi duyệt'); y.tt = a.dong ? 'dong' : 'tuchoi'; y.ql_gc = a.gc || ''; return { ok: true }; }
    // 21/12 Hỏi đáp nhóm chat – mẫu (câu hỏi, tên người là ví dụ; câu trả lời lấy đúng chữ Sổ tay). Bản thật: máy chủ gọi Claude đọc Sổ tay.
    if (/^hd/.test(lenh)) {
      var gN = Date.now() / 1000;
      if (!S.hd2) S.hd2 = [   // pub = câu ở mục Cả tiệm hay hỏi (đã ẩn tên); cua_toi = câu của bạn
        { id: 1, pub: true, n: 9, luc: gN - 26 * 3600, hoi: 'Khách CK đổi tiền mặt thì cuối ca gõ ô nào?', loai: 'co', tt: 'xong', kenh: 'chung', vai_tl: 'bot', nguoi_tl: 'Trợ lý', tra_loi: 'Gõ vào ô CK đổi tiền ở quầy. CK trên máy booth thì app tự cộng.', buoc: [], nut: 'chot_ca', muc: 'chot-ca:3', luc_tl: gN - 26 * 3600, ro: 3, faq: true, cong: true },
        { id: 2, pub: true, n: 6, luc: gN - 30 * 3600, hoi: 'Khách mất mã QR ảnh có tặng voucher không?', loai: 'chua', tt: 'xong', kenh: 'chung', vai_tl: 'hao', nguoi_tl: 'Anh Hào', anh: 'Có, mất QR là lỗi nhóm A:\n1. Kiểm chứng trước (camera, hỏi bạn trực ca).\n2. Tặng voucher 20–30k nếu lỗi 1–2 ảnh, lượt free nếu lỗi hết.', nut: 'ma_giam', muc: 'khieu-nai:3', luc_tl: gN - 30 * 3600, ro: 2, faq: true, cong: true },
        { id: 5, pub: true, n: 4, luc: gN - 50 * 3600, hoi: 'Khách đặt lịch đã cọc tới quầy thì tính tiền sao?', loai: 'co', tt: 'xong', kenh: 'chung', vai_tl: 'bot', nguoi_tl: 'Trợ lý', tra_loi: 'Khách đã cọc thì bạn không thu lại phần cọc.', buoc: ['Tìm khách ở Cọc đặt lịch hôm nay.', 'Tạo voucher bằng tiền cọc 80.000đ trên máy booth.', 'Khách trả phần còn lại vào máy như khách thường.'], nut: '', muc: 'dat-lich:3', luc_tl: gN - 50 * 3600, ro: 1, cong: true },
        { id: 7, pub: true, n: 1, luc: gN - 28 * 3600, hoi: 'Đổi ca với bạn khác được không?', loai: 'ql', tt: 'xong', kenh: 'chung', vai_tl: 'ql', nguoi_tl: 'Quản lý', anh: 'Được, làm theo thứ tự:\n1. Hỏi bạn kia đồng ý trước.\n2. Cả 2 bạn sửa ca trong Đăng ký ca.', nut: 'dang_ky_ca', muc: '', luc_tl: gN - 27 * 3600, ro: 0, cong: true },
        { id: 3, luc: gN - 3 * 3600, ten: 'Huy', cn: 'CN1', hoi: 'Chủ nhật này mình đổi ca 2 với bạn Ngọc được không?', loai: 'ql', tt: 'cho_ql', kenh: 'chung', cap: 'ql', tra_loi: '', buoc: [], nut: '', muc: '' },
        { id: 4, luc: gN - 24 * 3600 - 1800, ten: S.ten, cn: 'CN1', cua_toi: true, hoi: 'Két lệch 20k mà đếm lại vẫn lệch thì gửi chốt ca được không?', loai: 'co', tt: 'da_tra', kenh: 'chung', vai_tl: 'bot', nguoi_tl: 'Trợ lý', tra_loi: 'Gửi được. Ghi giải trình rồi báo quản lý ngay.', buoc: [], nut: 'chot_ca', muc: 'chot-ca:4', luc_tl: gN - 24 * 3600 - 1800, toi_ro: true, ro: 1, danh_gia: 'ro' },
        { id: 6, luc: gN - 4 * 3600, ten: S.ten, cn: 'CN1', cua_toi: true, hoi: 'Khách xin mang phụ kiện về được không?', loai: 'chua', tt: 'xong', kenh: 'chung', cap: 'hao', vai_tl: 'hao', nguoi_tl: 'Anh Hào', tra_loi: 'Sổ tay chưa nói phụ kiện có cho mang về không.', buoc: [], noi_khach: 'Dạ phụ kiện dùng tại tiệm thôi ạ.', anh: 'Phụ kiện chỉ dùng khi chụp. Khách thích món nào thì báo quản lý, quản lý sẽ xem có bán không.', luc_tl: gN - 2 * 3600, nut: '', muc: '', cong: true },
        { id: 9, luc: gN - 40 * 60, ten: S.ten, cn: 'CN1', cua_toi: true, hoi: 'Khách muốn in thêm 1 tấm khổ lớn lẻ thì tính sao?', loai: 'chua', tt: 'cho', kenh: 'chung', cap: 'hao', tra_loi: 'Bảng giá có in thêm theo bộ, chưa có giá in 1 tấm lẻ.', buoc: [], noi_khach: 'Dạ em xin phép hỏi lại rồi báo anh/chị ngay ạ.', nut: '', muc: '' }];
      var tim1 = function (id) { return S.hd2.filter(function (r) { return r.id === id; })[0]; };
      var bo1 = function (t) { return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').toLowerCase(); };
      var sao = function (x) { return JSON.parse(JSON.stringify(x)); };
      S.hd2.forEach(function (r) { r.sua = r.sua || r.luc; r.cua_toi = !!r.cua_toi; });
      var pub = function () { return S.hd2.filter(function (r) { return r.pub; }); };
      if (lenh === 'hdKenh') {
        if (a.doi) return { ds: [], con: S.hdCon == null ? 14 : S.hdCon, toi_da: 15 };
        var l = S.hd2.filter(function (r) { return a.loc === 'cho_toi' ? r.tt === 'cho_ql' && !r.cua_toi && S.ql && S.qlCN.indexOf(r.cn) >= 0 : r.cua_toi; });
        return { ds: sao(l), het: true, toi_da: 15, con: S.hdCon == null ? 14 : S.hdCon, cho_toi: S.ql ? S.hd2.filter(function (r) { return r.tt === 'cho_ql' && !r.cua_toi && S.qlCN.indexOf(r.cn) >= 0; }).length : 0,
          chua: S.hd2.filter(function (r) { return r.cua_toi && /^cho/.test(r.tt); }).length, goi_y: pub().slice(0, 3).map(function (r) { return { id: r.id, hoi: r.hoi, n: r.n }; }) };
      }
      if (lenh === 'hdChung') return { hay: sao(pub().filter(function (r) { return r.n > 1; })), moi: sao(pub()), gop_con: S.gyCon == null ? 3 : S.gyCon, gop_toi_da: 3,
        gop: [{ id: 1, chu_de: 'Ca làm', tieu_de: 'Ca 3 cuối tuần thiếu người', tra_loi: 'Từ tuần sau ca 3 thứ Bảy có thêm 1 người ở CN1.', luc_tl: gN - 48 * 3600 }] };
      if (lenh === 'hdGopY') { if (String(a.nd || '').trim().length < 6) throw new Error('Viết góp ý dài hơn một chút'); S.gyCon = (S.gyCon == null ? 3 : S.gyCon) - 1; if (S.gyCon < 0) throw new Error('Hôm nay bạn đã gửi 3 góp ý, mai gửi tiếp nhé'); return { ok: true, con: S.gyCon }; }
      if (lenh === 'hdTrung') return { trung: /doi tien|đổi tiền/.test(bo1(a.q)) || /đổi tiền/i.test(a.q) ? sao(tim1(1)) : null };
      if (lenh === 'hdTim') { var tu = bo1(a.q).split(/[^a-z0-9]+/).filter(function (x) { return x.length >= 2; });
        return { tu: tu, ds: sao(S.hd2.filter(function (r) { var t = bo1([r.hoi, r.tra_loi, r.anh, (r.buoc || []).join(' ')].join(' ')); return (r.cua_toi || r.pub) && tu.every(function (w) { return t.indexOf(w) >= 0; }) && (a.loc !== 'tra' || /xong|da_tra/.test(r.tt)) && (a.loc !== 'so_tay' || r.muc) && (a.loc !== 'cua' || r.cua_toi); }).reverse()) }; }
      if (lenh === 'hdHoi') { var q = String(a.hoi || ''), r = { id: 100 + (S.hdN = (S.hdN || 0) + 1), luc: gN, ten: S.ten, cn: a.cn, cua_toi: true, hoi: q || 'Xem ảnh giúp mình', hinh: a.anh || [], kenh: 'chung', buoc: [], nut: '', muc: '', tra_loi: '' };
        if (a.anh && a.anh.length) Object.assign(r, { loai: 'gap', tt: 'da_tra', vai_tl: 'bot', nguoi_tl: 'Trợ lý', luc_tl: gN, tra_loi: 'Trong ảnh máy in báo Paper Jam, tức là kẹt giấy.', buoc: ['Tắt máy in, chờ 10 giây.', 'Mở nắp trước, rút khay giấy ra, gỡ tờ bị kẹt.', 'Đẩy khay vào tới khi nghe tiếng cạch rồi bật lại.'], nut: 'su_co', mo_anh: 'Màn hình máy in báo Paper Jam.' });
        else if (/lương|thưởng|phạt/i.test(q)) Object.assign(r, { loai: 'rieng', kenh: 'rieng', tt: 'cho', cap: 'hao', tra_loi: 'Câu này là chuyện riêng của bạn nên mình gửi riêng cho anh Hào. Chỉ bạn và anh Hào thấy.' });
        else if (/máy in|lỗi|hỏng|kẹt/i.test(q)) Object.assign(r, { loai: 'gap', tt: 'da_tra', vai_tl: 'bot', nguoi_tl: 'Trợ lý', luc_tl: gN, tra_loi: 'Bấm Báo sự cố, chụp ảnh màn hình lỗi. Quản lý chi nhánh đã nhận tin.', nut: 'su_co' });
        else if (/cọc|đặt lịch/i.test(q)) Object.assign(r, { loai: 'co', tt: 'da_tra', vai_tl: 'bot', nguoi_tl: 'Trợ lý', luc_tl: gN, tra_loi: 'Khách đã cọc thì bạn không thu lại phần cọc.', buoc: ['Tìm khách ở Cọc đặt lịch hôm nay.', 'Tạo voucher bằng tiền cọc 80.000đ trên máy booth.'], muc: 'dat-lich:3' });
        else if (/đổi ca|nghỉ/i.test(q)) Object.assign(r, { loai: 'ql', tt: 'cho_ql', cap: 'ql' });
        else Object.assign(r, { loai: 'chua', tt: 'cho', cap: 'hao', tra_loi: 'Sổ tay chưa có quy định cho trường hợp này.', noi_khach: 'Dạ em xin phép hỏi lại quản lý rồi báo anh/chị ngay ạ.' });
        r.sua = gN; S.hd2.push(r); S.hdCon = (S.hdCon == null ? 14 : S.hdCon) - 1; return sao(r); }
      if (lenh === 'hdDG') { var x = tim1(a.id); if (a.ro) { x.toi_ro = true; x.ro = (x.ro || 0) + 1; if (x.cua_toi && x.tt === 'da_tra' && x.loai === 'co') { x.tt = 'xong'; x.faq = true; x.cong = true; } } else { x.tt = 'cho'; x.cap = 'hao'; x.danh_gia = 'sai'; } return sao(x); }
      if (lenh === 'hdGot') return { ban_gon: 'Được, làm theo thứ tự:\n1. Hỏi bạn kia đồng ý trước.\n2. Cả 2 bạn vào Lịch ca › Đăng ký ca sửa lại ca của mình.\n3. Sửa xong nhắn quản lý 1 câu.', lech: false, lech_ly_do: '', nut: 'dang_ky_ca', muc: '', cau_gon: 'Đổi ca với bạn khác?' };
      if (lenh === 'hdTL') { var yTL = tim1(a.id); Object.assign(yTL, { tt: 'xong', vai_tl: 'ql', nguoi_tl: S.ten, anh: a.tra_loi, nut: a.nut || '', muc: a.muc || '', luc_tl: gN, faq: true, sua: gN }); return sao(yTL); }
      if (lenh === 'hdChuyen') { var z = tim1(a.id); Object.assign(z, { tt: 'cho', cap: 'hao', loai: 'chua' }); return sao(z); }
    }
    if (lenh === 'kqTra') return { co: true, sdt3: String(a.sdt).slice(-3), ten: 'Khách mẫu', homNay: 1, toiDa: 3, pb: { n: 3, ke: { luot: 5, con: 2, ten: { vi: 'Giảm 50.000đ' } } }, sb: { n: 0, ke: { luot: 3, con: 3, ten: { vi: 'In thêm 1 combo miễn phí' } } }, qua: [{ ten: 'In thêm miễn phí', loai: 'pb', moc: 3, het: '2027-02-25', tt: 'con' }] };
    if (lenh === 'soTay') { var stM = {"ban":2,"cn":"CN1","nhom":[{"id":"ca","ten":"Theo ca làm"},{"id":"khach","ten":"Với khách"},{"id":"khac","ten":"Việc khác"}],"muc":[{"id":"don-khach","nhom":"khach","ten":"Đón khách tại tiệm","tom":"5 bước từ cửa tới lúc tiễn","tu":"chào khách giới thiệu phòng lời thoại tiễn khách phụ kiện xe máy","khoi":[{"k":"buoc","ds":[{"o":"Cửa","t":"Mở cửa đón, cúi chào","d":"Khách đi xe máy: hỏi có cần khoá phanh đĩa không, giữ chìa hộ nếu khách khoá."},{"o":"Quầy","t":"Giới thiệu phòng và bảng giá, cho xem ảnh mẫu"},{"o":"Quầy","t":"Phòng trống → mời vào luôn. Phòng có người → bốc số","d":"Mời khách chọn phụ kiện (miễn phí) và chỉnh trang trong lúc chờ.","nhan":1},{"o":"Phòng","t":"Đưa khách vào phòng chụp","d":"Khách chưa biết chụp thì hướng dẫn sơ qua. Biết rồi thì chỉ hỗ trợ khi khách gọi."},{"o":"Cửa","t":"Cho ảnh vào bao, hỏi khách có hài lòng, mở cửa tiễn","d":"Trời mưa: che ô đưa khách ra lấy xe."}]},{"k":"loi","t":"\"MIRAFILM xin chào, anh/chị đến chụp ảnh photobooth đúng không ạ? Mời anh/chị vào trong ạ.\""},{"k":"loi","t":"\"MIRAFILM có 3 phòng chụp với nhiều kiểu nền khác nhau. Anh/chị xem ảnh mẫu ở đây, chọn được phòng nào thì báo em sắp xếp ạ.\""},{"k":"loi","t":"\"Phòng đó đang có người nên mình quét mã QR giúp em. Số chờ của mình là số #, tới lượt em sẽ gọi ạ.\""},{"k":"loi","t":"\"MIRAFILM xin cảm ơn.\""}]},{"id":"luot-khach","nhom":"khach","ten":"Bốc số & gọi lượt","tom":"Tab Lượt khách: QR bốc số, Mời vào","tu":"hàng chờ số chờ qr gọi khách vắng bỏ qua phòng","khoi":[{"k":"buoc","ds":[{"o":"Lượt khách","t":"Đông khách → bấm QR bốc số cho khách quét","d":"Khách chọn phòng, nhập tên và SĐT, nhận số chờ trên điện thoại."},{"o":"Lượt khách","t":"Phòng trống → Mời vào người đầu hàng","d":"Khách đặt lịch tới giờ hẹn được ưu tiên trước hàng chờ.","nhan":1},{"o":"Lượt khách","t":"Bấm nhầm → Hoàn tác trong 5 phút"}]}]},{"id":"dat-lich","nhom":"khach","ten":"Khách đặt lịch online","tom":"Cọc tự xác nhận, nhân viên chỉ đón khách","tu":"cọc đặt trước booking voucher dời giờ huỷ vắng trễ lark sepay","khoi":[{"k":"buoc","ds":[{"o":"Tự động","t":"Tiền cọc về → lịch tự xác nhận, Lark báo ✅","d":"Nhân viên không bấm gì."},{"o":"Lượt khách","t":"Khách đến → tìm ở Cọc đặt lịch hôm nay"},{"o":"Máy booth","t":"Tạo voucher = tiền cọc 80.000đ","d":"Khách trả phần còn lại vào máy như khách thường.","nhan":1},{"o":"Lượt khách","t":"Tới giờ → Mời vào"}]},{"k":"re","hoi":"Có vấn đề?","nhanh":[{"neu":"Trễ ≤ 15 phút","thi":"Vào lượt kế tiếp."},{"neu":"Trễ > 15 phút","thi":"Hệ thống xếp cuối hàng chờ."},{"neu":"Quá 30 phút chưa đến","thi":"Hệ thống tự chuyển Vắng, cọc không hoàn. Khách tới sau → quản lý quyết."},{"neu":"Muốn dời giờ","thi":"Khách tự dời trên trang lịch (tối đa 3 lần). Không tự làm được → quản lý dời."},{"neu":"Lark báo 🔎 hoặc ⚠️","thi":"Báo quản lý kiểm tra và xác nhận.","nhan":1}]},{"k":"canh","t":"Tiền cọc tự vào Chốt ca, không gõ tay. Cọc không hoàn lại."}]},{"id":"khieu-nai","nhom":"khach","ten":"Xử lý khiếu nại","tom":"Nghe → kiểm chứng → phân nhóm → phản hồi","tu":"phàn nàn bồi thường hoàn tiền voucher camera thái độ lỗi máy","khoi":[{"k":"buoc","ds":[{"t":"Lắng nghe, xin lỗi vì bất tiện","d":"Xin lỗi cảm xúc, chưa nhận lỗi sự việc. Hỏi thời điểm, phòng, nhân viên, mã QR ảnh. Không tranh cãi."},{"t":"Kiểm chứng","d":"Xem camera, hỏi nhân viên trực ca. Không tặng voucher chỉ vì khách phàn nàn.","nhan":1},{"t":"Phân nhóm A / B / C (bên dưới)"},{"t":"Phản hồi lịch sự, cảm ơn khách, báo quản lý"}]},{"k":"re","hoi":"Lỗi thuộc nhóm nào?","nhanh":[{"neu":"A · Lỗi rõ, xác minh được","thi":"Mất QR, lỗi flash, lỗi máy, bấm giờ sai… → nhân viên tặng voucher 20–30k (lỗi 1–2 ảnh) hoặc lượt free (lỗi hết)."},{"neu":"B · Lỗi nghiêm trọng do nhân viên","thi":"Thái độ, làm hỏng trải nghiệm, khách đòi bồi thường lớn → quản lý quyết định.","nhan":1},{"neu":"C · Khách quan","thi":"Thời tiết, chờ lâu, khách khác ồn → không hoàn, không voucher; lắng nghe, giải thích nhẹ nhàng."}]}]},{"id":"uu-dai","nhom":"khac","ten":"Mã giảm giá · KM chờ","tom":"Tab Ưu đãi: lấy mã, tìm khách có KM","tu":"voucher khuyến mãi review mã free lượt chụp","khoi":[{"k":"re","hoi":"Khách cần gì?","nhanh":[{"neu":"Cấp mã giảm giá","thi":"Ưu đãi › Mã giảm giá → chọn mệnh giá → ghi lý do (bắt buộc) → Chép mã."},{"neu":"Khách báo có KM sẵn","thi":"Ưu đãi › KM chờ → tìm SĐT / tên → áp dụng → bấm Đã dùng.","nhan":1},{"neu":"Tặng KM để dùng lần sau","thi":"KM chờ › + Thêm khách."},{"neu":"Lấy nhầm mã","thi":"Trả lại trong 30 phút."}]},{"k":"ghi","t":"Mỗi KM mặc định cho 1 lượt chụp (2 ảnh lớn hoặc 2 ảnh nhỏ). Khách có nhiều lượt free phải dùng hết trong 1 lần đến. KM dùng được ở cả 3 chi nhánh."}]}]}; if (a && a.chung) { stM.ban = 3; stM.muc.unshift({"id":"chot-ca","nhom":"ca","ten":"Chốt ca","tom":"Đếm két đầu ca, cuối ca, gửi trên app","tu":"két tiền mặt bàn giao nhận két chi tiền lệch giải trình doanh thu","khoi":[{"k":"buoc","ds":[{"o":"Đầu ca","t":"Chọn người trong ca, đếm két","d":"Người đầu tiên là người giữ két. Gõ số đếm thật vào Nhận két."},{"o":"Trong ca","t":"Chi tiền chỉ lấy từ KÉT","d":"+ Thêm khoản chi và chụp hoá đơn ngay lúc chi."},{"o":"Cuối ca","t":"Lấy hết tiền trong máy ra đếm","d":"Gõ tiền mặt máy booth, phụ kiện, CK đổi tiền.","bien":[{"cn":"CN3","t":"Chỉ gõ tiền mặt máy booth và phụ kiện. CK máy và đổi tiền app tự điền."}]},{"o":"Cuối ca","t":"Đếm két → Bàn giao két","d":"App tự tính Két phải còn và báo khớp / lệch.","nhan":1},{"o":"Cuối ca","t":"Tick việc trong ca, Gửi","d":"Hoá đơn chuyển khoản máy chủ tự xuất nên không còn ô tick Hóa đơn. Gửi xong app tự Ra ca. Đã gửi thì chỉ quản lý sửa được."}]},{"k":"ghep","dau":["Khoản tiền","Gõ vào ô"],"ds":[["Tiền mặt trong hộp tiền máy booth","Tiền mặt máy booth"],["Khách mua phụ kiện","Phụ kiện (theo cách trả)"],["Khách CK để đổi tiền mặt ở quầy","CK đổi tiền ở quầy (CK trên máy booth app tự cộng)"],["CN3: Khách CK để đổi tiền mặt (QR quầy hoặc TK anh Hào)","Không gõ (app tự điền, tự trừ két)"],["CN3: Khách CK ngay trên máy booth","Không gõ (app tự cộng)"],["Tiền cọc đặt lịch online","Tự cộng, không gõ"],["CN2: Tiền cọc đặt lịch, tiền self-booth","Tự cộng, không gõ"]]},{"k":"re","hoi":"App báo LỆCH?","nhanh":[{"neu":"Lần 1","thi":"Đếm lại két, xem lại các ô vừa gõ."},{"neu":"Vẫn lệch","thi":"Ghi giải trình (bắt buộc mới gửi được) và báo quản lý ngay.","nhan":1}]},{"k":"canh","t":"Không lấy tiền trong phong bì để chi. Mọi khoản chi lấy từ két."}]}); } return stM; }   // mẫu bản sơ đồ (06/12) – vài chủ đề, bản thật lấy từ máy chủ
    // 15/12 bảng thông báo (mẫu: thông báo Khách hàng thân thiết + 1 thông báo cũ đã đọc)
    if (!S.tbnv) S.tbnv = [{ id: 2, luc: hom() + ' 02:10:00', tieu: 'Khách hàng thân thiết', nd: "Từ hôm nay Mirafilm chạy chương trình Khách hàng thân thiết. Khách để lại SĐT là được tích lượt, đủ mốc có quà. Các em không phải nhớ quy tắc gì, máy tự làm:\n\n1. Photobooth: ở màn thanh toán có thêm tab \"Khách hàng thân thiết\". Khách tự bấm số, tự bấm \"Dùng quà\", máy tự trừ tiền. Khách quên nhập thì nhắc khách quét QR nhận ảnh, album sẽ cho tích lượt.\n\n2. Quà có móc khoá: app NV sẽ báo \"đưa khách 1 móc khoá\". Nhận báo thì đưa khách chọn 1 móc khoá ở quầy.\n\n3. Selfbooth CN2 (app quầy): có ô \"SĐT khách\" dưới Thanh toán. Hỏi khách \"Bạn có muốn tích lượt khách hàng thân thiết không?\". Có thì gõ số:\n   - Khách cũ: app hiện tên, số lượt, quà. Khách muốn dùng quà thì bấm \"Dùng quà\", tổng tiền tự trừ.\n   - Số mới: hỏi khách đồng ý lưu tên + SĐT rồi tick ô.\n   Bấm Thu tiền như bình thường, app tự tích lượt. Khách không muốn thì để trống ô.\n\nKhách hỏi số lượt: vào mirafilm.vn/loyalty/ tra bằng SĐT.", cn: '', boi: 'Anh Hào', doc: '' },
      { id: 1, luc: cong(hom(), -2) + ' 21:05:00', tieu: 'Chụp test cho mọi nhân viên', nd: 'Từ hôm nay nhân viên chi nhánh nào cũng chụp test được ở máy booth: vào Nội bộ, chọn tên mình, nhập PIN.', cn: '', boi: 'Anh Hào', doc: cong(hom(), -1) + ' 09:40:00' }];
    // 18/12 Đổi chéo 2 chi nhánh (may-chu doi-cheo.js)
    if (/^(xinCheo|cheoDS|cheoTraLoi|cheoHuy|cheoDuyet)$/.test(lenh)) {
      var qc2 = S.ql ? (S.qlCN.length ? S.qlCN : ['CN1', 'CN2', 'CN3']) : [];
      S.cheo = S.cheo || [
        { id: 2, luc: hom() + ' 20:05:00', ly_do: 'Tối T7 em có lịch học bù', tt: 'cho_b', a: { ten: 'Minh Thư', cn: 'CN2', ngay: cong(hom(), 2), ca: 'Ca 3', gio: '17:30 - 22:30', duyet: '' }, b: { ten: 'Vân Uyên', cn: 'CN1', ngay: cong(hom(), 3), ca: 'Ca 2', gio: '13:30 - 17:30', duyet: '' } },
        { id: 1, luc: hom() + ' 19:40:00', ly_do: 'Em đổi để đi khám răng', tt: 'cho_ql', a: { ten: 'Bảo Hân', cn: 'CN1', ngay: cong(hom(), 1), ca: 'Ca 2', gio: '13:30 - 17:30', duyet: '' }, b: { ten: 'Thế Hùng', cn: 'CN2', ngay: cong(hom(), 2), ca: 'Ca 3', gio: '17:30 - 22:30', duyet: '' } }];
      var ra = function (x) { return Object.assign({}, x, { toiXin: x.a.ten === S.ten, toiTraLoi: x.b.ten === S.ten && x.tt === 'cho_b', duyetA: x.tt === 'cho_ql' && !x.a.duyet && qc2.indexOf(x.a.cn) >= 0, duyetB: x.tt === 'cho_ql' && !x.b.duyet && qc2.indexOf(x.b.cn) >= 0 }); };
      if (lenh === 'cheoDS') return S.cheo.filter(function (x) { return S.ql ? (qc2.indexOf(x.a.cn) >= 0 || qc2.indexOf(x.b.cn) >= 0) : (x.a.ten === S.ten || x.b.ten === S.ten); }).map(ra);
      if (lenh === 'xinCheo') { if (a.cn === a.cn2) loi('Cùng chi nhánh thì dùng Đổi ca (làm thay)'); var id = S.cheo.length + 1;
        S.cheo.unshift({ id: id, luc: luc(), ly_do: a.lyDo || '', tt: 'cho_b', a: { ten: S.ten, cn: a.cn, ngay: a.ngay, ca: a.ca, gio: '', duyet: '' }, b: { ten: a.ten2, cn: a.cn2, ngay: a.ngay2, ca: a.ca2, gio: '', duyet: '' } }); return { id: id }; }
      var yc = S.cheo.filter(function (x) { return x.id === a.id; })[0]; if (!yc) loi('Không thấy yêu cầu');
      if (lenh === 'cheoTraLoi') { yc.tt = a.dong ? 'cho_ql' : 'tuchoi'; if (!a.dong) yc.tuchoi = S.ten; return { ok: true, tt: yc.tt }; }
      if (lenh === 'cheoHuy') { yc.tt = 'huy'; return { ok: true }; }
      var yy = ra(yc); if (!yy.duyetA && !yy.duyetB) loi('Phần chi nhánh của bạn đã duyệt');
      if (!a.dong) { yc.tt = 'tuchoi'; yc.tuchoi = S.ten; return { ok: true, tt: 'tuchoi' }; }
      if (yy.duyetA) yc.a.duyet = S.ten; if (yy.duyetB) yc.b.duyet = S.ten;
      if (yc.a.duyet && yc.b.duyet) { yc.tt = 'dong'; return { ok: true, tt: 'dong' }; }
      return { ok: true, tt: 'cho_ql', con: yc.a.duyet ? yc.b.cn : yc.a.cn };
    }
    // 18/12 Thêm › Nhân viên theo chi nhánh (quản lý)
    if (lenh === 'nvCN' || lenh === 'nvCNDoi') {
      if (!S.ql) loi('Chỉ quản lý chỉnh được chi nhánh của nhân viên');
      S.nvcn = S.nvcn || [['Bảo Hân', 'CN1'], ['Hoa Trúc', 'CN2'], ['Huỳnh Như', 'CN1'], ['Kim Thoa', 'CN3'], ['Minh Thư', 'CN2'], ['Ngọc Anh', 'CN1,CN3'], ['Thế Hùng', 'CN2'], ['Thu Tâm', 'CN2'], ['Vân Uyên', 'CN1,CN3']]
        .map(function (x, i) { return { email: 'nv' + p2(i + 1) + '@nv.mirafilm.vn', ma: 'NV' + p2(i + 1), ten: x[0], cn: x[1].split(','), cho: false }; });
      var qc = S.qlCN.length ? S.qlCN : ['CN1', 'CN2', 'CN3'];
      if (lenh === 'nvCN') return { qlCN: qc, ds: S.nvcn };
      var ng = S.nvcn.filter(function (x) { return x.email === a.email; })[0]; if (!ng) loi('Không thấy nhân viên này');
      if (qc.indexOf(a.chiNhanh) < 0) loi('Bạn chỉ chỉnh được chi nhánh mình quản lý (' + qc.join(', ') + ')');
      var moi = a.bat ? ng.cn.concat(ng.cn.indexOf(a.chiNhanh) < 0 ? [a.chiNhanh] : []) : ng.cn.filter(function (c) { return c !== a.chiNhanh; });
      if (!moi.length) loi(ng.ten + ' phải còn ít nhất 1 chi nhánh');
      moi.sort(); var doi = moi.join() !== ng.cn.join(); ng.cn = moi; if (doi) ng.cho = true;
      return { ok: true, cn: moi, doi: doi };
    }
    if (lenh === 'tbDS') return { ds: S.tbnv, moi: S.tbnv.filter(function (x) { return !x.doc; }).length };
    if (lenh === 'tbDoc') { S.tbnv.forEach(function (x) { if (x.id === a.id) x.doc = luc(); }); return { ok: true }; }
    if (lenh === 'pushKhoa' || lenh === 'pushDK') loi('Bản thử không gửi thông báo');
    loi('Bản thử chưa có: ' + lenh);
  }
  window.MF_DEMO = function (fn, args) {
    return new Promise(function (ok, hong) {
      setTimeout(function () {
        try {
          if (fn === 'btNV') ok(JSON.parse(JSON.stringify(btNV(args[1], args[2]))));
          else if (fn === 'btDN' || fn === 'btQuenMKNV') ok({ tok: 'demo', vai: 'nv', ten: S.ten, ql: S.ql });
          else if (fn === 'btThoat') ok({ ok: true });
          else hong(new Error('Bản thử chưa có: ' + fn));
        } catch (e) { hong(e); }
      }, 150 + Math.random() * 200);
    });
  };
  // dải "Bản thử" + đổi vai
  document.addEventListener('DOMContentLoaded', function () {
    var b = document.createElement('div');
    b.style.cssText = 'position:sticky;top:0;z-index:30;background:#E8B04A;color:#141110;font:500 13px/1.3 Inter,system-ui,sans-serif;padding:8px 12px;display:flex;justify-content:space-between;align-items:center;gap:8px';
    b.innerHTML = '<span>BẢN THỬ: dữ liệu mẫu, không ghi gì thật</span><span><button data-v="nv" style="font:inherit;padding:4px 10px;border-radius:999px;border:1px solid #141110;background:' + (VAI === 'nv' ? '#141110;color:#E8B04A' : 'transparent;color:#141110') + '">Nhân viên</button> <button data-v="ql" style="font:inherit;padding:4px 10px;border-radius:999px;border:1px solid #141110;background:' + (VAI === 'ql' ? '#141110;color:#E8B04A' : 'transparent;color:#141110') + '">Quản lý</button></span>';
    document.body.insertBefore(b, document.body.firstChild);
    [].forEach.call(b.querySelectorAll('button'), function (x) { x.onclick = function () { try { localStorage.setItem('mfdemo_vai', x.getAttribute('data-v')); Object.keys(localStorage).forEach(function (k) { if (/^mfcc/.test(k)) localStorage.removeItem(k); }); } catch (e) { } location.reload(); }; });
  });
})();
