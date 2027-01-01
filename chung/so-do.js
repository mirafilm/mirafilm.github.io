/* 02/01/2027 (Hào: "vẽ sơ đồ như này cho trực quan"): sơ đồ đường tới từng chi nhánh, vẽ tay theo Google Maps (hướng và vị trí đúng, tỉ lệ gần đúng).
   Khung 360 × 270. duong = đường phố [điểm vẽ, rộng, tên, x, y, góc]; loi = lối đi bộ từ bãi xe; mui = mũi tên chiều chạy xe [x, y, góc]; bien = biển số nhà của tiệm; p = ô gửi xe [x, y, chữ dưới]; moc = mốc [x, y, [vi, en], canh]. */
(function () {
  'use strict';
  var SD = {
    CN1: {
      duong: [['M66 -5V80L150 180L228 274', 26, 'Đinh Tiên Hoàng', 189, 227, 50], ['M95 270L150 180L240 50L262 18', 28, 'Điện Biên Phủ', 192, 106, -55], ['M240 50L262 54L370 204', 28, 'Nguyễn Bỉnh Khiêm', 314, 117, 54], ['M66 80L-5 147', 16]],
      loi: 'M297 131L307 127L257 61L246 58L152 191L103 135L94 138', bien: [6, 116, '169'], mui: [121, 137, -130],
      p: [[268, 119, '32']], moc: [[86, 18, ['↑ Cầu Bông', '↑ Bong Bridge'], 'start'], [286, 236, ['Từ P đi bộ 9 phút', '9 min walk from P'], 'middle']]
    },
    CN2: {
      duong: [['M10 271L50 236L165 136L280 36L325 -3', 28, 'Võ Thị Sáu', 217, 81, -41], ['M-12 196L50 236L120 282', 18], ['M60 67L165 136L372 272', 18, 'Trương Định', 258, 197, 33], ['M236 -4L280 36L372 119', 26, 'Trần Quốc Thảo', 322, 66, 42]],
      loi: 'M304 80L308 72L283 50L87 214L72 180', bien: [6, 128, '270F'], mui: [120, 167, 139],
      p: [[242, 96, '181'], [288, 96, '87']], moc: [[206, 58, ['Hoa Yêu Thương', 'Flower shop'], 'end'], [118, 258, ['Bà Huyện Thanh Quan', 'Ba Huyen Thanh Quan'], 'start']]
    },
    CN3: {
      duong: [['M124 -5L117 275', 24, 'Triệu Quang Phục', 122, 62, -89], ['M-5 186L120 180L170 178L366 140', 28, 'Nguyễn Trãi', 284, 156, -11], ['M-5 247L366 236', 18, 'Trần Hưng Đạo', 252, 239, -2]],
      loi: '', bien: [178, 84, '706'], mui: [56, 183, -3],
      p: [[142, 94, '']], moc: [[178, 72, ['Lầu 2, trên GS25', '2nd floor, above GS25'], 'start'], [232, 28, ['Hội quán Nghĩa An', 'Nghia An Hoi Quan'], 'start']]
    }
  };
  // trả về chuỗi SVG, rỗng nếu chi nhánh chưa có sơ đồ. en = tên đường không dấu cho bản tiếng Anh
  MF.soDo = function (cn) {
    var s = SD[cn], en = MF.L === 'en', E = MF.esc; if (!s) return '';
    var ten = function (x) { return en ? x.replace(/Đ/g, 'D').replace(/đ/g, 'd').normalize('NFD').replace(/[̀-ͯ]/g, '') : x; };
    var b = s.bien, o = '<svg class="soDo" viewBox="0 0 360 270" role="img" aria-label="' + (en ? 'Sketch map to ' : 'Sơ đồ đường tới ') + b[2] + '"><rect width="360" height="270" class="nen"/>';
    s.duong.forEach(function (d) { o += '<path d="' + d[0] + '" class="dg" stroke-width="' + d[1] + '"/>'; });
    s.duong.forEach(function (d) { if (d[3]) o += '<text x="' + d[3] + '" y="' + d[4] + '" transform="rotate(' + d[5] + ' ' + d[3] + ' ' + d[4] + ')" class="td" text-anchor="middle" dy=".35em">' + E(ten(d[2])) + '</text>'; });
    o += '<path d="M-9 0H7M2 -5L8 0L2 5" transform="translate(' + s.mui[0] + ' ' + s.mui[1] + ') rotate(' + s.mui[2] + ')" class="mui"/>' + (s.loi ? '<path d="' + s.loi + '" class="loi"/>' : '');
    s.p.forEach(function (p) { o += '<g transform="translate(' + p[0] + ' ' + p[1] + ')"><rect width="26" height="26" rx="6" class="oP"/><text x="13" y="13" dy=".36em" text-anchor="middle" class="cP">P</text>' + (p[2] ? '<text x="13" y="40" text-anchor="middle" class="mc">' + p[2] + '</text>' : '') + '</g>'; });
    s.moc.forEach(function (m) { o += '<text x="' + m[0] + '" y="' + m[1] + '" text-anchor="' + m[3] + '" class="mc">' + E(m[2][en ? 1 : 0]) + '</text>'; });
    return o + '<g transform="translate(' + b[0] + ' ' + b[1] + ')"><rect width="84" height="46" rx="8" class="bien"/><text x="42" y="22" dy=".2em" text-anchor="middle" class="so">' + b[2] + '</text><text x="42" y="39" text-anchor="middle" class="mf">MIRAFILM</text></g></svg>';
  };
})();
