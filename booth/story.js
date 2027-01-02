// Tab Ảnh & khách › Ảnh story (10/12; làm lại 28/12 theo Phiên chụp): lưới dày chia theo ngày, mỗi album 1 ô, chạm mở chi tiết bên cạnh (điện thoại: toàn màn hình). 29/12: thêm lọc theo phòng.
// 02/01/2027 (Hào): thêm hàng nút lọc màu ảnh (Canon, Olympus, Fuji, Analog), dùng cùng ô chọn phòng.
// Khách tự bấm trên album /a/: Đồng ý | Đồng ý nhưng chỉnh ảnh rồi gửi sau | Không.
// 28/12 (Hào): album nằm yên trong lưới tới hết hạn giữ ảnh. Đánh dấu nền tảng chỉ thêm dấu trên ô, không chuyển mục. Một danh sách duy nhất theo ngày, chỉ có nút bật tắt "Đã đăng" (Hào 28/12, 10:16).
// Khách gửi ảnh chỉnh (có khi chỉ 1–2 tấm): vẫn hiện đủ ảnh gốc, ảnh khách chỉnh xếp đầu, có nhãn (Hào 28/12, 9:39).
// Máy chủ (may-chu src/story.js): story {tt, cn, gon:1} | storyKenh {album, kenh, bat} | storyDeDanh {album, bat} | storyTT {album, tt: bo_qua|cho}. Trình xem ảnh + tải tệp ở booth.js (stXem, stLuu).
/* global cauHinh, soDo, lkKem, tenKieu, $, esc, goi, bao, CN, TOI, dangTai, mayChu, tenNgay, vuotDong, stTepTai, stNhanLuu, stLuu, stCoChiaSe, stLay, stDong, stXem, nhoLoi, SX, ST_BLOB:writable, ST_MAT:writable */
var ST_DA = false, ST_CN = '', ST_PH = '', ST_MAU = '', ST_PHG = {}, ST_SD = null, ST_XEP = 'moi', ST_D = null, ST_DS = [], ST_VE = 0, ST_LO = 60, ST_QS = null, ST_CHON = '', ST_TAI = false, ST_TL = false, ST_LUOT = 0, ST_RONG = 1100;   // hẹp hơn thì chi tiết mở kín màn hình như điện thoại (booth.css)
try { if (localStorage.getItem('mfbooth_st_xep') === 'cu') ST_XEP = 'cu' } catch (e) { }
var ST_KENH = { ig: 'Instagram', tiktok: 'TikTok', fb: 'Facebook', threads: 'Threads' };
var ST_ICON = {
  ig: '<path d="M8 3.5h8A4.5 4.5 0 0 1 20.5 8v8a4.5 4.5 0 0 1-4.5 4.5H8A4.5 4.5 0 0 1 3.5 16V8A4.5 4.5 0 0 1 8 3.5z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="3.8" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="16.8" cy="7.2" r="1.3" fill="currentColor"/>',
  tiktok: '<path d="M13 3h3c.2 2.3 1.7 3.9 4 4.1v3.1c-1.5 0-2.9-.5-4-1.3v6.3a5.8 5.8 0 1 1-5-5.7v3.2a2.7 2.7 0 1 0 2 2.6z" fill="currentColor"/>',
  fb: '<path d="M13.6 21v-8h2.7l.5-3.2h-3.2V7.9c0-1 .4-1.7 1.8-1.7h1.5V3.3C16.5 3.2 15.7 3 14.7 3c-2.5 0-4.2 1.5-4.2 4.3v2.5H7.7V13h2.8v8z" fill="currentColor"/>',
  threads: '<circle cx="12" cy="12" r="3.6" fill="none" stroke="currentColor" stroke-width="2"/><path d="M15.6 8.4V13c0 3.3 4.9 3 4.9-1A8.5 8.5 0 1 0 16 19.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'
};
var ST_SAO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/></svg>';
function stSvg(k) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + ST_ICON[k] + '</svg>' }
function stGoc() { return mayChu().then(function (u) { return u.replace(/\?api=1$/, '') }) }
function stDM(s) { return s ? String(s).slice(8, 10) + '/' + String(s).slice(5, 7) : '' }
function stTim(id) { return ST_D && ST_D.d.ds.filter(function (y) { return y.album === id })[0] }
function stDang(x) { return Object.keys(ST_KENH).filter(function (k) { return x.dang && x.dang[k] }) }
function stChoKhach(x) { return x.chon === 'chinh_sau' && !x.kf.length }
function stCoDang(x) { return x.tt === 'da_dang' || stDang(x).length > 0 }
function stBay() { var n = new Date(Date.now() + 7 * 3600e3).toISOString(); return n.slice(0, 10) + ' ' + n.slice(11, 19) }   // giờ Việt Nam, như máy chủ ghi
function stConNgay(x) { return Math.round((Date.parse(x.het) - Date.parse(stBay().slice(0, 10))) / 864e5) }
function stLuc(x) { return x.ngay ? x.ngay + ' ' + x.gio : String(x.luc || '').slice(0, 16) }

