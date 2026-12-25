// 16/12 /booth › Vận hành › Dự phòng (Hào duyệt "Làm cả 5 lỗ hổng + sheet Dự phòng"): khi dịch vụ cốt lõi đứng, nhân viên chuyển sang làm tay.
// Admin + quản lý (chi nhánh mình). Máy chủ (may-chu cloudflare/src/du-phong.js): btQL dp → { hd[{cn,bat,dung,tu,ai,ly,cs,kiem,tay}], mdp[{cn,con,dung,tao,boi}], sheet, tai_lieu }
//   dpDung { cn, bat, ly } tạm dừng / bật lại hoá đơn tự động · dpMdp { cn } tạo bộ 20 mã dự phòng mới (mã cũ chưa dùng bị huỷ).
/* global $, esc, goi, bao, TOI, mucGon */
/* exported veDp, dpDung, dpBat, dpMdp, dpIn */
var DP = null;
function dpGio(s) { if (!s) return ''; var t = new Date(s * 1000 + 7 * 3600e3).toISOString(); return t.slice(11, 16) + ' ' + t.slice(8, 10) + '/' + t.slice(5, 7); }
function dpTien(n) { return String(Math.round(n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
function dpMa(m) { return m.slice(0, 4) + ' ' + m.slice(4); }
function dpThe(x) {
  var k = x.kiem, kiem = !x.bat ? '<span class="nho">Chi nhánh này chưa bật hoá đơn tự động (xuất tay như cũ).</span>'
    : !k ? '<span class="nho">Chưa có lần kiểm sáng nào (máy chủ kiểm 8:05 mỗi ngày).</span>'
    : '<span class="nhan ' + (k.ok ? 'la' : k.doc === false ? 'vang' : 'do') + '">' + (k.ok ? 'Đúng' : k.doc === false ? 'Không đọc được POS365' : 'Sai') + '</span> <span class="nho">Kiểm sáng ' + dpGio(k.luc) + ': ' + esc(k.nd || '') + '</span>';
  var tt = !x.bat ? '<span class="nhan">Không dùng</span>' : x.dung ? '<span class="nhan do">Đang tạm dừng</span>' : '<span class="nhan la">Đang tự xuất</span>';
  var h = '<div class="the dpThe' + (x.dung ? ' dpDung' : '') + '"><div class="dpDau"><h3>' + esc(x.cn) + '</h3>' + tt + '</div>';
  if (x.dung) h += '<p class="dpLy">Từ <b>' + dpGio(x.tu) + '</b> · ' + esc(x.ai) + '<br>' + esc(x.ly) + '</p><p class="nho">Mọi CK vào TK công ty từ lúc dừng: nhân viên xuất hoá đơn tay. Máy chủ không tự xuất lại các khoản này kể cả khi bật lại.</p>';
  h += '<p class="dpKiem">' + kiem + '</p>';
  if (x.tay.n) h += '<p class="nho">24 giờ qua: ' + x.tay.n + ' khoản CK cần xuất tay, tổng ' + dpTien(x.tay.t) + '.</p>';
  if (x.bat) h += x.dung ? '<button class="n chinh" onclick="dpBat(\'' + x.cn + '\')">Bật lại hoá đơn tự động</button>'
    : '<div class="dpForm"><input id="dpLy' + x.cn + '" maxlength="160" placeholder="Lý do (VD: POS365 không đăng nhập được)"><button class="n do" onclick="dpDung(\'' + x.cn + '\')">Tạm dừng, chuyển xuất tay</button></div>';
  if (x.cs && x.cs.length) h += '<details class="dpCs"><summary>Các lần tạm dừng gần đây</summary>' + x.cs.map(function (c) { return '<div class="nho">' + dpGio(c[0]) + ' → ' + dpGio(c[1]) + ' · ' + esc(c[2] || '') + ' · ' + esc(c[3] || '') + '</div>' }).join('') + '</details>';
  return h + '</div>';
}
function dpMdpThe(m) {
  var h = '<div class="the"><div class="dpDau"><h3>Mã dự phòng ' + esc(m.cn) + '</h3><span class="nhan ' + (m.con.length >= 5 ? 'la' : m.con.length ? 'vang' : 'do') + '">còn ' + m.con.length + ' mã</span></div>';
  h += '<p class="nho">Dùng 1 lần trên máy booth khi mất mạng: xác nhận đã thu tiền tại quầy, in lại, in test. Quản lý in ra giữ riêng, đọc mã cho nhân viên khi cần.' + (m.tao ? ' Bộ hiện tại tạo ' + esc(m.tao.slice(8, 10) + '/' + m.tao.slice(5, 7)) + ' bởi ' + esc(m.boi) + '.' : '') + '</p>';
  if (m.con.length) h += '<div class="dpLuoi">' + m.con.map(function (x) { return '<code>' + dpMa(x) + '</code>' }).join('') + '</div>';
  h += '<div class="dpNut"><button class="n" onclick="dpMdp(\'' + m.cn + '\')">' + (m.con.length ? 'Tạo bộ mới (huỷ mã cũ)' : 'Tạo 20 mã') + '</button>' + (m.con.length ? '<button class="n" onclick="dpIn(\'' + m.cn + '\')">In mã</button>' : '') + '</div>';
  if (m.dung.length) h += '<details class="dpCs"><summary>Đã dùng ' + m.dung.length + ' mã</summary>' + m.dung.map(function (d) { return '<div class="nho">' + dpMa(d.ma) + ' · ' + esc(String(d.luc).slice(0, 16)) + ' · ' + esc(d.may) + ' · ' + esc(d.viec) + '</div>' }).join('') + '</details>';
  return h + '</div>';
}
function dpVe(d) {
  DP = d;
  var h = '<h2>Dự phòng khi hệ thống đứng</h2><p class="nho" style="margin:-8px 0 14px">Khi POS365, SePay hoặc máy chủ lỗi: tạm dừng hoá đơn tự động để nhân viên xuất tay không bị trùng, dùng mã dự phòng trên máy booth khi mất mạng.' +
    (d.tai_lieu ? ' <a href="' + esc(d.tai_lieu) + '" target="_blank" rel="noopener">Kịch bản từng sự cố</a>.' : '') + (d.sheet ? ' <a href="' + esc(d.sheet) + '" target="_blank" rel="noopener">Sheet Dự phòng</a>.' : '') + '</p>';
  h += '<h3 class="dpNhom">Hoá đơn tự động</h3><div class="dpLuoiThe">' + d.hd.map(dpThe).join('') + '</div>';
  h += '<h3 class="dpNhom">Mã dự phòng máy booth</h3><div class="dpLuoiThe">' + d.mdp.map(dpMdpThe).join('') + '</div>';
  $('dp').innerHTML = h;
  // 24/12: 2 dòng (muc-gon.js), nhìn dòng là biết chi nhánh nào đang tạm dừng, kiểm sáng sai, sắp hết mã
  var luoi = $('dp').querySelectorAll('.dpLuoiThe'), cn = function (ds) { return ds.map(function (x) { return x.cn }).join(', ') }, bat = d.hd.filter(function (x) { return x.bat });
  var dung = bat.filter(function (x) { return x.dung }), kt = bat.filter(function (x) { return !x.dung && x.kiem && !x.kiem.ok }), chuaDoc = kt.filter(function (x) { return x.kiem.doc === false }), sai = kt.filter(function (x) { return x.kiem.doc !== false }), het = d.mdp.filter(function (m) { return !m.con.length }), it = d.mdp.filter(function (m) { return m.con.length && m.con.length < 5 });
  mucGon('dp', [
    { k: 'hd', ten: 'Hoá đơn tự động', el: [luoi[0]], tom: function () { return { tt: dung.length || sai.length ? 'do' : chuaDoc.length ? 'vang' : bat.length ? 'la' : '', chu: [dung.length ? cn(dung) + ' đang tạm dừng' : '', sai.length ? cn(sai) + ' kiểm sáng thấy sai' : '', chuaDoc.length ? cn(chuaDoc) + ' chưa đọc được POS365' : ''].filter(Boolean).join(' | ') || (bat.length ? cn(bat) + ' đang tự xuất' : 'Không dùng') } } },
    { k: 'mdp', ten: 'Mã dự phòng máy booth', el: [luoi[1]], tom: function () { return { tt: het.length ? 'do' : it.length ? 'vang' : 'la', chu: [het.length ? cn(het) + ' hết mã' : '', it.length ? cn(it) + ' sắp hết' : ''].filter(Boolean).join(' | ') || d.mdp.map(function (m) { return m.cn + ' ' + m.con.length + ' mã' }).join(' | ') } } }],
    { bo: [].slice.call($('dp').querySelectorAll('.dpNhom')) });
}
function dpGoi(lenh, a, hoi) {
  if (hoi && !confirm(hoi)) return;
  bao('Đang lưu…'); goi(lenh, a).then(function (d) { bao(''); dpVe(d); }, function (e) { bao(e.message) });
}
function dpDung(cn) {
  var ly = ($('dpLy' + cn) || {}).value || '';
  if (!ly.trim()) { bao('Ghi lý do tạm dừng'); return; }
  dpGoi('dpDung', { cn: cn, bat: true, ly: ly }, 'Tạm dừng hoá đơn tự động ' + cn + '? Nhân viên sẽ phải xuất tay mọi CK từ bây giờ. Máy chủ gửi tin vào nhóm Lark ' + cn + '.');
}
function dpBat(cn) { dpGoi('dpDung', { cn: cn, bat: false }, 'Bật lại hoá đơn tự động ' + cn + '? Các CK trong lúc dừng vẫn là xuất tay, máy chủ chỉ tự xuất CK từ bây giờ.'); }
function dpMdp(cn) {
  var m = DP && DP.mdp.filter(function (x) { return x.cn === cn })[0];
  dpGoi('dpMdp', { cn: cn }, m && m.con.length ? 'Tạo bộ mã mới cho ' + cn + '? ' + m.con.length + ' mã cũ chưa dùng sẽ hết hiệu lực (máy booth nhận bộ mới trong 2 phút).' : '');
}
function dpIn(cn) {
  var m = DP && DP.mdp.filter(function (x) { return x.cn === cn })[0]; if (!m) return;
  $('inMa').innerHTML = m.con.map(function (x) { return '<div class="phieu">MIRAFILM · ' + esc(cn) + '<br>Mã dự phòng máy booth<b>' + dpMa(x) + '</b>Dùng 1 lần khi mất mạng · quản lý giữ</div>' }).join('');
  setTimeout(function () { print(); }, 50);
}
function veDp() { $('dp').innerHTML = '<p class="nho">Đang tải…</p>'; goi('dp', {}).then(dpVe, function (e) { $('dp').innerHTML = '<p class="nho">' + esc(e.message) + '</p>'; }); }
void TOI;
