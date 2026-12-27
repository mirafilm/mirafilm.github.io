// 23/12/2026 /booth › Máy & giá › Sổ lỗi (chỉ admin): lỗi máy booth, app quầy, app NV, web, máy chủ tự gửi về, lỗi giống nhau gộp 1 dòng.
//  • Danh sách chia nhóm Chờ anh duyệt, Claude đang sửa, Cần xem tại máy, Mới, Theo dõi thêm. Bấm vào dòng để xem đề xuất, từng lần + nhật ký.
//  • 27/12 (Hào: "chỉ để option duyệt cho claude sửa thôi"): chỉ còn Duyệt cho Claude sửa và Bỏ qua. Bản sửa chạy thật rồi thì Claude tự chuyển sang Đã xong (máy chủ: dongLoi), gặp lại thì tự mở lại.
//  • Đề xuất của agent (nguyên nhân, cách sửa): Duyệt thì Claude làm bản sửa nháp, chưa duyệt thì không làm gì. Đưa lên chạy thật vẫn hỏi riêng.
//  • Báo cáo máy: mỗi máy tự gửi mỗi giờ, không cần ai mở máy từ xa. Bấm dòng để xem lỗi trong ngày của máy đó.
// Máy chủ (cloudflare/src/loi-app.js): btQL loiDS {tt,nguon} · loiXem {k} · loiTT {k,tt} · loiDuyet {k,luc,ok,ghi} · loiBC {ngay}
/* global moiNhat, lkKem, $, esc, goi, bao, dangTai */
/* exported veLoi, loiMo, loiTT, loiDuyet, loiLoc, loiBcNgay, loiBcMo */
var LOI = null, LOI_BC = null, LOI_LOC = { tt: 'mo', nguon: '' }, LOI_CT = null, LOI_NGAY = 0, LOI_BCM = '', LOI_PHONG = '', LOI_NHAP = {};   // LOI_NHAP: ghi chú đang gõ dở, giữ khi vẽ lại
var LOI_NOI = { booth: 'App booth', quay: 'App quầy CN2', web: 'Trang web và app NV', maychu: 'Máy chủ' };
var LOI_NGUON = [['', 'Tất cả nơi'], ['booth', 'Máy booth'], ['sb', 'PC phòng selfbooth'], ['quay', 'PC quầy CN2'], ['nv', 'App nhân viên'], ['quantri', 'Trang /booth'], ['vanphong', 'Văn phòng ảo'], ['web', 'Web khách'], ['maychu', 'Máy chủ']];
function loiGio(ms, day) { var t = new Date(ms + 7 * 3600e3).toISOString(), h = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10); return t.slice(11, day ? 19 : 16) + (t.slice(0, 10) === h ? '' : ' ' + t.slice(8, 10) + '/' + t.slice(5, 7)); }
function loiKhoaNgay(lui) { return new Date(Date.now() + 7 * 3600e3 - lui * 864e5).toISOString().slice(0, 10); }
function veLoi() {
  dangTai('loi');
  moiNhat('loi', Promise.all([goi('loiDS', LOI_LOC), goi('loiBC', { ngay: loiKhoaNgay(LOI_NGAY) }), LOI_CT ? goi('loiXem', { k: LOI_CT.k }).catch(function () { return null }) : null])).then(function (r) { LOI = r[0]; LOI_BC = r[1]; LOI_CT = r[2]; if (LOI_PHONG) { var mp = LOI_BC.ds.filter(function (x) { return x.phong === LOI_PHONG })[0]; LOI_BCM = mp ? mp.may : ''; } loiVe(); if (LOI_PHONG) { LOI_PHONG = ''; var bcM = $('loi').querySelector('.loiMay .loiCt, .loiBcDau'); if (bcM) (bcM.closest('.loiMay') || bcM).scrollIntoView({ block: 'center' }); } }, function (e) { $('loi').innerHTML = ''; bao(e.message); });
}
function loiOp(ds, v) { return ds.map(function (x) { return '<option value="' + x[0] + '"' + (String(x[0]) === String(v) ? ' selected' : '') + '>' + esc(x[1]) + '</option>' }).join(''); }
// 23/12 (Hào: dễ đọc trên điện thoại): chia nhóm theo việc cần làm, việc chờ duyệt lên đầu; dòng nào cũng chỉ câu lỗi + 1 dòng phụ, bấm mới mở chi tiết
function loiTay(x) { return !!x.dx && x.dx.noi_sua === 'tay' && x.tt !== 'xong' && x.tt !== 'bo'; }   // việc phải có người xem tại máy: không sửa mã nên không có nút duyệt
var LOI_NHOM = [['Chờ anh duyệt', function (x) { return x.dx_tt === 'cho' && !loiTay(x) }], ['Claude đang sửa', function (x) { return !loiTay(x) && (x.dx_tt === 'duyet' || x.dx_tt === 'nhap') }], ['Cần xem tại máy', loiTay], ['Mới', function (x) { return x.muc !== 'vang' }], ['Theo dõi thêm', function () { return true }]];
function loiVe() {
  var d = LOI, dem = d.dem || {}, bat = { mo: [(dem.moi || 0) + (dem.dang || 0), 'Chưa xong'], xong: [dem.xong || 0, 'Đã xong'], bo: [dem.bo || 0, 'Bỏ qua'] }, con = d.ds.slice();
  var nhom = LOI_LOC.tt !== 'mo' ? [['', con]] : LOI_NHOM.map(function (n) { var a = con.filter(n[1]); con = con.filter(function (x) { return a.indexOf(x) < 0 }); return [n[0], a] });
  $('loi').innerHTML = '<h2>Sổ lỗi</h2>' +
    '<div class="chip locTq"><select aria-label="Trạng thái" onchange="loiLoc(\'tt\',this.value)">' + loiOp(['mo', 'xong', 'bo'].map(function (k) { return [k, bat[k][1] + ' (' + bat[k][0] + ')'] }), LOI_LOC.tt) + '</select>' +
    '<select aria-label="Nơi xảy ra" onchange="loiLoc(\'nguon\',this.value)">' + loiOp(LOI_NGUON, LOI_LOC.nguon) + '</select></div>' +
    (d.ds.length ? nhom.map(function (n) { return n[1].length ? (n[0] ? '<h3 class="loiH3">' + n[0] + ' <span>' + n[1].length + '</span></h3>' : '') + '<div class="the loiDs">' + n[1].map(loiDong).join('') + '</div>' : '' }).join('') :
      '<div class="the loiDs"><p class="nho">' + (LOI_LOC.tt === 'mo' ? 'Không có lỗi nào chưa xong trong 14 ngày.' : 'Không có lỗi nào.') + '</p></div>') + loiBcHtml();
}
function loiMayTen(x) {   // "The Velvet Noir (CN1) ×2, The Reverie (CN2)"; web / máy chủ không có tên máy → chỉ nơi xảy ra
  var may = Object.keys(x.may || {}).sort(function (a, b) { return x.may[b] - x.may[a] });
  if (!/^(booth|sb|quay)$/.test(x.nguon) || !may.length) return x.ten_nguon;
  return may.slice(0, 2).map(function (m) { return m + (x.may[m] > 1 ? ' ×' + x.may[m] : '') }).join(', ') + (may.length > 2 ? ' và ' + (may.length - 2) + ' máy khác' : '');
}
function loiDong(x) {
  var mo = LOI_CT && LOI_CT.k === x.k, ket = x.tt === 'xong' && x.dx && x.dx.ket, nhan = ket ? (ket.kq === 'da_sua' ? ['Đã sửa', 'la'] : ket.kq === 'da_xu_ly' ? ['Đã xử lý tại máy', 'la'] : ['Không cần sửa', '']) : loiTay(x) || x.tt === 'xong' || x.tt === 'bo' ? null : x.dx_tt === 'duyet' ? ['Claude sẽ sửa', 'la'] : x.dx_tt === 'nhap' ? ['Có bản nháp', 'la'] : null;
  return '<div class="loiDong vg-' + x.muc + '"><button class="loiNut" data-nut="tu-do" aria-expanded="' + mo + '" onclick="loiMo(\'' + x.k + '\')"><span class="loiTen"><span class="vgTieu">' + esc(x.tieu) + '</span>' +
    (x.muc === 'do' || nhan ? '<span class="loiNhan">' + (x.muc === 'do' ? '<span class="nhan do">Khách bị ngắt</span>' : '') + (nhan ? '<span class="nhan ' + nhan[1] + '">' + nhan[0] + '</span>' : '') + '</span>' : '') +
    '<span class="nho">' + esc(loiMayTen(x)) + '</span><span class="nho">' + x.n + ' lần, gần nhất ' + loiGio(x.cuoi) + '</span>' + (x.ghi && !mo ? '<span class="nho">Ghi chú: ' + esc(x.ghi) + '</span>' : '') +
    '</span><i class="loiMui" aria-hidden="true"></i></button>' + (mo ? loiCt(LOI_CT) : '') + '</div>';
}
function loiGhiO(x) { return '<label class="nho">Dặn thêm cho Claude<input id="loiGhi" oninput="LOI_NHAP[\'' + x.k + '\']=this.value" value="' + esc(x.k in LOI_NHAP ? LOI_NHAP[x.k] : x.ghi || '').replace(/"/g, '&quot;') + '" maxlength="300"></label>'; }
function loiDx(x) {   // đề xuất do agent ghi (máy chủ: deXuat / banNhap / dongLoi)
  var d = x.dx || {}, ket = d.ket || {}, mo = x.tt !== 'xong' && x.tt !== 'bo', tay = loiTay(x), cho = x.dx_tt === 'cho' && mo && !tay, dong = function (ten, nd) { return nd ? '<dt>' + ten + '</dt><dd>' + esc(nd) + '</dd>' : '' }, pr = [ket.link, d.link].filter(function (l) { return /^https:\/\/github\.com\/mirafilm\/[\w.-]+\/pull\/\d+$/.test(l || '') })[0];
  var dl = dong('Kết quả', ket.ly_do) + dong('Bản sửa', d.tom_tat) + dong(d.noi_sua === 'tay' ? 'Cần xem' : 'Nên sửa', d.cach_sua) + dong(d.chac ? 'Vì sao lỗi' : 'Vì sao lỗi (mới là phỏng đoán)', d.nguyen_nhan) + dong('Ảnh hưởng', d.anh_huong) + dong('Sửa ở', d.noi_sua === 'tay' ? '' : LOI_NOI[d.noi_sua]) + dong('Ghi chú', cho ? '' : x.ghi);
  var cau = !mo ? '' : cho ? 'Claude sẽ làm bản nháp và thử. Đưa lên chạy thật vẫn hỏi anh.' : tay ? 'Việc này cần người xem tại máy, Claude không sửa từ xa được. Hết lỗi thì Claude chuyển sang Đã xong.' : x.dx_tt === 'duyet' ? 'Anh đã duyệt. Claude sửa ở lượt chạy tới, xong sẽ gắn bản nháp vào đây.' : x.dx_tt === 'nhap' ? 'Bản sửa chưa ghi nhận chạy thật. Lên rồi thì Claude chuyển sang Đã xong.' : 'Claude chưa đọc lỗi này. Lượt đọc 8:37 mỗi sáng sẽ ghi đề xuất để anh duyệt.';
  cau = cau && '<p class="nho loiCau">' + cau + '</p>';
  return '<div class="loiDx">' + (dl ? '<dl>' + dl + '</dl>' : '') + (pr ? '<p><a href="' + pr + '" target="_blank" rel="noopener">' + (ket.link ? 'Xem bản sửa' : 'Xem bản nháp') + '</a></p>' : '') +
    (cho ? loiGhiO(x) : cau) + '<div class="loiNutHai">' + (cho ? '<button class="n chinh" onclick="loiDuyet(\'' + x.k + '\',true)">Duyệt cho Claude sửa</button><button class="n nhat" onclick="loiDuyet(\'' + x.k + '\',false)">Bỏ qua</button>' :
      mo ? '<button class="n nhat" onclick="loiTT(\'' + x.k + '\',\'bo\')">Bỏ qua</button>' : '<button class="n nhat" onclick="loiTT(\'' + x.k + '\',\'moi\')">Mở lại</button>') + '</div>' + (cho ? cau : '') + '</div>';
}
function loiDuyet(k, ok) {
  goi('loiDuyet', { k: k, luc: LOI_CT.dx.luc, ok: ok, ghi: $('loiGhi').value.trim() }).then(function (d) { LOI_CT = ok ? d : null; delete LOI_NHAP[k]; bao(ok ? 'Đã duyệt' : 'Đã chuyển sang Bỏ qua', true); veLoi(); }, function (e) { bao(e.message); veLoi(); });
}
function loiCt(x) {
  return '<div class="loiCt">' + loiDx(x) +
    '<details class="loiKt"><summary>Nhật ký để dò lỗi</summary>' + (x.cho ? '<p class="nho">Chỗ lỗi: ' + esc(x.cho) + '</p>' : '') +
    (x.lan || []).map(function (l) { return '<p class="nho">' + loiGio(l.luc, 1) + ' | ' + loiPhien(l) + (l.ban ? ' | bản ' + esc(l.ban) : '') + '</p><pre class="loiNk" tabindex="0">' + esc(l.nd || 'Không có nhật ký kèm theo') + '</pre>' }).join('') + '</details></div>';
}
function loiPhien(l) {   // 24/12: lỗi ở máy chụp → phiên gần lúc lỗi nhất của phòng đó
  var m = /^(The [^(|]+?)\s*(\(|$)/.exec(l.may || ''), g = new Date(l.luc + 7 * 3600e3).toISOString().replace('T', ' ').slice(0, 19);
  return m ? lkKem('ph', { phong: m[1], ngay: g.slice(0, 10), luc: g }, esc(l.may)) : esc(l.may || '');
}
function loiMo(k) {
  if (LOI_CT && LOI_CT.k === k) { LOI_CT = null; loiVe(); return; }
  goi('loiXem', { k: k }).then(function (d) { LOI_CT = d; loiVe(); }, function (e) { bao(e.message) });
}
function loiTT(k, tt) {
  goi('loiTT', { k: k, tt: tt }).then(function () { LOI_CT = null; delete LOI_NHAP[k]; bao(tt === 'bo' ? 'Đã chuyển sang Bỏ qua' : 'Đã mở lại', true); veLoi(); }, function (e) { bao(e.message) });
}
function loiLoc(o, v) { LOI_LOC[o] = v; LOI_CT = null; veLoi(); }

// ---------- báo cáo ngày của từng máy ----------
function loiBcNgay(v) { LOI_NGAY = +v; LOI_BCM = ''; veLoi(); }
function loiBcMo(m) { LOI_BCM = LOI_BCM === m ? '' : m; loiVe(); }
function loiBcHtml() {   // máy có chuyện lên trước, máy bình thường gom 1 dòng
  var ngat = function (b) { return (b.vang || 0) + (b.treo || 0) + (b.mat_dien || 0) }, ngay = [0, 1, 2, 3, 4, 5, 6].map(function (i) { var t = loiKhoaNgay(i); return [i, i ? (i === 1 ? 'Hôm qua' : t.slice(8) + '/' + t.slice(5, 7)) : 'Hôm nay'] });
  var ds = LOI_BC.ds, co = ds.filter(function (x) { return x.bc }), chua = ds.filter(function (x) { return !x.bc }), xau = co.filter(function (x) { return ngat(x.bc) || x.bc.loi }).sort(function (a, b) { return ngat(b.bc) - ngat(a.bc) || b.bc.loi - a.bc.loi }), tot = co.filter(function (x) { return xau.indexOf(x) < 0 });
  var dong = function (x) {
    var b = x.bc, mo = LOI_BCM === x.may, n = ngat(b);
    return '<div class="loiDong loiMay' + (n ? ' vg-do' : '') + '"><button class="loiNut" data-nut="tu-do" aria-expanded="' + mo + '" onclick="loiBcMo(\'' + esc(x.may) + '\')"><span class="loiTen"><span class="vgTieu">' + esc(x.phong) + '</span><span class="nho">' + esc(x.cn) + ' | ' + (b.luot || 0) + ' lượt | gửi ' + loiGio(x.luc) + '</span>' +
      (n || b.loi ? '<span class="nho">' + (n ? '<b class="loiDo">Bị ngắt ' + n + ' lần</b>' : '') + (n && b.loi ? ', ' : '') + (b.loi ? b.loi + ' dòng lỗi' : '') + '</span>' : '') + '</span><i class="loiMui" aria-hidden="true"></i></button>' + (mo ? '<div class="loiCt loiBcCt">' + loiBcCt(b) + '<div class="lkHang">' + lkKem('ph', { phong: x.phong, ngay: loiKhoaNgay(LOI_NGAY) }, 'Phiên hôm đó ›', 'n') + lkKem('may', { phong: x.phong }, 'Máy chụp ›', 'n') + '</div></div>' : '') + '</div>';
  };
  return '<div class="loiBcDau"><h3 class="loiH3">Báo cáo máy</h3><div class="chip"><select aria-label="Ngày" onchange="loiBcNgay(this.value)">' + loiOp(ngay, LOI_NGAY) + '</select></div></div>' +
    '<div class="the loiDs">' + xau.map(dong).join('') + (tot.length ? '<details class="loiKt"' + (xau.length && !tot.some(function (x) { return x.may === LOI_BCM }) ? '' : ' open') + '><summary>' + tot.length + ' máy chạy bình thường</summary>' + tot.map(dong).join('') + '</details>' : '') +
    (chua.length ? '<p class="nho">Chưa gửi báo cáo: ' + esc(chua.map(function (x) { return x.phong + (x.cn ? ' (' + x.cn + ')' : '') }).join(', ')) + '</p>' : '') + '</div>';
}
function loiBcCt(b) {
  var so = [['Mở app', b.mo], ['Tự văng', b.vang], ['Bị treo', b.treo], ['Tắt đột ngột', b.mat_dien], ['Lỗi máy in', b.in_loi], ['Lỗi máy ảnh', b.anh_loi], ['Lỗi mạng', b.mang_loi], ['Lỗi màn hình', b.js]].filter(function (x) { return x[1] }).map(function (x) { return x[0] + ' ' + x[1] });
  if (b.phut) so.push('Chạy ' + (b.phut >= 60 ? Math.floor(b.phut / 60) + ' giờ ' : '') + b.phut % 60 + ' phút'); if (b.o_trong != null) so.push('Ổ đĩa còn ' + b.o_trong + ' GB'); if (b.ban) so.push('Bản ' + b.ban);
  return '<p class="nho">' + esc(so.join(' | ')) + '</p>' + (b.su_kien && b.su_kien.length ? '<ul class="loiUl">' + b.su_kien.map(function (s) { return '<li>' + esc(s) + '</li>' }).join('') + '</ul>' : '') +
    (b.dong && b.dong.length ? '<ul class="loiUl">' + b.dong.map(function (d) { return '<li>' + esc(d[0]) + '<span class="nho">' + d[1] + ' lần, gần nhất ' + esc(d[2]) + '</span></li>' }).join('') + '</ul>' : '<p class="nho">Không có dòng lỗi nào.</p>');
}
