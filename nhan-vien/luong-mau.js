// BẢN THỬ 18/12 – dữ liệu lương MẪU cho tab Lương (app NV › Quản lý) và /booth › Nhân viên › Lương.
// Chỉ dùng cho demo/kiểm thử (nạp kèm demo-mock.js), không gọi máy chủ. Cùng dạng máy chủ sẽ trả cho lệnh 'luong'.
//   luong({th:'YYYY-MM', cn:[…]}) → { th, hom, dangChay, cap, tuan[], nguoi[], cn{} }
//   tuan  = [{ tu, den, nhan, tt: 'xong' (tuần đã hết) | 'chay' (đang chạy) }]  – phần tuần nằm trong tháng, T2→CN
//   nguoi = [{ ma, ten, cn, tong, ca, gio, luong, thuong, dc, tuan{tu: {ca, gio, tong, duyet{so, boi, luc}|null}}, dsCa[], dsDc[], canh }]
//   cn{CNx} = { tam{tong, luong, thuong, dc, ca, gio}, du{daXep, chuaXep, thuongUoc, baoVe, keToan, quanLy (chỉ admin), nv, tong}, truoc{cungKy, caThang}, ngay[], truocNgay[] }
(function () {
  var NV = {
    CN1: [['NV03', 'Kim Thoa'], ['NV05', 'Bảo Hân'], ['NV07', 'Huỳnh Như'], ['NV11', 'Vân Uyên'], ['NV14', 'Thu Tâm'], ['NV19', 'Minh Thư'], ['NV22', 'Gia Hân']],
    CN2: [['NV08', 'Hoa Trúc'], ['NV12', 'Trúc Anh'], ['NV16', 'Phương Vy'], ['NV18', 'Thanh Ngân'], ['NV21', 'Khánh Linh'], ['NV24', 'Mai Anh']],
    CN3: [['NV09', 'Ngọc Ngà'], ['NV13', 'Khiết Miêu'], ['NV15', 'Ngọc Giàu'], ['NV17', 'Bích Ngọc'], ['NV20', 'Tường Vi'], ['NV26', 'Thảo My']]
  };
  var LUONG_GIO = { CN1: 25000, CN2: 27000, CN3: 25000 };
  var QUAN_LY = { CN1: 6000000, CN2: 9000000, CN3: 6000000 };   // bản thử: Lương MB quản lý chia theo CN (Sổ thu chi) – CHỈ trả cho admin
  // Bảo vệ (bản đồ hệ thống / Sổ thu chi _cp_du_bao Q9:S14): CN1 cố định tháng = lương BV tháng trước (BCTC);
  // CN2 27k/giờ, CN3 30k/giờ × 1,08 VAT; lịch BV CN2, CN3: T2–T5 12h–22h (10 giờ) · T6 12h–23h (11) · T7–CN 10h–23h (13).
  var BV_GIO = { CN2: 27000, CN3: 30000 }, BV_VAT = 1.08, BV_CN1_THANG_TRUOC = 4500000;
  function gioBV(d) { var t = thu(d); return t === 0 || t === 6 ? 13 : t === 5 ? 11 : 10; }
  function baoVe(cn, tu, den) {   // {tien, gio} từ ngày tu tới den (gồm)
    var g = 0; for (var d = tu; d <= den; d = cong(d, 1)) g += gioBV(d);
    return { gio: g, tien: cn === 'CN1' ? null : Math.round(g * BV_GIO[cn] * BV_VAT) };
  }
  var KE_TOAN = { CN1: 667000, CN2: 667000, CN3: 666000 };
  var DUYET = {};   // 'tu|ma|cn' → {so, boi, luc}  (bản thử: giữ trong trang)
  function p2(n) { return ('0' + n).slice(-2); }
  function iso(d) { return d.getUTCFullYear() + '-' + p2(d.getUTCMonth() + 1) + '-' + p2(d.getUTCDate()); }
  function nd(s) { return new Date(s + 'T00:00:00Z'); }
  function cong(s, n) { return iso(new Date(nd(s).getTime() + n * 864e5)); }
  function thu(s) { return nd(s).getUTCDay(); }
  function homVN() { return iso(new Date(Date.now() + 7 * 3600e3)); }
  function seed(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return function () { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; }; }
  function gioCa(d, ca) { var t = thu(d), cuoiTuan = t === 0 || t === 6; return ca === 1 ? (cuoiTuan ? 5 : 4) : ca === 2 ? 4 : (t === 5 || cuoiTuan ? 6 : 5); }
  function nguoiCa(d, ca) { var t = thu(d); return (t === 0 || t === 6) && ca > 1 ? 3 : 2; }
  function thuMon(s) { var t = thu(s); return cong(s, t === 0 ? -6 : 1 - t); }
  function cuoiThang(th) { var p = th.split('-'); return iso(new Date(Date.UTC(+p[0], +p[1], 0))); }
  function thTruoc(th) { var p = th.split('-'), d = new Date(Date.UTC(+p[0], +p[1] - 2, 1)); return iso(d).slice(0, 7); }

  // Sinh ca đã chốt của 1 CN trong 1 tháng tới ngày 'den' (gồm)
  function sinhCa(cn, th, den) {
    var r = seed(cn + th), ds = NV[cn], out = [], d = th + '-01';
    while (d <= den && d.slice(0, 7) === th) {
      for (var ca = 1; ca <= 3; ca++) {
        var n = nguoiCa(d, ca), da = {};
        for (var k = 0; k < n; k++) {
          var i; do { i = Math.floor(r() * ds.length); } while (da[i]); da[i] = 1;
          var g = gioCa(d, ca), le = d === '2026-12-24' || d === '2026-12-31' ? 1 : 0;   // bản thử: không có lễ trong T12
          var lg = g * LUONG_GIO[cn] * (le ? 3 : 1), tg = r() < 0.32 ? [20000, 30000, 50000][Math.floor(r() * 3)] : 0;
          out.push({ d: d, ca: 'Ca ' + ca, ma: ds[i][0], ten: ds[i][1], gio: g, luong: lg, thuong: tg });
        }
      }
      d = cong(d, 1);
    }
    return out;
  }
  function dieuChinh(cn, th) {   // vài dòng Điều chỉnh công mẫu
    if (th === '2026-12') return { CN1: [{ ma: 'NV05', d: '2026-12-05', nd: 'Làm thêm 60′ (QL duyệt 16/12)', tien: 25000 }], CN2: [{ ma: 'NV12', d: '2026-12-09', nd: 'Về sớm 30′', tien: -13500 }], CN3: [{ ma: 'NV13', d: '2026-12-11', nd: 'Làm thêm 30′', tien: 12500 }] }[cn];
    return [];
  }
  function tinhCN(cn, th, hom) {
    var dangChay = th === hom.slice(0, 7), cuoi = cuoiThang(th), den = dangChay ? cong(hom, -1) : cuoi;
    var ca = sinhCa(cn, th, den), dc = dieuChinh(cn, th).filter(function (x) { return x.d <= den; });
    var tr = th === '2026-12' ? sinhCa(cn, thTruoc(th), cuoiThang(thTruoc(th))) : [];
    return { ca: ca, dc: dc, den: den, cuoi: cuoi, dangChay: dangChay, truoc: tr };
  }

  window.LuongMau = function (a) {
    var hom = a.hom || homVN(), th = a.th || hom.slice(0, 7), cns = a.cn && a.cn.length ? a.cn : ['CN1', 'CN2', 'CN3'];
    var cuoi = cuoiThang(th), dangChay = th === hom.slice(0, 7);
    // tuần (phần trong tháng)
    var tuan = [], tu = th + '-01';
    while (tu <= cuoi) { var cn7 = cong(thuMon(tu), 6), den = cn7 > cuoi ? cuoi : cn7;
      tuan.push({ tu: tu, mon: thuMon(tu), den: den, nhan: tu.slice(8) + '–' + den.slice(8) + '/' + den.slice(5, 7), tt: dangChay && cn7 >= hom ? (tu <= hom ? 'chay' : 'sau') : 'xong' });
      tu = cong(den, 1); }
    var tuanCua = function (d) { return tuan.filter(function (z) { return d >= z.tu && d <= z.den; })[0].tu; };
    var nguoi = [], cnOut = {};
    cns.forEach(function (cn) {
      var x = tinhCN(cn, th, hom), m = {};
      NV[cn].forEach(function (p) { m[p[0]] = { ma: p[0], ten: p[1], cn: cn, tong: 0, ca: 0, gio: 0, luong: 0, thuong: 0, dc: 0, tuan: {}, dsCa: [], dsDc: [], canh: '' }; });
      x.ca.forEach(function (c) { var p = m[c.ma], w = tuanCua(c.d); p.ca++; p.gio += c.gio; p.luong += c.luong; p.thuong += c.thuong; p.dsCa.push(c);
        var t = p.tuan[w] || (p.tuan[w] = { ca: 0, gio: 0, tong: 0, duyet: null }); t.ca++; t.gio += c.gio; t.tong += c.luong + c.thuong; });
      x.dc.forEach(function (c) { var p = m[c.ma], w = tuanCua(c.d); p.dc += c.tien; p.dsDc.push(c); var t = p.tuan[w] || (p.tuan[w] = { ca: 0, gio: 0, tong: 0, duyet: null }); t.tong += c.tien; });
      Object.keys(m).forEach(function (k) { var p = m[k]; p.tong = p.luong + p.thuong + p.dc;
        Object.keys(p.tuan).forEach(function (w) { var t = p.tuan[w], key = w + '|' + p.ten + '|' + cn;
          if (!(key in DUYET)) {   // trạng thái ban đầu của bản thử
            var tw = tuan.filter(function (z) { return z.tu === w; })[0];
            if (!dangChay || (tw && tw.den < cong(hom, -6))) DUYET[key] = { so: t.tong - (cn === 'CN1' && p.ma === 'NV05' && w === '2026-12-01' ? 25000 : 0), boi: cn === 'CN2' ? 'Hoa Trúc' : 'Ngọc Anh', luc: cong(tw ? tw.den : cuoi, 1) + ' 10:1' + (p.ma.charCodeAt(3) % 10) };
            else DUYET[key] = null;
          }
          t.duyet = DUYET[key];
        });
        if (cn === 'CN1' && p.ma === 'NV03' && dangChay) p.canh = 'Còn 1 mục đối chiếu công: T7 12/12 Ca 3 có trong lịch nhưng chưa có tên trong chốt ca → chưa tính lương ca này';
        if (cn === 'CN2' && p.ma === 'NV12' && dangChay) p.canh = 'Còn 1 mục đối chiếu công: T4 09/12 Ca 3 quên vào ca';
        if (p.ca) nguoi.push(p); });
      // tạm tính + dự phóng
      var tam = { tong: 0, luong: 0, thuong: 0, dc: 0, ca: 0, gio: 0 };
      x.ca.forEach(function (c) { tam.luong += c.luong; tam.thuong += c.thuong; tam.ca++; tam.gio += c.gio; });
      x.dc.forEach(function (c) { tam.dc += c.tien; }); tam.tong = tam.luong + tam.thuong + tam.dc;
      var daXep = 0, chuaXep = 0, caCon = 0, d = cong(x.den, 1), hetLich = cong(thuMon(hom), 13);   // lịch đã công bố tới hết tuần sau
      while (d <= cuoi) { for (var c = 1; c <= 3; c++) { var tien = nguoiCa(d, c) * gioCa(d, c) * LUONG_GIO[cn]; caCon += nguoiCa(d, c); if (d <= hetLich) daXep += tien; else chuaXep += tien; } d = cong(d, 1); }
      var thuongUoc = tam.ca ? Math.round(tam.thuong / tam.ca * caCon / 1000) * 1000 : 0;
      var nvDu = tam.tong + daXep + chuaXep + thuongUoc;
      var bvT = baoVe(cn, th + '-01', cuoi), bvDa = baoVe(cn, th + '-01', x.den), bvTien = cn === 'CN1' ? BV_CN1_THANG_TRUOC : bvT.tien;
      var bv = { tien: bvTien, gio: bvT.gio, da: cn === 'CN1' ? Math.round(bvTien * bvDa.gio / bvT.gio) : bvDa.tien, cach: cn === 'CN1' ? 'cố định tháng = T' + +thTruoc(th).slice(5) : bvT.gio + ' giờ × ' + BV_GIO[cn] / 1000 + 'k × 1,08' };
      var du = { daXep: daXep, chuaXep: chuaXep, thuongUoc: thuongUoc, caCon: caCon, baoVe: bvTien, bv: bv, keToan: KE_TOAN[cn], nv: nvDu, tong: nvDu + bvTien + KE_TOAN[cn] };
      if (a.admin) { du.quanLy = QUAN_LY[cn]; du.tong += QUAN_LY[cn]; }
      // lũy kế theo ngày (biểu đồ)
      var ngay = [], s = 0, theoNgay = {};
      x.ca.forEach(function (c) { theoNgay[c.d] = (theoNgay[c.d] || 0) + c.luong + c.thuong; });
      x.dc.forEach(function (c) { theoNgay[c.d] = (theoNgay[c.d] || 0) + c.tien; });
      for (d = th + '-01'; d <= x.den; d = cong(d, 1)) { s += theoNgay[d] || 0; ngay.push(s); }
      var truocNgay = [], s2 = 0, tn = {}, cungKy = 0;
      x.truoc.forEach(function (c) { tn[c.d] = (tn[c.d] || 0) + c.luong + c.thuong; });
      var thT = thTruoc(th);
      for (d = thT + '-01'; d <= cuoiThang(thT); d = cong(d, 1)) { s2 += tn[d] || 0; truocNgay.push(s2); if (+d.slice(8) <= +x.den.slice(8)) cungKy = s2; }
      cnOut[cn] = { tam: tam, du: du, truoc: { cungKy: cungKy, caThang: s2, coDinh: (cn === 'CN1' ? BV_CN1_THANG_TRUOC : baoVe(cn, thTruoc(th) + '-01', cuoiThang(thTruoc(th))).tien) + KE_TOAN[cn] + (a.admin ? QUAN_LY[cn] : 0) }, ngay: ngay, truocNgay: truocNgay };
    });
    nguoi.sort(function (a, b) { return a.cn < b.cn ? -1 : a.cn > b.cn ? 1 : b.tong - a.tong; });
    return { th: th, hom: hom, dangChay: dangChay, cuoi: cuoi, den: dangChay ? cong(hom, -1) : cuoi, cap: hom + ' 06:00', tuan: tuan, nguoi: nguoi, cn: cnOut };
  };
  // Duyệt: ds = [{tu, ten, cn, so}] (khoá tu|tên|CN như máy chủ) – lưu số đã duyệt (lương đổi sau đó → báo lại)
  window.LuongMau.duyet = function (ds, boi) {
    var luc = new Date(Date.now() + 7 * 3600e3).toISOString().replace('T', ' ').slice(0, 16);
    ds.forEach(function (x) { DUYET[x.tu + '|' + x.ten + '|' + x.cn] = { so: x.so, boi: boi || 'Ngọc Anh', luc: luc }; });
    return { ok: true, so: ds.length };
  };
})();
