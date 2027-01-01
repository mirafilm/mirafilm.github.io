/* 02/01/2027 (Hào: "vẽ sơ đồ như này cho trực quan"): sơ đồ đường tới từng chi nhánh, vẽ tay theo Google Maps rồi nắn cho đường vuông góc, phóng gần (không theo tỉ lệ).
   Khung 360 × 320, nền là khối nhà. duong = [x, y, rộng, cao]; ten = [tên đường, x, y, xoay dọc]; loi = nét chấm đỏ chạy giữa đường tới tiệm (đường 1 chiều); toi = mũi tên chỉ vào thẻ [x, y, góc]; mui = mũi tên chiều chạy xe [x, y, góc];
   the = góc trái trên thẻ địa chỉ; xoay = tâm vòng xoay; p = ô gửi xe [x, y, số nhà, chữ nằm t trái, p phải, d dưới]; moc = [x, y, canh, [dòng vi], [dòng en]]. */
(function () {
  'use strict';
  var SD = {
    CN1: {
      duong: [[163, 0, 44, 320], [0, 150, 360, 44], [268, 172, 44, 148]], xoay: [290, 172], so: '169', pho: 'Đinh Tiên Hoàng', the: [8, 26],
      ten: [['Đinh Tiên Hoàng', 185, 257, 1], ['Điện Biên Phủ', 82, 172], ['Nguyễn Bỉnh Khiêm', 249, 257, 1, 't']],
      loi: 'M290 249V197A25 25 0 0 1 265 172H185V74H176', toi: [160, 74, 180], mui: [185, 20, -90], vach: 'M185 32V58',
      p: [[320, 233, '32', 'd']], moc: [[219, 28, 'start', ['Cầu Bông'], ['Bong Bridge']], [290, 102, 'middle', ['Vòng xoay', 'Điện Biên Phủ'], ['Dien Bien Phu', 'roundabout']], [16, 254, 'start', ['Từ bãi P đi bộ', '9 phút'], ['9 min walk', 'from P']]]
    },
    CN2: {
      duong: [[0, 168, 360, 44], [0, 0, 28, 320], [198, 0, 36, 320], [318, 0, 42, 320]], so: '270F', pho: 'Võ Thị Sáu', the: [40, 52],
      ten: [['Võ Thị Sáu', 76, 190], ['Bà Huyện Thanh Quan', 14, 84, 1], ['Trương Định', 216, 266, 1], ['Trần Quốc Thảo', 339, 84, 1]],
      loi: 'M339 287V190H130V180', toi: [130, 164, -90], mui: [14, 190, 180],
      p: [[242, 221, '181', 'p'], [281, 271, '87', 't']], moc: [[274, 136, 'middle', ['Hoa Yêu', 'Thương'], ['Flower', 'shop']], [44, 262, 'start', ['Từ bãi P đi bộ', '4 đến 6 phút'], ['4 to 6 min walk', 'from P']]]
    },
    CN3: {
      duong: [[56, 0, 44, 320], [0, 190, 360, 44]], so: '706', pho: 'Nguyễn Trãi', the: [110, 76],
      ten: [['Triệu Quang Phục', 78, 95, 1], ['Nguyễn Trãi', 270, 212]],
      loi: 'M6 212H183V202', toi: [183, 186, -90], mui: [342, 212, 0],
      p: [], moc: [[112, 64, 'start', ['Lầu 2, trên GS25'], ['2nd floor, above GS25']], [348, 28, 'end', ['Hội quán Nghĩa An'], ['Nghia An Hoi Quan']], [230, 282, 'middle', ['Gửi xe ngay cạnh tiệm'], ['Parking next to the studio']]]
    }
  };
  // trả về chuỗi SVG, rỗng nếu chi nhánh chưa có sơ đồ. Bản tiếng Anh ghi tên đường không dấu
  MF.soDo = function (cn) {
    var s = SD[cn], en = MF.L === 'en', E = MF.esc; if (!s) return '';
    var ten = function (x) { return E(en ? x.replace(/Đ/g, 'D').replace(/đ/g, 'd').normalize('NFD').replace(/[\u0300-\u036f]/g, '') : x); };
    var mui = function (a, c) { return '<path d="M8 0L-6 -9V9Z" transform="translate(' + a[0] + ' ' + a[1] + ') rotate(' + a[2] + ')" class="' + c + '"/>'; };
    var o = '<svg class="soDo" viewBox="0 0 360 320" role="img" aria-label="' + (en ? 'Sketch map to ' : 'Sơ đồ đường tới ') + s.so + ' ' + ten(s.pho) + '"><rect width="360" height="320" class="nen"/>';
    s.duong.forEach(function (d) { o += '<rect x="' + d[0] + '" y="' + d[1] + '" width="' + d[2] + '" height="' + d[3] + '" class="dg"/>'; });
    if (s.xoay) o += '<circle cx="' + s.xoay[0] + '" cy="' + s.xoay[1] + '" r="40" class="dg"/><circle cx="' + s.xoay[0] + '" cy="' + s.xoay[1] + '" r="12" class="nen"/>';
    s.ten.forEach(function (d) { o += '<text x="' + d[1] + '" y="' + d[2] + '"' + (d[3] ? ' transform="rotate(-90 ' + d[1] + ' ' + d[2] + ')"' : '') + ' class="' + (d[4] ? 'mc' : 'td') + '" text-anchor="middle" dy=".35em">' + ten(d[0]) + '</text>'; });
    o += mui(s.mui, 'mui') + (s.vach ? '<path d="' + s.vach + '" class="vach"/>' : '') + '<path d="' + s.loi + '" class="loi"/>' + mui(s.toi, 'toi');
    s.p.forEach(function (p) { var t = p[3] === 't', d = p[3] === 'd'; o += '<g transform="translate(' + p[0] + ' ' + p[1] + ')"><rect width="32" height="32" rx="5" class="oP"/><text x="16" y="16" dy=".36em" text-anchor="middle" class="cP">P</text><text x="' + (d ? 16 : t ? -6 : 37) + '" y="' + (d ? 46 : 16) + '" dy=".36em" text-anchor="' + (d ? 'middle' : t ? 'end' : 'start') + '" class="nha">' + p[2] + '</text></g>'; });
    s.moc.forEach(function (m) { o += '<text text-anchor="' + m[2] + '" class="mc">' + m[en ? 4 : 3].map(function (x, i) { return '<tspan x="' + m[0] + '" y="' + (m[1] + i * 17) + '">' + E(x) + '</tspan>'; }).join('') + '</text>'; });
    return o + '<g transform="translate(' + s.the[0] + ' ' + s.the[1] + ')"><rect width="146" height="96" rx="7" class="the"/><rect x="4" y="4" width="138" height="88" rx="4" class="vien"/>' + MF.LOGO.replace('<svg ', '<svg x="58" y="8" width="30" height="28" ') +
      '<text x="73" y="64" text-anchor="middle" class="so">' + s.so + '</text><text x="73" y="83" text-anchor="middle" class="pho">' + ten(s.pho) + '</text></g></svg>';
  };
})();
