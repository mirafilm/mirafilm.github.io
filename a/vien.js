// Viền ảnh lẻ album (12/12, Hào duyệt bản 3): lề đều 4 cạnh, mép ảnh mờ + hạt nhiễu kiểu phim, mép gần thẳng.
// Máy chủ trả A.vien = { mau, le, mo, hat } khi phiên khớp quy tắc mirafilm.json › vien_anh_le. Ảnh gốc trên R2 giữ nguyên.
window.vienAnh = function (img, v) {
  v = v || {};
  var w = img.naturalWidth || img.width, h = img.naturalHeight || img.height, ng = Math.min(w, h);
  var m = Math.round(ng * (v.le == null ? 0.025 : v.le)), F = Math.max(3, Math.round(ng * (v.mo == null ? 0.028 : v.mo))), B = F * 2.2;
  var W = w + 2 * m, H = h + 2 * m, c = document.createElement('canvas'); c.width = W; c.height = H;
  var g = c.getContext('2d'), x0 = String(v.mau || '#0b0b0b').replace('#', '');
  if (x0.length === 3) x0 = x0.replace(/./g, '$&$&');
  var cr = parseInt(x0.substr(0, 2), 16), cg = parseInt(x0.substr(2, 2), 16), cb = parseInt(x0.substr(4, 2), 16);
  g.fillStyle = '#' + x0; g.fillRect(0, 0, W, H); g.drawImage(img, m, m, w, h);
  // bản mờ: thu nhỏ rồi phóng lại (Safari chưa chắc có ctx.filter)
  var k = Math.max(6, Math.round(ng / 90)), s = document.createElement('canvas'); s.width = Math.max(2, Math.round(w / k)); s.height = Math.max(2, Math.round(h / k));
  var sg = s.getContext('2d'); sg.imageSmoothingQuality = 'high'; sg.drawImage(img, 0, 0, s.width, s.height);
  var t = document.createElement('canvas'); t.width = W; t.height = H; var tg = t.getContext('2d'); tg.imageSmoothingQuality = 'high'; tg.drawImage(s, m, m, w, h);
  var A = g.getImageData(0, 0, W, H), Bm = tg.getImageData(0, 0, W, H).data, d = A.data;
  var hat = v.hat == null ? 52 : v.hat, nen = 7, ht = Math.max(1, Math.round(ng / 900));   // hạt cùng cỡ dù ảnh nhỏ (lưới) hay to (lưu)
  var o2 = Math.max(12, Math.round(F * 1.6)), gx = Math.ceil(W / o2) + 2, gy = Math.ceil(H / o2) + 2, L = new Float32Array(gx * gy), i;
  for (i = 0; i < L.length; i++) L[i] = Math.random() * 2 - 1;
  function lf(x, y) { var fx = x / o2, fy = y / o2, ix = fx | 0, iy = fy | 0, ax = fx - ix, ay = fy - iy, p = iy * gx + ix;
    return (L[p] * (1 - ax) + L[p + 1] * ax) * (1 - ay) + (L[p + gx] * (1 - ax) + L[p + gx + 1] * ax) * ay; }
  var hang = new Float32Array(Math.ceil(W / ht) + 1);
  for (var y = 0; y < H; y++) {
    if (y % ht === 0) for (i = 0; i < hang.length; i++) hang[i] = Math.random() - .5;
    for (var x = 0; x < W; x++) {
      var dd = Math.min(x - m, y - m, m + w - 1 - x, m + h - 1 - y), j = (y * W + x) * 4, n = hang[(x / ht) | 0];
      if (dd < B) {
        var r = d[j], gg = d[j + 1], b = d[j + 2], u = Math.max(0, Math.min(1, dd / B)), mo = 1 - u * u;
        r += (Bm[j] - r) * mo; gg += (Bm[j + 1] - gg) * mo; b += (Bm[j + 2] - b) * mo;
        var vv = (dd + lf(x, y) * F * 0.06) / F, a = vv <= 0 ? 1 : vv >= 1 ? 0 : 1 - vv * vv * (3 - 2 * vv);
        r += (cr - r) * a; gg += (cg - gg) * a; b += (cb - b) * a;
        var q = n * hat * (1 - u) * (1 - a * 0.85) + n * nen * (1 - a);
        d[j] = r + q; d[j + 1] = gg + q; d[j + 2] = b + q;
      } else { var q2 = n * nen; d[j] += q2; d[j + 1] += q2; d[j + 2] += q2; }
    }
  }
  g.putImageData(A, 0, 0);
  return c;
};
