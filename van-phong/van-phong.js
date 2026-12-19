/* global veBan, veCanh, NV_TEN */
// 19/12 (Hào: "giao diện văn phòng tách bạch khỏi /booth, vì còn HCNS, Minh Phú, pháp lý, hợp đồng") – trang mirafilm.vn/van-phong/.
// Chỉ admin. Cùng phiên đăng nhập với /booth (cookie httpOnly của api.mirafilm.vn), cùng máy chủ: btQL vpDS / vpSua / vpBo / vpDocLai / vpGui / vpCai.
// Sổ chứng từ do thư ký (Claude Haiku → Sonnet) điền từ mail chungtu@mirafilm.vn và Drive "00. Hộp nhận"; anh chỉ xác nhận dòng không chắc.
var EXEC_GS = 'https://script.google.com/macros/s/AKfycbwlFXcjLfOWkJnCVFGAfjIC0S4kvj90G1Ccx32zXA0B_UViWO_xqvpFQU_FyQSAQokzHg/exec', MC = null;
function mayChu() { return MC || (MC = fetch('/cau-hinh/mirafilm.json', { cache: 'no-cache' }).then(function (r) { return r.json() }).then(function (c) { return (c.may_chu_booth || EXEC_GS) + '?api=1' }, function () { return EXEC_GS + '?api=1' })); }
function $(i) { return document.getElementById(i) }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] }) }
function tien(n) { return (Number(n) || 0).toLocaleString('vi-VN') + 'đ' }
function ngayVN(s) { return s ? s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4) : '' }
function bao(t, ok) { if (window.MF_NUT) window.MF_NUT.bao(t, ok); else $('bao').textContent = t || ''; }
function api(fn, args) {
  return mayChu().then(function (u) { return fetch(u, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ fn: fn, args: args, kieu: 'cookie' }), credentials: 'include', redirect: 'follow' }) })
    .then(function (r) { return r.json() }).then(function (j) { if (!j.ok) throw new Error(j.err || 'Lỗi'); return j.d; });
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
  api('btDN', [e, m]).then(function (d) { try { localStorage.setItem('mfbooth_vao', '1') } catch (x) { } $('dnMk').value = ''; moVo(d); }, function (x) { $('baoDN').textContent = x.message; }).then(function () { $('dnNut').disabled = false; });
}
$('dnMk').addEventListener('keydown', function (e) { if (e.key === 'Enter') vao(); });
$('dnEmail').addEventListener('keydown', function (e) { if (e.key === 'Enter') $('dnMk').focus(); });
function ra(chuDong) {
  if (chuDong) api('btThoat', ['']).catch(function () { });
  try { localStorage.removeItem('mfbooth_vao') } catch (e) { }
  D = null; document.body.classList.add('khoa'); $('vo').style.display = 'none'; $('dangNhap').style.display = ''; $('nav').innerHTML = $('navDuoi').innerHTML = '';
}
var TABS = [['hn', 'Văn phòng', '<path d="M4 21V5l8-3 8 3v16"/><path d="M9 21v-4h6v4M8 8h2M14 8h2M8 12h2M14 12h2"/>'], ['so', 'Sổ', '<path d="M5 4h11l3 3v13H5z"/><path d="M9 9h6M9 13h6M9 17h4"/>'],
  ['hop', 'Hộp nhận', '<path d="M3 13l3-8h12l3 8v6H3z"/><path d="M3 13h5l1 3h6l1-3h5"/>'], ['han', 'Hạn & lịch', '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>'],
  ['cai', 'Cài đặt', '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>']];
