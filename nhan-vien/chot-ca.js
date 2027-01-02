// Chốt ca dọc trong app nhân viên (04/12/2026). Máy chủ: btNV ccMo / chiThem / chiXoa / ccGui (api.mirafilm.vn, Worker chot-ca.js).
// Nháp tự lưu trong máy (localStorage 'mfcc|CN|ngày|ca'); gửi không được vì mất mạng → giữ trong hộp chờ 'mfcc_hop', tự gửi lại khi có mạng.
(function () {
  var LECH_TO = false, DA_VE = '', HOAN = null, DOI_CHI = 0, DA_TAI = 0, DANG_CHI = 0, DANG_HOAN = 0, LUOT = 0, MO_LAN = 0, MO_SAU = [], ANH = '', ANH_LAN = 0, A = null, D = null, V = null, KEY = '', CHON = { cn: '', ngay: '', ca: '' }, $ = function (i) { return document.getElementById(i); };
  function e(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function tien(n) { return (n < 0 ? '−' : '') + Math.abs(Math.round(n || 0)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  function soCua(x) { var s = String(x == null ? '' : x).replace(/\D/g, ''); return s === '' ? '' : +s; }
  function n(x) { return +x || 0; }
  function ls(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || 'null'); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (er) { return null; } }
  function thu(d) { var p = d.split('-'), x = new Date(+p[0], +p[1] - 1, +p[2]); return ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][x.getDay()] + ' ' + p[2] + '/' + p[1]; }
  function thuDai(d) { var p = d.split('-'), x = new Date(+p[0], +p[1] - 1, +p[2]); return ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'][x.getDay()] + ' ' + p[2] + '/' + p[1] + '/' + p[0]; }
  function cauThuong(t) { t = String(t || ''); return t === t.toUpperCase() ? t.charAt(0) + t.slice(1).toLowerCase() : t; }   // tên việc trên Sheets viết hoa hết
  // bộ nhớ trình duyệt đầy: bỏ các bản lưu màn chốt ca cũ (mở lại là tải mới) rồi ghi lại. Trả false = vẫn không ghi được
  function donCu(ngay) { try { var han = new Date(Date.now() + 7 * 36e5 - ngay * 864e5).toISOString().slice(0, 10); Object.keys(localStorage).forEach(function (k) { var p = k.split('|'); if (p[0] === 'mfcc_mo' && p[2] && p[2] < han) localStorage.removeItem(k); }); } catch (er) { } }
  function ghi(k, v) { if (ls(k, v) !== null) return true; donCu(1); return ls(k, v) !== null; }
  var HET_CHO = false, NHAP_RAM = {};   // NHAP_RAM: nháp chưa ghi được vào máy vì đầy, giữ theo từng ca tới khi đóng app
  function docNhap(k) { return NHAP_RAM[k] || ls(k); }
  function xoaNhap(k) { delete NHAP_RAM[k]; ls(k, null); }
  // sua = false: app tự ghi, hoặc đổi thứ mà bản chờ gửi tự đổi theo (người, việc). Còn lại là người dùng vừa sửa số hoặc câu trả lời
  function luuNhap(sua) {
    if (!KEY || !V || D && D.khoa) return; V._luc = Date.now();   // ca đã khoá đang hiện số máy chủ: không ghi đè nháp của quản lý
    if (sua !== false && D && choCua(D).length) V._choSua = 1; if (A.NV.ql) V._ql = 1; else if (sua !== false) delete V._ql;   // nhân viên chỉ đổi người, việc thì số trong nháp vẫn là của quản lý
   
    var duoc = ghi(KEY, V); if (!duoc && !HET_CHO) A.bao('Máy hết chỗ nhớ nên app chưa lưu được nháp. Đừng đóng app tới khi gửi xong.'); HET_CHO = !duoc;
    if (!duoc) { NHAP_RAM[KEY] = V; if (sua !== false) { if (D && choCua(D).length) ls(KEY, null); danhDau(KEY, true); } }   // nháp trong máy đã cũ, bỏ đi cho đủ chỗ ghi dấu
    else { if (conSo(KEY)) danhDau(KEY, false); delete NHAP_RAM[KEY]; Object.keys(NHAP_RAM).forEach(function (k) { if (ls(k, NHAP_RAM[k]) !== null) { if (conSo(k)) danhDau(k, false); delete NHAP_RAM[k]; } }); }
    if (D && $('ccCho')) $('ccCho').innerHTML = veCho(D);
  }
  // nháp mới không ghi được vào máy: đánh dấu luôn trên bản chờ, để lỡ app bị đóng thì lần mở sau không tự gửi số cũ
  function danhDau(k, co) { var h = hop(), doi = 0; h.forEach(function (y) { if (khoaNhap(y) === k && !!y._sua !== co) { doi = 1; if (co) y._sua = 1; else delete y._sua; } }); if (doi) ghi('mfcc_hop', h); }
  // máy chủ từ chối thì luôn là Error thường; loại khác = đứt mạng lúc đang nhận trả lời, hoặc trang lỗi không phải trả lời của máy chủ
  function mangLoi(er) { return !!er && (/Mất kết nối/.test(er.message || '') || er.name !== 'Error'); }

  function hop() { return ls('mfcc_hop') || []; }
  // đổi người trong ca hoặc bạn ở lại khi chốt ca còn chờ mạng → đổi luôn bản chờ gửi, để lúc gửi đúng như màn hình. Trả false = không đổi được
  var DANG_GUI = 0, DANG_X = null, NHAC = '', CON_NHAP = {}, DA_NHAC = {}, NGHI = 0, KHAC = {}, LUC = {}, LOI = {};   // theo từng ca: KHAC = phiếu đã đổi ở nơi khác, LUC = lần thử gửi gần nhất, LOI = { t: câu máy chủ báo, den: nghỉ tới lúc nào }
  function dangGui() { return DANG_GUI > 0; }
  function laCa(x) { return !!(x && D && x.cn === D.cn && x.ngay === D.ngay && x.ca === D.ca); }
  function khoaNhap(x) { return 'mfcc|' + x.cn + '|' + x.ngay + '|' + x.ca; }
  // ca đang mở đang được gửi: khoá ô tiền và câu trả lời, kẻo số gõ trong lúc này không đi cùng bản gửi
  function khoaO() { var k = dangGui() && laCa(DANG_X); [].forEach.call(document.querySelectorAll('#tabChot .cc2 .d input, #ccGT'), function (x) { x.readOnly = k; x.onclick = k ? chanSua : null; }); }
  function chanSua() { if (!dangGui() || !laCa(DANG_X)) return false; A.bao('Đang gửi chốt ca, chưa sửa được. Chờ gửi xong, lâu quá thì đóng app mở lại.'); return true; }
  // chữ ký số tiền và giải trình, so được giữa nháp, bản gửi và phiếu máy chủ lưu (máy chủ tự tính lại đổi tiền, chủ lấy). goi = câu giải trình đã ghép
  function kyNhe(v, goi) { return JSON.stringify(['nhan', 'dtTM', 'pkTM', 'pkCK', 'banGiao'].map(function (k) { return n(v[k]); }).concat(String(goi ? tachGT(v) : v.giaiTrinh || '').replace(/[\u0000-\u001f\s]+/g, ''))); }
  // chữ ký 1 lần gửi, làm tròn giống máy chủ (cắt giải trình 400 chữ, chủ lấy chỉ có ở Ca 3, không tính việc story). doi = cách tính và số đổi tiền
  function kyGui(v, cn, ca, doi) {
    var vc = v.viec || {};
    return JSON.stringify(['nhan', 'dtTM', 'pkTM', 'pkCK', 'banGiao'].map(function (k) { return n(v[k]); }).concat(ca === 'Ca 3' ? n(v.chuLay) : 0, doi,
      String(v.giaiTrinh || '').replace(/[\u0000-\u0008\u000b-\u001f]/g, ' ').trim().slice(0, 400).replace(/\s+/g, ''), (v.nv || []).slice(0, cn === 'CN2' ? 4 : 2).join('|'),
      Object.keys(vc).filter(function (k) { return vc[k]; }).sort().map(function (k) { return k + ':' + vc[k]; }).join('|')));
  }
  // gửi để máy tự tính thì phiếu là 'tu' (máy tính) hoặc 'go' (chi nhánh gõ tay cả ô). Gửi số sửa tay thì phiếu là 'tay', hoặc máy tính ra đúng số đó
  function themGui(ds, x) { var tay = x.v.ckTay, m = (tay === '' || tay == null ? ['tu', 'go' + n(x.v.ckDoi)] : ['tay' + n(tay), 'tu' + n(tay)]).map(function (t) { return kyGui(x.v, x.cn, x.ca, t); }); return (ds || []).filter(function (t) { return m.indexOf(t) < 0; }).concat(m).slice(-12); }
  function boStory(viec, d) { var r = Object.assign({}, viec); (d && d.viec || []).forEach(function (y) { if (y.tu === 'story') delete r[y.c]; }); return r; }
  function cuaMay(g, ds, d) { var so = n(g.ckDoi), v = Object.assign({}, g, { viec: boStory(g.viec, d) }); return (g.ckTay ? ['tay' + so] : g.doiTD ? ['tu', 'tu' + so] : ['go' + so]).some(function (t) { return (ds || []).indexOf(kyGui(v, d.cn, d.ca, t)) >= 0; }); }   // phiếu g có phải do một lần gửi trong ds
  // chữ ký đủ của phiếu máy chủ lưu: khác nghĩa là có người đã gửi hoặc sửa phiếu. Ghi thêm khoản chi thì không đổi
  function kyDu(g) { return g ? JSON.stringify(['nhan', 'dtTM', 'pkTM', 'pkCK', 'ckDoi', 'ckTay', 'banGiao', 'chuLay', 'giaiTrinh', 'hoi', 'nv', 'viec'].map(function (k) { return g[k] == null ? '' : g[k]; })) : ''; }
  // phiếu trên máy chủ không còn là phiếu lúc bắt đầu sửa, cũng không phải do chính máy này gửi. x = nháp hoặc bản chờ, có _goc và _gui
  function phieuKhac(g, x, d) { return !!g && kyDu(g) !== x._goc && !cuaMay(g, x._gui, d); }
  function khacSo(v, x) {
    var h = v.hoi || {}, o = function (y, k) { return y[k] === '' || y[k] == null ? '' : n(y[k]); };
    return kyNhe(v) !== kyNhe(x.v, true) || ['nhan', 'dtTM', 'banGiao', 'ckDoi', 'ckTay', 'chuLay'].some(function (k) { return o(v, k) !== o(x.v, k); }) ||
      !!x.v.hoi && Object.keys(Object.assign({}, h, x.v.hoi)).some(function (k) { return (h[k] || '') !== (x.v.hoi[k] || ''); });   // bỏ một câu trả lời cũng là sửa
  }
  // người dùng đã sửa số sau khi bản này vào hộp chờ. Máy đầy thì nháp mới chỉ còn trên màn. Bản chờ của bản app cũ không có _gui thì chỉ so số
  function daSua(x) { var v = docNhap(khoaNhap(x)); return !!(v && x.v && (v._choSua || !x._gui) && khacSo(v, x)); }
  // máy dùng chung: nháp, bản chờ của quản lý thì nhân viên mở ca đã khoá không được xoá. Quản lý sửa phiếu đã gửi thì chỉ tài khoản quản lý gửi được
  function giuHo(y) { return !!y && !A.NV.ql && !!(y._ql || A.NV.chiXem); }
  function choQL(y) { return !A.NV.ql && !!y._ql && !!y._goc; }
  function laKhac(x) { return !!x._khac || !!KHAC[khoaNhap(x)]; }
  function giuLai(x) { return laKhac(x) || suaRoi(x) || choQL(x); }
  function suaRoi(x) { return daSua(x) || !!x._sua && !conSo(khoaNhap(x)); }   // _sua: số mới chưa kịp lưu thì app bị đóng
  function conSo(k) { var v = NHAP_RAM[k]; return !!(v && v._choSua && !v._mat); }   // RAM còn đúng số người dùng vừa sửa. _mat: nháp dựng lại từ bản chờ, số mới đã mất
  function dangNghi(x) { var l = LOI[khoaNhap(x)]; return !!l && l.den > Date.now(); }
  // lỗi chưa chắc máy chủ đã từ chối (mất mạng, hết phiên, máy chủ trả trang lỗi, bảo thử lại, hoặc lỗi lúc mới hỏi phiếu chứ chưa gửi): giữ bản chờ
  function loiTam(er) { return mangLoi(er) || er && er.hoi || /Phiên đăng nhập|dành cho tài khoản|thử lại|thử gửi lại/i.test(er && er.message || ''); }
  // gửi 1 chốt ca: khoá giữ tới khi trình duyệt báo xong hoặc báo mất mạng, nên không có câu trả lời về muộn nào đụng tới bản mới hơn
  function gui(x) {
    var di = {}, p; Object.keys(x).forEach(function (k) { if (k.charAt(0) !== '_') di[k] = x[k]; }); DANG_GUI++; DANG_X = x; khoaO();
    // quản lý sửa đè được phiếu đã gửi: xem phiếu có vừa đổi ở nơi khác không rồi mới gửi
    p = A.NV.ql && x._goc !== undefined ? A.nv('ccMo', { cn: x.cn, ngay: x.ngay, ca: x.ca }).then(function (d) {
      if (d && d.ghi && phieuKhac(d.ghi.v, x, d)) { var er = new Error('Phiếu ' + x.ca + ' ' + x.cn + ' vừa được gửi hoặc sửa ở nơi khác nên app chưa gửi số của bạn. Mở Chốt ca xem lại.'); er.khac = true; throw er; }
      return A.nv('ccGui', di);
    }, function (er) { er.hoi = true; throw er; }) : A.nv('ccGui', di);
    p.then(xongGui, xongGui); return p;
  }
  function cauCho(l) { return l.t + (l.nguoi ? '. App vẫn giữ trong máy, người đã bấm Gửi đăng nhập lại trên máy này thì app gửi.' : l.han ? '. App vẫn giữ trong máy, mở Chốt ca xem lại.' : '. App vẫn giữ và tự thử lại.'); }
  function cauLoi(er) { return er.name !== 'Error' ? 'máy chủ chưa trả lời đúng' : er.message; }
  function xongGui() { DANG_GUI--; DANG_X = null; khoaO(); }
  function boHop(ds) { ls('mfcc_hop', hop().filter(function (y) { return ds.indexOf(JSON.stringify(y)) < 0; })); }   // bỏ đúng bản vừa gửi (ds = chữ của bản đó lúc bắt đầu gửi), bản sửa sau đó thì giữ
  function choCua(x) { return hop().filter(function (y) { return y.cn === x.cn && y.ngay === x.ngay && y.ca === x.ca; }); }
  function cungCa(x) { return choCua(x).map(function (y) { return JSON.stringify(y); }); }
  function doiNguoi(nv, ol) {
    ol = ol.filter(function (t) { return nv.indexOf(t) >= 0; });
    if (dangGui()) { A.bao('Đang gửi chốt ca, chưa đổi được. Chờ gửi xong, lâu quá thì đóng app mở lại.'); return false; }
    var h = hop(), x = h.filter(function (y) { return y.cn === D.cn && y.ngay === D.ngay && y.ca === D.ca; })[0]; if (!x) return luu(nv, ol);
    if (A.NV.chiXem) { A.bao('Đang xem như nhân viên, không đổi được chốt ca đang chờ gửi.'); return false; }
    if (!nv.length) { A.bao('Chốt ca đang chờ gửi, cần ít nhất 1 người trong ca. Thêm người mới trước rồi bỏ.'); return false; }
    x.v.nv = nv; if (ol.length) x.oLai = ol; else delete x.oLai;
    if (!ghi('mfcc_hop', h)) { A.bao('Máy hết chỗ nhớ nên chưa đổi được người. Có mạng lại rồi đổi, hoặc nhắn quản lý.'); return false; }
    return luu(nv, ol);
  }
  function luu(nv, ol) { V.nv = nv; V.oLai = ol; luuNhap(false); ve(); return true; }
  // ca đang giữ lại: nhắc khi không còn ca nào tự gửi được, kẻo câu báo gửi xong đè mất. 10 phút nhắc lại một lần
  function nhacGiu() {
    if (hop().some(function (y) { return !giuLai(y) && !dangNghi(y); })) return '';
    return hop().filter(function (y) { if (!giuLai(y)) return false; var k = khoaNhap(y); return !(DA_NHAC[k] > Date.now() - 6e5) && (DA_NHAC[k] = Date.now()); }).map(function (y) { return ' Chốt ca ' + y.ca + ' ' + y.cn + ' chưa gửi vì ' + (choQL(y) ? 'là bản sửa của quản lý. Quản lý đăng nhập trên máy này thì app gửi.' : laKhac(y) ? 'phiếu đã được sửa ở nơi khác. Mở Chốt ca xem lại.' : 'bạn đã sửa số. Mở Chốt ca, xem lại rồi bấm Gửi.' + (A.NV.ql ? '' : ' Không mở được ca đó thì nhắn quản lý.')); }).join('');
  }
  // máy chủ đã nhận bản x: dọn nháp của đúng ca đó. khac = nháp đã có số mới hơn bản x thì không xoá im. Trả câu cần báo thêm
  function donNhap(x, khac) {
    var k = khoaNhap(x), nh = khac && docNhap(k); delete LOI[k]; delete KHAC[k]; delete CON_NHAP[k];
    if (!nh) { xoaNhap(k); return ''; }
    if (!A.NV.ql && !nh._ql) { xoaNhap(k); return ' Máy chủ nhận số lúc bấm Gửi, chưa có số bạn sửa sau đó. Nhắn quản lý sửa.'; }
    nh._gui = themGui(nh._gui, x); delete nh._choSua; delete nh._dang; delete nh._mat; if (ghi(k, nh)) delete NHAP_RAM[k];
    CON_NHAP[k] = ' Số ' + x.ca + ' ' + x.cn + ' sửa sau lúc bấm Gửi còn trong nháp, chưa gửi. ' + (A.NV.ql ? 'Mở Chốt ca rồi bấm Gửi lại để gửi số mới.' : 'Quản lý đăng nhập trên máy này, mở Chốt ca để gửi.'); return CON_NHAP[k];
  }
  // câu nhắc còn nháp chưa gửi của các ca đã gửi trước đó: nháp không còn thì thôi nhắc
  function cauNhap() { return Object.keys(CON_NHAP).filter(function (k) { return docNhap(k); }).map(function (k) { return CON_NHAP[k]; }).join(''); }
  function daNhan(r, x, goc) {
    boHop(goc); delete LUC[khoaNhap(x)]; XEM.d = null; if (!choCua(x).length) { var c = donNhap(x, daSua(x)); if (!CON_NHAP[khoaNhap(x)]) NHAC += c; }
    NHAC += khongGiu(r, x); A.bao('Đã gửi chốt ca ' + x.ca + ' ' + x.cn + ' (gửi lại khi có mạng).' + nhanOL({ oLai: r && r.oLai }) + NHAC + cauNhap() + nhacGiu(), true); if (!hop().length) { NHAC = ''; CON_NHAP = {}; }
    if (A.sauGui) A.sauGui(); if (laCa(x) && !document.getElementById('tabChot').classList.contains('an')) mo();
  }
  // thay bản chờ của 1 ca bằng bản mới. Nháp lúc này đúng bằng bản vừa gửi thì bỏ dấu đã sửa; máy đầy nên nháp trong máy là số cũ thì bỏ nháp
  function choGui(x) {
    var h = hop().filter(function (y) { return !(y.cn === x.cn && y.ngay === x.ngay && y.ca === x.ca); }); h.push(x);
    if (!ghi('mfcc_hop', h)) return false;
    var k = khoaNhap(x), nh = ls(k), day = !!NHAP_RAM[k]; delete DA_NHAC[k]; delete KHAC[k]; delete LOI[k]; delete NHAP_RAM[k]; HET_CHO = false; if (laCa(x) && V) { delete V._choSua; delete V._mat; }
    if (nh && !khacSo(nh, x)) { delete nh._choSua; delete nh._mat; ghi(k, nh); } else if (nh && day) ls(k, null); else if (nh) { nh._choSua = 1; ghi(k, nh); }   // cửa sổ khác của app vừa sửa số lúc bản này đang đi: giữ lại
    return true;
  }
  // máy chủ từ chối bản x mà nháp không còn (máy đầy): dựng lại nháp từ chính bản x, kẻo mất số đã gõ
  function traNhap(x) {
    var k = khoaNhap(x), v; if (docNhap(k) || !x.v) return;
    v = Object.assign({}, x.v, { giaiTrinh: tachGT(x.v), hoi: Object.assign({}, x.v.hoi), viec: Object.assign({}, x.v.viec), oLai: x.oLai || [], ck2: 1, _luc: Date.now(), _goc: x._goc, _gui: x._gui, hoiSo: x._hoiSo }); if (x._ql) v._ql = 1;
    if (!ghi(k, v)) NHAP_RAM[k] = v;
  }
  function veDai(x) { if (laCa(x) && $('ccCho')) $('ccCho').innerHTML = veCho(D); }
  // _dang: nháp đã bấm Gửi mà chưa biết kết quả. Có kết quả (từ chối, đã vào hộp chờ) thì bỏ dấu
  function boDang(x) { var k = khoaNhap(x), v = docNhap(k); if (laCa(x) && V) delete V._dang; if (v && v._dang) { delete v._dang; if (!NHAP_RAM[k]) ghi(k, v); } }
  // app bị tắt hẳn lúc đang gửi: bản đó không kịp vào hộp chờ, chỉ còn nháp có dấu đã bấm Gửi. Mở app thì nhắc (ca hôm nay và hôm qua)
  function nhacDo() {
    if (A.NV.chiXem || A.NV.phaiDoi) return; var tu = new Date(Date.now() - 612e5).toISOString().slice(0, 10), ds = [];
    try { Object.keys(localStorage).forEach(function (k) { var p = k.split('|'), v = p[0] === 'mfcc' && p[2] >= tu && ls(k); if (v && v._dang && !choQL(v) && !(DANG_X && khoaNhap(DANG_X) === k) && !choCua({ cn: p[1], ngay: p[2], ca: p[3] }).length) ds.push(p[3] + ' ' + p[1]); }); } catch (er) { }
    if (ds.length) A.bao('Lần gửi chốt ca ' + ds.join(', ') + ' trước đó chưa xong. Mở Chốt ca xem lại rồi bấm Gửi.' + (A.NV.ql ? '' : ' Không mở được ca đó thì nhắn quản lý.'));
  }
  function guiHop() {
    if (!A || dangGui() || A.NV.chiXem) return;   // chưa vào app, đang gửi dở (30 giây sau thử lại), hoặc đang xem như nhân viên: gửi là bị từ chối và mất bản chờ
    var h = hop(); if (!h.length || !navigator.onLine) return;
    // đã sửa số sau khi bấm Gửi, hoặc phiếu đã đổi ở nơi khác: không tự gửi, chờ người dùng xem lại. Không chặn các ca khác
    // ca máy chủ đang bảo thử lại thì nghỉ riêng ca đó
    h = h.filter(function (y) { return !giuLai(y) && !dangNghi(y); });
    if (!h.length) { var nhac = nhacGiu(); if (nhac) A.bao(nhac.trim()); return; }
    var luc = function (y) { return LUC[khoaNhap(y)] || 0; }; h.sort(function (a, b) { return luc(a) - luc(b); });   // ca lâu chưa thử thì gửi trước
    var x = h[0], k = khoaNhap(x), nh = docNhap(k), ky = themGui(x._gui, x);
    // người, việc có thể đã đổi sau lần gửi trước: nhớ chữ ký của đúng bản sắp gửi, để rớt trả lời thì vẫn nhận ra phiếu của mình
    if (x._gui && JSON.stringify(ky) !== JSON.stringify(x._gui)) { var ca = hop(); ca.forEach(function (y) { if (JSON.stringify(y) === JSON.stringify(x)) y._gui = ky; }); if (ghi('mfcc_hop', ca)) x._gui = ky; if (nh) { nh._gui = ky; if (!NHAP_RAM[k]) ghi(k, nh); } if (laCa(x) && V) V._gui = ky; }
    var goc = [JSON.stringify(x)]; LUC[k] = Date.now();
    gui(x).then(function (r) { NGHI = 0; daNhan(r, x, goc); guiHop(); },
      function (er) {
        if (er.khac) { KHAC[khoaNhap(x)] = 1; var ds = hop(); ds.forEach(function (y) { if (goc.indexOf(JSON.stringify(y)) >= 0) y._khac = 1; }); ghi('mfcc_hop', ds); var t = nhacGiu(); if (t) A.bao(t.trim()); if (laCa(x)) ve(); guiHop(); return; }
        if (loiTam(er)) { 
          if (/Phiên đăng nhập|dành cho tài khoản/.test(er.message)) NGHI = Infinity; else if (mangLoi(er) && er.name === 'Error') NGHI = 0;
          else { var moi = !LOI[k]; LOI[k] = { t: cauLoi(er), han: er.hoi && er.name === 'Error' && !/thử lại|thử gửi lại/i.test(er.message) }; LOI[k].den = Date.now() + (LOI[k].han ? 36e5 : 6e4); if (moi) A.bao('Chưa gửi được chốt ca ' + x.ca + ' ' + x.cn + ': ' + cauCho(LOI[k])); veDai(x); guiHop(); }
          return; }
        // bản do tài khoản khác bấm Gửi: tài khoản này bị từ chối không có nghĩa là người đó cũng bị, giữ lại chờ họ
        var daCo = /Ca này đã gửi chốt ca/.test(er.message);
        if (x._ai && x._ai !== A.NV.email && !(daCo && !x._ql)) { if (!LOI[k] && !(DA_NHAC[k] > Date.now() - 6e5)) { DA_NHAC[k] = Date.now(); A.bao('Chưa gửi được chốt ca ' + x.ca + ' ' + x.cn + ': ' + cauCho({ t: er.message, nguoi: 1 })); } LOI[k] = { t: er.message, nguoi: 1, den: Date.now() + 36e5 }; veDai(x); guiHop(); return; }
        boHop(goc); if (!daCo) traNhap(x); boDang(x); delete LOI[khoaNhap(x)]; A.bao((daCo ? 'Chốt ca ' + x.ca + ' ' + x.cn + ' đã được gửi từ trước, máy chủ giữ số đã có. Mở Chốt ca xem lại, cần sửa thì nhắn quản lý.' : 'Chốt ca chờ gửi bị từ chối: ' + er.message + ', mở Chốt ca để sửa.') + NHAC + cauNhap()); if (!hop().length) { NHAC = ''; CON_NHAP = {}; } if (laCa(x)) ve();
      });
  }
  donCu(7); window.addEventListener('online', function () { LOI = {}; guiHop(); }); setInterval(function () { if (Date.now() > NGHI) guiHop(); }, 30000);

  // 08/12 (Hào): chi nhánh CK tự động – Chốt ca GỌN 1 màn hình, tách 2 luồng: TIỀN MẶT (két: + máy, + phụ kiện TM, − đổi tiền, − chi)
  // và CHUYỂN KHOẢN (Lark báo tổng; máy + cọc tự tách, nhân viên chỉ gõ phụ kiện CK, phần còn lại = khách CK đổi tiền) → hoá đơn cần xuất.
  function cssGon() {
    if ($('ccGonCss')) return;
    var s = document.createElement('style'); s.id = 'ccGonCss';
    s.textContent = '.cc2 .the{padding:10px 12px;margin-bottom:8px}' +
      '.cc2 .dau2{display:flex;justify-content:space-between;align-items:baseline;gap:8px;flex-wrap:wrap}.cc2 .dau2 b{font-size:19px}.cc2 .dau2 span{color:var(--phu);font-size:13px}' +
      '.cc2 .dau3{color:var(--phu);font-size:12.5px;margin-top:2px}.cc2 .cn3{display:flex;border:1px solid var(--vien);border-radius:8px;overflow:hidden}.cc2 .cn3 button{background:none;color:var(--phu);border:0;border-radius:0;padding:4px 10px;font-size:13px;margin:0;min-height:0}.cc2 .cn3 button.on{background:var(--vang);color:#141110;font-weight:600}' +
      '.cc2 .nv2{margin-top:6px;display:flex;flex-wrap:wrap;gap:6px;align-items:center}.cc2 .nv2 .chip{padding:4px 10px;min-height:0;font-size:13px;margin:0}.cc2 .nv2 select{width:auto;padding:4px 8px;font-size:13px}' +
      '.cc2 h3{font-size:14px;font-weight:600;color:var(--vang);margin:0 0 4px;display:flex;justify-content:space-between;align-items:baseline}.cc2 h3 span{color:var(--phu);letter-spacing:0;text-transform:none;font-weight:400}' +
      '.cc2 .d{display:grid;grid-template-columns:12px minmax(0,1fr) 120px;align-items:center;gap:8px;min-height:38px;font-size:13.5px;border-bottom:1px solid var(--vien);padding:2px 0}.cc2 .d:has(.ck3){grid-template-columns:12px minmax(0,1fr) auto}@media (max-width:359px){.cc2 .d small.ck3{margin-right:-24px;white-space:nowrap}}.cc2 .d small.ck3{display:grid;grid-template-columns:36px 62px minmax(0,1fr);gap:0 6px;font-weight:400;font-variant-numeric:tabular-nums}.cc2 .ck3 b{font-weight:400;text-align:right;color:var(--kem)}.cc2 .d.the3{align-items:start}' +
      '.cc2 .d>i{font-style:normal;color:var(--phu);font-weight:700;text-align:center}.cc2 .d small{display:block;color:var(--phu);font-size:12px;line-height:1.3}' +
      '.cc2 .d input{box-sizing:border-box;width:120px;height:32px;padding:0 10px;font-size:15px;text-align:right;border-radius:8px;font-variant-numeric:tabular-nums}.cc2 .d .so{box-sizing:border-box;width:120px;padding:0 11px;text-align:right;font-variant-numeric:tabular-nums;font-size:15px}' +
      '.cc2 .d.tong{border-bottom:0;font-weight:700}.cc2 .d.tong .so{font-size:17px}.cc2 .d.auto .so{color:var(--phu)}' +
      '.cc2 .d .nho{white-space:nowrap;margin-right:6px}.cc2 .kq{display:flex;justify-content:space-between;align-items:center;padding:7px 11px 7px 12px;font-variant-numeric:tabular-nums;border-radius:10px;margin-top:6px;font-weight:700;font-size:15px;background:#2A2522;color:var(--phu)}' +
      '.cc2 .kq.khop{background:rgba(111,191,126,.16);color:var(--xanh)}.cc2 .kq.lech{background:rgba(240,138,126,.16);color:var(--cam)}' +
      '.cc2 .ok{color:var(--xanh)}.cc2 .sai{color:var(--cam)}.cc2 .nho{font-size:12.5px;padding:0}.cc2 textarea{font-size:14px;padding:8px}' +
      '.cc2 .viec2{display:flex;flex-direction:column;font-size:13px}.cc2 .viec2 label{display:flex;gap:10px;align-items:flex-start;margin:0;padding:8px 0;border-bottom:1px solid var(--vien,#2a2522);color:var(--kem);font-size:13px;line-height:1.4}.cc2 .viec2 label:last-child{border-bottom:0}.cc2 .viec2 label b{font-weight:600}.cc2 .viec2 label small{display:block;color:var(--phu);font-size:12px;margin-top:2px}.cc2 .viec2 input{width:auto;margin-top:2px}.cc2 .viec2 .ds{display:block;flex:1}.cc2 .viec2 select{width:100%;margin-top:6px;padding:6px 8px;font-size:13px}.cc2 .viec2 .ccTu{display:flex;flex-direction:column;gap:2px;margin-top:6px;padding:7px 10px;border:1px solid var(--vien,#2a2522);border-radius:8px;font-size:13px;font-variant-numeric:tabular-nums}.cc2 .viec2 .ccTu i{font-style:normal;color:var(--phu);font-size:12px;white-space:nowrap}.cc2 .viec2 .ccTu.canh{border-color:var(--cam);color:var(--cam)}' +
      '.cc2 .mg{margin:4px 0 0}.cc2 .mg div{display:grid;grid-template-columns:12px 1fr 120px;gap:8px;font-size:14px;border-bottom:1px dashed var(--vien);padding:4px 0;font-variant-numeric:tabular-nums}.cc2 .mg span{grid-column:2}.cc2 .mg b{box-sizing:border-box;padding:0 11px;text-align:right;color:var(--xanh)}' +
      '.xem2 .mo-ca{background:none;border:1px solid var(--vien);color:var(--vang);padding:2px 6px;border-radius:6px;font-size:12.5px;font-weight:600;margin:0}.xem2 .mo-ca.on{background:var(--vang);color:#141110}' +
      '.xem2{font-size:13px;padding:10px 12px!important}.xem2 h3{font-size:14px;font-weight:600;color:var(--vang);margin:0 0 6px;display:flex;justify-content:space-between;align-items:baseline}.xem2 h3 span{color:var(--phu);letter-spacing:0;text-transform:none;font-weight:400}.xem2 .seg button{padding:7px;font-size:13px}.xem2 .seg{margin:0 0 8px}.xem2 table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}.xem2 th,.xem2 td{padding:5px 4px;border-bottom:1px solid var(--vien);text-align:right;white-space:nowrap}.xem2 th:first-child,.xem2 td:first-child{text-align:left;color:var(--phu);white-space:normal}.xem2 th{color:var(--vang);font-weight:600}.xem2 tr.tong td{font-weight:700;color:var(--kem)}.xem2 .ok{color:var(--xanh)}.xem2 .sai{color:var(--cam)}.xem2 .gt{color:var(--phu);font-size:12px;margin:6px 0 0}' +
      '.cc2 .hoiL{border:1px solid var(--cam);border-radius:10px;padding:10px 12px;margin-top:8px}.cc2 .hoiL>b{display:block;font-size:14px;margin-bottom:2px}.cc2 .hoiL .doiSo{margin:2px 0 4px;font-size:13px;line-height:1.35;color:var(--cam)}.cc2 .hoiL .h1{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:6px 10px;padding:8px 0;border-bottom:1px solid var(--vien);font-size:13.5px}.cc2 .hoiL .h1>span{flex:1 1 150px}.cc2 .hoiL .h1 small{display:block;color:var(--phu);font-size:12px;line-height:1.35}.cc2 .hoiL .h1 div,.cc2 .hoiL .lyL{display:flex;flex-wrap:wrap;gap:6px}.cc2 .hoiL .chip{min-height:40px;padding:6px 14px;margin:0;font-size:13.5px}.cc2 .hoiL .chip.on{background:var(--vang);border-color:var(--vang);color:#141110;font-weight:600}.cc2 .hoiL .lyL{margin:8px 0}' +
      '.cc2 .thg{display:grid;gap:3px;font-size:14px;line-height:1.4}.cc2 .thg>b{font-size:15px}.cc2 .thg b{color:var(--xanh)}.cc2 .thg small{color:var(--phu);font-size:12px}' +
      '.cc2 .chinh{margin-top:4px;padding:12px;font-size:16px}';
    document.head.appendChild(s);
  }
  // 08/12 (Hào): xem lại bảng chốt ca hôm nay + hôm qua của chi nhánh (chỉ xem) – cột Ca 1 | Ca 2 | Ca 3
  var XEM = { ngay: 0, d: null, cn: '', theo: '', lan: 0 };   // cn: chi nhánh chọn riêng trong bảng Xem lại; theo: chi nhánh phiếu đang mở, đổi phiếu thì bảng theo phiếu
  function veXem(tai) { try { veXem0(tai); } catch (er) { var o = $('ccXemO'); if (o) o.innerHTML = ''; } }   // lỗi bảng xem lại không được làm hỏng màn chốt ca
  function veXem0(tai) {
    var o = $('ccXemO'); if (!o) return;
    if (D && D.cn !== XEM.theo) { XEM.theo = D.cn; XEM.cn = ''; }
    var cn = XEM.cn || (D && D.cn);
    if (!XEM.d || tai || (cn && XEM.d.cn !== cn && XEM.d.dsCN.indexOf(cn) >= 0)) {
      o.innerHTML = '<h3>Xem lại chốt ca</h3><p class="cai" style="margin:0">Đang tải…</p>';
      var lan = ++XEM.lan;
      A.nv('ccXem', { cn: cn }).then(function (x) { if (lan !== XEM.lan) return; if (!x || !x.ngay || !x.ds) { o.innerHTML = ''; return; } XEM.d = x; veXem(); }, function (er) { if (lan !== XEM.lan) return; o = $('ccXemO') || o; o.innerHTML = '<h3>Xem lại chốt ca</h3><p class="cai" style="margin:0 0 8px">' + e(er.message) + '</p><button type="button" class="nho" id="ccXemLai">Thử lại</button>'; o.querySelector('#ccXemLai').onclick = function () { veXem(true); }; });
      return;
    }
    var x = XEM.d, ng = x.ngay[XEM.ngay], CA3 = ['Ca 1', 'Ca 2', 'Ca 3'], r = {};
    x.ds.forEach(function (y) { if (y.ngay === ng) r[y.ca] = y; });
    var hang = function (ten, f, lop) { return '<tr' + (lop ? ' class="' + lop + '"' : '') + '><td>' + ten + '</td>' + CA3.map(function (c) { return '<td>' + (r[c] ? f(r[c]) : '<span class="cai">–</span>') + '</td>'; }).join('') + '</tr>'; };
    var h = '<h3>Xem lại chốt ca<span>' + e(x.cn) + '</span></h3><div class="seg" style="grid-template-columns:1fr 1fr">' + ['Hôm nay', 'Hôm qua'].map(function (t, i) { return '<button type="button" data-xn="' + i + '" class="' + (XEM.ngay === i ? 'on' : '') + '">' + t + ' ' + thu(x.ngay[i]).slice(3) + '</button>'; }).join('') + '</div>' +
      '<table><tr><th></th>' + CA3.map(function (c) { var on = D && D.ngay === ng && D.ca === c && D.cn === x.cn; return '<th>' + (A.NV.ql ? '<button type="button" class="mo-ca' + (on ? ' on' : '') + '" data-mca="' + c + '">' + c + '</button>' : c) + '</th>'; }).join('') + '</tr>' +
      hang('Giữ két', function (y) { return '<span style="font-size:12px">' + e(y.nv[0] || '') + '</span>'; }) +
      hang('Nhận két', function (y) { return tien(y.nhan); }) +
      hang('+ Tiền mặt máy', function (y) { return tien(y.dtTM); }) +
      hang('+ Phụ kiện tiền mặt', function (y) { return tien(y.pkTM); }) +
      hang('− Đổi tiền', function (y) { return tien(y.ckDoi); }) +
      hang('− Chi', function (y) { return tien(y.chi); }) +
      hang('= Phải còn', function (y) { return tien(y.phaiCon); }, 'tong') +
      hang('Đếm thật', function (y) { return tien(y.banGiao); }) +
      hang('Lệch', function (y) { return y.lech ? '<b class="sai">' + (y.lech > 0 ? '+' : '') + tien(y.lech) + '</b>' : '<b class="ok">Khớp</b>'; }) +
      hang('Chủ lấy', function (y) { return y.chuLay ? tien(y.chuLay) : '–'; }) +
      hang('Chuyển khoản trên máy', function (y) { return tien(y.ckBooth); }) +
      hang('Phụ kiện chuyển khoản', function (y) { return tien(y.pkCK); }) +
      hang('Gửi lúc', function (y) { return e(y.luc); }) + '</table>' +
      CA3.filter(function (c) { return r[c] && r[c].giaiTrinh; }).map(function (c) { return '<p class="gt">' + c + ': ' + e(r[c].giaiTrinh) + '</p>'; }).join('') +
      (x.dsCN.length > 1 ? '<p class="cai" style="margin:6px 0 0;font-size:12px">Chi nhánh khác: ' + x.dsCN.filter(function (c) { return c !== x.cn; }).map(function (c) { return '<button type="button" class="nho" data-xcn="' + c + '">' + c + '</button>'; }).join(' ') + '</p>' : '');
    o.innerHTML = h;
    [].forEach.call(o.querySelectorAll('[data-xn]'), function (b) { b.onclick = function () { XEM.ngay = +b.getAttribute('data-xn'); veXem(); }; });
    [].forEach.call(o.querySelectorAll('[data-mca]'), function (b) { b.onclick = function () { CHON.cn = x.cn; CHON.ngay = ng; CHON.ca = b.getAttribute('data-mca'); mo(); window.scrollTo(0, 0); }; });
    [].forEach.call(o.querySelectorAll('[data-xcn]'), function (b) { b.onclick = function () { XEM.cn = b.getAttribute('data-xcn'); veXem(); }; });
  }
  // 28/12 (Hào chọn): lệch quá mức cho phép → hỏi lần lượt 4 chỗ hay sai rồi mới ghi lý do. "Chưa rõ" vẫn gửi được, máy chủ báo quản lý ngay.
  var LY_LECH = ['Thối nhầm tiền', 'Khách dùng cọc', 'Hoàn tiền khách', 'Nhập sót', 'Ca trước lệch', 'Chưa rõ'];
  function duHoi(h) { return !!(h && h.dem && h.hoan && h.coc && h.pk && h.ly); }
  var DANG_MO = '<div class="the"><p class="cai">Đang mở chốt ca…</p></div>';
  function conThieu(v) { return [!v.nv.length && 'người trong ca', v.nhan === '' && 'nhận két', v.dtTM === '' && 'tiền mặt từ máy (không có thì gõ 0)', v.banGiao === '' && 'đếm thật cuối ca'].filter(Boolean); }
  // máy chủ trả bạn nào được giữ lại trong ca, bạn nào không giữ được (chưa Vào ca, hoặc vào ca ngoài lịch)
  function nhanOL(r) {
    r = r || {}; var g = r.oLai || [];
    return (g.length ? ' ' + g.join(', ') + ' vẫn trong ca, lúc về bấm Ra ca.' : '') + khongGiu(r);
  }
  // x: có khi gửi dồn nhiều ca, nhắc kèm tên ca và giữ tới khi gửi hết để câu báo sau không đè mất
  function khongGiu(r, x) { var k = (r && r.oLaiKhong) || []; return k.length ? ' Không giữ ' + k.join(', ') + ' lại trong ' + (x ? x.ca + ' ' + x.cn : 'ca') + ' được vì chưa Vào ca theo lịch. Nhắn quản lý cộng ở Thêm giờ công.' : ''; }
  function oLai(v) { return (v.oLai || []).filter(function (t) { return v.nv.indexOf(t) >= 0; }); }
  function thieu(v) { return conThieu(v).length > 0; }   // 30/12: tiền mặt từ máy cũng bắt buộc, bỏ trống thì không so được với số máy ghi
  function duGT(lechTo) { var t = String(V.giaiTrinh || '').trim(), h = V.hoi || {}; return lechTo ? duHoi(h) && (h.ly === 'Chưa rõ' || t.length >= 4) : t.length >= 8; }
  function ghepGT() {   // câu gửi đi (Sheets, tab Duyệt đọc thẳng câu này)
    var h = V.hoi || {}, t = String(V.giaiTrinh || '').trim();
    return h.ly + (t ? ': ' + t : '') + ' (đã đếm lại két, ' + (h.hoan === 'co' ? 'có' : 'không') + ' hoàn tiền, ' + (h.coc === 'co' ? 'có' : 'không có') + ' khách cọc, phụ kiện đủ)';
  }
  function tachGT(g) { var t = String(g.giaiTrinh || ''); return g.hoi && g.hoi.ly ? t.replace(/ \(đã đếm lại két,[^)]*\)$/, '').replace(g.hoi.ly, '').replace(/^: /, '') : t; }
  function dsHoan(d) { return d.chi.concat(d.chiNgoai || []).filter(function (c) { return c.hoan; }).map(function (c) { return c.id; }); }
  function daCoHoan(d) { return dsHoan(d).length; }
  // vừa thêm hoặc xoá khoản chi: số két trên màn còn là số cũ tới khi tải lại xong, chưa cho gửi chốt ca
  function chiDoi() { DOI_CHI++; mo(); }
  // thêm hoặc xoá khoản chi: từ lúc bấm tới lúc máy chủ trả lời cũng chưa cho gửi chốt ca
  function hongTruoc() { DOI_CHI++; A.bao('Có khoản chi hoặc hoàn gửi lúc nãy có thể chưa lưu. Xem lại danh sách khoản chi.'); }   // gửi hỏng sau khi đã đổi người hoặc đổi ca
  function goiChi(lenh, v, hong) {
    var luot = LUOT; DANG_CHI++;   // LUOT đổi = người khác đã đăng nhập: ô chi và câu báo trên màn không còn là của người gửi
    A.nv(lenh, v).then(function () {
      DANG_CHI--;   // cùng người: nút Lưu vẫn khoá tới khi vẽ lại, mở sớm thì chạm lần nữa ghi hai khoản
      if (luot !== LUOT) { if ($('ccChiLuu')) $('ccChiLuu').disabled = DANG_CHI > 0; } else if (lenh === 'chiThem' && $('ccChiF')) $('ccChiF').removeAttribute('data-k');
      chiDoi();
    },
      function (er) { DANG_CHI--; if ($('ccChiLuu')) $('ccChiLuu').disabled = DANG_CHI > 0; if (luot === LUOT) hong(er); else hongTruoc(); });
  }
  function hoanDo() {   // còn khoản hoàn chưa lưu thì chưa cho gửi chốt ca (gửi rồi nhân viên không sửa được nữa)
    if (HOAN && (HOAN.dang || HOAN.so || HOAN.may || HOAN.ly || HOAN.nd)) return 'Khoản hoàn chưa lưu. Bấm Lưu khoản hoàn, hoặc chạm + hoàn tiền khách lần nữa để bỏ.';
    if (DANG_HOAN) return 'Khoản hoàn đang lưu. Đợi vài giây rồi gửi.';   // cả khi người gửi khoản đó đã đăng xuất
    if (DANG_CHI) return 'Khoản chi đang lưu. Đợi vài giây rồi gửi.';
    if (DOI_CHI !== DA_TAI) { mo(); return 'Khoản chi vừa đổi, app đang tải lại số két. Xem lại số lệch rồi gửi.'; }
    if (LECH_TO && (V.hoi || {}).hoan === 'co' && !daCoHoan(D)) return 'Bạn chọn có hoàn tiền nhưng chưa ghi khoản nào. Ghi khoản hoàn rồi gửi, hoặc chọn Không.';
    return '';
  }
  // 01/01/2027: câu trả lời chỉ đúng với số đã đếm lúc đó. Sửa số đếm thì phải đếm lại và chọn lại lý do; số lệch đổi vì khoản chi, hoàn, phụ kiện thì chỉ chọn lại lý do
  function soiHoi(dem, lech) {
    var h = V.hoi || {}, cu = V.hoiSo || {}, doiDem = cu.dem !== dem, doi = (h.ly || doiDem && h.dem) && (doiDem || cu.lech !== lech);   // không rõ câu trả lời của số nào (nháp bản cũ) thì coi như đã đổi
    if (doi) { if (doiDem) delete h.dem; delete h.ly; }
    V.hoiSo = { dem: dem, lech: lech, doi: h.dem && h.ly ? '' : doi ? (cu.dem == null || cu.lech === '' && !doiDem ? 'khongRo' : 'so') : cu.doi || '' };   // khongRo: không biết câu trả lời của số nào thì không nói là số vừa đổi
  }
  function soDem(v) { return [n(v.nhan), v.dtTM === '' ? '' : n(v.dtTM), n(v.banGiao)].join('|'); }
  function soLech(bg, nhan, may, d) { return [bg, nhan, d.doiSoat && Math.abs(may) > (d.lechToiDa || 10000) ? may : 0].join('|'); }
  // phiếu đã gửi: số lệch lúc gửi. Phiếu bị sửa sau khi gửi (có khoản chi ghi thêm) thì không còn biết số lúc trả lời
  function hoiSoGhi(ghi, v, d) { var g = ghi.v; return { dem: soDem(v), lech: ghi.sua_luc || g.phaiCon == null ? '' : soLech(n(g.banGiao) - g.phaiCon, g.caTruoc == null ? 0 : n(g.nhan) - g.caTruoc, g.lechMay || 0, d) }; }
  // các ô tiền lúc vẽ: trên điện thoại, chạm Gửi ngay sau khi gõ thì nút chạy trước khi app tính lại
  function soO() { return JSON.stringify(['nhan', 'dtTM', 'pkTM', 'pkCK', 'ckDoi', 'ckTay', 'banGiao', 'chuLay'].map(function (k) { return V[k] === '' || V[k] == null ? '' : n(V[k]); })); }
  function veHoi(chu, coHoan) {
    var h = V.hoi || {}, nut = function (k, gt, t) { return '<button type="button" class="chip' + (h[k] === gt ? ' on' : '') + '" aria-pressed="' + (h[k] === gt) + '" data-hoi="' + k + '" data-gt="' + gt + '">' + t + '</button>'; };
    var d1 = function (t, nho, n1) { return '<div class="h1"><span>' + t + (nho ? '<small>' + nho + '</small>' : '') + '</span><div>' + n1 + '</div></div>'; };
    return '<div class="hoiL" id="ccHoiL"><b>' + chu + '. Kiểm lần lượt 4 chỗ này</b>' +
      (V.hoiSo && V.hoiSo.doi ? '<p class="doiSo" role="status">' + (V.hoiSo.doi === 'khongRo' ? 'Kiểm lại số lệch ở trên. ' : 'Số tiền vừa đổi. ') + (h.dem ? 'Chọn lại lý do.' : h.ly ? 'Đếm lại két rồi bấm Đã đếm lại.' : 'Đếm lại két rồi chọn lại lý do.') + '</p>' : '') +
      d1('Đếm lại két lần nữa', '', nut('dem', 'co', 'Đã đếm lại')) +
      d1('Có hoàn tiền mặt cho khách không?', h.hoan === 'co' && !coHoan ? 'Chưa thấy khoản hoàn nào. Ghi ở ô vừa mở phía trên thì két tự trừ.' : '', nut('hoan', 'khong', 'Không') + nut('hoan', 'co', 'Có')) +
      d1('Có khách đặt lịch dùng cọc không?', h.coc === 'co' ? 'Quên áp cọc thì máy thu dư đúng tiền cọc. Ghi rõ máy và giờ ở dưới.' : '', nut('coc', 'khong', 'Không') + nut('coc', 'co', 'Có')) +
      d1('Phụ kiện đã nhập đủ chưa?', '', nut('pk', 'co', 'Đủ') + nut('pk', 'khong', 'Còn thiếu')) +
      '<div class="lyL" role="group" aria-label="Lý do lệch">' + LY_LECH.map(function (l) { return nut('ly', l, l); }).join('') + '</div>' +
      '<label for="ccGT">' + (h.ly === 'Chưa rõ' ? 'Ghi thêm nếu có. Quản lý sẽ được báo ngay.' : 'Ghi rõ máy nào, lúc mấy giờ, bao nhiêu') + '</label><textarea id="ccGT" maxlength="280" rows="2" placeholder="Ví dụ: thối nhầm khách 50k lúc 16:40">' + e(V.giaiTrinh) + '</textarea></div>';
  }
  // 02/01 (Hào): thưởng doanh thu của ca, máy chủ tính theo số đã gửi (d.thuong). Chỉ hiện khi đạt mốc; chưa gửi hoặc không đạt thì để trống
  function trieu(x) { return String(Math.round(x / 1e4) / 100).replace('.', ',') + ' triệu'; }
  function theThuong(d) {
    var t = d.ghi && d.thuong; if (!t || !t.tien) return '';
    return '<div class="the thg" id="ccThuong"><b>Ca này đạt mốc ' + trieu(t.moc) + '</b><span>Mỗi bạn trong ca được thưởng <b>' + tien(t.tien) + 'đ</b></span><small>Tạm tính theo số đã gửi</small></div>';
  }
  // số trên màn khác phiếu đã lưu, tính cả đổi tiền, chủ lấy, người, việc
  function khacPhieu(v, g, d) {
    var ck = g.doiTD ? (v.ckTay === '' || v.ckTay == null ? (g.ckTay ? -1 : n(g.ckDoi)) : n(v.ckTay)) : n(v.ckDoi), viec = function (y) { y = boStory(y, d); return Object.keys(y).filter(function (k) { return y[k]; }).sort().map(function (k) { return k + y[k]; }).join(); };
    return kyNhe(v) !== kyNhe(g, true) || ck !== n(g.ckDoi) || d.ca === 'Ca 3' && n(v.chuLay) !== n(g.chuLay) || (v.nv || []).join() !== (g.nv || []).join() || viec(v.viec) !== viec(g.viec);
  }
  function veCho(d) {
    var x = choCua(d)[0], l = x && LOI[khoaNhap(x)];
    if (!x && V && V._dang && !d.ghi && !laCa(DANG_X) && !A.NV.chiXem) return '<div class="bao">Lần gửi trước chưa xong nên chốt ca này có thể chưa tới máy chủ. Xem lại rồi bấm Gửi chốt ca.</div>';
    if (!x) return V && V._gui && d.ghi && !d.khoa && khacPhieu(V, d.ghi.v, d) ? '<div class="bao">Số trên màn này chưa gửi, phiếu đã lưu vẫn là số trước. Xem lại rồi bấm Gửi chốt ca.</div>' : '';
    if (d.khoa && giuHo(x)) return '';
    return '<div class="bao">' + (choQL(x) ? 'Bản sửa của quản lý còn trên máy này. Quản lý đăng nhập lại thì app gửi.' : laKhac(x) ? 'Số của bạn chưa gửi vì phiếu đã được sửa ở nơi khác. Có mạng thì mở lại Chốt ca để xem số đã lưu.' : suaRoi(x) ? 'Số vừa sửa chưa gửi. App không tự gửi số cũ nữa. Xem lại' + (x._sua ? ' từng ô' : '') + ' rồi bấm Gửi chốt ca.' :
      l ? 'Chưa gửi được: ' + e(cauCho(l)) :
      'Chưa gửi được vì mất mạng, app tự gửi lại khi có mạng. Sửa số thì trả lời lại các câu app hỏi (nếu có) rồi bấm Gửi chốt ca để thay bản đang chờ.') + '</div>';
  }
  function ve2() {
    cssGon();
    var d = D, v = V, L = d.doiTien, tongChi = d.chi.reduce(function (t, c) { return t + c.so; }, 0), QL = !!A.NV.ql;
    var sbCK = d.cn2 && d.sb ? d.sb.ck || 0 : 0, tuDien = !!(d.ckTD && L), conLai = L ? (tuDien ? Math.max(0, L.t - sbCK) : L.t) : 0,   /* 17/12: CN2 – CK self-booth ở quầy (tab Self-booth) không phải đổi tiền */
      pkCK = n(v.pkCK), ckMay = Math.max(0, conLai - pkCK), suaTay = tuDien && sbCK > 0 && v.ckTay !== '' && v.ckTay != null,   /* 22/12: CN2 – tab Self-booth ghi dư CK thì số tự tính bị trừ về 0 → cho sửa tay, bắt buộc giải trình; máy chủ kiểm lại ở suaDoiTay (chot-ca.js) */
      sbDu = tuDien ? Math.max(0, sbCK - L.t) : 0, tranDoi = L ? Math.max(0, L.t - pkCK) : 0, quaTay = suaTay && n(v.ckTay) > tranDoi,
      ckDoi = tuDien ? (suaTay ? Math.min(n(v.ckTay), tranDoi) : ckMay) : n(v.ckDoi), quaPK = tuDien && pkCK > conLai, sbTM = d.cn2 && d.sb ? d.sb.tm || 0 : 0, quaTach = !tuDien && L && ckDoi + pkCK > conLai;
    var tmVao = n(v.dtTM) + (d.inThemTM || 0) + n(v.pkTM) + sbTM, phaiCon = n(v.nhan) + tmVao - ckDoi - tongChi;
    var chuaKet = v.banGiao === '' || v.dtTM === '';   // 30/12: đủ tiền máy và số đếm rồi mới so két
    var lechMay = d.doiSoat && v.dtTM !== '' ? n(v.dtTM) - (d.mayTM || 0) : 0, quaMay = Math.abs(lechMay) > (d.lechToiDa || 10000);
    var lechNhan = v.nhan !== '' && d.caTruoc != null && n(v.nhan) !== d.caTruoc, lechBG = !chuaKet && n(v.banGiao) !== phaiCon;
    var tol = d.lechToiDa || 10000, saiNhan = lechNhan ? n(v.nhan) - d.caTruoc : 0, saiBG = lechBG ? n(v.banGiao) - phaiCon : 0, lechTo = v.banGiao !== '' && v.nhan !== '' && (Math.abs(saiBG) > tol || Math.abs(saiNhan) > tol || quaMay); LECH_TO = lechTo;
    if (lechTo && !d.khoa) soiHoi(soDem(v), soLech(saiBG, saiNhan, lechMay, d));
    DA_VE = soO();
    var canGT = lechNhan || lechBG || quaMay || (suaTay && ckDoi !== ckMay), chuaDu = thieu(v), khoa = chuaDu || (canGT && !duGT(lechTo));
    var o = function (id, val, can) { return '<input id="' + id + '" inputmode="numeric" value="' + (val === '' ? '' : tien(val)) + '" placeholder="' + (can ? 'gõ số' : '0') + '">'; };   /* ô bắt buộc không để sẵn số 0 mờ, kẻo tưởng đã điền */
    var dong = function (dau, ten, phai, lop) { return '<div class="d' + (lop ? ' ' + lop : '') + '"><i>' + dau + '</i><div>' + ten + '</div>' + phai + '</div>'; };
    var so = function (x) { return '<div class="so">' + tien(x) + '</div>'; };
    var nut = function (ngay, ca) { var on = ngay === d.ngay && ca === d.ca; return '<button class="chip' + (on ? ' on' : '') + '" data-ngay="' + ngay + '" data-ca="' + ca + '">' + (ngay === d.hienTai.ngay ? '' : thu(ngay) + ' | ') + ca + '</button>'; };
    var hqua = new Date(Date.parse(d.hienTai.ngay + 'T00:00:00Z') - 864e5).toISOString().slice(0, 10);
    var dsCa = QL ? ['Ca 1', 'Ca 2', 'Ca 3'].map(function (c) { return nut(d.hienTai.ngay, c); }).join('') + nut(hqua, 'Ca 3')
      : (d.moCa && d.moCa.length > 1 ? d.moCa.map(function (x) { return '<button class="chip' + (x.ca === d.ca && x.ngay === d.ngay ? ' on' : '') + '" data-ngay="' + x.ngay + '" data-ca="' + x.ca + '" data-cn="' + x.cn + '">' + x.ca + '</button>'; }).join('') : '');
    var toiDa = d.cn2 ? 4 : 2, h = '<div class="cc2">';
    // đầu: ca · giờ · chi nhánh · ngày + người trong ca (người đầu = giữ két)
    // 08/12 (Hào): thẻ đầu gọn – Ca + giờ | chi nhánh (QL bấm đổi) ; ngày + trạng thái ; người trong ca. Chọn ca khác: bấm cột Ca trong bảng Xem lại.
    h += '<div class="the"><div class="dau2"><b>' + e(d.ca) + (d.gio ? ' <span>' + e(d.gio) + '</span>' : '') + '</b>' +
      (QL ? '<div class="cn3">' + ['CN1', 'CN2', 'CN3'].map(function (c) { return '<button type="button" data-cn2="' + c + '"' + (c === d.cn ? ' class="on"' : '') + '>' + c + '</button>'; }).join('') + '</div>' : '<span>' + e(d.cn) + '</span>') + '</div>' +
      '<div class="dau3">' + thu(d.ngay) + (d.ngay !== d.hienTai.ngay ? ' (hôm qua)' : '') + ' | ' + (d.ghi ? 'đã gửi ' + e(String(d.ghi.sua_luc || d.ghi.luc).slice(11, 16)) + ' | ' + e(d.ghi.sua_boi || d.ghi.ten) : 'chưa gửi, tự lưu nháp') + '</div>' +
      (!QL && d.moCa && d.moCa.length > 1 ? '<div class="nv2">' + d.moCa.map(function (x) { return '<button class="chip' + (x.ca === d.ca && x.ngay === d.ngay ? ' on' : '') + '" data-ngay="' + x.ngay + '" data-ca="' + x.ca + '" data-cn="' + x.cn + '">' + x.ca + '</button>'; }).join('') + '</div>' : '') +
      '<div class="nv2">' + v.nv.map(function (t, i) { return '<button type="button" class="chip on" data-bo="' + i + '">' + e(t) + (i === 0 ? ' | giữ két' : '') + (d.khoa ? '' : ' <span class="x">×</span>') + '</button>'; }).join('') +
      (v.nv.length < toiDa ? '<select id="ccThem"><option value="">+ Người</option>' + d.dsNV.filter(function (t) { return v.nv.indexOf(t) < 0; }).map(function (t) { return '<option>' + e(t) + '</option>'; }).join('') + '</select>' : '') + '</div>' +
      // 01/01/2027: gửi chốt ca là cả ca tự Ra ca, trừ bạn được chọn ở lại (bạn đó tự bấm Ra ca lúc về)
      (!d.ghi && !d.khoa && v.nv.length ? '<div class="ol"><span class="cai" id="olNhan">Ở lại làm thêm</span><div class="nv2" role="group" aria-labelledby="olNhan">' + v.nv.map(function (t) { var on = (v.oLai || []).indexOf(t) >= 0; return '<button type="button" class="chip' + (on ? ' on' : '') + '" aria-pressed="' + on + '" data-ol="' + e(t) + '">' + e(t) + '</button>'; }).join('') + '</div><p class="cai">' + (oLai(v).length ? e(oLai(v).join(', ')) + ' vẫn trong ca sau khi gửi, lúc về tự bấm Ra ca.' : 'Không ai ở lại thì bỏ qua. Gửi xong cả ca tự Ra ca.') + '</p></div>' : '') + '</div>';
    if (d.khoa) h += '<div class="bao ok">Đã gửi chốt ca. Cần sửa thì nhắn quản lý.</div>';
    h += theThuong(d);
    h += '<div id="ccCho">' + veCho(d) + '</div>';
    // TIỀN MẶT – KÉT
    h += '<div class="the"><h3>Tiền mặt | két</h3>' +
      dong('', 'Nhận két (đếm thật)<small>' + (d.caTruoc == null ? 'ca trước chưa có số' : 'ca trước để lại ' + tien(d.caTruoc) + (v.nhan === '' ? '' : lechNhan ? ' <b class="sai">≠</b>' : ' <b class="ok">' + MFIC('tick') + '</b>')) + ((d.chiNgoai || []).length ? '<br>đã trừ chi ngoài ca: ' + d.chiNgoai.map(function (c) { return e(c.khoan) + ' ' + tien(c.so) + ' (' + e(c.nguoi) + ')'; }).join(' | ') : '') + '</small>', o('ccNhan', v.nhan, 1)) +
      dong('+', 'Tiền mặt từ máy<small>' + (d.mayLuot || d.doiSoat ? 'máy ghi ' + tien(d.mayTM || 0) + ' (' + (d.mayLuot || 0) + ' lượt)' + (d.doiSoat && v.dtTM !== '' ? (quaMay ? ' <b class="sai">lệch ' + tien(lechMay) + '</b>' : ' <b class="ok">' + MFIC('tick') + '</b>') : '') : 'đếm hộp tiền máy') + '</small>', o('ccDT', v.dtTM, 1)) +
      (d.inThemLuot ? dong('+', 'In thêm tại quầy<small>app máy tự ghi, ' + d.inThemLuot + ' lần</small>', so(d.inThemTM || 0), 'auto') : '') +
      (d.cn2 ? dong('+', 'Self-booth tiền mặt<small>tự cộng từ Sheets</small>', so(sbTM), 'auto') : '') +
      dong('+', 'Phụ kiện tiền mặt', o('ccPkTM', v.pkTM)) +
      dong('−', 'Khách chuyển khoản đổi tiền<small>' + (suaTay ? 'sửa tay bên Chuyển khoản' : tuDien ? 'tự tính bên Chuyển khoản' : 'gõ bên Chuyển khoản') + '</small>', so(ckDoi), 'auto') +
      dong('−', 'Chi tiền mặt<small>' + (d.chi.length ? d.chi.map(function (c) { return e(c.khoan) + ' ' + tien(c.so) + (c.cuaToi || QL ? ' <button class="nho" data-xoachi="' + c.id + '">xoá</button>' : ''); }).join(' | ') + ' | ' : '') + '<button type="button" class="nho" id="ccChiMo">+ khoản chi</button>' + (d.dsMay ? ' <button type="button" class="nho" id="ccHoanMo">+ hoàn tiền khách</button>' : '') + '</small>', so(tongChi), 'auto') +
      '<form id="ccChiF" class="an"><label for="ccChiSo">Số tiền</label><input id="ccChiSo" inputmode="numeric" placeholder="0"><label for="ccChiK">Khoản mục</label><select id="ccChiK">' + d.khoan.map(function (k) { return '<option>' + e(k) + '</option>'; }).join('') + '</select>' +
      '<label for="ccChiND">Nội dung</label><input id="ccChiND" maxlength="200" placeholder="Ví dụ: 2 bình nước suối"><label for="ccChiAnh">Ảnh hoá đơn</label><input id="ccChiAnh" type="file" accept="image/*"><img id="ccChiXem" class="xem-anh an" alt="">' +
      '<button class="chinh" id="ccChiLuu">Lưu khoản chi</button><div class="bao" id="ccChiBao"></div></form>' +
      (d.dsMay ? '<form id="ccHoanF"' + (HOAN && !d.khoa ? '' : ' class="an"') + '><p class="cai" style="margin:6px 0">Chỉ ghi tiền mặt lấy từ két trả khách. Quản lý hoàn bằng chuyển khoản thì két không đổi, không ghi ở đây.</p>' +
        '<label for="ccHoanSo">Số tiền đã hoàn</label><input id="ccHoanSo" inputmode="numeric" placeholder="0" value="' + e(HOAN && HOAN.so || '') + '"><label for="ccHoanMay">Khách trả tiền ở máy nào</label><select id="ccHoanMay"><option value="">– chọn –</option>' + d.dsMay.concat(d.cn2 ? ['Quầy self-booth'] : [], ['Máy khác']).map(function (k) { return '<option' + (HOAN && HOAN.may === k ? ' selected' : '') + '>' + e(k) + '</option>'; }).join('') + '</select>' +
        '<label for="ccHoanLy">Lý do</label><select id="ccHoanLy"><option value="">– chọn –</option>' + (d.lyHoan || []).map(function (k) { return '<option' + (HOAN && HOAN.ly === k ? ' selected' : '') + '>' + e(k) + '</option>'; }).join('') + '</select><label for="ccHoanND">Ghi thêm</label><input id="ccHoanND" maxlength="100" placeholder="Ví dụ: khách trả lúc 19:20" value="' + e(HOAN && HOAN.nd || '') + '">' +
        '<button class="chinh" id="ccHoanLuu">' + (HOAN && HOAN.trung ? 'Vẫn lưu, đây là khoản khác' : 'Lưu khoản hoàn') + '</button><div class="bao" id="ccHoanBao" role="status">' + e(HOAN && HOAN.trung || '') + '</div></form>' : '') +
      dong('=', 'Két phải còn' + (chuaKet ? '<small style="font-weight:400">hiện sau khi đếm két</small>' : ''), chuaKet ? '<div class="so">–</div>' : so(phaiCon), 'tong')   /* 30/12: đếm trước, xem số sau, để không chép lại số của app */ +
      dong('', 'Đếm thật cuối ca', o('ccBG', v.banGiao, 1)) +
      '<div class="kq ' + (chuaKet ? '' : lechBG ? 'lech' : 'khop') + '"><span>' + (v.banGiao === '' ? 'Đếm két rồi gõ số thật' : chuaKet ? 'Gõ Tiền mặt từ máy, không có thì gõ 0' : lechBG ? 'Lệch ' + (n(v.banGiao) > phaiCon ? '+' : '') + tien(n(v.banGiao) - phaiCon) : 'Khớp két') + '</span><span>' + (chuaKet ? '' : lechBG ? lechTo ? 'xem bên dưới' : 'đếm lại, ghi giải trình' : MFIC('tick')) + '</span></div>' +
      (sbDu && !suaTay && v.banGiao !== '' && !lechBG ? '<div class="bao">Két khớp nhưng ô Khách chuyển khoản đổi tiền chưa đúng. Có đổi tiền cho khách thì xem ghi chú bên Chuyển khoản trước khi gửi.</div>' : '') +
      (d.ca === 'Ca 3' ? dong('', 'Chủ lấy (bỏ phong bì)<small>để lại ' + tien(n(v.banGiao) - n(v.chuLay)) + (n(v.banGiao) > d.ketGiu ? ' | <button type="button" class="nho" id="ccChuDien">điền ' + tien(n(v.banGiao) - d.ketGiu) + '</button>' : '') + '</small>', o('ccChu', v.chuLay)) : '') +
      (lechTo ? veHoi([saiBG ? 'Két lệch ' + (saiBG > 0 ? '+' : '') + tien(saiBG) : '', saiNhan ? 'nhận két lệch ' + (saiNhan > 0 ? '+' : '') + tien(saiNhan) : '', quaMay ? 'tiền máy lệch ' + (lechMay > 0 ? '+' : '') + tien(lechMay) : ''].filter(Boolean).join(', ').replace(/^./, function (c) { return c.toUpperCase(); }), daCoHoan(d)) : canGT ? '<label for="ccGT">Giải trình (bắt buộc khi ' + (suaTay && ckDoi !== ckMay ? 'lệch hoặc sửa tay' : 'lệch') + ')</label><textarea id="ccGT" maxlength="400" rows="2" placeholder="Ví dụ: thối nhầm khách 50k lúc 16:40">' + e(v.giaiTrinh) + '</textarea>' : '') + '</div>';
    // CHUYỂN KHOẢN – Lark
    h += '<div class="the"><h3>Chuyển khoản | Lark<span>' + (L ? tien(L.tong) + ' | ' + L.n + ' khoản' : '') + '</span></h3>' +
      (L ? ((tuDien || L.mayN) ? dong('', 'Chuyển khoản trên máy<small>' + L.mayN + ' khoản mã PTB, app tự cộng</small>', so(L.may), 'auto') : '') +
        (L.cocN ? dong('', 'Cọc đặt lịch<small>' + L.cocN + ' khoản, tự vào đơn đặt lịch</small>', so(L.coc), 'auto') : '') +
        dong('', 'Khoản cần tách' + (L.ds.length ? L.ds.map(function (x) { return '<small class="ck3"><span>' + (x.gio || '') + '</span><b>' + tien(x.tien) + '</b><span>' + (x.caNhan ? 'cá nhân' : '') + '</span></small>'; }).join('') : '<small>không có</small>'), so(sbCK && tuDien ? L.t : conLai), 'tong the3') +
        (sbCK && tuDien ? dong('−', 'Self-booth chuyển khoản<small>theo tab Self-booth (mới)</small>', so(sbCK), 'auto') : '') +
        (sbDu ? '<div class="bao">Self-booth ghi chuyển khoản nhiều hơn tiền về ' + tien(sbDu) + (suaTay ? '.' : ' nên ô đổi tiền ra 0. Số này chưa đúng, khoan gửi.') + '<span style="display:block;color:var(--phu)">1. Mở tab Self-booth (mới), tìm khách đã cọc mà cột chuyển khoản ghi cả tiền cọc. Chỉ để lại phần thu thêm.<br>2. Khách trả tiền mặt thì chuyển số sang cột tiền mặt.<br>3. Chờ khoảng 10 phút rồi mở lại Chốt ca.' + (suaTay ? '' : '<br>Chưa tìm ra dòng sai thì bấm "sửa" bên dưới, gõ số tiền mặt đã đưa khách và ghi giải trình.') + ' <button type="button" class="nho" id="ccHoi">Hỏi trợ lý</button></span></div>' : '') +
        (tuDien ? dong('', 'Phụ kiện chuyển khoản', o('ccPkCK', v.pkCK), 'con') +
          (suaTay ? dong('', 'Khách chuyển khoản đổi tiền<small>sửa tay, máy tính ' + tien(ckMay) + ' <button type="button" class="nho" id="ccTayBo">dùng số máy</button></small>', o('ccTay', v.ckTay), 'con')
            : dong('', 'Khách chuyển khoản đổi tiền<small>' + (sbCK ? 'phải bằng tiền mặt đã lấy từ két đưa khách' : 'còn lại, trừ vào két') + (sbCK ? ' <button type="button" class="nho" id="ccTayMo">sửa</button>' : '') + '</small>', '<div class="so' + (quaPK ? ' sai' : '') + '">' + tien(ckDoi) + '</div>', 'con auto')) +
          (quaTay ? '<div class="bao">Số đổi tiền lớn hơn phần cần tách. App chỉ tính ' + tien(tranDoi) + '.</div>' : '') +
          (quaPK ? '<div class="bao">Phụ kiện chuyển khoản lớn hơn phần cần tách. Kiểm lại.</div>' : '')
          // 08/12 (Hào): chi nhánh còn máy Bella/Unibooth – CK máy chưa có mã PTB nên nhân viên tự tách đổi tiền + phụ kiện, phần còn lại là CK máy chụp
          : dong('', 'Khách chuyển khoản đổi tiền<small>trừ vào két</small>', o('ccCK', v.ckDoi), 'con') +
          dong('', 'Phụ kiện chuyển khoản', o('ccPkCK', v.pkCK), 'con') +
          dong('', 'Còn lại của máy chụp<small>tự tính</small>', '<div class="so' + (quaTach ? ' sai' : '') + '">' + tien(Math.max(0, conLai - ckDoi - pkCK)) + '</div>', 'con auto') +
          (quaTach ? '<div class="bao">Đổi tiền và phụ kiện cộng lại lớn hơn phần cần tách. Kiểm lại.</div>' : '')) +
        (!tuDien && d.cn2 && d.sb && d.sb.ck ? '<p class="cai" style="margin:4px 0 0;font-size:12px">Self-booth chuyển khoản (Sheets): ' + tien(d.sb.ck) + '</p>' : '') +
        '<div class="kq khop"><span>Xuất ' + L.hdN + ' hoá đơn</span><span>' + tien(L.hd) + '</span></div>' +
        (L.hdMG && L.hdMG.length ? '<div class="mg">' + L.hdMG.map(function (x) { return '<div><span>' + tien(x[0]) + '</span><b>× ' + x[1] + '</b></div>'; }).join('') + '</div>' : '') +
        (L.caNhan ? '<p class="cai" style="margin:4px 0 0;font-size:12px">' + tien(L.caNhan) + ' vào tài khoản cá nhân, không xuất hoá đơn.</p>' : '')
        : '<p class="cai" style="margin:0 0 6px">Chưa lấy được tin Lark. Gõ tay khách chuyển khoản đổi tiền và phụ kiện chuyển khoản.</p>' + dong('', 'Khách chuyển khoản đổi tiền<small>trừ vào két</small>', o('ccCK', v.ckDoi)) + dong('', 'Phụ kiện chuyển khoản', o('ccPkCK', v.pkCK)) +
          (d.ckBooth ? dong('', 'Chuyển khoản trên máy<small>' + d.ckBoothLuot + ' lượt</small>', so(d.ckBooth), 'auto') : '') +
          (d.cn2 && d.sb && d.sb.ck ? dong('', 'Self-booth chuyển khoản<small>Sheets</small>', so(d.sb.ck), 'auto') : '')) + '</div>';
    // việc trong ca – gọn
    // 08/12 (Hào): việc trong ca ghi đủ – mỗi mục 1 dòng, kèm mô tả từng việc
    if (d.viec.length) h += '<div class="the"><h3>Việc trong ca</h3><div class="viec2">' + d.viec.map(function (x) {
      var val = (v.viec || {})[x.c], mo = x.mo ? '<small>' + String(x.mo).split(/\s*[·|]\s*/).map(e).join('<br>') + '</small>' : '';
      // 15/12 (Hào duyệt): ảnh khách máy tự điền từ thẻ đồng ý trên album – không chọn tay, không gửi ảnh vào Zalo
      if (x.tu === 'story') { var t = x.st || {}, vang = t.album > 0 && !t.dongY && !t.khong;
        return '<label class="ds"><b>Ảnh story</b><small>Mời khách bấm "Đồng ý" cuối album. Không cần gửi ảnh khách vào Zalo.</small>' +
          '<span class="ccTu' + (vang ? ' canh' : '') + '"><span>' + (t.album ? t.album + ' album | ' + t.dongY + ' đồng ý | ' + t.khong + ' không | ' + t.chua + ' chưa trả lời' : 'Chưa có album nào trong ca') + '</span><i>Máy tự điền, không cần chọn</i></span></label>'; }
      return x.loai === 'ds' ? '<label class="ds"><b>' + e(cauThuong(x.ten)) + '</b>' + mo + '<select data-viec="' + x.c + '"><option value="">– chọn –</option>' + x.ds.map(function (t) { return '<option' + (val === t ? ' selected' : '') + '>' + e(t) + '</option>'; }).join('') + '</select></label>'
        : '<label><input type="checkbox" data-viec="' + x.c + '"' + (val ? ' checked' : '') + '><span><b>' + e(cauThuong(x.ten)) + '</b>' + mo + '</span></label>';
    }).join('') + '</div></div>';
    h += '<div class="gui"><button class="chinh" id="ccGui"' + (khoa ? ' disabled' : '') + '>' + (d.ghi ? 'Gửi lại chốt ca' : 'Gửi chốt ca') + '</button><p class="cai" style="text-align:center;margin:4px 0 0;font-size:12px">' + (chuaDu ? 'Còn thiếu: ' + conThieu(v).join(', ') + '.' : canGT && khoa ? (lechNhan || lechBG || quaMay ? 'Còn lệch. ' : 'Đã sửa tay số đổi tiền. ') + (lechTo ? 'Trả lời đủ 4 câu và chọn lý do để gửi.' : 'Ghi giải trình để gửi.') : 'Gửi xong app ghi vào Sheets chi nhánh.') + '</p></div></div>';
    h += '<div class="the xem2" id="ccXemO"></div>';
    var tab = $('tabChot'), y = window.scrollY, dang = document.activeElement && document.activeElement.id;
    if (d.khoa) h = h.replace(/<div class="gui">[\s\S]*?<\/div><div class="the xem2"/, '<div class="the xem2"');
    tab.innerHTML = h; window.scrollTo(0, y); veXem();
    if (d.khoa) { [].forEach.call(tab.querySelectorAll('.cc2 input, .cc2 textarea, .cc2 select:not(#ccCN), [data-bo], #ccChiMo, #ccHoanMo, [data-hoi], [data-xoachi], #ccChuDien'), function (x) { x.disabled = true; if (x.id === 'ccChiMo' || x.id === 'ccHoanMo') x.classList.add('an'); }); }
    if (dang && $(dang)) { var el = $(dang); el.focus(); if (el.setSelectionRange && el.type !== 'file') try { var Ln = el.value.length; el.setSelectionRange(Ln, Ln); } catch (er) { } }
    gan();
  }
  function khoaHoan(k) { [].forEach.call($('ccHoanF').elements, function (x) { x.disabled = k; }); if ($('ccHoanMo')) $('ccHoanMo').disabled = k; }
  // vẽ lại cả tab thì ô Khoản chi đang gõ dở (và ảnh hoá đơn) phải còn nguyên
  function chiNhap() { var f = $('ccChiF'); if (!f || !KEY || f.getAttribute('data-k') !== KEY) { ANH = ''; ANH_LAN++; return null; } return { mo: !f.classList.contains('an'), so: $('ccChiSo').value, k: $('ccChiK').value, nd: $('ccChiND').value, bao: $('ccChiBao').textContent }; }
  function chiLai(c) {
    var f = $('ccChiF'); if (!f) return; f.setAttribute('data-k', KEY); if (!c || D.khoa) return;
    f.classList.toggle('an', !c.mo); $('ccChiSo').value = c.so; if (c.k) $('ccChiK').value = c.k; $('ccChiND').value = c.nd; $('ccChiBao').textContent = c.bao; $('ccChiLuu').disabled = DANG_CHI > 0;
    if (ANH) { $('ccChiXem').src = ANH; $('ccChiXem').classList.remove('an'); }
  }
  function ve() { ve1(); khoaO(); }
  function ve1() { if (D && !D.khoa && V && V.hoi && V.hoi.hoan === 'khong' && daCoHoan(D)) V.hoi.hoan = 'co'; var c = chiNhap(); ve2(); chiLai(c); }   // ca đã có khoản hoàn thì câu trả lời phải là Có   // 08/12 (Hào): mọi chi nhánh dùng Chốt ca gọn (2 thẻ Tiền mặt / Chuyển khoản)
  function gan() {
    var so = { ccNhan: 'nhan', ccDT: 'dtTM', ccPkTM: 'pkTM', ccPkCK: 'pkCK', ccCK: 'ckDoi', ccTay: 'ckTay', ccBG: 'banGiao', ccChu: 'chuLay' };
    Object.keys(so).forEach(function (id) {
      var el = $(id); if (!el) return;
      el.oninput = function () { var x = soCua(el.value); el.value = x === '' ? '' : tien(x); V[so[id]] = x; luuNhap(); };
      el.onchange = function () { setTimeout(ve, 0); };
    });
    if ($('ccTayMo')) $('ccTayMo').onclick = function () { if (chanSua()) return; V.ckTay = 0; luuNhap(); ve(); if ($('ccTay')) { $('ccTay').focus(); $('ccTay').select(); } };
    if ($('ccHoi')) $('ccHoi').onclick = function () { window.chonTabNV('tabHoiDap'); };
    if ($('ccTayBo')) $('ccTayBo').onclick = function () { if (chanSua()) return; V.ckTay = ''; luuNhap(); ve(); };
    if ($('ccGT')) $('ccGT').oninput = function () { V.giaiTrinh = this.value; luuNhap(); var b = $('ccGui'); if (b) b.disabled = thieu(V) || !duGT(LECH_TO); };
    [].forEach.call(document.querySelectorAll('[data-hoi]'), function (b) { b.onclick = function () {
      if (chanSua()) return;
      var k = b.getAttribute('data-hoi'), gt = b.getAttribute('data-gt');
      if (soO() !== DA_VE) {   // điện thoại: vừa gõ số xong chạm luôn câu trả lời thì tính lại trước rồi mới nhận. Riêng lý do: số lệch đổi thì phải thấy số mới rồi mới chọn
        var so1 = function () { var s = V.hoiSo || {}; return s.dem + '/' + s.lech; }, cu = so1(); ve(); if (!LECH_TO) return;
        if (k === 'ly' && so1() !== cu) { A.bao('Số tiền vừa đổi. Xem lại số lệch rồi chọn lý do.'); return; }
      }
      V.hoi = V.hoi || {};
      if (k === 'pk' && gt === 'khong') { delete V.hoi.pk; luuNhap(); ve(); $('ccPkTM').focus(); $('ccPkTM').scrollIntoView({ block: 'center' }); return; }
      if (k === 'hoan' && gt === 'khong' && daCoHoan(D)) { A.bao('Ca này đã ghi khoản hoàn. Ghi nhầm thì bấm xoá ở dòng Chi tiền mặt.'); return; }
      V.hoi[k] = gt; luuNhap();
      if (k === 'hoan' && gt === 'khong' && !(HOAN && HOAN.dang)) HOAN = null;
      if (k === 'hoan' && gt === 'co' && $('ccHoanF') && !daCoHoan(D)) {   // tải lại trước: máy booth có thể vừa tự ghi khoản này
        HOAN = HOAN || {}; ve(); $('ccHoanF').scrollIntoView({ block: 'center' });
        mo(function () { if (daCoHoan(D) && HOAN && !(HOAN.dang || HOAN.so || HOAN.may || HOAN.ly || HOAN.nd)) { var c = D.chi.concat(D.chiNgoai || []).filter(function (x) { return x.hoan; })[0]; HOAN = null; ve(); A.bao('Ca này đã có khoản ' + c.khoan + ' ' + tien(c.so) + 'đ, két đã trừ. Hoàn khoản khác thì chạm + hoàn tiền khách.', true); } }); return;
      }
      ve();
    }; });
    [].forEach.call(document.querySelectorAll('[data-viec]'), function (el) { el.onchange = function () {
      var k = el.getAttribute('data-viec'); if (chanSua()) { if (el.type === 'checkbox') el.checked = !!V.viec[k]; else el.value = V.viec[k] || ''; return; }
      V.viec[k] = el.type === 'checkbox' ? el.checked : el.value;
      var h = hop(), x = h.filter(laCa)[0]; if (x && x.v && !A.NV.chiXem) { x.v.viec = boStory(V.viec, D); if (!ghi('mfcc_hop', h)) A.bao('Máy hết chỗ nhớ nên việc vừa tick chưa vào bản chờ gửi. Bấm Gửi chốt ca để gửi lại.'); }   // tick thêm việc lúc chờ mạng: bản chờ gửi đổi theo, không bắt gửi lại
      luuNhap(false);
    }; });
    [].forEach.call(document.querySelectorAll('[data-bo]'), function (b) { b.onclick = function () { var i = +b.getAttribute('data-bo'); doiNguoi(V.nv.filter(function (t, j) { return j !== i; }), oLai(V)); }; });
    [].forEach.call(document.querySelectorAll('[data-ol]'), function (b) { b.onclick = function () { var t = b.getAttribute('data-ol'), ds = oLai(V); doiNguoi(V.nv, ds.indexOf(t) < 0 ? ds.concat(t) : ds.filter(function (x) { return x !== t; })); }; });
    if ($('ccThem')) $('ccThem').onchange = function () { if (this.value && !doiNguoi(V.nv.concat(this.value), oLai(V))) this.value = ''; };
    [].forEach.call(document.querySelectorAll('#tabChot [data-ca]'), function (b) { b.onclick = function () { CHON.ngay = b.getAttribute('data-ngay'); CHON.ca = b.getAttribute('data-ca'); if (b.getAttribute('data-cn')) CHON.cn = b.getAttribute('data-cn'); mo(); }; });
    if ($('ccCN')) $('ccCN').onchange = function () { CHON.cn = this.value; mo(); };
    [].forEach.call(document.querySelectorAll('#tabChot [data-cn2]'), function (b) { b.onclick = function () { CHON.cn = b.getAttribute('data-cn2'); mo(); }; });
    if ($('ccChuDien')) $('ccChuDien').onclick = function () { if (chanSua()) return; V.chuLay = n(V.banGiao) - D.ketGiu; luuNhap(); ve(); };
    $('ccChiMo').onclick = function () { $('ccChiF').classList.toggle('an'); };
    if ($('ccHoanMo')) $('ccHoanMo').onclick = function () { if (HOAN && HOAN.dang) return; HOAN = HOAN ? null : {}; ve(); };
    if ($('ccHoanF')) {
      $('ccHoanSo').oninput = function () { var x = soCua(this.value); this.value = x === '' ? '' : tien(x); };
      $('ccHoanF').oninput = $('ccHoanF').onchange = function () {   // giữ nháp: chạm câu hỏi khác hay sửa ô tiền thì app vẽ lại
        if (!HOAN) return; var cu = HOAN;
        HOAN = { so: $('ccHoanSo').value, may: $('ccHoanMay').value, ly: $('ccHoanLy').value, nd: $('ccHoanND').value, trung: cu.trung, trungId: cu.trungId };
        if (cu.trung && (cu.so !== HOAN.so || cu.may !== HOAN.may)) { HOAN.trung = ''; $('ccHoanLuu').textContent = 'Lưu khoản hoàn'; $('ccHoanBao').textContent = ''; }
      };
      $('ccHoanF').onsubmit = function (ev) {
        ev.preventDefault(); if (HOAN && HOAN.dang) return;
        var truoc = dsHoan(D), h = HOAN = HOAN || {}; h.dang = true; khoaHoan(true); $('ccHoanBao').textContent = 'Đang lưu…';   // khoá ô tới khi máy chủ trả lời: câu trả lời chỉ nói về đúng khoản này
        DANG_HOAN++; A.nv('hoanThem', { cn: D.cn, ngay: D.ngay, ca: D.ca, so: soCua(h.so), may: h.may || '', ly: h.ly || '', nd: h.nd || '', chac: h.trung ? h.trungId : 0 }).then(function (r) {
          DANG_HOAN--; if (HOAN !== h) { DOI_CHI++; return; }   // đã sang ca khác hoặc người khác đăng nhập: lần gửi tới phải tải lại số két trước
          if (!r || !r.trung) { HOAN = null; chiDoi(); return; }
          // có rồi (máy booth hoặc bạn khác vừa ghi): tải lại số mới trước, hết lệch thì thôi, đừng mời ghi thêm
          h.dang = false;   // tải lại mà mất mạng thì ô vẫn mở ra, còn nguyên chữ đã gõ
          mo(function () {
            if (HOAN !== h) return;
            if (r.id && dsHoan(D).indexOf(r.id) >= 0 && truoc.indexOf(r.id) < 0) { HOAN = null; ve(); A.bao('Khoản này đã ghi lúc ' + r.gio + ', két đã trừ.', true); return; }
            HOAN.trungId = r.id || 0;   // xác nhận đúng khoản này: có khoản mới hơn (kể cả khoản vừa lưu mà mất mạng) thì máy chủ hỏi lại
            HOAN.trung = 'Đã có khoản hoàn cùng số tiền ở máy này lúc ' + r.gio + ' (' + r.nguoi + (r.ca && r.ca !== D.ca ? ', tính vào ' + r.ca : '') + '). Hoàn trên máy booth thì máy tự ghi, không cần ghi lại.'; ve();
          });
        }, function (er) { DANG_HOAN--; if (HOAN !== h) { hongTruoc(); return; } h.dang = false; khoaHoan(false); $('ccHoanBao').textContent = mangLoi(er) ? 'Mất mạng. Khoản hoàn cần mạng để lưu, thử lại sau.' : er.message; });
      };
      if (HOAN && HOAN.dang) { khoaHoan(true); $('ccHoanBao').textContent = 'Đang lưu…'; }
    }
    $('ccChiAnh').onchange = function () {
      var f = this.files && this.files[0], lan = ++ANH_LAN; ANH = ''; $('ccChiXem').classList.add('an'); if (!f) return;
      var img = new Image(), u = URL.createObjectURL(f);
      img.onload = function () { if (lan !== ANH_LAN) return;   /* đã đổi ảnh hoặc sang ca khác */ var k = Math.min(1, 1280 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); ANH = c.toDataURL('image/jpeg', 0.8); $('ccChiXem').src = ANH; $('ccChiXem').classList.remove('an'); URL.revokeObjectURL(u); };
      img.src = u;
    };
    $('ccChiSo').oninput = function () { var x = soCua(this.value); this.value = x === '' ? '' : tien(x); };
    $('ccChiF').onsubmit = function (ev) {
      ev.preventDefault(); if (DANG_CHI || D.khoa) return; $('ccChiLuu').disabled = true; $('ccChiBao').textContent = 'Đang lưu…';
      goiChi('chiThem', { cn: D.cn, ngay: D.ngay, ca: D.ca, so: soCua($('ccChiSo').value), khoan: $('ccChiK').value, nd: $('ccChiND').value, anh: ANH },
        function (er) { $('ccChiBao').textContent = mangLoi(er) ? 'Mất mạng. Khoản chi cần mạng để lưu ảnh, thử lại sau.' : er.message; $('ccChiLuu').disabled = false; });
    };
    [].forEach.call(document.querySelectorAll('[data-xoachi]'), function (b) { b.onclick = function () { window.hai(b, 'Xoá?', function () { b.disabled = true; goiChi('chiXoa', { cn: D.cn, ngay: D.ngay, ca: D.ca, id: +b.getAttribute('data-xoachi') }, function (er) { A.bao(er.message); b.disabled = false; }); }); }; });
    if ($('ccGui')) $('ccGui').onclick = function () {
      if (dangGui()) { A.bao('Đang gửi chốt ca, chờ gửi xong rồi bấm lại. Lâu quá thì đóng app mở lại.'); return; }   // bản chờ đang được gửi: gửi thêm bản nữa thì số cũ có thể tới trước
      if (soO() !== DA_VE) { ve(); A.bao('Số tiền vừa đổi, app đã tính lại. Xem lại số lệch rồi gửi.'); return; }
      var con = hoanDo(); if (con) { A.bao(con); if ($('ccHoanF')) $(HOAN ? 'ccHoanF' : 'ccHoanMo').scrollIntoView({ block: 'center' }); return; }
      var b = this, x = { cn: D.cn, ngay: D.ngay, ca: D.ca, v: { nv: V.nv, nhan: V.nhan, dtTM: V.dtTM, pkTM: V.pkTM, pkCK: V.pkCK, ckDoi: V.ckDoi, ckTay: D.cn2 && V.ckTay != null ? V.ckTay : '', banGiao: V.banGiao, chuLay: V.chuLay, giaiTrinh: LECH_TO ? ghepGT() : V.giaiTrinh, viec: boStory(V.viec, D) } };
      if (!D.ghi && oLai(V).length) x.oLai = oLai(V);
      if (LECH_TO) x.v.hoi = Object.assign({}, V.hoi);   // chép riêng: mất mạng thì hộp chờ gửi đúng bản đã xác nhận
      if (b.getAttribute('data-chac') !== '1') { window.hai(b, 'Bấm lần nữa để gửi. Bàn giao ' + tien(n(V.banGiao)), function () { b.click(); }); return; }
      clearTimeout(b._t); b.removeAttribute('data-chac'); b.classList.remove('chac'); b.disabled = true; b.textContent = 'Đang gửi…'; 
      if (x.v.ckTay !== '') x.v.ckTay = V.ckTay = D.ckTD && D.doiTien && D.sb && D.sb.ck > 0 ? Math.min(n(V.ckTay), Math.max(0, D.doiTien.t - n(V.pkCK))) : '';   // gửi đúng số máy chủ sẽ lưu: có mức trần, không tự tính thì lấy ô đổi tiền
      DA_VE = soO();
      if (V._goc === undefined && !D.ghi) V._goc = '';   // nháp của bản app cũ, từ đây tính như nháp mới
      x._goc = V._goc; x._hoiSo = V.hoiSo; if (A.NV.ql) x._ql = 1; x._ai = A.NV.email; x._gui = V._gui = themGui(V._gui, x); V._dang = 1; DANG_X = x; if (!A.NV.ql) delete V._ql; luuNhap(false); var nvViec = function (v) { return A.NV.ql ? JSON.stringify([v.nv, v.viec]) : ''; }, nv0 = nvViec(V), cho = cungCa(x).concat(JSON.stringify(x));
      if (cho.length > 1 && !A.NV.chiXem && choGui(x) && $('ccCho')) $('ccCho').innerHTML = '';   // thay bản chờ cũ bằng bản này trước khi gửi: đang gửi mà đóng app thì lúc mở lại không tự gửi số cũ
      gui(x).then(function (r) { boHop(cho);   /* bản chờ cũ của ca này hết dùng, gửi nữa là đè số mới */ var k = khoaNhap(x), nh = !NHAP_RAM[k] && ls(k), them = donNhap(x, !!nh && (khacSo(nh, x) || nvViec(nh) !== nv0));   /* cửa sổ khác vừa sửa nháp này */ HET_CHO = false; XEM.d = null; A.bao('Đã gửi chốt ca ' + x.ca + (laCa(x) ? '' : ' ' + x.cn) + (r.lech ? ' (lệch ' + tien(r.lech) + ', đã ghi giải trình)' : ' – KHỚP') + '.' + nhanOL(r) + them, true); if (A.sauGui) A.sauGui(); if (laCa(x)) { mo(); window.scrollTo(0, 0); } },   // đã sang ca khác thì để yên màn đang gõ
        function (er) {
          if (mangLoi(er) && !A.NV.chiXem) {   // cửa sổ khác của app vừa đổi bản chờ thì giữ bản đó
            if (cungCa(x).some(function (t) { return cho.indexOf(t) < 0; })) { boDang(x); A.bao('Lần gửi trước bị mất mạng. App vẫn giữ bản mới nhất và tự gửi khi có mạng.'); ve(); return; }
            var giu = choGui(x); if (giu) boDang(x);
            A.bao(!giu ? 'Mất mạng và máy hết chỗ nhớ nên app chưa giữ được. Giữ nguyên màn hình này, có mạng thì bấm Gửi lại.' : (er.name === 'Error' ? 'Mất mạng.' : 'Mất mạng giữa chừng.') + ' App đã giữ chốt ca trong máy và tự gửi khi có mạng.'); ve(); }
          else { boDang(x); if (!A.NV.chiXem && !loiTam(er)) { boHop(cho); traNhap(x); } veDai(x);   // máy chủ không nhận: bỏ cả bản chờ cũ lẫn bản này, số mới còn trong nháp
            if (!laCa(x)) { A.bao('Chưa gửi được chốt ca ' + x.ca + ' ' + x.cn + ': ' + er.message); return; }
            A.bao(er.message); b.disabled = false; b.textContent = 'Gửi chốt ca'; if (er.khac || /lệch|khoản chi/i.test(er.message)) mo(); }   // máy booth vừa ghi khoản hoàn: tải lại để thấy số két mới
        });
    };
  }
  function mo(sau) {
    var tab = $('tabChot'); if (!A || !A.NV) return;
    var cn = CHON.cn || (A.NV.ql ? (A.NV.dangCa && A.NV.dangCa.cn) || (A.NV.qlCN || [])[0] || 'CN1' : '');
    var kc = 'mfcc_mo|' + cn + '|' + CHON.ngay + '|' + CHON.ca;
    var dung = function (d, cu) {   // cu = số đã lưu trong máy, có thể cũ hơn phiếu thật: không dựa vào nó để bỏ nháp
      if (cu && d.ghi && !A.NV.ql) d.khoa = true;   // bản lưu màn của quản lý trên máy chung ghi ca chưa khoá
      if (d.khongCo) {   // chưa tới ca nào của mình theo lịch
        D = null;
        tab.innerHTML = '<h1 style="margin:4px 0 10px">Chốt ca</h1><div class="the"><h2>Chưa tới ca của bạn</h2>' +
          (d.sap.length ? '<p class="cai" style="margin:0 0 8px">Chốt ca mở từ 30 phút trước giờ ca:</p>' + d.sap.map(function (x) { return '<p class="dau-ca-cn" style="margin:6px 0">' + e(x.ca) + ' | ' + e(x.gio) + ' | ' + e(x.cn) + '</p><p class="cai" style="margin:0">' + thuDai(x.ngay) + (x.tenCN ? ' – ' + e(x.tenCN) : '') + '</p>'; }).join('')
            : '<p class="cai">Hôm nay bạn không có tên trong lịch xếp ca.</p>') +
          '<p class="cai" style="margin:12px 0 0">Làm thay / xoay gấp ca không có tên? Gửi yêu cầu cho quản lý duyệt. Duyệt xong mới chốt ca được.</p>' +
          '<button class="phu" id="ccXinDoi" style="margin-top:10px">Xin đổi ca / xoay gấp</button></div>';
        tab.insertAdjacentHTML('beforeend', '<div class="the xem2" id="ccXemO"></div>'); cssGon(); veXem();
        $('ccXinDoi').onclick = function () { if (window.MoXinDoi) window.MoXinDoi(); };
        return;
      }
      D = d; CHON.cn = d.cn; var key = 'mfcc|' + d.cn + '|' + d.ngay + '|' + d.ca; if (key !== KEY) HOAN = null; KEY = key;
      var nhap = docNhap(KEY), g = d.ghi && d.ghi.v;
      // 08/12 (Hào): quản lý không chấm công ca này thì không tự thành người giữ két – lấy người đang chấm công
      // 07/12 bản ck2: bản cũ ô CK đã gồm CK máy booth → trừ ra khi mở lại
      var boCK = function (x, ck) { return x === '' || x == null ? '' : Math.max(0, n(x) - (ck || 0)); };
      var boNhap = '', cho = choCua(d)[0];
      if (g && d.khoa) { if (giuHo(nhap) || nhap && nhap._goc === undefined) nhap = null; if (giuHo(cho)) cho = null; }   // chỉ hiện phiếu đã lưu, để nguyên phần của quản lý. Nháp của bản app cũ không biết của ai thì cũng để nguyên
      var boCho = function () { if (!choCua(d).some(giuHo)) { boHop(cungCa(d)); delete KHAC[KEY]; } };
      if (cho && !cu && g && !nhap && (laKhac(cho) || d.khoa)) { boCho(); cho = null; }
      if (nhap && g && !(dangGui() && laCa(DANG_X))) {   // phiếu đã gửi hoặc sửa từ máy khác sau khi gõ nháp này: số đã lưu là đúng, nháp cũ không được đè
        if (!d.khoa && !cu && nhap._goc === undefined) nhap._goc = nhap._luc > Date.parse(String(d.ghi.sua_luc || d.ghi.luc).replace(' ', 'T') + '+07:00') ? kyDu(g) : null;   // nháp của bản app cũ: chỉ biết giờ gõ
        if (d.khoa || !cu && phieuKhac(g, nhap, d)) {
          if (!cu && kyNhe(nhap) !== kyNhe(g, true)) boNhap = d.khoa ? 'Ca này đã gửi chốt ca. App hiện số đã gửi, bỏ số gõ dở trên máy này.' : 'Chốt ca này đã được gửi hoặc sửa ở nơi khác. App hiện số đã lưu, bỏ số gõ dở trên máy này.';
          nhap = null; if (!cu) { xoaNhap(KEY); boCho(); } cho = null;
        } else if (!cu) {   // phiếu chính máy này gửi, lúc đó chưa nhận được trả lời
          if (cho && nhap._goc !== kyDu(g) && cuaMay(g, themGui([], cho), d)) { boHop(cungCa(d)); cho = null; }
          nhap._goc = kyDu(g); delete nhap._dang; if (ghi(KEY, nhap)) delete NHAP_RAM[KEY];
        }
      }
      if (nhap && !nhap.ck2) { nhap.ckDoi = boCK(nhap.ckDoi, d.ckBooth); nhap.ck2 = 1; }
      V = nhap || (g ? { nv: g.nv.slice(), nhan: g.nhan, dtTM: g.dtTM == null ? '' : g.dtTM, pkTM: g.pkTM || '', pkCK: g.pkCK || '', ckDoi: g.ck2 ? (g.ckDoi || '') : boCK(g.ckDoi || '', g.ckBooth), ckTay: g.ckTay ? g.ckDoi : '', ck2: 1, banGiao: g.banGiao, chuLay: g.chuLay || '', giaiTrinh: tachGT(g), hoi: g.hoi || {}, viec: g.viec || {} }
        : { nv: (A.NV.ql && d.dangCa.indexOf(A.NV.ten) < 0 ? d.dangCa.slice() : [A.NV.ten].concat(d.dangCa.filter(function (t) { return t !== A.NV.ten; }))).slice(0, d.cn2 ? 4 : 2), nhan: '', dtTM: '', pkTM: '', pkCK: '', ckDoi: '', ck2: 1, banGiao: '', chuLay: '', giaiTrinh: '', hoi: {}, viec: {} });
      if (!nhap) V._goc = kyDu(g);
      if (!nhap && cho && cho.v) {   // nháp không còn (máy đầy) mà bản chờ còn: hiện đúng số đang chờ gửi
        ['nhan', 'dtTM', 'pkTM', 'pkCK', 'ckDoi', 'ckTay', 'banGiao', 'chuLay'].forEach(function (k) { V[k] = cho.v[k] == null ? '' : cho.v[k]; });
        V.giaiTrinh = tachGT(cho.v); V.hoi = Object.assign({}, cho.v.hoi); V.viec = Object.assign({}, cho.v.viec); V._gui = cho._gui; if (cho._goc !== undefined) V._goc = cho._goc; if (cho._sua) V._mat = 1;
      } else if (!nhap && g) V.hoiSo = hoiSoGhi(d.ghi, V, d);
      if (cho && cho.v && cho.v.nv) { V.nv = cho.v.nv.slice(); V.oLai = (cho.oLai || []).slice(); }   // nháp có thể cũ hơn bản chờ gửi khi máy gần hết chỗ nhớ
      ve(); if (boNhap) A.bao(boNhap);
    };
    if (!D) tab.innerHTML = DANG_MO;
    // nhiều lần tải chồng nhau: chỉ lấy câu trả lời của lần sau cùng, câu cũ về muộn không được đè số két mới. Việc chờ sau khi tải thì dồn cho lần đó
    var doi = DOI_CHI, lan = ++MO_LAN; if (MO_SAU.kc !== kc) MO_SAU = []; MO_SAU.kc = kc; if (typeof sau === 'function') MO_SAU.push(sau);
    A.nv('ccMo', { cn: cn, ngay: CHON.ngay, ca: CHON.ca }).then(function (d) { if (lan !== MO_LAN) return; DA_TAI = doi; d._tai = Date.now(); ls(kc, d); if (!d.khongCo) { ls('mfcc_mo|' + d.cn + kc.slice(('mfcc_mo|' + cn).length), d); ls('mfcc_mo|' + d.cn + '|' + d.ngay + '|' + d.ca, d); } dung(d); var cho = MO_SAU; MO_SAU = []; if (!d.khongCo) cho.forEach(function (f) { f(); }); },
      function (er) { if (lan !== MO_LAN) return; MO_SAU = []; var cu = ls(kc); if (cu && /\|$/.test(kc) && !(cu._tai ? cu._tai > Date.now() - 216e5 : cu.ngay === new Date(Date.now() + 252e5).toISOString().slice(0, 10))) cu = null;   /* chưa chọn ca: số lưu quá 6 giờ là của ca khác */ if (mangLoi(er) && cu) { dung(cu, true); A.bao('Đang mất mạng. Dùng số đã tải lúc trước, nháp vẫn tự lưu.'); } else window.loiTai(tab, er, function () { tab.innerHTML = DANG_MO; mo(); }); });
  }
  window.ChotCa = { gan: function (ctx) { if (A && A.NV.email !== ctx.NV.email) { HOAN = null; DA_NHAC = {}; CON_NHAP = {}; LUOT++; $('tabChot').innerHTML = DANG_MO; } A = ctx; NGHI = 0; LOI = {}; nhacDo(); },   // người khác đăng nhập: bỏ khoản hoàn, khoản chi người trước gõ dở
    mo: mo, guiHop: guiHop };
})();
