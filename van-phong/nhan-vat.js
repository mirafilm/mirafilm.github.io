// 19/12 (Hào): mỗi phòng ban = 1 bàn có nhân vật pixel để dễ nhận diện. Vẽ bằng SVG (mỗi ô = 1 rect), không ảnh ngoài.
// Nhân vật = thân chung + kiểu tóc/phụ kiện + bảng màu riêng; bàn = mặt gỗ + đồ nghề của phòng.
/* exported veBan, NV_TEN */
'use strict';
var NV_THAN = [   // 16×16, nhìn chính diện, ngồi sau bàn (hàng 13-15 bị mặt bàn che)
  '................',
  '................',
  '....kkkkkkkk....',
  '...kssssssssk...',
  '...kssssssssk...',
  '...k' + 'sesssses' + 'k...',
  '...kSssssssSk...',
  '...ksssmmsssk...',
  '....kSSSSSSk....',
  '......kssk......',
  '..kcccwwwwccck..',
  '.kccccwttwcccck.',
  '.kcccccttccccck.',
  '.kcccccttccccck.',
  '.kcccccccccccck.',
  '.kkkkkkkkkkkkkk.'
];
var NV_TOC = {
  ngan: { 1: '....hhhhhhhh....', 2: '...hhhhhhhhhh...', 3: '...hhhhhhhhhh...', 4: '...hH......Hh...' },
  bui: { 0: '......hhhh......', 1: '....hhhhhhhh....', 2: '...hhhhhhhhhh...', 3: '...hhhhhhhhhh...', 4: '...hh......hh...' },
  dai: { 1: '....hhhhhhhh....', 2: '...hhhhhhhhhh...', 3: '..hhhhhhhhhhhh..', 4: '..hh........hh..', 5: '..hh........hh..', 6: '..hh........hh..', 7: '..hh........hh..', 8: '..hh........hh..', 9: '..hH........Hh..', 10: '..hH........Hh..' },
  xoan: { 0: '....hh.hh.hh....', 1: '...hhhhhhhhhh...', 2: '..hhhhhhhhhhhh..', 3: '..hhhhhhhhhhhh..', 4: '..hh........hh..', 5: '..h..........h..' },
  bob: { 1: '....hhhhhhhh....', 2: '...hhhhhhhhhh...', 3: '..hhhhhhhhhhhh..', 4: '..hh........hh..', 5: '..hh........hh..', 6: '..hh........hh..', 7: '..hH........Hh..' },
  re: { 1: '....hhhhhhhh....', 2: '...hhhhhhhhhh...', 3: '...hhhhhhHHHh...', 4: '...h........h...' },
  muot: { 1: '....hhhhhhhh....', 2: '...hhhhhhhhhh...', 3: '...hHHHHHHHHh...', 4: '...h........h...' },
  mu: { 0: '....aaaaaaaa....', 1: '...aaaaaaaaaa...', 2: '...aaaaaaaaaa...', 3: '...AAAAAAAAAAAA.', 4: '...h........h...' },
  noi: { 0: '.......a........', 1: '...aaaaaaaaa....', 2: '..aaaaaaaaaaa...', 3: '...hhhhhhhhhh...', 4: '...h........h...' },
  trum: { 1: '...aaaaaaaaaa...', 2: '..aaaaaaaaaaaa..', 3: '..aahhhhhhhhaa..', 4: '..aa........aa..', 5: '..aa........aa..', 6: '..aa........aa..', 7: '..aa........aa..', 8: '..aaa......aaa..', 9: '..aaaa....aaaa..' }
};
var NV_PK = {   // phụ kiện vẽ đè lên mặt/thân
  kinh: { 4: '....gggggggg....', 5: '....geg..geg....' },
  visor: { 3: '...aaaaaaaaaa...', 4: '..AAAAAAAAAAAA..' },
  tainghe: { 4: '..a..........a..', 5: '..aa........aa..', 6: '..a.......aaa...' },
  no: { 0: '..........aa.a..', 1: '...........aa...' },
  soc: { 11: '.kwwwwwwwwwwwwk.', 13: '.kwwwwwwwwwwwwk.' },
  ao_thun: { 10: '..kcccccccccck..' }
};
var NV_MAU0 = { k: '#2B1D16', s: '#F2C9A0', S: '#DDA97F', e: '#2B1D16', m: '#B5523B', w: '#FBF7EE', g: '#2B1D16' };
// [mã phòng]: tên nhân vật, việc, kiểu tóc, phụ kiện, bảng màu, đồ trên bàn [tên, x, y]
var NV = {
  gd: { ten: 'Chánh văn phòng', viec: 'Gom việc cần anh duyệt, tóm tắt tuần', toc: 'muot', pk: ['kinh'], mau: { h: '#B9B2A6', H: '#8E877C', c: '#520A0A', C: '#360505', t: '#D4A95E' }, ban: [['manHinh', 3, 9], ['bienTen', 16, 17], ['hoSoDo', 28, 12]] },
  lt: { ten: 'Lễ tân', viec: 'Nhận mail và Drive, giữ lại người gửi lạ', toc: 'bui', pk: ['no'], mau: { h: '#3B2418', H: '#2A1810', c: '#E9E1CC', C: '#CDBFA6', t: '#B3261E', a: '#B3261E' }, ban: [['khayThu', 3, 12], ['manHinh', 29, 9]] },
  hc: { ten: 'Pháp lý', viec: 'Giấy phép, PCCC, văn bản ban hành', toc: 'dai', pk: [], mau: { h: '#1F1A1C', H: '#121012', c: '#24324A', C: '#18233A', t: '#FBF7EE' }, ban: [['manHinh', 3, 9], ['dauDo', 30, 11]] },
  hd: { ten: 'Hợp đồng', viec: 'Thuê mặt bằng, nhà cung cấp', toc: 'ngan', pk: [], mau: { h: '#6A4128', H: '#4E2E1A', c: '#2F6E6A', C: '#22514E', t: '#D4A95E' }, ban: [['bia', 3, 13], ['manHinh', 29, 9]] },
  ns: { ten: 'Nhân sự', viec: 'Hồ sơ, hợp đồng lao động', toc: 'xoan', pk: ['tainghe'], mau: { h: '#2E1F18', H: '#1E140F', c: '#C9962F', C: '#A97B22', t: '#FBF7EE', a: '#3D3A38' }, ban: [['the', 4, 13], ['manHinh', 29, 9]] },
  kt: { ten: 'Kế toán', viec: 'Hoá đơn, thuế, EasyBooks', toc: 'bob', pk: ['visor'], mau: { h: '#4A2C1E', H: '#352014', c: '#FBF7EE', C: '#E3DCCB', t: '#2E7D4F', a: '#3E8A5C', A: '#2E6B47' }, ban: [['mayTinh', 4, 11], ['hoaDon', 12, 13], ['manHinh', 29, 9]] },
  tc: { ten: 'Tài chính', viec: 'Dòng tiền, hoà vốn ca', toc: 're', pk: [], mau: { h: '#1F1A1C', H: '#3A3236', c: '#4A4440', C: '#35302D', t: '#B3261E' }, ban: [['bieuDo', 3, 12], ['xu', 30, 12]] },
  vh: { ten: 'Vận hành', viec: 'Máy booth, ca, kho 3 chi nhánh', toc: 'mu', pk: ['ao_thun'], mau: { h: '#2B1D16', H: '#2B1D16', c: '#2E2B2A', C: '#1E1C1B', w: '#2E2B2A', t: '#2E2B2A', a: '#B3261E', A: '#8A1C16' }, ban: [['mayAnh', 3, 11], ['phim', 28, 14]] },
  it: { ten: 'Kỹ sư trực', viec: 'Máy chủ, dịch vụ, kết nối', toc: 'trum', pk: [], mau: { h: '#2B1D16', H: '#1E140F', c: '#5E6670', C: '#474E57', w: '#5E6670', t: '#474E57', a: '#5E6670' }, ban: [['laptop', 2, 11], ['coc', 32, 13]] },
  mk: { ten: 'Marketing', viec: 'Nội dung, review, khách quen', toc: 'noi', pk: ['soc'], mau: { h: '#7A3B22', H: '#5E2C18', c: '#1F3A5A', C: '#162B44', t: '#1F3A5A', a: '#B3261E' }, ban: [['denVong', 3, 7], ['cay', 32, 10]] }
};
var DO = {   // đồ trên bàn: [hàng..., bảng màu]
  manHinh: [['kkkkkkkk', 'kbbbbbbk', 'kbqqqqbk', 'kbqqbbbk', 'kbbbbbbk', 'kkkkkkkk', '...kk...', '..kkkk..'], { k: '#3D3A38', b: '#DDEBEE', q: '#9CB8C2' }],
  bienTen: [['dddddddd', 'dooooood', 'dddddddd'], { d: '#3B2418', o: '#D4A95E' }],
  hoSoDo: [['rrrrrrr', 'rRRRRRr', 'rrrrrrr', 'rrrrrrr', 'wwwwwww'], { r: '#6E1212', R: '#D4A95E', w: '#FBF7EE' }],
  khayThu: [['.wwwwww.', 'wqwwwwqw', 'wwqwwqww', 'wwwqqwww', 'tttttttt'], { w: '#FBF7EE', q: '#CDBFA6', t: '#7A5638' }],
  dauDo: [['..dd..', '..dd..', '.dddd.', 'rrrrrr', 'rrrrrr'], { d: '#5A3A24', r: '#B3261E' }],
  bia: [['yyy.....', 'yyyyyyyy', 'yYYYYYYy', 'yyyyyyyy', 'yyyyyyyy'], { y: '#E3B55B', Y: '#B08648' }],
  the: [['bbbbbb', 'bwbwwb', 'bwbqqb', 'bbbbbb'], { b: '#2F6E8E', w: '#FBF7EE', q: '#9CB8C2' }],
  mayTinh: [['dddddd', 'dggggd', 'dwdwdd', 'dddddd', 'dwdwdd', 'dddddd'], { d: '#3D3A38', g: '#A8D5A2', w: '#E9E6D7' }],
  hoaDon: [['ww', 'wq', 'ww', 'wq'], { w: '#FBF7EE', q: '#B5ADA0' }],
  bieuDo: [['wwwwwww', 'wwwwwgw', 'wwwwgww', 'wgwgwww', 'wwgwwww'], { w: '#FBF7EE', g: '#2E7D4F' }],
  xu: [['..oo..', '.oOOo.', 'oooooo', 'oOOOOo', 'oooooo'], { o: '#D4A95E', O: '#B08648' }],
  mayAnh: [['..dd....', 'dddddddd', 'ddllllrd', 'dlLwwLld', 'ddllllld', 'dddddddd'], { d: '#2E2B2A', l: '#5A6470', L: '#8FA1B3', w: '#E9E6D7', r: '#B3261E' }],
  phim: [['kkkkkkkk', 'kakakaka', 'kwwkwwkk', 'kakakaka'], { k: '#2B1D16', a: '#CDBFA6', w: '#D4A95E' }],
  laptop: [['kkkkkkkkk', 'kbbbbbbbk', 'kbgggbbbk', 'kbbggbbbk', 'kbbbbbbbk', 'lllllllll'], { k: '#3D3A38', b: '#1E2A2E', g: '#7CD38A', l: '#9A9590' }],
  coc: [['www', 'wwq', 'www'], { w: '#FBF7EE', q: '#CDBFA6' }],
  denVong: [['..ooo..', '.o...o.', 'o..d..o', 'o..d..o', '.o.d.o.', '..ooo..', '...k...', '..kkk..'], { o: '#F2D98A', d: '#2B2B2B', k: '#3D3A38' }],
  cay: [['g.gg', 'gggg', '.gg.', 'pppp', '.pp.'], { g: '#4E8B57', p: '#B5643B' }]
};
function nvLuoi(ma) {   // → 16 hàng đã ghép tóc + phụ kiện
  var n = NV[ma], l = NV_THAN.slice();
  var de = function (lop) { Object.keys(lop || {}).forEach(function (r) { var cu = l[r].split(''), moi = lop[r]; for (var i = 0; i < 16; i++) if (moi[i] && moi[i] !== '.') cu[i] = moi[i]; l[r] = cu.join(''); }); };
  de(NV_TOC[n.toc]); (n.pk || []).forEach(function (p) { de(NV_PK[p]); });
  return l;
}
function nvRect(hang, mau, x0, y0) {   // gộp ô cùng màu liền nhau trên 1 hàng → ít rect
  var o = '';
  hang.forEach(function (r, y) {
    for (var x = 0; x < r.length;) {
      var c = r[x], d = 1; if (c === '.' || !mau[c]) { x++; continue; }
      while (r[x + d] === c) d++;
      o += '<rect x="' + (x0 + x) + '" y="' + (y0 + y) + '" width="' + d + '" height="1" fill="' + mau[c] + '"/>'; x += d;
    }
  });
  return o;
}
// Bàn 40×30 ô: ghế, nhân vật (nhóm .nvNguoi để cử động), mặt bàn, đồ nghề, bóng.
function veBan(ma, tuy) {
  var n = NV[ma]; if (!n) return '';
  var mau = Object.assign({}, NV_MAU0, n.mau), g = '';
  g += '<ellipse cx="20" cy="28" rx="18" ry="2" fill="#2B1D16" opacity=".12"/>';
  g += '<rect x="11" y="6" width="18" height="10" rx="2" fill="#3F3633"/>';   // lưng ghế
  g += '<g class="nvNguoi">' + nvRect(nvLuoi(ma), mau, 12, 0) + '</g>';
  g += '<rect x="1" y="14" width="38" height="12" fill="#2B1D16"/><rect x="2" y="15" width="36" height="5" fill="#C99A68"/><rect x="2" y="15" width="36" height="1" fill="#DDB585"/><rect x="2" y="20" width="36" height="5" fill="#9C6B43"/><rect x="2" y="20" width="36" height="1" fill="#80552F"/>';
  n.ban.forEach(function (d) { var v = DO[d[0]]; if (v) g += nvRect(v[0], v[1], d[1], d[2]); });
  return '<svg class="nvBan' + (tuy || '') + '" viewBox="0 0 40 30" shape-rendering="crispEdges" aria-hidden="true">' + g + '</svg>';
}
var NV_TEN = NV;
