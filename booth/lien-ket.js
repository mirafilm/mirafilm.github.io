// ================= LIÊN KẾT SỐ LIỆU + TAB CON DẠNG DỌC (17/12, Hào) =================
// 1. Số bấm được để xem chi tiết có gạch chân chấm (.lk). Bấm → mở ngăn chi tiết ngay tại chỗ (không rời tab).
//    Dòng có dấu › ở cuối = mở sang tab khác (quy ước cũ, giữ nguyên).
// 2. Mã ưu đãi: Tổng quan › số "Mã ưu đãi" → từng mã khách dùng trong kỳ + lý do cấp, người cấp, phòng, giờ.
//    Tab Mã ưu đãi: bấm dòng chi nhánh / lý do / nhân viên → các mã của nhóm đó. Phiên chụp: bấm số mã → chi tiết mã.
// 3. Điện thoại: hàng tab con (#gopThanh) có nút ☰ bên phải → mở danh sách dọc, bấm 1 dòng để chuyển tab.
/* global lkKem, $, esc, tien, goi, bao, tab, TOI, tabCo, gopCua, kyTq, locTq, TQK, TQC, KY_TQ, MA_D, MA_KY, MA_CN, khoang, maLyTen, maK, thuNgay, PH_PHONG:writable, PH_KY:writable, PH_TIM:writable */

// ---------- Ngăn chi tiết (điện thoại: tấm trượt từ dưới lên; máy tính: khung bên phải)
function moNgan(tieu, phu, html) {
  var n = $('ngan');
  if (!n) {
    n = document.createElement('div'); n.id = 'ngan'; n.setAttribute('role', 'dialog'); n.setAttribute('aria-modal', 'true');
    n.innerHTML = '<div class="nganHop"><div class="nganDau"><div><b id="nganTieu"></b><small id="nganPhu"></small></div><button class="nganDong" aria-label="Đóng" onclick="dongNgan()">✕</button></div><div class="nganNoi" id="nganNoi"></div></div>';
    n.onclick = function (e) { if (e.target === n) dongNgan(); };
    document.body.appendChild(n);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') dongNgan(); });
  }
  $('nganTieu').textContent = tieu; $('nganPhu').textContent = phu || ''; $('nganNoi').innerHTML = html;
  n.classList.add('mo'); document.documentElement.classList.add('khoaCuon'); $('nganNoi').scrollTop = 0;
}
function dongNgan() { var n = $('ngan'); if (n) n.classList.remove('mo'); document.documentElement.classList.remove('khoaCuon'); }
function nganDangTai(tieu, phu) { moNgan(tieu, phu, '<p class="nho">Đang tải…</p>'); }

// Số liệu mã của 1 khoảng ngày (dùng lại trong 1 phút)
var LK_MA = {};
function lkMaTQ(tu, den) {
  var k = tu + '|' + den, c = LK_MA[k];
  if (c && Date.now() - c.luc < 60000) return Promise.resolve(c.d);
  return goi('maTQ', { tu: tu, den: den }).then(function (d) { LK_MA[k] = { luc: Date.now(), d: d }; return d; });
}
function lkLyTen(d, x) { var l = (d.lyDo || []).filter(function (y) { return y.id === x.lyId })[0]; return l ? l.ten : (x.ly || '').split(' – ')[0] || 'Không ghi'; }
function lkLyThem(x) { var i = (x.ly || '').indexOf(' – '); return i > 0 ? x.ly.slice(i + 3) : ''; }
function lkGio(l) { return l ? thuNgay(l.slice(0, 10)) + ' ' + l.slice(11, 16) : ''; }