function moVo(d) {
  if (d.vai !== 'admin') { api('btThoat', ['']).catch(function () { }); ra(); $('baoDN').textContent = 'Trang Văn phòng chỉ dành cho quản trị. Quản lý dùng /booth'; return; }
  document.body.classList.remove('khoa'); $('dangNhap').style.display = 'none'; $('vo').style.display = '';
  $('toiEmail').innerHTML = '<b>' + esc(d.ten || d.email) + '</b>';
  $('nav').innerHTML = TABS.map(function (t) { return '<button data-tab="' + t[0] + '" onclick="tab(\'' + t[0] + '\')">' + t[1] + '</button>' }).join('');
  $('navDuoi').innerHTML = TABS.map(function (t) { return '<button data-tab="' + t[0] + '" data-nut="tu-do" onclick="tab(\'' + t[0] + '\')"><span class="ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + t[2] + '</svg></span>' + t[1] + '</button>' }).join('');
  var mo = location.hash.slice(1); if (mo === 'hd') mo = 'phong:vh';   // chuông "Câu hỏi NV chờ anh duyệt"
  TAB = TABS.some(function (t) { return t[0] === mo }) || /^phong:[a-z]+$/.test(mo) ? mo : 'hn';
  taiLai();
}
var HDQ = null;   // 20/12 Hỏi Sổ tay: câu hỏi NV chờ anh (btQL hdCho)
var VG = null;   // Việc gấp toàn hệ thống (btQL viecGap) – chia về phòng ban
function taiLai() {
  bao('Đang tải…');
  var vg = window.VP_MAU ? Promise.resolve(window.VP_VG || { ds: [] }) : api('btQL', ['', 'viecGap', {}]).catch(function () { return { ds: [] } });
  var hd = window.VP_MAU ? Promise.resolve(window.VP_HD || null) : api('btQL', ['', 'hdCho', {}]).catch(function () { return null });
  return Promise.all([goi('vpDS', {}), vg, hd]).then(function (k) { VG = k[1]; HDQ = k[2]; bao(''); ve(); }, function (e) { bao(e.message); });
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
  $('vpChon').innerHTML = '<option value="tat_ca">Cả 2 văn phòng</option>' + D.cai.vp.map(function (v) { return '<option value="' + esc(v.k) + '"' + (VP === v.k ? ' selected' : '') + '>' + esc(v.ten) + '</option>' }).join('');
  if (VP !== 'tat_ca' && !D.cai.vp.some(function (v) { return v.k === VP })) VP = 'tat_ca';
  var tb = TAB.split(':')[0];
  TABS.concat([['phong']]).forEach(function (t) { $(t[0]).hidden = t[0] !== tb });
  [].forEach.call(document.querySelectorAll('[data-tab]'), function (b) { b.classList.toggle('on', b.getAttribute('data-tab') === (tb === 'phong' ? 'hn' : tb)) });
  ({ hn: veHn, so: veSo, hop: veHop, han: veHan, cai: veCai, phong: vePhong })[tb]();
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
  ['kt', 'Kế toán – Thuế', 'Hoá đơn, VAT, quyết toán', 'kt', ['Hoá đơn'], ''],
  ['tc', 'Tài chính', 'Dòng tiền, hoà vốn ca', '', [], '/booth/#hvc'],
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
    ((HDQ && HDQ.cho) || []).forEach(function (r) { them('vang', 'Câu hỏi NV: ' + r.hoi, (r.ten || '') + ' · ' + (r.cn || '') + (r.giong ? ' · ' + (r.giong + 1) + ' người hỏi' : ''), 'phong:vh'); });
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
  if (p[0] === 'vh') ((HDQ && HDQ.cho) || []).forEach(function (r) { them('vang', 'Câu hỏi NV: ' + r.hoi, (r.ten || '') + ' · ' + (r.cn || ''), ''); });
  if (p[0] === 'kt') han.filter(function (x) { return x.co_dinh }).forEach(function (x) { them(x.con <= 1 ? 'do' : x.con <= 7 ? 'cam' : 'vang', x.ten + ' (' + (x.con === 0 ? 'hôm nay' : 'còn ' + x.con + ' ngày') + ')', 'Lịch cố định', 'han'); });
  ((VG && VG.ds) || []).forEach(function (x) { if (p[4].indexOf(x.nhom) >= 0) them(x.muc, x.tieu, x.lam, p[5] || ''); });
  return v.sort(function (a, b) { return MUC[a.muc] - MUC[b.muc] });
}
function veHn() {
  var h = '<div class="vpDau"><h2>Văn phòng</h2><span class="nho">' + (VP === 'tat_ca' ? 'Mirafilm + Minh Phú' : esc(vpTen(VP))) + '</span></div>';
  if (!D.co_khoa) h += '<div class="the vpNhac">Thư ký chưa chạy: máy chủ chưa có khoá Claude API. Chứng từ vẫn được nhận, chờ đọc.</div>';
  var tong = { do: 0, cam: 0, vang: 0 };
  var o = PHONG.map(function (p) {
    var v = viecPhong(p), mau = v.length ? v[0].muc : 'xanh', mo = v.filter(function (x) { return x.muc !== 'xanh' });
    mo.forEach(function (x) { tong[x.muc]++; });
    var sap = !p[3] && !p[4].length && !p[5] && p[0] !== 'gd' && p[0] !== 'lt', chiLink = !p[3] && !p[4].length && p[5];
    var tom = sap ? 'Sắp có' : chiLink && !v.length ? esc(p[2]) : mo.length ? '<b>' + esc(mo[0].tieu) + '</b>' + (mo.length > 1 ? ' và ' + (mo.length - 1) + ' việc nữa' : '') : (v.length ? esc(v[0].tieu) : 'Ổn, không có việc chờ');
    var cho = '<span class="vpCho k-' + kieuHinh() + (sap ? ' vpTrong' : '') + '">' + hinhPhong(p[0]) + (mo.length ? '<b class="vpBong">' + mo.length + '</b>' : '') + (sap ? '<span class="vpBien">Sắp có</span>' : '') + '</span>';
    var ten = '<span class="vpTen">' + esc(p[1]) + '</span>';
    return '<button class="vpPhong p-' + p[0] + ' m-' + (sap ? 'sap' : mau) + (mo.length ? ' dangLam' : '') + '" data-p="' + p[0] + '" onclick="tab(\'phong:' + p[0] + '\')" aria-label="' + esc(p[1] + (mo.length ? ', ' + mo.length + ' việc' : '')) + '">' +
      (p[0] === 'lt' ? cho + '<span class="vpCo">' + ten + '<span class="vpTom">' + tom + '</span></span><i class="vpCua" aria-hidden="true"></i>' : ten + cho + '<span class="vpTom">' + tom + '</span>') + '</button>';
  });
  h += '<div class="vpTong">' + (tong.do ? '<span class="nhan do">' + tong.do + ' đang vướng</span>' : '') + (tong.cam ? '<span class="nhan cam">' + tong.cam + ' trong tuần</span>' : '') + (tong.vang ? '<span class="nhan vang">' + tong.vang + ' cần xem</span>' : '') + (!tong.do && !tong.cam && !tong.vang ? '<span class="nhan la">Mọi phòng đều ổn</span>' : '') + '</div>';
  h += '<div class="vpMatBang k-' + kieuHinh() + '" id="matBang">' + o.join('') + '</div>';
  var xm = theoVP(D.ds).filter(function (r) { return r.tt === 'xac_minh' });
  xm.forEach(function (r) { var m = /(\d{6,12})/.exec(r.ghi_chu || ''); h += '<div class="the"><h3>Gmail xác minh chuyển tiếp</h3>' + (m ? '<div class="vpMa">' + esc(m[1]) + '</div><p class="nho">Dán mã này vào Gmail › Cài đặt › Chuyển tiếp, rồi bấm Đã xong.</p>' : '<div class="vpGhi">' + esc(r.ghi_chu) + '</div>') + '<div class="vpNut"><button class="n" onclick="boCT(' + r.id + ')">Đã xong</button></div></div>'; });
  h += '<div class="the"><h3>Agent làm gì gần đây</h3><table class="vpNk"><tbody>' + ((D.nk || []).slice(0, 8).map(function (x) {
    var t = new Date(x.luc * 1000 + 7 * 3600e3).toISOString(); return '<tr><td>' + t.slice(11, 16) + ' ' + t.slice(8, 10) + '/' + t.slice(5, 7) + '</td><td>' + esc(x.agent === 'thu_ky' ? 'Thư ký' : x.agent === 'so_tay' ? 'Sổ tay' : 'Lễ tân') + '</td><td>' + esc(x.viec) + ' · ' + esc(x.kq) + '</td></tr>' }).join('') || '<tr><td class="nho">Chưa có</td></tr>') + '</tbody></table></div>';
  $('hn').innerHTML = h;
  giayBay();
}
// Lễ tân đưa giấy: chứng từ mới xếp xong (24 giờ qua, chưa xem) bay từ bàn Lễ tân tới bàn phòng nhận. Chỉ chạy 1 lần mỗi tệp.
// 19/12: 2 kiểu hình phòng – 'phang' (mặc định: nội thất, đồ vật riêng, dễ phân biệt từ xa) hoặc 'pixel'. Lưu trên máy (Cài đặt).
function kieuHinh() { return localStorage.getItem('vpKieu') === 'pixel' ? 'pixel' : 'phang'; }
function hinhPhong(ma) { return kieuHinh() === 'pixel' ? veBan(ma) : veCanh(ma); }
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
  var p = PHONG.filter(function (x) { return x[0] === TAB.split(':')[1] })[0] || PHONG[0], v = viecPhong(p);
  var h = '<button class="link vpLui" onclick="tab(\'hn\')">‹ Sơ đồ văn phòng</button><div class="vpDau' + (v.some(function (x) { return x.muc !== 'xanh' }) ? ' dangLam' : '') + '"><span class="vpCho k-' + kieuHinh() + '">' + hinhPhong(p[0]) + '</span><div><h2>' + esc(p[1]) + '</h2><div class="vpVai">' + esc(NV_TEN[p[0]].ten) + ' · ' + esc(NV_TEN[p[0]].viec) + '</div></div></div>';
  h += '<div class="the"><h3>Việc đang mở</h3>' + (v.length ? '<div class="vpDs">' + v.map(function (x) {
    var mo = /^sua:/.test(x.mo) ? 'moSua(' + x.mo.slice(4) + ')' : /^\//.test(x.mo) ? 'location.href=\'' + x.mo + '\'' : x.mo ? 'tab(\'' + x.mo + '\')' : '';
    return '<button class="vpDong"' + (mo ? ' onclick="' + mo + '"' : ' style="cursor:default"') + '><div><div class="t">' + esc(x.tieu) + '</div><div class="p">' + esc(x.nd) + '</div></div><div class="r"><span class="nhan ' + ({ do: 'do', cam: 'cam', vang: 'vang', xanh: 'la' })[x.muc] + '">' + ({ do: 'Vướng', cam: 'Trong tuần', vang: 'Cần xem', xanh: 'Ổn' })[x.muc] + '</span></div></button>' }).join('') + '</div>' : '<p class="nho">Không có việc nào đang mở.</p>') + '</div>';
  if (p[0] === 'vh') h += veHDQ();
  if (p[3]) { var ds = theoVP(D.ds).filter(function (r) { return mangCua(r) === p[3] && r.tt !== 'bo' }); h += '<div class="the"><h3>Chứng từ (' + ds.length + ')</h3>' + (ds.length ? '<div class="vpDs">' + ds.slice(0, 30).map(dong).join('') + '</div>' : '<p class="nho">Chưa có. Gửi về chungtu@mirafilm.vn hoặc Drive 00. Hộp nhận.</p>') + '</div>'; }
  if (p[0] === 'kt') h += '<div class="the"><h3>EasyBooks</h3><p class="nho">Sắp nối: đối chiếu báo cáo tài chính trên EasyBooks với số nội bộ (doanh thu Chốt ca, Sổ thu chi). Chờ anh gửi hướng dẫn tích hợp.</p></div>';
  if (p[5]) h += '<p><a href="' + p[5] + '">Mở phần chi tiết trên /booth ›</a></p>';
  if (!p[3] && !p[4].length && !p[5] && p[0] !== 'gd' && p[0] !== 'lt') h += '<p class="nho">Phòng này chưa nối dữ liệu. Sẽ thêm ở các giai đoạn sau.</p>';
  $('phong').innerHTML = h;
}
// ---------- 20/12 Hỏi Sổ tay: câu hỏi nhân viên chờ anh (chỉ anh trả lời câu mới) ----------
var HD_CHON = {};
function gio(luc) { var t = new Date(luc * 1000 + 7 * 3600e3).toISOString(); return t.slice(11, 16) + ' ' + t.slice(8, 10) + '/' + t.slice(5, 7); }
function veHDQ() {
  if (!HDQ) return '<div class="the"><h3>Câu hỏi nhân viên</h3><p class="nho">Chưa tải được.</p></div>';
  var t = HDQ.tuan || {}, h = '<div class="the" id="hd"><h3>Câu hỏi nhân viên' + (HDQ.cho.length ? ' <span class="nhan vang">' + HDQ.cho.length + ' chờ anh</span>' : '') + '</h3>' +
    '<p class="nho">7 ngày qua: trợ lý tự trả lời ' + ((t.co || 0) + (t.ngoai || 0)) + ' câu, ' + (t.gap || 0) + ' câu gấp, ' + (t.chua || 0) + ' câu gửi anh.</p>';
  if (!HDQ.cho.length) h += '<p class="nho">Không có câu nào chờ anh.</p>';
  HDQ.cho.forEach(function (r) {
    var dx = r.de_xuat || {}, pa = dx.phuong_an || [], chon = HD_CHON[r.id] != null ? HD_CHON[r.id] : pa.length ? (dx.goi_y || 0) : -1;
    h += '<div class="hdThe"><div class="nho">' + esc([r.ten, r.cn, gio(r.luc)].filter(Boolean).join(' · ')) + (r.giong ? ' · <b>' + (r.giong + 1) + ' người hỏi giống</b>' : '') + '</div>' +
      '<div class="hdHoi">"' + esc(r.hoi) + '"</div>';
    if (r.danh_gia === 'sai') h += '<div class="vpGhi">Trợ lý đã trả lời, nhân viên bấm Chưa đúng: ' + esc(r.tra_loi) + '</div>';
    if (pa.length) {
      h += '<h4>Đề xuất của trợ lý</h4>' + (dx.tom_tat ? '<p class="nho">' + esc(dx.tom_tat) + (dx.dang_co ? ' Đang có: ' + esc(dx.dang_co) : '') + '</p>' : '');
      h += pa.map(function (x, i) {
        return '<label class="hdPa' + (i === chon ? ' on' : '') + '"><input type="radio" name="hdp' + r.id + '"' + (i === chon ? ' checked' : '') + ' onchange="chonPA(' + r.id + ',' + i + ')"><span><b>' + esc(x.ten) + (i === dx.goi_y ? ' <span class="nhan vang">gợi ý</span>' : '') + '</b>' +
          '<span class="nho">' + esc(x.tra_loi) + '</span>' + (x.thay_doi ? '<code>' + esc(x.thay_doi) + '</code>' : '') + (x.ly_do ? '<span class="nho">' + esc(x.ly_do) + '</span>' : '') + '</span></label>';
      }).join('') + '<label class="hdPa' + (chon === -1 ? ' on' : '') + '"><input type="radio" name="hdp' + r.id + '"' + (chon === -1 ? ' checked' : '') + ' onchange="chonPA(' + r.id + ',-1)"><span><b>Anh tự trả lời</b><span class="nho">Gõ câu trả lời bên dưới.</span></span></label>';
    } else h += '<p class="nho">Trợ lý đang soạn đề xuất (tối đa 5 phút). Anh có thể trả lời luôn.</p>';
    var tl = chon >= 0 && pa[chon] ? pa[chon].tra_loi : '';
    h += '<label class="hdLb">Câu gửi nhân viên<textarea id="hdTl' + r.id + '" rows="3">' + esc(tl) + '</textarea></label>' +
      '<label class="hdLb">Câu hỏi trong mục Hỏi đáp<input id="hdCg' + r.id + '" value="' + esc(dx.cau_gon || r.hoi) + '"></label>' +
      '<label class="hdChk"><input type="checkbox" id="hdFq' + r.id + '" checked> Thêm vào Hỏi đáp để trợ lý trả lời lần sau</label>' +
      (chon >= 0 && pa[chon] && pa[chon].thay_doi && /mirafilm\.json/.test(pa[chon].thay_doi) ? '<p class="nho">Phương án này đổi quy tắc trong mirafilm.json: sau khi duyệt, nhắn Claude "OK triển khai" để sửa cấu hình.</p>' : '') +
      '<div class="vpNut"><button class="n chinh" onclick="duyetHD(' + r.id + ', this)">Duyệt và gửi</button><button class="n do" onclick="boHD(' + r.id + ', this)">Đóng câu</button></div></div>';
  });
  h += '</div>';
  if (HDQ.faq.length) h += '<div class="the"><h3>Hỏi đáp đã duyệt (' + HDQ.faq.length + ')</h3><div class="vpDs">' + HDQ.faq.map(function (f) {
    return '<div class="vpDong" style="cursor:default"><div><div class="t">' + esc(f.hoi) + '</div><div class="p">' + esc(f.tra) + '</div></div><div class="r"><button class="n" onclick="boFaq(' + f.id + ', this)">Bỏ</button></div></div>' }).join('') + '</div></div>';
  return h;
}
function chonPA(id, i) {
  HD_CHON[id] = i; var r = HDQ.cho.filter(function (x) { return x.id === id })[0], pa = (r && r.de_xuat && r.de_xuat.phuong_an) || [];
  var t = $('hdTl' + id), cg = $('hdCg' + id), giu = t ? t.value : '';
  vePhong(); t = $('hdTl' + id); if (t) t.value = i >= 0 && pa[i] ? pa[i].tra_loi : giu; if (cg) $('hdCg' + id).value = cg.value; if (i < 0 && t) t.focus();
}
function goiHD(lenh, a) { return api('btQL', ['', lenh, a]).then(function (d) { HDQ = d; ve(); return d; }); }
function duyetHD(id, nut) {
  var tl = $('hdTl' + id).value.trim(); if (tl.length < 2) { bao('Gõ câu trả lời trước khi duyệt'); $('hdTl' + id).focus(); return; }
  nut.disabled = true;
  return goiHD('hdDuyet', { id: id, tra_loi: tl, cau_gon: $('hdCg' + id).value.trim(), faq: $('hdFq' + id).checked }).then(function () { bao('Đã gửi câu trả lời cho nhân viên', true); }, function (e) { nut.disabled = false; bao(e.message); });
}
var HAI_HD = {};
function boHD(id, nut) {
  if (!HAI_HD[id]) { HAI_HD[id] = 1; nut.textContent = 'Bấm lần nữa để đóng'; setTimeout(function () { HAI_HD[id] = 0; if (nut.isConnected) nut.textContent = 'Đóng câu'; }, 3000); return; }
  HAI_HD[id] = 0; return goiHD('hdBo', { id: id, ly_do: 'Câu này không cần trả lời thêm.' }).then(function () { bao('Đã đóng câu hỏi', true); }, function (e) { bao(e.message); });
}
function boFaq(id, nut) {
  if (!HAI_HD['f' + id]) { HAI_HD['f' + id] = 1; nut.textContent = 'Bấm lần nữa'; setTimeout(function () { HAI_HD['f' + id] = 0; if (nut.isConnected) nut.textContent = 'Bỏ'; }, 3000); return; }
  return goiHD('hdFaq', { id: id, faq: false }).then(function () { bao('Đã bỏ khỏi Hỏi đáp', true); }, function (e) { bao(e.message); });
}
function dongHan(x) {
  var r = x.id.indexOf('ct') === 0 ? +x.id.slice(2) : 0;
  return '<button class="vpDong"' + (r ? ' onclick="moSua(' + r + ')"' : ' style="cursor:default"') + '><div><div class="t">' + esc(x.ten) + '</div><div class="p">' + esc(x.nghia_vu || (x.co_dinh ? 'Lịch cố định' : '')) + (x.vp && x.vp !== 'mirafilm' ? ' | ' + esc(vpTen(x.vp)) : '') + '</div></div><div class="r">' + hanChu(x.ngay) + '</div></button>';
}
function veSo() {
  var ds = theoVP(D.ds).filter(function (r) { return r.tt !== 'xac_minh' && r.tt !== 'cho_gui' && (MANG === 'tat_ca' || mangCua(r) === MANG) && (LOC_TT === 'tat_ca' || r.tt === LOC_TT) &&
    (!TIM || [r.tieu_de, r.ben, r.so_hieu, r.ten_goc, r.loai].join(' ').toLowerCase().indexOf(TIM.toLowerCase()) >= 0) });
  $('so').innerHTML = '<h2>Sổ chứng từ</h2><div class="chip">' + MANG_DS.map(function (m) { return '<button class="' + (MANG === m[0] ? 'on' : '') + '" onclick="MANG=\'' + m[0] + '\';veSo()">' + m[1] + '</button>' }).join('') + '</div>' +
    '<div class="vpLoc"><input id="vpTim" type="search" placeholder="Tìm tên, bên kia, số hiệu" value="' + esc(TIM) + '" oninput="TIM=this.value;clearTimeout(window.T_T);window.T_T=setTimeout(veSoGiu,250)"><select onchange="LOC_TT=this.value;veSo()">' +
    [['tat_ca', 'Mọi trạng thái'], ['can_xem', 'Cần anh xem'], ['xong', 'Đã xếp'], ['cho', 'Đang chờ đọc'], ['loi', 'Đọc lỗi'], ['bo', 'Đã bỏ']].map(function (o) { return '<option value="' + o[0] + '"' + (LOC_TT === o[0] ? ' selected' : '') + '>' + o[1] + '</option>' }).join('') + '</select></div>' +
    (ds.length ? '<div class="vpDs">' + ds.map(dong).join('') + '</div>' : '<p class="nho">Chưa có chứng từ nào ở mục này.</p>');
}
function veSoGiu() { var c = $('vpTim'), p = c ? c.selectionStart : 0; veSo(); c = $('vpTim'); if (c) { c.focus(); c.setSelectionRange(p, p); } }
function veHop() {
  var ds = theoVP(D.ds), la = {}, h = '<h2>Hộp nhận</h2>';
  ds.filter(function (r) { return r.tt === 'cho_gui' }).forEach(function (r) { var e = /^([^ ]+@[^ ]+)/.exec(r.nguon_ct || ''); e = e ? e[1] : '?'; (la[e] = la[e] || []).push(r); });
  var ks = Object.keys(la);
  h += '<div class="the"><h3>Người gửi lạ</h3>' + (ks.length ? ks.map(function (e) {
    var dom = '@' + e.split('@')[1];
    return '<div style="margin-bottom:14px"><b>' + esc(e) + '</b> <span class="nho">' + la[e].length + ' tệp: ' + esc(la[e].map(function (r) { return r.ten_goc }).join(', ')) + '</span>' +
      '<div class="vpNut" style="margin-top:8px"><select id="vpg_' + esc(e) + '">' + D.cai.vp.map(function (v) { return '<option value="' + esc(v.k) + '">' + esc(v.ten) + '</option>' }).join('') + '</select>' +
      '<button class="n chinh" onclick="duyetGui(\'' + esc(e) + '\')">Duyệt người này</button><button class="n" onclick="duyetGui(\'' + esc(dom) + '\',\'' + esc(e) + '\')">Duyệt cả ' + esc(dom) + '</button>' +
      '<button class="n do" onclick="boHet(\'' + esc(e) + '\')">Bỏ</button></div></div>' }).join('') : '<p class="nho">Không có thư nào đang giữ.</p>') + '</div>';
  var cho = ds.filter(function (r) { return r.tt === 'cho' });
  h += '<div class="the"><h3>Đang chờ thư ký đọc (' + cho.length + ')</h3>' + (cho.length ? '<div class="vpDs">' + cho.map(dong).join('') + '</div>' : '<p class="nho">Thư ký đọc mỗi 5 phút.</p>') + '</div>';
  h += '<div class="the"><h3>Gửi chứng từ vào đâu</h3><p>1. Gửi hoặc chuyển tiếp mail kèm PDF/ảnh tới <b>chungtu@mirafilm.vn</b>' + (Object.keys(D.cai.dia_chi || {}).length ? ' (hoặc ' + Object.keys(D.cai.dia_chi).map(esc).join(', ') + ')' : '') + '.</p><p>2. Thả tệp vào Drive "Chứng từ Mirafilm › 00. Hộp nhận" (Minh Phú: thư mục con "Minh Phú"). Apps Script lấy 15 phút/lần.</p><p class="nho">Mỗi tệp chỉ nhận 1 lần (so mã băm). Giấy tờ nhân sự không gửi cho model, anh tự điền.</p></div>';
  $('hop').innerHTML = h;
}
function veHan() {
  var han = theoVP(D.han);
  $('han').innerHTML = '<h2>Hạn & lịch</h2><p class="nho">Email + chuông lúc 7:10 khi còn 30, 7, 1 ngày và ngày hết hạn; quá hạn nhắc mỗi tuần.</p>' + (han.length ? '<div class="vpDs">' + han.map(dongHan).join('') + '</div>' : '<p class="nho">Không có hạn nào trong 30 ngày tới.</p>');
}
function veCai() {
  var c = D.cai, h = '<h2>Cài đặt</h2>';
  h += '<div class="the"><h3>Kiểu hình phòng ban</h3><div class="chip">' + [['phang', 'Minh hoạ phẳng'], ['pixel', 'Pixel']].map(function (k) { return '<button class="' + (kieuHinh() === k[0] ? 'on' : '') + '" onclick="doiKieu(\'' + k[0] + '\')">' + k[1] + '</button>' }).join('') + '</div><p class="nho">Chỉ đổi trên máy này.</p></div>';
  h += '<div class="the"><h3>Thư ký chứng từ</h3><p>Khoá Claude API: ' + (D.co_khoa ? '<span class="nhan la">Đã có</span>' : '<span class="nhan do">Chưa có</span> <span class="nho">anh tự nhập bí mật ANTHROPIC_API_KEY trong Cloudflare › mirafilm-api</span>') + '</p>' +
    '<p>Đọc lần đầu: <b>' + esc(D.model.re) + '</b>, không chắc (dưới ' + Math.round(D.model.tin_cay * 100) + '%) thì <b>' + esc(D.model.kho) + '</b>.</p><p>Tháng này đã dùng <b>$' + (D.usd || 0).toFixed(2) + '</b> / hạn mức $' + D.ngan_sach + '. Tới hạn mức thì thư ký tự dừng tới đầu tháng sau.</p></div>';
  h += '<div class="the"><h3>Người gửi được tin</h3>' + (c.nguoi_gui.length ? '<table><tbody>' + c.nguoi_gui.map(function (x) { return '<tr><td>' + esc(x.email) + '</td><td>' + esc(vpTen(x.vp)) + '</td><td class="r"><button class="n do" onclick="boGui(\'' + esc(x.email) + '\')">Bỏ</button></td></tr>' }).join('') + '</tbody></table>' : '<p class="nho">Chưa có. Thư từ người lạ được giữ lại chờ anh duyệt ở Hộp nhận.</p>') +
    '<div class="hang" style="margin-top:12px"><input id="ngMoi" type="email" placeholder="email hoặc @ten-mien.vn" style="flex:1;min-width:0;font-size:16px"><select id="ngVp">' + c.vp.map(function (v) { return '<option value="' + esc(v.k) + '">' + esc(v.ten) + '</option>' }).join('') + '</select><button class="n chinh" onclick="themGui()">Thêm</button></div></div>';
  var dc = c.dia_chi || {};
  h += '<div class="the"><h3>Địa chỉ nhận riêng</h3><p class="nho">Mail tới địa chỉ này vào thẳng văn phòng tương ứng (cần thêm địa chỉ đó trong Cloudflare Email Routing).</p><table><tbody>' + Object.keys(dc).map(function (k) { return '<tr><td>' + esc(k) + '</td><td>' + esc(vpTen(dc[k])) + '</td><td class="r"><button class="n do" onclick="boDC(\'' + esc(k) + '\')">Bỏ</button></td></tr>' }).join('') + '</tbody></table>' +
    '<div class="hang" style="margin-top:12px"><input id="dcMoi" type="email" placeholder="vd minhphu@mirafilm.vn" style="flex:1;min-width:0;font-size:16px"><select id="dcVp">' + c.vp.map(function (v) { return '<option value="' + esc(v.k) + '">' + esc(v.ten) + '</option>' }).join('') + '</select><button class="n chinh" onclick="themDC()">Thêm</button></div></div>';
  $('cai').innerHTML = h;
}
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
    '<div class="vpNut" style="margin-top:14px"><button class="n chinh" onclick="luuSua(' + r.id + ',1)">' + (r.tt === 'xong' ? 'Lưu' : 'Xác nhận') + '</button>' +
    '<button class="n" onclick="moTep(' + r.id + ')">Mở tệp</button>' + (r.drive_id && !/^doi:/.test(r.drive_id) ? '<a class="n" style="display:inline-flex;align-items:center;height:44px;padding:0 16px;border:1px solid var(--vien);border-radius:8px;text-decoration:none" target="_blank" rel="noopener" href="https://drive.google.com/file/d/' + esc(r.drive_id) + '/view">Trên Drive</a>' : '') +
    (r.tt !== 'cho' ? '<button class="n" onclick="docLai(' + r.id + ')">Đọc lại</button>' : '') + '<button class="n do" onclick="boCT(' + r.id + ', this)">Bỏ</button><button class="n" onclick="dongSua()">Đóng</button></div>';
  $('sua').classList.add('mo');
}
function dongSua() { $('sua').classList.remove('mo'); }
function luuSua(id, xn) {
  var a = { id: id, xac_nhan: !!xn };
  ['tieu_de', 'loai', 'so_hieu', 'ben', 'so_tien', 'ngay_ky', 'het_han', 'nghia_vu', 'cn', 'vp', 'thu_muc', 'ten_moi'].forEach(function (k) { a[k] = $('s_' + k).value; });
  return goi('vpSua', a).then(function () { dongSua(); bao('Đã lưu', true); ve(); }, function (e) { bao(e.message); });
}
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
