// 23/12 (Hào: "việc gấp có cho agent tự suggest action plan luôn ko, tôi sẽ duyệt", "analytics cũng có thể đề xuất phương án luôn").
// Dưới mỗi việc ở Việc gấp ('vg') và Gợi ý tuần này ('gy') có 1 dòng phương án do agent soạn. Chạm để mở: bỏ bớt bước, sửa tin, bấm Duyệt. Chưa duyệt thì máy không làm gì.
// Bước máy làm sau khi duyệt: nhắn ca, nhắn quản lý, đăng bảng thông báo, giao việc. Tiền, giá, mã, cài đặt máy luôn là "Anh làm".
// Việc đỏ, cam và gợi ý đang hiện: tự soạn. Việc "nên xem": bấm mới soạn (đỡ tốn API). Máy chủ: btQL pxDS / pxSoan / pxDuyet / pxBo (chỉ admin).
/* global vgMoDuoc, esc, goi, bao, vgMo, TOI */
/* exported pxO, pxTai, pxBat, pxSua, pxMo, pxDuyet, pxBo, pxLai */
var PX = {}, PX_O = [], PX_VIEC = {}, PX_MO = {}, PX_SUA = {}, PX_TT = {}, PX_HOI = {};
var PX_LOAI = { nhac_ca: 'Nhắn ca', nhac_ql: 'Nhắn quản lý', dang_tb: 'Đăng thông báo', giao_viec: 'Giao việc', anh_lam: 'Anh làm' };
var PX_PHONG = { gd: 'Giám đốc', hc: 'Pháp lý', hd: 'Hợp đồng', ns: 'Nhân sự', kt: 'Kế toán', tc: 'Tài chính', vh: 'Vận hành', it: 'Hệ thống', mk: 'Marketing', lt: 'Lễ tân' };
var PX_KQ = { xong: ['Xong', 'la'], hen: ['Đang chờ', 'vang'], hong: ['Chưa làm được', 'do'], anh: ['Anh làm', 'cam'], bo: ['Đã bỏ', ''], gui: ['Đang gửi', 'vang'] };
function pxSo(khoa) { var i = PX_O.indexOf(khoa); if (i < 0) { PX_O.push(khoa); i = PX_O.length - 1; } return i; }   // mã việc có ký tự lạ → dùng số thứ tự làm id ô
function pxO(nguon, x) { var k = nguon + '#' + x.id; PX_VIEC[k] = x; return '<div class="pxO" id="px' + pxSo(k) + '">' + pxVe(k) + '</div>'; }
function pxVeLai(k) { var el = document.getElementById('px' + pxSo(k)); if (el) el.innerHTML = pxVe(k); }
function pxAi(b) { return b.loai === 'giao_viec' ? 'phòng ' + (PX_PHONG[b.phong] || 'Giám đốc') + (b.han_ngay ? ', hạn ' + b.han_ngay + ' ngày' : ', hôm nay') : b.loai === 'anh_lam' ? '' : b.cn || (b.loai === 'nhac_ql' ? 'mọi quản lý' : 'cả 3 chi nhánh'); }
function pxVe(k) {
  var p = PX[k], i = pxSo(k);
  if (PX_TT[k] === 'soan' || (p && p.tt === 'soan')) return '<div class="pxCho" role="status"><i></i>Đang soạn phương án…</div>';
  if (PX_TT[k]) return '<div class="pxCho">' + esc(PX_TT[k]) + '</div>';
  if (!p) return PX_HOI[k] ? '<button class="pxLai" onclick="pxLai(' + i + ')">Soạn phương án</button>' : '';
  if (p.tt === 'loi') return '<div class="pxCho">' + esc(p.loi || 'Chưa soạn được') + ' <button class="pxLai" onclick="pxLai(' + i + ')">Soạn lại</button></div>';
  if (p.tt === 'bo') return '<button class="pxLai" onclick="pxLai(' + i + ')">Soạn phương án khác</button>';
  var mo = !!PX_MO[k], duyet = p.tt === 'duyet', dem = {}; p.buoc.forEach(function (b) { dem[b.kq] = (dem[b.kq] || 0) + 1; });
  var tom = duyet ? ['Đã duyệt', dem.xong ? dem.xong + ' bước xong' : '', dem.hen ? dem.hen + ' đang chờ' : '', dem.anh ? dem.anh + ' anh làm' : '', dem.hong ? dem.hong + ' chưa làm được' : ''].filter(Boolean).join(' | ') : (mo ? 'Phương án ' : 'Xem phương án ') + p.buoc.length + ' bước';
  var h = '<button class="pxDau' + (duyet ? ' duyet' : '') + (dem.hong ? ' hong' : '') + '" aria-expanded="' + mo + '" onclick="pxMo(' + i + ')"><b>' + tom + '</b><span>' + esc(p.vi_sao) + '</span>' + MFIC(mo ? 'len' : 'xuong') + '</button>';
  if (!mo) return h;
  h += '<div class="pxThan"><p class="pxVi">' + esc(p.vi_sao) + '</p><ol>';
  var s = PX_SUA[k] || (PX_SUA[k] = p.buoc.map(function (b) { return { bat: 1, nd: b.nd }; }));
  p.buoc.forEach(function (b, j) {
    var tin = /^(nhac_ca|nhac_ql|dang_tb)$/.test(b.loai), kq = duyet && PX_KQ[b.kq], ai = pxAi(b), id = 'pxb' + i + '_' + j;
    h += '<li class="' + (!duyet && !s[j].bat || b.kq === 'bo' ? 'bo' : '') + '">' + (duyet ? '' : '<input type="checkbox" id="' + id + '"' + (s[j].bat ? ' checked' : '') + ' onchange="pxBat(' + i + ',' + j + ',this.checked)">') +
      '<div class="pxB"><label' + (duyet ? '' : ' for="' + id + '"') + '><span class="nhan' + (b.loai === 'anh_lam' ? ' cam' : ' vang') + '">' + PX_LOAI[b.loai] + (ai ? ' ' + esc(ai) : '') + '</span> ' + esc(b.tieu) + '</label>' +
      (tin && !duyet && s[j].bat ? '<textarea rows="3" maxlength="' + (b.loai === 'dang_tb' ? 1500 : 600) + '" aria-label="Tin sẽ gửi" oninput="pxSua(' + i + ',' + j + ',this.value)">' + esc(s[j].nd) + '</textarea>' : b.nd ? '<div class="nho">' + esc(b.nd) + '</div>' : '') +
      (b.loai === 'anh_lam' && vgMoDuoc(b.tab) && b.kq !== 'bo' ? '<button class="pxLai" onclick="vgMo(\'' + esc(b.tab) + '\')">Mở để làm</button>' : '') +
      (kq && b.kq !== 'anh' ? '<div class="nho"><span class="nhan ' + kq[1] + '">' + kq[0] + '</span> ' + esc(b.ghi || '') + '</div>' : '') + '</div></li>';
  });
  h += '</ol>';
  if (!duyet) {
    var n = s.filter(function (x) { return x.bat; }).length;
    h += '<div class="pxNut"><button class="n chinh" id="pxd' + i + '" onclick="pxDuyet(' + i + ',this)"' + (n ? '' : ' disabled') + '>Duyệt ' + n + ' bước</button><button class="n" onclick="pxLai(' + i + ')">Soạn lại</button><button class="n" onclick="pxBo(' + i + ')">Bỏ</button></div>';
  }
  return h + '</div>';
}
function pxMo(i) { var k = PX_O[i]; PX_MO[k] = !PX_MO[k]; pxVeLai(k); }
function pxBat(i, j, v) { PX_SUA[PX_O[i]][j].bat = v ? 1 : 0; pxVeLai(PX_O[i]); var o = document.getElementById('pxb' + i + '_' + j); if (o) o.focus(); }
function pxSua(i, j, v) { PX_SUA[PX_O[i]][j].nd = v; }
function pxNhan(nguon, ids, d) {   // d = { ds: {ref: phương án}, het }
  ids.forEach(function (id) { var k = nguon + '#' + id, m = d.ds[id]; if (m) { if (!PX[k] || PX[k].id !== m.id || PX[k].luc !== m.luc) delete PX_SUA[k]; PX[k] = m; } });
}
// ds: các việc đang hiện · tuSoan(x): việc này có tự soạn không
function pxTai(nguon, ds, tuSoan) {
  if (!TOI || TOI.vai !== 'admin') return;
  var moi = ds.filter(function (x) { return !PX_HOI[nguon + '#' + x.id]; }), ids = moi.map(function (x) { return x.id; }); if (!moi.length) return;
  moi.forEach(function (x) { PX_HOI[nguon + '#' + x.id] = 1; });
  goi('pxDS', { nguon: nguon, ids: ids }).then(function (d) {
    if (!d || !d.ds) return;
    pxNhan(nguon, ids, d);
    var can = moi.filter(function (x) { return !PX[nguon + '#' + x.id] && tuSoan(x); });
    ids.forEach(function (id) { pxVeLai(nguon + '#' + id); });
    pxSoan(nguon, can, false);
  }, function () { ids.forEach(function (id) { delete PX_HOI[nguon + '#' + id]; }); });   // máy chủ chưa có phần phương án: danh sách việc vẫn như cũ
}
function pxSoan(nguon, ds, lai) {   // 6 việc / lượt
  if (!ds.length) return;
  var dot = ds.slice(0, 6), con = ds.slice(6), ids = dot.map(function (x) { return x.id; });
  ids.forEach(function (id) { PX_TT[nguon + '#' + id] = 'soan'; pxVeLai(nguon + '#' + id); });
  goi('pxSoan', { nguon: nguon, lai: lai ? 1 : 0, ds: dot.map(function (x) { return { id: x.id, muc: x.muc, nhom: x.nhom, tieu: x.tieu, nd: x.nd, lam: x.lam }; }) }).then(function (d) {
    pxNhan(nguon, ids, d);
    ids.forEach(function (id) { var k = nguon + '#' + id; if (d.het && !PX[k]) PX_TT[k] = d.het; else delete PX_TT[k]; pxVeLai(k); });
    if (d.het && lai) bao(d.het);
    if (!d.het) pxSoan(nguon, con, lai);
  }, function (e) { ids.forEach(function (id) { var k = nguon + '#' + id; delete PX_TT[k]; if (!PX[k]) PX[k] = { tt: 'loi', loi: e.message, buoc: [] }; pxVeLai(k); }); });
}
function pxLai(i) { var k = PX_O[i], j = k.indexOf('#'); delete PX_SUA[k]; pxSoan(k.slice(0, j), [PX_VIEC[k]], true); }
function pxDuyet(i, nut) {
  var k = PX_O[i], s = PX_SUA[k]; nut.disabled = true; nut.textContent = 'Đang làm…';
  goi('pxDuyet', { id: PX[k].id, buoc: s.map(function (x) { return { bat: x.bat, nd: x.nd }; }) }).then(function (p) {
    PX[k] = p; delete PX_SUA[k]; pxVeLai(k);
    var h = p.buoc.filter(function (b) { return b.kq === 'hong'; }).length; bao(h ? h + ' bước chưa làm được, xem trong phương án' : 'Đã duyệt', !h);
  }, function (e) { pxVeLai(k); bao(e.message); });
}
function pxBo(i) { var k = PX_O[i]; goi('pxBo', { id: PX[k].id }).then(function (p) { PX[k] = p; delete PX_MO[k]; pxVeLai(k); }, function (e) { bao(e.message); }); }
