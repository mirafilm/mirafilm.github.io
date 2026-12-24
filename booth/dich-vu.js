// 23/12 (Hào: tab dài, phải cuộn nhiều; đổi tên Dịch vụ → Hệ thống): 5 mục thu gọn, mỗi mục 1 dòng ghi sẵn chỗ cần xem, bấm mới mở.
//   Điện thoại mở ngay dưới dòng; máy tính danh sách bên trái, nội dung bên phải. Mã tab vẫn là dv. Việc gấp › Mở vào đúng mục (dvMucTu).
// 16/12 /booth › Hệ thống (Hào duyệt đề xuất): giới hạn các dịch vụ đang dùng, trạng thái kết nối, hạn gói/token. Chỉ admin (máy chủ chặn cả lệnh).
// Máy chủ: btQL dv → { luc, loi{cf,gh,gas}, gh_top, chi_so[{k,nhom,ten,dv,kieu,mem,han,dung,pt,du_bao,cham,lich}], noi[{k,ten,tt,nd}], han[{id,ten,ngay,ghi,con,mau}], token{cf,gh} }
//          dvDoc { nguon: cf | gas | gh } (nút Đọc ngay đọc lần lượt từng nguồn để hiện tiến độ, 10 lần/giờ mỗi nguồn) · dvHan { ds } (lưu bảng hạn). Số tự đọc 7h00 + 19h00; cảnh báo email + chuông app admin.
/* global $, esc, goi, bao, dvNenHtml, dvNenTom, dvApp, dvAppTom, DT_HEP */
/* exported veDv, dvDoc, dvThem, dvXoa, dvLuu, DV_SUA, htMo, dvMucTu, htVeDau */
var DV = null;
// 16/12: lượt gọi API Apps Script cũ từ ngoài máy chủ mới (7 ngày). Chỉ còn dkCaToi (trang Đăng ký ca) là bình thường.
function dvApiCu(a) {
  var ham = Object.keys(a.ham || {}).sort(function (x, y) { return a.ham[y] - a.ham[x] }), la = ham.filter(function (f) { return f !== 'dkCaToi' });
  return '<p class="nho dvPhu">API Apps Script cũ (7 ngày, gọi thẳng không qua api.mirafilm.vn): ' + (ham.length ? ham.map(function (f) { return esc(f) + ' ' + dvSo(a.ham[f]) }).join(', ') : 'không có lượt nào') +
    (a.khoa ? '. Đã khoá các lệnh booth.' : la.length ? '. Còn nơi dùng địa chỉ cũ, chưa khoá được.' : '. Có thể khoá: chạy apiCuKhoa() trong Apps Script.') + '</p>';
}
function dvSo(n, dv) {
  if (n == null) return '–';
  var s = n >= 1e9 ? (Math.round(n / 1e8) / 10) + ' tỷ' : n >= 1e6 ? (Math.round(n / 1e5) / 10) + ' triệu' : String(Math.round(n * 10) / 10).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return s.replace(/(\d)\.(\d) (tỷ|triệu)/, '$1,$2 $3').replace(/^(\d+)\.(\d)$/, '$1,$2') + (dv ? ' ' + dv : '');
}
function dvLuc(ms) { var t = new Date(ms + 7 * 3600e3).toISOString(); return t.slice(11, 16) + ' ' + t.slice(8, 10) + '/' + t.slice(5, 7); }
function dvNgay(s) { return s ? s.slice(8, 10) + '/' + s.slice(5, 7) : ''; }
function dvMau(c) { return c.mem ? 'var(--phu)' : c.pt >= 90 ? 'var(--do)' : c.pt >= 70 ? 'var(--vang)' : 'var(--la)'; }
// đề xuất khi dự báo vượt giới hạn (16/12 Hào: dự báo mờ ngay trên thanh, vượt thì đề xuất, đỡ phải cuộn)
var DV_DX = {
  gh_phut: 'Thêm thẻ + hạn mức chi 10 USD ở GitHub Billing (phút vượt ~0,006 USD), hoặc bớt lượt chạy thử/phát hành app.',
  cf_req: 'Gói Paid không cắt, vượt tính 0,30 USD/triệu lượt. Nếu tăng bất thường thì xem máy hoặc trang nào gọi nhiều.',
  cf_cpu: 'Gói Paid không cắt, vượt tính 0,02 USD/triệu ms CPU.',
  cf_do: 'Gói Paid không cắt, vượt tính 0,15 USD/triệu lượt Durable Object.',
  cf_d1r: 'Gói Paid không cắt, vượt tính 0,001 USD/triệu dòng đọc.',
  cf_d1w: 'Gói Paid không cắt, vượt tính 1 USD/triệu dòng ghi.',
  cf_r2a: 'Không cắt, vượt tính 4,5 USD/triệu thao tác ghi.',
  gas_tg: 'Quá 90 phút/ngày thì trigger Apps Script dừng tới hôm sau (bản sao Sheets, chốt ca lên Sheets chậm). Chuyển thêm việc sang Cloudflare hoặc giãn trigger.'
};
function dvDbPt(c) { return c.kieu === 'thang' && c.du_bao != null && c.han ? Math.round(c.du_bao / c.han * 100) : null; }
function dvVuot(c) { return !c.mem && (!!c.cham || dvDbPt(c) > 100 || (c.kieu === 'ngay' && c.pt >= 100)); }
function dvCan(c) { return !c.mem && (c.dung == null || c.pt >= 70 || dvVuot(c)); }
function dvChip(c) { var db = dvDbPt(c); return c.mem ? '' : c.cham === 'da' || (c.kieu !== 'thang' && c.pt >= 100) ? 'đã chạm trần' : c.cham ? 'chạm trần ' + dvNgay(c.cham) : db > 100 ? 'dự báo vượt' : ''; }
function dvPt(n) { return String(n).replace('.', ',') + '%'; }
function dvDong(c) {
  var w = c.pt == null ? 0 : Math.min(100, c.pt), db = dvDbPt(c), chip = dvChip(c), can = dvCan(c), vuotMem = c.mem && c.pt > 100;
  return '<div class="dvDong"><span class="dvTen">' + esc(c.ten) + (c.kieu === 'ngay' ? ' <span class="nho">(hôm qua)</span>' : '') + '</span>' +
    '<span class="dvSo">' + (c.dung == null ? 'chưa có số' : dvSo(c.dung) + ' / ' + dvSo(c.han, c.dv)) + '</span>' +
    '<b class="dvPt" style="color:' + dvMau(c) + '">' + (c.pt == null ? '–' : dvPt(c.pt)) + '</b>' +
    '<i class="dvBar" aria-hidden="true">' + (db != null ? '<em class="dvDb" style="width:' + Math.min(100, db) + '%;background:' + dvMau(c) + '"></em>' : '') + '<em style="width:' + w + '%;background:' + dvMau(c) + '"></em></i>' +
    (can && (chip || db != null) ? '<div class="dvDx">' + [chip ? '<b>' + chip[0].toUpperCase() + chip.slice(1) + '</b>' : '', db != null ? 'cuối tháng khoảng ' + db + '%' : ''].filter(Boolean).join(' | ') + '</div>' : '') +
    (dvVuot(c) && DV_DX[c.k] ? '<div class="dvDx">Đề xuất: ' + esc(DV_DX[c.k]) + '</div>' : vuotMem ? '<div class="dvDx">Vượt phần miễn phí chỉ tính thêm ~0,015 USD/GB, không cắt</div>' : '') + '</div>';
}
function dvTT(tt) { return '<span class="nhan ' + (tt === 'xanh' ? 'la' : tt === 'vang' ? 'vang' : 'do') + '">' + (tt === 'xanh' ? 'Ổn' : tt === 'vang' ? 'Cần xem' : 'Mất kết nối') + '</span>'; }
function dvHanDong(x, i) {
  var con = x.con == null ? '<span class="nho">chưa có ngày</span>' : '<span class="nhan ' + (x.con <= 7 ? 'do' : x.con <= 30 ? 'vang' : 'la') + '">' + (x.con < 0 ? 'quá ' + (-x.con) + ' ngày' : x.con === 0 ? 'hôm nay' : 'còn ' + x.con + ' ngày') + '</span>';
  return '<div class="dvHanDong"><input class="dvHT" id="dvT' + i + '" value="' + esc(x.ten) + '" maxlength="80" aria-label="Tên gói"><input type="date" id="dvN' + i + '" value="' + esc(x.ngay || '') + '" aria-label="Ngày hết hạn"><span class="dvCon">' + con + '</span>' +
    '<input id="dvG' + i + '" value="' + esc(x.ghi || '') + '" maxlength="120" placeholder="Ghi chú" aria-label="Ghi chú"><button class="n" title="Xoá dòng" aria-label="Xoá dòng" onclick="dvXoa(' + i + ')">×</button></div>';
}
var DV_SUA = false;
function dvHanXem(x) {   // 17/12 (Hào: vỡ trên điện thoại) – 1 dòng: tên + ngày | ghi chú, còn bao nhiêu ngày bên phải
  var con = x.con == null ? '<span class="nho">chưa có ngày</span>' : '<span class="nhan ' + (x.con <= 7 ? 'do' : x.con <= 30 ? 'vang' : 'la') + '">' + (x.con < 0 ? 'quá ' + (-x.con) + ' ngày' : x.con === 0 ? 'hôm nay' : 'còn ' + x.con + ' ngày') + '</span>';
  var ng = x.ngay ? x.ngay.slice(8, 10) + '/' + x.ngay.slice(5, 7) + '/' + x.ngay.slice(0, 4) : '';
  return '<div class="htDong"><span><b>' + esc(x.ten || '(chưa đặt tên)') + '</b><small>' + [ng, esc(x.ghi || '')].filter(Boolean).join(' | ') + '</small></span>' + con + '</div>';
}
var DV_NGUON = [['cf', 'Cloudflare'], ['gas', 'Apps Script'], ['gh', 'GitHub']];   // đọc lần lượt, GitHub sau cùng (lần đầu tháng lâu nhất)
// phần 1 + lỗi: vẽ lại riêng sau mỗi nguồn đọc xong (không đụng bảng hạn anh đang sửa)
function dvPhan1(d) {
  var h = '', loi = Object.keys(d.loi || {}).filter(function (k) { return !/chưa có token/.test(d.loi[k]) && !(DV_TD && DV_TD[k]) });
  if (loi.length) h += '<div class="dvLoiDoc"><b>Lần đọc gần nhất bị lỗi</b>' + loi.map(function (k) { return '<p class="nho">' + esc({ cf: 'Cloudflare', gh: 'GitHub', gas: 'Apps Script' }[k] || k) + ': ' + esc(d.loi[k]) + '</p>' }).join('') + '</div>';
  var nhom = [], top = function (ds) { return ds.map(function (x) { return esc(x.ten.replace(/^q\./, 'dlQuetLark › ')) + ' ' + dvSo(x.phut) + ' phút (' + x.luot + ' lượt)' }).join(', ') };
  d.chi_so.forEach(function (c) { if (nhom.indexOf(c.nhom) < 0) nhom.push(c.nhom) });
  return '<div id="dvP1">' + h + nhom.map(function (n) {
    var ds = d.chi_so.filter(function (c) { return c.nhom === n }).sort(function (a, b) { return dvCan(b) - dvCan(a) });
    return '<div class="dvNhom">' + esc(n) + (n === 'GitHub' ? ' <span class="nho">gói Free, theo tháng</span>' : n === 'Cloudflare' ? ' <span class="nho">gói 5 USD, theo tháng</span>' : '') + '</div>' + ds.map(dvDong).join('') +
      (n === 'GitHub' && d.gh_top && d.gh_top.length ? '<p class="nho dvPhu">Tốn nhiều nhất: ' + top(d.gh_top) + '</p>' : '') +
      (n === 'Google' && d.gas_top && d.gas_top.length ? '<p class="nho dvPhu">Hôm qua tốn nhiều nhất: ' + top(d.gas_top) + '</p>' : '') +
      (n === 'Google' && d.api_cu ? dvApiCu(d.api_cu) : '');
  }).join('') + '<p class="nho dvPhu dvCuoi">Phần mờ trên thanh là dự báo tới cuối tháng.</p></div>';
}
// tiến độ nút Đọc ngay: { chay, cf|gas|gh: { tt: cho|dang|xong|loi, ms, loi } }
var DV_TD = null;
function dvNutChu() {
  if (!DV_TD || !DV_TD.chay) return 'Đọc ngay';
  var xong = DV_NGUON.filter(function (x) { var t = DV_TD[x[0]].tt; return t === 'xong' || t === 'loi' }).length;
  return '<span class="dvXoay" aria-hidden="true"></span>Đang đọc ' + xong + '/3';
}
function dvTDVe() {
  if (!DV_TD) return '';
  var xong = 0, loi = 0;
  var o = DV_NGUON.map(function (x) {
    var t = DV_TD[x[0]]; if (t.tt === 'xong' || t.tt === 'loi') xong++; if (t.tt === 'loi') loi++;
    var nd = t.tt === 'cho' ? 'chờ' : t.tt === 'dang' ? 'đang đọc…' : t.tt === 'xong' ? 'xong ' + (t.ms / 1000).toFixed(1).replace('.', ',') + 's' : 'lỗi';
    return '<div class="dvNg ' + t.tt + '"><span class="dvSeg"><i></i></span><b>' + x[1] + '</b><span>' + nd + '</span>' + (t.loi ? '<small>' + esc(t.loi) + '</small>' : '') + '</div>';
  }).join('');
  var pt = Math.round(xong / 3 * 100);
  return '<div class="dvTD" role="status" aria-live="polite"><div class="dvTDDau"><span>' + (DV_TD.chay ? 'Đang đọc số mới' : loi ? 'Đọc xong, ' + loi + ' nguồn lỗi' : 'Đã đọc xong cả 3 nguồn') + '</span><b>' + pt + '%</b></div>' +
    '<div class="dvNgDs">' + o + '</div></div>';
}
function dvTDCapNhat() { var n = $('dvNut'); if (n) { n.innerHTML = dvNutChu(); n.disabled = !!(DV_TD && DV_TD.chay); } var t = $('dvTD'); if (t) t.innerHTML = dvTDVe(); }
// ---------- 5 mục thu gọn ----------
// Mỗi mục: [mã, tên, tóm tắt → { tt: do | vang | la | '' (chưa biết), chu }]. Tóm tắt ghi thẳng chỗ cần xem; ổn hết thì 1 câu ngắn.
var DV_MO = '', DV_CUON = false;
var HT_MUC = [
  ['app', 'Bản app máy booth', function () { return typeof dvAppTom === 'function' ? dvAppTom() : { tt: '', chu: '' } }],
  ['gh', 'Hạn mức sử dụng', dvGhTom],
  ['noi', 'Kết nối', dvNoiTom],
  ['nen', 'Việc nền máy chủ', function () { return dvNenTom(DV.nen) }],
  ['han', 'Ngày hết hạn', dvHanTom]];