function lkPhien(d, chu) { return lkKem('ph', d, esc(chu)); }   // 24/12: mã đã dùng → đúng phiên khách dùng mã đó
// 1 dòng mã: trái = mã + lý do (+ ghi thêm) + người cấp; phải = tiền giảm + lúc dùng, phòng
function lkDongMa(x, d, p) {
  if (x.khongMa) return '<div class="lkMa"><div class="lkMaT"><div><span class="nhan">Giảm không qua mã</span></div><small>Quà khách thân thiết hoặc khuyến mãi trên máy</small></div><div class="lkMaP"><b>−' + tien(p.giam) + '</b><small>' + esc(p.luc.slice(11, 16)) + ' | ' + lkPhien({ luc: p.luc, phong: p.phong, ngay: p.luc.slice(0, 10) }, p.phong || p.may || '') + '</small></div></div>';
  var cap = !!x.cap, ly = cap ? lkLyTen(d, x) : '', them = lkLyThem(x);
  return '<div class="lkMa"><div class="lkMaT"><div><span class="lkSo">' + esc(x.ma) + '</span> ' +
    (cap ? '<span class="nhan vang">' + esc(ly) + '</span>' : x.tt ? '<span class="nhan do">Không lấy qua app NV</span>' : '<span class="nhan do">Không có trong kho mã</span>') + '</div>' +
    (them ? '<div class="lkGhi">“' + esc(them) + '”</div>' : '') +
    '<small>' + (cap ? '<span class="cum">Cấp: <b>' + esc(x.boi || '?') + '</b></span> <span class="cum">| ' + esc(x.cn || '') + '</span> <span class="cum">| ' + esc(lkGio(x.cap)) + '</span>' : x.tt ? 'Mã ra ngoài không qua app NV hay phiếu in' : 'Mã cũ (Bella/Unibooth) hoặc mã dự phòng') + '</small></div>' +
    '<div class="lkMaP"><b' + (p || x.tt === 'Đã dùng' ? '>−' : ' class="lkChua">') + tien((p && p.giam) || x.giam || x.gia) + '</b><small>' + (p ? lkPhien({ ma: x.ma, ngay: p.luc.slice(0, 10) }, p.luc.slice(11, 16) + ' | ' + (p.phong || p.may || '')) : x.dung ? lkPhien({ ma: x.ma, ngay: x.dung.slice(0, 10) }, lkGio(x.dung) + (x.mayCn ? ' | ' + x.mayCn : '')) : esc(x.tt || '')) + '</small></div></div>';
}
function lkTomLy(ds, d) {   // hàng tóm tắt: lý do → số mã, tiền
  var m = {}; ds.forEach(function (r) { var t = r.x.khongMa ? 'Giảm không qua mã' : r.x.cap ? lkLyTen(d, r.x) : r.x.tt ? 'Không lấy qua app NV' : 'Không có trong kho mã'; var o = m[t] || (m[t] = { n: 0, t: 0 }); o.n++; o.t += r.giam; });
  return '<div class="lkTom">' + Object.keys(m).sort(function (a, b) { return m[b].t - m[a].t }).map(function (t) { return '<span class="cum"><b>' + esc(t) + '</b> ' + m[t].n + ' mã | ' + tien(m[t].t) + '</span>' }).join('') + '</div>';
}

// ---------- Tổng quan › Mã ưu đãi
function nganMaTq() {
  var k = kyTq(), ky = (KY_TQ.filter(function (x) { return x[0] === TQK })[0] || ['', ''])[1], cn = TQC === 'tat' ? 'Tất cả chi nhánh' : TQC;
  var ps = locTq(k.tu, k.den).filter(function (p) { return !p.them && p.giam > 0; }).sort(function (a, b) { return a.luc < b.luc ? 1 : -1 });
  var tong = ps.reduce(function (s, p) { return s + p.giam }, 0);
  nganDangTai('Mã ưu đãi đã dùng', ky + ' | ' + cn);
  lkMaTQ(k.tu, k.den).then(function (d) {
    var theoMa = {}; d.ds.forEach(function (x) { theoMa[x.ma] = x; });
    var rows = ps.map(function (p) { return { p: p, x: !p.ma ? { khongMa: 1 } : theoMa[p.ma] || { ma: p.ma, gia: p.giam }, giam: p.giam } });
    var h = '<div class="lkTong"><span>' + rows.length + ' phiên dùng mã</span><b>−' + tien(tong) + '</b></div>' + (rows.length ? lkTomLy(rows, d) : '');
    h += rows.length ? rows.map(function (r) { return lkDongMa(r.x, d, r.p) }).join('') : '<p class="nho">Không phiên nào dùng mã ưu đãi trong kỳ này.</p>';
    h += '<button class="n lkDi" onclick="dongNgan();MA_KY=\'' + (TQK === 'qua' ? '7' : TQK) + '\';MA_CN=\'' + (TQC === 'tat' ? '' : TQC) + '\';tab(\'ma\')">Mở tab Mã ưu đãi ›</button>';
    $('nganNoi').innerHTML = h;
  }, function (e) { $('nganNoi').innerHTML = '<p class="nho">' + esc(e.message) + '</p>'; });
}

// ---------- Phiên chụp › số mã → chi tiết 1 mã
function nganMa1(ma, luc) {
  var den = (luc || '').slice(0, 10) || new Date().toISOString().slice(0, 10);
  nganDangTai('Mã ' + ma, 'Dùng ' + lkGio(luc));
  lkMaTQ(den, den).then(function (d) {
    var x = d.ds.filter(function (y) { return y.ma === ma })[0];
    $('nganNoi').innerHTML = x ? lkDongMa(x, d) + '<dl class="lkDl"><dt>Mệnh giá</dt><dd>' + tien(x.gia) + '</dd><dt>Lý do cấp</dt><dd>' + esc(x.cap ? x.ly || lkLyTen(d, x) : 'Không ai lấy trên app NV') + '</dd>' +
      (x.cap ? '<dt>Người cấp</dt><dd>' + esc(x.boi) + ' | ' + esc(x.cn) + ' | ' + esc(lkGio(x.cap)) + '</dd>' : '') + '<dt>Khách dùng</dt><dd>' + esc(lkGio(x.dung)) + (x.mayCn ? ' | máy ' + esc(x.mayCn) : '') + '</dd></dl>'
      : '<p class="nho">Mã này không có trong kho mã app MirafilmBooth (mã cũ Bella/Unibooth hoặc mã dự phòng).</p>';
  }, function (e) { $('nganNoi').innerHTML = '<p class="nho">' + esc(e.message) + '</p>'; });
}

