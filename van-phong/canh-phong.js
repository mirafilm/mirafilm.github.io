// 19/12 (Hào): kiểu minh hoạ phẳng thay pixel – nhìn từ xa vẫn phân biệt được phòng nhờ dáng bàn/nội thất,
// trang phục, phụ kiện, đồ vật lớn sau lưng và màu thảm riêng của mỗi phòng. Vẽ SVG thuần, khung 160×120.
/* exported veCanh, CANH_MAU */
'use strict';
var DA = '#F0C7A0', DA2 = '#DFA97E', MUC = '#2B1D16';
var CANH_MAU = { gd: '#7A1C1C', lt: '#B9A27A', hc: '#2D3E5C', hd: '#2F6E6A', ns: '#C9962F', kt: '#3E7A52', tc: '#8A6A1E', vh: '#A8322A', it: '#4A5563', mk: '#C2577A' };
function pth(d, f, ex) { return '<path d="' + d + '" fill="' + f + '"' + (ex || '') + '/>'; }
function rct(x, y, w, h, f, r, ex) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '"' + (r ? ' rx="' + r + '"' : '') + ' fill="' + f + '"' + (ex || '') + '/>'; }
function trn(x, y, r, f, ex) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + f + '"' + (ex || '') + '/>'; }
// Người nhìn chính diện, phần dưới bị bàn che. cx = giữa, y = vai. o: {toc, mauToc, ao, ao2, co, pk[]}
function nguoi(cx, y, o) {
  var g = '', hy = y - 15, t = o.mauToc || '#3B2418';
  if (o.toc === 'dai') g += rct(cx - 13, hy - 6, 26, 30, t, 8);
  if (o.toc === 'bui') g += trn(cx, hy - 14, 6, t);
  if (o.mu === 'trum') g += pth('M' + (cx - 16) + ' ' + (y + 4) + ' Q' + (cx - 17) + ' ' + (hy - 18) + ' ' + cx + ' ' + (hy - 17) + ' Q' + (cx + 17) + ' ' + (hy - 18) + ' ' + (cx + 16) + ' ' + (y + 4) + 'Z', o.ao2);
  g += pth('M' + (cx - 19) + ' ' + (y + 30) + ' L' + (cx - 19) + ' ' + (y + 9) + ' Q' + (cx - 19) + ' ' + y + ' ' + (cx - 10) + ' ' + y + ' L' + (cx + 10) + ' ' + y + ' Q' + (cx + 19) + ' ' + y + ' ' + (cx + 19) + ' ' + (y + 9) + ' L' + (cx + 19) + ' ' + (y + 30) + 'Z', o.ao);
  if (o.co) g += pth('M' + (cx - 6) + ' ' + y + ' L' + cx + ' ' + (y + 9) + ' L' + (cx + 6) + ' ' + y + 'Z', o.co);
  if (o.caVat) g += pth('M' + (cx - 2) + ' ' + (y + 3) + ' L' + (cx + 2) + ' ' + (y + 3) + ' L' + (cx + 3) + ' ' + (y + 17) + ' L' + cx + ' ' + (y + 20) + ' L' + (cx - 3) + ' ' + (y + 17) + 'Z', o.caVat);
  if (o.soc) for (var i = 0; i < 3; i++) g += rct(cx - 19, y + 8 + i * 7, 38, 3, o.soc);
  if (o.vest) g += pth('M' + (cx - 19) + ' ' + (y + 30) + ' L' + (cx - 19) + ' ' + (y + 9) + ' Q' + (cx - 19) + ' ' + y + ' ' + (cx - 10) + ' ' + y + ' L' + (cx - 5) + ' ' + y + ' L' + (cx - 3) + ' ' + (y + 30) + 'Z M' + (cx + 19) + ' ' + (y + 30) + ' L' + (cx + 19) + ' ' + (y + 9) + ' Q' + (cx + 19) + ' ' + y + ' ' + (cx + 10) + ' ' + y + ' L' + (cx + 5) + ' ' + y + ' L' + (cx + 3) + ' ' + (y + 30) + 'Z', o.vest);
  if (o.day) g += pth('M' + (cx - 7) + ' ' + y + ' L' + cx + ' ' + (y + 14) + ' L' + (cx + 7) + ' ' + y, 'none', ' stroke="' + o.day + '" stroke-width="1.6"') + rct(cx - 4, y + 13, 8, 10, '#FFFCF5', 1.5, ' stroke="' + o.day + '" stroke-width="1"');
  g += rct(cx - 3.5, hy + 8, 7, 8, DA2, 2);
  g += trn(cx, hy, 11, DA);
  g += trn(cx - 11, hy + 1, 2.4, DA2) + trn(cx + 11, hy + 1, 2.4, DA2);
  // tóc
  var toc = {
    ngan: 'M' + (cx - 11.5) + ' ' + (hy + 1) + ' Q' + (cx - 13) + ' ' + (hy - 13) + ' ' + cx + ' ' + (hy - 12) + ' Q' + (cx + 13) + ' ' + (hy - 13) + ' ' + (cx + 11.5) + ' ' + (hy + 1) + ' Q' + (cx + 9) + ' ' + (hy - 6) + ' ' + cx + ' ' + (hy - 6) + ' Q' + (cx - 9) + ' ' + (hy - 6) + ' ' + (cx - 11.5) + ' ' + (hy + 1) + 'Z',
    re: 'M' + (cx - 11.5) + ' ' + (hy + 2) + ' Q' + (cx - 13) + ' ' + (hy - 13) + ' ' + (cx + 2) + ' ' + (hy - 12) + ' Q' + (cx + 13) + ' ' + (hy - 11) + ' ' + (cx + 11.5) + ' ' + (hy + 2) + ' Q' + (cx + 8) + ' ' + (hy - 5) + ' ' + (cx - 3) + ' ' + (hy - 6) + ' Q' + (cx - 9) + ' ' + (hy - 4) + ' ' + (cx - 11.5) + ' ' + (hy + 2) + 'Z',
    dai: 'M' + (cx - 12) + ' ' + (hy + 6) + ' Q' + (cx - 14) + ' ' + (hy - 14) + ' ' + cx + ' ' + (hy - 12) + ' Q' + (cx + 14) + ' ' + (hy - 14) + ' ' + (cx + 12) + ' ' + (hy + 6) + ' Q' + (cx + 8) + ' ' + (hy - 6) + ' ' + (cx + 1) + ' ' + (hy - 7) + ' Q' + (cx - 8) + ' ' + (hy - 6) + ' ' + (cx - 12) + ' ' + (hy + 6) + 'Z',
    bui: 'M' + (cx - 11.5) + ' ' + (hy + 1) + ' Q' + (cx - 12) + ' ' + (hy - 12) + ' ' + cx + ' ' + (hy - 12) + ' Q' + (cx + 12) + ' ' + (hy - 12) + ' ' + (cx + 11.5) + ' ' + (hy + 1) + ' Q' + (cx + 6) + ' ' + (hy - 7) + ' ' + cx + ' ' + (hy - 7) + ' Q' + (cx - 6) + ' ' + (hy - 7) + ' ' + (cx - 11.5) + ' ' + (hy + 1) + 'Z',
    bob: 'M' + (cx - 13) + ' ' + (hy + 9) + ' Q' + (cx - 15) + ' ' + (hy - 14) + ' ' + cx + ' ' + (hy - 12) + ' Q' + (cx + 15) + ' ' + (hy - 14) + ' ' + (cx + 13) + ' ' + (hy + 9) + ' L' + (cx + 9) + ' ' + (hy + 9) + ' L' + (cx + 9) + ' ' + (hy - 4) + ' L' + (cx - 9) + ' ' + (hy - 4) + ' L' + (cx - 9) + ' ' + (hy + 9) + 'Z',
    hoi: 'M' + (cx - 11.5) + ' ' + (hy + 2) + ' Q' + (cx - 12) + ' ' + (hy - 6) + ' ' + (cx - 8) + ' ' + (hy - 8) + ' L' + (cx - 8) + ' ' + (hy - 2) + 'Z M' + (cx + 11.5) + ' ' + (hy + 2) + ' Q' + (cx + 12) + ' ' + (hy - 6) + ' ' + (cx + 8) + ' ' + (hy - 8) + ' L' + (cx + 8) + ' ' + (hy - 2) + 'Z M' + (cx - 9) + ' ' + (hy - 8) + ' Q' + cx + ' ' + (hy - 13) + ' ' + (cx + 9) + ' ' + (hy - 8) + ' Q' + cx + ' ' + (hy - 10) + ' ' + (cx - 9) + ' ' + (hy - 8) + 'Z'
  };
  if (o.toc === 'xoan') { [[-9, -6], [-4, -10], [2, -11], [8, -8], [11, -2], [-11, -1]].forEach(function (p) { g += trn(cx + p[0], hy + p[1], 5, t); }); }
  else if (toc[o.toc]) g += pth(toc[o.toc], t);
  // mặt
  g += trn(cx - 4, hy + 1.5, 1.4, MUC) + trn(cx + 4, hy + 1.5, 1.4, MUC);
  g += pth('M' + (cx - 2.5) + ' ' + (hy + 6) + ' Q' + cx + ' ' + (hy + 8) + ' ' + (cx + 2.5) + ' ' + (hy + 6), 'none', ' stroke="' + MUC + '" stroke-width="1.1" stroke-linecap="round"');
  g += trn(cx - 7, hy + 5, 1.8, '#E59A86', ' opacity=".55"') + trn(cx + 7, hy + 5, 1.8, '#E59A86', ' opacity=".55"');
  (o.pk || []).forEach(function (p) {
    if (p === 'kinh') g += '<g fill="none" stroke="' + MUC + '" stroke-width="1.2"><circle cx="' + (cx - 4) + '" cy="' + (hy + 1.5) + '" r="3.4"/><circle cx="' + (cx + 4) + '" cy="' + (hy + 1.5) + '" r="3.4"/><path d="M' + (cx - .6) + ' ' + (hy + 1.5) + 'h1.2"/></g>';
    if (p === 'tainghe') g += pth('M' + (cx - 12) + ' ' + (hy + 1) + ' Q' + cx + ' ' + (hy - 22) + ' ' + (cx + 12) + ' ' + (hy + 1), 'none', ' stroke="' + MUC + '" stroke-width="2"') + rct(cx - 14, hy - 2, 4, 7, MUC, 2) + rct(cx + 10, hy - 2, 4, 7, MUC, 2) + pth('M' + (cx + 12) + ' ' + (hy + 5) + ' Q' + (cx + 10) + ' ' + (hy + 10) + ' ' + (cx + 4) + ' ' + (hy + 9), 'none', ' stroke="' + MUC + '" stroke-width="1.4"');
    if (p === 'visor') g += pth('M' + (cx - 12) + ' ' + (hy - 5) + ' L' + (cx + 12) + ' ' + (hy - 5) + ' L' + (cx + 15) + ' ' + (hy - 1) + ' L' + (cx - 15) + ' ' + (hy - 1) + 'Z', '#3E8A5C', ' opacity=".9"');
    if (p === 'mu') g += pth('M' + (cx - 11.5) + ' ' + (hy - 3) + ' Q' + (cx - 11) + ' ' + (hy - 15) + ' ' + cx + ' ' + (hy - 14) + ' Q' + (cx + 11) + ' ' + (hy - 15) + ' ' + (cx + 11.5) + ' ' + (hy - 3) + 'Z', '#B3261E') + rct(cx - 2, hy - 5, 20, 4, '#8A1C16', 2);
    if (p === 'noi') g += pth('M' + (cx - 14) + ' ' + (hy - 5) + ' Q' + (cx - 10) + ' ' + (hy - 17) + ' ' + (cx + 4) + ' ' + (hy - 15) + ' Q' + (cx + 16) + ' ' + (hy - 13) + ' ' + (cx + 13) + ' ' + (hy - 6) + 'Z', '#B3261E') + trn(cx + 2, hy - 16, 2, '#B3261E');
    if (p === 'no') g += pth('M' + (cx - 1) + ' ' + (hy - 16) + ' l-7 -4 v8z M' + (cx + 1) + ' ' + (hy - 16) + ' l7 -4 v8z', '#B3261E') + trn(cx, hy - 16, 2, '#8A1C16');
  });
  return '<g class="nvNguoi">' + g + '</g>';
}
// đồ vật dùng chung
function manHinh(x, y, w, h, nen) { return rct(x, y, w, h, '#3D3A38', 2) + rct(x + 2, y + 2, w - 4, h - 5, nen || '#CFE3EA', 1) + rct(x + w / 2 - 2, y + h, 4, 4, '#3D3A38') + rct(x + w / 2 - 7, y + h + 3, 14, 2, '#3D3A38', 1); }
function chau(x, y) { return rct(x - 6, y, 12, 11, '#B5643B', 2) + pth('M' + x + ' ' + y + ' C' + (x - 12) + ' ' + (y - 6) + ' ' + (x - 8) + ' ' + (y - 18) + ' ' + x + ' ' + (y - 20) + ' C' + (x + 8) + ' ' + (y - 18) + ' ' + (x + 12) + ' ' + (y - 6) + ' ' + x + ' ' + y + 'Z', '#4E8B57') + pth('M' + x + ' ' + y + ' L' + x + ' ' + (y - 14), 'none', ' stroke="#3A6B42" stroke-width="1.2"'); }
function ban(x, y, w, mat, than, tron) {   // bàn chữ nhật: mặt + thân
  return rct(x, y, w, 6, mat, 2) + rct(x + 3, y + 6, w - 6, 22, than, tron || 0);
}
function thamVa(ma) { return '<ellipse cx="80" cy="104" rx="70" ry="13" fill="' + CANH_MAU[ma] + '" opacity=".22"/>'; }
var CANH = {
  // Phòng giám đốc: ghế lưng cao bọc nhung, bàn gỗ tối cong, kệ sách sau lưng, tập hồ sơ "chờ duyệt" + chuông
  gd: function () {
    var g = thamVa('gd');
    g += rct(14, 14, 28, 58, '#6B4A33', 2) + [20, 34, 48].map(function (y) { return rct(14, y + 4, 28, 2, '#553A27') + rct(17, y - 8, 4, 12, '#B3261E') + rct(22, y - 6, 4, 10, '#D4A95E') + rct(27, y - 9, 5, 13, '#2D3E5C') + rct(33, y - 7, 3, 11, '#E9E1CC'); }).join('');
    g += pth('M58 66 L58 22 Q58 10 80 10 Q102 10 102 22 L102 66Z', '#6E1212') + pth('M64 62 L64 24 Q64 16 80 16 Q96 16 96 24 L96 62Z', '#8A2420');
    g += nguoi(80, 48, { toc: 'hoi', mauToc: '#B9B2A6', ao: '#2B1D16', vest: '#3A2A22', co: '#FBF7EE', caVat: '#D4A95E', pk: ['kinh'] });
    g += pth('M18 76 Q80 66 142 76 L142 82 L18 82Z', '#4E2E1A') + rct(24, 82, 112, 22, '#5E3A22', 3) + rct(70, 86, 20, 4, '#D4A95E', 1);
    g += rct(98, 66, 26, 8, '#6E1212', 1) + rct(100, 62, 24, 5, '#FBF7EE', 1) + rct(98, 66, 26, 2, '#D4A95E');
    g += pth('M38 73 a6 6 0 0 1 12 0z', '#D4A95E') + rct(37, 73, 14, 2, '#8A6420', 1);
    return g;
  },
  // Lễ tân: quầy cong phía trước, tủ ô thư sau lưng, chuông quầy, chồng phong bì
  lt: function () {
    var g = thamVa('lt');
    g += rct(98, 14, 46, 50, '#C9A97A', 3);
    for (var r = 0; r < 3; r++) for (var c = 0; c < 3; c++) g += rct(101 + c * 14, 17 + r * 15, 12, 12, '#A8875A', 1) + (r + c) % 2 * 0 + ((r * 3 + c) % 3 !== 1 ? rct(103 + c * 14, 22 + r * 15, 8, 6, '#FBF7EE', 1) : '');
    g += nguoi(70, 48, { toc: 'bui', mauToc: '#3B2418', ao: '#E9E1CC', co: '#FBF7EE', pk: ['no', 'tainghe'] });
    g += pth('M12 76 Q80 62 148 76 L148 106 Q80 94 12 106Z', '#E6D4B4') + pth('M12 76 Q80 62 148 76 L148 82 Q80 68 12 82Z', '#F5ECDB') + pth('M12 92 Q80 80 148 92 L148 95 Q80 83 12 95Z', '#C9A97A');
    g += pth('M110 70 a7 7 0 0 1 14 0z', '#D4A95E') + rct(108, 70, 18, 2.5, '#8A6420', 1) + trn(117, 62, 1.6, '#D4A95E');
    g += [0, 4, 8].map(function (d) { return rct(30 + d, 64 - d, 22, 12, '#FBF7EE', 1, ' stroke="#CDBFA6" stroke-width=".8"') + pth('M' + (30 + d) + ' ' + (64 - d) + ' l11 7 l11 -7', 'none', ' stroke="#CDBFA6" stroke-width=".8"'); }).join('');
    return g;
  },
  // Pháp lý: cân công lý lớn, tủ sách luật bìa xanh, con dấu đỏ
  hc: function () {
    var g = thamVa('hc');
    g += rct(14, 12, 30, 62, '#3A2A22', 2) + [18, 38].map(function (y) { return rct(14, y + 16, 30, 2, '#2B1D16') + [0, 6, 12, 18, 24].map(function (d, i) { return rct(16 + d, y, 5, 16, ['#2D3E5C', '#7A1C1C', '#2D3E5C', '#3E4F6E', '#7A1C1C'][i], 1); }).join(''); }).join('');
    g += '<g transform="translate(122 10)"><rect x="-1.5" y="6" width="3" height="50" fill="#B08648"/><rect x="-10" y="54" width="20" height="5" rx="2" fill="#B08648"/><path d="M-20 14 L20 14" stroke="#D4A95E" stroke-width="2.5"/><circle cx="0" cy="8" r="3.5" fill="#D4A95E"/>' +
      '<path d="M-20 14 L-27 30 M-20 14 L-13 30 M20 14 L13 30 M20 14 L27 30" stroke="#B08648" stroke-width="1"/><path d="M-29 30 Q-20 38 -11 30Z M11 30 Q20 38 29 30Z" fill="#D4A95E"/></g>';
    g += nguoi(78, 48, { toc: 'dai', mauToc: '#1F1A1C', ao: '#2D3E5C', vest: '#24324A', co: '#FBF7EE' });
    g += ban(30, 76, 100, '#8C5A36', '#6B4227', 2);
    g += rct(98, 62, 6, 9, '#5A3A24', 2) + rct(95, 70, 12, 6, '#B3261E', 1) + rct(56, 68, 26, 8, '#FBF7EE', 1) + rct(60, 71, 10, 1.5, '#9C8F80') + trn(76, 72, 3, '#B3261E', ' opacity=".8"');
    return g;
  },
  // Hợp đồng & Đối tác: bàn tròn họp, 2 ghế đối diện, tờ hợp đồng có chữ ký, tủ hồ sơ
  hd: function () {
    var g = thamVa('hd');
    g += rct(118, 22, 28, 56, '#8FA39E', 3) + [26, 44, 62].map(function (y) { return rct(121, y, 22, 14, '#7A8F8A', 2) + rct(128, y + 5, 8, 2.5, '#D4A95E', 1); }).join('');
    g += rct(18, 52, 20, 36, '#2F6E6A', 6) + rct(14, 70, 28, 8, '#22514E', 3);
    g += nguoi(80, 48, { toc: 'ngan', mauToc: '#6A4128', ao: '#2F6E6A', co: '#FBF7EE', caVat: '#D4A95E' });
    g += '<ellipse cx="80" cy="80" rx="44" ry="10" fill="#B07A4E"/><ellipse cx="80" cy="78" rx="44" ry="10" fill="#C9935F"/><rect x="76" y="86" width="8" height="18" fill="#8C5A36"/><ellipse cx="80" cy="104" rx="16" ry="3" fill="#8C5A36"/>';
    g += '<g transform="rotate(-8 70 76)"><rect x="56" y="69" width="26" height="14" rx="1" fill="#FBF7EE"/><rect x="59" y="72" width="16" height="1.5" fill="#9C8F80"/><rect x="59" y="75" width="12" height="1.5" fill="#9C8F80"/><path d="M60 80 q4 -3 7 0 t7 -1" stroke="#2D3E5C" stroke-width="1.2" fill="none"/></g>';
    g += rct(92, 72, 18, 3, '#2B1D16', 1.5) + rct(108, 72, 4, 3, '#D4A95E', 1);
    return g;
  },
  // Nhân sự: bảng ghim ảnh thẻ nhân viên, thẻ đeo cổ, ghế sofa nhỏ
  ns: function () {
    var g = thamVa('ns');
    g += rct(96, 12, 52, 44, '#C9A77A', 3) + rct(99, 15, 46, 38, '#D9BD92', 2);
    [[102, 18], [117, 18], [132, 18], [102, 35], [117, 35], [132, 35]].forEach(function (p, i) { g += rct(p[0], p[1], 12, 14, '#FBF7EE', 1) + trn(p[0] + 6, p[1] + 5, 3, ['#F0C7A0', '#DFA97E', '#F0C7A0', '#E7B48B', '#F0C7A0', '#DFA97E'][i]) + rct(p[0] + 2, p[1] + 9, 8, 3, ['#C9962F', '#2F6E6A', '#B3261E', '#2D3E5C', '#C2577A', '#3E7A52'][i], 1) + trn(p[0] + 6, p[1], 1.4, '#B3261E'); });
    g += nguoi(62, 48, { toc: 'xoan', mauToc: '#2E1F18', ao: '#C9962F', co: '#FBF7EE', day: '#B3261E', pk: ['tainghe'] });
    g += ban(18, 76, 92, '#D9B283', '#B08648', 2) + manHinh(78, 54, 24, 18);
    g += rct(26, 68, 16, 8, '#2F6E8E', 1) + rct(28, 70, 5, 4, '#FBF7EE') + rct(34, 70, 6, 1.5, '#FBF7EE') + rct(34, 73, 4, 1.5, '#FBF7EE');
    g += rct(118, 76, 32, 18, '#B3261E', 5) + rct(116, 68, 36, 12, '#C9443A', 5);
    return g;
  },
  // Kế toán – Thuế: máy tính cộng với cuộn giấy chảy dài, chồng bìa còng, mũ che nắng xanh
  kt: function () {
    var g = thamVa('kt');
    [0, 1, 2, 3].forEach(function (i) { g += rct(112 + i * 9, 22, 8, 50, ['#3E7A52', '#2D3E5C', '#3E7A52', '#8A6A1E'][i], 1.5) + trn(116 + i * 9, 50, 2.4, '#FBF7EE'); });
    g += rct(108, 72, 42, 4, '#6B4A33', 1);
    g += nguoi(68, 48, { toc: 'bob', mauToc: '#4A2C1E', ao: '#FBF7EE', co: '#E3DCCB', caVat: '#3E7A52', pk: ['visor'] });
    g += ban(16, 76, 108, '#D9B283', '#B08648', 2);
    g += rct(22, 58, 26, 18, '#3D3A38', 3) + rct(25, 61, 20, 5, '#A8D5A2', 1) + [0, 1, 2].map(function (r) { return [0, 1, 2, 3].map(function (c) { return rct(25 + c * 5, 68 + r * 2.4, 3.5, 1.6, '#E9E6D7'); }).join(''); }).join('');
    g += pth('M34 58 L34 50 Q34 46 38 46 L42 46', 'none', ' stroke="#FBF7EE" stroke-width="4"') + pth('M48 66 Q56 70 52 84 Q48 98 58 104', 'none', ' stroke="#FBF7EE" stroke-width="6" stroke-linecap="round"') + pth('M50 74 h4 M50 80 h3 M51 88 h3', 'none', ' stroke="#B5ADA0" stroke-width="1"');
    g += manHinh(88, 54, 26, 18);
    return g;
  },
  // Tài chính: két sắt tròn, biểu đồ đi lên trên tường, chồng xu vàng
  tc: function () {
    var g = thamVa('tc');
    g += rct(14, 14, 50, 36, '#FFFCF5', 2, ' stroke="#CDBFA6"') + pth('M20 44 L32 34 L42 38 L56 20', 'none', ' stroke="#2E7D4F" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"') + pth('M50 20 L57 19 L56 26', 'none', ' stroke="#2E7D4F" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"');
    g += rct(110, 40, 38, 44, '#5E6670', 4) + trn(129, 60, 12, '#474E57') + trn(129, 60, 8, '#8A939D') + pth('M129 52 v16 M121 60 h16', 'none', ' stroke="#474E57" stroke-width="2"') + rct(144, 54, 3, 12, '#D4A95E', 1);
    g += nguoi(80, 48, { toc: 're', mauToc: '#1F1A1C', ao: '#FBF7EE', vest: '#4A4440', caVat: '#B3261E' });
    g += ban(24, 76, 84, '#3D3A38', '#2B2726', 2);
    [0, 1, 2, 3].forEach(function (i) { g += '<ellipse cx="44" cy="' + (74 - i * 3) + '" rx="7" ry="2.4" fill="' + (i % 2 ? '#B08648' : '#D4A95E') + '"/>'; });
    [0, 1].forEach(function (i) { g += '<ellipse cx="58" cy="' + (74 - i * 3) + '" rx="7" ry="2.4" fill="' + (i % 2 ? '#B08648' : '#D4A95E') + '"/>'; });
    g += rct(84, 66, 16, 10, '#FBF7EE', 1) + rct(86, 69, 12, 1.5, '#9C8F80') + rct(86, 72, 8, 1.5, '#9C8F80');
    return g;
  },
  // Vận hành 3 chi nhánh: máy ảnh trên chân máy, rèm booth đỏ, bàn thợ có hộp đồ nghề + bộ đàm
  vh: function () {
    var g = thamVa('vh');
    g += rct(112, 8, 36, 4, '#2B1D16', 1) + pth('M114 12 Q118 40 114 92 L126 92 Q122 40 126 12Z', '#A8322A') + pth('M126 12 Q130 40 126 92 L138 92 Q134 40 138 12Z', '#8A1C16') + pth('M138 12 Q142 40 138 92 L148 92 L148 12Z', '#A8322A');
    g += pth('M30 100 L40 58 L50 100', 'none', ' stroke="#3D3A38" stroke-width="2"') + pth('M40 58 L40 100', 'none', ' stroke="#3D3A38" stroke-width="2"') + rct(26, 40, 28, 18, '#2E2B2A', 3) + trn(40, 49, 7, '#5A6470') + trn(40, 49, 4, '#8FA1B3') + rct(30, 36, 8, 5, '#2E2B2A', 1) + trn(50, 43, 1.6, '#B3261E');
    g += nguoi(84, 48, { toc: 'ngan', mauToc: '#2B1D16', ao: '#2E2B2A', co: '#2E2B2A', pk: ['mu'] });
    g += rct(60, 76, 52, 5, '#9C6B43', 1) + rct(62, 81, 4, 22, '#80552F') + rct(106, 81, 4, 22, '#80552F') + rct(62, 92, 48, 3, '#80552F');
    g += rct(66, 66, 20, 10, '#B3261E', 2) + rct(72, 63, 8, 4, 'none', 1, ' stroke="#8A1C16" stroke-width="1.6"') + rct(92, 62, 6, 14, '#3D3A38', 2) + rct(94, 58, 1.6, 5, '#3D3A38');
    return g;
  },
  // Hệ thống: tủ máy chủ có đèn, bàn đứng 2 màn hình (1 màn chữ xanh), cốc cà phê
  it: function () {
    var g = thamVa('it');
    g += rct(114, 10, 34, 84, '#2E3338', 3);
    for (var i = 0; i < 6; i++) g += rct(117, 14 + i * 13, 28, 10, '#3D444B', 1.5) + trn(122, 19 + i * 13, 1.6, i === 2 ? '#E39A3B' : '#7CD38A') + rct(127, 18 + i * 13, 14, 1.5, '#5E6670');
    g += nguoi(66, 48, { ao: '#5E6670', ao2: '#474E57', co: '#474E57', mu: 'trum', toc: 'ngan', mauToc: '#2B1D16' });
    g += manHinh(26, 50, 30, 20, '#1E2A2E') + rct(30, 54, 12, 1.6, '#7CD38A') + rct(30, 58, 18, 1.6, '#7CD38A') + rct(30, 62, 8, 1.6, '#7CD38A') + manHinh(78, 50, 28, 20);
    g += rct(18, 76, 92, 5, '#5E6670', 1) + rct(24, 81, 4, 22, '#474E57') + rct(100, 81, 4, 22, '#474E57');
    g += rct(56, 70, 22, 5, '#3D3A38', 1);
    g += rct(94, 68, 7, 8, '#FBF7EE', 1.5) + pth('M101 70 q3 1 0 4', 'none', ' stroke="#FBF7EE" stroke-width="1.3"');
    return g;
  },
  // Marketing: đèn vòng trên chân, giá vẽ có poster, điện thoại quay, cây
  mk: function () {
    var g = thamVa('mk');
    g += '<circle cx="34" cy="36" r="15" fill="none" stroke="#F2D98A" stroke-width="5"/><rect x="31" y="30" width="6" height="11" rx="1.5" fill="#2B2B2B"/><path d="M34 51 L34 100 M26 100 L34 88 L42 100" stroke="#3D3A38" stroke-width="2" fill="none"/>';
    g += pth('M118 100 L126 30 M142 100 L134 30 M130 30 L130 100', 'none', ' stroke="#8C5A36" stroke-width="2.4"') + rct(112, 22, 36, 44, '#FFFCF5', 2, ' stroke="#CDBFA6"') + rct(116, 26, 28, 24, '#C2577A', 1) + trn(130, 36, 6, '#F2D98A') + rct(116, 53, 22, 2.4, '#2B1D16') + rct(116, 58, 16, 2, '#9C8F80');
    g += nguoi(80, 48, { toc: 'ngan', mauToc: '#7A3B22', ao: '#1F3A5A', soc: '#FBF7EE', pk: ['noi'] });
    g += ban(50, 76, 60, '#FBF7EE', '#E3DCCB', 2);
    g += chau(98, 64) + rct(60, 66, 14, 10, '#F2D98A', 1) + rct(62, 68, 10, 6, '#C2577A', 1);
    return g;
  }
};
function veCanh(ma, tuy) {
  var f = CANH[ma]; if (!f) return '';
  return '<svg class="vpCanh' + (tuy || '') + '" viewBox="0 0 160 112" aria-hidden="true">' + f() + '</svg>';
}