function dvThem2(n, chu) { return n > 1 ? ' | thêm ' + (n - 1) + ' ' + chu : ''; }
function dvGhTom() {
  var can = DV.chi_so.filter(dvCan).sort(function (a, b) { return dvVuot(b) - dvVuot(a) || (b.pt || 0) - (a.pt || 0) }), loi = Object.keys(DV.loi || {}), c = can[0];
  if (!DV.chi_so.length) return { tt: 'vang', chu: 'Chưa có số, bấm Đọc ngay' };
  var chip = c && dvChip(c), goi = function (x) { return x.nhom + ' ' + x.ten.replace(/ – .*/, '').replace(/ \(.*/, '') };
  if (c) return { tt: c.pt >= 90 || dvVuot(c) ? 'do' : 'vang', chu: goi(c) + (c.pt == null ? ' chưa có số' : ' ' + dvPt(c.pt)) + (chip ? ', ' + chip : '') + dvThem2(can.length, 'mục') };
  if (loi.length) return { tt: 'vang', chu: 'Lần đọc gần nhất bị lỗi' };
  c = DV.chi_so.filter(function (x) { return !x.mem }).sort(function (a, b) { return b.pt - a.pt })[0];
  return { tt: 'la', chu: c ? 'Cao nhất: ' + goi(c) + ' ' + dvPt(c.pt) : 'Ổn' };
}
function dvNoiTom() {
  var xau = DV.noi.filter(function (n) { return n.tt !== 'xanh' }).sort(function (a, b) { return (b.tt === 'do') - (a.tt === 'do') });
  if (!xau.length) return { tt: DV.noi.length ? 'la' : '', chu: DV.noi.length ? DV.noi.map(function (n) { return n.ten.replace(/ \(.*/, '') }).join(', ') : 'Chưa có số' };
  return { tt: xau[0].tt === 'do' ? 'do' : 'vang', chu: xau[0].ten.replace(/ \(.*/, '') + (xau[0].tt === 'do' ? ' mất kết nối' : ' cần xem') + dvThem2(xau.length, 'kết nối') };
}
function dvConChu(x) { return x.con < 0 ? 'quá ' + (-x.con) + ' ngày' : x.con === 0 ? 'hết hạn hôm nay' : 'còn ' + x.con + ' ngày'; }
function dvHanTom() {
  var co = DV.han.filter(function (x) { return x.con != null }).sort(function (a, b) { return a.con - b.con }), trong_ = DV.han.length - co.length, x = co[0];
  if (!DV.han.length) return { tt: '', chu: 'Chưa có dòng nào' };
  return { tt: x && x.con <= 7 ? 'do' : (x && x.con <= 30) ? 'vang' : x ? 'la' : '', chu: [x ? x.ten + ' ' + dvConChu(x) : '', trong_ ? trong_ + ' chưa điền' : ''].filter(Boolean).join(' | ') };
}
function htDauHtml(m) {
  var t = m[2](), mo = DV_MO === m[0];
  return '<button class="htDau' + (mo ? ' mo' : '') + '" data-nut="tu-do" data-k="' + m[0] + '" data-tt="' + t.tt + '" id="htD-' + m[0] + '" aria-expanded="' + mo + '" aria-controls="htT-' + m[0] + '" onclick="htMo(\'' + m[0] + '\')"><i class="htCham ' + t.tt + '" aria-hidden="true"></i>' +
    '<span class="htTen"><b>' + m[1] + '</b><small class="' + t.tt + '">' + esc(t.chu) + '</small></span>' +
    '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button>';
}
// vẽ lại các dòng tóm tắt (số mới về, bản app tải xong), không đụng nội dung đang mở
function htVeDau() {
  if (!DV) return;
  HT_MUC.forEach(function (m) { var e = $('htD-' + m[0]); if (!e) return; var f = document.activeElement === e; e.outerHTML = htDauHtml(m); if (f) $('htD-' + m[0]).focus({ preventScroll: true }); });
  var n = document.querySelectorAll('#dv .htDau[data-tt="do"],#dv .htDau[data-tt="vang"]').length, t = $('dvTomTat');
  if (t) t.textContent = n ? n + ' mục cần xem' : 'Mọi thứ đang ổn';
}
function htMo(k) {
  var e = $('htD-' + k), y = e.getBoundingClientRect().top;
  if (DV_MO === k) { if (!DT_HEP.matches) return; DV_MO = ''; } else DV_MO = k;   // máy tính luôn có 1 mục mở bên phải
  HT_MUC.forEach(function (m) { var mo = m[0] === DV_MO, d = $('htD-' + m[0]); d.classList.toggle('mo', mo); d.setAttribute('aria-expanded', String(mo)); $('htT-' + m[0]).hidden = !mo; });
  scrollBy(0, e.getBoundingClientRect().top - y);   // mục phía trên vừa đóng: giữ dòng vừa bấm đứng yên
}
// Việc gấp › Mở: id 'nen|quet', 'dv|gh_phut', 'noi|sepay', 'han|…', 'app|…' → mở sẵn mục đó
function dvMucTu(id) { var k = { nen: 'nen', dv: 'gh', noi: 'noi', han: 'han', app: 'app' }[String(id || '').split('|')[0]]; if (k) { DV_MO = k; DV_CUON = true; } }
function dvVe(d) {
  d = d || {}; d.token = d.token || {}; d.chi_so = d.chi_so || []; d.noi = d.noi || []; d.han = d.han || []; d.nen = d.nen || []; DV = d;
  if (!DV_MO && !DT_HEP.matches) { var uu = HT_MUC.map(function (m) { return [m[0], m[2]().tt] }); DV_MO = (uu.filter(function (x) { return x[1] === 'do' })[0] || uu.filter(function (x) { return x[1] === 'vang' })[0] || uu[0])[0]; }
  var token = !d.token.cf || !d.token.gh ? '<div class="dvLoiDoc"><b>Cần 2 token chỉ đọc</b><p class="nho">' +
    (!d.token.cf ? '<b>Cloudflare</b>: dash.cloudflare.com › My Profile › API Tokens › Create Token › Custom token, quyền <b>Account › Account Analytics › Read</b>. Dán vào Worker mirafilm-api › Settings › Variables and Secrets, tên <b>CF_DOC_TOKEN</b>.<br>' : '') +
    (!d.token.gh ? '<b>GitHub</b>: github.com/settings/personal-access-tokens › Generate new token, Resource owner <b>mirafilm</b>, chỉ 2 kho may-chu + selfbooth, quyền <b>Actions › Read-only</b>. Dán vào Worker, tên <b>GH_DOC_TOKEN</b>.' : '') + '</p></div>' : '';
  var than = {
    app: '<div id="dvApp"><p class="nho">Đang tải…</p></div>',
    gh: '<div class="dvDau"><p class="nho">Tự đọc 7h00 và 19h00. Báo email + chuông từ 70%.<br><span id="dvLuc">' + dvLucChu(d) + '</span></p>' +
      '<button class="n dvNut" id="dvNut" onclick="dvDoc()"' + (DV_TD && DV_TD.chay ? ' disabled' : '') + '>' + dvNutChu() + '</button></div><div id="dvTD">' + dvTDVe() + '</div>' + token + dvPhan1(d),
    noi: '<div class="htDs">' + d.noi.map(function (n) { return '<div class="htDong"><span><b>' + esc(n.ten) + '</b><small>' + esc(n.nd) + '</small></span>' + dvTT(n.tt) + '</div>' }).join('') + '</div>',
    nen: typeof dvNenHtml === 'function' ? dvNenHtml(d.nen) : '',
    han: '<p class="nho htGhi">' + (d.han.some(function (x) { return x.mau }) ? 'Dòng gợi ý, anh điền ngày rồi bấm Lưu. ' : '') + 'Báo khi còn 30 ngày, 7 ngày và ngày hết hạn.</p>' +
      (DV_SUA ? '<div class="dvHan">' + d.han.map(dvHanDong).join('') + '</div>' +
        '<div class="hang htNut"><button class="n" onclick="dvThem()">+ Thêm dòng</button><button class="n" onclick="DV_SUA=false;veDv()">Huỷ</button><button class="n chinh" onclick="dvLuu()">Lưu</button></div>' :
        '<div class="htDs">' + (dvHanXep(d.han).map(dvHanXem).join('') || '<p class="nho">Chưa có dòng nào.</p>') + '</div><div class="hang htNut"><button class="n" onclick="DV_SUA=true;dvVe(DV)">Sửa</button></div>')   // 17/12: xem gọn, bấm Sửa mới hiện ô nhập
  };
  $('dv').innerHTML = '<div class="htTieu"><h2>Hệ thống</h2><span class="nho" id="dvTomTat" role="status"></span></div><div class="ht">' + HT_MUC.map(function (m) {
    return htDauHtml(m) + '<div class="htThan" id="htT-' + m[0] + '" role="region" aria-labelledby="htD-' + m[0] + '"' + (DV_MO === m[0] ? '' : ' hidden') + '>' + than[m[0]] + '</div>';
  }).join('') + '</div>';
  htVeDau();
  if (DV_CUON) { DV_CUON = false; if (DT_HEP.matches) $('htD-' + DV_MO).scrollIntoView({ block: 'start' }); }
  if (typeof dvApp === 'function') dvApp();
}
function dvLucChu(d) { return d.luc ? 'Cập nhật ' + dvLuc(d.luc) : 'Chưa cập nhật lần nào'; }
function dvHanXep(ds) { return ds.slice().sort(function (a, b) { return (a.con == null ? 1e9 : a.con) - (b.con == null ? 1e9 : b.con) }); }
function dvDocBang() { return DV.han.map(function (x, i) { return { id: x.id, ten: $('dvT' + i).value, ngay: $('dvN' + i).value, ghi: $('dvG' + i).value } }); }
function dvThem() { var ds = dvDocBang(); ds.push({ id: '', ten: '', ngay: '', ghi: '' }); DV.han = ds.map(function (x) { x.con = null; return x }); dvVe(DV); $('dvT' + (ds.length - 1)).focus(); }
function dvXoa(i) { var ds = dvDocBang(); ds.splice(i, 1); DV.han = ds; dvVe(DV); }
function dvLuu() { bao('Đang lưu…'); goi('dvHan', { ds: dvDocBang() }).then(function (d) { bao(''); DV_SUA = false; dvVe(d); }, function (e) { bao(e.message) }); }
function dvDoc() {
  if (DV_TD && DV_TD.chay) return;
  DV_TD = { chay: 1 }; DV_NGUON.forEach(function (x) { DV_TD[x[0]] = { tt: 'cho' } }); dvTDCapNhat();
  var i = 0, buoc = function () {
    if (i >= DV_NGUON.length) { DV_TD.chay = 0; dvTDCapNhat(); clearTimeout(DV_TD_HEN); DV_TD_HEN = setTimeout(function () { if (DV_TD && !DV_TD.chay && !DV_NGUON.some(function (x) { return DV_TD[x[0]].tt === 'loi' })) { DV_TD = null; dvTDCapNhat(); } }, 6000); return; }
    var k = DV_NGUON[i][0], t0 = Date.now(); DV_TD[k].tt = 'dang'; dvTDCapNhat();
    goi('dvDoc', { nguon: k }).then(function (d) {
      var l = d && d.loi && d.loi[k]; DV_TD[k] = { tt: l ? 'loi' : 'xong', ms: Date.now() - t0, loi: l || '' };
      dvMoi(d); i++; buoc();
    }, function (e) { DV_TD[k] = { tt: 'loi', ms: Date.now() - t0, loi: e.message }; i++; buoc(); });
  };
  buoc();
}
var DV_TD_HEN = 0;
// số mới về: vẽ lại phần 1 + dòng "Cập nhật lúc", giữ nguyên bảng hạn
function dvMoi(d) {
  d = d || {}; d.chi_so = d.chi_so || []; DV.luc = d.luc; DV.loi = d.loi; DV.chi_so = d.chi_so; DV.gh_top = d.gh_top; DV.gas_top = d.gas_top;
  var p = $('dvP1'); if (p) p.outerHTML = dvPhan1(DV);
  if ($('dvLuc')) $('dvLuc').textContent = dvLucChu(DV);
  htVeDau();
}
function veDv() { $('dv').innerHTML = '<p class="nho">Đang tải…</p>'; goi('dv', {}).then(dvVe, function (e) { $('dv').innerHTML = '<p class="nho">' + esc(e.message) + '</p>'; }); }