// Mở lại tab trong 10 phút: hiện ngay danh sách đang có, tải số mới phía sau (như Phiên chụp). Đăng xuất thì xoá hết.
var ST_KHO = { luc: 0, cn: '', chu: '' };
function stMoTab() { if (ST_D && $('stDs') && ST_KHO.cn === ST_CN && Date.now() - ST_KHO.luc < 600000) veSt(true); else veSt(); }
function stQuen() { ST_LUOT++; ST_CN = ''; ST_PH = ''; ST_MAU = ''; ST_PHG = {}; ST_DA = false; ST_D = null; ST_DS = []; ST_CHON = ''; ST_TAI = false; ST_KHO = { luc: 0, cn: '', chu: '' }; ST_BLOB = {}; ST_MAT = {}; if (SX) stDong(); $('st').innerHTML = ''; }
function veSt(ngam) {
  var luot = ++ST_LUOT, xong = ST_XONG.length, cn = ST_CN; if (!ngam) dangTai('st');
  ST_BLOB = {};   // tệp tải sẵn từ lần trước: bỏ, lần lưu sau hỏi lại máy chủ (khách có thể vừa rút đồng ý)
  Promise.all([goi('story', { tt: 'tat_ca', cn: ST_CN, ky: 30, gon: 1 }), stGoc(), cauHinh()]).then(function (r) {
    if (luot !== ST_LUOT) return;
    var chu = JSON.stringify([r[0].ds, r[0].tl, stBay().slice(0, 10)]); if (ngam && (chu === ST_KHO.chu || !$('stCt'))) return;
    var do_ = ngam && ($('st').hidden || ST_TAI || SX || (innerWidth < ST_RONG && $('stCt').classList.contains('mo')) || scrollY > 300);   // đang xem dở: không vẽ lại cả lưới
    if (!do_) ST_KHO = { luc: Date.now(), cn: cn, chu: chu };
    ST_SD = soDo(r[2]); stNhoPhong(r[0].ds, cn);
    r[0].ds.forEach(function (x) {
      var t = function (f) { return typeof f === 'string' ? { t: f } : f };
      x.kf = x.kf.map(t); x.tep = x.tep.map(t);
      if (x.nho) x.tep = x.tep.concat(x.tep.filter(function (f) { return /^anh/.test(f.t) }).map(function (f) { return { t: 't-' + f.t } }));
      if (x.tt === 'bo_qua' && x.tt_boi === 'Tự động') { x.tt = stDang(x).length ? 'da_dang' : 'cho'; x.tt_boi = ''; }   // máy từng tự ẩn sau 7 ngày (bỏ từ 28/12)
    });
    stApLai(r[0].ds, xong);
    if (do_) { stGhep(r[0], r[1]); ST_KHO.chu = ''; return; }   // lưới chưa đủ như máy chủ: lần mở lại sau phải so và vẽ lại
    ST_D = { d: r[0], goc: r[1] }; ST_TAI = false; veSt2();
  }, function (e) { if (luot !== ST_LUOT) return; if (!ngam) $('st').innerHTML = ''; bao(e.message) });
}
// Đang xem dở mà có số mới: chỉ sửa ô đã đổi và gỡ ngay album không còn được xem (khách rút đồng ý, hết hạn). Album mới thì lần mở lại tab sau mới thêm.
function stGhep(d, goc) {
  var con = {}, cu = {}, cuDs = {}, bot = false; d.ds.forEach(function (x) { con[x.album] = x }); ST_D.d.ds.forEach(function (x) { cu[x.album] = JSON.stringify(x); cuDs[x.album] = x });
  ST_D = { d: d, goc: goc }; ST_DS = ST_DS.map(function (x) { return con[x.album] }).filter(Boolean); ST_MAT = {};
  Object.keys(cu).forEach(function (a) { if (con[a]) return; bot = true; ST_MAT[a] = 1; Object.keys(ST_BLOB).forEach(function (k) { if (k.split('/')[0] === a) delete ST_BLOB[k] }) });
  [].forEach.call(document.querySelectorAll('#stDs .o'), function (o) {
    var x = con[o.getAttribute('data-al')], l = o.parentNode; if (x) { if (JSON.stringify(x) !== cu[x.album]) stCapNhat(x); return; }
    o.remove(); ST_VE--; if (!l.firstElementChild) { l.previousElementSibling.remove(); l.remove(); }
  });
  if (ST_CHON && !con[ST_CHON]) {
    if (SX && !SX.ph) stDong();
    ST_CHON = ''; ST_TAI = false; $('stCt').classList.remove('mo'); $('stCt').innerHTML = '<p class="nho">Album vừa mở không còn được xem: khách đã rút đồng ý hoặc ảnh đã hết hạn.</p>';
  }
  // đang mở trình xem mà khách gửi thêm ảnh: mở lại đúng tấm đang xem với danh sách mới, giữ các tấm đã chọn
  if (SX && !SX.ph && con[SX.id] && JSON.stringify(stTepTai(con[SX.id])) !== JSON.stringify(stTepTai(cuDs[SX.id]))) { var chon = SX.chon; stXem(SX.id, SX.ds[SX.i || 0]); SX.ds.forEach(function (t) { if (chon[t]) SX.chon[t] = 1 }); }
  if (bot) [].forEach.call(document.querySelectorAll('#stDs .luoiPh'), function (l) { l.previousElementSibling.outerHTML = stNgay(stLuc(con[l.firstElementChild.getAttribute('data-al')]).slice(0, 10)) });   // số album của ngày, cả album chưa vẽ tới
  if (bot && stTim(ST_CHON)) stCt(stTim(ST_CHON));   // số thứ tự và nút Trước, Sau
  var sp = document.querySelector('#st .stHaiO select'), moi = document.createElement('select'), gt = function (s) { return [].map.call(s.options, function (o) { return o.value }).join('|') };
  moi.innerHTML = stChonPhong(); if (sp && gt(sp) !== gt(moi)) sp.innerHTML = moi.innerHTML;   // phòng vừa hết ảnh hoặc mới có ảnh
  if ($('stLoc')) $('stLoc').innerHTML = stNutLoc();
  if ($('stMau')) $('stMau').innerHTML = stNutMau();
  var tl = document.querySelector('#st .stTlO'); if (tl) tl.outerHTML = stSoLieu(stLocPh(), d.tl);
}
function stTuan(ds) {
  var h = stBay().slice(0, 10), d = new Date(h + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() - (d.getUTCDay() + 6) % 7);
  var tu = d.toISOString().slice(0, 10), dem = {}, tong = 0;
  ds.forEach(function (x) { stDang(x).forEach(function (k) { if (String(x.dang[k].l) >= tu) { dem[k] = (dem[k] || 0) + 1; tong++; } }) });
  return { tong: tong, chu: Object.keys(ST_KENH).map(function (k) { return '<span class="nw">' + ST_KENH[k] + ' ' + (dem[k] || 0) + '</span>' }).join(' | ') };
}
// 15/12 (Hào): mỗi dòng 1 thanh 100% (đồng ý kem | không xám | chưa trả lời để trống). 28/12: gộp với số bài đăng tuần này vào 1 dòng thu gọn
function stSoLieu(ds, tl) {
  tl = tl || {}; var tuan = stTuan(ds), pt = function (a, b) { return b ? Math.round(a * 100 / b) : 0 }, IT = 5;
  var dong = function (ten, x) {
    var it = x.n < IT, dy = pt(x.dy, x.n), kh = pt(x.kh, x.n);
    return '<li class="' + (it ? 'it' : '') + '"><span class="ten">' + esc(ten) + '</span><b class="pt">' + (x.n ? dy + '%' : '–') + '</b>' +
      '<span class="vach" role="img" aria-label="' + x.dy + ' đồng ý, ' + x.kh + ' không, ' + (x.n - x.dy - x.kh) + ' chưa trả lời trên ' + x.n + ' album"><i class="dy" style="width:' + dy + '%"></i><i class="kh" style="width:' + kh + '%"></i></span>' +
      '<span class="so">' + x.dy + '/' + x.n + ' album' + (x.kh ? ' | ' + x.kh + ' không' : '') + (it ? ' | ít dữ liệu' : '') + '</span></li>';
  };
  var cn = tl.cn || [], nv = (tl.nv || []).slice().sort(function (p, q) { return ((q.n >= IT) - (p.n >= IT)) || (pt(q.dy, q.n) - pt(p.dy, p.n)) || (q.n - p.n) });
  var tong = cn.reduce(function (t, x) { return { n: t.n + x.n, dy: t.dy + x.dy } }, { n: 0, dy: 0 });
  var h = '<details class="the stTlO"' + (ST_TL ? ' open' : '') + ' ontoggle="ST_TL=this.open"><summary><span id="stTuan">Tuần này đăng ' + tuan.tong + ' lượt</span><span class="nho">' + (ST_PH ? esc(ST_PH) : tong.n ? pt(tong.dy, tong.n) + '% khách đồng ý' : '') + '</span></summary>' +
    '<p class="nho ghi" id="stTuanCt">' + tuan.chu + '</p>';
  if (cn.length) h += '<p class="chuGiai nho"><span><i class="dy"></i>Đồng ý</span><span><i class="kh"></i>Không</span><span><i></i>Chưa trả lời</span></p><div class="stTlCot">' +
    '<section><h3>Chi nhánh, 30 ngày</h3><ul class="stTlDs">' + cn.map(function (x) { return dong(x.cn, x) }).join('') + '</ul></section>' +
    (nv.length ? '<section><h3>Nhân viên trong ca</h3><ul class="stTlDs">' + nv.map(function (x) { return dong(x.ten, x) }).join('') + '</ul></section>' : '') + '</div>' +
    '<p class="nho ghi">Album tính cho mọi người đang vào ca lúc khách chụp, không tính lượt chụp test. Dưới ' + IT + ' album là ít dữ liệu, xếp cuối.</p>';
  return h + '</details>';
}
// 29/12 (Hào): lọc theo phòng. Một ô chọn gom theo chi nhánh như Phiên chụp; phòng lọc ngay trên danh sách đang có, chỉ hỏi máy chủ khi sang chi nhánh khác.
function stLocPh() { return ST_D.d.ds.filter(function (x) { return !ST_PH || x.phong === ST_PH }) }
function stNhoPhong(ds, cn) {   // phòng nào có ảnh story, thuộc chi nhánh nào. Đang xem 1 chi nhánh thì vẫn nhớ phòng của chi nhánh khác
  var cu = ST_PHG; ST_PHG = {};
  Object.keys(cu).forEach(function (p) { if (p === ST_PH || (cn && cu[p] !== cn)) ST_PHG[p] = cu[p] });
  ds.forEach(function (x) { if (x.phong) ST_PHG[x.phong] = x.cn });
}
function stTenGon(p) { return p.replace(/^The /, '').replace(/ - .*$/, '') }   // ô trên điện thoại hẹp: "The Pop Art - Grunge" → "Pop Art", tên đủ nằm ở dòng số liệu
function stChonPhong() {
  var nhieu = CN.length > 1, nay = ST_PH || (ST_CN ? 'cn:' + ST_CN : ''), tt = ST_SD.tt;
  var o = function (v, t) { return '<option value="' + esc(v) + '"' + (v === nay ? ' selected' : '') + '>' + esc(t) + '</option>' };
  return o('', nhieu ? 'Cả tiệm' : 'Cả ' + (CN[0] || 'tiệm')) + CN.map(function (c) {
    var ph = Object.keys(ST_PHG).filter(function (p) { return ST_PHG[p] === c }).sort(function (p, q) { return (p in tt ? tt[p] : 999) - (q in tt ? tt[q] : 999) || p.localeCompare(q) });
    var dc = (ST_SD.cn.filter(function (x) { return x.ma === c })[0] || {}).dc, ds = (nhieu ? o('cn:' + c, 'Cả ' + c) : '') + ph.map(function (p) { return o(p, stTenGon(p)) }).join('');
    return ds && '<optgroup label="' + esc(c + (dc ? ' · ' + dc : '')) + '">' + ds + '</optgroup>';
  }).join('');
}
function stDoiPhong(v) {
  var cu = ST_CN, la = /^cn:/.test(v); ST_PH = la ? '' : v;
  if (la) ST_CN = v.slice(3); else if (!v || (ST_CN && ST_PHG[v] !== ST_CN)) ST_CN = v ? ST_PHG[v] : '';
  if (ST_CN === cu) veSt2(); else veSt();
}
// Màu ảnh khách chọn lúc chụp (máy chủ trả kieu). Chạm lại nút đang bật là bỏ lọc. Số trên nút tính theo phòng và nút Đã đăng đang chọn.
var ST_DSMAU = { Canon: 'Canon', Olympus: 'Olympus', Fujifilm: 'Fuji', Analog: 'Analog' };
function stMauCua(x) { return x.kieu ? tenKieu(x.kieu) : '' }
function stLocMau(ds) { return ds.filter(function (x) { return !ST_MAU || stMauCua(x) === ST_MAU }) }
function stNutMau() {
  var ds = stLocPh().filter(function (x) { return !ST_DA || stCoDang(x) });
  return Object.keys(ST_DSMAU).map(function (k) {
    return '<button data-nut="tu-do" class="' + (ST_MAU === k ? 'on' : '') + '" aria-pressed="' + (ST_MAU === k) + '" onclick="stDoiMau(\'' + k + '\')">' + ST_DSMAU[k] + ' <span>' + ds.filter(function (x) { return stMauCua(x) === k }).length + '</span></button>';
  }).join('');
}
function stDoiMau(k) { ST_MAU = ST_MAU === k ? '' : k; veSt2(); var b = document.querySelectorAll('#stMau button')[Object.keys(ST_DSMAU).indexOf(k)]; if (b) b.focus({ preventScroll: true }); }
function stTrong(ds) {   // lưới trống: nói rõ đang lọc gì
  var dau = [ST_PH, ST_MAU && 'màu ' + ST_DSMAU[ST_MAU]].filter(Boolean).join(', '), t = ds.length ? 'chưa có ảnh nào được đánh dấu đã đăng.' : ST_MAU ? 'chưa có ảnh story nào.' : 'chưa có khách nào đồng ý cho đăng ảnh.';
  t = dau ? dau + ': ' + t : t; return esc(t.charAt(0).toUpperCase() + t.slice(1));
}
function stNutLoc() { return 'Đã đăng <span>' + stLocMau(stLocPh()).filter(stCoDang).length + '</span>' }
function veSt2() {
  var ph = stLocPh(), coMau = ph.some(stMauCua); if (!coMau) ST_MAU = '';   // phòng self-booth không có màu ảnh: ẩn hàng nút, bỏ lọc
  var ds = stLocMau(ph), op = function (ls, v) { return ls.map(function (x) { return '<option value="' + x[0] + '"' + (v === x[0] ? ' selected' : '') + '>' + x[1] + '</option>' }).join('') }, dau = ST_XEP === 'cu' ? 1 : -1;
  ST_DS = ds.filter(function (x) { return !ST_DA || stCoDang(x) }).sort(function (p, q) { return dau * stLuc(p).localeCompare(stLuc(q)) || (p.album < q.album ? -1 : 1) });
  ST_VE = Math.min(ST_LO, ST_DS.length); if (ST_DS.indexOf(stTim(ST_CHON)) < 0) { ST_CHON = ''; ST_TAI = false; }
  var cuon = $('stCt') && ST_CHON ? $('stCt').scrollTop : 0;
  $('st').innerHTML = '<h2>Ảnh story</h2><div class="chip stHaiO"><select aria-label="Chi nhánh, phòng" onchange="stDoiPhong(this.value)">' + stChonPhong() + '</select>' +
    '<select aria-label="Sắp xếp" onchange="stXep(this.value)">' + op([['moi', 'Mới nhất'], ['cu', 'Cũ nhất']], ST_XEP) + '</select><button id="stLoc" data-nut="tu-do" class="' + (ST_DA ? 'on' : '') + '" aria-pressed="' + ST_DA + '" aria-label="Chỉ xem ảnh đã đăng" onclick="ST_DA=!ST_DA;veSt2()">' + stNutLoc() + '</button></div>' + (coMau ? '<div id="stMau" role="group" aria-label="Màu ảnh">' + stNutMau() + '</div>' : '') + stSoLieu(ph, ST_D.d.tl) +
    '<div class="phBoc"><div class="phDs" id="stDs">' + (stLuoi(0, ST_VE) || '<p class="nho" style="padding:14px 2px">' + stTrong(ds) + '</p>') + (ST_DS.length > ST_VE ? '<div id="stMoc" aria-hidden="true" style="height:1px"></div>' : '') + '</div>' +
    '<aside class="phCt the" id="stCt"><p class="nho">Bấm một ảnh để xem cả album và đánh dấu nơi đã đăng.</p></aside></div>';
  stCanh(); if (ST_CHON && innerWidth >= ST_RONG) { stMo(ST_CHON); $('stCt').scrollTop = cuon; }
}
function stXep(v) { ST_XEP = v; try { localStorage.setItem('mfbooth_st_xep', v) } catch (e) { } veSt2(); }
// ---------- lưới
function stAnhDau(x) {   // ô của album: ảnh khách chỉnh trước, không có thì anh1
  var ten = x.tep.map(function (f) { return f.t });
  return x.kf.map(function (f) { return f.t }).filter(function (t) { return !stLaVideo(t) })[0] || ten.filter(function (t) { return /^anh\d+\.jpg$/.test(t) }).sort(function (p, q) { return parseInt(p.slice(3)) - parseInt(q.slice(3)) })[0] || ten.filter(function (t) { return /^ghep/.test(t) })[0] || '';
}
function stBanNho(x, t) { return stKhach(t) || !x.tep.some(function (f) { return f.t === 't-' + t }) ? 'n-' + t : 't-' + t }   // bản xem trước trong chi tiết: t- có sẵn 640 px; ảnh khách gửi (có tấm 17 MB) thì lấy bản nhỏ n-
function stKhach(t) { return /^k\d/.test(t) }
function stLaVideo(t) { return /\.(mp4|mov)$/i.test(t) }
function stAnhLoi(im) { if (nhoLoi(im)) return; var s = document.createElement('span'); s.className = 'stLoi'; s.textContent = /\.hei[cf]$/i.test(im.src) ? 'Ảnh HEIC, tải về để xem' : 'Không mở được ảnh'; im.replaceWith(s); }   // Chrome không xem được HEIC khách gửi từ iPhone
function stImg(x, t) { return '<img loading="lazy" decoding="async" src="' + esc(ST_D.goc + '/story/' + x.album + '/' + t) + '" alt="" onerror="stAnhLoi(this)">' }
function stO(x) {
  var a = stAnhDau(x), dang = stDang(x), con = stConNgay(x), bq = x.tt === 'bo_qua', cho = stChoKhach(x);
  var nhan = bq ? 'Bỏ qua' : cho ? 'Chờ khách gửi' : x.kf.length ? '<b>' + x.kf.length + ' ảnh khách chỉnh</b>' : '';
  var doc = [x.phong, x.gio, stDM(x.ngay), x.cn].concat(dang.length ? ['đã đăng ' + dang.map(function (k) { return ST_KENH[k] }).join(', ')] : ['chưa đăng']).join(', ');
  return '<button class="o' + (x.album === ST_CHON ? ' on' : '') + (bq || cho ? ' mo2' : !ST_DA && stCoDang(x) ? ' mo1' : '') + '" data-al="' + x.album + '" aria-label="' + esc(doc) + '" onclick="stMo(\'' + x.album + '\')">' +
    (a ? stImg(x, 'n-' + (stKhach(a) || !x.tep.some(function (f) { return f.t === 't-' + a }) ? a : 't-' + a)) : '<span class="stLoi">' + (x.kf.length ? 'Video khách gửi' : x.chep ? 'Không có ảnh' : 'Đang chép ảnh') + '</span>') +
    '<span class="stDau">' + (x.de_danh || x.dep ? '<i class="sao' + (x.de_danh ? ' day' : '') + '">' + ST_SAO + '</i>' : '') + (nhan ? '<em>' + nhan + '</em>' : '') + '</span>' +
    (dang.length || x.tt === 'da_dang' ? '<span class="stTick">' + (dang.length ? dang.map(function (k) { return '<i>' + stSvg(k) + '</i>' }).join('') : '<i>✓</i>') + '</span>' : '') +
    '<span class="nh"><span>' + esc(x.gio) + '</span><span>' + (con <= 3 ? '<b class="stHan">' + (con < 1 ? 'hết hạn hôm nay' : 'còn ' + con + ' ngày') + '</b>' : esc(x.cn)) + '</span></span></button>';
}
function stNgay(n) { var ds = ST_DS.filter(function (x) { return stLuc(x).slice(0, 10) === n }); return '<div class="ngayPh"><span>' + tenNgay(n) + ' | ' + ds.length + ' album</span></div>' }
function stLuoi(a, b) {
  var h = '', tr = a ? stLuc(ST_DS[a - 1]).slice(0, 10) : '', mo = false;
  ST_DS.slice(a, b).forEach(function (x) {
    var n = stLuc(x).slice(0, 10);
    if (n !== tr) { h += (mo ? '</div>' : '') + stNgay(n) + '<div class="luoiPh">'; tr = n; mo = true; } else if (!mo) { h += '<div class="luoiPh">'; mo = true; }
    h += stO(x);
  });
  return h + (mo ? '</div>' : '');
}
function stThem() {   // cuộn gần cuối thì vẽ thêm 1 lô; lô mới còn dở ngày trước → nối vào lưới của ngày đó
  var a = ST_VE, b = Math.min(ST_DS.length, a + ST_LO), o = $('stDs'), m = $('stMoc'); if (!o || !m || a >= b) return; ST_VE = b;
  var tam = document.createElement('div'), cuoi = o.querySelectorAll('.luoiPh'), noi; tam.innerHTML = stLuoi(a, b); noi = tam.firstElementChild;
  if (noi.classList.contains('luoiPh')) { while (noi.firstChild) cuoi[cuoi.length - 1].appendChild(noi.firstChild); noi.remove(); }
  while (tam.firstChild) o.insertBefore(tam.firstChild, m);
}
function stCanh() {
  if (ST_QS) ST_QS.disconnect(); ST_QS = null; var m = $('stMoc'); if (!m) return;
  if (!window.IntersectionObserver) { while (ST_VE < ST_DS.length) stThem(); m.remove(); return; }
  ST_QS = new IntersectionObserver(function (v) {
    if (!v[v.length - 1].isIntersecting || !m.isConnected) return;
    stThem(); ST_QS.unobserve(m); if (ST_VE < ST_DS.length) ST_QS.observe(m); else m.remove();
  }, { rootMargin: '1500px 0px' });
  ST_QS.observe(m);
}
// ---------- chi tiết 1 album
function stMo(id) {
  var x = stTim(id); if (!x) return; if (ST_CHON !== id) ST_TAI = false; ST_CHON = id;
  [].forEach.call(document.querySelectorAll('#stDs .o.on'), function (o) { o.classList.remove('on') });
  while (ST_VE < ST_DS.length && ST_DS.indexOf(x) >= ST_VE) stThem();   // bấm Sau tới ô chưa vẽ
  var o = document.querySelector('#stDs .o[data-al="' + id + '"]'); if (o) o.classList.add('on');
  stCt(x); var c = $('stCt'); c.classList.add('mo'); c.scrollTop = 0; vuotDong(c, stDongCt);
}
function stDongCt() {
  ST_TAI = false;
  $('stCt').classList.remove('mo'); var o = document.querySelector('#stDs .o.on'); if (o && innerWidth < ST_RONG) o.scrollIntoView({ block: 'nearest' });   // về đúng ô vừa xem
}
function stSang(d) { var y = ST_DS[ST_DS.indexOf(stTim(ST_CHON)) + d]; if (!y) return; stMo(y.album); if (innerWidth >= ST_RONG) { var o = document.querySelector('#stDs .o.on'); if (o) o.scrollIntoView({ block: 'nearest' }); } }
// vẽ lại thì dùng lại đúng thẻ ảnh đang hiện, không để ảnh nháy hay tải lại mỗi lần chạm
function stGiuAnh(cu, moi) {
  var co = {}; [].forEach.call(cu.querySelectorAll('img'), function (i) { co[i.getAttribute('src')] = i });
  [].forEach.call(moi.querySelectorAll('img'), function (i) { var c = co[i.getAttribute('src')]; if (c) i.replaceWith(c) });
}
function stCt(x) {
  var i = ST_DS.indexOf(x), bq = x.tt === 'bo_qua', cho = stChoKhach(x), ds = stTepTai(x), con = stConNgay(x);
  var nut = '<div class="stNen">' + Object.keys(ST_KENH).map(function (k) {
    var d = x.dang && x.dang[k];
    return '<button class="' + (d ? 'on' : '') + '" data-nut="tu-do" aria-pressed="' + !!d + '" onclick="stKenh(\'' + x.album + '\',\'' + k + '\')">' + stSvg(k) + '<span><b>' + ST_KENH[k] + '</b><small>' +
      (d ? '✓ ' + esc(d.b) + ' ' + (String(d.l).slice(0, 10) === stBay().slice(0, 10) ? esc(String(d.l).slice(11, 16)) : stDM(d.l)) : 'chưa đăng') + '</small></span></button>';
  }).join('') + '</div>';
  var luoi = function (ls) {
    return '<div class="' + (ST_TAI ? 'stChon' : 'anhs') + '">' + ls.map(function (t) {
      var kh = stKhach(t), o = (stLaVideo(t) ? '<span class="vd">Video</span>' : stImg(x, stBanNho(x, t))) + (kh ? '<em class="stKc">Khách chỉnh</em>' : /^ghep/.test(t) && ST_TAI ? '<i>Ảnh ghép</i>' : '');
      return ST_TAI ? '<button data-nut="tu-do" aria-pressed="false" aria-label="' + (kh ? 'Khách chỉnh ' : '') + esc(t) + '" data-t="' + esc(t) + '" onclick="stTick(this)">' + o + '</button>' : '<button class="stAnh" onclick="stXem(\'' + x.album + '\',\'' + esc(t) + '\')">' + o + '</button>';
    }).join('') + '</div>';
  }, kc = ds.filter(stKhach), goc = ds.filter(function (t) { return !stKhach(t) });
  var anh = kc.length ? '<h4 class="stNhom">Khách đã chỉnh | ' + kc.length + '</h4>' + luoi(kc) + (goc.length ? '<h4 class="stNhom">Ảnh gốc | ' + goc.length + '</h4>' + luoi(goc) : '') : luoi(ds);
  var dong = [['Đồng ý', stDM(x.luc) + ' ' + esc(String(x.luc).slice(11, 16))], ['Giữ ảnh tới', stDM(x.het) + (con <= 3 ? ', ' + (con < 1 ? 'hết hôm nay' : 'còn ' + con + ' ngày') : '')]]
    .concat(stMauCua(x) ? [['Màu ảnh', esc(ST_DSMAU[stMauCua(x)] || stMauCua(x))]] : []).concat(x.dep ? [['Đề cử', esc(x.dep)]] : []).concat(x.nv.length ? [['Trong ca', esc(x.nv.join(', '))]] : []).concat(bq ? [['Bỏ qua', esc(x.tt_boi) + ' ' + stDM(x.tt_luc)]] : []);
  var tam = document.createElement('div'); tam.innerHTML = '<div class="stDieu"><button class="n dongCt" onclick="stDongCt()">‹ Danh sách</button><span class="nho">' + (i + 1) + ' / ' + ST_DS.length + '</span><button class="n" ' + (i > 0 ? '' : 'disabled ') + 'onclick="stSang(-1)">Trước</button><button class="n" ' + (i < ST_DS.length - 1 ? '' : 'disabled ') + 'onclick="stSang(1)">Sau</button></div>' +
    '<h3 class="stTen">' + lkKem('ph', { al: x.album, ngay: x.ngay }, esc(x.phong) + ' | ' + esc(x.gio)) + '<span>' + esc(x.cn) + ' | ' + stDM(x.ngay) + '</span></h3>' +
    (cho ? '<p class="stNhac">Khách muốn tự chỉnh ảnh rồi mới cho đăng, chưa gửi ảnh lên.</p>' : x.kf.length ? '<p class="stNhac">Khách đã tự chỉnh ' + x.kf.length + ' ảnh, xếp trên cùng. Ảnh gốc bên dưới có thể trùng tấm khách đã chỉnh, xem lại trước khi đăng.</p>' : '') + nut +
    (ds.length ? anh : '<p class="nho">' + (x.chep ? 'Album này không có ảnh.' : 'Đang chép ảnh, vài phút nữa mở lại.') + '</p>') +
    (ST_TAI ? '<div class="nut3 stNut stNutTai"><button onclick="ST_TAI=false;stCt(stTim(ST_CHON))">Huỷ</button><button id="stHet" data-nut="tu-do" onclick="stHet()">Chọn hết</button><button class="vang" id="stTaiNut" disabled onclick="stTai()">Chạm ảnh để chọn</button></div>' :
      '<div class="nut3 stNut">' + (ds.length ? '<button class="vang" onclick="ST_TAI=true;stCt(stTim(ST_CHON))">Tải về</button>' : '') +
      '<button class="' + (x.de_danh ? 'on' : '') + '" aria-pressed="' + !!x.de_danh + '" onclick="stDeDanh(\'' + x.album + '\',' + !x.de_danh + ',this)">' + (x.de_danh ? '★ Đang giữ lâu' : '☆ Giữ ' + ((ST_D.d.cfg || {}).de_danh_ngay || 90) + ' ngày') + '</button>' +
      '<button data-nut="tu-do" onclick="stTT(\'' + x.album + '\',\'' + (bq ? 'cho' : 'bo_qua') + '\')">' + (bq ? 'Hoàn tác bỏ qua' : 'Bỏ qua') + '</button></div>') +
    '<dl>' + dong.map(function (d) { return '<dt>' + d[0] + '</dt><dd>' + d[1] + '</dd>' }).join('') + '</dl>';
  var c = $('stCt'), cu = c._al === x.album ? [].map.call(c.querySelectorAll('.stChon .on'), function (b) { return b.getAttribute('data-t') }) : [];
  stGiuAnh(c, tam); c.replaceChildren.apply(c, [].slice.call(tam.childNodes)); c._al = x.album;
  if (ST_TAI) [].forEach.call(c.querySelectorAll('.stChon button'), function (b) { if (cu.indexOf(b.getAttribute('data-t')) >= 0) stTick(b, true) });   // đang chọn ảnh mà đánh dấu nền tảng: giữ nguyên ảnh đã chọn
}
// chọn ảnh để tải: chạm là có dấu ngay. iPhone tải sẵn tệp vừa chọn để bấm Lưu là mở bảng lưu luôn, khỏi chạm hai lần
function stTick(b, bat) {
  bat = b.classList.toggle('on', bat); b.setAttribute('aria-pressed', bat); if (bat && stCoChiaSe()) stLay(ST_CHON, b.getAttribute('data-t')).then(null, function () { });
  var ds = document.querySelectorAll('#stCt .stChon button'), n = document.querySelectorAll('#stCt .stChon .on').length, v = $('stTaiNut');
  v.textContent = n ? stNhanLuu(n) : 'Chạm ảnh để chọn'; v.disabled = !n; $('stHet').textContent = n === ds.length ? 'Bỏ chọn' : 'Chọn hết';
}
function stHet() { var ds = [].slice.call(document.querySelectorAll('#stCt .stChon button')), bat = ds.some(function (b) { return !b.classList.contains('on') }); ds.forEach(function (b) { stTick(b, bat) }); }
function stTai() {
  var ds = [].map.call(document.querySelectorAll('#stCt .stChon .on'), function (b) { return b.getAttribute('data-t') }), id = ST_CHON; if (!ds.length) return;
  stLuu(id, ds, function () { ST_TAI = false; if (ST_CHON === id) stCt(stTim(id)); });
}
// ---------- đánh dấu: đổi ngay tại chỗ (ô trong lưới + chi tiết + số trên nút Đã đăng), album không rời lưới. Máy chủ báo lỗi thì trả lại như cũ.
function stCapNhat(x) {
  var o = document.querySelector('#stDs .o[data-al="' + x.album + '"]'); if (o) { var moi = document.createElement('div'); moi.innerHTML = stO(x); stGiuAnh(o, moi); o.replaceWith(moi.firstChild); }
  if (ST_CHON === x.album && $('stCt')) stCt(x);
  stSoDang();
}
function stSoDang() {   // số trên nút Đã đăng và dòng "Tuần này đăng"
  if ($('stLoc')) $('stLoc').innerHTML = stNutLoc();
  if ($('stTuan')) { var t = stTuan(stLocPh()); $('stTuan').textContent = 'Tuần này đăng ' + t.tong + ' lượt'; $('stTuanCt').innerHTML = t.chu; }
}
function stToast(chu, x, lai) { if (window.MF_NUT) window.MF_NUT.toast(chu + ' | ' + x.phong + ' ' + x.gio, { loai: 'ok', hoanTac: lai || null }) }
// Mỗi lần bấm = 1 bước sửa album (hàm đổi trạng thái, chạy lại bao nhiêu lần cũng ra như nhau). Màn hình = trạng thái máy chủ đã xác nhận (x._goc) + các bước đang gửi (ST_CHO[mã album]).
// Gửi lần lượt theo album nên máy chủ nhận đúng thứ tự bấm. Hỏng một bước thì chỉ bỏ bước đó. Danh sách tải lại giữa chừng: áp lại các bước đang gửi + các bước vừa xong từ lúc bắt đầu tải (stApLai).
// Đăng xuất, người khác vào: bước chưa gửi thì bỏ, không gửi bằng tài khoản của người sau.
var ST_HANG = {}, ST_CHO = {}, ST_XONG = [], ST_COT = ['tt', 'tt_boi', 'tt_luc', 'de_danh', 'het'];
function stAi() { return (TOI && TOI.email) || '' }
function stChup(x) { var g = { dang: Object.assign({}, x.dang) }; ST_COT.forEach(function (c) { g[c] = x[c] }); return g; }
function stTinh(x) { var g = stChup(x._goc), ds = ST_CHO[x.album] || []; ds.forEach(function (b) { b(g) }); Object.assign(x, g); if (!ds.length) delete x._goc; }
function stApLai(ds, tu) {
  ST_XONG.slice(tu).forEach(function (v) { ds.forEach(function (x) { if (x.album === v[0]) v[1](x) }) });
  ds.forEach(function (x) { if ((ST_CHO[x.album] || []).length) { x._goc = stChup(x); stTinh(x); } });
}
function stGui(id, buoc, gui) {   // buoc = null: chờ máy chủ trả lời mới đổi (gui trả về hàm đổi)
  var x = stTim(id), toi = stAi(), bo = function (b) { ST_CHO[id] = (ST_CHO[id] || []).filter(function (c) { return c !== b }) };
  if (buoc) { if (!x._goc) x._goc = stChup(x); (ST_CHO[id] = ST_CHO[id] || []).push(buoc); stTinh(x); stCapNhat(x); }
  return ST_HANG[id] = (ST_HANG[id] || Promise.resolve()).then(function () { if (stAi() !== toi) throw null; return gui(); }).then(function (r) {
    var y = stTim(id), b = buoc || r; bo(b); ST_XONG.push([id, b]); ST_KHO.chu = '';   // số đang có đã khác lần tải trước: mở lại tab thì luôn vẽ theo máy chủ
    if (!y || stAi() !== toi) return;
    if (!y._goc) y._goc = stChup(y); b(y._goc); stTinh(y); stCapNhat(y);
  }).then(null, function (e) {
    bo(buoc); if (stAi() !== toi) return; if (e) bao(e.message, false);
    var y = stTim(id); if (y && y._goc) { stTinh(y); stCapNhat(y); }
  });
}
function stKenh(id, k, dat) {
  var x = stTim(id); if (!x) return; var bat = dat == null ? !(x.dang && x.dang[k]) : dat, d = { b: (TOI && TOI.ten) || '', l: stBay() }, boQua = x.tt === 'bo_qua';
  bao(''); stToast((bat ? 'Đã đăng ' : 'Bỏ đánh dấu ') + ST_KENH[k], x, function () { stKenh(id, k, !bat); if (boQua) stTT(id, 'bo_qua'); });
  return stGui(id, function (g) {
    if (bat) g.dang[k] = g.dang[k] || d; else delete g.dang[k];
    if (stDang(g).length) g.tt = 'da_dang'; else if (g.tt === 'da_dang') g.tt = 'cho';
  }, function () { return goi('storyKenh', { album: id, kenh: k, bat: bat }) });
}
function stTT(id, tt) {
  var x = stTim(id); if (!x) return; var ten = (TOI && TOI.ten) || '', luc = stBay();
  bao(''); stToast(tt === 'bo_qua' ? 'Đã bỏ qua' : 'Đã bỏ dấu Bỏ qua', x, tt === 'bo_qua' ? function () { stTT(id, 'cho') } : null);
  return stGui(id, function (g) { g.tt = tt === 'cho' && stDang(g).length ? 'da_dang' : tt; g.tt_boi = tt === 'cho' ? '' : ten; g.tt_luc = tt === 'cho' ? '' : luc; },
    function () { return goi('storyTT', { album: id, tt: tt }) });
}
function stDeDanh(id, bat, nut) {
  var x = stTim(id); if (!x) return; if (nut) nut.disabled = true;
  return stGui(id, null, function () {
    return goi('storyDeDanh', { album: id, bat: bat }).then(function (r) {
      stToast('Giữ ảnh tới ' + stDM(r.het), x, function () { stDeDanh(id, !bat) });
      return function (g) { g.de_danh = r.de_danh; g.het = r.het; if (bat && g.tt === 'bo_qua') g.tt = stDang(g).length ? 'da_dang' : 'cho'; };
    }, function (e) { if (nut) nut.disabled = false; throw e; });
  });
}
