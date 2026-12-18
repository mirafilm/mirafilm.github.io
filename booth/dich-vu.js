// 16/12 /booth › Vận hành › Dịch vụ (Hào duyệt đề xuất): giới hạn các dịch vụ đang dùng, trạng thái kết nối, hạn gói/token. Chỉ admin (máy chủ chặn cả lệnh).
// Máy chủ: btQL dv → { luc, loi{cf,gh,gas}, gh_top, chi_so[{k,nhom,ten,dv,kieu,mem,han,dung,pt,du_bao,cham,lich}], noi[{k,ten,tt,nd}], han[{id,ten,ngay,ghi,con,mau}], token{cf,gh} }
//          dvDoc { nguon: cf | gas | gh } (nút Đọc ngay đọc lần lượt từng nguồn để hiện tiến độ, 10 lần/giờ mỗi nguồn) · dvHan { ds } (lưu bảng hạn). Số tự đọc 7h00 + 19h00; cảnh báo email + chuông app admin.
/* global $, esc, goi, bao, dvNenHtml, dvApp */
/* exported veDv, dvDoc, dvThem, dvXoa, dvLuu, DV_SUA */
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
function dvDong(c) {
  var w = c.pt == null ? 0 : Math.min(100, c.pt), dbPt = c.kieu === 'thang' && c.du_bao != null && c.han ? Math.round(c.du_bao / c.han * 100) : null;
  var vuot = !c.mem && (c.cham || (dbPt != null && dbPt > 100) || (c.kieu === 'ngay' && c.pt >= 100));
  var chip = c.mem ? '' : c.cham === 'da' || (c.kieu !== 'thang' && c.pt >= 100) ? 'đã chạm trần' : c.cham ? 'chạm trần ' + dvNgay(c.cham) : dbPt > 100 ? 'dự báo vượt' : '';
  var tip = c.dung == null ? 'Chưa có số' : dbPt != null ? 'Dự báo cuối tháng ' + dvSo(c.du_bao, c.dv) + ' (' + dbPt + '%)' : c.kieu === 'ngay' ? 'Số của hôm qua, giới hạn tính theo ngày' : c.mem ? 'Vượt phần miễn phí chỉ tính thêm ~0,015 USD/GB, không cắt' : '';
  return '<div class="dvDong"><div class="dvTen">' + esc(c.ten) + (c.kieu === 'ngay' ? ' <span class="nho">(hôm qua)</span>' : '') + '</div>' +
    '<i class="dvBar" title="' + esc(tip) + '">' + (dbPt != null ? '<em class="dvDb" style="width:' + Math.min(100, dbPt) + '%;background:' + dvMau(c) + '"></em>' : '') + '<em style="width:' + w + '%;background:' + dvMau(c) + '"></em></i>' +
    '<small title="' + esc(tip) + '">' + (c.dung == null ? 'chưa có số' : dvSo(c.dung) + ' / ' + dvSo(c.han, c.dv) + ' | <b style="color:' + dvMau(c) + '">' + String(c.pt).replace('.', ',') + '%</b>' +
      (dbPt != null ? ' <span class="dvMo">→ ' + dbPt + '%</span>' : '')) + '</small>' +
    (chip ? '<span class="nhan do dvChip">' + chip + '</span>' : '<span></span>') +
    (vuot && DV_DX[c.k] ? '<div class="dvDx">Đề xuất: ' + esc(DV_DX[c.k]) + '</div>' : c.mem && c.pt > 100 ? '<div class="dvDx nho">' + esc(tip) + '</div>' : '') + '</div>';
}
function dvTT(tt) { return '<span class="nhan ' + (tt === 'xanh' ? 'la' : tt === 'vang' ? 'vang' : 'do') + '">' + (tt === 'xanh' ? 'Ổn' : tt === 'vang' ? 'Cần xem' : 'Mất kết nối') + '</span>'; }
function dvHanDong(x, i) {
  var con = x.con == null ? '<span class="nho">chưa có ngày</span>' : '<span class="nhan ' + (x.con <= 7 ? 'do' : x.con <= 30 ? 'vang' : 'la') + '">' + (x.con < 0 ? 'quá ' + (-x.con) + ' ngày' : x.con === 0 ? 'hôm nay' : 'còn ' + x.con + ' ngày') + '</span>';
  return '<div class="dvHanDong"><input class="dvHT" id="dvT' + i + '" value="' + esc(x.ten) + '" maxlength="80" aria-label="Dịch vụ"><input type="date" id="dvN' + i + '" value="' + esc(x.ngay || '') + '" aria-label="Ngày hết hạn"><span class="dvCon">' + con + '</span>' +
    '<input id="dvG' + i + '" value="' + esc(x.ghi || '') + '" maxlength="120" placeholder="Ghi chú" aria-label="Ghi chú"><button class="n" title="Xoá dòng" aria-label="Xoá dòng" onclick="dvXoa(' + i + ')">×</button></div>';
}
var DV_SUA = false;
function dvHanXem(x) {   // 17/12 (Hào: vỡ trên điện thoại) – 1 dòng: tên + ngày | ghi chú, còn bao nhiêu ngày bên phải
  var con = x.con == null ? '<span class="nho">chưa có ngày</span>' : '<span class="nhan ' + (x.con <= 7 ? 'do' : x.con <= 30 ? 'vang' : 'la') + '">' + (x.con < 0 ? 'quá ' + (-x.con) + ' ngày' : x.con === 0 ? 'hôm nay' : 'còn ' + x.con + ' ngày') + '</span>';
  var ng = x.ngay ? x.ngay.slice(8, 10) + '/' + x.ngay.slice(5, 7) + '/' + x.ngay.slice(0, 4) : '';
  return '<div class="dvHanXem"><span><b>' + esc(x.ten || '(chưa đặt tên)') + '</b><small>' + [ng, esc(x.ghi || '')].filter(Boolean).join(' | ') + '</small></span>' + con + '</div>';
}
var DV_NGUON = [['cf', 'Cloudflare'], ['gas', 'Apps Script'], ['gh', 'GitHub']];   // đọc lần lượt, GitHub sau cùng (lần đầu tháng lâu nhất)
// phần 1 + lỗi: vẽ lại riêng sau mỗi nguồn đọc xong (không đụng bảng hạn anh đang sửa)
function dvPhan1(d) {
  var h = '', loi = Object.keys(d.loi || {}).filter(function (k) { return !/chưa có token/.test(d.loi[k]) && !(DV_TD && DV_TD[k]) });
  if (loi.length) h += '<div class="the" style="border-color:var(--do)"><h3>Lần đọc gần nhất bị lỗi</h3>' + loi.map(function (k) { return '<p class="nho">' + esc({ cf: 'Cloudflare', gh: 'GitHub', gas: 'Apps Script' }[k] || k) + ': ' + esc(d.loi[k]) + '</p>' }).join('') + '</div>';
  var nhom = [], top = function (ds) { return ds.map(function (x) { return esc(x.ten.replace(/^q\./, 'dlQuetLark › ')) + ' ' + dvSo(x.phut) + ' phút (' + x.luot + ' lượt)' }).join(', ') };
  d.chi_so.forEach(function (c) { if (nhom.indexOf(c.nhom) < 0) nhom.push(c.nhom) });
  return '<div id="dvP1">' + h + '<div class="the"><h3>1. Đã dùng / giới hạn</h3><p class="nho dvChu">Thanh đậm là đã dùng, phần mờ là dự báo tới cuối tháng (→ %).</p>' + nhom.map(function (n) {
    var ds = d.chi_so.filter(function (c) { return c.nhom === n });
    return '<div class="dvNhom">' + esc(n) + (n === 'GitHub' ? ' <span class="nho">(gói Free, tính theo tháng)</span>' : n === 'Cloudflare' ? ' <span class="nho">(gói Workers Paid 5 USD, phần trong gói)</span>' : '') + '</div>' + ds.map(dvDong).join('') +
      (n === 'GitHub' && d.gh_top && d.gh_top.length ? '<p class="nho dvPhu">Tốn nhiều nhất: ' + top(d.gh_top) + '</p>' : '') +
      (n === 'Google' && d.gas_top && d.gas_top.length ? '<p class="nho dvPhu">Hôm qua tốn nhiều nhất: ' + top(d.gas_top) + '</p>' : '') +
      (n === 'Google' && d.api_cu ? dvApiCu(d.api_cu) : '');
  }).join('') + '</div></div>';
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
function dvVe(d) {
  d = d || {}; d.token = d.token || {}; d.chi_so = d.chi_so || []; d.noi = d.noi || []; d.han = d.han || []; DV = d;
  var h = '<div class="dvDau"><div><h2>Dịch vụ</h2><p class="nho ghiChu">' + (d.luc ? 'Cập nhật lúc ' + dvLuc(d.luc) + '. ' : 'Chưa cập nhật lần nào. ') +
    'Máy chủ tự động cập nhật 7h00 và 19h00, báo admin qua email và chuông app khi dùng từ 70%, sắp chạm trần hoặc sắp hết hạn.</p></div>' +
    '<button class="n dvNut" id="dvNut" onclick="dvDoc()"' + (DV_TD && DV_TD.chay ? ' disabled' : '') + '>' + dvNutChu() + '</button></div><div id="dvTD">' + dvTDVe() + '</div>';
  if (!d.token.cf || !d.token.gh) h += '<div class="the dvCan"><h3>Cần 2 token chỉ đọc</h3><p class="nho">' +
    (!d.token.cf ? '<b>Cloudflare</b>: dash.cloudflare.com › My Profile › API Tokens › Create Token › Custom token, quyền <b>Account › Account Analytics › Read</b>. Dán vào Worker mirafilm-api › Settings › Variables and Secrets, tên <b>CF_DOC_TOKEN</b>.<br>' : '') +
    (!d.token.gh ? '<b>GitHub</b>: github.com/settings/personal-access-tokens › Generate new token, Resource owner <b>mirafilm</b>, chỉ 2 kho may-chu + selfbooth, quyền <b>Actions › Read-only</b>. Dán vào Worker, tên <b>GH_DOC_TOKEN</b>.' : '') + '</p></div>';
  h += dvPhan1(d);
  h += '<div class="the"><h3>2. Kết nối</h3><table class="gyBang dvBang">' + d.noi.map(function (n) { return '<tr><td><b style="font-weight:500">' + esc(n.ten) + '</b><div class="nho">' + esc(n.nd) + '</div></td><td class="r">' + dvTT(n.tt) + '</td></tr>' }).join('') + '</table></div>';
  h += '<div class="the"><h3>3. Hạn gói, token, tên miền</h3><p class="nho" style="margin-top:-4px">' + (d.han.some(function (x) { return x.mau }) ? 'Dòng gợi ý, anh điền ngày rồi bấm Lưu. ' : '') + 'Báo khi còn 30 ngày, 7 ngày và ngày hết hạn.</p>' +
    (DV_SUA ? '<div class="dvHan">' + d.han.map(dvHanDong).join('') + '</div>' +
    '<div class="hang" style="margin-top:10px"><button class="n" onclick="dvThem()">+ Thêm dòng</button><button class="n" onclick="DV_SUA=false;veDv()">Huỷ</button><button class="n chinh" onclick="dvLuu()">Lưu</button></div></div>' :
    '<div class="dvHanDs">' + (d.han.map(dvHanXem).join('') || '<p class="nho">Chưa có dòng nào.</p>') + '</div><div class="hang" style="margin-top:10px"><button class="n" onclick="DV_SUA=true;dvVe(DV)">Sửa</button></div></div>');   // 17/12: xem gọn, bấm Sửa mới hiện ô nhập
  h += (typeof dvNenHtml === 'function' ? dvNenHtml(d.nen) : '') + '<div id="dvApp"></div>';   // 16/12 Việc nền + Bản app (viec-gap.js)
  $('dv').innerHTML = h;
  if (typeof dvApp === 'function') dvApp();
}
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
  var c = document.querySelector('.dvDau .nho'); if (c && d.luc) c.firstChild.textContent = c.firstChild.textContent.replace(/^(Cập nhật lúc [^.]+|Chưa cập nhật lần nào)\./, 'Cập nhật lúc ' + dvLuc(d.luc) + '.');
}
function veDv() { $('dv').innerHTML = '<p class="nho">Đang tải…</p>'; goi('dv', {}).then(dvVe, function (e) { $('dv').innerHTML = '<p class="nho">' + esc(e.message) + '</p>'; }); }
