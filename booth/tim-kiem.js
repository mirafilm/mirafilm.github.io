// 23/12 (Hào OK làm nháp): Analytics › Google Tìm kiếm. Số từ Google Search Console, máy chủ tự kéo 07:20 mỗi ngày (may-chu tim-kiem.js, lệnh tkXem / tkNoi / tkKeo, chỉ admin).
// tkXem trả { khoa, noi, keo:{luc,den,loi,loiAi}, ngay:[[ngày, bấm, hiện, vị trí, bấm AI, hiện AI]], bang:{7|28:{cum,trang,ai}} }, dòng bảng = [khoá, bấm, hiện, vị trí, bấm trước, hiện trước, vị trí trước]
// Cụm tìm là chữ người lạ gõ: luôn esc() khi hiện, KHÔNG đưa vào Gợi ý tuần (gợi ý được gửi cho AI soạn phương án).
/* global $, esc, goi, bao, dangTai, cauHinh, soDo, nd, cong, ngay, thuNgay, lucNgan */
/* exported veGsc, tkDoiKy, tkMo, tkNoi, tkKeo, tkCot, gyTk, TK_KQ */
var TK = null, TK_KY = 28, TK_KQ = '', TK_MO = {}, TK_PHONG = {};
function tkSo(n) { return (Number(n) || 0).toLocaleString('vi-VN'); }
function tkVt(v) { return v ? v.toFixed(1).replace('.', ',') : ''; }
function tkSlug(s) { return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
function tkTrang(k) {
  var m = /^\/phong\/([^/]+)\/$/.exec(k); if (m && TK_PHONG[m[1]]) return TK_PHONG[m[1]];
  m = /^\/chi-nhanh\/quan-(\d+)\/$/.exec(k); if (m) return 'Chi nhánh Quận ' + m[1];
  return { '/': 'Trang chủ', '/dat-lich/': 'Đặt lịch', '/phong/': 'Trang phòng (địa chỉ cũ)', '/lay-so/': 'Lấy số' }[k] || k;
}
// cộng n ngày kết thúc ở den: { bam, hien, vt (theo lượt hiện), aiBam, aiHien, so: số ngày có số }
function tkCong(ds, den, n) {
  var tu = cong(den, -n + 1), r = { bam: 0, hien: 0, vt: 0, aiBam: 0, aiHien: 0, so: 0 };
  ds.forEach(function (x) { if (x[0] < tu || x[0] > den) return; r.so++; r.bam += x[1]; r.hien += x[2]; r.vt += x[3] * x[2]; r.aiBam += x[4]; r.aiHien += x[5]; });
  r.vt = r.hien ? r.vt / r.hien : 0; return r;
}
function tkSoSanh(a, b) {   // phần trăm chỉ khi kỳ trước đủ lớn, không thì nói số
  if (!b) return a ? 'Kỳ trước chưa có' : 'Kỳ trước cũng 0';
  if (b < 20) return 'Kỳ trước ' + tkSo(b);
  var p = Math.round((a - b) / b * 100); return p ? '<b class="' + (p > 0 ? 'len' : 'xuong') + '">' + (p > 0 ? 'Tăng ' : 'Giảm ') + Math.abs(p) + '%</b>' : 'Bằng kỳ trước';
}
function veGsc() {
  dangTai('tk1');
  Promise.all([goi('tkXem', {}), cauHinh()]).then(function (r) {
    TK = r[0]; TK_PHONG = {}; soDo(r[1]).cn.forEach(function (c) { c.phong.forEach(function (p) { TK_PHONG[tkSlug(p)] = p; }); });
    var moiNoi = TK_KQ === 'ok'; if (TK_KQ && !moiNoi) bao({ huy: 'Đã huỷ đăng nhập Google.', quyen: 'Google chưa cấp quyền xem Search Console. Kết nối lại và giữ dấu tick ở ô quyền.' }[TK_KQ] || 'Kết nối chưa thành công, bấm Kết nối Google lại.');
    TK_KQ = ''; tkVe(); if (moiNoi && TK.noi) tkKeo();
  }, function (e) { $('tk1').innerHTML = '<p class="nho">Không đọc được: ' + esc(e.message) + '</p>'; });
}
function tkDoiKy(v) { TK_KY = +v; tkVe(); }
function tkMo(k) { TK_MO[k] = !TK_MO[k]; tkVe(); }
function tkNoi() { goi('tkNoi', {}).then(function (r) { location.href = r.url; }, function (e) { bao(e.message); }); }
function tkKeo() {
  var b = $('tkKeoNut'); if (b) { b.disabled = true; b.textContent = 'Đang kéo…'; }
  goi('tkKeo', {}).then(function (r) { TK = r; tkVe(); }, function (e) { tkVe(); bao(e.message); });
}
function tkCot(i) {   // chạm / rê vào 1 cột → đọc số ngày đó
  var x = TK && TK.ngay[i], el = $('tkDoc'); if (!x || !el) return;
  el.innerHTML = '<b>' + thuNgay(x[0]) + '</b> hiện ' + tkSo(x[2]) + ' lần (phần AI ' + tkSo(x[5]) + '), bấm ' + tkSo(x[1]) + (x[3] ? ', vị trí ' + tkVt(x[3]) : '');
  [].forEach.call(document.querySelectorAll('.tkCot button'), function (b) { b.classList.toggle('on', +b.getAttribute('data-i') === i); });
}
function tkBang(khoa, tieu, ghi, ds, ten, cotVt) {
  var dau = TK_MO[khoa] ? ds : ds.slice(0, 8);
  return '<div class="the tkThe"><h3>' + tieu + '</h3><p class="nho">' + ghi + '</p>' + (ds.length ? '<div class="tkBang' + (cotVt ? '' : ' tkBa') + '" role="table" aria-label="' + tieu + '"><div role="row" class="tkDau"><span role="columnheader"></span><span role="columnheader">Hiện</span><span role="columnheader">Bấm</span>' + (cotVt ? '<span role="columnheader">Vị trí</span>' : '') + '</div>' +
    dau.map(function (x) {
      var d = x[5] >= 10 ? Math.round((x[2] - x[5]) / x[5] * 100) : 0, v = x[3] && x[6] ? x[6] - x[3] : 0;
      return '<div role="row"><span role="cell" class="tkTen">' + esc(ten(x[0])) + (Math.abs(d) >= 30 ? '<small class="' + (d > 0 ? 'len' : 'xuong') + '">' + (d > 0 ? 'Tăng ' : 'Giảm ') + Math.abs(d) + '% lượt hiện</small>' : '') + '</span><span role="cell">' + tkSo(x[2]) + '</span><span role="cell">' + tkSo(x[1]) + '</span>' +
        (cotVt ? '<span role="cell">' + tkVt(x[3]) + (Math.abs(v) >= 1 ? '<small class="' + (v > 0 ? 'len' : 'xuong') + '">' + (v > 0 ? 'lên ' : 'xuống ') + tkVt(Math.abs(v)) + '</small>' : '') + '</span>' : '') + '</div>';
    }).join('') + '</div>' + (ds.length > 8 ? '<button class="vgThem" onclick="tkMo(\'' + khoa + '\')">' + (TK_MO[khoa] ? 'Thu gọn' : 'Xem thêm ' + (ds.length - 8)) + '</button>' : '') : '<p class="nho">Chưa có dữ liệu trong kỳ này.</p>') + '</div>';
}
function tkVe() {
  var el = $('tk1'); if (!el || !TK) return; el.classList.remove('dangLamMoi'); el.removeAttribute('aria-busy');
  var k = TK.keo || {}, den = k.den;
  if (!TK.noi) {
    el.innerHTML = '<div class="the tkNoi"><h3>Kết nối Google Search Console</h3><p class="nho">Làm 1 lần. Sau đó máy chủ tự kéo số mỗi sáng. Quyền chỉ đọc, không sửa được gì trên Google.</p><ol><li>Mở <a href="https://console.cloud.google.com/apis/library/searchconsole.googleapis.com" target="_blank" rel="noopener">Google Search Console API</a>, chọn dự án <b>Mirafilm Review</b>, bấm <b>Enable</b>.</li><li>Bấm nút dưới, đăng nhập bằng tài khoản Google đang xem được mirafilm.vn trong Search Console.</li></ol>' +
      (TK.khoa ? '<button class="n chinh" onclick="tkNoi()">Kết nối Google</button>' : '<p class="nho">Máy chủ chưa có khoá ứng dụng Google (dùng chung với Review Google).</p>') + '</div>'; return;
  }
  var loi = k.loi ? '<div class="vgOn vgLoi"><i></i><b>Lần kéo ' + esc(lucNgan(k.loiLuc)) + ' lỗi: ' + esc(k.loi) + '</b></div>' : k.loiAi ? '<div class="vgOn vgLoi"><i></i><b>Phần AI chưa đọc được: ' + esc(k.loiAi) + '</b></div>' : '';
  var cuoi = '<div class="tkCuoi"><span class="nho">' + (k.luc ? 'Kéo lúc ' + esc(lucNgan(k.luc)) + '. ' : '') + 'Google chốt số chậm 2 đến 3 ngày.</span><span><button class="n" id="tkKeoNut" onclick="tkKeo()">Kéo ngay</button> <button class="n nhat" onclick="tkNoi()">Kết nối lại</button></span></div>';
  if (!den || !TK.ngay.length) { el.innerHTML = loi + '<div class="the"><p style="margin:0">Đã kết nối, Google chưa có số cho mirafilm.vn. Web mới thêm vào Search Console thường mất vài ngày.</p></div>' + cuoi; return; }
  var a = tkCong(TK.ngay, den, TK_KY), b = tkCong(TK.ngay, cong(den, -TK_KY), TK_KY), bg = TK.bang[TK_KY] || {}, tu = cong(den, -TK_KY + 1);
  var vt = b.vt && a.vt ? b.vt - a.vt : 0;
  var h = loi + '<div class="chip tkKy"><select onchange="tkDoiKy(this.value)" aria-label="Kỳ">' + [[7, '7 ngày'], [28, '28 ngày']].map(function (x) { return '<option value="' + x[0] + '"' + (x[0] === TK_KY ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select><span class="nho">' + thuNgay(tu) + ' tới ' + thuNgay(den) + '</span><span class="nho">so với ' + TK_KY + ' ngày trước đó</span></div>' +
    '<div class="kpi tkKpi"><div><span>Hiện trên Google</span><b>' + tkSo(a.hien) + '</b><span>' + tkSoSanh(a.hien, b.hien) + '</span></div><div><span>Bấm vào web</span><b>' + tkSo(a.bam) + '</b><span>' + tkSoSanh(a.bam, b.bam) + '</span></div>' +
    '<div><span>Hiện trong phần AI</span><b>' + tkSo(a.aiHien) + '</b><span>' + tkSoSanh(a.aiHien, b.aiHien) + '</span></div><div><span>Vị trí trung bình</span><b>' + (tkVt(a.vt) || '0') + '</b><span>' + (Math.abs(vt) >= 0.1 ? '<b class="' + (vt > 0 ? 'len' : 'xuong') + '">' + (vt > 0 ? 'Lên ' : 'Xuống ') + tkVt(Math.abs(vt)) + '</b> bậc' : 'Bằng kỳ trước') + '</span></div></div>';
  var mx = 1, cot = []; TK.ngay.forEach(function (x, i) { if (x[0] >= tu && x[0] <= den) { cot.push([x, i]); mx = Math.max(mx, x[2]); } });
  h += '<div class="the"><h3>Lượt hiện mỗi ngày</h3><div class="chuMau"><span><i style="background:#C08A2E"></i>Kết quả thường</span><span><i style="background:#1E9C8A"></i>Phần AI của Google</span></div><p class="tkDoc nho" id="tkDoc">Chạm một cột để xem số ngày đó.</p><div class="tkCot">' +
    cot.map(function (c) { var x = c[0], ai = Math.min(x[5], x[2]); return '<button data-i="' + c[1] + '" onclick="tkCot(' + c[1] + ')" onpointerenter="tkCot(' + c[1] + ')" aria-label="' + thuNgay(x[0]) + ': hiện ' + x[2] + ', phần AI ' + ai + '"><i class="ai" style="height:' + (ai / mx * 100).toFixed(1) + '%"></i><i style="height:' + ((x[2] - ai) / mx * 100).toFixed(1) + '%"></i></button>'; }).join('') +
    '</div><div class="tkTruc nho"><span>' + thuNgay(cot[0][0][0]) + '</span><span>Cao nhất ' + tkSo(mx) + '</span><span>' + thuNgay(den) + '</span></div></div>';
  h += '<div class="hai">' + tkBang('cum', 'Khách gõ gì thì thấy Mirafilm', 'Google giấu cụm tìm quá ít người gõ, nên cộng lại ít hơn tổng ở trên.', bg.cum || [], function (x) { return x; }, true) +
    tkBang('trang', 'Trang hiện trên Google', 'Kể cả phần AI.', bg.trang || [], tkTrang, true) + '</div>' +
    tkBang('ai', 'Trang được phần AI của Google nhắc tới', 'Google không cho biết câu hỏi và vị trí. Số này chỉ của Google, không gồm ChatGPT hay Claude.', bg.ai || [], tkTrang, false) + cuoi;
  el.innerHTML = h;
}
// Gợi ý tuần (goi-y.js gọi): chỉ đưa con số, không đưa cụm tìm
function gyTk(tk) {
  var r = [], k = tk && tk.keo; if (!k || !k.den || !tk.ngay) return r;
  if (cong(k.den, 10) < ngay(new Date())) return r;   // số cũ quá 10 ngày thì không kết luận
  var a = tkCong(tk.ngay, k.den, 7), b = tkCong(tk.ngay, cong(k.den, -7), 7), d = b.bam ? (a.bam - b.bam) / b.bam : 0;
  if (a.so >= 6 && b.so >= 6 && b.bam >= 20 && Math.abs(d) >= 0.3) r.push(d < 0 ?
    { id: 'tk|giam', muc: 'cam', nhom: 'Google', tieu: 'Khách bấm vào web từ Google giảm ' + Math.round(-d * 100) + '%', nd: a.bam + ' lượt bấm trong 7 ngày, tuần trước ' + b.bam + '.', lam: 'Xem trang nào tụt ở Google Tìm kiếm và kiểm tra web có bị Google chặn không.', tab: 'gsc', w: 66 } :
    { id: 'tk|tang', muc: 'la', nhom: 'Google', tieu: 'Khách bấm vào web từ Google tăng ' + Math.round(d * 100) + '%', nd: a.bam + ' lượt bấm trong 7 ngày, tuần trước ' + b.bam + '.', lam: 'Xem trang nào đang lên để làm thêm nội dung cùng kiểu.', tab: 'gsc', w: 32 });
  var gan = (((tk.bang || {})[28] || {}).cum || []).filter(function (x) { return x[2] >= 50 && x[3] > 5 && x[3] <= 15 && !/mira/i.test(x[0]); });
  if (gan.length) r.push({ id: 'tk|gan', muc: 'vang', nhom: 'Google', tieu: gan.length + ' cụm tìm đang ở sát đầu trang Google', nd: 'Mirafilm đứng vị trí 5 đến 15, tổng ' + tkSo(gan.reduce(function (s, x) { return s + x[2]; }, 0)) + ' lượt hiện trong 28 ngày.', lam: 'Bổ sung nội dung cho đúng các cụm này để lên cao hơn.', tab: 'gsc', w: 44 });
  return r;
}
