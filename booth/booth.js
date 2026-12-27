/* global laMay, gom, soDo, ghepTq */
var EXEC_GS = 'https://script.google.com/macros/s/AKfycbwlFXcjLfOWkJnCVFGAfjIC0S4kvj90G1Ccx32zXA0B_UViWO_xqvpFQU_FyQSAQokzHg/exec', MC = null;
// máy chủ booth: may_chu_booth trong cau-hinh/mirafilm.json (Cloudflare mirafilm-api)
function mayChu() { return MC || (MC = cauHinh().then(function (c) { return (c.may_chu_booth || EXEC_GS) + '?api=1' })); }
// phiên đăng nhập 12 giờ nằm trong cookie httpOnly của api.mirafilm.vn – mã trên trang không đọc được (03/12). Trình duyệt chỉ nhớ cờ "đã đăng nhập" để tự vào lại.
var TOK = '', TOI = null, DAT_T = '';
try { TOK = localStorage.getItem('mfbooth_vao') ? 'cookie' : ''; localStorage.removeItem('mfbooth_tok'); sessionStorage.removeItem('mfbooth_pin'); } catch (e) { }
function $(i) { return document.getElementById(i) }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] }) }
function tien(n) { return (Number(n) || 0).toLocaleString('vi-VN') + 'đ' }
function soHai(n) { return '<span class="soDai">' + tien(n) + '</span><span class="soNgan">' + trieu(n) + '</span>' }   // 17/12: điện thoại hiện số gọn (2,2tr) để bảng nhiều cột vừa màn hình
function trieu(n) { n = Number(n) || 0; return Math.abs(n) >= 1e6 ? (n / 1e6).toLocaleString('vi-VN', { maximumFractionDigits: n >= 1e8 ? 0 : 1 }) + 'tr' : Math.round(n / 1000).toLocaleString('vi-VN') + 'k' }
function ngay(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2) }
var THU = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
function nd(s) { var p = String(s).slice(0, 10).split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }   // 'yyyy-mm-dd' → Date (giờ máy)
function cong(s, n) { var d = nd(s); d.setDate(d.getDate() + n); return ngay(d); }
function thuNgay(s) { var d = nd(s); return THU[d.getDay()] + ' ' + ('0' + d.getDate()).slice(-2) + '/' + ('0' + (d.getMonth() + 1)).slice(-2); }   // "T5 03/12"
function tenNgay(n) { var h = ngay(new Date()); return n === h ? 'Hôm nay | ' + thuNgay(n) : n === cong(h, -1) ? 'Hôm qua | ' + thuNgay(n) : thuNgay(n); }
function dongNgayPh(n) {   // 10/12 (Hào): "Hôm nay | T5 10/12 | 35 phiên | 3 lượt test" – gom số phiên, lượt test, cần kiểm vào dòng ngày
  var ds = PH_DS.filter(function (q) { return q.luc.slice(0, 10) === n }), t = ds.filter(laTest).length, c = ds.filter(function (p) { return /⚠/.test(p.ghi || '') }).length;
  var o = function (x, mau) { return '<span class="cum"' + (mau ? ' style="color:' + mau + '"' : '') + '>' + x + '</span>' };   // chỉ xuống dòng giữa các cụm
  return tenNgay(n).split(' | ').map(function (x, i) { return o((i ? '| ' : '') + x) }).concat([o('| ' + ds.length + ' phiên')]).concat(t ? [o('| ' + t + ' lượt test', '#b9a8f0')] : []).concat(c ? [o('| ' + c + ' cần kiểm', '#E39A3B')] : []).join(' ');
}
function lucNgan(l) { return thuNgay(l) + ' ' + String(l).slice(11, 16); }
function api(fn, args) {
  return mayChu().then(function (u) { return fetch(u, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ fn: fn, args: args, kieu: 'cookie' }), credentials: 'include', redirect: 'follow' }) })
    .then(function (r) { return r.json() }).then(function (j) { if (!j.ok) { var e = new Error(j.err || 'Lỗi'); e.can = j.can; throw e; } return j.d; });
}
function goi(lenh, a) {
  return api('btQL', ['', lenh, a || {}]).catch(function (e) { if (/Phiên đăng nhập đã hết/.test(e.message)) { ra(); $('baoDN').textContent = e.message; } throw e; });
}
// 17/12: câu báo hiện ở thanh báo nổi phía dưới (chung/nut.js), không còn nằm cuối trang phải cuộn tìm
function bao(t, ok) { if (window.MF_NUT) window.MF_NUT.bao(t, ok); else $('bao').textContent = t || ''; }
function luuTok(d) { TOK = 'cookie'; try { localStorage.setItem('mfbooth_vao', '1'); if (d.email) localStorage.setItem('mfbooth_email', d.email) } catch (e) { } }
function vao() {
  var e = $('dnEmail').value.trim(), m = $('dnMk').value; $('baoDN').textContent = '';
  if (!e || !m) { $('baoDN').textContent = 'Nhập email và mật khẩu'; return; }
  $('dnNut').disabled = true;
  MF_2LOP(api, 'btDN', [e, m], $('dnNut')).then(function (d) { luuTok(d); $('dnMk').value = ''; if (d.doiMK && /^\d{4}$/.test(m)) $('doiCu').value = m; moVo(d); }, function (x) { $('baoDN').textContent = x.message; }).then(function () { $('dnNut').disabled = false; });
}
$('dnMk').addEventListener('keydown', function (e) { if (e.key === 'Enter') vao(); });
$('dnEmail').addEventListener('keydown', function (e) { if (e.key === 'Enter') $('dnMk').focus(); });
function quenMK() {
  var e = $('dnEmail').value.trim(); if (!e) { $('baoDN').textContent = 'Nhập email admin ở ô trên rồi bấm lại'; $('dnEmail').focus(); return; }
  $('baoDN').textContent = 'Đang gửi…';
  api('btQuenMK', [e]).then(function (d) { $('baoDN').innerHTML = '<span class="ok">' + esc(d.tb) + '</span>'; }, function (x) { $('baoDN').textContent = x.message; });
}
function datMK() {
  var a = $('datMk1').value, b = $('datMk2').value;
  if (a !== b) { $('baoDN').textContent = 'Hai lần nhập chưa giống nhau'; return; }
  MF_2LOP(api, 'btDatMK', [DAT_T, a], document.querySelector('#datForm button.chinh')).then(function (d) { luuTok(d); history.replaceState(null, '', location.pathname); $('datForm').hidden = true; $('dnForm').hidden = false; moVo(d); }, function (x) { $('baoDN').textContent = x.message; });
}
function hienDoiMK() {   // đăng nhập bằng PIN → bắt đặt mật khẩu riêng trước khi vào (04/12)
  khoa(true); $('dangNhap').style.display = ''; $('vo').style.display = 'none'; $('dnForm').hidden = true; $('doiForm').hidden = false;
  $('doiCu').hidden = !!$('doiCu').value; (($('doiCu').hidden) ? $('doiMk1') : $('doiCu')).focus();
}
function doiMK() {
  var cu = $('doiCu').value, a = $('doiMk1').value, b = $('doiMk2').value; $('baoDN').textContent = '';
  if (a !== b) { $('baoDN').textContent = 'Hai lần nhập chưa giống nhau'; return; }
  api('btNV', ['', 'doiMK', { cu: cu, moi: a }]).then(function (d) {
    luuTok(d); $('doiCu').value = $('doiMk1').value = $('doiMk2').value = ''; $('doiForm').hidden = true; $('dnForm').hidden = false; moVo(d);
  }, function (x) { $('baoDN').textContent = x.message; if (/cũ/.test(x.message)) { $('doiCu').hidden = false; $('doiCu').value = ''; $('doiCu').focus(); } });
}
function ra(chuDong) {
  $('doiForm').hidden = true; $('dnForm').hidden = false;
  if (chuDong) api('btThoat', ['']).catch(function () { });
  TOK = ''; TOI = null; try { localStorage.removeItem('mfbooth_vao') } catch (e) { }
  $('vo').style.display = 'none'; $('dangNhap').style.display = ''; $('baoDN').textContent = ''; khoa(true); kemBo(); phQuen(); hlQuen(); sbQuen(); kqQuen();
}
// 18/12 (Hào): chưa mở khoá thì không thấy tab nào (thanh dưới, menu Thêm, menu trái). Đăng xuất xoá luôn tên tab đã vẽ.
function khoa(c) { document.body.classList.toggle('khoa', c); $('dnMo').hidden = true; if (c) { $('navDuoi').innerHTML = ''; $('themDs').innerHTML = ''; $('nav').innerHTML = ''; $('themSheet').classList.remove('mo'); } }
function hienMk(b) { var i = $('dnMk'), h = i.type === 'password'; i.type = h ? 'text' : 'password'; b.classList.toggle('on', h); b.setAttribute('aria-label', h ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'); i.focus(); }
// menu 5 nhóm (05/12): [mã, tên, chỉ admin, nhóm]
/* global MF_2LOP, hlVe, hlQuen, hlTom, mucGon, mgMo, mgDat, mgTom, mgTen, MG_MO, lkKem, moKem, kemDuoc, kemChia, kyThem, locThem, kemBoVe, kemBo, moiNhat, veGn, veVc, veGopThanh, dongNgan, veGoiY, veHv, veMa, veTb, veKq, kqQuen, veDv, veVg, veDp, veKho, veHdn, veLg, veHvc, veDtn, veLoi, veSb, veSbThe, sbQuen, veGsc, veDem, TK_KQ:writable */   // 18/12 tab Lương ở luong.js   // 17/12 tab Kho ở kho.js   // 16/12 tab Dự phòng ở du-phong.js   // 16/12 tab Dịch vụ ở dich-vu.js   // 15/12 tab Khách thân thiết ở khach-than-thiet.js   // 12/12 tab Hành vi ở hanh-vi.js
// 12/12 (Hào): gom tab cùng việc vào 1 mục menu, bên trong có hàng nút chuyển (#gopThanh). [mã, tên, chỉ admin, nhóm menu, mục gom]
// 17/12 (Hào): điện thoại 5 nút dưới = Tổng quan | Ảnh & khách | Vận hành | Nhân viên | Thêm. Mỗi mục gom nhiều tab (hàng nút #gopThanh).
//   Chốt ca, Đối soát ca, Hoá đơn chi vào chung Tổng quan. Máy & giá, Hệ thống (cấu hình, ít đụng) nằm trong Thêm.
var TABS = [['tq', 'Tổng quan', 0, '', 'tq'], ['cc', 'Chốt ca', 0, '', 'tq'], ['ds', 'Đối soát ca', 0, '', 'tq'], ['hd', 'Hoá đơn chi', 0, '', 'tq'],
  ['ph', 'Phiên chụp', 0, '', 'ak'], ['sb', 'Self-booth', 0, '', 'ak'], ['st', 'Ảnh story', 0, '', 'ak'], ['gn', 'Gợi ý nền', 0, '', 'ak'], ['kq', 'Khách thân thiết', 0, '', 'ak'], ['at', 'Analytics', 1, '', 'ak'],
  ['vc', 'Ca làm', 0, '', 'vh'], ['ma', 'Mã ưu đãi', 0, '', 'vh'], ['kho', 'Kho', 0, '', 'vh'], ['dp', 'Dự phòng', 0, '', 'vh'], ['hdn', 'Hỏi đáp', 0, '', 'vh'],
  ['lg', 'Lương', 0, '', 'nv'], ['dt', 'Điểm tuần', 1, '', 'nv'], ['gy', 'Góp ý khách', 1, '', 'nv'], ['dg', 'Đánh giá NV', 0, '', 'nv'], ['tb', 'Thông báo NV', 0, '', 'nv'],
  ['hvc', 'Hoà vốn ca', 1, '', 'tc'], ['dtn', 'Dòng tiền', 1, '', 'tc'],   // 18/12 bản thử Tài chính (chỉ admin) ở tai-chinh.js
  ['may', 'Máy chụp', 1, 'Cấu hình', 'mg'], ['gia', 'Giá & khung', 1, 'Cấu hình', 'mg'], ['loi', 'Sổ lỗi', 1, 'Cấu hình', 'mg'], ['dv', 'Hệ thống', 1, 'Cấu hình'], ['tk', 'Tài khoản', 1, 'Cấu hình']];
// 18/12 (Hào): Tài khoản vào Thêm (ít dùng). Soi camera + Khách bí mật + Review Google gộp 1 tab Đánh giá NV (quản lý chỉ thấy phần Soi camera).
//   Hành vi gộp vào Analytics (chung bộ lọc + Gợi ý tuần). Link cũ #kbm #soi #rv #hv vẫn mở đúng chỗ (TAB_CU).
// 26/12 (Hào: đã có dự phóng BCTC): ẩn tab Hoà vốn ca khỏi menu, giữ nguyên mã. Bỏ 'hvc' ở TAB_AN là hiện lại. Link cũ #hvc mở Dòng tiền.
var TAB_AN = { hvc: 'dtn' };
var TAB_CU = { kbm: ['dg', 'kbm'], soi: ['dg', 'soi'], rv: ['dg', 'rv'], hv: ['at', 'hv'], gsc: ['at', 'tk'] };
var GOP = { tq: 'Tổng quan', ak: 'Ảnh & khách', vh: 'Vận hành', nv: 'Nhân viên', tc: 'Tài chính', mg: 'Máy & giá' }, GOP_CUOI = {};
function tabCo(d) { return TABS.filter(function (t) { return !TAB_AN[t[0]] && (!t[2] || d.vai === 'admin' && !(d.dh && t[3] === 'Cấu hình')) }) }   // 25/12 vai điều hành: không có nhóm Cấu hình (máy chủ cũng chặn)
function gopCua(t) { for (var i = 0; i < TABS.length; i++) if (TABS[i][0] === t) return TABS[i][4] || ''; return ''; }
function menuNhom(d, nut) {   // mục gom chỉ hiện 1 nút (tên mục gom, mở tab con dùng lần cuối)
  var h = '', nh = null, da = {};
  tabCo(d).forEach(function (t) { var g = t[4]; if (g && da[g]) return; if (g) { da[g] = 1; t = [GOP_CUOI[g] || t[0], GOP[g], t[2], t[3], g]; }
    if (t[3] !== nh) { nh = t[3]; if (nh) h += '<div class="nhom">' + esc(nh) + '</div>'; } h += nut(t); });
  return h;
}
function moVo(d) {
  if (d.vai === 'dh' || d.dh) d = Object.assign({}, d, { vai: 'admin', dh: true });   // 25/12 vai điều hành: như quản trị, trừ Cấu hình và Bản đồ
  document.body.classList.toggle('vaiDH', !!d.dh);
  if (d.doiMK && (d.ql || d.vai === 'ql')) { hienDoiMK(); return; }
  if (d.pv && d.pv.length && d.pv.length < 3) { CN = d.pv.slice(); if (typeof TQ_CN !== 'undefined' && CN.indexOf(TQ_CN) < 0) TQ_CN = CN[0]; }   // quản lý: chỉ chi nhánh mình phụ trách (05/12)
  if (d.vai === 'nv') {   // tài khoản nhân viên: chỉ vào được nếu được tick Quản lý ở DS nhân viên (04/12)
    if (!d.ql) { api('btThoat', ['']).catch(function () { }); ra(); $('baoDN').textContent = 'Tài khoản nhân viên. Dùng mirafilm.vn/nhan-vien/'; return; }
    d = Object.assign({}, d, { vai: 'ql' });
  }
  try { if (d.vai === 'admin' && !d.dh) localStorage.setItem('mfbooth_bd', '1'); else localStorage.removeItem('mfbooth_bd') } catch (e) { }   // chỉ admin có Bản đồ
  if (window.sangBanDo && window.sangBanDo()) return;
  TOI = d; $('dangNhap').style.display = 'none'; $('vo').style.display = ''; khoa(false);
  $('toiEmail').innerHTML = '<b>' + esc(d.ten || d.email) + '</b> · ' + esc(d.email);
  $('toiVai').textContent = d.dh ? 'Điều hành' : d.vai === 'admin' ? 'Quản trị' : 'Quản lý';
  $('nav').innerHTML = menuNhom(d, function (t) { return '<button data-tab="' + t[0] + '"' + (t[4] ? ' data-gop="' + t[4] + '"' : '') + ' onclick="tab(\'' + t[0] + '\')">' + esc(t[1]) + '</button>' }).replace(/^/, d.vai === 'admin' && !d.dh ? '<button onclick="moBanDo()">Bản đồ</button>' : '');
  veNavDuoi(d);
  if (TRONG_KEM) { KEM_SAN = true; return; }   // khung mở kèm: chờ nơi mở bảo mở tab nào (mo-kem.js)
  var mo = location.hash.slice(1); if (mo === 'story') mo = 'st'; mo = TAB_AN[mo] || mo;
  if (/^gsc-/.test(mo)) { TK_KQ = mo.slice(4); mo = 'gsc'; history.replaceState(null, '', location.pathname); }   // 23/12: nối Search Console xong
  if (mo === 'gy-qua') { GY_KY = 'qua'; mo = 'gy'; }   // 23/12: Bản tin sáng mở thẳng góp ý hôm qua
  if (/^gg-/.test(mo)) { GG_KQ = mo.slice(3); mo = 'rv'; history.replaceState(null, '', location.pathname); }   // 14/12: Google chuyển về sau khi kết nối   // 12/12: /booth/#at, #hv… mở thẳng tab (cả tab con trong mục gom)
  tab(tabCo(d).some(function (t) { return t[0] === (TAB_CU[mo] || [mo])[0] }) ? mo : 'tq');   // 10/12: thông báo "khách rút đồng ý" mở thẳng Ảnh story
}
// 24/12: /booth nằm trong khung của Bản đồ (/booth/ban-do/) → ẩn đầu trang + menu, mỗi lần đổi tab báo để bản đồ sáng đúng mục
var KHUNG_BD = (function () { try { return self !== top && parent.__bd ? parent.__bd : null } catch (e) { return null } })();
// 24/12: khung thứ hai mở kèm bên cạnh (mo-kem.js) – cùng kiểu hiển thị, nhưng không đổi mục đang chọn trên bản đồ
var TRONG_KEM = self !== top && window.name === 'mfkem', KEM_SAN = false;
if (KHUNG_BD || TRONG_KEM) document.body.classList.add('trongBD'); if (KHUNG_BD) document.body.classList.add('bdGop');   // bdGop: hàng tab con nằm ở đầu màn làm việc của Bản đồ
function tab(t) {
  if (TAB_CU[t]) { var cu = TAB_CU[t]; t = cu[0]; if (t === 'dg') DG_CUON = cu[1]; else AT_XEM = cu[1]; }
  if (TOI && TOI.dh && !tabCo(TOI).some(function (x) { return x[0] === t })) t = 'tq';
  if (t !== 'ph') GY_DAY = false;
  var g = gopCua(t), con = g && TOI ? tabCo(TOI).filter(function (x) { return x[4] === g }) : [];
  if (g) GOP_CUOI[g] = t;
  [].forEach.call(document.querySelectorAll('nav button[data-tab]'), function (b) { var bg = b.getAttribute('data-gop'); b.classList.toggle('on', bg ? bg === g : b.getAttribute('data-tab') === t); if (bg === g) b.setAttribute('onclick', 'tab(\'' + t + '\')'); });
  veGopThanh(t, con);   // 17/12 hàng tab con + nút ☰ danh sách dọc (lien-ket.js)
  dongNgan();
  if (history.replaceState && !TRONG_KEM) history.replaceState(null, '', t === 'tq' ? location.pathname : '#' + t);
  TABS.forEach(function (x) { $(x[0]).hidden = x[0] !== t });
  if (t !== 'tq' && $('viecGap')) $('viecGap').hidden = true;   // 16/12 Việc gấp chỉ ở Tổng quan (viec-gap.js)
  [].forEach.call(document.querySelectorAll('#navDuoi button'), function (b) { var bt = b.getAttribute('data-tab'); b.classList.toggle('on', bt === t || (g && bt !== 'them' && gopCua(bt) === g) || (bt === 'them' && NAV_DUOI.indexOf(t) < 0 && !(g && NAV_DUOI.some(function (n) { return gopCua(n) === g })))) });
  $('themSheet').classList.remove('mo'); scrollTo(0, 0);
  kemBoVe();
  if (TRONG_KEM) { try { parent.__kem.tab(t) } catch (e) { /* nơi mở đã đóng */ } } else if (KHUNG_BD) KHUNG_BD.theoTab(t);
  bao(''); ({ tq: veTq, cc: veCc, ds: veDs, ph: phMo, sb: veSb, st: veSt, gn: veGn, kq: veKq, at: veAt, ma: veMa, may: veMay, gia: veGia, loi: veLoi, vc: veVc, hd: veHd, gy: veGy, dg: veDg, dt: veDt, tb: veTb, tk: veTk, dv: veDv, dp: veDp, kho: veKho, hdn: veHdn, lg: veLg, hvc: veHvc, dtn: veDtn })[t]();
}
// 17/12 (Hào: bấm Bỏ qua nhảy lên đầu trang): đã có nội dung thì giữ nguyên + làm mờ tới khi có dữ liệu mới,
// không thay bằng dòng "Đang tải…" (trang ngắn lại làm trình duyệt kéo về đầu trang).
function dangTai(id) { var e = $(id); if (e.children.length && !e.querySelector(':scope > p.nho:only-child')) { e.classList.add('dangLamMoi'); e.setAttribute('aria-busy', 'true'); clearTimeout(e._lm); e._lm = setTimeout(function () { xongLamMoi(e) }, 15000); return; } e.innerHTML = '<p class="nho">Đang tải…</p>'; }
function khoang(k) { var r = /^r:(\S{10}):(\S{10})$/.exec(k); if (r) return { tu: r[1], den: r[2] }; var d = new Date(); if (k === 'qua') d.setDate(d.getDate() - 1); var tu = new Date(d); if (k === '7') tu.setDate(d.getDate() - 6); if (k === 'thang') tu.setDate(1); if (k === 'thangtruoc') { tu = new Date(d.getFullYear(), d.getMonth() - 1, 1); d = new Date(d.getFullYear(), d.getMonth(), 0); } return { tu: ngay(tu), den: ngay(d) }; }



function xongLamMoi(e) { clearTimeout(e._lm); e.classList.remove('dangLamMoi'); e.removeAttribute('aria-busy'); }
// Mục vẽ lại xong (thay nội dung) → bỏ lớp mờ
if (window.MutationObserver) new MutationObserver(function (ms) { ms.forEach(function (m) { var e = m.target; if (e.classList && e.classList.contains('dangLamMoi') && (m.addedNodes.length || m.removedNodes.length)) xongLamMoi(e); }); }).observe(document.querySelector('main') || document.body, { childList: true, subtree: true });

// ================= ĐÁNH GIÁ NV (07/12, Hào duyệt) – chỉ admin =================
// Góp ý khách dưới album /a/: 3 mức + mã lý do; máy chủ tự gán người trong ca theo giờ chụp (khách không chọn tên nhân viên).
var GY_KY = 'nay', GY_CN = '', GY_NV = '', GY_MUC = ['', 'Chưa tốt', 'Ổn', 'Rất tốt'];
var GY_LY = [['nv', 'Nhân viên', [['cho', 'Đón khách / chờ'], ['hd', 'Hướng dẫn chụp'], ['td', 'Thái độ']]], ['ht', 'Máy chụp và ảnh', [['may', 'Máy chụp'], ['in', 'Ảnh in'], ['al', 'Album, video'], ['phong', 'Phụ kiện, phòng chụp (SB)'], ['mau', 'Màu ảnh, phông nền (SB)']]]];
// 23/12 (Hào: đỡ phải cuộn xa, thẻ nhỏ như Phiên chụp): Ổn + Chưa tốt đứng đầu, Rất tốt ở dưới, bấm thẻ mới mở chi tiết.
// Bấm ô số = lọc theo mức (không tải lại). GY_DL = dữ liệu kỳ đang xem, GY_SO = số thẻ Rất tốt đang hiện, GY_HIEN = thẻ theo thứ tự trên màn hình.
var GY_LOC = 0, GY_SO = 12, GY_DL = null, GY_HIEN = [], GY_MOLY = false, GY_XEM = '';
function gyMoi() { GY_SO = 12; veGy(); }
function gyLoc(m) { GY_LOC = GY_LOC === m ? 0 : m; GY_SO = 12; gyVe(); }
function gyTen(l) { var t = l === 'khac' ? 'Lý do khác' : l; GY_LY.forEach(function (x) { x[2].forEach(function (y) { if (y[0] === l) t = y[1] }) }); return t; }
function gyCau(g) { return g.ly.filter(function (l) { return l !== 'khac' }).map(function (l) { return (GY_DL.sb[g.phong] && GY_CAU_SB[g.muc][l]) || (GY_CAU[g.muc] || {})[l] || gyTen(l) }); }
function gyLuc(g) { return g.luc_chup || g.luc; }
function gyCoAnh(g) { return !!g.album && Date.parse(gyLuc(g).replace(' ', 'T') + '+07:00') >= GY_DL.hetAl; }
function veGy() {
  dangTai('gy'); var k = khoang(GY_KY);
  moiNhat('gy', Promise.all([goi('gopYDS', { tu: k.tu, den: k.den, cn: GY_CN }), goc().catch(function () { return '' }), cauHinh()])).then(function (r) {
    var sb = {}; ((r[2] || {}).chi_nhanh || []).forEach(function (c) { (c.phong || []).forEach(function (p) { if (p.loai === 'sb') sb[p.ten] = 1 }) });   // phòng self-booth: khách thấy bộ câu riêng
    GY_DL = { sb: sb, ds: r[0].ds.filter(function (g) { return !GY_NV || g.nv.indexOf(GY_NV) >= 0 }), albumMo: GY_NV ? 0 : r[0].albumMo, G: r[1], hetAl: Date.now() - ((((r[2] || {}).luu_anh || {}).album_booth_ngay || 7) * 864e5) };
    gyVe(); gyVeLai(); GY_VE = '';   // vẽ lại xong (số mới) → cuộn lần cuối tới thẻ vừa xem ảnh
  }, function (e) { $('gy').innerHTML = ''; bao(e.message) });
}
function gyVe() {
  var ds = GY_DL.ds, n = ds.length, dem = [0, 0, 0, 0], op = function (o, v) { return o.map(function (x) { return '<option value="' + x[0] + '"' + (v === x[0] ? ' selected' : '') + '>' + x[1] + '</option>' }).join('') };
  ds.forEach(function (g) { dem[g.muc]++ });
  var o = function (m, ten, so, phu) { return '<button type="button" class="m' + m + (GY_LOC === m ? ' on' : '') + '" aria-pressed="' + (GY_LOC === m) + '" onclick="gyLoc(' + m + ')"><span>' + ten + '</span><b>' + so + '</b><span>' + phu + '</span></button>' };
  var h = '<h2>Góp ý khách</h2><div class="chip locTq"><select aria-label="Thời gian" onchange="GY_KY=this.value;gyMoi()">' + op(kyThem(KY_PH, GY_KY), GY_KY) + '</select>' +
    '<select aria-label="Chi nhánh" onchange="GY_CN=this.value;gyMoi()">' + op([['', 'Tất cả chi nhánh']].concat(CN.map(function (c) { return [c, c] })), GY_CN) + '</select>' + locThem(GY_NV, 'GY_NV=\'\';gyMoi()') + '</div>' +
    '<div class="gyLoc">' + o(0, 'Tất cả', n, GY_DL.albumMo ? Math.round(n / GY_DL.albumMo * 100) + '% album<i> đã mở</i>' : '–') +
    [3, 2, 1].map(function (m) { return o(m, GY_MUC[m], dem[m], n ? Math.round(dem[m] / n * 100) + '%' : '–') }).join('') + '</div>' + (n ? gyBangLy(ds) : '');
  var xem = ds.filter(function (g) { return g.muc < 3 && (!GY_LOC || GY_LOC === g.muc) }), tot = ds.filter(function (g) { return g.muc === 3 && (!GY_LOC || GY_LOC === 3) });
  if (GY_VE) { var vt = tot.findIndex(function (g) { return g.album === GY_VE }); if (vt >= GY_SO) GY_SO = vt + 1; }   // quay lại từ ảnh: thẻ đó phải đang hiện
  var ro = tot.slice(0, GY_SO), ds1 = ''; GY_HIEN = xem.concat(ro);
  if (GY_LOC !== 3) ds1 += '<h3 class="gyMuc">' + (GY_LOC ? GY_MUC[GY_LOC] : 'Ổn và Chưa tốt') + '<span class="nho">' + xem.length + '</span></h3>' +
    (xem.length ? '<div class="gyLuoi">' + xem.map(function (g, i) { return gyO(g, i) }).join('') + '</div>' : '<p class="nho gyTrong">Không có góp ý ' + (GY_LOC ? GY_MUC[GY_LOC] : 'Ổn hay Chưa tốt') + ' trong kỳ này.</p>');
  if (GY_LOC === 0 || GY_LOC === 3) {
    ds1 += '<h3 class="gyMuc">Rất tốt<span class="nho">' + tot.length + '</span></h3>' +
      (ro.length ? '<div class="gyLuoi">' + ro.map(function (g, i) { return gyO(g, xem.length + i) }).join('') + '</div>' : '<p class="nho gyTrong">Chưa có góp ý Rất tốt trong kỳ này.</p>');
    if (tot.length > ro.length) ds1 += '<button class="n gyThem" onclick="GY_SO+=24;gyVe()">Xem thêm ' + Math.min(24, tot.length - ro.length) + ' góp ý</button>';
  }
  $('gy').innerHTML = h + (n ? '<div class="phBoc"><div class="phDs">' + ds1 + '</div><aside class="phCt the gyCt" id="gyCt"><p class="nho">Bấm một góp ý để xem đủ.</p></aside></div>' : '<p class="nho">Chưa có góp ý nào trong kỳ này.</p>');
  if (innerWidth > 820 && GY_HIEN.length) { var dx = GY_VE || GY_XEM; gyChon(Math.max(0, GY_HIEN.findIndex(function (g) { return g.album === dx }))); }   // máy tính: khung bên phải luôn có nội dung, giữ góp ý đang xem
}
// 1 thẻ nhỏ: ảnh bản in | giờ, phòng | câu khách bấm hoặc lời khách viết | người trong ca. Ổn, Chưa tốt: mỗi câu 1 dòng, tối đa 2 dòng
function gyO(g, i) {
  var c = gyCau(g), l = gyLuc(g), kem = g.muc < 3;
  return '<button type="button" class="gyO m' + g.muc + '" id="gy-' + esc(g.album) + '" onclick="gyBam(' + i + ',this)">' +
    (GY_DL.G && gyCoAnh(g) ? '<span class="gyTn"><img loading="lazy" decoding="async" src="' + esc(GY_DL.G + '/f/' + g.album + '/nho.jpg') + '" alt="" onerror="this.parentNode.remove()"></span>' : '') +
    '<span class="gyNd"><span class="gyD"><span>' + esc(thuNgay(l.slice(0, 10))) + ' ' + esc(l.slice(11, 16)) + ' | ' + esc(g.cn) + '</span>' + (kem ? '<b>' + GY_MUC[g.muc] + '</b>' : '') + '</span>' +
    '<span class="gyC">' + (g.ghi ? '“' + esc(g.ghi) + '”' : (c.map(esc).join(kem ? '<br>' : ' | ') || (g.ly.length ? 'Lý do khác' : 'Không chọn lý do'))) + '</span>' +
    '<span class="gyP">' + esc(g.phong) + (g.nv.length ? ' | ' + esc(g.nv.join(', ')) : '') + '</span></span></button>';
}
// 24/12 (Hào): ở Bản đồ, bấm 1 góp ý → phiên chụp đó mở ở nửa màn bên phải kèm lời khách, danh sách góp ý vẫn còn bên trái
function gyBam(i, tu) { gyChon(i); var g = GY_HIEN[i]; if (g.album && kemChia()) gyKem(g, tu); }
function gyKem(g, tu) {
  var c = gyCau(g); moKem('ph', { al: g.album, ngay: gyLuc(g).slice(0, 10), ghi: ['Khách góp ý: ' + GY_MUC[g.muc]].concat(c, g.ghi ? ['“' + g.ghi + '”'] : [], 'Trong ca: ' + (g.nv.join(', ') || 'không có ai vào ca trên app')).join(' | ') }, tu);
}
function gyChon(i) {
  var g = GY_HIEN[i]; GY_XEM = g.album;
  var l = gyLuc(g), khac = g.ly.indexOf('khac') >= 0, c = gyCau(g), ct = $('gyCt'), dong = function () { ct.classList.remove('mo') };
  [].forEach.call(document.querySelectorAll('#gy .gyO'), function (e, j) { e.classList.toggle('on', j === i) });
  ct.innerHTML = '<button class="n dongCt" style="margin-bottom:10px" onclick="$(\'gyCt\').classList.remove(\'mo\')">‹ Danh sách</button>' +
    '<div class="gyDau"><span>' + esc(thuNgay(l.slice(0, 10))) + ' ' + esc(l.slice(11, 16)) + ' | ' + esc(g.cn) + ' | ' + esc(g.phong) + '</span><b class="m' + g.muc + '">' + GY_MUC[g.muc] + '</b></div>' +
    (c.length || khac ? '<ul class="gyLy">' + c.map(function (x) { return '<li>' + esc(x) + '</li>' }).join('') +
      (khac ? '<li class="gyKhac"><span>Lý do khác</span>' + (g.ghi ? esc(g.ghi) : '<i class="nho">khách không ghi thêm</i>') + '</li>' : '') + '</ul>' : '') +
    (g.ghi && !khac ? '<p class="gyGhi">“' + esc(g.ghi) + '”</p>' : '') +
    '<p class="nho">Trong ca: ' + esc(g.nv.join(', ') || 'không có ai vào ca trên app') + '</p>' + gyAnh(g, GY_DL.G) +
    '<div class="lkHang">' + (g.ly.indexOf('may') >= 0 || g.ly.indexOf('in') >= 0 ? lkKem('loi', { phong: g.phong, ngay: l.slice(0, 10) }, 'Báo cáo máy hôm đó ›', 'n') : '') + lkKem('vc', { cn: g.cn, ngay: l.slice(0, 10) }, 'Lịch ca hôm đó ›', 'n') + '</div>';
  ct.classList.add('mo'); ct.scrollTop = 0; vuotDong(ct, dong);
}
function gyBangLy(ds) {   // bảng lý do thu gọn: 1 dòng tóm tắt, bấm mới mở; bỏ dòng toàn số 0
  var o = {}, tong = function (l, ms) { return ms.reduce(function (t, m) { return t + (o[l + m] || 0) }, 0) }, ma = ['khac'];
  GY_LY.forEach(function (x) { x[2].forEach(function (l) { ma.push(l[0]) }) });
  ds.forEach(function (g) { g.ly.forEach(function (l) { o[l + g.muc] = (o[l + g.muc] || 0) + 1 }) });
  var dau = function (ms) { return ma.filter(function (l) { return l !== 'khac' && tong(l, ms) }).sort(function (a, b) { return tong(b, ms) - tong(a, ms) }).slice(0, 2).map(function (l) { return gyTen(l) + ' ' + tong(l, ms) }).join(', ') };
  var khen = dau([3]), che = dau([1, 2]); if (!ma.some(function (l) { return tong(l, [1, 2, 3]) })) return '';
  var bang = function (ten, ls) { ls = ls.filter(function (l) { return tong(l, [1, 2, 3]) }); return ls.length ? '<table class="gyBang"><tr><th>' + ten + '</th><th class="r">Rất tốt</th><th class="r">Ổn</th><th class="r">Chưa tốt</th></tr>' + ls.map(function (l) { return '<tr><td>' + gyTen(l) + '</td>' + [3, 2, 1].map(function (m) { return '<td class="r">' + (o[l + m] || 0) + '</td>' }).join('') + '</tr>' }).join('') + '</table>' : '' };
  return '<details class="the gyLyDo"' + (GY_MOLY ? ' open' : '') + ' ontoggle="GY_MOLY=this.open"><summary><b>Lý do</b><span class="nho">' + [khen && 'Khen: ' + khen, che && 'Cần tốt hơn: ' + che].filter(Boolean).map(function (x) { return '<span class="cum">' + x + '</span>' }).join(' ') + '</span></summary><div class="gyHai">' +
    GY_LY.map(function (g, i) { return bang(g[1], g[2].map(function (l) { return l[0] }).concat(i ? ['khac'] : [])) }).join('') + '</div></details>';
}
// câu khách thấy trên album /a/ theo mức (a/index.html gyLyD / gyOnD / gyTotD)
var GY_CAU = { 1: { cho: 'Chờ lâu, không ai báo', hd: 'Không được hướng dẫn cách chụp', td: 'Thái độ chưa nhiệt tình', may: 'Máy đơ, phải chụp lại', in: 'Ảnh in mờ, lệch màu, lỗi khung', al: 'Album, video thiếu hoặc chậm', phong: 'Phụ kiện, phòng chụp chưa sạch', mau: 'Màu ảnh, phông nền không đẹp' },
  2: { cho: 'Muốn được đón nhanh hơn', hd: 'Muốn được hướng dẫn kỹ hơn', td: 'Muốn nhân viên niềm nở hơn', may: 'Muốn máy chạy mượt hơn', in: 'Muốn ảnh in đẹp hơn', al: 'Muốn nhận album, video nhanh hơn', phong: 'Muốn phụ kiện, phòng chụp sạch đẹp hơn', mau: 'Muốn màu ảnh, phông nền đẹp hơn' },
  3: { cho: 'Được đón ngay', hd: 'Hướng dẫn tạo dáng nhiệt tình', td: 'Nhân viên thân thiện, vui vẻ', may: 'Máy chụp dễ dùng', in: 'Ảnh in đẹp, rõ nét', al: 'Nhận album, video nhanh', phong: 'Phụ kiện đẹp, phòng chụp sạch sẽ', mau: 'Màu ảnh, phông nền đẹp' } };
var GY_CAU_SB = {
  1: { cho: 'Chờ lâu, không được gọi vào phòng', hd: 'Không được hướng dẫn chụp tận tình', may: 'Màn hình, remote, đồng hồ có vấn đề' },
  2: { cho: 'Muốn được gọi vào phòng sớm hơn', hd: 'Muốn được hướng dẫn chụp kỹ hơn', may: 'Muốn màn hình, remote, đồng hồ dễ dùng hơn' },
  3: { cho: 'Được gọi vào phòng sớm', hd: 'Hướng dẫn chụp tận tình', td: 'Nhân viên nhiệt tình, vui vẻ', may: 'Màn hình, remote, đồng hồ dễ dùng' } };
// 12/12 (Hào): góp ý kèm ảnh của khách – bản in thu nhỏ + nút mở đúng phiên chụp (máy, phòng, từng ảnh) để đối chiếu lời chê.
// Ảnh nằm trong album nên chỉ xem được trong luu_anh.album_booth_ngay ngày kể từ lúc chụp.
function gyAnh(g, G) {
  if (!g.album) return '';
  if (!gyCoAnh(g)) return '<p class="nho">Album đã hết hạn, không còn ảnh để xem.</p>';
  var mo = 'gyMoPh(\'' + esc(g.album) + '\',\'' + esc(gyLuc(g).slice(0, 10)) + '\')';
  return '<div class="gyAnh">' + (G ? '<img decoding="async" src="' + esc(G + '/f/' + g.album + '/nho.jpg') + '" alt="Bản in" onerror="this.remove()" onclick="' + mo + '">' : '') +
    '<button class="n" onclick="' + mo + '">Xem ảnh và phiên chụp ›</button></div>';
}
// 18/12 (Hào): mở ảnh từ Góp ý rồi vuốt phải (hoặc nút quay lại của máy) → về đúng thẻ góp ý đó, không về danh sách Phiên chụp.
// PH_TU_GY = album đang xem từ Góp ý; history.pushState để nút/cử chỉ Back của điện thoại cũng quay về.
var PH_TU_GY = '', GY_VE = '', GY_DAY = false;
function gyMoPh(al, ng) {
  var gk = GY_HIEN.filter(function (g) { return g.album === al })[0]; if (gk && (kemDuoc() || TRONG_KEM)) { gyKem(gk, $('gy-' + al)); return; }
  var hn = ngay(new Date()), t = new Date(); t.setDate(t.getDate() - 6);
  PH_KY = ng === hn ? 'nay' : ng >= ngay(t) ? '7' : ng.slice(0, 7) === hn.slice(0, 7) ? 'thang' : 'thangtruoc';
  PH_TIM = al; PH_PHONG = ''; PH_CANH = false; PH_TEST = false; PH_MO1 = true; PH_TU_GY = al; GY_VE = al;
  try { history.pushState(null, '', '#gy'); GY_DAY = true; } catch (e) { GY_DAY = false; }
  if ($('gyCt')) $('gyCt').classList.remove('mo');   // quay lại là thấy danh sách, không phải lớp chi tiết đang mở
  tab('ph');
}
function gyQuayLai() {   // nút "‹ Góp ý khách" / vuốt phải ở chi tiết phiên
  if (!PH_TU_GY) return; PH_TU_GY = '';
  if (GY_DAY) { history.back(); return; }   // popstate bên dưới mở lại Góp ý
  tab('gy'); gyVeLai();
}
function gyVeLai() {   // cuộn tới thẻ góp ý vừa mở ảnh + nháy nhẹ
  if (!GY_VE || $('gy').hidden) return; var c = $('gy-' + GY_VE); if (!c) return;
  c.scrollIntoView({ block: 'center' }); c.classList.remove('gyNhay'); void c.offsetWidth; c.classList.add('gyNhay');
}
window.addEventListener('popstate', function () {
  if (!GY_DAY || location.hash !== '#gy' || $('ph').hidden) return;
  GY_DAY = false; PH_TU_GY = ''; tab('gy'); gyVeLai();
});
// Khách bí mật: anh Hào tạo link dùng 1 lần cho từng lượt (quản lý chi nhánh không thấy mục này). Người đi chụp quét QR ảnh in để gắn đúng phiên.
var KBM_CAU = ['Chào trong 10 giây đầu', 'Giới thiệu phòng, gói', 'Hướng dẫn tạo dáng', 'Hỏi cần thêm gì', 'Giải thích khi phải chờ', 'Quầy, phòng gọn', 'Cất điện thoại riêng', 'Tiễn, nhắc lấy album'];
var KBM_CN = 'CN1', KBM_MOI = null, KBM_MO = false;
function veKbm() {
  dangTai('kbm');
  goi('kbmDS', {}).then(function (ds) {
    var cho = ds.filter(function (k) { return k.tt === 'cho' }), conDung = ds.filter(function (k) { return !k.gui && !k.het }).length;
    DG_TOM.kbm = cho.length; dgVeTom();
    var h = '<h3 class="dgTieu">Khách bí mật<span class="nho">' + (cho.length ? cho.length + ' phiếu chờ duyệt' : 'không có phiếu chờ') + (conDung ? ' | ' + conDung + ' link chưa dùng' : '') + '</span></h3>' +
      (KBM_MOI ? '<p class="the" style="margin:0 0 10px">Link mới: <b style="font-weight:500;word-break:break-all">' + esc(KBM_MOI) + '</b> <button class="n" onclick="navigator.clipboard&&navigator.clipboard.writeText(\'' + esc(KBM_MOI) + '\');bao(\'Đã sao chép\')">Sao chép</button></p>' : '') +
      '<details class="the dgGap"' + (KBM_MO ? ' open' : '') + ' ontoggle="KBM_MO=this.open"><summary>Tạo link cho người đi chụp</summary><p class="nho" style="margin:8px 0 12px">Mỗi lượt 1 link, dùng 1 lần, hết hạn 23:59 ngày đi chụp. Chọn ngày giờ ngẫu nhiên, 2–3 lượt mỗi chi nhánh mỗi tháng.</p><div class="chip" style="margin-bottom:10px">' + CN.map(function (c) { return '<button class="' + (KBM_CN === c ? 'on' : '') + '" onclick="KBM_CN=\'' + c + '\';veKbm()">' + c + '</button>' }).join('') + '</div>' +
      '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center"><input id="kbmNgay" type="date" value="' + ngay(new Date()) + '" min="' + ngay(new Date()) + '"><span class="nho">từ</span><input id="kbmTu" type="time" value="14:00"><span class="nho">đến</span><input id="kbmDen" type="time" value="18:00">' +
      '<input id="kbmGhi" placeholder="Ghi chú cho anh (người đi chụp, phí)" style="flex:1;min-width:200px"><button class="n chinh" onclick="kbmTao()">Tạo link</button></div></details>';
    h += (cho.map(function (k) {
      var co = k.tl.filter(function (x) { return x === 1 }).length;
      return '<div class="the"><p style="margin:0 0 6px"><b style="font-weight:500">' + lkKem('ph', { al: k.album, ngay: k.luc_chup.slice(0, 10) || k.ngay }, esc(thuNgay(k.ngay)) + ' ' + esc(k.luc_chup.slice(11, 16)) + ' | ' + esc(k.cn) + ' | ' + esc(k.phong)) + '</b>' + (k.lech ? ' <span class="nho" style="color:var(--do)">ngoài khung giờ dự kiến</span>' : '') + '</p>' +
        '<p class="nho" style="margin:0 0 10px">Trong ca: ' + esc(k.nv.join(', ') || 'không có ai vào ca trên app') + (k.ghi_chu ? ' | ' + esc(k.ghi_chu) : '') + '</p>' +
        '<p style="margin:0 0 4px">Đạt ' + co + '/8</p><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:2px 16px;font-size:14px">' + KBM_CAU.map(function (c, i) { return '<span style="color:' + (k.tl[i] ? 'var(--la)' : 'var(--do)') + '">' + (k.tl[i] ? 'Có' : 'Không') + ' | ' + esc(c) + '</span>' }).join('') + '</div>' +
        '<p style="margin:10px 0 4px" class="nho">Trải nghiệm</p><p style="margin:0">' + esc(k.trai_nghiem) + '</p><p style="margin:10px 0 4px" class="nho">Nhân viên để lại ấn tượng</p><p style="margin:0 0 12px">' + esc(k.nhan_vien) + '</p>' +
        '<button class="n chinh" onclick="kbmDuyet(\'' + k.ma + '\',\'tinh\')">Tính</button> <button class="n" onclick="kbmDuyet(\'' + k.ma + '\',\'bo\')">Bỏ qua</button> <span class="nho">Bỏ qua khi ca đông bất thường hoặc máy hỏng</span></div>' }).join(''));
    h += '<details class="the dgGap"><summary>Tất cả link (' + ds.length + ')</summary><div class="cuon" style="margin-top:8px"><table><tr><th>Ngày</th><th>CN</th><th>Khung giờ</th><th>Ghi chú</th><th>Tình trạng</th><th></th></tr>' +
      (ds.map(function (k) { var tt = k.tt === 'tinh' ? 'Đã tính' : k.tt === 'bo' ? 'Bỏ qua' : k.tt === 'cho' ? 'Chờ duyệt' : k.het ? 'Hết hạn, chưa dùng' : k.album ? 'Đã quét QR, chưa gửi' : 'Chưa dùng';
        return '<tr><td>' + esc(thuNgay(k.ngay)) + '</td><td>' + esc(k.cn) + '</td><td>' + esc(k.tu) + '–' + esc(k.den) + '</td><td>' + esc(k.ghi_chu) + '</td><td>' + tt + '</td><td>' +
          (!k.gui && !k.het ? '<button class="n" onclick="navigator.clipboard&&navigator.clipboard.writeText(\'https://mirafilm.vn/kbm/#' + k.ma + '\');bao(\'Đã sao chép\')">Sao chép link</button> <button class="n do" onclick="kbmXoa(\'' + k.ma + '\')">Huỷ</button>' : '') + '</td></tr>' }).join('') ||
        '<tr><td colspan="6" class="nho" style="padding:14px">Chưa tạo link nào.</td></tr>') + '</table></div></details>';
    $('kbm').innerHTML = h;
  }, function (e) { $('kbm').innerHTML = ''; DG_TOM.kbm = 'loi'; dgVeTom(); bao(e.message) });
}
function kbmTao() { goi('kbmTao', { cn: KBM_CN, ngay: $('kbmNgay').value, tu: $('kbmTu').value, den: $('kbmDen').value, ghi_chu: $('kbmGhi').value }).then(function (r) { KBM_MOI = r.link; veKbm(); }, function (e) { bao(e.message) }); }
function kbmDuyet(ma, tt) { goi('kbmDuyet', { ma: ma, tt: tt }).then(function () { bao(tt === 'tinh' ? 'Đã tính phiếu' : 'Đã bỏ qua phiếu'); veKbm(); }, function (e) { bao(e.message) }); }
function kbmXoa(ma) { goi('kbmXoa', { ma: ma }).then(function () { bao('Đã huỷ link'); veKbm(); }, function (e) { bao(e.message) }); }
// Soi camera (Hào 08/12): camera chỉ lưu 1–2 ngày → 6h sáng mỗi ngày máy chủ bốc từ ca hôm qua, khung 10 phút doanh thu > 500k (CN chưa go live: ca doanh thu cao nhất).
// Giao 1 quản lý: 70% chi nhánh mình phụ trách, 30% chi nhánh khác. Hạn soi hết ngày bốc. Tên người trong ca hiện sau khi gửi.
var SOI_TL = {};
function soiPh(s) { return CN.indexOf(s.cn) < 0 ? esc(s.tu) + '–' + esc(s.den) : lkKem('ph', { cn: s.cn, ngay: s.ngay, gio: [s.ngay + ' ' + s.tu + ':00', s.ngay + ' ' + s.den + ':59'], ten: s.tu + '–' + s.den }, esc(s.tu) + '–' + esc(s.den)); }   // 24/12: khách chụp trong đúng 10 phút đó
function veSoi() {
  dangTai('soi');
  goi('soiDS', {}).then(function (d) {
    SOI_CAU = d.cau; SOI_TD = d.td;
    var la = TOI && TOI.vai === 'admin', cho = d.ds.filter(function (s) { return !s.tt }), xong = d.ds.filter(function (s) { return s.tt });
    DG_TOM.soi = cho.length; DG_TOM.soiXong = xong.filter(function (s) { return s.tt === 'xong' }).length; dgVeTom();
    var h = '<h3 class="dgTieu">Soi camera<span class="nho">' + (cho.length ? cho.length + ' ca chờ soi hôm nay' : 'không có ca chờ soi') + '</span></h3>' +
      (cho.length || !la ? '<p class="nho" style="margin:-4px 0 10px">6 giờ sáng máy chủ chọn 10 phút đông khách của ca hôm qua. Soi trong hôm nay vì camera chỉ lưu 1–2 ngày. Tên người trong ca hiện sau khi gửi.</p>' : '');
    h += (cho.map(function (s) {
      var tl = SOI_TL[s.id] || (SOI_TL[s.id] = d.cau.map(function () { return undefined }));
      return '<div class="the"><p style="margin:0 0 10px"><b style="font-weight:500">' + esc(thuNgay(s.ngay)) + ' | ' + esc(s.cn) + ' | ' + esc(s.ca) + '</b> <span class="nho">xem camera ' + soiPh(s) + '</span></p><p class="nho" style="margin:-6px 0 10px">' + (s.het === d.hom ? 'Hạn: hết hôm nay' : 'Hạn: hết ' + esc(thuNgay(s.het))) + ' | ' + (s.kieu === 'phien' ? 'Doanh thu 10 phút ' : 'Doanh thu cả ca ') + tien(s.dt) + (la ? ' | Giao: ' + esc(s.giao || 'chưa có quản lý') : '') + '</p>' +
        d.cau.map(function (c, i) { var td = d.td.indexOf(i) >= 0;
          return (i === 0 ? '<p class="nho" style="margin:0 0 4px">Quy trình</p>' : i === d.td[0] ? '<p class="nho" style="margin:12px 0 4px">Thái độ với khách (chọn Không thấy nếu 10 phút đó không có khách)</p>' : '') +
            '<div class="soiDong"><span>' + esc(c) + '</span><span class="chip" style="margin:0">' + [[1, 'Có'], [0, 'Không']].concat(td ? [[null, 'Không thấy']] : []).map(function (x) {
              return '<button class="' + (tl[i] === x[0] ? 'on' : '') + '" onclick="soiChon(' + s.id + ',' + i + ',' + x[0] + ')">' + x[1] + '</button>' }).join('') + '</span></div>' }).join('') +
        '<textarea id="soiGhi' + s.id + '" rows="2" placeholder="1 hành vi cụ thể bạn thấy, khen trước" style="width:100%;margin:12px 0 10px;box-sizing:border-box"></textarea>' +
        '<button class="n chinh" onclick="soiGui(' + s.id + ')">Gửi</button> <button class="n" onclick="soiBo(' + s.id + ')">Không xem được camera</button></div>' }).join(''));
    h += '<details class="the dgGap"><summary>Đã soi 4 tuần (' + xong.length + ')</summary><div class="cuon" style="margin-top:8px"><table><tr><th>Ca</th><th>Người soi</th><th class="r">Quy trình</th><th class="r">Thái độ</th><th>Ghi</th><th>Trong ca</th></tr>' +
      (xong.map(function (s) { var tl = s.tl || [], qt = tl.slice(0, 5), td = d.td.map(function (i) { return tl[i] }).filter(function (x) { return x === 0 || x === 1 });
        return '<tr><td>' + esc(thuNgay(s.ngay)) + ' | ' + esc(s.cn) + '<div class="nho">' + esc(s.ca) + ' | ' + soiPh(s) + '</div></td><td>' + esc(s.nguoi || s.giao || '') + '</td>' +
          (s.tt === 'bo' || s.tt === 'het' ? '<td colspan="2" class="r nho">' + (s.tt === 'bo' ? 'Không xem được' : 'Quá hạn, chưa soi') + '</td>' : '<td class="r">' + qt.filter(function (x) { return x === 1 }).length + '/5</td><td class="r">' + (td.length ? td.filter(function (x) { return x === 1 }).length + '/' + td.length : 'Không thấy') + '</td>') +
          '<td style="max-width:260px">' + esc(s.ghi || '') + '</td><td>' + esc((s.nv || []).join(', ') || '–') + '</td></tr>' }).join('') ||
        '<tr><td colspan="6" class="nho" style="padding:14px">Chưa có lượt soi nào.</td></tr>') + '</table></div></details>';
    $('soi').innerHTML = h;
  }, function (e) { $('soi').innerHTML = ''; DG_TOM.soi = 'loi'; dgVeTom(); bao(e.message) });
}
var SOI_CAU = [], SOI_TD = [];
function soiChon(id, i, v) { SOI_TL[id][i] = v; veSoiLai(id); }
function veSoiLai(id) {   // vẽ lại nút đã chọn mà không gọi lại máy chủ
  var the = $('soiGhi' + id).closest('.the'); [].forEach.call(the.querySelectorAll('.soiDong'), function (d, i) {
    [].forEach.call(d.querySelectorAll('button'), function (b, j) { var v = [1, 0, null][j]; b.classList.toggle('on', SOI_TL[id][i] === v) }) });
}
function soiGui(id) {
  var tl = SOI_TL[id].map(function (x) { return x === undefined ? null : x });
  if (SOI_TL[id].some(function (x) { return x === undefined })) { bao('Trả lời đủ ' + SOI_CAU.length + ' câu'); return; }
  goi('soiGui', { id: id, tl: tl, ghi: $('soiGhi' + id).value }).then(function () { delete SOI_TL[id]; bao('Đã gửi lượt soi'); veSoi(); }, function (e) { bao(e.message) });
}
function soiBo(id) { goi('soiGui', { id: id, khongXem: 1, ghi: $('soiGhi' + id).value }).then(function () { bao('Đã ghi: không xem được camera'); veSoi(); }, function (e) { bao(e.message) }); }

// Review Google (08/12): quản lý nhập tay review có nêu tên nhân viên ở chi nhánh mình. Máy chủ tự xét điều kiện tính (Hào 07/12).
var RV_CN = '', RV_SAO = 0, RV_NV = [], RV_D = null;
function veRv() {
  dangTai('rv');
  goi('rvDS', {}).then(function (d) {
    RV_D = d; var cns = Object.keys(d.nv); if (cns.indexOf(RV_CN) < 0) RV_CN = cns[0] || '';
    var la = TOI && TOI.vai === 'admin', nv = d.nv[RV_CN] || [];
    // 18/12 (Hào): Review Google gần như không dùng → gọn: 1 dòng tóm tắt 30 ngày, chỉ hiện review nêu tên nhân viên / được tính / bị gắn cờ; còn lại gập
    var t30 = cong(ngay(new Date()), -29), ds30 = d.ds.filter(function (r) { return r.ngay >= t30 }), sao30 = ds30.reduce(function (a, r) { return a + r.sao }, 0);
    var noi = d.ds.filter(function (r) { return r.ngay >= t30 && (r.nv.length || r.tinh || /cờ/i.test(r.co || '')) });
    DG_TOM.rv = ds30.filter(function (r) { return r.tinh }).length; dgVeTom();
    var h = '<h3 class="dgTieu">Review Google<span class="nho">30 ngày: ' + ds30.length + ' review' + (ds30.length ? ' | TB ' + (sao30 / ds30.length).toFixed(1).replace('.', ',') + ' sao' : '') + ' | ' + noi.length + ' nêu tên nhân viên</span></h3>' +
      '<div id="rvGG" class="the rvGon"><p class="nho" style="margin:0">Đang kiểm tra kết nối Google…</p></div>';
    var RV_FORM = '<div><div class="chip" style="margin-bottom:10px">' + cns.map(function (c) { return '<button class="' + (RV_CN === c ? 'on' : '') + '" onclick="RV_CN=\'' + c + '\';RV_NV=[];veRv()">' + c + '</button>' }).join('') + '</div>' +
      '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:10px"><input id="rvNgay" type="date" value="' + ngay(new Date()) + '" max="' + ngay(new Date()) + '"><span class="chip" style="margin:0" id="rvSao">' + [1, 2, 3, 4, 5].map(function (s) { return '<button class="' + (RV_SAO === s ? 'on' : '') + '" onclick="RV_SAO=' + s + ';rvVeSao()">' + s + ' sao</button>' }).join('') + '</span></div>' +
      '<textarea id="rvNd" rows="3" placeholder="Dán nội dung review" style="width:100%;box-sizing:border-box;margin-bottom:10px"></textarea>' +
      '<p class="nho" style="margin:0 0 4px">Nhân viên được nêu tên</p><div class="chip" id="rvNv">' + (nv.map(function (x) { return '<button class="' + (RV_NV.indexOf(x.email) >= 0 ? 'on' : '') + '" onclick="rvChonNv(\'' + esc(x.email) + '\')">' + esc(x.ten) + '</button>' }).join('') || '<span class="nho">Chưa có nhân viên ở chi nhánh này</span>') + '</div>' +
      '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center"><input id="rvTk" placeholder="Tên tài khoản" style="width:170px"><input id="rvSo" type="number" min="0" placeholder="Số review của tài khoản" style="width:200px"><input id="rvLink" placeholder="Link review" style="flex:1;min-width:180px"><button class="n chinh" onclick="rvThem()">Lưu</button></div></div></div></details>';
    h += noi.length ? noi.map(function (r) {
      return '<div class="the rvThe"><div class="gyDau"><span>' + lkKem('vc', { cn: r.cn, ngay: r.ngay }, esc(thuNgay(r.ngay)) + ' | ' + esc(r.cn)) + ' | ' + '★'.repeat(r.sao) + '</span><b class="' + (r.tinh ? 'm3' : 'm1') + '">' + (r.tinh ? 'Tính' : 'Không tính') + '</b></div>' +
        '<p>' + esc(r.nd) + '</p><p class="nho">Nhân viên: ' + esc(r.nv.join(', ') || '–') + (r.co ? ' | ' + esc(r.co) : '') + (r.sua ? ' | ' + esc(r.sua) : '') + '</p>' +
        (la ? '<p style="margin-top:8px"><button class="n" onclick="rvEp(' + r.id + ',\'' + (r.tinh ? 'bo' : 'tinh') + '\')">' + (r.tinh ? 'Không tính' : 'Cho tính') + '</button></p>' : '') + '</div>' }).join('')
      : '<p class="nho" style="margin:0 0 10px">30 ngày qua chưa có review nào nêu tên nhân viên.</p>';
    h += '<details class="the dgGap"><summary>Tất cả review (' + d.ds.length + ')</summary><div class="cuon" style="margin-top:8px"><table><tr><th>Ngày</th><th class="r">Sao</th><th>Nội dung</th><th>Nhân viên</th><th>Tính</th>' + (la ? '<th></th>' : '') + '</tr>' +
      (d.ds.map(function (r) {
        return '<tr><td>' + lkKem('vc', { cn: r.cn, ngay: r.ngay }, esc(thuNgay(r.ngay))) + '<div class="nho">' + esc(r.cn) + ' | ' + esc(r.nguoi || '') + '</div></td><td class="r">' + r.sao + '</td><td style="max-width:300px">' + esc(r.nd) + '<div class="nho">' + esc(r.tai_khoan || '') + (r.so_review ? ' | ' + r.so_review + ' review' : '') + (r.link ? ' | <a href="' + esc(r.link) + '" target="_blank" rel="noopener">mở</a>' : '') + '</div></td><td>' + esc(r.nv.join(', ') || '–') + '</td>' +
          '<td>' + (r.tinh ? 'Tính' : '<span style="color:var(--do)">Không tính</span>') + (r.co ? '<div class="nho">' + esc(r.co) + '</div>' : '') + (r.sua ? '<div class="nho">' + esc(r.sua) + '</div>' : '') + '</td>' +
          (la ? '<td style="white-space:nowrap"><button class="n" onclick="rvEp(' + r.id + ',\'' + (r.tinh ? 'bo' : 'tinh') + '\')">' + (r.tinh ? 'Không tính' : 'Cho tính') + '</button> <button class="n do" onclick="rvXoa(' + r.id + ')">Xoá</button></td>' : '') + '</tr>' }).join('') ||
        '<tr><td colspan="6" class="nho" style="padding:14px">Chưa có review nào.</td></tr>') + '</table></div>' +
      '<details style="margin-top:12px"><summary class="nho" style="cursor:pointer">Nhập tay một review</summary><div style="margin-top:12px">' + RV_FORM + '</details>';
    $('rv').innerHTML = h; rvGG();
  }, function (e) { $('rv').innerHTML = ''; DG_TOM.rv = 'loi'; dgVeTom(); bao(e.message) });
}
// 14/12: kết nối Google Business Profile (admin đăng nhập 1 lần), máy chủ tự kéo review 7h05 mỗi sáng
var GG_KQ = '';
function rvGG() {
  goi('ggTT', {}).then(function (t) {
    var kq = { ok: 'Đã kết nối Google. Bấm Kéo ngay để lấy review lần đầu.', loi: 'Kết nối chưa thành công, anh bấm Kết nối Google lại.', huy: 'Anh đã huỷ đăng nhập Google.' }[GG_KQ]; GG_KQ = '';
    var k = t.keo, h = (kq ? '<p style="margin:0 0 8px">' + kq + '</p>' : '');
    if (!t.khoa) h += '<p class="nho" style="margin:0">Chưa có khoá GG_CLIENT_ID / GG_CLIENT_SECRET trên Cloudflare.</p>';
    else if (!t.ket_noi) h += '<p style="margin:0 0 10px">Chưa kết nối Google. Đăng nhập bằng tài khoản đang quản lý hồ sơ Google của Mirafilm.</p><button class="n chinh" onclick="ggKetNoi()">Kết nối Google</button>';
    else h += '<div style="display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;justify-content:space-between"><span>Đã kết nối Google' + (k ? ' | Lần kéo cuối ' + esc(lucNgan(k.luc)) + ', ' + k.moi + ' review mới' : ' | Chưa kéo lần nào') + '</span><span><button class="n chinh" onclick="ggKeo(this)">Kéo ngay</button> <button class="n" onclick="ggKetNoi()">Kết nối lại</button></span></div>' +
      (k && k.vi_tri && k.vi_tri.some(function (v) { return !v.cn }) ? '<p class="nho" style="margin:8px 0 0">Chưa khớp chi nhánh: ' + esc(k.vi_tri.filter(function (v) { return !v.cn }).map(function (v) { return v.ten }).join(', ')) + '</p>' : '');
    if ($('rvGG')) $('rvGG').innerHTML = h;
  }, function (e) { if ($('rvGG')) $('rvGG').innerHTML = '<p class="nho" style="margin:0">' + esc(e.message) + '</p>'; });
}
function ggKetNoi() { goi('ggKetNoi', {}).then(function (r) { location.href = r.url; }, function (e) { bao(e.message) }); }
function ggKeo(b) { b.disabled = true; b.textContent = 'Đang kéo…'; goi('ggKeo', {}).then(function (r) { bao('Đã kéo: ' + r.moi + ' review mới, ' + r.sua + ' cập nhật'); veRv(); }, function (e) { bao(e.message); b.disabled = false; b.textContent = 'Kéo ngay'; }); }
function rvVeSao() { [].forEach.call($('rvSao').querySelectorAll('button'), function (b, i) { b.classList.toggle('on', i + 1 === RV_SAO) }); }
function rvChonNv(e) { var i = RV_NV.indexOf(e); if (i >= 0) RV_NV.splice(i, 1); else RV_NV.push(e); [].forEach.call($('rvNv').querySelectorAll('button'), function (b, j) { b.classList.toggle('on', RV_NV.indexOf(RV_D.nv[RV_CN][j].email) >= 0) }); }
function rvThem() {
  goi('rvThem', { cn: RV_CN, ngay: $('rvNgay').value, sao: RV_SAO, nd: $('rvNd').value, nv: RV_NV, tai_khoan: $('rvTk').value, so_review: $('rvSo').value, link: $('rvLink').value })
    .then(function (r) { RV_SAO = 0; RV_NV = []; bao(r.tinh ? 'Đã lưu, review được tính' : 'Đã lưu, chưa tính: ' + r.co); veRv(); }, function (e) { bao(e.message) });
}
function rvEp(id, ep) { var r = RV_D.ds.filter(function (x) { return x.id === id })[0]; if (!r) return;
  goi('rvThem', { id: id, ep: ep, cn: r.cn, ngay: r.ngay, sao: r.sao, nd: r.nd, tai_khoan: r.tai_khoan, so_review: r.so_review, link: r.link, nv: (RV_D.nv[r.cn] || []).filter(function (x) { return r.nv.indexOf(x.ten) >= 0 }).map(function (x) { return x.email }) })
    .then(function () { veRv(); }, function (e) { bao(e.message) }); }
function rvXoa(id) { goi('rvXoa', { id: id }).then(function () { bao('Đã xoá'); veRv(); }, function (e) { bao(e.message) }); }

// ================= ĐÁNH GIÁ NV (18/12, Hào): Soi camera + Khách bí mật + Review Google trên 1 tab =================
// Quản lý chỉ thấy phần Soi camera (lượt giao cho mình). Admin thấy cả 3, đầu tab 3 ô tóm tắt bấm để cuộn tới phần đó.
var DG_CUON = '', DG_TOM = {};
function veDg() {
  var la = TOI && TOI.vai === 'admin', e = $('dg');
  if (!$('soi') || !!$('rv') !== la) {
    DG_TOM = {};
    e.innerHTML = '<h2>Đánh giá NV</h2><div id="soi" class="dgPhan"></div>' + (la ? '<div id="kbm" class="dgPhan"></div><div id="rv" class="dgPhan"></div>' : '');
    if (DG_CUON) { mgDat('dg', DG_CUON); DG_CUON = ''; }
    if (la) mucGon('dg', [['soi', 'Soi camera'], ['kbm', 'Khách bí mật'], ['rv', 'Review Google']].map(function (x) { return { k: x[0], ten: x[1], el: [$(x[0])], tom: function () { return dgTom(x[0]) } } }));   // 24/12: 3 ô số cũ thành 3 dòng
  }
  if (DG_CUON) { if ($('mg-dg') && MG_MO.dg !== DG_CUON) mgMo('dg', DG_CUON); DG_CUON = ''; }
  veSoi(); if (la) { veKbm(); veRv(); }
}
function dgTom(k) {   // dòng tóm tắt 3 mục (chưa tải xong thì ghi Đang tải)
  var v = DG_TOM[k]; if (v == null) return { tt: '', chu: 'Đang tải…' };
  if (v === 'loi') return { tt: 'vang', chu: 'Chưa tải được' };
  if (k === 'soi') return { tt: v ? 'vang' : 'la', chu: (v ? v + ' ca chờ soi hôm nay' : 'Không còn ca chờ soi') + ' | 4 tuần soi ' + DG_TOM.soiXong + ' lượt' };
  if (k === 'kbm') return { tt: v ? 'vang' : 'la', chu: v ? v + ' phiếu chờ duyệt' : 'Không có phiếu chờ' };
  return { tt: 'la', chu: '30 ngày: ' + v + ' review được tính' };
}
function dgVeTom() { mgTom('dg'); }

// Điểm tuần (08/12): chỉ anh xem trong giai đoạn im lặng. 8 tuần gần nhất, ngưỡng tuyệt đối; thành phần chưa có dữ liệu thì bỏ, chia lại tỷ trọng.
var DT_MO = '';
var DT_TEN = { dung_gio: 'Đúng giờ', giu_ca: 'Giữ ca', ket: 'Két khớp', tick: 'Tick việc', xoay: 'Xoay gấp', kbm: 'Khách bí mật', album: 'Album', cam: 'Camera', gg: 'Google' };
function veDt() {
  dangTai('dt');
  goi('diemTuan', {}).then(function (d) { DT_D = d; veDtVe(d); }, function (e) { $('dt').innerHTML = ''; bao(e.message) });
}
function veDtVe(d) {
  {
    var ng = d.nguong, nhom = ['Đủ điều kiện', 'Bình thường', 'Chưa đủ ý kiến khách', 'Cần hỗ trợ', 'Chưa đủ dữ liệu'], dem = {};
    d.ds.forEach(function (x) { dem[x.nhom] = (dem[x.nhom] || 0) + 1 });
    var so = function (v, nguong) { return v == null ? '<span class="nho">–</span>' : '<span' + (nguong && v < nguong ? ' style="color:var(--do)"' : '') + '>' + v + '</span>' };
    var h = '<h2>Điểm tuần</h2><p class="nho" style="margin:-8px 0 14px">Tính trên 8 tuần gần nhất. Đủ điều kiện ca đông khi Tin cậy từ ' + ng.tc + ' và Phục vụ khách từ ' + ng.pv + '. Dưới ' + ng.soCa + ' ca hoặc vào làm chưa đủ ' + ng.tuanVao + ' tuần là Chưa đủ dữ liệu. Giai đoạn này chỉ anh xem, nhân viên chưa thấy.</p>' +
      '<div class="kpi">' + nhom.map(function (n) { return '<div><span>' + n + '</span><b>' + (dem[n] || 0) + '</b></div>' }).join('') + '</div>' +
      // 18/12 (Hào): điện thoại bấm 1 người phải mở chi tiết ngay dưới ô đó → danh sách div (không dùng bảng đổi thành thẻ), mở/đóng tại chỗ không vẽ lại
      '<div class="the dtBang"><div class="dtHang dtTieu"><span>Nhân viên</span><span class="r">Ca</span><span class="r">Tin cậy</span><span class="r">Phục vụ khách</span><span>Nhóm</span></div>' +
      (d.ds.map(function (x, i) {
        return '<div class="dtNv' + (DT_MO === x.ten ? ' mo' : '') + '" data-ten="' + esc(x.ten) + '"><button class="dtHang" onclick="dtMo(this)" aria-expanded="' + (DT_MO === x.ten) + '"><span class="dtTen"><b>' + esc(x.ten) + '</b><small class="nho">' + esc(x.cn) + '</small></span>' +
          '<span class="r" data-l="Ca">' + x.so_ca + '</span><span class="r" data-l="Tin cậy">' + so(x.tc, ng.tc) + '</span><span class="r" data-l="Phục vụ khách">' + so(x.pv, ng.pv) + '</span><span class="dtNhom" data-l="Nhóm">' + esc(x.nhom) + '</span></button>' +
          '<div class="dtCt">' + dtChiTiet(x, d.trong) + '</div></div>' }).join('') ||
        '<p class="nho" style="padding:14px">Chưa có dữ liệu ca nào.</p>') + '</div><p class="nho">Bấm vào một người để xem từng thành phần.</p>';
    var tuan = {}; d.ls.forEach(function (x) { (tuan[x.tuan] = tuan[x.tuan] || []).push(x) });
    var ks = Object.keys(tuan).sort().reverse();
    h += '<h3 style="margin:18px 0 8px">Các tuần đã chốt</h3><div class="the" style="padding:6px 8px"><div class="cuon"><table><tr><th>Tuần từ</th>' + nhom.map(function (n) { return '<th class="r">' + n + '</th>' }).join('') + '</tr>' +
      (ks.map(function (t) { return '<tr><td>' + esc(thuNgay(t)) + '</td>' + nhom.map(function (n) { return '<td class="r">' + tuan[t].filter(function (x) { return x.nhom === n }).length + '</td>' }).join('') + '</tr>' }).join('') ||
        '<tr><td colspan="6" class="nho" style="padding:14px">Máy chủ chốt điểm 0:10 sáng thứ Hai hằng tuần.</td></tr>') + '</table></div></div>';
    $('dt').innerHTML = h;
  }
}
var DT_D = null;
function veDtLai() { veDtVe(DT_D); }
function dtMo(b) {   // mở/đóng chi tiết ngay dưới người vừa bấm, đóng người đang mở trước đó
  var nv = b.parentNode, mo = !nv.classList.contains('mo');
  [].forEach.call(document.querySelectorAll('#dt .dtNv.mo'), function (x) { x.classList.remove('mo'); x.firstChild.setAttribute('aria-expanded', 'false') });
  nv.classList.toggle('mo', mo); b.setAttribute('aria-expanded', String(mo)); DT_MO = mo ? nv.getAttribute('data-ten') : '';
  if (mo && DT_HEP.matches) { var r = b.getBoundingClientRect(); if (r.top < 0 || r.top > innerHeight * 0.6) b.scrollIntoView({ block: 'start', behavior: 'smooth' }); }
}
function dtNoi(x, c) {   // 24/12: từng thành phần điểm → nơi có số gốc
  var cn = (/CN\d/.exec(x.cn) || [''])[0], hn = ngay(new Date()), t8 = { ngay: cong(hn, -55), den: hn, nv: x.ten }, t4 = { ngay: cong(hn, -27), den: hn, cn: cn, nv: x.ten };   // két: 4 tuần, một chi nhánh (đối soát hỏi máy chủ theo từng ca)
  var d = { dung_gio: ['vc', { cn: cn }], giu_ca: ['vc', { cn: cn }], xoay: ['vc', { cn: cn }], ket: ['ds', t4], album: ['gy', t8], kbm: ['dg', { phan: 'kbm' }], cam: ['dg', { phan: 'soi' }], gg: ['dg', { phan: 'rv' }] }[c];
  return d ? lkKem(d[0], d[1], DT_TEN[c]) : DT_TEN[c];
}
function dtChiTiet(x, w) {
  var n = x.ct.n, dem = { giu_ca: n.den + '/' + n.lich + ' ca', dung_gio: n.dung + ' ca', xoay: n.xoay + ' lần', ket: n.ket + ' lần chốt', kbm: n.kbm + ' phiếu', album: n.album + ' ý kiến', cam: n.cam + ' lượt', gg: n.gg + ' review' };
  var khoi = function (ten, k) { return '<div style="flex:1;min-width:220px"><p class="nho" style="margin:0 0 4px">' + ten + '</p>' + Object.keys(w[k]).map(function (c) { var v = x.ct[k][c];
    return '<div style="display:flex;justify-content:space-between;gap:12px;font-size:14px;padding:2px 0"><span>' + dtNoi(x, c) + ' <span class="nho">' + w[k][c] + '% | ' + (dem[c] || '') + '</span></span><span>' + (v == null ? '<span class="nho">chưa có</span>' : v) + '</span></div>' }).join('') + '</div>' };
  return '<div style="display:flex;flex-wrap:wrap;gap:8px 24px">' + khoi('Tin cậy', 'tc') + khoi('Phục vụ khách', 'pv') + '</div>';
}

// ================= ĐỐI SOÁT CA (05/12, Hào OK) =================
// DT booth chốt ca = tiền mặt nhân viên đếm từ máy + in thêm tiền mặt tại quầy + CK máy booth + phụ kiện.
// Đối soát: tiền mặt nhân viên đếm so với tiền mặt máy MRF ghi nhận trong khung giờ ca; lệch quá ngưỡng → nhân viên phải giải trình khi gửi chốt ca.
var DS_KY = '7', DS_CN = '', DS_NV = '', DS_CA = '';   // DS_NV, DS_CA: mở kèm từ tab khác
function veDs() {
  dangTai('ds'); var k = khoang(DS_KY);
  moiNhat('ds', goi('doiSoat', { tu: k.tu, den: k.den, cn: DS_CN })).then(function (d) {
    if (DS_NV || DS_CA) d.ds = d.ds.filter(function (r) { return (!DS_NV || String(r.ten).indexOf(DS_NV) >= 0) && (!DS_CA || r.ca === DS_CA) });
    var lechN = d.ds.filter(function (r) { return r.doiSoat && Math.abs(r.lech) > d.nguong }).length;
    // 17/12 (Hào: bố cục chưa khoa học, vỡ trên điện thoại): mỗi ca 1 thẻ – đầu thẻ ca + trạng thái lệch, 4 số máy, dòng DT chốt ca | NV đếm, giải trình
    var inTM = d.ds.reduce(function (s, r) { return s + r.inThemTM }, 0), inAll = d.ds.reduce(function (s, r) { return s + r.inThemTM + r.inThemCK }, 0);
    var h = '<h2>Đối soát ca</h2><p class="nho ghiChu" style="margin:-8px 0 14px">Lệch TM = tiền mặt nhân viên đếm − tiền mặt máy ghi nhận; lệch quá ' + tien(d.nguong) + ' phải giải trình. DT chốt ca = tiền mặt máy + in thêm tại quầy + CK máy + phụ kiện. ' +
      (d.doiSoatCn.length ? 'Đang bắt đối soát: ' + esc(d.doiSoatCn.join(', ')) + '.' : 'Chưa chi nhánh nào bật đối soát (cấu hình chot_ca.doi_soat_cn).') + '</p>' +
      '<div class="chip">' + chipKy('DS_KY', 'veDs') + locThem(DS_CA, 'DS_CA=\'\';veDs()') + locThem(DS_NV, 'DS_NV=\'\';veDs()') + '</div><div class="chip">' + [['', 'Tất cả']].concat(CN.map(function (c) { return [c, c] })).map(function (x) { return '<button class="' + (DS_CN === x[0] ? 'on' : '') + '" onclick="DS_CN=\'' + x[0] + '\';veDs()">' + x[1] + '</button>' }).join('') + '</div>' +
      '<div class="kpi kpi3"><div><span>Ca đã chốt</span><b>' + d.ds.length + '</b></div><div><span>Ca lệch TM</span><b' + (lechN ? ' class="xuong"' : '') + '>' + lechN + '</b></div>' +
      '<div><span>In thêm quầy</span><b>' + trieu(inAll) + '</b><span>TM ' + trieu(inTM) + '</span></div></div>';
    h += '<div class="the dsDs">' + (d.ds.length ? '<div class="dsHang dsDau"><span>Ca</span><span class="r">Máy TM</span><span class="r">CK máy</span><span class="r">In thêm</span><span class="r">Phụ kiện</span><span class="r">DT chốt ca</span><span class="r">Lệch TM</span><span>Giải trình</span></div>' : '') +
      (d.ds.map(function (r) {
        var qua = Math.abs(r.lech) > d.nguong, mau = !r.doiSoat ? 'phu' : qua ? 'do' : 'la';
        var lech = r.doiSoat ? (r.lech ? (r.lech > 0 ? '+' : '') + tien(r.lech) : 'Khớp') : (r.lech > 0 ? '+' : '') + tien(r.lech) + '*';
        return '<div class="dsHang"><span class="dsCa"><b>' + lkKem('ph', { cn: r.cn, ngay: r.ngay, ca: r.ca }, esc(thuNgay(r.ngay)) + ' · ' + esc(r.ca)) + '</b><small>' + esc(r.cn) + ' | ' + esc(r.ten) + (r.sua ? ' | sửa: ' + esc(r.sua) : '') + '</small></span>' +
          '<span class="dsSo" data-l="Máy TM">' + tien(r.mayTM) + '<small>' + r.mayLuot + ' lượt</small></span><span class="dsSo" data-l="CK máy">' + tien(r.ck) + '</span>' +
          '<span class="dsSo" data-l="In thêm">' + tien(r.inThemTM + r.inThemCK) + (r.inThemCK ? '<small>CK ' + tien(r.inThemCK) + '</small>' : '') + '</span><span class="dsSo" data-l="Phụ kiện">' + tien(r.pk) + '</span>' +
          '<span class="dsSo dsChot" data-l="DT chốt ca"><b>' + tien(r.dtChot) + '</b><small>NV đếm ' + tien(r.dtTM) + '</small></span>' +
          '<span class="dsLech ' + mau + '"' + (r.doiSoat ? '' : ' title="Chi nhánh chưa bật đối soát"') + '>' + lech + '</span>' +
          '<span class="dsGt">' + (r.giaiTrinh ? esc(r.giaiTrinh) : '<span class="nho">—</span>') + (qua ? '<small class="cum">' + lkKem('hd', { cn: r.cn, ngay: r.ngay }, 'Khoản chi hôm đó') + '</small>' : '') + '</span></div>' }).join('') || '<p class="nho" style="padding:6px 2px">Chưa có ca nào chốt trong app ở kỳ này.</p>') +
      '</div>' + (d.ds.some(function (r) { return !r.doiSoat }) ? '<p class="nho">* Chi nhánh chưa bật đối soát: lệch chỉ để tham khảo.</p>' : '');
    $('ds').innerHTML = h;
  }, function (e) { $('ds').innerHTML = ''; bao(e.message) });
}
// ================= TỔNG QUAN "MÁY MRF" (05/12, Hào chốt) =================
// Chỉ số từ máy: tiền mặt đầu nhận tiền + chuyển khoản trên máy (bảng phien). Không trộn chốt ca, không tính dòng In thêm/In lại tại quầy.
// So sánh: hôm qua TỚI CÙNG GIỜ (không phải cả ngày hôm qua).
var TQ_SD = { cn: [], phongCn: {}, tt: {} }, TQK = 'nay', TQC = 'tat', TQD = null, TQ_TU = '', TQ_LUC = 0, TQ_LUOT = 0, GIO_TQ = 0, TQ_LIVE = {};
var KY_TQ = [['nay', 'Hôm nay'], ['qua', 'Hôm qua'], ['7', '7 ngày'], ['thang', 'Tháng này']];
// 17/12 (Hào OK): số doanh thu chung – ca đã chốt lấy số Chốt ca (gồm phụ kiện, in thêm quầy, self-booth), ca đang chạy lấy số máy.
// Mỗi ca đã chốt thêm 1 dòng "them" = chốt ca − tiền máy trong khung giờ ca (giữ nguyên số phiên, từng máy). Ca 3 qua 0h: phần sau 0h trừ vào ngày sau.
// Phần tính (laMay, gom, soDo, ghepTq) ở tinh-tq.js, dùng chung với dãy số đầu trang Bản đồ.
function locTq(tu, den, gio) { return (TQD || []).filter(function (p) { var n = p.luc.slice(0, 10); return n >= tu && n <= den && (TQC === 'tat' || p.cn === TQC) && (!gio || n < den || p.luc.slice(11, 19) <= gio); }); }
function ssTq(a, b, chu) { if (!b) return '<span class="ss">' + esc(chu) + ': chưa có số</span>'; var p = Math.round((a - b) / b * 100); return '<span class="ss"><span class="cum ' + (p >= 0 ? 'len' : 'xuong') + '">' + (p >= 0 ? '▲ +' : '▼ ') + p + '%</span> <span class="cum">so với ' + esc(chu) + '</span></span>'; }
function kyTq() {
  var hn = ngay(new Date()), gio = new Date().toTimeString().slice(0, 8), d = nd(hn);
  if (TQK === 'qua') return { tu: cong(hn, -1), den: cong(hn, -1), stu: cong(hn, -2), sden: cong(hn, -2), chu: 'hôm kia' };
  if (TQK === '7') return { tu: cong(hn, -6), den: hn, stu: cong(hn, -13), sden: cong(hn, -7), sgio: gio, chu: '7 ngày trước đó (cùng giờ)' };
  if (TQK === 'thang') { var dau = ngay(new Date(d.getFullYear(), d.getMonth(), 1)), tdau = new Date(d.getFullYear(), d.getMonth() - 1, 1), tcuoi = new Date(d.getFullYear(), d.getMonth(), 0), tden = new Date(tdau.getFullYear(), tdau.getMonth(), Math.min(d.getDate(), tcuoi.getDate()));
    return { tu: dau, den: hn, stu: ngay(tdau), sden: ngay(tden), sgio: gio, chu: 'cùng kỳ tháng trước' }; }
  return { tu: hn, den: hn, stu: cong(hn, -1), sden: cong(hn, -1), sgio: gio, chu: 'hôm qua cùng giờ' };
}
function veTq() {
  if (typeof veVg === 'function') veVg();   // 16/12 Việc gấp (admin) – tải riêng, không chờ số liệu
  var d = nd(ngay(new Date())), dau14 = cong(ngay(d), -13), tu = dau14;
  // 22/12: trước đây lần nào mở (và mỗi 2 phút) cũng tải mọi phiên từ đầu tháng trước (~1 MB, càng về cuối tháng càng nặng). Các kỳ thường chỉ cần 14 ngày; chỉ "Tháng này" mới tải từ đầu tháng trước.
  if (TQK === 'thang') { tu = ngay(new Date(d.getFullYear(), d.getMonth() - 1, 1)); if (tu > dau14) tu = dau14; }
  if (TQD && TQ_TU <= tu && Date.now() - TQ_LUC < 60000) { veTqMoi(); return; }
  if (!TQD || TQ_TU > tu) dangTai('tq');
  var luot = ++TQ_LUOT;
  Promise.all([goi('phien', { tu: tu, den: ngay(d), gon: 1 }), goc(), goi('maySong').catch(function () { return [] }), cauHinh(), goi('caChot', { tu: tu, den: ngay(d) }).catch(function () { return [] })]).then(function (r) {
    if (luot !== TQ_LUOT) return;   // đã đổi kỳ trong lúc chờ → bỏ kết quả cũ
    TQ_TU = tu; var sd = TQ_SD = soDo(r[3] || {}); TQ_LIVE = {}; sd.cn.forEach(function (c) { if (c.live) TQ_LIVE[c.ma] = c.live; });
    // 07/12 (Hào): chỉ tính doanh thu từ lúc chi nhánh go live app MRF (chi_nhanh[].go_live_booth); trước đó / CN chưa go live = máy chạy thử
    TQD = ghepTq(r[0], sd, r[4]); PH_GOC = r[1]; MAY_SONG = r[2] || []; TQ_LUC = Date.now(); veTqMoi(); }, function (e) { $('tq').innerHTML = ''; bao(e.message) });
  clearInterval(GIO_TQ); GIO_TQ = setInterval(function () { if (!$('tq').hidden && TQK === 'nay') { TQ_LUC = 0; veTq(); } }, 120000);
}
function veTqMoi() {
  var k = kyTq(), nay = locTq(k.tu, k.den), so = locTq(k.stu, k.sden, k.sgio), a = gom(nay), b = gom(so);
  // 07/12 (Hào): kỳ + chi nhánh gom thành 2 dropdown (mặc định Hôm nay · Tất cả)
  var h = '<h2>Tổng quan</h2><div class="chip locTq"><select aria-label="Thời gian" onchange="TQK=this.value;TQK===\'thang\'?veTq():veTqMoi()">' + KY_TQ.map(function (x) { return '<option value="' + x[0] + '"' + (TQK === x[0] ? ' selected' : '') + '>' + x[1] + '</option>' }).join('') + '</select>' +
    '<select aria-label="Chi nhánh" onchange="TQC=this.value;veTqMoi()">' + [['tat', 'Tất cả chi nhánh']].concat(CN.map(function (c) { return [c, c + (TQ_LIVE[c] ? '' : ' · chưa go live')] })).map(function (x) { return '<option value="' + x[0] + '"' + (TQC === x[0] ? ' selected' : '') + '>' + x[1] + '</option>' }).join('') + '</select></div>';
  var tb = a.n ? Math.round((a.dt - a.them) / a.n / 1000) * 1000 : 0, tbS = b.n ? Math.round((b.dt - b.them) / b.n / 1000) * 1000 : 0, ptTM = a.dt ? Math.round(a.tm / a.dt * 100) : 0;
  // 17/12 (Hào): cả 3 chi nhánh đã chạy MirafilmBooth → nhãn "Doanh thu" (bỏ "Máy MRF"); số phiên, TB/phiên, mã ưu đãi gom vào 1 hàng trong thẻ lớn;
  // thẻ "Chi nhánh" (thay "Theo máy") đặt ngay dưới: mỗi CN 1 dòng tổng + so sánh, các phòng bên dưới → xem nhanh cả 3 chi nhánh.
  var hero = '<div class="the tqHero"><div class="nhanTo"><i></i>Doanh thu<span class="tqLuc">cập nhật ' + new Date(TQ_LUC).toTimeString().slice(0, 5) + '</span></div>' +
    '<div class="soTo">' + tien(a.dt) + '</div>' + ssTq(a.dt, b.dt, k.chu) + theoCnTq(nay, so) +
    '<div class="thanhTT"><span style="flex:' + (a.tm || 0) + ';background:var(--vang)"></span><span style="flex:' + (a.ck || 0) + ';background:#8C6A3A"></span>' + (a.dt ? '' : '<span style="flex:1;background:var(--lom)"></span>') + '</div>' +
    '<div class="dongTT"><span class="tr"><i style="background:var(--vang)"></i>Tiền mặt</span><span><b>' + tien(a.tm) + '</b> <span class="pt">' + (a.dt ? ptTM + '%' : '') + '</span></span></div>' +
    '<div class="dongTT"><span class="tr"><i style="background:#8C6A3A"></i>Chuyển khoản</span><span><b>' + tien(a.ck) + '</b> <span class="pt">' + (a.dt ? 100 - ptTM + '%' : '') + '</span></span></div>' +
    '<div class="tqBa"><div><span>Phiên</span><b><a class="lk" href="javascript:void 0" onclick="moPhPhong(\'\')">' + a.n + '</a></b>' + ssNgan(a.n, b.n) + '</div><div><span>TB mỗi phiên</span><b>' + tien(tb) + '</b>' + ssNgan(tb, tbS) + '</div>' +
    '<div><span>Mã ưu đãi</span><b>' + (a.giam ? '<a class="lk" href="javascript:void 0" onclick="nganMaTq()">−' + tien(a.giam) + '</a>' : '0đ') + '</b><small>' + (a.giam ? 'trước giảm ' + trieu(a.tam) : 'không dùng') + '</small></div></div></div>';
  var gio = '<div class="the"><h3>' + (TQK === 'nay' || TQK === 'qua' ? 'Theo giờ | so với cùng thứ tuần trước' : 'Theo ngày') + '</h3><div class="bdTq" id="bdGio"></div><div class="chuThich" id="ctGio"></div></div>';
  var tuan = '<div class="the"><h3>7 ngày gần nhất</h3><div class="bdTq" id="bdTuan"></div><div class="chuThich">' + (TQC === 'tat' ? CN : [TQC]).map(function (c) { return '<span><i style="background:' + MAU_CN[c] + '"></i>' + c + '</span>' }).join('') + '</div></div>';
  var chua = CN.filter(function (c) { return !TQ_LIVE[c] });
  var ghi = '<p class="nho ghiChu tqGhi">Ca đã chốt tính theo số Chốt ca (gồm phụ kiện, in thêm tại quầy, self-booth); ca đang chạy tính theo máy booth. Theo giờ và từng máy chỉ tính máy.' + (chua.length ? ' ' + chua.join(', ') + ' chưa go live, chưa tính.' : '') + '</p>';
  h += '<div class="tqLuoi"><div class="tqTrai">' + hero + gio + '</div><div class="tqPhai">' + tuan + ghi + '</div></div>';
  $('tq').innerHTML = h; veBdGio(k); veBdTuan(); if (TQC === 'tat' || TQC === 'CN2') veSbThe();
  var kh = TQK + '|' + TQC; if (lanDau('tq|' + kh)) { bdVao('bdGio'); bdVao('bdTuan'); demLen($('tq').querySelector('.soTo'), a.dt); }
}
// 18/12 (Hào duyệt ý tưởng Prompt Motion): biểu đồ mọc dần + số doanh thu đếm lên, 1 lần khi mở hoặc đổi bộ lọc.
// Tự làm mới mỗi 2 phút giữ nguyên (không chạy lại). Máy bật "Giảm chuyển động" → không chạy.
var DONG_DA = {}, IT_DONG = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
function lanDau(khoa) { if (IT_DONG.matches || DONG_DA[khoa]) return false; DONG_DA[khoa] = 1; return true; }
function bdVao(id) { var el = $(id); if (!el || !el.querySelector('svg')) return; el.classList.remove('bdVao'); void el.offsetWidth; el.classList.add('bdVao'); clearTimeout(el._bv); el._bv = setTimeout(function () { el.classList.remove('bdVao'); }, 1200); }
function demLen(el, dich) {
  if (!el || !(dich > 0)) return; var t0 = performance.now(), T = 600;
  (function buoc(t) { if (!el.isConnected) return; var p = Math.min(1, (t - t0) / T), e = 1 - Math.pow(1 - p, 3); el.textContent = tien(p < 1 ? Math.round(dich * e / 1000) * 1000 : dich); if (p < 1) requestAnimationFrame(buoc); })(t0);
}
var MAY_SONG = [];
// Theo máy (05/12): mỗi phòng 1 dòng theo chi nhánh – trạng thái máy, số phiên, TM, CK, tổng; bấm → Phiên chụp lọc đúng phòng + kỳ
function ttMay(m) {
  if (!m || m.phut < 0) return ['#7a716b', 'chưa báo về'];
  if (m.phut > 10) return ['#7a716b', 'mất kết nối ' + (m.phut >= 120 ? Math.round(m.phut / 60) + ' giờ' : m.phut + ' phút')];
  if (m.loi) return ['#D2553F', esc(m.loi)];
  if (m.giay >= 0 && m.giay <= Math.max(30, 2 * (m.toiThieu || 0))) return ['#E39A3B', 'còn ' + m.giay + ' tờ'];
  return ['#4FA36B', 'đang chạy' + (m.giay >= 0 ? ' · ' + m.giay + ' tờ' : '')];
}
function ssNgan(a, b) { if (!b) return ''; var p = Math.round((a - b) / b * 100); return '<small class="' + (p >= 0 ? 'len' : 'xuong') + '">' + (p >= 0 ? '▲ ' : '▼ ') + Math.abs(p) + '%</small>'; }
var TQ_MO = {};   // chi nhánh đang mở trong thẻ Doanh thu (nhớ khi vẽ lại 2 phút/lần)
function theoCnTq(ds, so) {   // 17/12 (Hào): dưới số tổng 3 dòng nhỏ từng chi nhánh, bấm mở ra từng máy
  var m = {}, ks = TQC === 'tat' ? CN : [TQC];
  MAY_SONG.forEach(function (x) { if (ks.indexOf(x.cn) >= 0 && x.phong in TQ_SD.phongCn) m[x.phong] = { cn: x.cn, n: 0, tm: 0, ck: 0, s: x }; });
  ds.forEach(function (p) { if (p.them) return; var t = p.phong || p.may, x = m[t] = m[t] || { cn: p.cn, n: 0, tm: 0, ck: 0, s: null }; x.tm += p.tm || 0; x.ck += p.ck || 0; x.n++; if (!x.s) x.s = MAY_SONG.filter(function (q) { return q.phong === t })[0] || null; });
  var h = ks.map(function (c) {
    var ph = Object.keys(m).filter(function (t) { return m[t].cn === c }).sort(function (a, b) { return ttPhong(TQ_SD, a) - ttPhong(TQ_SD, b) || (a < b ? -1 : 1) });   // 17/12 (Hào): đúng thứ tự phòng trong cấu hình, bỏ máy không phải phòng (PC admin CN2)
    if (!ph.length && !TQ_LIVE[c]) return '';
    var g = gom(ds.filter(function (p) { return p.cn === c })), gs = gom(so.filter(function (p) { return p.cn === c }));
    var loi = ph.filter(function (t) { var st = ttMay(m[t].s); return st[0] !== '#4FA36B' }).length;
    return '<details class="cnDong"' + (TQ_MO[c] || TQC !== 'tat' ? ' open' : '') + ' ontoggle="TQ_MO[\'' + c + '\']=this.open"><summary><i style="background:' + MAU_CN[c] + '"></i><span class="cnTen">' + c +
      '<small>' + g.n + ' phiên' + (loi ? ' | <span class="cnLoi">' + loi + ' cần xem</span>' : '') + '</small></span><b>' + tien(g.dt) + '</b>' + (ssNgan(g.dt, gs.dt) || '<small></small>') + '<span class="cnMui" aria-hidden="true"></span></summary>' +
      ph.map(function (t) {
        var x = m[t], st = ttMay(x.s), tt = st[1].replace(/^đang chạy( · )?/, '');
        return '<div class="cnPhong" data-phong="' + esc(t) + '" onclick="moPhPhong(this.getAttribute(\'data-phong\'))" role="button" tabindex="0"><span class="cham" style="background:' + st[0] + '"></span>' +
          '<span class="pTen">' + esc(t) + '<small>' + (tt ? tt + ' | ' : '') + 'TM ' + trieu(x.tm) + ' | CK ' + trieu(x.ck) + '</small>' + (x.s && x.s.cauHinh ? '<small class="chMay">Cấu hình máy: ' + esc(x.s.cauHinh) + '</small>' : '') + '</span>' +
          '<span class="pSo"><b>' + tien(x.tm + x.ck) + '</b><small>' + x.n + ' phiên</small></span></div>';
      }).join('') + (g.ca || g.them ? '<div class="cnPhong cnThem" onclick="if(kemChia())moKem(\'cc\',{});else tab(\'cc\')" role="button" tabindex="0"><span class="cham"></span><span class="pTen">Thêm theo chốt ca<small>' + (g.ca ? g.ca + ' ca đã chốt | ' : '') + 'phụ kiện, in thêm quầy, chênh lệch</small></span><span class="pSo"><b>' + (g.them < 0 ? '−' + tien(-g.them) : tien(g.them)) + '</b></span></div>' : '') + '</details>';
  }).join('');
  return h ? '<div class="cnDs">' + h + '</div>' : '';
}
function moPhPhong(t) { if (kemDuoc()) { moKem('ph', { ky: TQK, phong: t, cn: TQC === 'tat' ? '' : TQC }); return; } PH_GIO = null; PH_PHONG = t; PH_KY = TQK; PH_TIM = ''; tab('ph'); }

function svgTq(id, W, H, ve) { var el = $(id); if (!el) return; el.innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '">' + ve + '</svg>'; return el.querySelector('svg'); }
function buocTron(v) { var m = Math.pow(10, Math.floor(Math.log10(v))), x = v / m; return (x <= 1 ? 1 : x <= 2 ? 2 : x <= 2.5 ? 2.5 : x <= 5 ? 5 : 10) * m; }
function truc(W, H, L, B, mx, nhan) {   // 07/12: vạch trục là số tròn (50k, 100k…), không chia mx làm 3
  var s = '', st = buocTron(mx / 3.2); for (var v = 0; v <= mx; v += st) { var y = H - B - (H - B - 10) * v / mx; s += '<line x1="' + L + '" x2="' + W + '" y1="' + y + '" y2="' + y + '" stroke="rgba(233,230,215,.08)"/><text x="' + (L - 6) + '" y="' + (y + 4) + '" text-anchor="end">' + nhan(v) + '</text>'; } return s; }
function veBdGio(k) {
  var W = 560, H = 220, L = 44, B = 24;
  if (TQK === 'nay' || TQK === 'qua') {   // từng giờ 8h–23h: ngày đang xem (đường vàng) và cùng thứ tuần trước (nét đứt)
    var G = []; for (var g = 8; g <= 23; g++) G.push(g);
    var theo = function (n) { var v = G.map(function () { return 0 }); locTq(n, n).forEach(function (p) { if (p.them) return; var g = +p.luc.slice(11, 13), i = G.indexOf(g); if (i >= 0) v[i] += (p.tm || 0) + (p.ck || 0); }); return v; };
    var a = theo(k.tu), b = theo(cong(k.tu, -7)), gioNay = TQK === 'nay' ? new Date().getHours() : 99;
    if (!a.concat(b).some(function (x) { return x > 0 })) { $('bdGio').innerHTML = '<p class="nho bdTrong">Chưa có phiên nào ' + (TQK === 'nay' ? 'hôm nay' : 'hôm qua') + ' và cùng thứ tuần trước</p>'; $('ctGio').innerHTML = ''; return; }   // 07/12: không vẽ ô biểu đồ trống
    var mx = Math.max.apply(null, a.concat(b).concat([100000])) * 1.15, X = function (i) { return L + i * (W - L - 8) / (G.length - 1) }, Y = function (v) { return H - B - v / mx * (H - B - 10) };
    var d1 = function (v, cat) { return v.map(function (x, i) { return i > cat ? '' : (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(x).toFixed(1) }).join('') };
    var catA = G.indexOf(Math.min(gioNay, 23)); if (catA < 0) catA = gioNay < 8 ? -1 : G.length - 1;
    var s = truc(W, H, L, B, mx, trieu) + [8, 11, 14, 17, 20, 23].map(function (g) { return '<text x="' + X(G.indexOf(g)) + '" y="' + (H - 6) + '" text-anchor="middle">' + g + 'h</text>' }).join('') +
      '<path class="mo" d="' + d1(b, 99) + '" fill="none" stroke="rgba(233,230,215,.38)" stroke-width="2" stroke-dasharray="4 4"/>' +
      (catA >= 0 ? '<path d="' + d1(a, catA) + 'L' + X(catA) + ' ' + Y(0) + 'L' + X(0) + ' ' + Y(0) + 'Z" class="mo" fill="rgba(212,169,94,.14)"/><path class="duong" pathLength="1" d="' + d1(a, catA) + '" fill="none" stroke="#D4A95E" stroke-width="2.2"/>' : '') +
      G.map(function (g, i) { return '<rect x="' + (X(i) - 14) + '" y="0" width="28" height="' + H + '" fill="transparent" data-i="' + i + '"/>' }).join('');
    var sv = svgTq('bdGio', W, H, s);
    $('ctGio').innerHTML = '<span><i style="background:#D4A95E"></i>' + (TQK === 'nay' ? 'Hôm nay' : 'Hôm qua') + '</span><span><i style="background:rgba(233,230,215,.38)"></i>' + thuNgay(cong(k.tu, -7)) + '</span>';
    [].forEach.call(sv.querySelectorAll('rect[data-i]'), function (r) { var i = +r.getAttribute('data-i'); r.addEventListener('mousemove', function (e) { tip(e, '<b>' + G[i] + ':00–' + G[i] + ':59</b>' + dongTip('#D4A95E', TQK === 'nay' ? 'Hôm nay' : 'Hôm qua', a[i]) + dongTip('rgba(233,230,215,.5)', 'Tuần trước', b[i])) }); r.addEventListener('mouseleave', function (e) { tip(e) }); r.addEventListener('touchstart', function (e) { tip(e.touches[0], '<b>' + G[i] + 'h</b>' + dongTip('#D4A95E', 'Kỳ này', a[i]) + dongTip('rgba(233,230,215,.5)', 'Tuần trước', b[i])) }, { passive: true }); });
  } else {   // theo ngày trong kỳ: cột chồng theo chi nhánh
    var ng = []; for (var n = k.tu; n <= k.den; n = cong(n, 1)) ng.push(n);
    veCot('bdGio', ng, W, H); $('ctGio').innerHTML = (TQC === 'tat' ? CN : [TQC]).map(function (c) { return '<span><i style="background:' + MAU_CN[c] + '"></i>' + c + '</span>' }).join('');
  }
}
function veBdTuan() { var hn = ngay(new Date()), ng = []; for (var i = 6; i >= 0; i--) ng.push(cong(hn, -i)); veCot('bdTuan', ng, 560, 200); }
function veCot(id, ng, W, H) {   // mỗi ngày 1 cột chồng theo chi nhánh, khe 2px, đầu trên bo 4px
  var L = 44, B = 24, ks = TQC === 'tat' ? CN : [TQC], v = ng.map(function (n) { var o = {}; ks.forEach(function (c) { o[c] = 0 }); (TQD || []).forEach(function (p) { if (p.luc.slice(0, 10) === n && o[p.cn] != null) o[p.cn] += (p.tm || 0) + (p.ck || 0); }); return o; });
  var tong = v.map(function (o) { return ks.reduce(function (s, c) { return s + o[c] }, 0) }), mx = Math.max.apply(null, tong.concat([100000])) * (id === 'bdTuan' ? 1.22 : 1.12), cw = (W - L - 4) / ng.length, bw = Math.min(46, cw * .62);
  var Y = function (x) { return (H - B - 10) * x / mx }, s = truc(W, H, L, B, mx, trieu), buoc = Math.ceil(ng.length * 46 / (W - L));
  ng.forEach(function (n, i) {
    var x = L + cw * i + (cw - bw) / 2, y0 = H - B, top = -1; ks.forEach(function (c, q) { if (v[i][c] > 0) top = q; });
    s += '<g class="cot" style="animation-delay:' + Math.min(i * 30, 300) + 'ms">';
    ks.forEach(function (c, q) { var h = Y(v[i][c]); if (h <= 0) return; var hh = Math.max(1, h - (q === top ? 0 : 2)); s += q === top ? '<path d="M' + x + ' ' + y0 + 'v' + (-(hh - 4)) + 'q0 -4 4 -4h' + (bw - 8) + 'q4 0 4 4v' + (hh - 4) + 'z" fill="' + MAU_CN[c] + '"/>' : '<rect x="' + x + '" y="' + (y0 - hh) + '" width="' + bw + '" height="' + hh + '" fill="' + MAU_CN[c] + '"/>'; y0 -= h; });
    s += '</g>';
    if (id === 'bdTuan' && tong[i] > 0) s += '<text class="nhanCot" x="' + (x + bw / 2) + '" y="' + (H - B - Y(tong[i]) - 6) + '" text-anchor="middle">' + trieu(tong[i]) + '</text>';   // 07/12: tổng tiền trên đầu cột
    if (i % buoc === 0 || i === ng.length - 1) s += '<text x="' + (x + bw / 2) + '" y="' + (H - 6) + '" text-anchor="middle"' + (n === ngay(new Date()) ? ' style="fill:#E9E6D7"' : '') + '>' + thuNgay(n).replace(/\/\d+$/, '') + '</text>';
    s += '<rect x="' + (L + cw * i) + '" y="0" width="' + cw + '" height="' + H + '" fill="transparent" data-i="' + i + '"/>';
  });
  var sv = svgTq(id, W, H, s);
  [].forEach.call(sv.querySelectorAll('rect[data-i]'), function (r) { var i = +r.getAttribute('data-i'), ht = function () { return '<b>' + thuNgay(ng[i]) + '</b>' + ks.slice().reverse().map(function (c) { return dongTip(MAU_CN[c], c, v[i][c]) }).join('') + (ks.length > 1 ? dongTip('', 'Tổng', tong[i]) : '') }; r.addEventListener('mousemove', function (e) { tip(e, ht()) }); r.addEventListener('mouseleave', function (e) { tip(e) }); r.addEventListener('touchstart', function (e) { tip(e.touches[0], ht()) }, { passive: true }); });
}
// ---------- thanh dưới trên điện thoại (17/12: Tổng quan · Ảnh & khách · Vận hành · Nhân viên · Thêm)
var NAV_DUOI = [];
var IC = { vc: '<path d="M12 3v3M12 18v3M3 12h3M18 12h3"/><circle cx="12" cy="12" r="5"/>', tb: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><path d="M16 4.5a3.2 3.2 0 0 1 0 6.3M21 20c0-2.6-1.6-4.9-4-5.7"/>', tq: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>', ph: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>', may: '<rect x="3" y="4" width="14" height="10" rx="2"/><path d="M7 18h6M10 14v4"/><rect x="17" y="10" width="4" height="10" rx="1"/>', ma: '<path d="M20 12l-8 8-9-9V3h8z"/><circle cx="7.5" cy="7.5" r="1.5"/>', them: '<circle cx="5" cy="12" r="1.6" fill="currentColor"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><circle cx="19" cy="12" r="1.6" fill="currentColor"/>' };
var DONG_NAV = { tq: 'o', ph: 'chup', vc: 'xoay', tb: 'nay', them: 'cham' };   // 18/12 icon chạy 1 lần khi bấm (chung/icon-dong.js)
function veNavDuoi(d) {
  NAV_DUOI = ['tq', 'ph', 'vc', 'tb'];   // 1 tab đại diện cho mỗi mục gom; bấm mở tab con dùng lần cuối
  var ten = { tq: 'Tổng quan', ph: 'Ảnh & khách', vc: 'Vận hành', tb: 'Nhân viên', them: 'Thêm' };
  $('navDuoi').innerHTML = NAV_DUOI.concat(['them']).map(function (t) { return '<button data-tab="' + t + '" data-dong="' + DONG_NAV[t] + '" onclick="' + (t === 'them' ? 'moThem()' : 'moGop(\'' + t + '\')') + '"><span class="ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">' + IC[t] + '</svg></span>' + ten[t] + '</button>' }).join('');
  $('themDs').innerHTML = menuNhom(d, function (t) { return NAV_DUOI.indexOf(t[0]) >= 0 || (t[4] && NAV_DUOI.some(function (n) { return gopCua(n) === t[4] })) ? '' : '<button class="m" onclick="tab(\'' + t[0] + '\')">' + esc(t[1]) + '<span style="color:var(--phu)">›</span></button>' }).replace(/<div class="nhom">[^<]*<\/div>(?=<div class="nhom">|$)/g, '').replace(/^/, d.vai === 'admin' && !d.dh ? '<button class="m" onclick="moBanDo()">Bản đồ<span style="color:var(--phu)">›</span></button>' : '') +
    '<button class="m" onclick="ra(true)" style="color:var(--do)">Đăng xuất<span></span></button><p class="nho toiThem">' + esc(d.ten || '') + ' | ' + esc(d.email || '') + '</p><p class="nho" style="margin:12px 4px 0">Cài lên điện thoại: iPhone: Safari › Chia sẻ › Thêm vào MH chính · Android: Chrome › ⋮ › Cài đặt ứng dụng.</p>';
}

// ================= ẢNH STORY (10/12, Hào duyệt demo) – quản lý (chi nhánh mình) + admin =================
// Khách tự bấm trên album /a/: Đồng ý | Đồng ý nhưng chỉnh ảnh rồi gửi sau | Không. Ảnh đã đồng ý chép sang kho riêng, giữ luu_anh.story_ngay ngày.
// Ở đây: xem ảnh, Tải về, Bỏ qua, Đã đăng (+ kênh). 15/12 (Hào): khách rút lại sau khi đã đăng → thôi, không báo gỡ bài.
// 15/12: dòng tỉ lệ đồng ý theo chi nhánh + theo nhân viên đang vào ca lúc chụp (30 ngày, không tính lượt test).
var ST_TT = 'cho', ST_CN = '', ST_KENH = { ig: 'Instagram', tiktok: 'TikTok', fb: 'Facebook', threads: 'Threads' }, ST_MO = '', ST_D = null;
function stGoc() { return mayChu().then(function (u) { return u.replace(/\?api=1$/, '') }) }
function stDM(s) { return s ? String(s).slice(8, 10) + '/' + String(s).slice(5, 7) : '' }
function veSt() {
  dangTai('st');
  Promise.all([goi('story', { tt: 'tat_ca', cn: ST_CN, ky: 30 }), stGoc()]).then(function (r) { ST_D = { d: r[0], goc: r[1] }; veSt2(); }, function (e) { $('st').innerHTML = ''; bao(e.message) });
}
var ST_TL = false;
// 15/12 (Hào): bảng tỉ lệ làm lại theo bộ nhận diện – mỗi dòng 1 thanh 100% (đồng ý kem | không xám | chưa trả lời để trống),
// % đồng ý số lớn bên phải; máy tính 2 cột (chi nhánh | nhân viên), điện thoại xếp dọc, không bảng tràn ngang.
function stTiLe(tl) {
  if (!tl || !tl.cn || !tl.cn.length) return '';
  var pt = function (a, b) { return b ? Math.round(a * 100 / b) : 0 }, IT = 5;
  var dong = function (ten, x) {
    var it = x.n < IT, dy = pt(x.dy, x.n), kh = pt(x.kh, x.n);
    return '<li class="' + (it ? 'it' : '') + '"><span class="ten">' + esc(ten) + '</span><b class="pt">' + (x.n ? dy + '%' : '–') + '</b>' +
      '<span class="vach" role="img" aria-label="' + x.dy + ' đồng ý, ' + x.kh + ' không, ' + (x.n - x.dy - x.kh) + ' chưa trả lời trên ' + x.n + ' album"><i class="dy" style="width:' + dy + '%"></i><i class="kh" style="width:' + kh + '%"></i></span>' +
      '<span class="so">' + x.dy + '/' + x.n + ' album' + (x.kh ? ' | ' + x.kh + ' không' : '') + (it ? ' | ít dữ liệu' : '') + '</span></li>';
  };
  var nv = (tl.nv || []).slice().sort(function (p, q) { return ((q.n >= IT) - (p.n >= IT)) || (pt(q.dy, q.n) - pt(p.dy, p.n)) || (q.n - p.n) });
  var tong = tl.cn.reduce(function (t, x) { return { n: t.n + x.n, dy: t.dy + x.dy } }, { n: 0, dy: 0 });
  var h = '<details class="the stTlO"' + (ST_TL ? ' open' : '') + ' ontoggle="ST_TL=this.open"><summary><b>Tỉ lệ khách đồng ý</b><span class="nho">' + pt(tong.dy, tong.n) + '% trên ' + tong.n + ' album | 30 ngày</span></summary>' +
    '<p class="chuGiai nho"><span><i class="dy"></i>Đồng ý</span><span><i class="kh"></i>Không</span><span><i></i>Chưa trả lời</span></p><div class="stTlCot">' +
    '<section><h3>Chi nhánh</h3><ul class="stTlDs">' + tl.cn.map(function (x) { return dong(x.cn, x) }).join('') + '</ul></section>';
  if (nv.length) h += '<section><h3>Nhân viên trong ca</h3><ul class="stTlDs">' + nv.map(function (x) { return dong(x.ten, x) }).join('') + '</ul></section>';
  return h + '</div><p class="nho ghi">Album tính cho mọi người đang vào ca lúc khách chụp, không tính lượt chụp test. Dưới ' + IT + ' album là ít dữ liệu, xếp cuối.</p></details>';
}
function stChoKhach(x) { return x.tt === 'cho' && x.chon === 'chinh_sau' && !x.kf.length }
// 19/12 (Hào): đánh dấu đã đăng TỪNG nền tảng (ai, lúc nào), album không biến mất sau lần đăng đầu.
// Ảnh đẹp → "Để dành": nằm riêng mục Để dành tới khi đủ 4 nền tảng hoặc bấm Đăng xong, giữ ảnh lâu hơn (luu_anh.story_de_danh_ngay).
// Chống dồn: chờ đăng quá story.tu_bo_qua_ngay ngày máy chủ tự Bỏ qua ("Tự động"), vẫn xem lại / Hoàn tác được tới khi ảnh hết hạn.
var ST_GIU = {};   // album vừa bấm nền tảng: giữ nguyên chỗ trong danh sách đang xem cho bấm tiếp nền tảng khác
function stDang(x) { return Object.keys(ST_KENH).filter(function (k) { return x.dang && x.dang[k] }) }
function stNhom(x) { return x.de_danh && x.tt !== 'bo_qua' && stDang(x).length < 4 ? 'de_danh' : stChoKhach(x) ? 'cho_khach' : x.tt }
function stTuan(ds) {
  var n = new Date(), t2 = new Date(n.getFullYear(), n.getMonth(), n.getDate() - (n.getDay() + 6) % 7), p2 = function (v) { return ('0' + v).slice(-2) };
  var tu = t2.getFullYear() + '-' + p2(t2.getMonth() + 1) + '-' + p2(t2.getDate()), dem = {};
  ds.forEach(function (x) { stDang(x).forEach(function (k) { if (String(x.dang[k].l) >= tu) dem[k] = (dem[k] || 0) + 1 }) });
  return 'Tuần này đã đăng: ' + Object.keys(ST_KENH).map(function (k) { return '<span class="nw">' + ST_KENH[k] + ' ' + (dem[k] || 0) + '</span>' }).join(' | ');
}
function stHom() { var n = new Date(), p2 = function (v) { return ('0' + v).slice(-2) }; return n.getFullYear() + '-' + p2(n.getMonth() + 1) + '-' + p2(n.getDate()) }
function stNen(x) {
  return '<div class="stNen">' + Object.keys(ST_KENH).map(function (k) {
    var d = x.dang && x.dang[k];
    return '<button class="' + (d ? 'on' : '') + '" aria-pressed="' + (d ? 'true' : 'false') + '" onclick="stKenh(\'' + x.album + '\',\'' + k + '\',this)"><b>' + (d ? '✓ ' : '') + ST_KENH[k] + '</b>' +
      (d ? '<small>' + esc(d.b) + ' ' + (String(d.l).slice(0, 10) === stHom() ? esc(String(d.l).slice(11, 16)) : stDM(d.l)) + '</small>' : '<small>chưa đăng</small>') + '</button>';
  }).join('') + '</div>';
}
function veSt2() {
  var d = ST_D.d, goc = ST_D.goc, ds = d.ds, op = function (ls, v) { return ls.map(function (x) { return '<option value="' + x[0] + '"' + (v === x[0] ? ' selected' : '') + '>' + x[1] + '</option>' }).join('') };
  var dem = { cho: 0, de_danh: 0, cho_khach: 0, da_dang: 0, bo_qua: 0 }; ds.forEach(function (x) { dem[stNhom(x)] = (dem[stNhom(x)] || 0) + 1; });
  var loc = ds.filter(function (x) { return ST_TT === 'tat_ca' || stNhom(x) === ST_TT || ST_GIU[x.album] === ST_TT });
  if (ST_TT === 'cho') loc.sort(function (p, q) { return String(p.luc).localeCompare(String(q.luc)) });   // đồng ý lâu nhất (sắp tự Bỏ qua) lên đầu; không đổi chỗ khi bấm
  var cf = d.cfg || {}, h = '<h2>Ảnh story</h2><p class="nho" style="margin:-8px 0 4px">' + dem.cho + ' chờ đăng | ' + dem.de_danh + ' để dành | ' + dem.cho_khach + ' chờ khách gửi | ' + dem.da_dang + ' đã đăng</p>' +
    '<p class="nho stTuan">' + stTuan(ds) + '</p>' +
    '<div class="chip locTq"><select aria-label="Trạng thái" onchange="ST_TT=this.value;ST_GIU={};veSt2()">' + op([['cho', 'Chờ đăng'], ['de_danh', 'Để dành'], ['cho_khach', 'Chờ khách gửi ảnh'], ['da_dang', 'Đã đăng'], ['bo_qua', 'Bỏ qua'], ['tat_ca', 'Tất cả']], ST_TT) + '</select>' +
    '<select aria-label="Chi nhánh" onchange="ST_CN=this.value;veSt()">' + op([['', CN.length > 1 ? 'Tất cả chi nhánh' : CN[0] || '']].concat(CN.length > 1 ? CN.map(function (c) { return [c, c] }) : []), ST_CN) + '</select></div>';
  h += stTiLe(d.tl);
  if (ST_TT === 'cho' && cf.tu_bo_qua_ngay) h += '<p class="nho stGhi">Ảnh chờ quá ' + cf.tu_bo_qua_ngay + ' ngày máy tự chuyển sang Bỏ qua. Ảnh đẹp muốn đăng nhiều nơi thì bấm Để dành.</p>';
  if (ST_TT === 'de_danh') h += '<p class="nho stGhi">Ảnh để dành giữ ' + (cf.de_danh_ngay || 90) + ' ngày, tối đa ' + (cf.de_danh_toi_da || 15) + ' album mỗi chi nhánh. Đăng đủ 4 nơi hoặc bấm Đăng xong thì rời mục này.</p>';
  var url = function (x, t, tai) { return goc + '/story/' + x.album + '/' + t + (tai ? '?tai=1' : '') };
  h += '<div class="stLuoi">' + loc.map(function (x) {
    var tenT = x.tep.map(function (f) { return f.t });
    // 11/12: lưới hiện ảnh nhỏ t-anhN cho nhanh, bấm mở / tải về luôn ảnh đầy đủ anhN
    var anh = x.kf.concat(x.tep).filter(function (f) { return !/\.(mp4|mov)$/i.test(f.t) && !/^ghep/.test(f.t) && !(/^t-/.test(f.t) && tenT.indexOf(f.t.slice(2)) >= 0) }).slice(0, 4).map(function (f) { var nho = 't-' + f.t; return { t: f.t, nho: tenT.indexOf(nho) >= 0 ? nho : f.t } }), vid = x.kf.concat(x.tep).filter(function (f) { return /\.(mp4|mov)$/i.test(f.t) }).length;
    if (!anh.length) anh = x.tep.filter(function (f) { return /^ghep/.test(f.t) }).slice(0, 2).map(function (f) { return { t: f.t, nho: f.t } });
    var meta = [];
    if (x.dep) meta.push('<em><svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" style="vertical-align:-1px"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/></svg> ' + esc(x.dep) + ' đề cử</em>');
    if (x.chon === 'chinh_sau') meta.push(x.kf.length ? '<em>Ảnh khách tự chỉnh: ' + x.kf.length + ' tệp</em>' : '<span style="color:var(--vang)">Chờ khách gửi ảnh chỉnh</span>');
    if (vid) meta.push(vid + ' video');
    var dau = '<div class="tt"><b>' + lkKem('ph', { al: x.album, ngay: String(x.ngay).slice(0, 10) }, esc(x.phong) + ' | ' + esc(x.gio)) + '</b><span>' + esc(x.cn) + ' | ' + stDM(x.ngay) + '</span></div>';
    if (ST_TAI === x.album) return '<div class="the stThe">' + dau + stChonTai(x) + '</div>';
    // 15/12 (Hào): album đã đăng / bỏ qua cũng hiện ảnh như Chờ đăng (chạm mở trình xem)
    var luoi = anh.length ? '<div class="dai">' + anh.map(function (f) { return '<button class="stAnh" onclick="stXem(\'' + x.album + '\',\'' + esc(f.t) + '\')"><img loading="lazy" decoding="async" src="' + esc(url(x, f.nho)) + '" alt=""></button>' }).join('') + '</div>' : (x.chep ? '' : '<p class="nho">Đang chép ảnh…</p>');
    var nhom = stNhom(x), bq = x.tt === 'bo_qua', dd = nhom === 'de_danh' || (x.de_danh && !bq);
    if (dd) meta.unshift('<em class="stSao">★ Để dành | ' + esc(x.de_danh) + '</em>');
    meta = meta.concat(bq ? ['<span class="stBq">Bỏ qua | ' + esc(x.tt_boi) + ' ' + esc(String(x.tt_luc).slice(11, 16)) + ' ' + stDM(x.tt_luc) + '</span>'] : ['Đồng ý ' + esc(String(x.luc).slice(11, 16)) + ' ' + stDM(x.luc)]).concat(['giữ tới ' + stDM(x.het)]).concat(x.nv.length ? ['trong ca: ' + esc(x.nv.join(', '))] : []);
    var tai = '<button onclick="ST_TAI=\'' + x.album + '\';veSt2()">Tải về</button>';
    var giua = bq ? '<button onclick="stTT(\'' + x.album + '\',\'cho\',null,this)">Hoàn tác</button>' : '<button onclick="stTT(\'' + x.album + '\',\'bo_qua\',null,this)">Bỏ qua</button>';
    var sao = x.de_danh ? '<button class="sao on" onclick="stDeDanh(\'' + x.album + '\',false,this)">Đăng xong</button>' : '<button class="sao" onclick="stDeDanh(\'' + x.album + '\',true,this)">☆ Để dành</button>';
    return '<div class="the stThe' + (bq ? ' da' : '') + (dd ? ' dd' : '') + '">' + luoi + dau +
      '<div class="mt">' + meta.map(function (m) { return '<span class="nw">' + m + '</span>' }).join(' | ') + '</div>' +
      (bq ? '' : stNen(x)) + '<div class="nuts ba">' + tai + giua + sao + '</div></div>';
  }).join('') + '</div>';
  if (!loc.length) h = h.replace('<div class="stLuoi"></div>', '<p class="nho">Chưa có album nào ở mục này.</p>');
  $('st').innerHTML = h;
}
// 12/12: Tải về mở bảng chọn từng tệp (mặc định chọn hết), tệp ảnh đầy đủ – không tải bản nhỏ t-
var ST_TAI = '';
function stTepTai(x) {
  var ten = x.tep.map(function (f) { return f.t });
  return x.kf.concat(x.tep).map(function (f) { return f.t }).filter(function (t) { return !(/^t-/.test(t) && ten.indexOf(t.slice(2)) >= 0) });
}
function stChonTai(x) {
  var ten = x.tep.map(function (f) { return f.t }), goc = ST_D.goc, ds = stTepTai(x);
  var o = ds.map(function (t) {
    var vid = /\.(mp4|mov)$/i.test(t), nho = ten.indexOf('t-' + t) >= 0 ? 't-' + t : t, nhan = /^k\d/.test(t) ? 'Khách chỉnh' : /^ghep/.test(t) ? 'Ảnh ghép' : '';
    return '<button class="on" data-t="' + esc(t) + '" onclick="this.classList.toggle(\'on\');stDemTai(this)">' +
      (vid ? '<span class="vd">Video' + (nhan ? '<br>' + nhan : '') + '</span>' : '<img loading="lazy" decoding="async" src="' + esc(goc + '/story/' + x.album + '/' + nho) + '" alt="">' + (nhan ? '<i>' + nhan + '</i>' : '')) + '</button>';
  }).join('');
  return '<p class="nho" style="margin:6px 0">Chạm để bỏ chọn tệp không cần tải.</p><div class="stChon">' + o + '</div>' +
    '<div class="nuts"><button onclick="ST_TAI=\'\';veSt2()">Huỷ</button><button class="vang" onclick="stTai(\'' + x.album + '\',this)">' + stNhanLuu(ds.length) + '</button></div>';
}
function stDemTai(b) { var th = b.closest('.stThe'), n = th.querySelectorAll('.stChon .on').length, v = th.querySelector('.nuts .vang'); v.textContent = stNhanLuu(n); v.disabled = !n; }
function stTai(id, nut) {
  var x = ST_D.d.ds.filter(function (y) { return y.album === id })[0]; if (!x) return;
  var ds = nut ? [].map.call(nut.closest('.stThe').querySelectorAll('.stChon .on'), function (b) { return b.getAttribute('data-t') }) : stTepTai(x);
  if (!ds.length) return;
  stLuu(id, ds, function () { ST_TAI = ''; veSt2(); });
}
// 13/12 (Hào): trên iPhone link ảnh lẻ mở thành tệp (phải lưu qua Files) → tải tệp về bằng fetch rồi mở bảng chia sẻ của máy:
// "Lưu hình ảnh / Lưu video" vào thẳng Photos. Máy không có chia sẻ tệp (máy tính) thì tải về như cũ.
var ST_BLOB = {};
function stCoChiaSe() { try { return !!(navigator.canShare && navigator.canShare({ files: [new File(['x'], 'x.jpg', { type: 'image/jpeg' })] })); } catch (e) { return false } }
function stNhanLuu(n) { return (stCoChiaSe() ? 'Lưu vào Ảnh' : 'Tải về') + (n > 1 ? ' (' + n + ')' : '') }
function stLay(id, t) {
  var k = id + '/' + t;
  if (!ST_BLOB[k]) ST_BLOB[k] = fetch(ST_D.goc + '/story/' + k, { credentials: 'include' }).then(function (r) { if (!r.ok) throw new Error('Không tải được ' + t); return r.blob() })
    .then(function (b) { var f = new File([b], 'mirafilm-' + id + '-' + t, { type: b.type || (/\.mp4$/i.test(t) ? 'video/mp4' : 'image/jpeg') }); ST_BLOB[k].xong = f; return f; }, function (e) { delete ST_BLOB[k]; throw e; });
  return ST_BLOB[k];
}
function stLuu(id, ds, xong) {
  if (!stCoChiaSe()) {
    ds.forEach(function (t, i) { setTimeout(function () { var a = document.createElement('a'); a.href = ST_D.goc + '/story/' + id + '/' + t + '?tai=1'; a.download = ''; document.body.appendChild(a); a.click(); a.remove(); }, i * 700) });
    bao('Đang tải ' + ds.length + ' tệp…'); if (xong) xong(); return;
  }
  // iPhone chỉ cho mở bảng chia sẻ ngay sau lần chạm: tệp đã tải sẵn thì mở luôn, chưa thì tải xong báo chạm lần nữa
  var pr = ds.map(function (t) { return stLay(id, t) }), san = pr.every(function (p) { return p.xong });
  if (san) { navigator.share({ files: pr.map(function (p) { return p.xong }) }).then(function () { if (xong) xong(); }, function (e) { if (e && e.name !== 'AbortError') bao('Không mở được bảng lưu: ' + e.message) }); return; }
  bao('Đang chuẩn bị ' + ds.length + ' tệp…');
  Promise.all(pr).then(function () { bao('Đã sẵn sàng. Chạm "' + stNhanLuu(ds.length) + '" lần nữa để lưu'); }, function (e) { bao(e.message) });
}
// Trình xem toàn màn hình trong /booth (không mở album của khách: không có thẻ đánh giá, không tính lượt mở album)
var SX = null;
function stXem(id, dau) {
  var x = ST_D.d.ds.filter(function (y) { return y.album === id })[0]; if (!x) return;
  var ds = stTepTai(x).filter(function (t) { return !/^ghep/.test(t) }).concat(stTepTai(x).filter(function (t) { return /^ghep/.test(t) }));
  SX = { id: id, ds: ds, chon: {} };
  var o = $('stXem') || document.body.appendChild(Object.assign(document.createElement('div'), { id: 'stXem' }));
  o.innerHTML = '<div class="sxDau"><button onclick="stDong()" aria-label="Đóng">✕</button><b id="sxSo"></b><button id="sxChon" onclick="stChonXem()">Chọn</button></div>' +
    '<div class="sxDai" id="sxDai" onscroll="stSoXem()">' + ds.map(function (t) {
      var u = esc(ST_D.goc + '/story/' + id + '/' + t);
      return '<div class="sxO" data-t="' + esc(t) + '">' + (/\.(mp4|mov)$/i.test(t) ? '<video src="' + u + '" controls playsinline preload="metadata"></video>' : '<img src="' + u + '" alt="" loading="lazy">') + '</div>';
    }).join('') + '</div><div class="sxDuoi"><button class="vang" id="sxLuu" onclick="stLuuXem()"></button></div>';
  o.classList.add('mo'); document.body.style.overflow = 'hidden';
  var i = Math.max(0, ds.indexOf(dau)); requestAnimationFrame(function () { $('sxDai').scrollLeft = i * $('sxDai').clientWidth; stSoXem(); });
}
function stSoXem() {
  if (!SX) return; var d = $('sxDai'), i = Math.round(d.scrollLeft / (d.clientWidth || 1)), t = SX.ds[i]; SX.i = i;
  $('sxSo').textContent = (i + 1) + ' / ' + SX.ds.length;
  if (SX.ph) { var a = $('sxMo'); if (a && t) a.href = SX.url(t); return; }
  $('sxChon').classList.toggle('on', !!SX.chon[t]); $('sxChon').textContent = SX.chon[t] ? '✓ Đã chọn' : 'Chọn';
  var n = Object.keys(SX.chon).length, cs = stCoChiaSe(); $('sxLuu').textContent = n ? (cs ? 'Lưu vào Ảnh' : 'Tải về') + ' | ' + n + ' đã chọn' : (cs ? 'Lưu ảnh này vào Ảnh' : 'Tải ảnh này');
  if (stCoChiaSe() && t) stLay(SX.id, t);   // tải sẵn ảnh đang xem để chạm Lưu là mở được bảng chia sẻ
}
function stChonXem() { var t = SX.ds[SX.i]; if (SX.chon[t]) delete SX.chon[t]; else { SX.chon[t] = 1; if (stCoChiaSe()) stLay(SX.id, t); } stSoXem(); }
function stLuuXem() { var ds = Object.keys(SX.chon); if (!ds.length) ds = [SX.ds[SX.i]]; ds = SX.ds.filter(function (t) { return ds.indexOf(t) >= 0 }); stLuu(SX.id, ds); }
// 15/12 Hào: QL xem ảnh của phiên ngay trong /booth (không mở trang album của khách: không có hộp đánh giá, ô story, không tính lượt mở)
function phXem(dau) {
  var p = PH_DS.filter(function (x) { return x.id === PH_CHON })[0]; if (!p || !p.al) return;
  var G = PH_GOC, so = function (t) { return parseInt(t.replace(/\D/g, '')) || 0 };
  var ds = p.af.filter(function (t) { return t === 'ghep.jpg' }).concat(p.af.filter(function (t) { return /^anh\d+\.jpg$/.test(t) }).sort(function (a, b) { return so(a) - so(b) }));
  if (!ds.length) return;
  SX = { ph: true, id: p.al, ds: ds, chon: {}, url: function (t) { return G + '/f/' + p.al + '/' + t } };
  var o = $('stXem') || document.body.appendChild(Object.assign(document.createElement('div'), { id: 'stXem' }));
  o.innerHTML = '<div class="sxDau"><button onclick="stDong()" aria-label="Đóng">✕</button><b id="sxSo"></b><span style="min-width:44px"></span></div>' +
    '<div class="sxDai" id="sxDai" onscroll="stSoXem()">' + ds.map(function (t) {
      var nho = p.af.indexOf('t-' + t) >= 0 ? SX.url('t-' + t) : '';
      return '<div class="sxO"><img src="' + esc(SX.url(t)) + '"' + (nho ? ' style="background:url(' + esc(nho) + ') center/contain no-repeat"' : '') + ' alt="" loading="lazy"></div>';
    }).join('') + '</div><div class="sxDuoi"><a class="sxNut" id="sxMo" target="_blank" rel="noopener">Mở ảnh cỡ lớn để lưu</a></div>';
  o.classList.add('mo'); document.body.style.overflow = 'hidden';
  var i = Math.max(0, ds.indexOf(dau)); requestAnimationFrame(function () { $('sxDai').scrollLeft = i * $('sxDai').clientWidth; stSoXem(); });
}
function stDong() { var o = $('stXem'); if (o) { o.classList.remove('mo'); o.innerHTML = ''; } document.body.style.overflow = ''; SX = null; }
document.addEventListener('keydown', function (e) { if (!SX) return; if (e.key === 'Escape') stDong(); if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { var d = $('sxDai'); d.scrollBy({ left: (e.key === 'ArrowRight' ? 1 : -1) * d.clientWidth, behavior: 'smooth' }); } });
// 17/12 (Hào: bấm Bỏ qua tự nhảy lên đầu trang): đổi trạng thái ngay tại chỗ, không tải lại cả mục.
// Thẻ thu gọn rồi rời danh sách, thanh báo dưới có "Hoàn tác" 5 giây. Máy chủ báo lỗi → thẻ trở lại như cũ + báo lỗi.
var ST_NHAN = { bo_qua: 'Đã bỏ qua', da_dang: 'Đã về Đã đăng', cho: 'Đã về Chờ đăng' };
function stTT(id, tt, kenh, nut) {
  var x = ST_D && ST_D.d.ds.filter(function (y) { return y.album === id })[0];
  if (!x) return goi('storyTT', { album: id, tt: tt, kenh: kenh || [] }).then(function () { ST_MO = ''; veSt(); }, function (e) { bao(e.message) });
  delete ST_GIU[id]; if (tt === 'cho' && stDang(x).length) tt = 'da_dang';   // 19/12: Hoàn tác Bỏ qua album đã đăng nơi nào đó → về Đã đăng
  var cu = { tt: x.tt, kenh: x.kenh, tt_boi: x.tt_boi, tt_luc: x.tt_luc }, n = new Date(), p2 = function (v) { return ('0' + v).slice(-2) };
  var doi = function (v) { x.tt = v.tt; x.kenh = v.kenh; x.tt_boi = v.tt_boi; x.tt_luc = v.tt_luc; };
  var the = nut && nut.closest('.stThe'), roi = the && !(ST_TT === 'tat_ca'), ve = function () { ST_MO = ''; veSt2(); };
  doi({ tt: tt, kenh: kenh || [], tt_boi: (TOI && TOI.ten) || '', tt_luc: n.getFullYear() + '-' + p2(n.getMonth() + 1) + '-' + p2(n.getDate()) + ' ' + p2(n.getHours()) + ':' + p2(n.getMinutes()) + ':00' });
  if (roi) { the.style.height = the.offsetHeight + 'px'; the.classList.add('stRoi'); void the.offsetHeight; the.style.height = '0px'; setTimeout(ve, 260); } else ve();
  bao(''); if (window.MF_NUT) window.MF_NUT.toast(ST_NHAN[tt] + ' | ' + x.phong + ' ' + x.gio, { loai: 'ok', hoanTac: tt === 'cho' ? null : function () { stTT(id, cu.tt, cu.kenh) } });
  return goi('storyTT', { album: id, tt: tt === 'da_dang' ? 'cho' : tt }).then(null, function (e) { doi(cu); ve(); bao(e.message, false); });
}
// 19/12: chạm 1 nền tảng = đánh dấu ngay (không cần bước Lưu); chạm lại = bỏ đánh dấu. Thẻ ở yên chỗ để bấm tiếp nơi khác.
function stKenh(id, k, nut) {
  var x = ST_D && ST_D.d.ds.filter(function (y) { return y.album === id })[0]; if (!x) return;
  var bat = !(x.dang && x.dang[k]), cu = { dang: JSON.parse(JSON.stringify(x.dang || {})), tt: x.tt, tt_boi: x.tt_boi, tt_luc: x.tt_luc }, n = new Date(), p2 = function (v) { return ('0' + v).slice(-2) };
  var luc = n.getFullYear() + '-' + p2(n.getMonth() + 1) + '-' + p2(n.getDate()) + ' ' + p2(n.getHours()) + ':' + p2(n.getMinutes()) + ':00';
  if (!ST_GIU[id]) ST_GIU[id] = stNhom(x);
  x.dang = x.dang || {}; if (bat) x.dang[k] = { b: (TOI && TOI.ten) || '', l: luc }; else delete x.dang[k];
  if (stDang(x).length) { if (x.tt !== 'da_dang') { x.tt = 'da_dang'; x.tt_boi = (TOI && TOI.ten) || ''; x.tt_luc = luc; } } else if (x.tt === 'da_dang') { x.tt = 'cho'; x.tt_boi = ''; x.tt_luc = ''; }
  veSt2();
  if (window.MF_NUT) window.MF_NUT.toast((bat ? 'Đã đăng ' : 'Bỏ đánh dấu ') + ST_KENH[k] + ' | ' + x.phong + ' ' + x.gio, { loai: 'ok', hoanTac: function () { stKenh(id, k) } });
  return goi('storyKenh', { album: id, kenh: k, bat: bat }).then(null, function (e) { x.dang = cu.dang; x.tt = cu.tt; x.tt_boi = cu.tt_boi; x.tt_luc = cu.tt_luc; veSt2(); bao(e.message, false); });
}
function stDeDanh(id, bat, nut) {
  var x = ST_D && ST_D.d.ds.filter(function (y) { return y.album === id })[0]; if (!x) return;
  if (nut) nut.disabled = true;
  return goi('storyDeDanh', { album: id, bat: bat }).then(function (r) {
    if (!ST_GIU[id]) ST_GIU[id] = stNhom(x);
    x.de_danh = r.de_danh; x.het = r.het; if (bat && x.tt === 'bo_qua') { x.tt = stDang(x).length ? 'da_dang' : 'cho'; }
    veSt2();
    if (window.MF_NUT) window.MF_NUT.toast((bat ? 'Đã để dành, giữ ảnh tới ' : 'Đăng xong, ảnh giữ tới ') + stDM(r.het), { loai: 'ok', hoanTac: function () { stDeDanh(id, !bat) } });
  }, function (e) { if (nut) nut.disabled = false; bao(e.message, false); });
}
function moGop(t) { var g = gopCua(t), c = TOI ? tabCo(TOI).filter(function (x) { return x[4] === g }) : []; tab(GOP_CUOI[g] || (c[0] ? c[0][0] : t)); }   // 17/12 nút dưới mở tab con dùng lần cuối (như menu máy tính)
function moBanDo() { location.href = 'ban-do/'; }
function moThem() { $('themSheet').classList.add('mo'); }
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js', { scope: './' }).catch(function () { });
// 10/12: app trên iPhone có lúc chạy bản cũ (iOS giữ app ngủ trong bộ nhớ nhiều ngày, mở lại không tải lại trang) →
// mỗi lần mở lại app / 10 phút: hỏi bản mới nhất (không qua bộ nhớ đệm), khác bản đang chạy thì tự tải lại.
var BAN = (/booth\.js\?v=([0-9a-f]+)/.exec([].map.call(document.scripts, function (x) { return x.src }).join(' ')) || [])[1] || '', BAN_LUC = 0;
function kiemBan(ep) {
  if (!BAN || document.hidden || (!ep && Date.now() - BAN_LUC < 60000)) return; BAN_LUC = Date.now();
  fetch('./?kb=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.text() : '' }).then(function (t) {
    var m = /booth\.js\?v=([0-9a-f]+)/.exec(t); if (!m || m[1] === BAN) return;
    if (document.querySelector('input:focus,textarea:focus,select:focus') || $('phCt') && $('phCt').classList.contains('mo') || innerWidth <= 820 && !$('gy').hidden && $('gyCt') && $('gyCt').classList.contains('mo')) return;   // đang gõ / đang xem phiên → lần sau
    var k = 'mfbooth_tai_' + m[1]; try { if (+sessionStorage.getItem(k) >= 2) return; sessionStorage.setItem(k, (+sessionStorage.getItem(k) || 0) + 1) } catch (e) { }
    location.replace('./?v=' + m[1] + (KHUNG_BD ? location.hash : ''));
  }).catch(function () { });
}
if (/[?&]v=/.test(location.search)) history.replaceState(null, '', location.pathname + location.hash);
document.addEventListener('visibilitychange', function () { kiemBan() });
addEventListener('pageshow', function (e) { if (e.persisted) kiemBan(1) });
addEventListener('focus', function () { kiemBan() });
setInterval(function () { kiemBan() }, 600000);
// ---------- tổng quan: doanh thu chốt ca (3 chi nhánh) + doanh thu từng máy booth
var CN = ['CN1', 'CN2', 'CN3'], MAU_CN = { CN1: '#C08A2E', CN2: '#1E9C8A', CN3: '#8A6FE0' }, MAU_MAY = ['#C08A2E', '#1E9C8A', '#8A6FE0', '#C9607F'];
var TQ = null, TQ_CN = 'CN3';
addEventListener('scroll', function () { if ($('tip').style.display === 'block') $('tip').style.display = 'none'; }, { passive: true });   // 07/12: điện thoại cuộn trang thì ẩn bảng chi tiết (không chạy theo trang)
document.addEventListener('touchstart', function (e) { if (!e.target.closest('svg')) $('tip').style.display = 'none'; }, { passive: true });
function tip(e, html) { var t = $('tip'); if (!html) { t.style.display = 'none'; return; } t.innerHTML = html; t.style.display = 'block'; var w = t.offsetWidth, h = t.offsetHeight, x = e.clientX + 16, y = e.clientY + 14; if (x + w > innerWidth - 8) x = e.clientX - w - 16; if (y + h > innerHeight - 8) y = innerHeight - h - 8; t.style.left = x + 'px'; t.style.top = y + 'px'; }
function dongTip(mau, ten, v, phu) { return '<div><span>' + (mau ? '<i style="background:' + mau + '"></i>' : '') + esc(ten) + '</span><span>' + tien(v) + (phu ? ' <small class="nho">' + phu + '</small>' : '') + '</span></div>'; }
function thangTien(mx) { var b = [1, 2, 2.5, 5, 10], p = Math.pow(10, Math.floor(Math.log10(Math.max(mx, 1) / 4))); for (var i = 0; i < b.length; i++) if (b[i] * p * 4 >= mx) return b[i] * p; return 10 * p; }
function ptDoi(a, b) { if (!b) return ''; var p = Math.round((a - b) / b * 100); return '<span class="' + (p >= 0 ? 'len' : 'xuong') + '">' + (p >= 0 ? '▲ ' : '▼ ') + Math.abs(p) + '%</span>'; }
function veCc() {   // doanh thu chốt ca 3 chi nhánh (bản Tổng quan cũ – đổi sang tab riêng 05/12)
  dangTai('cc');
  goi('tongQuan').then(function (d) { TQ = d; window.veTqNoi(); }, function (e) { $('cc').innerHTML = ''; bao(e.message) });
}
function bangDT() {   // ngày → { CN1: tong, …, pk: {CN1: …} }
  var m = {}; TQ.dt.forEach(function (r) { var x = m[r.ngay] = m[r.ngay] || { pk: {} }; x[r.cn] = r.tong; x.pk[r.cn] = r.pk || 0; }); return m;
}
// veTqNoi (tab Chốt ca) + dự báo: du-bao.js (17/12)
function chuGiai(ds) { return '<div class="chuGiai">' + ds.map(function (x) { return '<span><i class="' + (x[0] === 'gach' ? 'gach' : x[0] === 'soc' ? 'soc' : x[0] === 'db' ? 'db' : x[0] === 'nt' ? 'nt' : '') + '" style="' + (x[0] === 'gach' || x[0] === 'db' || x[0] === 'nt' ? '' : x[0] === 'soc' ? 'background:repeating-linear-gradient(135deg,#6B5A55 0 3px,#3a2c28 3px 6px)' : 'background:' + x[0]) + '"></i>' + esc(x[1]) + '</span>' }).join('') + '</div>'; }
// khung SVG chung: W×H, lề trái cho trục tiền
function rong(id) { return Math.max(300, Math.round($(id).clientWidth || 700)); }
function cao(h) { return innerWidth < 600 ? Math.round(h * .8) : h; }
function buocNhan(n, W, w) { return Math.max(1, Math.ceil(n * w / (W - 60))); }   // cách mấy cột thì ghi 1 nhãn ngày (nhãn rộng ~w px)
function khungSvg(id, W, H, mx, nhan) {
  var L = 46, R = 8, T = 10, B = 26, buoc = thangTien(mx), top = Math.max(buoc * Math.ceil(mx / buoc), buoc), s = '';
  var y = function (v) { return T + (H - T - B) * (1 - v / top) };
  for (var v = 0; v <= top + 1; v += buoc) s += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y(v) + '" y2="' + y(v) + '"/><text class="truc" x="' + (L - 8) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + trieu(v).replace('0k', '0') + '</text>';
  return { L: L, R: R, T: T, B: B, W: W, H: H, y: y, luoi: '<g class="luoi">' + s + '</g>' };
}
function bdBat(id, n, k, ham) {   // vùng rê chuột theo cột
  var el = $(id), sv = el.querySelector('svg');
  sv.addEventListener('mousemove', function (e) { var r = sv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * k.W, i = Math.floor((x - k.L) / ((k.W - k.L - k.R) / n)); if (i < 0 || i >= n) { tip(e); ham(-1); return; } tip(e, ham(i)); });
  sv.addEventListener('mouseleave', function (e) { tip(e); ham(-1); });
  sv.addEventListener('touchstart', function (e) { var t = e.touches[0], r = sv.getBoundingClientRect(), x = (t.clientX - r.left) / r.width * k.W, i = Math.floor((x - k.L) / ((k.W - k.L - k.R) / n)); if (i >= 0 && i < n) tip(t, ham(i)); }, { passive: true });
}
function cotChong(x, w, k, ds) {   // ds: [[giá trị, màu, gạch?]] từ dưới lên; khe 2px, đầu trên bo 4px
  var s = '', day = 0, cuoiI = -1, r = Math.min(4, w / 2); ds.forEach(function (d, i) { if (d[0] > 0) cuoiI = i; });
  ds.forEach(function (d, i) {
    if (d[0] <= 0) return; var y0 = k.y(day), y1 = k.y(day + d[0]), h = y0 - y1 - (day > 0 ? 2 : 0); day += d[0]; if (h <= 0) return;
    var f = d[2] ? 'url(#soc)' : d[1];
    s += i === cuoiI && h > r ? '<path d="M' + x + ',' + (y1 + h) + 'V' + (y1 + r) + 'Q' + x + ',' + y1 + ' ' + (x + r) + ',' + y1 + 'H' + (x + w - r) + 'Q' + (x + w) + ',' + y1 + ' ' + (x + w) + ',' + (y1 + r) + 'V' + (y1 + h) + 'Z" fill="' + f + '"/>' : '<rect x="' + x + '" y="' + y1 + '" width="' + w + '" height="' + h + '" fill="' + f + '"/>';
  });
  return s;
}
var SOC = '<defs><pattern id="soc" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="#3a2c28"/><rect width="3" height="6" fill="#6B5A55"/></pattern></defs>';
function veBd2(DT, cuoi) {
  var c = TQ_CN, ds = [], i; for (i = 29; i >= 0; i--) { var n = cong(cuoi, -i), t = cong(n, -7); ds.push({ n: n, v: DT[n] ? DT[n][c] || 0 : null, tr: DT[t] ? DT[t][c] || 0 : null }); }
  var mx = Math.max.apply(null, ds.map(function (x) { return Math.max(x.v || 0, x.tr || 0) }).concat([1])), k = khungSvg('bd2', rong('bd2'), cao(240), mx), cw = (k.W - k.L - k.R) / 30, s = '', l1 = '', l2 = '';
  var X = function (i) { return k.L + cw * i + cw / 2 };
  ds.forEach(function (x, i) {
    var w = nd(x.n).getDay(); if (w === 0 || w === 6) s += '<rect x="' + (k.L + cw * i) + '" y="' + k.T + '" width="' + cw + '" height="' + (k.H - k.T - k.B) + '" fill="rgba(212,169,94,.045)"/>';
    if (x.v != null) l1 += (l1 ? 'L' : 'M') + X(i).toFixed(1) + ',' + k.y(x.v).toFixed(1);
    if (x.tr != null) l2 += (l2 ? 'L' : 'M') + X(i).toFixed(1) + ',' + k.y(x.tr).toFixed(1);
    if ((29 - i) % buocNhan(30, k.W, 70) === 0) s += '<text class="truc" x="' + X(i) + '" y="' + (k.H - 8) + '" text-anchor="middle">' + thuNgay(x.n) + '</text>';
  });
  s += '<path class="mo" d="' + l2 + '" fill="none" stroke="rgba(233,230,215,.45)" stroke-width="1.5" stroke-dasharray="4 4"/><path class="duong" pathLength="1" d="' + l1 + '" fill="none" stroke="' + MAU_CN[c] + '" stroke-width="2" stroke-linejoin="round"/>';
  $('bd2').innerHTML = '<svg viewBox="0 0 ' + k.W + ' ' + k.H + '" role="img" aria-label="Doanh thu ngày ' + c + '">' + k.luoi + s + '<line id="bd2Hl" x1="-9" x2="-9" visibility="hidden" stroke="rgba(233,230,215,.35)" y1="' + k.T + '" y2="' + (k.H - k.B) + '"/><circle id="bd2Dot" r="4.5" fill="' + MAU_CN[c] + '" stroke="#1F0E0B" stroke-width="2" style="display:none"/></svg>';
  bdBat('bd2', 30, k, function (i) {
    var hl = $('bd2Hl'), dot = $('bd2Dot'); if (i < 0) { hl.setAttribute('visibility', 'hidden'); dot.style.display = 'none'; return; }
    hl.setAttribute('visibility', 'visible');
    var x = ds[i]; hl.setAttribute('x1', X(i)); hl.setAttribute('x2', X(i)); if (x.v != null) { dot.style.display = ''; dot.setAttribute('cx', X(i)); dot.setAttribute('cy', k.y(x.v)); }
    return '<b>' + c + ' · ' + thuNgay(x.n) + '</b>' + dongTip(MAU_CN[c], 'Doanh thu', x.v || 0) + dongTip('', thuNgay(cong(x.n, -7)), x.tr || 0) + (x.v != null && x.tr ? '<div class="tong"><span>So tuần trước</span><span>' + ptDoi(x.v, x.tr) + '</span></div>' : '');
  });
  if (lanDau('bd2|' + c)) bdVao('bd2');
}
function veBd3(DT, cuoi) {
  var c = TQ_CN, may = {}, theo = {}, i;
  TQ.may.forEach(function (r) { if (r.cn !== c) return; var ten = r.phong || r.may; may[ten] = (may[ten] || 0) + r.tm + r.ck; (theo[r.ngay] = theo[r.ngay] || {})[ten] = ((theo[r.ngay] || {})[ten] || 0) + r.tm + r.ck; });
  var ten = Object.keys(may).sort(function (a, b) { return may[b] - may[a] }), khac = ten.length > 4 ? ten.splice(3) : [];   // tối đa 4 màu, còn lại gộp "Máy khác"
  var nhom = ten.map(function (t, j) { return { ten: t, mau: MAU_MAY[j], ds: [t] } }); if (khac.length) nhom.push({ ten: 'Máy khác', mau: MAU_MAY[3], ds: khac });
  var ds = []; for (i = 13; i >= 0; i--) {
    var n = cong(cuoi, -i), th = theo[n] || {}, v = nhom.map(function (g) { return g.ds.reduce(function (s, t) { return s + (th[t] || 0) }, 0) }), biet = v.reduce(function (s, x) { return s + x }, 0);
    var chot = DT[n] && DT[n][c] != null ? DT[n][c] - (DT[n].pk[c] || 0) : null; ds.push({ n: n, v: v, con: chot == null ? 0 : Math.max(0, chot - biet), chot: chot, biet: biet });
  }
  $('cg3').innerHTML = chuGiai(nhom.map(function (g) { return [g.mau, g.ten] }).concat([['soc', 'Máy chưa chuyển app']]));
  var mx = Math.max.apply(null, ds.map(function (x) { return x.biet + x.con }).concat([1])), k = khungSvg('bd3', rong('bd3'), cao(240), mx), cw = (k.W - k.L - k.R) / 14, bw = Math.min(cw * .62, 34), s = '';
  ds.forEach(function (x, i) {
    var X = k.L + cw * i + (cw - bw) / 2, w = nd(x.n).getDay();
    s += '<g class="cot" style="animation-delay:' + Math.min(i * 30, 300) + 'ms">' + cotChong(X, bw, k, nhom.map(function (g, j) { return [x.v[j], g.mau] }).concat([[x.con, '', 1]])) + '</g>';
    s += '<text class="truc" x="' + (X + bw / 2) + '" y="' + (k.H - 8) + '" text-anchor="middle"' + (w === 0 || w === 6 ? ' style="fill:var(--vang)"' : '') + '>' + ((13 - i) % buocNhan(14, k.W, 70) ? '' : thuNgay(x.n)) + '</text>';
  });
  $('bd3').innerHTML = '<svg viewBox="0 0 ' + k.W + ' ' + k.H + '" role="img" aria-label="Doanh thu từng máy ' + c + '">' + SOC + k.luoi + s + '<rect id="bd3Hl" fill="rgba(233,230,215,.06)" width="0" height="0"/></svg>';
  bdBat('bd3', 14, k, function (i) {
    var hl = $('bd3Hl'); if (i < 0) { hl.setAttribute('width', 0); return; } hl.setAttribute('x', k.L + cw * i); hl.setAttribute('y', k.T); hl.setAttribute('width', cw); hl.setAttribute('height', k.H - k.T - k.B);
    var x = ds[i];
    return '<b>' + c + ' · ' + thuNgay(x.n) + '</b>' + nhom.map(function (g, j) { return x.v[j] ? dongTip(g.mau, g.ten, x.v[j]) : '' }).join('') + (x.con ? '<div><span><i style="background:repeating-linear-gradient(135deg,#6B5A55 0 3px,#3a2c28 3px 6px)"></i>Máy chưa chuyển app</span><span>' + tien(x.con) + '</span></div>' : '') +
      '<div class="tong"><span>' + (x.chot == null ? 'Chưa có chốt ca' : 'Chốt ca (trừ phụ kiện)') + '</span><span>' + (x.chot == null ? tien(x.biet) : tien(x.chot)) + '</span></div>';
  });
  if (lanDau('bd3|' + c)) bdVao('bd3');
}

var CO_GIAN = 0, CO_RONG = innerWidth; addEventListener('resize', function () { if (innerWidth === CO_RONG) return; CO_RONG = innerWidth;   /* 26/12: chỉ đổi chiều cao (thanh địa chỉ, bàn phím điện thoại) thì không vẽ lại, kẻo đóng mất ô đang chọn */ clearTimeout(CO_GIAN); CO_GIAN = setTimeout(function () { if (TQ && !$('tq').hidden && $('vo').style.display !== 'none') window.veTqNoi(); }, 200); });

// ---------- tài khoản (chỉ admin): đặt mật khẩu quản lý, khoá, nhật ký thao tác
function veTk() {
  dangTai('tk');
  goi('taiKhoan').then(function (d) {
    var h = '<h2>Tài khoản</h2><p class="nho ghiChu" style="margin:-8px 0 16px">Quản lý chỉ thấy ' + TABS.filter(function (t) { return !t[2] }).map(function (t) { return t[1] }).join(', ') + '; Máy chụp (duyệt máy, màu xmp), Giá &amp; khung, Analytics, Tài khoản chỉ admin (chặn cả ở máy chủ). Điều hành thấy và duyệt mọi việc vận hành như admin, trừ nhóm Cấu hình, Bản đồ, Văn phòng. Mật khẩu lưu dạng băm, không ai xem lại được; quên thì đặt mật khẩu mới. Đặt mật khẩu mới = tài khoản đó bị đăng xuất mọi nơi. Nhớ đăng nhập: admin 3 ngày, tài khoản nhân viên (quản lý) 30 ngày; sai 5 lần khoá 10 phút.</p>';
    h += '<div class="the cuon"><table><tr><th>Tài khoản</th><th>Vai</th><th>Mật khẩu</th><th>Đăng nhập cuối</th><th></th></tr>' + d.ds.map(function (t, i) {
      var la = TOI && t.email === TOI.email;
      return '<tr><td><b style="font-weight:500">' + esc(t.ten || '') + '</b><div class="nho">' + esc(t.email) + '</div></td><td><span class="nhan ' + (t.vai === 'admin' ? 'vang' : '') + '">' + (t.vai === 'admin' ? 'Quản trị' : t.vai === 'dh' ? 'Điều hành' : t.vai === 'nv' ? 'Nhân viên' : 'Quản lý') + '</span>' + (t.khoa ? ' <span class="nhan do">Đang khoá</span>' : '') + '</td>' +
        '<td>' + (t.coMK ? 'Đã đặt' + (t.doi ? '<div class="nho">' + esc(lucNgan(t.doi)) + '</div>' : '') : '<span class="nhan do">Chưa có</span>') + '</td><td>' + (t.cuoi ? esc(lucNgan(t.cuoi)) : '<span class="nho">–</span>') + '</td>' +
        '<td style="white-space:normal">' + (t.vai !== 'admin' || la ? '<input type="password" id="tkMk' + i + '" placeholder="Mật khẩu mới" autocomplete="new-password" style="width:170px"> <button class="n chinh" onclick="tkDatMK(\'' + esc(t.email) + '\',' + i + ')">Đặt</button> ' : '') +
        (t.vai !== 'admin' ? '<button class="n' + (t.khoa ? '' : ' do') + '" onclick="tkKhoa(\'' + esc(t.email) + '\',' + (t.khoa ? 0 : 1) + ')">' + (t.khoa ? 'Mở khoá' : 'Khoá') + '</button>' : '') + '</td></tr>';
    }).join('') + '</table></div>';
    h += '<div class="the"><h3>PIN in thử của tôi</h3><p class="nho">Để anh in thử / in lại miễn phí ở máy booth như nhân viên: màn Nội bộ › Chụp test › In › chọn tên <b>' + esc((TOI && TOI.ten) || 'Admin') + ' (admin)</b> (cuối danh sách) › nhập PIN. PIN lưu dạng băm, không ai xem lại được; quên thì đặt PIN mới.</p><div class="hang" style="align-items:center"><span class="nhan ' + (d.pinTest ? 'la' : 'do') + '">' + (d.pinTest ? 'Đã đặt' : 'Chưa đặt') + '</span><input type="password" id="tkPinTest" inputmode="numeric" maxlength="4" placeholder="4 số" autocomplete="off" style="width:90px"> <button class="n chinh" onclick="tkPinTest(0)">' + (d.pinTest ? 'Đổi PIN' : 'Đặt PIN') + '</button>' + (d.pinTest ? ' <button class="n" onclick="tkPinTest(1)">Xoá PIN</button>' : '') + '</div></div>';
    h += '<div class="the"><h3>Thêm tài khoản quản lý, điều hành</h3><div class="hang"><label>Email<input id="tkEmail" placeholder="ten@mirafilm.vn" style="width:230px"></label><label>Tên<input id="tkTen" style="width:160px"></label><label>Vai<select id="tkVai"><option value="ql">Quản lý</option><option value="dh">Điều hành</option></select></label><button class="n" onclick="tkThem()">Thêm</button></div><p class="nho">Thêm xong thì đặt mật khẩu ở bảng trên rồi gửi riêng cho người đó.</p></div>';
    h += '<div class="the"><h3>Thêm / sửa tài khoản nhân viên</h3><div class="hang"><label>Email<input id="nvEmail" placeholder="ten@gmail.com" style="width:230px"></label><label>Tên (đúng như DS nhân viên)<input id="nvTen" style="width:160px"></label>' +
      ['CN1', 'CN2', 'CN3'].map(function (c) { return '<label style="flex-direction:row;align-items:center;gap:6px"><input type="checkbox" class="nvCn" value="' + c + '">' + c + '</label>'; }).join('') +
      '<button class="n" onclick="nvThem()">Lưu</button></div><p class="nho">Nhân viên đăng nhập ở <b>mirafilm.vn/nhan-vien/</b> (thêm vào màn hình chính như app): Vào ca / Ra ca ở chi nhánh được tick. Lưu xong thì đặt mật khẩu ban đầu ở bảng trên và gửi riêng cho nhân viên; nhân viên tự đổi được. Email đã có thì Lưu = sửa tên / chi nhánh.</p></div>';
    h += '<div class="the"><h3>Nhật ký thao tác (100 gần nhất)</h3><div class="cuon" style="max-height:40vh"><table><tr><th>Lúc</th><th>Ai</th><th>Việc</th></tr>' + (d.nk.map(function (n) { return '<tr><td class="thu">' + esc(lucNgan(n.luc)) + '</td><td>' + esc(n.email) + '</td><td style="white-space:normal">' + esc(n.viec) + '</td></tr>' }).join('') || '<tr><td colspan="3" class="nho">Chưa có</td></tr>') + '</table></div></div>';
    h += '<div class="the hl" id="tkHaiLop"><h3>Đăng nhập 2 lớp</h3><p class="nho">Đang tải…</p></div>';   // 25/12 hai-lop.js
    $('tk').innerHTML = h;
    var tkThe = $('tk').querySelectorAll(':scope > .the');   // 24/12: 4 mục (muc-gon.js)
    mucGon('tk', [
      { k: 'ds', ten: 'Tài khoản đăng nhập', el: [tkThe[0], tkThe[2]], tom: function () {
        var chua = d.ds.filter(function (t) { return !t.coMK && !t.khoa }), khoaN = d.ds.filter(function (t) { return t.khoa }).length;
        return { tt: chua.length ? 'vang' : 'la', chu: chua.length ? 'Chưa có mật khẩu: ' + mgTen(chua.map(function (t) { return t.ten || t.email })) : d.ds.length + ' tài khoản' + (khoaN ? ' | ' + khoaN + ' đang khoá' : '') };
      } },
      { k: 'hl', ten: 'Đăng nhập 2 lớp', el: [tkThe[5]], tom: hlTom },
      { k: 'nv', ten: 'Thêm, sửa nhân viên', el: [tkThe[3]], tom: function () { return { tt: '', chu: 'Email, tên, chi nhánh được vào ca' } } },
      { k: 'pin', ten: 'PIN in thử của tôi', el: [tkThe[1]], tom: function () { return { tt: d.pinTest ? 'la' : '', chu: d.pinTest ? 'Đã đặt' : 'Chưa đặt' } } },
      { k: 'nk', ten: 'Nhật ký thao tác', el: [tkThe[4]], tom: function () { var n = d.nk[0]; return { tt: '', chu: n ? 'Gần nhất ' + lucNgan(n.luc) + ' | ' + n.viec : 'Chưa có' } } }]);
    hlVe();
  }, function (e) { $('tk').innerHTML = ''; bao(e.message) });
}
function tkDatMK(email, i) {
  var mk = $('tkMk' + i).value; if (!mk) { bao('Nhập mật khẩu mới'); return; }
  goi('datMK', { email: email, mk: mk }).then(function (d) { if (d && d.vai) luuTok(d); bao(''); alert('Đã đặt mật khẩu cho ' + email + (d && d.vai ? '' : '. Gửi riêng mật khẩu cho người dùng (không gửi qua nhóm chung).')); veTk(); }, function (e) { bao(e.message) });
}
function tkPinTest(xoa) {
  var pin = xoa ? '' : $('tkPinTest').value.trim();
  if (!xoa && !/^\d{4}$/.test(pin)) { bao('PIN in thử là 4 chữ số'); return; }
  if (xoa && !confirm('Xoá PIN in thử? Tên admin sẽ biến khỏi danh sách in thử ở máy booth.')) return;
  goi('pinTest', { pin: pin }).then(function () { bao(''); alert(xoa ? 'Đã xoá PIN in thử.' : 'Đã lưu PIN in thử. Ở máy booth chọn tên có chữ (admin) rồi nhập PIN này.'); veTk(); }, function (e) { bao(e.message) });
}
function tkKhoa(email, k) { if (k && !confirm('Khoá ' + email + '? Người này bị đăng xuất ngay.')) return; goi('khoaTK', { email: email, khoa: k }).then(veTk, function (e) { bao(e.message) }); }
function nvThem() {
  var cn = [].filter.call(document.querySelectorAll('.nvCn'), function (x) { return x.checked; }).map(function (x) { return x.value; }).join(',');
  if (!cn) { bao('Tick ít nhất 1 chi nhánh'); return; }
  goi('themTK', { email: $('nvEmail').value, ten: $('nvTen').value, vai: 'nv', cn: cn }).then(veTk, function (e) { bao(e.message) });
}
// Vào ca + Lịch tuần: booth/vao-ca.js (17/12)
// Hoá đơn chi tiền mặt (app nhân viên, 04/12): ảnh lưu riêng 13 tháng, xếp theo tháng → tuần → chi nhánh
var HD_KY = 'thang', HD_CN = '';
function veHd() {
  dangTai('hd'); var d = new Date(), tu = ngay(new Date(d.getFullYear(), d.getMonth(), 1)), den = ngay(d);
  if (HD_KY === 'thangtruoc') { tu = ngay(new Date(d.getFullYear(), d.getMonth() - 1, 1)); den = ngay(new Date(d.getFullYear(), d.getMonth(), 0)); }
  if (HD_KY === '3thang') tu = ngay(new Date(d.getFullYear(), d.getMonth() - 2, 1));
  if (/^r:/.test(HD_KY)) { tu = khoang(HD_KY).tu; den = khoang(HD_KY).den; }
  if (HD_KY === 'nam') tu = ngay(new Date(d.getFullYear(), d.getMonth() - 12, 1));
  moiNhat('hd', Promise.all([goi('hoaDon', { tu: tu, den: den }), goc()])).then(function (r) {
    var G = r[1], ds = r[0].filter(function (x) { return !HD_CN || x.cn === HD_CN; });
    var dauTuan = function (s) { var x = nd(s), w = (x.getDay() + 6) % 7; x.setDate(x.getDate() - w); return ngay(x); };
    var nhom = {}; ds.forEach(function (x) { var th = x.ngay.slice(0, 7), tu2 = dauTuan(x.ngay); ((nhom[th] = nhom[th] || {})[tu2] = nhom[th][tu2] || []).push(x); });
    // 17/12 (Hào: vỡ trên điện thoại): mỗi khoản 1 dòng – ảnh hoá đơn (hoặc ô "chưa ảnh") | khoản + ca, người ghi | số tiền
    var h = '<div class="hdDau"><h2>Hoá đơn chi</h2><button class="n" onclick="ChiKet.mo({goi:goi,cn:HD_CN,xong:veHd})">+ Khoản chi</button></div><p class="nho ghiChu" style="margin:-8px 0 14px">Khoản chi tiền mặt lấy từ két, kèm ảnh hoá đơn: nhân viên ghi trong Chốt ca, quản lý và admin ghi bằng nút + Khoản chi (trong ca hoặc ngoài ca). Ảnh lưu riêng, tự xoá sau 13 tháng. Số tiền cũng vào tab Chi tiền mặt của từng chi nhánh.</p>' +
      '<div class="chip locTq"><select aria-label="Thời gian" onchange="HD_KY=this.value;veHd()">' + kyThem([['thang', 'Tháng này'], ['thangtruoc', 'Tháng trước'], ['3thang', '3 tháng'], ['nam', '13 tháng']], HD_KY).map(function (x) { return '<option value="' + x[0] + '"' + (HD_KY === x[0] ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select>' +
      '<select aria-label="Chi nhánh" onchange="HD_CN=this.value;veHd()"><option value="">Mọi chi nhánh</option>' + CN.map(function (c) { return '<option' + (c === HD_CN ? ' selected' : '') + '>' + c + '</option>'; }).join('') + '</select></div>';
    var tong = ds.reduce(function (t, x) { return t + x.so; }, 0), coAnh = ds.filter(function (x) { return x.anh; }).length;
    h += '<div class="kpi kpi3"><div><span>Tổng chi</span><b>' + trieu(tong) + '</b></div><div><span>Số khoản</span><b>' + ds.length + '</b></div><div><span>Thiếu ảnh</span><b' + (ds.length - coAnh ? ' class="xuong"' : '') + '>' + (ds.length - coAnh) + '</b></div></div>';
    if (!ds.length) h += '<div class="the"><p class="nho">Chưa có khoản chi nào trong kỳ này.</p></div>';
    Object.keys(nhom).sort().reverse().forEach(function (th) {
      var tt = 0; Object.keys(nhom[th]).forEach(function (w) { nhom[th][w].forEach(function (x) { tt += x.so; }); });
      h += '<h3 class="hdThang">Tháng ' + th.slice(5) + '/' + th.slice(0, 4) + '<span>' + tien(tt) + '</span></h3>';
      Object.keys(nhom[th]).sort().reverse().forEach(function (w) {
        var dsW = nhom[th][w], theoCN = {}; dsW.forEach(function (x) { (theoCN[x.cn] = theoCN[x.cn] || []).push(x); });
        h += '<div class="the hdTuan"><div class="hdTuanDau">Tuần từ ' + esc(thuNgay(w)) + '</div>' + Object.keys(theoCN).sort().map(function (c) {
          var t = theoCN[c].reduce(function (a, x) { return a + x.so; }, 0);
          return '<div class="hdCn"><i style="background:' + (MAU_CN[c] || 'var(--xam)') + '"></i>' + c + '<span>' + tien(t) + '</span></div>' + theoCN[c].map(function (x) {
            return '<div class="hdDong">' + (x.anh ? '<a class="hdAnh" href="' + G + x.anh + '" target="_blank"><img src="' + G + x.anh + '" alt="Hoá đơn" loading="lazy" decoding="async"></a>' : '<span class="hdAnh hdChua">chưa ảnh</span>') +
              '<span class="hdNd"><b>' + esc(x.khoan) + (x.nd ? ': ' + esc(x.nd) : '') + '</b><small>' + lkKem('ds', { cn: x.cn, ngay: x.ngay }, esc(thuNgay(x.ngay)) + ' · ' + esc(ChiKet.nhanCa(x.ca))) + ' | ' + esc(x.nguoi) + '</small></span><span class="hdSo">' + tien(x.so) + '</span></div>';
          }).join('');
        }).join('') + '</div>';
      });
    });
    $('hd').innerHTML = h;
  }, function (e) { $('hd').innerHTML = ''; bao(e.message); });
}
function tkThem() { goi('themTK', { email: $('tkEmail').value, ten: $('tkTen').value, vai: $('tkVai').value }).then(veTk, function (e) { bao(e.message) }); }
// ---------- phiên chụp
// ---------- phiên chụp (ảnh khách từ album R2)
var PH_TEST = false;   // 06/12: chỉ xem lượt test (nhân viên chụp/in miễn phí, kèm tên)
var PH_LOAI = '', PH_KY = 'nay', PH_PHONG = '', PH_CANH = false, PH_DS = [], PH_CHON = '', PH_LUOI = false, PH_TIM = '', PH_MO1 = false, PH_GIO = null, PH_LUC = '', PH_LUOT = 0;   // PH_GIO: chỉ phiên trong khung giờ (một ca, 10 phút soi camera); PH_LUC: mở phiên gần giờ này nhất
try { PH_LUOI = localStorage.getItem('mfbooth_luoi') === '1' } catch (e) { }
function maTim(t) { t = String(t || '').trim(); var m = /#([a-z0-9]{8,16})/i.exec(t) || /([a-z0-9]{12})/i.exec(t); return m ? m[1].toLowerCase() : t.toLowerCase(); }
function doiLuoi(v) { PH_LUOI = v; try { localStorage.setItem('mfbooth_luoi', v ? '1' : '0') } catch (e) { } vePh(); }
function goc() { return mayChu().then(function (u) { return u.replace(/\?api=1$/, '').replace(/\/$/, '') }); }
function laTest(p) { return /^Test/.test(p.tt || ''); }
function laInQuay(p) { return /^(In (lại|thêm)|Chụp bù|Hoàn tiền|Chưa in)/.test(p.tt || ''); }   // 26/12 (Hào): In lại / In thêm ở màn Nội bộ ghi dòng riêng, không có màu + khung → có tiền nhưng không phải phiên chụp. 28/12: Chụp bù / Hoàn tiền đi kèm phiên đã trả tiền, không đếm lần 2
function laSb(p) { return p.loai === 'sb'; }   // 15/12 (Hào): lượt selfbooth CN2 = 1 phiên (quầy ghi tiền, máy phòng ghi ảnh/album)
function tnPh(p) { var a = p.af || []; if (a.indexOf('nho.jpg') >= 0) return 'nho.jpg'; if (a.indexOf('ghep.jpg') >= 0) return 'ghep.jpg';
  var t = a.filter(function (x) { return /^t-anh\d+\.jpg$/.test(x) }).sort(function (x, y) { return parseInt(x.slice(5)) - parseInt(y.slice(5)) }); return t[0] || ''; }
function ttNhan(p) { return /⚠/.test(p.ghi || '') ? 'do' : laTest(p) ? 'test' : p.tt === 'Mã 100%' || p.tt === 'Thử' ? 'vang' : 'la'; }
function khoChu(k) { return k === 'nho' ? 'nhỏ' : k === 'lon' ? 'lớn' : (k || '') }
function chipKy(bien, ham, dsKy) { return kyThem(dsKy || [['nay', 'Hôm nay'], ['7', '7 ngày'], ['thang', 'Tháng này'], ['thangtruoc', 'Tháng trước']], window[bien]).map(function (x) { return '<button class="' + (window[bien] === x[0] ? 'on' : '') + '" onclick="' + bien + '=\'' + x[0] + '\';' + ham + '()">' + x[1] + '</button>' }).join(''); }
var KY_PH = [['nay', 'Hôm nay'], ['qua', 'Hôm qua'], ['7', '7 ngày'], ['thang', 'Tháng này'], ['thangtruoc', 'Tháng trước']];   // 07/12: điện thoại chọn bằng 1 ô thả xuống
function loaiPhNay() { return PH_CANH ? 'ck' : PH_TEST ? 'test' : PH_LOAI; }
function loaiPh(v) { PH_CANH = v === 'ck'; PH_TEST = v === 'test'; PH_LOAI = v === 'pb' || v === 'sb' ? v : ''; vePh(); }
// 24/12 (Hào: Phiên chụp hơi lag). Đo với 95 phiên/ngày: xem "Tháng này" vẽ một lần hơn 2.000 dòng nên trang đứng 1–2 giây, đổi phòng cũng tải lại từ máy chủ.
// PH_KHO = danh sách của kỳ vừa tải: đổi phòng, loại, kiểu xem trong 1 phút thì lọc tại chỗ. Mở lại tab: hiện ngay bản đang có, tải số mới phía sau.
var PH_KHO = null, PH_LO = 60, PH_VE = 0, PH_QS = null, PH_DN = 0;
function phKhoang() { return khoang(PH_KY === '30' ? '7' : PH_KY); }
function phQuen() { PH_KHO = null; PH_DS = []; PH_LUOT++; PH_DN++; $('ph').innerHTML = ''; }   // đăng xuất: người đăng nhập sau (quản lý chỉ xem chi nhánh mình) không thấy danh sách của người trước
function phTai(k) { var dn = PH_DN; return goi('phien', k).then(function (ds) { if (dn === PH_DN) PH_KHO = { k: k.tu + '|' + k.den, luc: Date.now(), goc: JSON.stringify(ds), ds: ds }; return ds; }); }
function phCo(k, phut) { return PH_KHO && !PH_MO1 && PH_KHO.k === k.tu + '|' + k.den && Date.now() - PH_KHO.luc < phut * 60000; }   // mở đúng 1 phiên từ nơi khác (PH_MO1) thì luôn hỏi máy chủ
function phMo() {
  var k = phKhoang(); if (!phCo(k, 10)) return vePh();
  var cu = PH_KHO.goc; PH_KHO.luc = Date.now(); vePh(); var luot = PH_LUOT;
  phTai(k).then(function () {
    if (luot !== PH_LUOT || $('ph').hidden || !PH_KHO || PH_KHO.goc === cu) return;
    if (document.activeElement === $('phTim') || (innerWidth <= 820 && $('phCt') && $('phCt').classList.contains('mo'))) return;   // đang gõ tìm hoặc đang xem 1 phiên: không vẽ lại ngang chừng, lần đổi lọc sau sẽ có số mới
    vePh(PH_VE);
  }, function (e) { if (luot === PH_LUOT) bao(e.message); });
}
function phDong(p, i) {   // 1 dòng của Danh sách (kèm dòng ngày khi sang ngày mới)
  var n0 = p.luc.slice(0, 10), dau = !i || PH_DS[i - 1].luc.slice(0, 10) !== n0 ? '<tr class="ngayTr"><td colspan="5">' + dongNgayPh(n0) + '</td></tr>' : '', tn = tnPh(p);
  return dau + '<tr class="dong' + (p.id === PH_CHON ? ' on' : '') + '" onclick="chonPh(' + i + ')"><td class="c1">' + (tn ? '<img class="tn" loading="lazy" decoding="async" src="' + PH_GOC + '/f/' + p.al + '/' + tn + '" alt="" onload="if(this.naturalWidth>this.naturalHeight)this.className=\'tn ngang\'">' : '<span class="tn"></span>') + '</td>' +
    '<td class="c2"><b style="font-weight:500"><span class="ngPh">' + esc(thuNgay(p.luc)) + ' </span>' + esc(String(p.luc).slice(11, 16)) + '</b><div class="nho">' + esc(p.phong || p.may) + '</div></td>' +
    (laSb(p) ? '<td class="c3">Self-booth · ' + esc((p.khung || '').replace(/^Gói /, '')) + '<div class="nho">' + esc(p.khach || '—') + ' · ' + (p.soAnh ? p.soAnh + ' ảnh' : 'đang chụp / chưa báo ảnh') + '</div></td>' :
    '<td class="c3">' + esc(p.khung || '—') + '<div class="nho">' + esc(p.kieu || '—') + ' · ' + khoChu(p.kho) + (laTest(p) ? '' : ' ×' + p.sl) + '</div></td>') +
    '<td class="c4"><span class="nhan ' + ttNhan(p) + '">' + esc(/⚠/.test(p.ghi || '') ? '⚠ ' + p.tt : p.tt) + '</span>' + (laSb(p) ? (p.sau ? '<div class="nho">' + esc(p.sau) + '</div>' : '') : p.nvTen ? '<div class="nho">' + esc(p.nvTen) + (laTest(p) ? ' · ' + (p.to > 0 ? p.to + ' tờ in' : 'không in') : '') + '</div>' : laTest(p) ? '<div class="nho">' + (p.to > 0 ? p.to + ' tờ in' : 'không in') + '</div>' : '') + '</td><td class="c5 r" style="font-variant-numeric:tabular-nums">' + tien(p.tm + p.ck) + '</td></tr>';
}
function phLo(a) {   // vẽ thêm 1 lô khi cuộn gần tới cuối, không vẽ hết cả tháng một lần
  var b = Math.min(PH_DS.length, a + PH_LO), i, h = ''; PH_VE = b;
  if (PH_LUOI) return luoiPh(PH_GOC, a, b);
  for (i = a; i < b; i++) h += phDong(PH_DS[i], i);
  return h;
}
function phThem() {
  var a = PH_VE, o = document.querySelector('#ph .phDs'); if (!o || a >= PH_DS.length) return;
  if (PH_LUOI) { var tam = document.createElement('div'); tam.innerHTML = phLo(a); var cuoi = o.querySelectorAll('.luoiPh'), noi = tam.firstElementChild;
    if (noi && noi.classList.contains('luoiPh')) { while (noi.firstChild) cuoi[cuoi.length - 1].appendChild(noi.firstChild); noi.remove(); }   // lô mới còn dở ngày trước → nối vào lưới của ngày đó
    while (tam.firstChild) o.insertBefore(tam.firstChild, $('phMoc'));
  } else o.querySelector('tbody').insertAdjacentHTML('beforeend', phLo(a));
}
function phCanh() {   // mốc cuối danh sách: còn cách 1.500px là vẽ lô tiếp
  if (PH_QS) PH_QS.disconnect(); PH_QS = null; var m = $('phMoc'); if (!m) return;
  if (!window.IntersectionObserver) { while (PH_VE < PH_DS.length) phThem(); m.remove(); return; }
  PH_QS = new IntersectionObserver(function (v) {
    if (!v[v.length - 1].isIntersecting) return;
    phThem(); PH_QS.unobserve(m); if (PH_VE < PH_DS.length) PH_QS.observe(m); else m.remove();   // quan sát lại để mốc vẫn trong tầm thì vẽ tiếp
  }, { rootMargin: '1500px 0px' });
  PH_QS.observe(m);
}
function vePh(giu) {
  var k = phKhoang(), luot = ++PH_LUOT, san = phCo(k, 1); if (!san) dangTai('ph');
  if (PH_GIO && PH_GIO.ky !== PH_KY) PH_GIO = null;   // tự đổi kỳ thì thôi lọc theo giờ
  Promise.all([san ? PH_KHO.ds : phTai(k), goc(), cauHinh()]).then(function (r) {
    if (luot !== PH_LUOT) return;   // đã bấm sang phiên khác trong lúc chờ
    var ds = r[0], G = r[1], sd = soDo(r[2] || {}); PH_GOC = G;
    ds.forEach(function (p) { p._ph = p.phong || p.may; p._cn = p.cn || sd.phongCn[p._ph] || ''; });
    var mt = maTim(PH_TIM), cnLoc = /^cn:/.test(PH_PHONG) ? PH_PHONG.slice(3) : '';
    PH_DS = ds.filter(function (p) { return (!PH_PHONG || (cnLoc ? p._cn === cnLoc : p._ph === PH_PHONG)) && (!PH_CANH || /⚠/.test(p.ghi || '')) && (!PH_TEST || laTest(p)) && (!PH_LOAI || (PH_LOAI === 'sb') === laSb(p)) && (!PH_GIO || (p.luc >= PH_GIO.tu && p.luc < PH_GIO.den)) && (!mt || String(p.ma || '') === mt || (p.al || '').toLowerCase().indexOf(mt) >= 0 || String(p.id).toLowerCase().indexOf(mt) >= 0) });
    var canh = PH_DS.filter(function (p) { return /⚠/.test(p.ghi || '') }).length;
    var soCk = ds.filter(function (p) { return /⚠/.test(p.ghi || '') }).length, soTest = ds.filter(laTest).length;
    var h = '<h2>Phiên chụp</h2><div class="timPh"><input id="phTim" placeholder="Mã album hoặc dán link" value="' + esc(PH_TIM) + '" onkeydown="if(event.key===\'Enter\'){PH_TIM=this.value;vePh()}" onchange="PH_TIM=this.value;vePh()">' +
      '<div class="doiXem"><button class="' + (PH_LUOI ? '' : 'on') + '" onclick="doiLuoi(false)" aria-label="Danh sách"><svg class="icn" viewBox="0 0 24 24"><path d="M8 6h12M8 12h12M8 18h12M4 6h.5M4 12h.5M4 18h.5"/></svg></button><button class="' + (PH_LUOI ? 'on' : '') + '" onclick="doiLuoi(true)" aria-label="Lưới ảnh"><svg class="icn" viewBox="0 0 24 24"><rect x="4" y="4" width="7" height="7" rx="1"/><rect x="13" y="4" width="7" height="7" rx="1"/><rect x="4" y="13" width="7" height="7" rx="1"/><rect x="13" y="13" width="7" height="7" rx="1"/></svg></button></div></div><div class="chip locPh">' + '<span class="kyChip">' + chipKy('PH_KY', 'vePh', KY_PH) + '</span><select class="kySel" aria-label="Thời gian" onchange="PH_KY=this.value;vePh()">' + kyThem(KY_PH, PH_KY).map(function (x) { return '<option value="' + x[0] + '"' + (PH_KY === x[0] ? ' selected' : '') + '>' + x[1] + '</option>' }).join('') + '</select>' +
      '<select class="phongSel" aria-label="Chi nhánh, phòng" onchange="PH_PHONG=this.value;vePh()">' + chonPhongPh(sd, ds) + '</select>' +
      '<select class="loaiSel" aria-label="Loại" onchange="loaiPh(this.value)">' + [['', 'Mọi loại'], ['pb', 'Photobooth'], ['sb', 'Self-booth'], ['ck', 'Cần kiểm' + (soCk ? ' (' + soCk + ')' : '')], ['test', 'Lượt test' + (soTest ? ' (' + soTest + ')' : '')]].map(function (x) { return '<option value="' + x[0] + '"' + (loaiPhNay() === x[0] ? ' selected' : '') + '>' + x[1] + '</option>' }).join('') + '</select>' + locThem(PH_GIO && PH_GIO.ten, 'PH_GIO=null;vePh()') + '</div>';   // 17/12 (Hào): Cần kiểm + Lượt test vào chung ô Loại
    var moc = PH_DS.length > PH_LO ? '<div id="phMoc" aria-hidden="true"></div>' : '';
    if (PH_LUOI) h += '<div class="phBoc"><div class="phDs" style="flex:3 1 520px;min-width:0">' + luoiPh(G, 0, PH_VE = Math.min(PH_LO, PH_DS.length)) + moc + '</div><aside class="phCt the" id="phCt"><p class="nho">Bấm một ảnh để xem chi tiết.</p></aside></div>';
    else h += '<div class="phBoc"><div class="phDs the" style="padding:6px 8px"><table class="ph"><thead><tr><th>Bản in</th><th>Lúc · phòng</th><th>Khung · màu</th><th>Thanh toán</th><th class="r">Thu</th></tr></thead><tbody>' +
      (phLo(0) || '<tr><td class="nho" style="padding:14px">Chưa có phiên trong khoảng này</td></tr>') +
      '</tbody></table>' + moc + '</div><aside class="phCt the" id="phCt"><p class="nho">Bấm một phiên để xem ảnh khách, video và thanh toán.</p></aside></div>';
    $('ph').innerHTML = h; while (giu > PH_VE && PH_VE < PH_DS.length) phThem(); phCanh();
    if (PH_MO1 && PH_DS.length === 1) { PH_MO1 = false; chonPh(0); return; }   // mở từ Góp ý khách: vào thẳng chi tiết phiên
    if (PH_MO1 && PH_LUC && PH_DS.length) { PH_MO1 = false; var mL = Date.parse(PH_LUC.replace(' ', 'T')), gan = function (p) { return Math.abs(Date.parse(p.luc.replace(' ', 'T')) - mL) }; chonPh(PH_DS.reduce(function (a, p, j) { return gan(p) < gan(PH_DS[a]) ? j : a }, 0)); return; }
    PH_MO1 = false;
    var i = PH_DS.findIndex(function (p) { return p.id === PH_CHON }); if (i >= 0 && innerWidth > 820) chonPh(i);
  }, function (e) { $('ph').innerHTML = ''; bao(e.message) });
}
var PH_GOC = '';
function phNoi(p) {   // 24/12: từ một phiên sang nơi liên quan
  var n = p.luc.slice(0, 10), h = (p._cn ? lkKem('ds', { cn: p._cn, ngay: n }, 'Đối soát ca hôm đó ›', 'n') : '') + (p.phong ? lkKem('loi', { phong: p.phong, ngay: n }, 'Báo cáo máy hôm đó ›', 'n') : '');
  return h ? '<div class="lkHang">' + h + '</div>' : '';
}
function chonPhongPh(sd, ds) {   // 11/12 (Hào): 1 ô thả xuống gom theo chi nhánh – "Cả CN1" rồi từng phòng của CN1 (giữ bố cục 2 ô lọc)
  var co = {}, cnCo = {}; ds.forEach(function (p) { co[p._ph] = 1; if (p._cn) cnCo[p._cn] = 1; });
  var o = function (v, t) { return '<option value="' + esc(v) + '"' + (v === PH_PHONG ? ' selected' : '') + '>' + esc(t) + '</option>' };
  var daCo = {}, h = o('', 'Tất cả');
  sd.cn.forEach(function (c) {
    var ph = c.phong.filter(function (x) { return co[x] || c.live || x === PH_PHONG }); Object.keys(co).forEach(function (x) { if (sd.phongCn[x] === c.ma && ph.indexOf(x) < 0) ph.push(x) });   // phòng selfbooth (sb) chỉ hiện khi có phiên
    if (!ph.length && !cnCo[c.ma] && 'cn:' + c.ma !== PH_PHONG) return;
    h += '<optgroup label="' + esc(c.ma + (c.dc ? ' · ' + c.dc : '')) + '">' + o('cn:' + c.ma, 'Cả ' + c.ma) + ph.map(function (x) { daCo[x] = 1; return o(x, x) }).join('') + '</optgroup>';
  });
  var khac = Object.keys(co).filter(function (x) { return !daCo[x] }); if (PH_PHONG && !/^cn:/.test(PH_PHONG) && !daCo[PH_PHONG] && !co[PH_PHONG]) khac.push(PH_PHONG);
  return h + (khac.length ? '<optgroup label="Khác">' + khac.sort().map(function (x) { return o(x, x) }).join('') + '</optgroup>' : '');
}
function luoiPh(G, a, b) {   // 05/12: lưới 3 ảnh/hàng (điện thoại), 6 ảnh/hàng (PC), chia theo ngày
  if (!PH_DS.length) return '<p class="nho" style="padding:14px">Chưa có phiên nào.</p>';
  var h = '', ngayTr = a && a < b ? PH_DS[a - 1].luc.slice(0, 10) : '';
  if (a && a < b) h = PH_DS[a].luc.slice(0, 10) === ngayTr ? '<div class="luoiPh">' : (ngayTr = '');
  PH_DS.slice(a, b).forEach(function (p, j) {
    var n = p.luc.slice(0, 10), i = a + j;
    if (n !== ngayTr) { if (ngayTr) h += '</div>'; h += '<div class="ngayPh"><span>' + dongNgayPh(n) + '</span></div><div class="luoiPh">'; ngayTr = n; }
    var tn = tnPh(p);
    h += '<div class="o' + (p.id === PH_CHON ? ' on' : '') + '" onclick="chonPh(' + i + ')">' + (tn ? '<img loading="lazy" decoding="async" src="' + G + '/f/' + p.al + '/' + tn + '" alt="">' : '') + (/⚠/.test(p.ghi || '') ? '<span class="canh">⚠</span>' : '') + (laTest(p) ? '<span class="canh" style="background:#2a2440;color:#b9a8f0">Test' + (p.nvTen && !laSb(p) ? ' · ' + esc(p.nvTen) : '') + '</span>' : laSb(p) ? '<span class="canh" style="background:rgba(20,12,10,.78);color:#E8B04A">Self-booth · ' + esc((p.khung || '').replace(/^Gói | phút$/g, '')) + '′</span>' : '') +
      '<div class="nh"><span>' + esc(String(p.luc).slice(11, 16)) + '</span><span>' + Math.round((p.tm + p.ck) / 1000) + 'k</span></div></div>';
  });
  return h + '</div>';
}
function vuotDong(el, dong) {   // 10/12 (Hào): vuốt sang phải để quay lại Danh sách (điện thoại)
  if (el._vuot) return; el._vuot = 1; var x0 = 0, y0 = 0, dx = 0, keo = false;
  el.addEventListener('touchstart', function (e) { if (e.touches.length !== 1) return; x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; dx = 0; keo = false; }, { passive: true });
  el.addEventListener('touchmove', function (e) { var x = e.touches[0].clientX - x0, y = e.touches[0].clientY - y0;
    if (!keo && x > 12 && Math.abs(y) < x * 0.7) { keo = true; el.style.transition = 'none'; }
    if (keo) { dx = Math.max(0, x); el.style.transform = 'translateX(' + dx + 'px)'; el.style.opacity = String(1 - Math.min(dx / innerWidth, 1) * 0.4); } }, { passive: true });
  el.addEventListener('touchend', function () { if (!keo) return; keo = false; el.style.transition = 'transform .18s ease-out, opacity .18s';
    if (dx > Math.min(90, innerWidth * 0.22)) { el.style.transform = 'translateX(100%)'; setTimeout(function () { dong(); el.style.transition = 'none'; el.style.transform = ''; el.style.opacity = ''; }, 180); }
    else { el.style.transform = ''; el.style.opacity = ''; } });
}
function chonPh(i) {
  var p = PH_DS[i], G = PH_GOC, f = function (t) { return G + '/f/' + p.al + '/' + t }; PH_CHON = p.id;
  [].forEach.call(document.querySelectorAll('#ph tr.dong.on,#ph .luoiPh .o.on'), function (r) { r.classList.remove('on') });
  var dongI = document.querySelectorAll('#ph tr.dong,#ph .luoiPh .o')[i]; if (dongI) dongI.classList.add('on');
  var anh = p.af.filter(function (t) { return /^anh\d+\.jpg$/.test(t) }).sort(function (a, b) { return parseInt(a.slice(3)) - parseInt(b.slice(3)) });
  var link = 'https://mirafilm.vn/a/#' + p.al;
  var tuGy = PH_TU_GY && p.al === PH_TU_GY; if (!tuGy) PH_TU_GY = '';
  var h = (tuGy ? '<button class="n dongCt veGy" style="margin-bottom:10px" onclick="gyQuayLai()">‹ Góp ý khách</button>' : '<button class="n dongCt" style="margin-bottom:10px" onclick="$(\'phCt\').classList.remove(\'mo\')">‹ Danh sách</button>') +
    '<div style="display:flex;justify-content:space-between;gap:10px;align-items:baseline"><h3 style="color:var(--chu);font-size:17px;margin:0 0 10px">' + esc(p.luc.slice(11, 16)) + ' · ' + esc(p.phong || p.may) + '</h3><span class="nhan ' + ttNhan(p) + '">' + esc(p.tt) + '</span></div>' +
    (laSb(p) ? (anh.length ? '' : '<p class="nho">' + (p.al ? 'Ảnh đang gửi lên…' : 'Chưa có album') + '</p>') : p.af.indexOf('ghep.jpg') >= 0 ? '<a href="javascript:void 0" onclick="phXem(\'ghep.jpg\')"><img class="ghep" decoding="async" src="' + f(p.af.indexOf('nho.jpg') >= 0 ? 'nho.jpg' : 'ghep.jpg') + '" alt="Bản in"></a>' : '<p class="nho">' + (p.al ? 'Ảnh đang gửi lên…' : 'Phiên này chưa có album ảnh (app cũ / máy chủ Apps Script)') + '</p>') +
    (anh.length ? '<div class="anhs">' + anh.map(function (t) { return '<a href="javascript:void 0" onclick="phXem(\'' + t + '\')"><img loading="lazy" decoding="async" src="' + f(p.af.indexOf('t-' + t) >= 0 ? 't-' + t : t) + '" alt=""></a>' }).join('') + '</div>' : '') +
    (laSb(p) ? '<dl><dt>Ngày giờ</dt><dd>' + esc(p.luc) + '</dd><dt>Khách</dt><dd>' + esc(p.khach || '—') + '</dd><dt>Gói</dt><dd>' + esc(p.khung || '—') + (p.to ? ' · in thêm ' + p.to : '') + (p.phut ? ' · chụp thật ' + String(p.phut).replace('.', ',') + ' phút' : '') + '</dd>' +
      '<dt>Ảnh</dt><dd>' + (p.soAnh ? p.soAnh + ' ảnh' : '—') + '</dd><dt>Sau chụp</dt><dd>' + esc(p.sau || '—') + '</dd>' + (p.nvTen ? '<dt>Ghi bởi</dt><dd>' + esc(p.nvTen) + '</dd>' : '') : '') +
    (laSb(p) ? '' : '<dl><dt>Ngày giờ</dt><dd>' + esc(p.luc) + '</dd><dt>Khung</dt><dd>' + esc(p.khung || '—') + ' · ' + khoChu(p.kho) + (laTest(p) ? ' · ' + (p.to > 0 ? p.to + ' tờ in' : 'không in') : ' ×' + p.sl + ' (' + p.to + ' tờ)') + '</dd><dt>Màu ảnh</dt><dd>' + esc(p.kieu || '—') + '</dd>') +
    (p.nvTen && !laSb(p) ? '<dt>Nhân viên (PIN)</dt><dd><b>' + esc(p.nvTen) + '</b> · ' + esc(p.nv) + ', đối chiếu với người trong ảnh</dd>' : '') + '<dt>Thanh toán</dt><dd>' + tien(p.tam) + (p.giam ? ' − ' + tien(p.giam) + (p.ma ? ' (mã <a class="lk" href="javascript:void 0" onclick="nganMa1(\'' + esc(p.ma) + '\',\'' + esc(p.luc) + '\')">' + esc(p.ma) + '</a>)' : '') : '') + ' → TM ' + tien(p.tm) + ' · CK ' + tien(p.ck) + '</dd>' +
    (p.ghi ? '<dt>Ghi chú</dt><dd>' + esc(p.ghi) + '</dd>' : '') + '<dt>Album</dt><dd>' + (p.al ? 'Khách đã mở ' + p.mo + ' lần · ' + p.af.filter(function (t) { return /mp4$/.test(t) }).length + ' video' : '—') + '</dd><dt>Máy</dt><dd>' + esc(p.may) + '</dd></dl>' +
    (p.al ? '<div class="nut3"><button onclick="phXem()">Xem ảnh</button><button onclick="navigator.clipboard&&navigator.clipboard.writeText(\'' + link + '\');this.textContent=\'Đã chép\'">Sao chép link</button>' +
      (function () { var k = 0; return p.af.filter(function (t) { return /mp4$/.test(t) }).sort(function (a, b) { return (b === 'hau-truong.mp4') - (a === 'hau-truong.mp4') || (a < b ? -1 : 1) }).map(function (t) { return '<a href="' + f(t) + '" target="_blank" rel="noopener">' + (t === 'hau-truong.mp4' ? 'Hậu trường' : 'Video ảnh' + (++k > 1 ? ' ' + k : '')) + '</a>' }).join(''); })() + '</div>' : '') + phNoi(p);
  $('phCt').innerHTML = h; $('phCt').classList.add('mo'); $('phCt').scrollTop = 0; vuotDong($('phCt'), function () { $('phCt').classList.remove('mo'); if (PH_TU_GY) gyQuayLai(); });
}
// ---------- chi nhánh / phòng theo cau-hinh/mirafilm.json (07/12): CN1 → CN2 → CN3, phòng theo thứ tự trong cấu hình
var CH_P;
function cauHinh() { return CH_P || (CH_P = fetch('../cau-hinh/mirafilm.json', { cache: 'no-cache' }).then(function (r) { return r.json() }).catch(function () { CH_P = null; return {} })); }
function ttCn(sd, cn) { for (var i = 0; i < sd.cn.length; i++) if (sd.cn[i].ma === cn) return i; return 99; }
function ttPhong(sd, ph) { return ph in sd.tt ? sd.tt[ph] : 999; }
// ---------- analytics: tính từ bảng phiên (phòng, khung, màu ảnh, khổ, số lượng, số tờ, tiền, giờ, album)
// 07/12: chỉ tính phiên từ chi_nhanh[].go_live_booth (CN chưa go live = dữ liệu thử); lọc theo chi nhánh + phòng
var AT_KY = '30', AT_PHONG = '', AT_CN = '', AT_THU = false;
var MAU_KIEU = { Canon: '#E9E6D7', Olympus: '#E8B04A', Fujifilm: '#9E2A22', Analog: '#7d736d' };   // 11/12: Nikon đổi tên "Cycle Wizard A1 - Analog" – gộp chung 1 nhóm Analog
function tenKieu(k) { var t = String(k || '').trim(); if (/analog|^nikon/i.test(t)) return 'Analog'; k = t.split(' ')[0] || 'Khác'; return /^fuji/i.test(k) ? 'Fujifilm' : k; }   // "Canon R100" -> Canon
// 18/12 (Hào): Hành vi gộp vào Analytics. 1 tab: Gợi ý tuần (cả số phiên lẫn hành vi chạm) → nút đổi Số liệu phiên | Hành vi khách, chung bộ lọc kỳ/CN/phòng.
var AT_XEM = 'so';
function veAt() {
  if (!$('atSo')) $('at').innerHTML = '<h2>Analytics</h2><div id="goiY"></div><div class="atXem" role="tablist" id="atXem"></div><div id="atSo"></div><div id="hv"></div><div id="tk1"></div><div id="demTt"></div>';
  $('atXem').innerHTML = [['so', 'Số liệu phiên'], ['hv', 'Hành vi khách'], ['tk', 'Google Tìm kiếm'], ['dem', 'Web và app NV']].map(function (x) { return '<button role="tab" aria-selected="' + (AT_XEM === x[0]) + '" class="' + (AT_XEM === x[0] ? 'on' : '') + '" onclick="atDoi(\'' + x[0] + '\')">' + x[1] + '</button>' }).join('');
  $('atSo').hidden = AT_XEM !== 'so'; $('hv').hidden = AT_XEM !== 'hv'; $('tk1').hidden = AT_XEM !== 'tk'; $('demTt').hidden = AT_XEM !== 'dem';
  if (typeof veGoiY === 'function') veGoiY();   // 17/12 Gợi ý tuần này (goi-y.js) – giữ 5 phút, đổi qua lại không đọc lại
  if (AT_XEM === 'hv') veHv(); else if (AT_XEM === 'tk') veGsc(); else if (AT_XEM === 'dem') veDem(); else veAtSo();
}
function atDoi(x) { AT_XEM = x; veAt(); }
function veAtSo() {
  dangTai('atSo'); var d = new Date(), k;
  if (AT_KY === '7' || AT_KY === '30') { var t = new Date(d); t.setDate(d.getDate() - (AT_KY === '7' ? 6 : 29)); k = { tu: ngay(t), den: ngay(d) }; } else k = khoang(AT_KY);
  Promise.all([goi('phien', k), cauHinh(), goi(TOI && TOI.dh ? 'maySong' : 'may').catch(function () { return [] })]).then(function (kq) {
    var tat = kq[0].filter(function (p) { return !laSb(p) }), sd = soDo(kq[1]), mayPh = {}, mayCn = {}, live = {};   // 15/12: Analytics chỉ photobooth (khung, màu, khổ) – selfbooth không có các cột này
    kq[2].forEach(function (m) { if (m.phong) mayPh[m.may] = m.phong; if (m.cn) mayCn[m.may] = m.cn; });
    sd.cn.forEach(function (c) { live[c.ma] = c.live; });
    tat.forEach(function (p) { p._ph = p.phong || mayPh[p.may] || p.may; p._cn = p.cn || sd.phongCn[p._ph] || mayCn[p.may] || ''; });   // phiên cũ chưa gán phòng → lấy phòng của máy
    var tinh = function (p) { return AT_THU || (live[p._cn] && p.luc >= live[p._cn]) };
    var cnLive = sd.cn.filter(function (c) { return c.live }), cnThu = sd.cn.filter(function (c) { return !c.live });
    if (AT_PHONG && AT_CN && sd.phongCn[AT_PHONG] !== AT_CN) AT_PHONG = '';
    var ds = tat.filter(function (p) { return tinh(p) && (!AT_CN || p._cn === AT_CN) && (!AT_PHONG || p._ph === AT_PHONG) && !laTest(p) }), dsTien = ds, n;   // 06/12: bỏ lượt test
    ds = ds.filter(function (p) { return !laInQuay(p) }); n = ds.length;   // 26/12: In lại / In thêm chỉ tính vào doanh thu (dsTien), không tính phiên, màu, khổ, giờ
    var batDau = AT_THU ? k.tu : (function () { var m = sd.cn.filter(function (c) { return c.live && (!AT_CN || c.ma === AT_CN) && (!AT_PHONG || sd.phongCn[AT_PHONG] === c.ma) }).map(function (c) { return c.live.slice(0, 10) }).sort()[0]; return m && m > k.tu ? m : k.tu; })();
    var inQ = dsTien.filter(function (p) { return /^In (lại|thêm)/.test(p.tt || '') }).length;
    var that = ds.filter(function (p) { return !/⚠/.test(p.ghi || '') && p.to > 0 });
    var dt = 0, tm = 0, to = 0, nho = 0, them = 0, ma = 0, giam = 0, mo = 0, coAl = 0, video = 0, canh = n - that.length + dsTien.filter(function (p) { return /^Chưa in/.test(p.tt || '') && /⚠/.test(p.ghi || '') }).length;   /* 28/12: máy in lỗi sau khi ghi tiền: dòng 0đ không phải phiên nhưng vẫn cần xem */
    var soNgay = Math.max(1, Math.round((new Date(k.den) - new Date(batDau)) / 864e5) + 1);
    dsTien.forEach(function (p) { dt += p.tm + p.ck; tm += p.tm }); ds.forEach(function (p) { if (p.ma) { ma++; giam += p.giam } });
    that.forEach(function (p) { to += p.to; if (p.kho === 'nho') nho++; if (p.sl > 2) them++; if (p.al) { coAl++; if (p.mo > 0) mo++; } });
    var pt = function (a, b) { return b ? Math.round(a / b * 100) : 0 };
    var kR = { ngay: k.tu, den: k.den, cn: AT_CN, phong: AT_PHONG }, h = '<div class="chip">' + chipKy('AT_KY', 'veAt', [['7', '7 ngày'], ['30', '30 ngày'], ['thang', 'Tháng này'], ['thangtruoc', 'Tháng trước']]) +
      '<select onchange="AT_CN=this.value;AT_PHONG=\'\';veAt()" aria-label="Chi nhánh"><option value="">Mọi CN</option>' + sd.cn.map(function (c) { return '<option value="' + esc(c.ma) + '"' + (c.ma === AT_CN ? ' selected' : '') + '>' + esc(c.ma) + (c.live || AT_THU ? '' : ' (chưa go live)') + '</option>' }).join('') + '</select>' +
      '<select onchange="AT_PHONG=this.value;veAt()" aria-label="Phòng"><option value="">' + (AT_CN ? 'Mọi phòng ' + esc(AT_CN) : 'Phòng') + '</option>' + sd.cn.filter(function (c) { return !AT_CN || c.ma === AT_CN }).map(function (c) { return '<optgroup label="' + esc(c.ma) + '">' + c.phong.map(function (x) { return '<option' + (x === AT_PHONG ? ' selected' : '') + '>' + esc(x) + '</option>' }).join('') + '</optgroup>' }).join('') + '</select>' +
      '<button class="' + (AT_THU ? 'on' : '') + '" onclick="AT_THU=!AT_THU;veAt()">Xem cả dữ liệu thử</button>'   /* 17/12: CN nào cũng có phiên trước go live → luôn cho xem */ + '</div>' +
      '<p class="nho ghiChu" style="margin:-6px 0 12px">' + batDau + ' → ' + k.den + ' · ' + n + ' phiên. ' + (AT_THU ? '<b style="color:var(--cam,#E39A3B)">Đang xem cả dữ liệu thử</b> (mọi phiên, kể cả trước go live).' :
        (cnLive.length ? 'Chỉ tính từ lúc go live: ' + cnLive.map(function (c) { return esc(c.ma) + ' từ ' + thuNgay(c.live) + ' ' + esc(c.live.slice(11, 16)) }).join(' · ') + '. ' : '') + (cnThu.length ? cnThu.map(function (c) { return esc(c.ma) }).join(', ') + ' chưa go live: dữ liệu thử, không tính.' : '')) + (inQ ? ' ' + inQ + ' lần In lại, In thêm chỉ tính vào doanh thu.' : '') + '</p>';
    h += '<div class="kpi"><div><span>Phiên</span><b>' + lkKem('ph', kR, n) + '</b><span>' + (n / soNgay).toFixed(1).replace('.', ',') + ' / ngày</span></div><div><span>Doanh thu</span><b>' + (dt / 1e6).toFixed(1).replace('.', ',') + ' tr</b><span>TM ' + pt(tm, dt) + '% · CK ' + (dt ? 100 - pt(tm, dt) : 0) + '%</span></div>' +
      '<div><span>Tờ in / phiên</span><b>' + (that.length ? (to / that.length).toFixed(1).replace('.', ',') : '0') + '</b><span>In thêm ở ' + pt(them, that.length) + '% phiên</span></div><div><span>Khổ nhỏ</span><b>' + pt(nho, that.length) + '%</b><span>Lớn ' + (that.length ? 100 - pt(nho, that.length) : 0) + '%</span></div>' +
      '<div><span>Dùng mã ưu đãi</span><b>' + lkKem('ma', { ngay: k.tu, den: k.den, cn: AT_CN }, pt(ma, n) + '%') + '</b><span>Giảm ' + tien(giam) + '</span></div><div><span>Khách mở album</span><b>' + pt(mo, coAl) + '%</b><span>' + coAl + ' phiên có album</span></div><div><span>Cần kiểm</span><b>' + (canh ? lkKem('ph', Object.assign({ canh: 1 }, kR), canh) : 0) + '</b><span>Thu tiền chưa in</span></div></div>';
    // 26/12 (Hào): xếp hạng phòng theo doanh thu trung bình mỗi ngày (cả self-booth); go live giữa kỳ thì đếm ngày từ phiên đầu của phòng
    var hang = {}; kq[0].forEach(function (p) { var c = p.cn || sd.phongCn[p._ph || p.phong] || '', t = p._ph || p.phong; p._cn = p._cn || c; if (!t || !(t in sd.phongCn) || laTest(p) || !tinh(p) || (AT_CN && p._cn !== AT_CN)) return;
      var r = hang[t] = hang[t] || { cn: p._cn, sb: laSb(p), n: 0, dt: 0, dau: p.luc }; if (!laInQuay(p)) r.n++; r.dt += p.tm + p.ck; if (p.luc < r.dau) r.dau = p.luc; });
    var hangDs = Object.keys(hang).map(function (t) { var r = hang[t], tu = AT_THU || String(live[r.cn] || '').slice(0, 10) > k.tu ? r.dau.slice(0, 10) : k.tu; r.ten = t; r.tb = r.dt / Math.max(1, Math.round((new Date(k.den) - new Date(tu)) / 864e5) + 1); return r }).sort(function (a, b) { return b.tb - a.tb });
    var nghin = function (x) { return x >= 1e6 ? (x / 1e6).toFixed(1).replace('.', ',') + ' tr' : Math.round(x / 1e3) + 'k' };
    h += '<div class="the" id="atHang"><h3>Xếp hạng phòng</h3>' + (hangDs.map(function (r, i) { return '<div class="thanh"><span class="hgSo">' + (i + 1) + '</span><span>' + lkKem('ph', { ngay: k.tu, den: k.den, phong: r.ten }, esc(r.ten)) + ' <small>' + esc(r.cn) + (r.sb ? ' self-booth' : '') + '</small></span><i><em style="width:' + Math.round(r.tb / (hangDs[0].tb || 1) * 100) + '%"></em></i><b>' + nghin(r.tb) + '/ngày</b><small>' + nghin(r.dt) + ' | ' + r.n + ' phiên</small></div>' }).join('') || '<p class="nho">Chưa có dữ liệu</p>') +
      '<p class="nho">Xếp theo doanh thu trung bình mỗi ngày trong kỳ. Có cả phòng self-booth, nên tổng cao hơn ô Doanh thu ở trên (chỉ photobooth).</p></div>';
    // 1. mau anh theo phong
    var theoPhong = {}; that.forEach(function (p) { var r = theoPhong[p._ph] = theoPhong[p._ph] || { n: 0, k: {} }; r.n++; var kk = tenKieu(p.kieu); r.k[kk] = (r.k[kk] || 0) + 1; });
    var kieuDs = Object.keys(MAU_KIEU); that.forEach(function (p) { var kk = tenKieu(p.kieu); if (kieuDs.indexOf(kk) < 0) kieuDs.push(kk) });
    var mauK = function (kk, i) { return MAU_KIEU[kk] || ['#5b8fb9', '#8a6fb0', '#4f9a7a'][i % 3] };
    var dongMau = function (ten, r) { return '<div class="thanh"><span>' + (theoPhong[ten] === r ? lkKem('ph', { ngay: k.tu, den: k.den, phong: ten }, esc(ten)) : esc(ten)) + '</span><div class="chong">' + kieuDs.map(function (kk, i) { var v = pt(r.k[kk] || 0, r.n); return v ? '<span style="width:' + v + '%;background:' + mauK(kk, i) + '">' + (v >= 12 ? v + '%' : '') + '</span>' : '' }).join('') + '</div><small>' + r.n + '</small></div>' };
    var tong = { n: that.length, k: {} }; that.forEach(function (p) { var kk = tenKieu(p.kieu); tong.k[kk] = (tong.k[kk] || 0) + 1 });
    h += '<div class="hai"><div class="the"><h3>1. Màu ảnh theo phòng</h3><div class="chuMau">' + kieuDs.map(function (kk, i) { return '<span><i style="background:' + mauK(kk, i) + '"></i>' + esc(kk) + '</span>' }).join('') + '</div>' +
      (that.length ? Object.keys(theoPhong).sort(function (a, b) { return ttPhong(sd, a) - ttPhong(sd, b) || (a < b ? -1 : 1) }).map(function (ph) { return dongMau(ph, theoPhong[ph]) }).join('') + (Object.keys(theoPhong).length > 1 ? dongMau(AT_CN ? 'Tất cả ' + AT_CN : 'Tất cả', tong) : '') : '<p class="nho">Chưa có dữ liệu</p>') +
      '</div>';
    // 2. top khung
    var kh = {}; that.forEach(function (p) { if (!p.khung) return; var r = kh[p.khung] = kh[p.khung] || { n: 0, ph: {} }; r.n++; r.ph[p._ph] = (r.ph[p._ph] || 0) + 1 });
    var top = Object.keys(kh).sort(function (a, b) { return kh[b].n - kh[a].n }), mx = top.length ? kh[top[0]].n : 1;
    h += '<div class="the"><h3>2. Khung được chọn nhiều nhất</h3>' + (top.slice(0, 10).map(function (t, i) { var r = kh[t], ph = Object.keys(r.ph).sort(function (a, b) { return r.ph[b] - r.ph[a] })[0];
      return '<div class="thanh" style="grid-template-columns:22px minmax(0,1fr) auto"><span class="nho">' + (i + 1) + '</span><span><span style="display:flex;justify-content:space-between;gap:8px"><span>' + esc(t) + '</span><small class="nho">' + esc(ph) + '</small></span><i style="margin-top:4px"><em style="width:' + Math.round(r.n / mx * 100) + '%"></em></i></span><small>' + r.n + ' · ' + pt(r.n, that.length) + '%</small></div>' }).join('') || '<p class="nho">Chưa có dữ liệu</p>') +
      (top.length > 10 ? '<p class="nho">Ít được chọn nhất: ' + top.slice(-5).reverse().map(esc).join(', ') + '</p>' : '') + '</div></div>';
    // 3. kho + so luong ; 4. gio cao diem
    var sl = {}; that.forEach(function (p) { var kk = p.sl >= 10 ? '10+' : String(p.sl); sl[kk] = (sl[kk] || 0) + 1 });
    var slK = Object.keys(sl).sort(function (a, b) { return parseInt(a) - parseInt(b) }), slMx = Math.max.apply(null, slK.map(function (x) { return sl[x] }).concat([1]));
    var gioDs = [], g; for (g = 9; g <= 23; g++) gioDs.push(g);
    var luoi = {}, lmx = 1; ds.forEach(function (p) { var dd = new Date(p.luc.replace(' ', 'T')), t = (dd.getDay() + 6) % 7, gg = dd.getHours(), key = t + '|' + gg; luoi[key] = (luoi[key] || 0) + 1; lmx = Math.max(lmx, luoi[key]) });
    var thu = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
    h += '<div class="hai"><div class="the"><h3>3. Khổ ảnh &amp; số lượng in</h3><div class="chong" style="height:28px;margin-bottom:12px"><span style="width:' + Math.max(pt(nho, that.length), 1) + '%;background:#E8B04A">Nhỏ ' + pt(nho, that.length) + '%</span><span style="width:' + Math.max(100 - pt(nho, that.length), 1) + '%;background:#E9E6D7">Lớn ' + (that.length ? 100 - pt(nho, that.length) : 0) + '%</span></div>' +
      '<div class="nho" style="margin-bottom:6px">Số lượng mỗi phiên</div><div style="display:flex;gap:8px;align-items:flex-end;height:130px">' + slK.map(function (x) { return '<div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%;gap:4px"><small class="nho">' + pt(sl[x], that.length) + '%</small><span style="width:100%;height:' + Math.round(sl[x] / slMx * 90) + 'px;background:#9E2A22;border-radius:4px 4px 0 0"></span><small>' + x + '</small></div>' }).join('') + '</div></div>' +
      '<div class="the"><h3>4. Giờ cao điểm</h3><div class="nhietBoc"><div class="nhiet" style="--cot:' + gioDs.length + ';grid-template-columns:30px repeat(' + gioDs.length + ',minmax(22px,1fr))"><span></span>' + gioDs.map(function (x) { return '<span>' + x + '</span>' }).join('') +
      thu.map(function (t, r) { return '<span>' + t + '</span>' + gioDs.map(function (x) { var v = luoi[r + '|' + x] || 0; return '<span title="' + t + ' ' + x + 'h: ' + v + ' phiên" style="background:rgba(232,176,74,' + (v ? (0.15 + v / lmx * 0.8).toFixed(2) : '0.05') + ')">' + (v || '') + '</span>' }).join('') }).join('') +
      '</div></div><p class="nho">Ô càng vàng càng nhiều phiên. Dùng để xếp ca.</p></div></div>';
    h += '<p class="nho">Khách bỏ ngang ở màn nào, chạm trượt nút nào, hết giờ chọn ảnh: xem <a href="javascript:void 0" onclick="atDoi(\'hv\')">Hành vi khách</a>.</p>';
    $('atSo').innerHTML = h;
    var atThe = $('atSo').querySelectorAll('.hai > .the'), atHai = $('atSo').querySelectorAll('.hai');   // 24/12: điện thoại 4 biểu đồ thành 4 dòng
    var dinh = Object.keys(luoi).sort(function (a, b) { return luoi[b] - luoi[a] })[0], mauTop = Object.keys(tong.k).sort(function (a, b) { return tong.k[b] - tong.k[a] }), trongAt = { chu: 'Chưa có dữ liệu' };
    mucGon('at', [
      { k: 'hang', ten: 'Xếp hạng phòng', el: [$('atHang')], tom: function () { return hangDs.length ? { chu: hangDs.slice(0, 2).map(function (r, i) { return (i + 1) + '. ' + r.ten }).join(' | ') } : trongAt } },
      { k: 'mau', ten: 'Màu ảnh theo phòng', el: [atThe[0]], tom: function () { return mauTop.length ? { chu: mauTop.slice(0, 3).map(function (x) { return x + ' ' + pt(tong.k[x], tong.n) + '%' }).join(' | ') } : trongAt } },
      { k: 'khung', ten: 'Khung được chọn nhiều nhất', el: [atThe[1]], tom: function () { return top.length ? { chu: top.slice(0, 2).map(function (x) { return x + ' ' + pt(kh[x].n, that.length) + '%' }).join(' | ') } : trongAt } },
      { k: 'kho', ten: 'Khổ ảnh và số lượng in', el: [atThe[2]], tom: function () { return that.length ? { chu: 'Nhỏ ' + pt(nho, that.length) + '% | Lớn ' + (100 - pt(nho, that.length)) + '%' } : trongAt } },
      { k: 'gio', ten: 'Giờ cao điểm', el: [atThe[3]], tom: function () { return dinh ? { chu: 'Đông nhất ' + thu[+dinh.split('|')[0]] + ' lúc ' + dinh.split('|')[1] + 'h' } : trongAt } }], { chiHep: true, truoc: $('atHang'), bo: DT_HEP.matches ? [].slice.call(atHai) : [] });
  }, function (e) { $('atSo').innerHTML = ''; bao(e.message) });
}
// ---------- mã ưu đãi
// Mã ưu đãi: booth/ma.js (13/12)
function inPhieu(ds) {
  $('inMa').innerHTML = ds.map(function (m) { return '<div class="phieu">MIRAFILM PHOTOBOOTH<br>Mã ưu đãi ' + tien(m.gia) + '<b>' + esc(m.ma) + '</b>Nhập ở màn Thanh toán · dùng 1 lần' + (m.het ? '<br>Hạn dùng: ' + esc(m.het.split('-').reverse().join('/')) : '') + '</div>' }).join('');
  window.print();
}
// ---------- máy booth
var MAY_PHONG = '';   // phòng vừa bấm từ tab khác: cuộn tới + tô sáng dòng đó
function veMay() {   // 07/12: nhóm theo chi nhánh CN1 → CN3, trong nhóm theo thứ tự phòng ở cấu hình; phòng chưa có máy hiện dòng mờ
  dangTai('may');
  Promise.all([goi('may'), cauHinh()]).then(function (kq) {
    var bay = Date.now(), sd = soDo(kq[1]);
    var ds = kq[0].filter(function (m) { return m.may && m.may.indexOf('(đã đặt lại)') !== 0 });
    ds.forEach(function (m) { m._cn = m.cn || sd.phongCn[m.phong] || ''; });
    ds.sort(function (a, b) { return ttCn(sd, a._cn) - ttCn(sd, b._cn) || ttPhong(sd, a.phong) - ttPhong(sd, b.phong) || (a.may < b.may ? -1 : 1) });
    var dongMay = function (m) {
      var cu = (bay - Date.parse(m.cuoi.replace(' ', 'T') + '+07:00')) / 60000, on = cu < 15;
      var nut = m.tt === 'Chờ duyệt' ? '<button class="n chinh" onclick="doiMay(\'' + esc(m.may) + '\',\'Đang dùng\')">Duyệt</button>' : m.tt === 'Đang dùng' ? '<button class="n" onclick="doiMay(\'' + esc(m.may) + '\',\'Khoá\')">Khoá</button>' : '<button class="n" onclick="doiMay(\'' + esc(m.may) + '\',\'Đang dùng\')">Mở khoá</button>';
      return '<tr class="dongMB' + (m.phong && m.phong === MAY_PHONG ? ' lkToi' : '') + '"><td class="cPh">' + (m.phong ? lkKem('ph', { ky: '7', phong: m.phong }, esc(m.phong)) : '—') + '</td><td class="cMa">' + esc(m.may) + '</td><td class="cTt"><span class="nhan ' + (m.tt === 'Đang dùng' ? 'la' : m.tt === 'Chờ duyệt' ? 'vang' : 'do') + '">' + esc(m.tt) + '</span></td><td class="cPb"><span class="mb">Bản </span>' + esc(m.pb) + '</td><td class="cLl"><span class="mb">Liên lạc </span>' + (on ? '<span class="nhan la">Đang mở</span> ' : '') + (m.phong ? lkKem('loi', { phong: m.phong }, esc(m.cuoi.slice(5, 16))) : esc(m.cuoi.slice(5, 16))) + '</td><td class="cNut">' + nut + ' <button class="n do" onclick="doiMay(\'' + esc(m.may) + '\',\'Đặt lại\')">Đặt lại</button></td></tr>';
    };
    var h = '';
    sd.cn.forEach(function (c) {
      var may = ds.filter(function (m) { return m._cn === c.ma }), co = {};
      may.forEach(function (m) { co[m.phong] = 1 });
      var trong = c.phong.filter(function (p) { return !co[p] });
      if (!may.length && !trong.length) return;
      h += '<tr class="nhomCn"><td colspan="6">' + esc(c.ma) + '<span>' + esc(c.dc) + ' · ' + may.length + ' máy' + (c.live ? ' · go live ' + esc(thuNgay(c.live)) : ' · chưa go live') + '</span></td></tr>';
      var dong = may.map(function (m) { return { tt: ttPhong(sd, m.phong), h: dongMay(m) } }).concat(trong.map(function (p) { return { tt: ttPhong(sd, p), h: '<tr class="trong"><td>' + esc(p) + '</td><td colspan="5">Chưa cài MirafilmBooth</td></tr>' } }));
      dong.sort(function (a, b) { return a.tt - b.tt }).forEach(function (d) { h += d.h });
    });
    var le = ds.filter(function (m) { return ttCn(sd, m._cn) === 99 });
    if (le.length) h += '<tr class="nhomCn"><td colspan="6">Chưa gán chi nhánh<span>' + le.length + ' máy. Gán phòng trong app máy booth</span></td></tr>' + le.map(dongMay).join('');
    $('may').innerHTML = '<h2>Máy booth</h2><p class="nho ghiChu">Máy chạy MirafilmBooth tự đăng ký khi mở app. Máy mới phải được <b>Duyệt</b> thì mới kiểm mã ưu đãi và gửi phiên được. "Đặt lại" dùng khi cài lại máy (máy sẽ đăng ký lại, cần duyệt lại).</p><div class="the cuon bangMayBooth"><table><tr class="dauBang"><th>Phòng</th><th>Mã máy</th><th>Trạng thái</th><th>Phiên bản</th><th>Liên lạc cuối</th><th></th></tr>' +
      (ds.length ? h : '<tr><td colspan="6" class="nho">Chưa có máy nào đăng ký. Mở app MirafilmBooth (bản 0.6 trở lên) trên máy có mạng</td></tr>') + '</table></div><div id="mayCaiDat"></div><div id="mayFilter"></div>';
    mucGon('may', [   // 24/12: 3 việc rời nhau, mỗi việc 1 dòng (muc-gon.js)
      { k: 'may', ten: 'Máy theo phòng', el: [$('may').children[1], $('may').children[2]], tom: function () {
        var cho = ds.filter(function (m) { return m.tt === 'Chờ duyệt' }), mo = ds.filter(function (m) { return (bay - Date.parse(m.cuoi.replace(' ', 'T') + '+07:00')) / 60000 < 15 }).length;
        return cho.length ? { tt: 'vang', chu: 'Chờ duyệt: ' + mgTen(cho.map(function (m) { return m.phong || m.may })) } : { tt: ds.length ? 'la' : '', chu: ds.length ? ds.length + ' máy | ' + mo + ' đang mở' : 'Chưa có máy nào' };
      } },
      { k: 'cd', ten: 'Cài đặt máy', el: [$('mayCaiDat')], tom: function () { return window.cdTom ? window.cdTom() : {} } },
      { k: 'mau', ten: 'Màu filter', el: [$('mayFilter')], tom: function () { return FILTER_TOM } }]);
    var toiM = $('may').querySelector('.lkToi'); if (toiM) { toiM.scrollIntoView({ block: 'center' }); MAY_PHONG = ''; }
    if (TOI && TOI.vai === 'admin' && window.veCaiDat) window.veCaiDat();   // 15/12 cài đặt chung máy (cai-dat-may.js)
    veFilter();
  }, function (e) { $('may').innerHTML = ''; bao(e.message) });
}
// 09/12: màu filter (xmp) từng phòng – nguồn Drive "Mirafilm Hub" › CN › phòng; máy tự tải, giữ bản chỉnh tay
var FILTER_TOM = { tt: '', chu: 'Đang tải…' };
function veFilter() {
  var o = $('mayFilter'); if (!o) return;
  o.innerHTML = '<p class="nho">Đang tải màu filter…</p>';
  goi('filter').then(function (d) {
    var gio = function (t) { var x = new Date(+t); return ('0' + x.getDate()).slice(-2) + '/' + ('0' + (x.getMonth() + 1)).slice(-2) + ' ' + ('0' + x.getHours()).slice(-2) + ':' + ('0' + x.getMinutes()).slice(-2) };
    var ten = function (s) { return String(s || '').replace(/\.xmp$/i, '') };
    var nut = function (txt, lenh, may, k, cls, them) { return '<button class="n nho2' + (cls ? ' ' + cls : '') + '" onclick="lenhFilter(\'' + lenh + '\',\'' + esc(may) + '\',' + k + (them ? ',1' : '') + ')">' + txt + '</button>' };
    var o2 = function (m, x) {
      var giao = x.ghim || (x.moi ? x.moi.id + '|' + x.moi.t : ''), ban = x.ghim ? (x.ls.filter(function (b) { return b.id + '|' + b.t === x.ghim })[0] || {}) : x.moi || {};
      var nutDay = x.dayYc ? nut('Huỷ đẩy lên', 'filterDay', m.may, x.k, '', 1) : nut('Đẩy bản máy lên Drive', 'filterDay', m.may, x.k);
      if (!giao && !x.dang) return x.chi ? '<td class="fx"><b>Chỉ có trên máy</b><small>Drive chưa có file</small><div><span class="nhan vang">' + (x.dayYc ? 'Chờ máy đẩy lên' : 'Chưa có trên Drive') + '</span></div><div class="fxNut">' + nutDay + '</div></td>' : '<td class="fx trong">Chưa có file</td>';
      var h = '<b>' + esc(ten(ban.ten || x.dangTen)) + '</b>' + (ban.t ? '<small>Drive ' + gio(ban.t) + '</small>' : ''), tt, nuts = '';
      if (x.tay) { tt = x.dayYc ? '<span class="nhan vang">Chờ máy đẩy lên Drive</span>' : x.ghiDe ? '<span class="nhan vang">Chờ ghi đè bản chỉnh tay</span>' : '<span class="nhan vang">Chỉnh tay trên máy</span>'; nuts = (x.ghiDe ? nut('Giữ bản chỉnh tay', 'filterGhiDe', m.may, x.k, '', 1) : x.dayYc ? '' : nut('Ghi đè bằng bản Drive', 'filterGhiDe', m.may, x.k)) + (x.ghiDe ? '' : nutDay); }
      else if (x.daDay && x.dang === giao) tt = '<span class="nhan la">Đã đẩy lên Drive</span><small>từ máy, ' + esc(x.daDay.slice(8, 10) + '/' + x.daDay.slice(5, 7) + ' ' + x.daDay.slice(11, 16)) + '</small>';
      else if (!x.dang) tt = '<span class="nhan vang">Máy chưa nhận</span>';
      else if (x.dang !== giao) tt = '<span class="nhan vang">Chờ máy rảnh</span>';
      else tt = x.ghim ? '<span class="nhan test">Đang dùng bản cũ (ghim)</span>' : '<span class="nhan la">Đang dùng</span>';
      if (x.ghim) nuts += nut('Dùng bản mới', 'filterMoi', m.may, x.k);
      var vt = -1; x.ls.forEach(function (b, i) { if (vt < 0 && b.id + '|' + b.t === giao) vt = i });
      if (!x.tay && vt >= 0 && vt < x.ls.length - 1) nuts += nut('↶ Bản trước', 'filterQuay', m.may, x.k);
      return '<td class="fx">' + h + '<div>' + tt + '</div>' + (nuts ? '<div class="fxNut">' + nuts + '</div>' : '') + '</td>';
    };
    var hang = d.may.map(function (m) {
      return '<tr><td class="cPh">' + esc(m.phong || m.may) + '<small>' + esc(m.cn || '') + (m.tt ? ' · ' + esc(m.tt) : '') + '</small></td>' + m.kieu.map(function (x) { return o2(m, x) }).join('') + '</tr>';
    }).join('');
    o.innerHTML = '<h2>Màu filter (xmp)</h2><p class="nho ghiChu">Anh để file xmp ở Drive <b>Mirafilm Hub › CN › tên phòng</b>' + (d.thuMuc ? ' (<a href="' + esc(d.thuMuc) + '" target="_blank" rel="noopener">mở Drive</a>)' : '') + '. Tên file có chữ Canon, Olympus, Fuji hoặc Nikon (Analog = Nikon). Thư mục <b>Tất cả</b> trong CN dùng cho phòng nào chưa có file riêng. Máy tự tải khoảng 30 phút một lần và chỉ thay khi đang rảnh ở màn chờ. Bản trên máy luôn được ưu tiên: anh sửa bằng action "Sua mau" thì khoảng 1 phút sau máy tự đẩy lên Drive, thành phiên bản mới của chính file phòng (chưa có file thì tạo "&lt;phòng&gt; &lt;kiểu&gt;.xmp"). Chỉ khi anh tải lên Drive một file có nội dung mới thì máy dùng bản Drive (bản trên máy vẫn được sao lưu). Đổi tên file trên Drive không tính là bản mới.</p>' +
      (d.loi ? '<p class="bao do">Chưa đọc được Drive: ' + esc(d.loi) + '</p>' : '') +
      '<div class="the cuon bangFilter"><table><tr class="dauBang"><th>Phòng</th><th>Canon</th><th>Olympus</th><th>Fuji</th><th>Analog</th></tr>' + (hang || '<tr><td colspan="5" class="nho">Chưa có máy nào đang dùng</td></tr>') + '</table></div>';
    var chua = [], tay = 0, cu = 0, rieng = 0; d.may.forEach(function (m) { m.kieu.forEach(function (x) { var giao = x.ghim || (x.moi ? x.moi.id + '|' + x.moi.t : ''); if (!giao && !x.dang) { if (x.chi) rieng++; return; } if (x.tay) tay++; else if (x.dang !== giao) { if (chua.indexOf(m.phong || m.may) < 0) chua.push(m.phong || m.may); } else if (x.ghim) cu++; }) });
    FILTER_TOM = d.loi ? { tt: 'do', chu: 'Chưa đọc được Drive' } : { tt: chua.length ? 'vang' : 'la', chu: [chua.length ? mgTen(chua, 1) + ' chưa nhận màu' : '', tay + cu + rieng ? (tay + cu + rieng) + ' màu khác bản Drive' : ''].filter(Boolean).join(' | ') || 'Các phòng đang dùng đúng màu trên Drive' };
    mgTom('may');
  }, function (e) { o.innerHTML = '<p class="nho">Màu filter: ' + esc(e.message) + '</p>'; FILTER_TOM = { tt: 'vang', chu: 'Chưa tải được' }; mgTom('may'); });
}
function lenhFilter(lenh, may, k, huy) {
  if (lenh === 'filterDay' && !huy && !confirm('Đẩy bản màu đang có trên máy lên Drive? Bản đó thành phiên bản mới của file phòng trên Drive (Drive vẫn giữ lịch sử, quay lại được bằng "Bản trước").')) return;
  if (lenh === 'filterGhiDe' && !huy && !confirm('Thay bản anh chỉnh tay trên máy bằng bản trên Drive? Bản chỉnh tay vẫn được sao lưu trong máy (droplet\\xmp\\sao-luu).')) return;
  goi(lenh, { may: may, k: k, huy: huy ? 1 : 0 }).then(veFilter, function (e) { bao(e.message) });
}
function doiMay(may, tt) {
  if (tt === 'Đặt lại' && !confirm('Đặt lại máy ' + may + '? Máy sẽ phải đăng ký và được duyệt lại.')) return;
  goi('doiMay', { may: may, tt: tt }).then(veMay, function (e) { bao(e.message) });
}
// ---------- giá & khung (chỉ xem – sửa giá trong cau-hinh/mirafilm.json)
function veGia() {
  dangTai('gia');
  fetch('../cau-hinh/mirafilm.json', { cache: 'no-cache' }).then(function (r) { return r.json() }).then(function (c) {
    var g = c.gia || {}, t = g.in_them_pb || {}, ten = { pb: 'Phòng thường', oh: 'Phòng overhead' }, ph = {};
    (c.chi_nhanh || []).forEach(function (cn) { (cn.phong || []).forEach(function (p) { if (p.loai === 'pb' || p.loai === 'oh') (ph[p.loai] = ph[p.loai] || []).push(p.ten) }) });
    $('gia').innerHTML = '<h2>Giá &amp; khung</h2><div class="the"><h3>Giá chụp (lấy từ cấu hình chung, máy tự cập nhật 6 tiếng/lần)</h3><table><tr><th>Loại phòng</th><th>Phòng</th><th class="r">2 ảnh nhỏ</th><th class="r">2 ảnh lớn</th></tr>' +
      ['pb', 'oh'].filter(function (k) { return g[k] }).map(function (k) { return '<tr><td>' + ten[k] + '</td><td>' + esc((ph[k] || []).join(', ')) + '</td><td class="r">' + tien(g[k].nho) + '</td><td class="r">' + tien(g[k].lon) + '</td></tr>' }).join('') +
      '</table><p class="nho">In thêm: ' + tien(t.nho_2_tam) + ' / 2 ảnh nhỏ · ' + tien(t.lon_1_tam) + ' / 1 ảnh lớn. Muốn đổi giá: nhắn Claude sửa <code>cau-hinh/mirafilm.json</code> (một chỗ cho web đặt lịch + máy booth).</p></div>' +
      '<div class="the"><h3>Khung ảnh dùng chung</h3><div id="khungDs" class="nho">Đang tải…</div></div>';
    taiKhung();
  }, function (e) { $('gia').innerHTML = ''; bao('Không tải được cấu hình: ' + e.message) });
}
function taiKhung() {
  mayChu().then(function (u) { return fetch(u, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ fn: 'btKhung', args: [] }), redirect: 'follow' }) })
    .then(function (r) { return r.json() }).then(function (j) {
      if (!j.ok) throw new Error(j.err || 'Lỗi');
      var nhom = {}; (j.d.file || []).forEach(function (f) { var p = f.p.split('/'); if (p.length < 3) return; var k = p[0], kh = p.slice(1, -1).join('/'); (nhom[k] = nhom[k] || {})[kh] = 1; });
      $('khungDs').innerHTML = '<p>Thư mục Drive: <a href="' + esc(j.d.thuMuc) + '" target="_blank" rel="noopener">Mirafilm – Khung booth</a></p>' +
        '<p>Cách dùng: làm khung bằng TemplateCreator → kéo cả thư mục khung (có template.xml + PNG) vào <b>Tất cả máy/Smallsize/…</b> hoặc <b>Tất cả máy/Bigsize/…</b> (giữ đúng cấu trúc thư mục Frames của Unibooth). Khung chỉ cho 1 máy: đặt trong thư mục mang tên máy (vd <b>DESKTOP-2DMKH39</b>). Thư mục bắt đầu bằng <b>_</b> (vd _nháp) bị bỏ qua.</p>' +
        '<p>App MirafilmBooth tự tải 30 phút/lần; máy Unibooth CN3 tự tải lúc bật máy (bộ công cụ 1.0.2). Xoá khung khỏi Drive → app xoá theo, Unibooth chuyển sang thư mục Frames-cu.</p>' +
        (Object.keys(nhom).length ? '<table><tr><th>Nhóm</th><th class="r">Số khung</th></tr>' + Object.keys(nhom).map(function (k) { return '<tr><td>' + esc(k) + '</td><td class="r">' + Object.keys(nhom[k]).length + '</td></tr>' }).join('') + '</table>' : '<p>Chưa có khung nào trên Drive.</p>');
    }).catch(function (e) { $('khungDs').textContent = 'Không đọc được danh sách khung: ' + e.message; });
}
// mở trang: link đặt mật khẩu (#dat=…) hoặc phiên còn hạn
// 19/12: chờ tải xong mọi file js của trang (lien-ket.js…) rồi mới mở phiên – trước đây máy nhanh trả 'vao' trước khi lien-ket.js nạp → veGopThanh is not defined
function moTrang() {
  var m = /^#dat=([0-9a-f]{48})$/.exec(location.hash);
  try { $('dnEmail').value = localStorage.getItem('mfbooth_email') || ''; } catch (e) { }
  if (m) { DAT_T = m[1]; $('dnForm').hidden = true; $('datForm').hidden = false; return; }
  if (TOK) { $('dnForm').hidden = true; $('dnMo').hidden = false; goi('vao').then(moVo, function () { ra() }); }   // 18/12: đang mở phiên cũ thì không hiện form rồi nhảy
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', moTrang); else moTrang();

// ---------- 10/12 (Hào): điện thoại không phải vuốt ngang ở mọi tab
// Bảng nhiều cột → mỗi dòng 1 thẻ (cột đầu làm tiêu đề, cột còn lại có nhãn theo tiêu đề cột); hàng nút lọc → ô thả xuống như Tổng quan.
var DT_HEP = matchMedia('(max-width:820px)');
function gonDT(goc) {
  [].forEach.call(goc.querySelectorAll('table:not(.tdt):not(.tcBang):not(.tcCtB):not(.ph):not(.bangMay):not(.gyBang):not(.tdtSo):not(.khoBang)'), function (t) {
    if (t.closest('.bangMayBooth,.bangVc')) return;
    t.classList.add('tdt'); var nhan = [];
    [].forEach.call(t.rows, function (r) {
      var o = [].slice.call(r.cells);
      if (o.length && o.every(function (c) { return c.tagName === 'TH' })) { r.classList.add('dtDau'); nhan = o.map(function (c) { return c.textContent.trim() }); return; }
      if (o.length === 1) { o[0].classList.add('dtCa'); return; }
      var dau = -1;
      o.forEach(function (c, i) {
        if (c.children.length === 1 && c.querySelector('input[type=checkbox]') && !c.textContent.trim()) { c.classList.add('dtChon'); r.classList.add('coChon'); return; }
        if (dau < 0) { dau = i; c.classList.add('dt0'); return; }
        if (nhan[i]) c.setAttribute('data-l', nhan[i]);
        else if (c.querySelector('button,input:not([type=checkbox])')) c.classList.add('dtNut');
        if (!c.textContent.trim() && !c.querySelector('img,button,input,select,a')) c.classList.add('dtRong');
      });
    });
  });
  if (!DT_HEP.matches) return;   // hàng nút lọc chỉ đổi thành ô thả xuống khi màn hình hẹp
  [].forEach.call(goc.querySelectorAll('.chip:not(.coSel):not(.locPh):not(.locTq):not([id])'), function (ch) {
    if (ch.closest('.soiDong')) return;
    var nut = [].filter.call(ch.children, function (b) { return b.tagName === 'BUTTON' });
    if (nut.length < 2 || nut.filter(function (b) { return b.classList.contains('on') }).length !== 1 || nut.length !== ch.querySelectorAll('button').length) return;
    var sel = document.createElement('select'); sel.className = 'chipSel'; sel.setAttribute('aria-label', 'Chọn');
    nut.forEach(function (b, i) { var o = document.createElement('option'); o.value = i; o.textContent = b.textContent.trim(); o.selected = b.classList.contains('on'); sel.appendChild(o); });
    sel.onchange = function () { nut[+sel.value].click(); };
    ch.classList.add('coSel'); ch.insertBefore(sel, ch.firstChild);
    var tr = ch.previousElementSibling;   // 2 hàng lọc liền nhau → 2 ô thả xuống trên 1 dòng
    if (tr && tr.classList.contains('coSel') && !tr.classList.contains('dtAn') && tr.querySelectorAll('select.chipSel').length + tr.querySelectorAll('select:not(.chipSel)').length < 2) { tr.appendChild(sel); ch.classList.add('dtAn'); }
  });
}
// 17/12: ghi chú dài trên điện thoại chỉ hiện 1 dòng, chạm để mở/thu
document.addEventListener('click', function (e) { var g = e.target.closest && e.target.closest('.ghiChu'); if (g && DT_HEP.matches && !e.target.closest('a,button,input,select')) g.classList.toggle('mo'); });
(function () { var m = document.querySelector('main'), hen = 0; if (!m || !window.MutationObserver) return;
  new MutationObserver(function () { if (!hen) hen = requestAnimationFrame(function () { hen = 0; gonDT(m); }); }).observe(m, { childList: true, subtree: true });
  (DT_HEP.addEventListener ? DT_HEP.addEventListener('change', function () { gonDT(m) }) : DT_HEP.addListener(function () { gonDT(m) })); })();
