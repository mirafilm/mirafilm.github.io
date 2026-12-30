/* global MF_2LOP, veBan, veCanh, NV_TEN, DH:writable, taiDH, veViec, hopChoDuyet, viecDH, viecTrongPhong, veTc */
// 30/12: đổi số phiên bản, vì bộ nhớ đệm giữ bản cũ ở địa chỉ mới.
// 27/12: đổi số phiên bản, vì bộ nhớ đệm giữ bản cũ ở địa chỉ mới.
// 19/12 (Hào: "giao diện văn phòng tách bạch khỏi /booth, vì còn HCNS, Minh Phú, pháp lý, hợp đồng") – trang mirafilm.vn/van-phong/.
// Chỉ admin. Cùng phiên đăng nhập với /booth (cookie httpOnly của api.mirafilm.vn), cùng máy chủ: btQL vpDS / vpSua / vpBo / vpDocLai / vpGui / vpCai.
// Sổ chứng từ do thư ký (Claude Haiku → Sonnet) điền từ mail chungtu@mirafilm.vn và Drive "00. Hộp nhận"; anh chỉ xác nhận dòng không chắc.
var EXEC_GS = 'https://script.google.com/macros/s/AKfycbwlFXcjLfOWkJnCVFGAfjIC0S4kvj90G1Ccx32zXA0B_UViWO_xqvpFQU_FyQSAQokzHg/exec', MC = null;
function mayChu() { return MC || (MC = fetch('/cau-hinh/mirafilm.json', { cache: 'no-cache' }).then(function (r) { return r.json() }).then(function (c) { return (c.may_chu_booth || EXEC_GS) + '?api=1' }, function () { return EXEC_GS + '?api=1' })); }
function $(i) { return document.getElementById(i) }
try { if (localStorage.getItem('vpNen') === 'sang') document.documentElement.classList.add('sang'); } catch (e) { }   // 20/12 nền tối mặc định, Cài đặt › Nền đổi về sáng
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] }) }
function tien(n) { return (Number(n) || 0).toLocaleString('vi-VN') + 'đ' }
function ngayVN(s) { return s ? s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4) : '' }
function bao(t, ok) { if (window.MF_NUT) window.MF_NUT.bao(t, ok); else $('bao').textContent = t || ''; }
function api(fn, args) {
  return mayChu().then(function (u) { return fetch(u, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ fn: fn, args: args, kieu: 'cookie' }), credentials: 'include', redirect: 'follow' }) })
    .then(function (r) { return r.json() }).then(function (j) { if (!j.ok) { var e = new Error(j.err || 'Lỗi'); e.can = j.can; throw e; } return j.d; });
}
var D = null, TAB = 'hn', VP = 'tat_ca', MANG = 'tat_ca', LOC_TT = 'tat_ca', TIM = '';
try { VP = localStorage.getItem('mfvp_vp') || 'tat_ca'; } catch (e) { }
function goi(lenh, a) {
  if (window.VP_MAU) { D = window.VP_MAU; return Promise.resolve(D); }   // ảnh chụp thử giao diện (không gọi máy chủ)
  return api('btQL', ['', lenh, a || {}]).then(function (d) { D = d; return d; }, function (e) { if (/Phiên đăng nhập đã hết/.test(e.message)) { ra(); $('baoDN').textContent = e.message; } throw e; });
}
// ---------- đăng nhập (giống /booth) ----------
function hienMk(b) { var i = $('dnMk'), h = i.type === 'password'; i.type = h ? 'text' : 'password'; b.classList.toggle('on', h); b.setAttribute('aria-label', h ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'); i.focus(); }
function vao() {
  var e = $('dnEmail').value.trim(), m = $('dnMk').value; $('baoDN').textContent = '';
  if (!e || !m) { $('baoDN').textContent = 'Nhập email và mật khẩu'; return; }
  $('dnNut').disabled = true;
  MF_2LOP(api, 'btDN', [e, m], $('dnNut')).then(function (d) { try { localStorage.setItem('mfbooth_vao', '1') } catch (x) { } $('dnMk').value = ''; moVo(d); }, function (x) { $('baoDN').textContent = x.message; }).then(function () { $('dnNut').disabled = false; });
}
$('dnMk').addEventListener('keydown', function (e) { if (e.key === 'Enter') vao(); });
$('dnEmail').addEventListener('keydown', function (e) { if (e.key === 'Enter') $('dnMk').focus(); });
function ra(chuDong) {
  if (chuDong) api('btThoat', ['']).catch(function () { });
  try { localStorage.removeItem('mfbooth_vao') } catch (e) { }
  D = null; document.body.classList.add('khoa'); $('vo').style.display = 'none'; $('dangNhap').style.display = ''; $('nav').innerHTML = $('navDuoi').innerHTML = '';
}
var TABS = [['hn', 'Văn phòng', '<path d="M4 21V5l8-3 8 3v16"/><path d="M9 21v-4h6v4M8 8h2M14 8h2M8 12h2M14 12h2"/>'], ['bt', 'Bản tin', '<path d="M5 4h12v16H6a1 1 0 0 1-1-1z"/><path d="M17 8h2v11a1 1 0 0 1-2 0M8 8h6M8 12h6M8 16h4"/>'], ['viec', 'Việc', '<path d="M9 6h11M9 12h11M9 18h11"/><path d="M3.5 6l1.5 1.5L7.5 5M3.5 12l1.5 1.5L7.5 11M3.5 18l1.5 1.5L7.5 17"/>'], ['tc', 'Tài chính', '<path d="M4 20V4M4 20h16"/><path d="M8 16v-4M12 16V8M16 16v-6"/>'], ['so', 'Sổ', '<path d="M5 4h11l3 3v13H5z"/><path d="M9 9h6M9 13h6M9 17h4"/>'],
  ['hop', 'Hộp nhận', '<path d="M3 13l3-8h12l3 8v6H3z"/><path d="M3 13h5l1 3h6l1-3h5"/>'], ['han', 'Hạn & lịch', '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>'],
  ['cai', 'Cài đặt', '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>']];
var LA_DH = false;
function moVo(d) {
  LA_DH = !!d.dh; document.body.classList.toggle('vaiDH', LA_DH);   // 27/12 vai điều hành: máy chủ đã lọc dữ liệu, trang chỉ ẩn phần không dùng được
  if (d.vai !== 'admin') { api('btThoat', ['']).catch(function () { }); ra(); $('baoDN').textContent = 'Trang Văn phòng chỉ dành cho quản trị. Quản lý dùng /booth'; return; }
  document.body.classList.remove('khoa'); $('dangNhap').style.display = 'none'; $('vo').style.display = '';
  $('toiEmail').innerHTML = '<b>' + esc(d.ten || d.email) + '</b>';
  var NAV = TABS.filter(function (t) { return !SO_CON[t[0]] });
  $('nav').innerHTML = NAV.map(function (t) { return '<button data-tab="' + t[0] + '" onclick="tab(\'' + t[0] + '\')">' + t[1] + '</button>' }).join('');
  $('navDuoi').innerHTML = NAV.map(function (t) { return '<button data-tab="' + t[0] + '" data-nut="tu-do" onclick="tab(\'' + t[0] + '\')"><span class="ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + t[2] + '</svg></span>' + t[1] + '</button>' }).join('');
  var mo = location.hash.slice(1); if (mo === 'hd') { location.replace('/booth/#hdn'); return; }   // chuông cũ "Câu hỏi NV chờ anh duyệt" → /booth
  TAB = TABS.some(function (t) { return t[0] === mo }) || /^phong:[a-z]+$/.test(mo) ? mo : 'hn';
  taiLai();
}
var SO_CON = { hop: 1, han: 1 };   // 20/12 GĐ3: Hộp nhận + Hạn & lịch gộp vào Sổ (điện thoại 5 tab)
var BT = null, BT_NGAY = '';   // 20/12 GĐ2 bản tin sáng (btQL vpBanTin)
var HDQ = null;   // 20/12 Hỏi Sổ tay: câu hỏi NV chờ anh (btQL hdCho)
var VG = null;   // Việc gấp toàn hệ thống (btQL viecGap) – chia về phòng ban
function taiLai() {
  bao('Đang tải…');
  var vg = window.VP_MAU ? Promise.resolve(window.VP_VG || { ds: [] }) : api('btQL', ['', 'viecGap', {}]).catch(function () { return { ds: [] } });
  var hd = window.VP_MAU ? Promise.resolve(window.VP_HD || null) : api('btQL', ['', 'hdCho', {}]).catch(function () { return null });
  var bt = window.VP_MAU ? Promise.resolve(window.VP_BT || null) : api('btQL', ['', 'vpBanTin', BT_NGAY ? { ngay: BT_NGAY } : {}]).catch(function () { return null });
  return Promise.all([goi('vpDS', {}), vg, hd, bt, taiDH()]).then(function (k) { VG = k[1]; HDQ = k[2]; BT = k[3]; DH = k[4]; bao(''); ve(); }, function (e) { bao(e.message); });
}
function tab(t) { TAB = t; history.replaceState(null, '', '#' + t); ve(); window.scrollTo(0, 0); }
function doiVP(v) { VP = v; try { localStorage.setItem('mfvp_vp', v) } catch (e) { } ve(); }
// ---------- lọc ----------
var MANG_DS = [['tat_ca', 'Tất cả'], ['hd', 'Hợp đồng'], ['pl', 'Pháp lý'], ['ns', 'HCNS'], ['kt', 'Kế toán – Thuế'], ['cn', 'Chi nhánh'], ['vb', 'Văn bản']];
function mangCua(r) {
  var t = r.thu_muc || '';
  if (r.nhan_su || /^05\./.test(t)) return 'ns';
  if (/^07\./.test(t) || /Hợp đồng/.test(r.loai)) return 'hd';
  if (/^01\./.test(t) || r.loai === 'Giấy phép') return 'pl';
  if (/^09\./.test(t) || /Thuế|Bảo hiểm|Ngân hàng/.test(r.loai)) return 'kt';
  if (/^0[234]\./.test(t)) return 'cn';
  if (/^10\./.test(t) || r.loai === 'Văn bản nội bộ') return 'vb';
  return '';
}
function theoVP(ds) { return VP === 'tat_ca' ? ds : ds.filter(function (r) { return r.vp === VP }) }
var TT = { cho: ['Đang chờ đọc', ''], can_xem: ['Cần anh xem', 'vang'], cho_gui: ['Người gửi lạ', 'vang'], xong: ['Đã xếp', 'la'], loi: ['Đọc lỗi', 'do'], bo: ['Đã bỏ', ''], xac_minh: ['Mã Gmail', 'vang'] };
function nhanTT(tt) { var x = TT[tt] || [tt, '']; return '<span class="nhan ' + x[1] + '">' + x[0] + '</span>' }
function conNgay(s) { if (!s) return null; var h = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10); return Math.round((Date.parse(s) - Date.parse(h)) / 864e5); }
function hanChu(s) {
  var c = conNgay(s); if (c == null) return '';
  return '<span class="' + (c <= 1 ? 'do' : c <= 7 ? 'cam' : '') + '">' + (c < 0 ? 'Quá hạn ' + -c + ' ngày' : c === 0 ? 'Hết hạn hôm nay' : 'Còn ' + c + ' ngày') + '</span><small>' + ngayVN(s) + '</small>';
}
function dong(r) {
  var tieu = r.tieu_de || r.ten_goc || ('Chứng từ #' + r.id), phu = [r.loai, r.ben, r.cn, r.vp !== 'mirafilm' ? vpTen(r.vp) : ''].filter(Boolean).join(' | ');
  return '<button class="vpDong" onclick="moSua(' + r.id + ')"><div><div class="t">' + esc(tieu) + '</div><div class="p">' + esc(phu || r.nguon_ct || '') + '</div><div class="p">' + nhanTT(r.tt) + (r.tt === 'xong' && !r.drive_id ? ' <span class="nho">chờ xếp Drive</span>' : '') + '</div></div>' +
    '<div class="r">' + (r.so_tien ? tien(r.so_tien) : '') + (r.het_han ? '<div>' + hanChu(r.het_han) + '</div>' : '') + '</div></button>';
}
function vpTen(k) { var v = ((D && D.cai.vp) || []).filter(function (x) { return x.k === k })[0]; return v ? v.ten : k; }
// ---------- vẽ ----------
function ve() {
  if (!D) return;
  $('vpChon').hidden = D.cai.vp.length < 2;
  $('vpChon').innerHTML = '<option value="tat_ca">Cả 2 văn phòng</option>' + D.cai.vp.map(function (v) { return '<option value="' + esc(v.k) + '"' + (VP === v.k ? ' selected' : '') + '>' + esc(v.ten) + '</option>' }).join('');
  if (VP !== 'tat_ca' && !D.cai.vp.some(function (v) { return v.k === VP })) VP = 'tat_ca';
  var tb = TAB.split(':')[0];
  TABS.concat([['phong']]).forEach(function (t) { $(t[0]).hidden = t[0] !== tb });
  [].forEach.call(document.querySelectorAll('[data-tab]'), function (b) { b.classList.toggle('on', b.getAttribute('data-tab') === (tb === 'phong' ? 'hn' : SO_CON[tb] ? 'so' : tb)) });
  ({ hn: veHn, bt: veBt, viec: veViec, so: veSo, hop: veHop, han: veHan, cai: veCai, tc: veTc, phong: vePhong })[tb]();
}
// ---------- Sơ đồ văn phòng (19/12, Hào: "các phòng ban có icon riêng, trải trên nền để hiểu dữ liệu đang vướng ở đâu, cần duyệt gì") ----------
// Mỗi phòng = 1 ô trên mặt bằng: màu theo việc nặng nhất (đỏ vướng · cam trong tuần · vàng cần xem · xanh ổn), số việc, 2 dòng việc đầu.
// Dữ liệu: sổ chứng từ (theo mảng), hạn & lịch, Việc gấp toàn hệ thống (btQL viecGap, chia theo nhóm). Phòng chưa nối dữ liệu ghi "Sắp có".
// [mã, tên, mô tả ngắn, mảng sổ chứng từ, nhóm Việc gấp, liên kết ngoài]
var PHONG = [
  ['gd', 'Phòng giám đốc', 'Việc chờ anh duyệt, xác nhận', '', [], ''],
  ['hc', 'Hành chính – Pháp lý', 'Giấy phép, PCCC, văn bản ban hành', 'pl', [], ''],
  ['hd', 'Hợp đồng & Đối tác', 'Thuê mặt bằng, nhà cung cấp', 'hd', [], ''],
  ['ns', 'Nhân sự', 'Hồ sơ, hợp đồng lao động, lương', 'ns', [], '/booth/#lg'],
  ['kt', 'Kế toán – Thuế', 'Hoá đơn, VAT, chép Chốt ca', 'kt', ['Hoá đơn', 'Chốt ca'], ''],
  ['tc', 'Tài chính', 'Sổ thu chi, lãi lỗ, hoàn vốn', '', [], '/booth/#dtn'],
  ['vh', 'Vận hành 3 chi nhánh', 'Máy booth, ca, kho', 'cn', ['Máy booth', 'Hạn gói'], '/booth/'],
  ['it', 'Hệ thống', 'Máy chủ, dịch vụ, kết nối', '', ['Máy chủ', 'Giới hạn dịch vụ', 'Kết nối', 'Hệ thống', 'Bản app'], '/booth/#dv'],
  ['mk', 'Marketing', 'Nội dung, review, khách quen', '', [], ''],
  ['lt', 'Lễ tân · Hộp nhận', 'Mail, Drive gửi vào', '', [], '']
];
var MUC = { do: 0, cam: 1, vang: 2, xanh: 3 };
function viecPhong(p) {   // → [{muc, tieu, nd, mo}] của 1 phòng
  var ds = theoVP(D.ds), han = theoVP(D.han), v = [];
  var them = function (muc, tieu, nd, mo) { v.push({ muc: muc, tieu: tieu, nd: nd || '', mo: mo || '' }); };
  if (p[0] === 'gd') {
    ds.filter(function (r) { return r.tt === 'can_xem' || r.tt === 'loi' }).forEach(function (r) { them(r.tt === 'loi' ? 'cam' : 'vang', (r.tt === 'loi' ? 'Đọc lỗi: ' : 'Xác nhận: ') + (r.tieu_de || r.ten_goc), r.loai, 'sua:' + r.id); });
    if (D.usd >= D.ngan_sach * .8) them(D.usd >= D.ngan_sach ? 'do' : 'cam', 'Hạn mức API agent ' + Math.round(D.usd / D.ngan_sach * 100) + '%', '$' + D.usd.toFixed(2) + ' / $' + D.ngan_sach, 'cai');
    ((HDQ && HDQ.cho) || []).forEach(function (r) { them('vang', 'Câu hỏi NV: ' + r.hoi, (r.ten || '') + ' · ' + (r.cn || '') + (r.giong ? ' · ' + (r.giong + 1) + ' người hỏi' : ''), '/booth/#hdn'); });
  } else if (p[0] === 'lt') {
    ds.filter(function (r) { return r.tt === 'xac_minh' }).forEach(function () { them('cam', 'Gmail chờ mã xác minh chuyển tiếp', '', 'hop'); });
    var la = ds.filter(function (r) { return r.tt === 'cho_gui' }).length, cho = ds.filter(function (r) { return r.tt === 'cho' }).length;
    if (la) them('vang', la + ' tệp từ người gửi lạ', 'Duyệt người gửi hoặc bỏ', 'hop');
    if (cho) them(D.co_khoa ? 'xanh' : 'vang', cho + ' tệp chờ thư ký đọc', D.co_khoa ? 'Đọc mỗi 5 phút' : 'Chưa có khoá Claude API', 'hop');
  }
  if (p[3]) {
    han.filter(function (x) { var r = x.id.indexOf('ct') === 0 && D.ds.filter(function (y) { return 'ct' + y.id === x.id })[0]; return r && mangCua(r) === p[3]; }).forEach(function (x) {
      them(x.con <= 0 ? 'do' : x.con <= 7 ? 'cam' : 'vang', (x.con < 0 ? 'Quá hạn ' + -x.con + ' ngày: ' : x.con === 0 ? 'Hôm nay: ' : 'Còn ' + x.con + ' ngày: ') + x.ten, x.nghia_vu, 'sua:' + x.id.slice(2)); });
  }
  if (p[0] === 'kt') han.filter(function (x) { return x.co_dinh }).forEach(function (x) { them(x.con <= 1 ? 'do' : x.con <= 7 ? 'cam' : 'vang', x.ten + ' (' + (x.con === 0 ? 'hôm nay' : 'còn ' + x.con + ' ngày') + ')', 'Lịch cố định', 'han'); });
  ((VG && VG.ds) || []).forEach(function (x) { if (p[4].indexOf(x.nhom) >= 0) them(x.muc, x.tieu, [x.nd, x.lam].filter(Boolean).join(' · '), x.nhom === 'Chốt ca' ? '/booth/#cc' : p[5] || ''); });
  if (DH) v = v.concat(viecDH(p[0]));   // 20/12 GĐ3: việc phòng chủ trì
  return v.sort(function (a, b) { return MUC[a.muc] - MUC[b.muc] });
}
function veHn() {
  var h = '<div class="vpDau"><h2>Văn phòng</h2><span class="nho">' + (VP === 'tat_ca' ? D.cai.vp.map(function (v) { return esc(v.ten) }).join(' + ') : esc(vpTen(VP))) + '</span></div>';
  if (!D.co_khoa) h += '<div class="the vpNhac">Thư ký chưa chạy: máy chủ chưa có khoá Claude API. Chứng từ vẫn được nhận, chờ đọc.</div>';
  var tong = { do: 0, cam: 0, vang: 0 };
  var o = PHONG.map(function (p) {
    var v = viecPhong(p), mau = v.length ? v[0].muc : 'xanh', mo = v.filter(function (x) { return x.muc !== 'xanh' });
    mo.forEach(function (x) { tong[x.muc]++; });
    var sap = !p[3] && !p[4].length && !p[5] && p[0] !== 'gd' && p[0] !== 'lt' && !v.length, chiLink = !p[3] && !p[4].length && p[5];
    var tom = sap ? 'Sắp có' : chiLink && !v.length ? esc(p[2]) : mo.length ? '<b>' + esc(mo[0].tieu) + '</b>' + (mo.length > 1 ? ' và ' + (mo.length - 1) + ' việc nữa' : '') : (v.length ? esc(v[0].tieu) : 'Ổn, không có việc chờ');
    var cho = '<span class="vpCho k-' + kieuHinh() + (sap ? ' vpTrong' : '') + '">' + hinhPhong(p[0]) + (mo.length ? '<b class="vpBong">' + mo.length + '</b>' : '') + (sap ? '<span class="vpBien">Sắp có</span>' : '') + '</span>';
    var ten = '<span class="vpTen">' + esc(p[1]) + '</span>';
    return '<button class="vpPhong p-' + p[0] + ' m-' + (sap ? 'sap' : mau) + (mo.length ? ' dangLam' : '') + '" data-p="' + p[0] + '" onclick="tab(\'phong:' + p[0] + '\')" aria-label="' + esc(p[1] + (mo.length ? ', ' + mo.length + ' việc' : '')) + '">' +
      (p[0] === 'lt' ? cho + '<span class="vpCo">' + ten + '<span class="vpTom">' + tom + '</span></span><i class="vpCua" aria-hidden="true"></i>' : ten + cho + '<span class="vpTom">' + tom + '</span>') + '</button>';
  });
  h += '<div class="vpTong">' + (tong.do ? '<span class="nhan do">' + tong.do + ' đang vướng</span>' : '') + (tong.cam ? '<span class="nhan cam">' + tong.cam + ' trong tuần</span>' : '') + (tong.vang ? '<span class="nhan vang">' + tong.vang + ' cần xem</span>' : '') + (!tong.do && !tong.cam && !tong.vang ? '<span class="nhan la">Mọi phòng đều ổn</span>' : '') + '</div>';
  h += hopChoDuyet(HDQ);
  if (BT && BT.bt) h += '<button class="the vpTin m-' + BT.bt.muc + '" onclick="tab(\'bt\')"><span class="vpTinDau">Bản tin sáng ' + esc(dmy(BT.bt.ngay)) + '</span><span>' + esc(BT.bt.tom) + '</span><span class="vpTinMo" aria-hidden="true">›</span></button>';
  h += '<div class="vpMatBang k-' + kieuHinh() + '" id="matBang">' + o.join('') + '</div>';
  var xm = theoVP(D.ds).filter(function (r) { return r.tt === 'xac_minh' });
  xm.forEach(function (r) { var m = /(\d{6,12})/.exec(r.ghi_chu || ''); h += '<div class="the"><h3>Gmail xác minh chuyển tiếp</h3>' + (m ? '<div class="vpMa">' + esc(m[1]) + '</div><p class="nho">Dán mã này vào Gmail › Cài đặt › Chuyển tiếp, rồi bấm Đã xong.</p>' : '<div class="vpGhi">' + esc(r.ghi_chu) + '</div>') + '<div class="vpNut"><button class="n" onclick="boCT(' + r.id + ')">Đã xong</button></div></div>'; });
  if (!LA_DH) h += '<div class="the"><h3>Agent làm gì gần đây</h3><table class="vpNk"><tbody>' + ((D.nk || []).slice(0, 8).map(function (x) {
    var t = new Date(x.luc * 1000 + 7 * 3600e3).toISOString(); return '<tr><td>' + t.slice(11, 16) + ' ' + t.slice(8, 10) + '/' + t.slice(5, 7) + '</td><td>' + esc(x.agent === 'thu_ky' ? 'Thư ký' : x.agent === 'so_tay' ? 'Sổ tay' : 'Lễ tân') + '</td><td>' + esc(x.viec) + ' · ' + esc(x.kq) + '</td></tr>' }).join('') || '<tr><td class="nho">Chưa có</td></tr>') + '</tbody></table></div>';
  $('hn').innerHTML = h;
  giayBay();
}
// Lễ tân đưa giấy: chứng từ mới xếp xong (24 giờ qua, chưa xem) bay từ bàn Lễ tân tới bàn phòng nhận. Chỉ chạy 1 lần mỗi tệp.
// 19/12: 2 kiểu hình phòng – 'phang' (mặc định: nội thất, đồ vật riêng, dễ phân biệt từ xa) hoặc 'pixel'. Lưu trên máy (Cài đặt).
function kieuHinh() { return localStorage.getItem('vpKieu') === 'pixel' ? 'pixel' : 'phang'; }
function hinhPhong(ma) { return kieuHinh() === 'pixel' ? veBan(ma) : veCanh(ma); }
function doiNen(k) { try { localStorage.setItem('vpNen', k); } catch (e) { } document.documentElement.classList.toggle('sang', k === 'sang'); var m = document.querySelector('meta[name=theme-color]'); if (m) m.content = k === 'sang' ? '#FFFCF5' : '#11181C'; ve(); }
function doiKieu(k) { localStorage.setItem('vpKieu', k); ve(); }
var GIAY_TOI = { pl: 'hc', vb: 'hc', hd: 'hd', ns: 'ns', kt: 'kt', cn: 'vh' };
function giayBay() {
  var mb = $('matBang'), da = +localStorage.getItem('vpGiay') || 0, nay = Date.now();
  if (!mb || !mb.animate) return;
  var moi = theoVP(D.ds).filter(function (r) { var t = r.nhan > 1e12 ? r.nhan : r.nhan * 1000; return r.tt === 'xong' && r.id > da && nay - t < 864e5 });
  localStorage.setItem('vpGiay', Math.max.apply(null, [da].concat(D.ds.map(function (r) { return r.id }))));
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var tam = function (ma) { var e = mb.querySelector('[data-p="' + ma + '"] .vpCho'), a = e.getBoundingClientRect(), b = mb.getBoundingClientRect(); return [a.left - b.left + a.width / 2, a.top - b.top + a.height * .55]; };
  moi.slice(0, 4).forEach(function (r, i) {
    var tu = tam('lt'), den = tam(GIAY_TOI[mangCua(r)] || 'gd'), g = document.createElement('i');
    g.className = 'vpGiay'; g.style.left = tu[0] - 7 + 'px'; g.style.top = tu[1] - 8 + 'px'; mb.appendChild(g);
    var dx = den[0] - tu[0], dy = den[1] - tu[1];
    g.animate([{ transform: 'translate(0,0) rotate(0)', opacity: 0 }, { transform: 'translate(' + dx * .5 + 'px,' + (dy * .5 - 40) + 'px) rotate(-12deg)', opacity: 1, offset: .5 }, { transform: 'translate(' + dx + 'px,' + dy + 'px) rotate(0)', opacity: 0 }],
      { duration: 1100, delay: 300 + i * 500, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'both' }).onfinish = function () { g.remove(); };
  });
}
function vePhong() {
  var p = PHONG.filter(function (x) { return x[0] === TAB.split(':')[1] })[0] || PHONG[0], v = viecPhong(p).filter(function (x) { return x.mo !== 'viec' });   // việc giao hiện riêng ở viecTrongPhong
  var h = '<button class="link vpLui" onclick="tab(\'hn\')">‹ Sơ đồ văn phòng</button><div class="vpDau' + (v.some(function (x) { return x.muc !== 'xanh' }) ? ' dangLam' : '') + '"><span class="vpCho k-' + kieuHinh() + '">' + hinhPhong(p[0]) + '</span><div><h2>' + esc(p[1]) + '</h2><div class="vpVai">' + esc(NV_TEN[p[0]].ten) + ' · ' + esc(NV_TEN[p[0]].viec) + '</div></div></div>';
  h += '<div class="the"><h3>Việc đang mở</h3>' + (v.length ? '<div class="vpDs">' + v.map(function (x) {
    var mo = /^sua:/.test(x.mo) ? 'moSua(' + x.mo.slice(4) + ')' : /^\//.test(x.mo) ? 'location.href=\'' + x.mo + '\'' : x.mo ? 'tab(\'' + x.mo + '\')' : '';
    return '<button class="vpDong"' + (mo ? ' onclick="' + mo + '"' : ' style="cursor:default"') + '><div><div class="t">' + esc(x.tieu) + '</div><div class="p">' + esc(x.nd) + '</div></div><div class="r"><span class="nhan ' + ({ do: 'do', cam: 'cam', vang: 'vang', xanh: 'la' })[x.muc] + '">' + ({ do: 'Vướng', cam: 'Trong tuần', vang: 'Cần xem', xanh: 'Ổn' })[x.muc] + '</span></div></button>' }).join('') + '</div>' : '<p class="nho">Không có việc nào đang mở.</p>') + '</div>';
  h += viecTrongPhong(p[0]);
  if (p[3]) { var ds = theoVP(D.ds).filter(function (r) { return mangCua(r) === p[3] && r.tt !== 'bo' }); h += '<div class="the"><h3>Chứng từ (' + ds.length + ')</h3>' + (ds.length ? '<div class="vpDs">' + ds.slice(0, 30).map(dong).join('') + '</div>' : '<p class="nho">Chưa có. Gửi về chungtu@mirafilm.vn hoặc Drive 00. Hộp nhận.</p>') + '</div>'; }
  if (p[0] === 'kt') h += '<div class="the"><h3>EasyBooks</h3><p class="nho">Sắp nối: đối chiếu báo cáo tài chính trên EasyBooks với số nội bộ (doanh thu Chốt ca, Sổ thu chi). Chờ anh gửi hướng dẫn tích hợp.</p></div>';
  if (p[0] === 'tc') h += '<div class="vpNut"><button class="n chinh" onclick="tab(\'tc\')">Mở báo cáo tài chính</button></div>';
  if (p[5] && !(LA_DH && p[0] === 'it')) h += '<p><a href="' + p[5] + '">Mở phần chi tiết trên /booth ›</a></p>';
  if (!p[3] && !p[4].length && !p[5] && p[0] !== 'gd' && p[0] !== 'lt' && !viecDH(p[0]).length) h += '<p class="nho">Phòng này chưa nối dữ liệu. Sẽ thêm ở các giai đoạn sau.</p>';
  $('phong').innerHTML = h;
}
// 20/12 (Hào duyệt): câu hỏi NV chuyển sang /booth › Vận hành › Hỏi đáp. Văn phòng chỉ còn 1 dòng ở Phòng giám đốc, bấm mở /booth.
function dongHan(x) {
  if (x.thu) return '<div class="vpDong" style="cursor:default"><div><div class="t">' + esc(x.ten) + '</div><div class="p">' + esc(x.nghia_vu) + '</div><button class="n" style="margin-top:8px" onclick="thuNhan(\'' + esc(x.id) + '\')">Đã nhận</button></div><div class="r">' + hanChu(x.ngay) + '</div></div>';
  var r = x.id.indexOf('ct') === 0 ? +x.id.slice(2) : 0;
  return '<button class="vpDong"' + (r ? ' onclick="moSua(' + r + ')"' : ' style="cursor:default"') + '><div><div class="t">' + esc(x.ten) + '</div><div class="p">' + esc(x.nghia_vu || (x.co_dinh ? 'Lịch cố định' : '')) + (x.vp && x.vp !== 'mirafilm' ? ' | ' + esc(vpTen(x.vp)) : '') + '</div></div><div class="r">' + hanChu(x.ngay) + '</div></button>';
}
// 23/12: tiền Wings quá hạn. SePay tự dò; trả bằng cách SePay không thấy thì bấm tay, bấm nhầm có Hoàn tác
function thuNhan(id, bo) {
  return goi('vpThu', { id: id, bo: !!bo }).then(function () { ve(); if (bo) return bao('Đã hoàn tác', true); if (window.MF_NUT) window.MF_NUT.toast('Đã ghi nhận tiền', { loai: 'ok', hoanTac: function () { thuNhan(id, true) } }); else bao('Đã ghi nhận tiền', true); }, function (e) { bao(e.message); });
}
function soCon(k) {   // Sổ = Chứng từ · Hộp nhận · Hạn & lịch
  var cho = theoVP(D.ds).filter(function (r) { return r.tt === 'cho_gui' || r.tt === 'cho' }).length, han = theoVP(D.han).filter(function (x) { return x.con <= 7 }).length;
  return '<h2>Sổ</h2><div class="vpPhan" role="tablist">' + [['so', 'Chứng từ', 0], ['hop', 'Hộp nhận', cho], ['han', 'Hạn & lịch', han]].map(function (x) { return '<button role="tab" aria-selected="' + (k === x[0]) + '" class="' + (k === x[0] ? 'on' : '') + '" onclick="tab(\'' + x[0] + '\')">' + x[1] + (x[2] ? ' <b>' + x[2] + '</b>' : '') + '</button>' }).join('') + '</div>';
}
function napSoi() {   // sổ chỉ tải 200 tệp mới nhất: lấy thêm tệp cũ chưa cho điều hành xem
  return goi('vpDS', { tt: 'chua_soi' }).then(function (d) { var co = {}; D.ds.forEach(function (r) { co[r.id] = 1 }); D.ds = D.ds.concat(d.ds.filter(function (r) { return !co[r.id] })); if (TAB === 'so') veSo(); }, function (e) { bao(e.message); });
}
function veSo() {
  var ds = theoVP(D.ds).filter(function (r) { return r.tt !== 'xac_minh' && r.tt !== 'cho_gui' && (MANG === 'tat_ca' || mangCua(r) === MANG) && (LOC_TT === 'tat_ca' || (LOC_TT === 'chua_soi' ? r.can_soi : r.tt === LOC_TT)) &&
    (!TIM || [r.tieu_de, r.ben, r.so_hieu, r.ten_goc, r.loai].join(' ').toLowerCase().indexOf(TIM.toLowerCase()) >= 0) });
  $('so').innerHTML = soCon('so') + '<div class="vpNut" style="margin-bottom:12px"><button class="n chinh" onclick="tab(\'hop\')">Tải lên chứng từ</button></div><div class="chip">' + MANG_DS.map(function (m) { return '<button class="' + (MANG === m[0] ? 'on' : '') + '" onclick="MANG=\'' + m[0] + '\';veSo()">' + m[1] + '</button>' }).join('') + '</div>' +
    '<div class="vpLoc"><input id="vpTim" type="search" placeholder="Tìm tên, bên kia, số hiệu" value="' + esc(TIM) + '" oninput="TIM=this.value;clearTimeout(window.T_T);window.T_T=setTimeout(veSoGiu,250)"><select onchange="LOC_TT=this.value;veSo();if(LOC_TT===\'chua_soi\')napSoi()">' +
    [['tat_ca', 'Mọi trạng thái'], ['can_xem', 'Cần anh xem'], ['xong', 'Đã xếp'], ['cho', 'Đang chờ đọc'], ['loi', 'Đọc lỗi'], ['bo', 'Đã bỏ']].concat(LA_DH ? [] : [['chua_soi', 'Chưa cho điều hành xem']]).map(function (o) { return '<option value="' + o[0] + '"' + (LOC_TT === o[0] ? ' selected' : '') + '>' + o[1] + '</option>' }).join('') + '</select></div>' +
    (ds.length ? '<div class="vpDs">' + ds.map(dong).join('') + '</div>' : '<p class="nho">Chưa có chứng từ nào ở mục này.</p>');
}
function veSoGiu() { var c = $('vpTim'), p = c ? c.selectionStart : 0; veSo(); c = $('vpTim'); if (c) { c.focus(); c.setSelectionRange(p, p); } }
// 21/12 Hào: tải tệp lên thẳng từ trang (điện thoại chọn tệp / chụp ảnh) → btQL vpTai, vào sổ như mail/Drive
function theTai() {
  var vps = D.cai && D.cai.vp || [];
  return '<div class="the vpTai"><h3>Tải lên</h3><p class="nho">PDF hoặc ảnh, tối đa ' + (D.toi_da_mb || 20) + ' MB mỗi tệp. Chọn nhiều tệp cùng lúc được.</p>' +
    '<input id="vpTep" type="file" accept="application/pdf,image/*" multiple hidden onchange="taiLen(this.files)">' +
    '<div class="vpNut">' + (vps.length > 1 ? '<select id="vpTaiVP" aria-label="Văn phòng">' + vps.map(function (v) { return '<option value="' + esc(v.k) + '"' + (VP === v.k ? ' selected' : '') + '>' + esc(v.ten) + '</option>' }).join('') + '</select>' : '') +
    '<input id="vpTaiGc" type="text" placeholder="Ghi chú (không bắt buộc)" maxlength="300"></div>' +
    '<label class="vpTaiNS"><input id="vpTaiNS" type="checkbox"> Giấy tờ nhân sự (không gửi Claude đọc, anh tự điền)</label>' +
    '<div class="vpNut"><button class="n chinh" id="vpTaiNut" onclick="$(\'vpTep\').click()">Chọn tệp hoặc chụp ảnh</button></div><div id="vpTaiKq" class="nho"></div></div>';
}
function docB64(f) { return new Promise(function (ok, loi) { var r = new FileReader(); r.onload = function () { ok(r.result) }; r.onerror = function () { loi(new Error('Không đọc được tệp')) }; r.readAsDataURL(f) }) }
function taiLen(fs) {
  fs = Array.prototype.slice.call(fs || []); if (!fs.length) return;
  var max = (D.toi_da_mb || 20) * 1048576, nut = $('vpTaiNut'), kq = $('vpTaiKq'), vp = $('vpTaiVP') ? $('vpTaiVP').value : (VP !== 'tat_ca' ? VP : 'mirafilm'),
    gc = $('vpTaiGc').value, ns = $('vpTaiNS').checked, xong = [], i = 0;
  nut.disabled = true;
  function tiep() {
    if (i >= fs.length) {
      nut.disabled = false; $('vpTep').value = '';
      var moi = xong.filter(function (x) { return x.id && !x.trung }).length;
      bao(moi ? 'Đã nhận ' + moi + ' tệp vào sổ' : 'Không có tệp mới', !!moi);
      return goi('vpDS').then(function () { ve(); var k = $('vpTaiKq'); if (k) k.innerHTML = xong.map(function (x) { return esc(x.ten) + ': ' + (x.loi ? esc(x.loi) : x.trung ? 'đã có trong sổ' + (x.id ? ' (#' + x.id + ')' : '') : 'đã vào sổ #' + x.id) }).join('<br>'); });
    }
    var f = fs[i++]; kq.textContent = 'Đang gửi ' + i + '/' + fs.length + ': ' + f.name;
    if (f.size > max) { xong.push({ ten: f.name, loi: 'quá ' + (D.toi_da_mb || 20) + ' MB' }); return tiep(); }
    return docB64(f).then(function (b64) { return api('btQL', ['', 'vpTai', { b64: b64, ten: f.name, mime: f.type, vp: vp, ghi_chu: gc, nhan_su: ns }]) })
      .then(function (d) { xong.push({ ten: f.name, id: d.tai.id, trung: d.tai.trung }); }, function (e) { xong.push({ ten: f.name, loi: e.message }); }).then(tiep);
  }
  tiep();
}
function veHop() {
  var ds = theoVP(D.ds), la = {}, h = soCon('hop') + theTai();
  ds.filter(function (r) { return r.tt === 'cho_gui' }).forEach(function (r) { var e = /^([^ ]+@[^ ]+)/.exec(r.nguon_ct || ''); e = e ? e[1] : '?'; (la[e] = la[e] || []).push(r); });
  var ks = Object.keys(la);
  if (!LA_DH) h += '<div class="the"><h3>Người gửi lạ</h3>' + (ks.length ? ks.map(function (e) {
    var dom = '@' + e.split('@')[1];
    return '<div style="margin-bottom:14px"><b>' + esc(e) + '</b> <span class="nho">' + la[e].length + ' tệp: ' + esc(la[e].map(function (r) { return r.ten_goc }).join(', ')) + '</span>' +
      '<div class="vpNut" style="margin-top:8px"><select id="vpg_' + esc(e) + '">' + D.cai.vp.map(function (v) { return '<option value="' + esc(v.k) + '">' + esc(v.ten) + '</option>' }).join('') + '</select>' +
      '<button class="n chinh" onclick="duyetGui(\'' + esc(e) + '\')">Duyệt người này</button><button class="n" onclick="duyetGui(\'' + esc(dom) + '\',\'' + esc(e) + '\')">Duyệt cả ' + esc(dom) + '</button>' +
      '<button class="n do" onclick="boHet(\'' + esc(e) + '\')">Bỏ</button></div></div>' }).join('') : '<p class="nho">Không có thư nào đang giữ.</p>') + '</div>';
  var cho = ds.filter(function (r) { return r.tt === 'cho' });
  h += '<div class="the"><h3>Đang chờ thư ký đọc (' + cho.length + ')</h3>' + (cho.length ? '<div class="vpDs">' + cho.map(dong).join('') + '</div>' : '<p class="nho">Thư ký đọc mỗi 5 phút.</p>') + '</div>';
  h += '<div class="the"><h3>Cách khác để gửi chứng từ</h3><p>1. Gửi hoặc chuyển tiếp mail kèm PDF/ảnh tới <b>chungtu@mirafilm.vn</b>' + (Object.keys(D.cai.dia_chi || {}).length ? ' (hoặc ' + Object.keys(D.cai.dia_chi).map(esc).join(', ') + ')' : '') + '.</p><p>2. Thả tệp vào Drive "Chứng từ Mirafilm › 00. Hộp nhận"' + D.cai.vp.filter(function (v) { return v.k !== 'mirafilm' }).map(function (v) { return ' (' + esc(v.ten) + ': thư mục con "' + esc(v.ten) + '")' }).join('') + '. Apps Script lấy 15 phút/lần.</p><p class="nho">Mỗi tệp chỉ nhận 1 lần (so mã băm). Giấy tờ nhân sự không gửi cho model, anh tự điền.</p></div>';
  if (LA_DH) h += '<p class="nho">Tệp gửi qua mail và Drive hiện ở đây sau khi thư ký đọc xong. Tệp thư ký chưa chắc thì chờ anh Hào xem trước.</p>';
  $('hop').innerHTML = h;
}
function veHan() {
  var han = theoVP(D.han);
  $('han').innerHTML = soCon('han') + '<p class="nho">Email + chuông lúc 7:10 khi còn 30, 7, 1 ngày và ngày hết hạn; quá hạn nhắc mỗi tuần. Tiền Wings chưa trả chỉ nhắc khi quá hạn, 3 ngày một lần.</p>' + (han.length ? '<div class="vpDs">' + han.map(dongHan).join('') + '</div>' : '<p class="nho">Không có hạn nào trong 30 ngày tới.</p>');
}
function veCai() {
  var c = D.cai, h = '<h2>Cài đặt</h2>' + (LA_DH ? '' : veDay());
  h += '<div class="the"><h3>Nền</h3><div class="chip">' + [['toi', 'Tối'], ['sang', 'Sáng']].map(function (k) { return '<button class="' + ((document.documentElement.classList.contains('sang') ? 'sang' : 'toi') === k[0] ? 'on' : '') + '" onclick="doiNen(\'' + k[0] + '\')">' + k[1] + '</button>' }).join('') + '</div><p class="nho">Chỉ đổi trên máy này.</p></div>';
  h += '<div class="the"><h3>Kiểu hình phòng ban</h3><div class="chip">' + [['phang', 'Minh hoạ phẳng'], ['pixel', 'Pixel']].map(function (k) { return '<button class="' + (kieuHinh() === k[0] ? 'on' : '') + '" onclick="doiKieu(\'' + k[0] + '\')">' + k[1] + '</button>' }).join('') + '</div><p class="nho">Chỉ đổi trên máy này.</p></div>';
  if (LA_DH) { $('cai').innerHTML = h; return; }
  h += '<div class="the"><h3>Thư ký chứng từ</h3><p>Khoá Claude API: ' + (D.co_khoa ? '<span class="nhan la">Đã có</span>' : '<span class="nhan do">Chưa có</span> <span class="nho">anh tự nhập bí mật ANTHROPIC_API_KEY trong Cloudflare › mirafilm-api</span>') + '</p>' +
    '<p>Đọc lần đầu: <b>' + esc(D.model.re) + '</b>, không chắc (dưới ' + Math.round(D.model.tin_cay * 100) + '%) thì <b>' + esc(D.model.kho) + '</b>.</p><p>Tháng này đã dùng <b>$' + (D.usd || 0).toFixed(2) + '</b> / hạn mức $' + D.ngan_sach + '. Tới hạn mức thì thư ký tự dừng tới đầu tháng sau.</p></div>';
  h += '<div class="the"><h3>Người gửi được tin</h3>' + (c.nguoi_gui.length ? '<table><tbody>' + c.nguoi_gui.map(function (x) { return '<tr><td>' + esc(x.email) + '</td><td>' + esc(vpTen(x.vp)) + '</td><td class="r"><button class="n do" onclick="boGui(\'' + esc(x.email) + '\')">Bỏ</button></td></tr>' }).join('') + '</tbody></table>' : '<p class="nho">Chưa có. Thư từ người lạ được giữ lại chờ anh duyệt ở Hộp nhận.</p>') +
    '<div class="hang" style="margin-top:12px"><input id="ngMoi" type="email" placeholder="email hoặc @ten-mien.vn" style="flex:1;min-width:0;font-size:16px"><select id="ngVp">' + c.vp.map(function (v) { return '<option value="' + esc(v.k) + '">' + esc(v.ten) + '</option>' }).join('') + '</select><button class="n chinh" onclick="themGui()">Thêm</button></div></div>';
  var dc = c.dia_chi || {};
  h += '<div class="the"><h3>Địa chỉ nhận riêng</h3><p class="nho">Mail tới địa chỉ này vào thẳng văn phòng tương ứng (cần thêm địa chỉ đó trong Cloudflare Email Routing).</p><table><tbody>' + Object.keys(dc).map(function (k) { return '<tr><td>' + esc(k) + '</td><td>' + esc(vpTen(dc[k])) + '</td><td class="r"><button class="n do" onclick="boDC(\'' + esc(k) + '\')">Bỏ</button></td></tr>' }).join('') + '</tbody></table>' +
    '<div class="hang" style="margin-top:12px"><input id="dcMoi" type="email" placeholder="vd minhphu@mirafilm.vn" style="flex:1;min-width:0;font-size:16px"><select id="dcVp">' + c.vp.map(function (v) { return '<option value="' + esc(v.k) + '">' + esc(v.ten) + '</option>' }).join('') + '</select><button class="n chinh" onclick="themDC()">Thêm</button></div></div>';
  $('cai').innerHTML = h;
}
// ---------- 20/12 GĐ2: Bản tin sáng (08:15, Chánh văn phòng gom số liệu, 0 token) ----------
function dmy(s) { return s ? s.slice(8, 10) + '/' + s.slice(5, 7) : ''; }
function trieu(n) { return (Math.round((Number(n) || 0) / 1e5) / 10).toLocaleString('vi-VN') + 'tr'; }
function soPT(p) { return p == null ? '<span class="nho">–</span>' : '<span class="' + (p < 0 ? 'cam' : 'la') + '">' + (p > 0 ? '+' : '') + p + '%</span>'; }
var MUC_TEN = { do: ['Có việc đang vướng', 'do'], cam: ['Có việc cần xem', 'cam'], xanh: ['Mọi thứ ổn', 'la'] };
function donDs(tieu, ds) {
  var TEN = { '3ca': '3 ca trong ngày', cach: 'Ca 1 và Ca 3', mot: '2 ca liền, một mình' };
  return '<p style="margin:14px 0 8px">' + tieu + ': ' + (ds.length ? ds.length + ' lần' : 'không có') + '</p>' + (ds.length ? '<div class="vpDs">' + ds.map(function (x) {
    return '<div class="vpViec m-' + (x.loai === '3ca' ? 'do' : 'cam') + '"><b>' + esc(x.ten) + ' | ' + (TEN[x.loai] || '') + '</b><span class="nho">' + dmy(x.ngay) + ' | ' + x.cas.map(function (c) { return esc(c.ca + ' ' + c.cn); }).join(', ') + '</span>' +
      '<span class="nho">' + (x.ranh.length ? 'Đã đăng ký, có thể thay: ' + x.ranh.map(function (r) { return esc(r.ten + ' (' + r.ca + ' ' + r.cn + ')'); }).join(', ') : 'Không có bạn nào khác đăng ký phù hợp') + '</span></div>'; }).join('') + '</div>' : '');
}
function chuSoBT(dt) { var n = dt.so_ngay || []; return n.length > 1 ? n.length + ' ngày cùng thứ (' + n.map(dmy).join(', ') + ')' : dmy(dt.ngay_tt); }   // 30/12 máy chủ bỏ ngày lễ
function veBt() {
  var h = '<div class="vpDau"><h2>Bản tin sáng</h2>';
  if (BT && BT.ngay && BT.ngay.length > 1) h += '<select aria-label="Ngày" onchange="chonBT(this.value)">' + BT.ngay.map(function (d) { return '<option value="' + d + '"' + (BT.bt && BT.bt.ngay === d ? ' selected' : '') + '>' + dmy(d) + '/' + d.slice(0, 4) + '</option>' }).join('') + '</select>';
  h += '</div>';
  var b = BT && BT.bt;
  if (!b) { $('bt').innerHTML = h + '<div class="the"><p>Chưa có bản tin. Mỗi sáng 08:15 Chánh văn phòng gom doanh thu hôm qua, lỗi tiền, việc gấp và hạn sắp tới vào đây.</p><div class="vpNut"><button class="n chinh" onclick="lapBT(this)">Lập bản tin bây giờ</button></div></div>'; return; }
  var m = MUC_TEN[b.muc] || MUC_TEN.xanh, lap = new Date(b.luc * 1000 + 7 * 3600e3).toISOString();
  h += '<p class="nho">Số liệu ngày ' + dmy(b.hq) + ' · lập lúc ' + lap.slice(11, 16) + ' ' + dmy(lap.slice(0, 10)) + ' <span class="nhan ' + m[1] + '">' + m[0] + '</span></p>';
  // doanh thu
  h += '<div class="the"><h3>Doanh thu hôm qua</h3><div class="vpSoLon">' + trieu(b.dt.hq) + ' <small>' + soPT(b.dt.pt) + ' so ' + chuSoBT(b.dt) + '</small></div>' +
    '<table class="vpBang"><thead><tr><th>Chi nhánh</th><th class="r">' + dmy(b.hq) + '</th><th class="r">' + ((b.dt.so_ngay || []).length > 1 ? 'Ngày cùng thứ' : dmy(b.dt.ngay_tt)) + '</th><th class="r">±</th><th class="r">Ca chốt</th></tr></thead><tbody>' +
    b.dt.cn.map(function (x) { return '<tr><td>' + x.cn + '</td><td class="r">' + trieu(x.hq) + '</td><td class="r nho">' + trieu(x.tt) + '</td><td class="r">' + soPT(x.pt) + '</td><td class="r' + (x.ca < 3 && (x.hq || x.tt) ? ' cam' : '') + '">' + x.ca + '/3</td></tr>' }).join('') + '</tbody></table>' +
    '<p class="nho">Theo Chốt ca: tiền mặt + chuyển khoản, gồm phụ kiện, in thêm, self-booth.</p></div>';
  h += '<div class="the"><h3>Luỹ kế tháng ' + b.thang.tu.slice(5, 7) + '</h3><div class="vpSoLon">' + trieu(b.thang.nay) + ' <small>' + soPT(b.thang.pt) + ' so ' + dmy(b.thang.tu_tt) + '–' + dmy(b.thang.den_tt) + ' (' + trieu(b.thang.truoc) + ')</small></div></div>';
  // lỗi tiền + việc gấp
  var viec = (b.loi || []).concat((b.viec || []).map(function (x) { return { muc: x.muc, tieu: x.tieu, nd: x.nhom } }));
  h += '<div class="the"><h3>Cần xử lý</h3>' + (viec.length ? '<div class="vpDs">' + viec.map(function (x) { return '<div class="vpViec m-' + x.muc + '"><b>' + esc(x.tieu) + '</b>' + (x.nd ? '<span class="nho">' + esc(x.nd) + '</span>' : '') + '</div>' }).join('') + '</div>' : '<p class="la">Không có lỗi tiền, không có việc gấp.</p>') + '</div>';
  // 23/12 (Hào): góp ý Ổn + Chưa tốt của khách hôm qua, báo mỗi sáng (bản tin cũ hơn chưa có mục này)
  if (b.gop) h += '<div class="the"><h3>Góp ý khách hôm qua</h3><p>' + (b.gop.n ? b.gop.tot + ' Rất tốt | ' + b.gop.on + ' Ổn | ' + b.gop.chua + ' Chưa tốt' : 'Hôm qua không có góp ý nào.') + '</p>' +
    (b.gop.ds.length ? '<div class="vpDs">' + b.gop.ds.map(function (g) {
      return '<div class="vpViec m-' + (g.muc === 1 ? 'do' : 'cam') + '"><b>' + (g.muc === 1 ? 'Chưa tốt' : 'Ổn') + ' | ' + esc(g.cn) + ' | ' + esc(g.phong) + '</b>' +
        (g.ly.length || g.ghi ? '<span>' + g.ly.map(esc).concat(g.ghi ? ['“' + esc(g.ghi) + '”'] : []).join('<br>') + '</span>' : '') +
        '<span class="nho">Chụp ' + esc(g.luc.slice(11, 16)) + ' ' + dmy(g.luc) + (g.nv.length ? ' | Trong ca: ' + esc(g.nv.join(', ')) : '') + '</span></div>' }).join('') + '</div>' + (b.gop.on + b.gop.chua > b.gop.ds.length ? '<p class="nho">Còn ' + (b.gop.on + b.gop.chua - b.gop.ds.length) + ' góp ý nữa, xem ở Booth.</p>' : '') : b.gop.n ? '<p class="nho">Không có góp ý Ổn hay Chưa tốt.</p>' : '') +
    (b.gop.n && b.ngay === new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10) ? '<div class="vpNut" style="margin-top:12px"><button class="n" onclick="location.href=\'/booth/#gy-qua\'">Xem ở Booth</button></div>' : '') + '</div>';
  // 30/12 (Hào): sáng thứ Hai có thêm xếp ca dồn theo quản lý (máy chủ src/ca-don.js), ngày khác không có mục này
  if (b.don) h += '<div class="the"><h3>Xếp ca dồn</h3><table class="vpBang"><thead><tr><th>Quản lý</th><th class="r">Tuần trước</th><th class="r">4 tuần</th></tr></thead><tbody>' +
    b.don.ql.map(function (q) { return '<tr><td>' + esc(q.ten || 'Chưa có quản lý') + ' <span class="nho">' + esc(q.cn.join(', ')) + '</span></td><td class="r' + (q.n ? ' cam' : '') + '">' + q.n + '</td><td class="r">' + q.n4 + '</td></tr>'; }).join('') + '</tbody></table>' +
    donDs('Tuần này đã xếp, còn sửa được', b.don.nay) + donDs('Tuần trước ' + dmy(b.don.tu) + ' đến ' + dmy(b.don.den), b.don.truoc) + '</div>';
  h += '<div class="the"><h3>Hạn trong 7 ngày</h3>' + ((b.han || []).length ? '<div class="vpDs">' + b.han.map(function (x) { return '<div class="vpViec m-' + (x.con <= 1 ? 'do' : x.con <= 3 ? 'cam' : 'vang') + '"><b>' + esc(x.ten) + '</b><span class="nho">' + (x.con < 0 ? 'Quá hạn ' + -x.con + ' ngày' : x.con === 0 ? 'Hôm nay' : 'Còn ' + x.con + ' ngày') + ' · ' + dmy(x.ngay) + '</span></div>' }).join('') + '</div>' : '<p class="nho">Không có hạn nào.</p>') + '</div>';
  var v = b.vp || {};
  if (b.vp) h += '<div class="the"><h3>Văn phòng</h3><p>' + (v.moi || 0) + ' chứng từ mới hôm qua · ' + (v.can_xem || 0) + ' chờ anh xác nhận' + (v.cho_gui ? ' · ' + v.cho_gui + ' người gửi lạ' : '') + (v.loi ? ' · ' + v.loi + ' đọc lỗi' : '') + '</p><p class="nho">Tiền API agent tháng này: $' + (Number(v.usd) || 0).toFixed(2) + ' / $' + (v.ngan_sach || 10) + '</p></div>';
  h += '<div class="vpNut"><button class="n" onclick="lapBT(this)">Lập lại với số mới nhất</button></div>';
  $('bt').innerHTML = h;
}
function chonBT(d) { BT_NGAY = d; api('btQL', ['', 'vpBanTin', { ngay: d }]).then(function (x) { BT = x; ve(); }, function (e) { bao(e.message); }); }
function lapBT(nut) {
  nut.disabled = true; nut.textContent = 'Đang lập…';
  api('btQL', ['', 'vpBanTin', { lam: true }]).then(function (x) { BT = x; BT_NGAY = ''; ve(); bao('Đã lập bản tin', true); }, function (e) { nut.disabled = false; nut.textContent = 'Lập lại'; bao(e.message); });
}
// ---------- 20/12 thông báo đẩy riêng cho PWA Văn phòng (đăng ký dạng 'vp|email' – tin văn phòng không còn hiện ở app NV) ----------
function b64u(s) { var p = '='.repeat((4 - s.length % 4) % 4), r = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')), a = new Uint8Array(r.length); for (var i = 0; i < r.length; i++) a[i] = r.charCodeAt(i); return a; }
function laApp() { return window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; }
function dayTT() {
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window))
    return /iPhone|iPad/.test(navigator.userAgent) && !laApp() ? ['cai', 'Chưa cài lên màn hình chính'] : ['khong', 'Trình duyệt này không nhận được thông báo'];
  var q = Notification.permission;
  return q === 'granted' ? ['bat', 'Đang bật'] : q === 'denied' ? ['chan', 'Đã chặn'] : ['tat', 'Chưa bật'];
}
function batDay(nut) {
  if (nut) { nut.disabled = true; nut.textContent = 'Đang bật…'; }
  return navigator.serviceWorker.register('sw.js', { scope: '/van-phong/' }).then(function () { return navigator.serviceWorker.ready; }).then(function (reg) {
    return Notification.requestPermission().then(function (q) {
      if (q !== 'granted') throw new Error('Anh chưa cho phép thông báo');
      return api('btQL', ['', 'vpDayKhoa', {}]).then(function (k) {
        return reg.pushManager.getSubscription().then(function (s) { return s || reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64u(k.k) }); });
      }).then(function (s) { var j = s.toJSON(); return api('btQL', ['', 'vpDayDK', { endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth }]); });
    });
  }).then(function () { bao('Đã bật thông báo trên máy này', true); ve(); }, function (e) { bao('Chưa bật được: ' + (e.message || e)); ve(); });
}
function veDay() {
  var t = dayTT(), h = '<div class="the"><h3>Thông báo trên điện thoại</h3><p>Trạng thái: <span class="nhan ' + (t[0] === 'bat' ? 'la' : t[0] === 'tat' ? 'vang' : 'cam') + '">' + t[1] + '</span></p>' +
    '<p class="nho">Nhận: bản tin sáng 08:15, nhắc hạn 07:10, chứng từ cần anh xác nhận, hạn mức API. Đã bật ở đây thì tin văn phòng không gửi về app NV nữa.</p>';
  if (t[0] === 'cai') h += '<p>iPhone: mở trang này bằng Safari, bấm nút Chia sẻ › <b>Thêm vào MH chính</b>, rồi mở từ biểu tượng <b>MRF Văn phòng</b> và bật ở đây.</p>';
  else if (t[0] === 'chan') h += '<p>Anh mở Cài đặt iPhone › Thông báo › MRF Văn phòng để cho phép lại.</p>';
  else if (t[0] !== 'khong') h += '<div class="vpNut"><button class="n' + (t[0] === 'bat' ? '' : ' chinh') + '" onclick="batDay(this)">' + (t[0] === 'bat' ? 'Gửi lại đăng ký' : 'Bật thông báo') + '</button></div>';
  return h + '</div>';
}
if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', function (ev) { var u = ev.data && ev.data.mo; if (u && D) { var t = (u.split('#')[1] || 'hn'); if (t === 'bt') { BT_NGAY = ''; taiLai().then(function () { tab('bt'); }); } else tab(t); } });
// ---------- sửa chứng từ ----------
var CN_DS = ['', 'CN1', 'CN2', 'CN3', 'Công ty'];
function moSua(id) {
  var r = D.ds.filter(function (x) { return x.id === id })[0]; if (!r) return;
  var o = function (k, ten, kieu, rong) { return '<label' + (rong ? ' class="rong"' : '') + '>' + ten + '<input id="s_' + k + '" ' + (kieu ? 'type="' + kieu + '" ' : '') + 'value="' + esc(r[k]) + '"' + (kieu === 'number' ? ' inputmode="numeric"' : '') + '></label>' };
  var c = function (k, ten, ds) { return '<label>' + ten + '<select id="s_' + k + '">' + ds.map(function (v) { return '<option' + (v === r[k] ? ' selected' : '') + '>' + esc(v) + '</option>' }).join('') + '</select></label>' };
  $('suaTam').innerHTML = '<h3>Chứng từ #' + r.id + ' · ' + nhanTT(r.tt) + (r.tin_cay ? ' <span class="nho">tin cậy ' + Math.round(r.tin_cay * 100) + '%' + (r.model ? ' · ' + esc(r.model.replace('claude-', '')) : '') + '</span>' : '') + '</h3>' +
    '<p class="nho">' + esc(r.ten_goc) + ' · ' + esc(r.nguon) + (r.nguon_ct ? ' · ' + esc(r.nguon_ct) : '') + '</p>' +
    '<div class="vpForm">' + o('tieu_de', 'Tiêu đề', '', 1) + c('loai', 'Loại', [''].concat(D.loai)) + o('so_hieu', 'Số hiệu') + o('ben', 'Bên kia') + o('so_tien', 'Số tiền (đ)', 'number') +
    o('ngay_ky', 'Ngày ký', 'date') + o('het_han', 'Hết hạn', 'date') + o('nghia_vu', 'Việc phải làm trước hạn', '', 1) + c('cn', 'Chi nhánh', CN_DS) +
    '<label>Văn phòng<select id="s_vp">' + D.cai.vp.map(function (v) { return '<option value="' + esc(v.k) + '"' + (v.k === r.vp ? ' selected' : '') + '>' + esc(v.ten) + '</option>' }).join('') + '</select></label>' +
    c('thu_muc', 'Thư mục Drive', [''].concat(D.thu_muc)) + o('ten_moi', 'Tên tệp trên Drive', '', 1) + '</div>' +
    (r.ghi_chu ? '<div class="vpGhi">' + esc(r.ghi_chu) + '</div>' : '') +
    (!LA_DH && r.can_soi ? '<div class="vpNut"><button class="n" onclick="boMP(' + r.id + ')">Không phải của Minh Phú</button><span class="nho">' + (r.can_soi === 1 ? 'Tệp có nhắc tới Minh Phú.' : 'Tệp chưa được soi Minh Phú.') + ' Bấm nút thì tài khoản điều hành thấy tệp này khi đã xếp xong.</span></div>' : '') +
    '<div class="vpNut" style="margin-top:14px"><button class="n chinh" onclick="luuSua(' + r.id + ',1)">' + (r.tt === 'xong' ? 'Lưu' : 'Xác nhận') + '</button>' +
    '<button class="n" onclick="moTep(' + r.id + ')">Mở tệp</button>' + (r.drive_id && !/^doi:/.test(r.drive_id) ? '<a class="n" style="display:inline-flex;align-items:center;height:44px;padding:0 16px;border:1px solid var(--vien);border-radius:8px;text-decoration:none" target="_blank" rel="noopener" href="https://drive.google.com/file/d/' + esc(r.drive_id) + '/view">Trên Drive</a>' : '') +
    (r.tt !== 'cho' && !(LA_DH && r.tt === 'xong') ? '<button class="n" onclick="docLai(' + r.id + ')">Đọc lại</button>' : '') + '<button class="n do" onclick="boCT(' + r.id + ', this)">Bỏ</button><button class="n" onclick="dongSua()">Đóng</button></div>';
  $('sua').classList.add('mo');
}
function dongSua() { $('sua').classList.remove('mo'); }
function luuSua(id, xn) {
  var a = { id: id, xac_nhan: !!xn };
  ['tieu_de', 'loai', 'so_hieu', 'ben', 'so_tien', 'ngay_ky', 'het_han', 'nghia_vu', 'cn', 'vp', 'thu_muc', 'ten_moi'].forEach(function (k) { a[k] = $('s_' + k).value; });
  return goi('vpSua', a).then(function () { dongSua(); bao('Đã lưu', true); ve(); }, function (e) { bao(e.message); });
}
function boMP(id) { return goi('vpSua', { id: id, bo_mp: 1 }).then(function () { dongSua(); bao('Đã bỏ dấu Minh Phú', true); ve(); }, function (e) { bao(e.message); }); }
function moTep(id) { mayChu().then(function (u) { window.open(new URL(u).origin + '/vp/tep/' + id, '_blank', 'noopener'); }); }
function docLai(id) { return goi('vpDocLai', { id: id }).then(function () { dongSua(); bao('Đã đưa vào hàng chờ đọc lại', true); ve(); }, function (e) { bao(e.message); }); }
var HAI = {};
function boCT(id, nut) {   // bấm 2 lần để bỏ (không dùng confirm)
  if (nut && !HAI[id]) { HAI[id] = 1; nut.textContent = 'Bấm lần nữa để bỏ'; setTimeout(function () { HAI[id] = 0; if (nut.isConnected) nut.textContent = 'Bỏ'; }, 3000); return; }
  HAI[id] = 0; return goi('vpBo', { id: id }).then(function () { dongSua(); bao('Đã bỏ', true); ve(); }, function (e) { bao(e.message); });
}
function duyetGui(e, nguoi) { var s = $('vpg_' + (nguoi || e)); return goi('vpGui', { email: e, vp: s ? s.value : 'mirafilm' }).then(function () { bao('Đã duyệt ' + e + '. Thư đang giữ vào hàng đọc', true); ve(); }, function (x) { bao(x.message); }); }
function boHet(e) {
  var ds = D.ds.filter(function (r) { return r.tt === 'cho_gui' && (r.nguon_ct || '').indexOf(e + ' ') === 0 });
  return ds.reduce(function (p, r) { return p.then(function () { return goi('vpBo', { id: r.id }) }) }, Promise.resolve()).then(function () { bao('Đã bỏ ' + ds.length + ' tệp', true); ve(); }, function (x) { bao(x.message); });
}
function themGui() { var e = $('ngMoi').value.trim(); if (!e) return; return goi('vpGui', { email: e, vp: $('ngVp').value }).then(function () { bao('Đã thêm', true); ve(); }, function (x) { bao(x.message); }); }
function boGui(e) { return goi('vpGui', { email: e, duyet: false }).then(function () { bao('Đã bỏ ' + e, true); ve(); }, function (x) { bao(x.message); }); }
function themDC() { var e = $('dcMoi').value.trim(); if (!e) return; var d = Object.assign({}, D.cai.dia_chi); d[e.toLowerCase()] = $('dcVp').value; return goi('vpCai', { dia_chi: d }).then(function () { bao('Đã thêm', true); ve(); }, function (x) { bao(x.message); }); }
function boDC(k) { var d = Object.assign({}, D.cai.dia_chi); delete d[k]; return goi('vpCai', { dia_chi: d }).then(function () { ve(); }, function (x) { bao(x.message); }); }
document.addEventListener('keydown', function (e) { if (e.key === 'Escape') dongSua(); });
// tự vào lại khi đã đăng nhập ở /booth hoặc lần trước (cookie 12 giờ)
(function () {
  var co = ''; try { co = localStorage.getItem('mfbooth_vao') } catch (e) { }
  if (window.VP_MAU) { D = window.VP_MAU; moVo({ vai: 'admin', ten: 'Hào', email: 'admin@mirafilm.vn' }); return; }
  if (!co) return;
  $('dnMo').hidden = false; $('dnForm').hidden = true;
  api('btQL', ['', 'vao', {}]).then(moVo, function () { $('dnMo').hidden = true; $('dnForm').hidden = false; });
})();
if ('serviceWorker' in navigator && location.hostname === 'mirafilm.vn') navigator.serviceWorker.register('sw.js', { scope: '/van-phong/' }).catch(function () { });   // 20/12: giữ đăng ký thông báo
