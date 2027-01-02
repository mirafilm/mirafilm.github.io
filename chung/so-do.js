/* 02/01/2027 (Hào: "vẽ sơ đồ như này cho trực quan"): sơ đồ đường tới từng chi nhánh, vẽ tay theo Google Maps rồi nắn cho đường vuông góc, phóng gần (không theo tỉ lệ).
   Khung 360 × 320, nền là khối nhà. duong = [x, y, rộng, cao]; ten = [tên đường, x, y, xoay dọc]; loi = nét chấm đỏ chạy giữa đường tới tiệm (đường 1 chiều); toi = mũi tên chỉ vào thẻ [x, y, góc]; ve = đường lộ dần khi sơ đồ tự vẽ (mặc định bằng loi); re = mũi tên đỏ trên nét chấm (nhiều hướng tới); mui = mũi tên đường 1 chiều [x, y, góc], chỉ ghi khi đã chắc;
   the = [x, y, rộng] thẻ địa chỉ, logo nằm ngay trên; p = ô gửi xe [x, y, số nhà, chữ nằm t trái, p phải]; moc = [x, y, canh, [dòng vi], [dòng en]]. */
(function () {
  'use strict';
  var SD = {
    CN1: {
      duong: [[176, 0, 56, 320], [0, 222, 360, 56]], so: '169', pho: 'Đinh Tiên Hoàng', the: [30, 134, 122],
      ten: [['Đinh Tiên Hoàng', 204, 94, 1], ['Điện Biên Phủ', 56, 250]],
      loi: 'M139 250H204V164M346 250H309M267 250H218', ve: ['M106 250H204V155', 'M354 250H204'], re: [[120, 250, 0], [290, 250, 180]], toi: [168, 163, 180], mui: [[204, 20, -90]],
      p: [], moc: [[246, 28, 'start', ['Cầu Bông'], ['Bong Bridge']]]
    },
    CN2: {
      duong: [[0, 168, 360, 44], [0, 0, 28, 320], [198, 0, 36, 320], [318, 0, 42, 320]], so: '270F', pho: 'Võ Thị Sáu', the: [72, 88, 100],
      ten: [['Võ Thị Sáu', 68, 190], ['Bà Huyện Thanh Quan', 14, 84, 1], ['Trương Định', 216, 266, 1], ['Trần Quốc Thảo', 339, 84, 1]],
      loi: 'M339 287V190H122', ve: ['M339 296V190H112'], re: [], toi: [122, 161, -90], mui: [[14, 190, 180], [14, 262, -90], [216, 24, -90]],
      p: [[242, 221, '181', 'p'], [281, 271, '87', 't']], moc: [[276, 136, 'middle', ['Hoa Yêu', 'Thương'], ['Flower', 'shop']], [44, 262, 'start', ['Từ bãi P đi bộ', '4 đến 6 phút'], ['4 to 6 min walk', 'from P']]]
    },
    CN3: {
      duong: [[56, 0, 52, 320], [0, 190, 360, 52]], so: '706', pho: 'Nguyễn Trãi', the: [116, 108, 100],
      ten: [['Triệu Quang Phục', 82, 95, 1], ['Nguyễn Trãi', 270, 216]],
      loi: 'M6 216H166', ve: ['M-6 216H176'], re: [], toi: [166, 183, -90], mui: [[342, 216, 0], [82, 20, -90]],
      p: [], moc: [[228, 132, 'start', ['Lầu 2,', 'trên GS25'], ['2nd floor,', 'above GS25']], [348, 28, 'end', ['Hội quán Nghĩa An'], ['Nghia An Hoi Quan']], [234, 285, 'middle', ['Gửi xe ngay cạnh tiệm'], ['Parking next to the studio']]]
    }
  };
  // trả về chuỗi SVG, rỗng nếu chi nhánh chưa có sơ đồ. Bản tiếng Anh ghi tên đường không dấu
  MF.soDo = function (cn) {
    var s = SD[cn], en = MF.L === 'en', E = MF.esc; if (!s) return '';
    var ten = function (x) { return E(en ? x.replace(/Đ/g, 'D').replace(/đ/g, 'd').normalize('NFD').replace(/[\u0300-\u036f]/g, '') : x); };
    var mui = function (a, c) { return '<path d="M8 0L-6 -9V9Z" transform="translate(' + a[0] + ' ' + a[1] + ') rotate(' + a[2] + ')" class="' + c + '"/>'; };
    var o = '<svg class="soDo" data-cn="' + cn + '" viewBox="0 0 360 320" role="img" aria-label="' + (en ? 'Sketch map to ' : 'Sơ đồ đường tới ') + s.so + ' ' + ten(s.pho) + '"><rect width="360" height="320" class="nen"/>';
    s.duong.forEach(function (d) { o += '<rect x="' + d[0] + '" y="' + d[1] + '" width="' + d[2] + '" height="' + d[3] + '" class="dg"/>'; });
    s.ten.forEach(function (d) { o += '<text x="' + d[1] + '" y="' + d[2] + '"' + (d[3] ? ' transform="rotate(-90 ' + d[1] + ' ' + d[2] + ')"' : '') + ' class="' + (d[4] ? 'mc' : 'td') + '" text-anchor="middle" dy=".35em">' + ten(d[0]) + '</text>'; });
    o += s.mui.map(function (a) { return mui(a, 'mui'); }).join('') + '<mask id="sd' + cn + '" maskUnits="userSpaceOnUse" x="0" y="0" width="360" height="320">' + (s.ve || [s.loi]).map(function (v) { return '<path d="' + v + '" pathLength="1" class="lo"/>'; }).join('') + '</mask><g mask="url(#sd' + cn + ')"><path d="' + s.loi + '" class="loi"/>' + s.re.map(function (a) { return mui(a, 'toi'); }).join('') + '</g>' + mui(s.toi, 'toi dich');
    s.p.forEach(function (p) { var t = p[3] === 't'; o += '<g transform="translate(' + p[0] + ' ' + p[1] + ')"><rect width="32" height="32" rx="5" class="oP"/><text x="16" y="16" dy=".36em" text-anchor="middle" class="cP">P</text><text x="' + (t ? -6 : 37) + '" y="16" dy=".36em" text-anchor="' + (t ? 'end' : 'start') + '" class="nha">' + p[2] + '</text></g>'; });
    s.moc.forEach(function (m) { o += '<text text-anchor="' + m[2] + '" class="mc">' + m[en ? 4 : 3].map(function (x, i) { return '<tspan x="' + m[0] + '" y="' + (m[1] + i * 17) + '">' + E(x) + '</tspan>'; }).join('') + '</text>'; });
    var w = s.the[2];
    return o + '<g transform="translate(' + s.the[0] + ' ' + s.the[1] + ')">' + MF.LOGO.replace('<svg ', '<svg x="' + (w / 2 - 19) + '" y="-40" width="38" height="35" ') +
      '<rect width="' + w + '" height="58" rx="6" class="the"/><rect x="3" y="3" width="' + (w - 6) + '" height="52" rx="4" class="vien"/><text x="' + w / 2 + '" y="29" text-anchor="middle" class="so">' + s.so + '</text><text x="' + w / 2 + '" y="47" text-anchor="middle" class="pho">' + ten(s.pho) + '</text></g></svg>';
  };
})();
