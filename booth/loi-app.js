// 23/12/2026 /booth › Máy & giá › Sổ lỗi (chỉ admin): lỗi máy booth, app quầy, app NV, web, máy chủ tự gửi về, lỗi giống nhau gộp 1 dòng.
//  • Danh sách lỗi: bấm vào dòng để xem từng lần + nhật ký kèm theo; Đang xử lý / Đã sửa / Bỏ qua. Đã sửa mà gặp lại thì tự mở lại.
//  • Đề xuất của agent (nguyên nhân, cách sửa): Duyệt thì Claude làm bản sửa nháp, chưa duyệt thì không làm gì. Đưa lên chạy thật vẫn hỏi riêng.
//  • Báo cáo máy: mỗi máy tự gửi mỗi giờ, không cần ai mở máy từ xa. Bấm dòng để xem lỗi trong ngày của máy đó.
// Máy chủ (cloudflare/src/loi-app.js): btQL loiDS {tt,nguon} · loiXem {k} · loiTT {k,tt,ghi} · loiDuyet {k,luc,ok,ghi} · loiBC {ngay}
/* global $, esc, goi, bao, dangTai */
/* exported veLoi, loiMo, loiTT, loiDuyet, loiLoc, loiBcNgay, loiBcMo */
var LOI = null, LOI_BC = null, LOI_LOC = { tt: 'mo', nguon: '' }, LOI_CT = null, LOI_NGAY = 0, LOI_BCM = '', LOI_NHAP = {};   // LOI_NHAP: ghi chú đang gõ dở, giữ khi vẽ lại
var LOI_TT = { moi: 'Mới', dang: 'Đang xử lý', xong: 'Đã sửa', bo: 'Bỏ qua' }, LOI_MUC = { do: ['Khách bị ngắt', 'do'], cam: ['Cần sửa', 'cam'], vang: ['Theo dõi', 'vang'] };
var LOI_DX = { cho: ['Chờ anh duyệt', 'vang'], duyet: ['Claude sẽ sửa', 'la'], khong: ['Không sửa', ''], nhap: ['Có bản nháp', 'la'] }, LOI_NOI = { booth: 'App booth', quay: 'App quầy CN2', web: 'Trang web và app NV', maychu: 'Máy chủ', tay: 'Việc tại tiệm' };
var LOI_NGUON = [['', 'Tất cả nơi'], ['booth', 'Máy booth'], ['sb', 'PC phòng selfbooth'], ['quay', 'PC quầy CN2'], ['nv', 'App nhân viên'], ['quantri', 'Trang /booth'], ['vanphong', 'Văn phòng ảo'], ['web', 'Web khách'], ['maychu', 'Máy chủ']];
function loiGio(ms, day) { var t = new Date(ms + 7 * 3600e3).toISOString(), h = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10); return t.slice(11, day ? 19 : 16) + (t.slice(0, 10) === h ? '' : ' ' + t.slice(8, 10) + '/' + t.slice(5, 7)); }
function loiKhoaNgay(lui) { return new Date(Date.now() + 7 * 3600e3 - lui * 864e5).toISOString().slice(0, 10); }
function veLoi() {
  dangTai('loi');
  Promise.all([goi('loiDS', LOI_LOC), goi('loiBC', { ngay: loiKhoaNgay(LOI_NGAY) }), LOI_CT ? goi('loiXem', { k: LOI_CT.k }).catch(function () { return null }) : null]).then(function (r) { LOI = r[0]; LOI_BC = r[1]; LOI_CT = r[2]; loiVe(); }, function (e) { $('loi').innerHTML = ''; bao(e.message); });
}
function loiOp(ds, v) { return ds.map(function (x) { return '<option value="' + x[0] + '"' + (String(x[0]) === String(v) ? ' selected' : '') + '>' + esc(x[1]) + '</option>' }).join(''); }
function loiVe() {
  var d = LOI, dem = d.dem || {}, cho = d.ds.filter(function (x) { return x.dx_tt === 'cho' }).length, bat = { mo: [(dem.moi || 0) + (dem.dang || 0), 'Chưa xong'], xong: [dem.xong || 0, 'Đã sửa'], bo: [dem.bo || 0, 'Bỏ qua'] };
  $('loi').innerHTML = '<h2>Sổ lỗi</h2><p class="nho">Máy booth, app và web tự gửi lỗi về đây. Lỗi giống nhau gộp 1 dòng. Khách đang chụp mà bị ngắt thì báo ngay trên điện thoại anh.</p>' + (cho ? '<p class="loiCho">' + cho + ' đề xuất sửa đang chờ anh duyệt</p>' : '') +
    '<div class="chip locTq"><select aria-label="Trạng thái" onchange="loiLoc(\'tt\',this.value)">' + loiOp(['mo', 'xong', 'bo'].map(function (k) { return [k, bat[k][1] + ' (' + bat[k][0] + ')'] }), LOI_LOC.tt) + '</select>' +
    '<select aria-label="Nơi xảy ra" onchange="loiLoc(\'nguon\',this.value)">' + loiOp(LOI_NGUON, LOI_LOC.nguon) + '</select></div>' +
    '<div class="the loiDs">' + (d.ds.map(loiDong).join('') || '<p class="nho">' + (LOI_LOC.tt === 'mo' ? 'Không có lỗi nào chưa xong trong 14 ngày.' : 'Không có lỗi nào.') + '</p>') + '</div>' + loiBcHtml();
}
function loiDong(x) {
  var may = Object.keys(x.may || {}).sort(function (a, b) { return x.may[b] - x.may[a] }), mo = LOI_CT && LOI_CT.k === x.k;
  return '<div class="vgDong vg-' + x.muc + ' loiDong"><div class="vgNd"><button class="loiNut" data-nut="tu-do" aria-expanded="' + mo + '" onclick="loiMo(\'' + x.k + '\')"><span class="vgTieu">' + esc(x.tieu) + '</span>' +
    '<span class="nho">' + esc(x.ten_nguon) + ' | ' + x.n + ' lần | gần nhất ' + loiGio(x.cuoi) + (may.length ? ' | ' + esc(may.slice(0, 3).map(function (m) { return m + (x.may[m] > 1 ? ' ×' + x.may[m] : '') }).join(', ')) + (may.length > 3 ? ' và ' + (may.length - 3) + ' nơi khác' : '') : '') + '</span>' +
    (x.dx_tt === 'cho' && !mo ? '<span class="vgLam">Đề xuất: ' + esc(x.dx.cach_sua) + '</span>' : x.ghi ? '<span class="vgLam">' + esc(x.ghi) + '</span>' : '') + '</button>' + (mo ? loiCt(LOI_CT) : '') + '</div>' +
    '<div class="loiNhan"><span class="nhan ' + LOI_MUC[x.muc][1] + '">' + LOI_MUC[x.muc][0] + '</span>' + (LOI_DX[x.dx_tt] ? '<span class="nhan ' + LOI_DX[x.dx_tt][1] + '">' + (x.dx_tt === 'duyet' && x.dx.noi_sua === 'tay' ? 'Anh làm' : LOI_DX[x.dx_tt][0]) + '</span>' : x.tt === 'dang' ? '<span class="nhan">Đang xử lý</span>' : '') + '</div></div>';
}
function loiDx(x) {   // đề xuất do agent ghi (máy chủ: deXuat / banNhap)
  var d = x.dx; if (!d) return '';
  var tay = d.noi_sua === 'tay', dong = function (ten, nd) { return nd ? '<dt>' + ten + '</dt><dd>' + esc(nd) + '</dd>' : '' }, pr = /^https:\/\/github\.com\/mirafilm\/[\w.-]+\/pull\/\d+$/.test(d.link || '') ? d.link : '';
  return '<div class="loiDx"><b>Đề xuất của agent</b><dl>' + dong(d.chac ? 'Nguyên nhân' : 'Nguyên nhân (mới là phỏng đoán)', d.nguyen_nhan) + dong(tay ? 'Cách làm' : 'Cách sửa', d.cach_sua) + dong('Ảnh hưởng', d.anh_huong) + dong('Sửa ở', LOI_NOI[d.noi_sua]) + dong('Bản nháp', d.tom_tat) + '</dl>' +
    (x.dx_tt === 'cho' ? '<div class="hang"><button class="n chinh" onclick="loiDuyet(\'' + x.k + '\',true)">' + (tay ? 'Duyệt, anh làm' : 'Duyệt cho Claude sửa') + '</button><button class="n nhat" onclick="loiDuyet(\'' + x.k + '\',false)">Không sửa</button></div>' + (tay ? '' : '<p class="nho">Duyệt thì Claude làm bản nháp và thử. Đưa lên chạy thật vẫn hỏi anh.</p>') :
      x.dx_tt === 'duyet' && !tay ? '<p class="nho">Anh đã duyệt. Claude sửa ở lượt chạy tới, xong sẽ gắn bản nháp vào đây.</p>' : pr ? '<p><a href="' + pr + '" target="_blank" rel="noopener">Xem bản nháp</a></p>' : '') + '</div>';
}
function loiDuyet(k, ok) {
  goi('loiDuyet', { k: k, luc: LOI_CT.dx.luc, ok: ok, ghi: $('loiGhi').value.trim() }).then(function (d) { LOI_CT = ok ? d : null; delete LOI_NHAP[k]; bao(ok ? 'Đã duyệt' : 'Đã bỏ qua', true); veLoi(); }, function (e) { bao(e.message); veLoi(); });
}
function loiCt(x) {
  var nut = function (tt, ten, lop) { return x.tt === tt ? '' : '<button class="n ' + lop + '" onclick="loiTT(\'' + x.k + '\',\'' + tt + '\')">' + ten + '</button>' };
  return '<div class="loiCt">' + loiDx(x) + (x.cho ? '<p class="nho">Chỗ lỗi: ' + esc(x.cho) + '</p>' : '') +
    '<label class="nho">' + (x.dx_tt === 'cho' ? 'Ghi chú, dặn thêm cho Claude' : 'Ghi chú (nguyên nhân, bản đã sửa)') + '<input id="loiGhi" oninput="LOI_NHAP[\'' + x.k + '\']=this.value" value="' + esc(x.k in LOI_NHAP ? LOI_NHAP[x.k] : x.ghi || '').replace(/"/g, '&quot;') + '" maxlength="300"></label>' +
    '<div class="hang">' + nut('dang', 'Đang xử lý', 'nhat') + nut('xong', 'Đã sửa', x.dx_tt === 'cho' ? 'nhat' : 'chinh') + (x.dx_tt === 'cho' ? '' : nut('bo', 'Bỏ qua', 'nhat')) + (x.tt === 'xong' || x.tt === 'bo' ? nut('moi', 'Mở lại', 'nhat') : '') + '</div>' +
    (x.lan || []).map(function (l, i) { return '<details' + (i ? '' : ' open') + '><summary>' + loiGio(l.luc, 1) + ' | ' + esc(l.may || '') + (l.ban ? ' | bản ' + esc(l.ban) : '') + '</summary><pre class="loiNk" tabindex="0">' + esc(l.nd || 'Không có nhật ký kèm theo') + '</pre></details>' }).join('') + '</div>';
}
function loiMo(k) {
  if (LOI_CT && LOI_CT.k === k) { LOI_CT = null; loiVe(); return; }
  goi('loiXem', { k: k }).then(function (d) { LOI_CT = d; loiVe(); }, function (e) { bao(e.message) });
}
function loiTT(k, tt) {
  goi('loiTT', { k: k, tt: tt, ghi: $('loiGhi').value.trim() }).then(function () { LOI_CT = null; delete LOI_NHAP[k]; bao(''); veLoi(); }, function (e) { bao(e.message) });
}
function loiLoc(o, v) { LOI_LOC[o] = v; LOI_CT = null; veLoi(); }

// ---------- báo cáo ngày của từng máy ----------
function loiBcNgay(v) { LOI_NGAY = +v; LOI_BCM = ''; veLoi(); }
function loiBcMo(m) { LOI_BCM = LOI_BCM === m ? '' : m; loiVe(); }
function loiBcHtml() {
  var ds = LOI_BC.ds, ngat = function (b) { return (b.vang || 0) + (b.treo || 0) + (b.mat_dien || 0) }, ngay = [0, 1, 2, 3, 4, 5, 6].map(function (i) { var t = loiKhoaNgay(i); return [i, i ? (i === 1 ? 'Hôm qua' : t.slice(8) + '/' + t.slice(5, 7)) : 'Hôm nay'] });
  return '<h3 class="loiH3">Báo cáo máy</h3><p class="nho">Mỗi máy đang bật tự gửi 1 giờ/lần. Máy tắt giữa chừng thì gửi bù lúc bật lại.</p><div class="chip locTq"><select aria-label="Ngày" onchange="loiBcNgay(this.value)">' + loiOp(ngay, LOI_NGAY) + '</select></div>' +
    '<div class="the" style="padding:6px 12px"><table class="gyBang loiBang"><tr><th>Máy</th><th class="r">Lượt</th><th class="r">Tắt ngang</th><th class="r">Dòng lỗi</th></tr>' + ds.map(function (x) {
      var b = x.bc, mo = LOI_BCM === x.may, dau = '<td><button class="loiNut" data-nut="tu-do"' + (b ? ' aria-expanded="' + mo + '" onclick="loiBcMo(\'' + esc(x.may) + '\')"' : ' disabled') + '><b>' + esc(x.phong) + '</b><span class="nho">' + esc(x.cn) + (b ? ' | gửi ' + loiGio(x.luc) : ' | chưa gửi báo cáo') + '</span></button></td>';
      if (!b) return '<tr class="loiMo">' + dau + '<td class="r">–</td><td class="r">–</td><td class="r">–</td></tr>';
      return '<tr>' + dau + '<td class="r">' + (b.luot || 0) + '</td><td class="r' + (ngat(b) ? ' loiDo' : '') + '">' + ngat(b) + '</td><td class="r">' + (b.loi || 0) + '</td></tr>' + (mo ? '<tr class="loiBcCt"><td colspan="4">' + loiBcCt(b) + '</td></tr>' : '');
    }).join('') + '</table></div>';
}
function loiBcCt(b) {
  var so = [['Mở app', b.mo], ['Tự văng', b.vang], ['Bị treo', b.treo], ['Tắt đột ngột', b.mat_dien], ['Lỗi máy in', b.in_loi], ['Lỗi máy ảnh', b.anh_loi], ['Lỗi mạng', b.mang_loi], ['Lỗi màn hình', b.js]].filter(function (x) { return x[1] }).map(function (x) { return x[0] + ' ' + x[1] });
  if (b.phut) so.push('Chạy ' + (b.phut >= 60 ? Math.floor(b.phut / 60) + ' giờ ' : '') + b.phut % 60 + ' phút'); if (b.o_trong != null) so.push('Ổ đĩa còn ' + b.o_trong + ' GB'); if (b.ban) so.push('Bản ' + b.ban);
  return '<p class="nho">' + esc(so.join(' | ')) + '</p>' + (b.su_kien && b.su_kien.length ? '<ul class="loiUl">' + b.su_kien.map(function (s) { return '<li>' + esc(s) + '</li>' }).join('') + '</ul>' : '') +
    (b.dong && b.dong.length ? '<ul class="loiUl">' + b.dong.map(function (d) { return '<li>' + esc(d[0]) + '<span class="nho">' + d[1] + ' lần, gần nhất ' + esc(d[2]) + '</span></li>' }).join('') + '</ul>' : '<p class="nho">Không có dòng lỗi nào.</p>');
}