// ---------- Tab Mã ưu đãi › bấm dòng thống kê → các mã của nhóm (kieu: cn | ly | nv | dung)
function nganMaNhom(kieu, gt) {
  var d = MA_D, k = khoang(MA_KY); if (!d) return;
  var trong = function (l) { return l && l.slice(0, 10) >= k.tu && l.slice(0, 10) <= k.den; };
  var ds = d.ds.filter(function (x) { return !MA_CN || x.cnTK === MA_CN; });
  ds = kieu === 'dung' ? ds.filter(function (x) { return x.tt === 'Đã dùng' && trong(x.dung) }) : ds.filter(function (x) { return x.cap && trong(x.cap) });
  if (kieu === 'cn') ds = ds.filter(function (x) { return (x.cnTK || '?') === gt });
  if (kieu === 'ly') ds = ds.filter(function (x) { return maLyTen(x) === gt });
  if (kieu === 'nv') ds = ds.filter(function (x) { return x.boi === gt });
  ds.sort(function (a, b) { return (b.dung || b.cap) < (a.dung || a.cap) ? -1 : 1 });
  var dung = ds.filter(function (x) { return x.tt === 'Đã dùng' }), tg = dung.reduce(function (s, x) { return s + (x.giam || x.gia) }, 0);
  var tieu = kieu === 'dung' ? 'Mã khách đã dùng' : kieu === 'ly' ? 'Lý do: ' + gt : kieu === 'nv' ? 'Mã do ' + gt + ' cấp' : 'Mã cấp ở ' + gt;
  var h = '<div class="lkTong"><span>' + ds.length + ' mã' + (kieu === 'dung' ? '' : ' | ' + dung.length + ' khách đã dùng') + '</span><b>−' + tien(tg) + '</b></div>' +
    (ds.length ? ds.map(function (x) { return lkDongMa(x, d) }).join('') : '<p class="nho">Không có mã.</p>');
  var ky = { nay: 'Hôm nay', '7': '7 ngày', thang: 'Tháng này', thangtruoc: 'Tháng trước' }[MA_KY] || '';
  moNgan(tieu, ky + ' | ' + (MA_CN || 'Tất cả chi nhánh'), h);
}

// ---------- Hàng tab con: nút ☰ mở danh sách dọc (điện thoại)
var MO_TA_TAB = { tq: 'Doanh thu, phiên, 3 chi nhánh', cc: 'Doanh thu theo chốt ca, dự báo tháng', ds: 'Lệch tiền mặt từng ca', hd: 'Hoá đơn chi, chi từ két',
  ph: 'Từng lượt chụp, ảnh khách, thanh toán', sb: 'Khách nào xong, khách nào cần nhắc', st: 'Ảnh khách đồng ý đăng story', kq: 'Khách quay lại, quà đã phát', at: 'Gợi ý tuần, số liệu phiên, hành vi khách',
  vc: 'Ai đang trong ca, vị trí vào ca', ma: 'Kho mã, lý do cấp, ai cấp', dp: 'Làm tay khi hệ thống đứng', dt: 'Điểm nhân viên theo tuần', gy: 'Góp ý khách dưới album',
  dg: 'Soi camera, khách bí mật, review Google', tb: 'Bảng thông báo app NV', tk: 'Tài khoản vào /booth', may: 'Máy chụp, màu, cài đặt máy', gia: 'Giá và khung ảnh', dv: 'Giới hạn gói dịch vụ' };
function veGopThanh(t, con) {
  var g = $('gopThanh');
  g.hidden = con.length < 2; g.classList.remove('doc');
  if (con.length < 2) { g.innerHTML = ''; return; }
  g.innerHTML = '<div class="gopCuon">' + con.map(function (x) { return '<button class="' + (x[0] === t ? 'on' : '') + '" onclick="tab(\'' + x[0] + '\')">' + esc(x[1]) + '</button>' }).join('') + '</div>' +
    '<button class="gopNutDoc" aria-label="Xem các tab dạng danh sách" aria-expanded="false" onclick="gopDoc(event)"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button>' +
    '<div class="gopDs" role="menu">' + con.map(function (x) {
      return '<button role="menuitem" class="' + (x[0] === t ? 'on' : '') + '" onclick="tab(\'' + x[0] + '\')"><span>' + esc(x[1]) + (MO_TA_TAB[x[0]] ? '<small>' + esc(MO_TA_TAB[x[0]]) + '</small>' : '') + '</span>' + (x[0] === t ? '<i aria-hidden="true">✓</i>' : '') + '</button>' }).join('') + '</div>';
  var c = g.querySelector('.gopCuon'), on = c.querySelector('.on'); c.scrollLeft = on ? Math.max(0, on.offsetLeft - 40) : 0;
}
function gopDoc(e) {
  if (e) e.stopPropagation();
  var g = $('gopThanh'), mo = !g.classList.contains('doc');
  g.classList.toggle('doc', mo); g.querySelector('.gopNutDoc').setAttribute('aria-expanded', mo ? 'true' : 'false');
}
document.addEventListener('click', function (e) { var g = $('gopThanh'); if (g && g.classList.contains('doc') && !g.contains(e.target)) gopDoc(); });
