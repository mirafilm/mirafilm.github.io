/* global $, esc, api, bao, ve, D, theoVP, dmy, trieu, soPT, dongSua */
/* exported veViec, guiCD, duyetCD, boCD, xongViec, suaViec, themViec, luuViec, dxDoi, dxPH, dxDA, hopChoDuyet, viecDH, viecTrongPhong, taiDH */
// 20/12 Văn phòng GĐ3 (Hào: "nhận chỉ đạo 1 lần là các phòng ban thực hiện đồng bộ… không thiết kế silo, linh hoạt theo dự án").
// Tab Việc: 1 ô chỉ đạo → Chánh văn phòng chia việc cho nhiều phòng (1 chủ trì + phối hợp) → anh sửa rồi Duyệt 1 lần.
// Dự án gom việc chạy ngang các phòng. Phòng ban chỉ là bộ lọc: phòng chủ trì hay phối hợp đều thấy việc.
// Máy chủ: btQL dhDS / dhChiDao / dhDuyet / dhHuy / dhViec / dhViecMoi / dhDuAn (chỉ admin).
var DH = null, LOC_P = '', LOC_DA = 0, DH_SUA = {};
function haiLan(nut, chu) {   // bấm 2 lần (không dùng confirm)
  if (nut.dataset.hai) return true;
  var cu = nut.textContent; nut.dataset.hai = 1; nut.textContent = chu;
  setTimeout(function () { delete nut.dataset.hai; if (nut.isConnected) nut.textContent = cu; }, 3000); return false;
}
var PH_NGAN = { gd: 'Giám đốc', hc: 'Pháp lý', hd: 'Hợp đồng', ns: 'Nhân sự', kt: 'Kế toán', tc: 'Tài chính', vh: 'Vận hành', it: 'Hệ thống', mk: 'Marketing', lt: 'Lễ tân' };
var MUC_VIEC = { M1: 'Phòng tự làm', M2: 'Anh duyệt', M3: 'Anh làm' };
function taiDH() {
  if (window.VP_MAU) return Promise.resolve(window.VP_DH || null);
  return api('btQL', ['', 'dhDS', {}]).catch(function () { return null });
}
function goiDH(lenh, a, nut, ok) {
  if (nut) { nut.disabled = true; nut.dataset.chu = nut.textContent; nut.textContent = lenh === 'dhChiDao' ? 'Đang chia việc…' : 'Đang lưu…'; }
  return api('btQL', ['', lenh, a || {}]).then(function (d) { DH = d; ve(); if (ok) bao(ok, true); return d; },
    function (e) { if (nut) { nut.disabled = false; nut.textContent = nut.dataset.chu; } bao(e.message); });
}
function viecMo() { return DH ? DH.viec.filter(function (v) { return v.tt === 'mo' }) : []; }
function hanViec(v) {
  if (!v.han) return '';
  var c = Math.round((Date.parse(v.han) - Date.parse(DH.hom)) / 864e5);
  return '<span class="' + (v.tt !== 'mo' ? 'nho' : c < 0 ? 'do' : c <= 3 ? 'cam' : 'nho') + '">' + (v.tt === 'mo' && c < 0 ? 'Trễ ' + -c + ' ngày' : v.tt === 'mo' && c === 0 ? 'Hôm nay' : 'Hạn ' + dmy(v.han)) + '</span>';
}
function phongChu(v) { return '<b class="vpPh">' + esc(PH_NGAN[v.phong] || v.phong) + '</b>' + (v.phoi_hop.length ? '<span class="nho"> + ' + v.phoi_hop.map(function (p) { return esc(PH_NGAN[p] || p) }).join(', ') + '</span>' : ''); }
function dongViec(v) {
  var da = v.du_an && DH.du_an.filter(function (x) { return x.id === v.du_an })[0];
  return '<div class="vpVc' + (v.tt === 'xong' ? ' xong' : '') + (v.tre ? ' tre' : '') + '"><button class="vpTick" aria-label="' + (v.tt === 'xong' ? 'Mở lại' : 'Đánh dấu xong') + '" onclick="xongViec(' + v.id + ',this)">' +
    (v.tt === 'xong' ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5 9-10"/></svg>' : '') + '</button>' +
    '<button class="vpVcThan" onclick="suaViec(' + v.id + ')"><span class="t">' + esc(v.tieu) + '</span><span class="p">' + phongChu(v) + '</span>' +
    '<span class="p">' + hanViec(v) + (v.muc !== 'M1' ? ' <span class="nhan ' + (v.muc === 'M3' ? 'cam' : 'vang') + '">' + MUC_VIEC[v.muc] + '</span>' : '') + (da ? ' <span class="nho">· ' + esc(da.ten) + '</span>' : '') + '</span>' +
    (v.ghi_chu ? '<span class="p nho">' + esc(v.ghi_chu) + '</span>' : '') + '</button></div>';
}
// ---------- tab Việc ----------
function veViec() {
  var h = '<div class="vpDau"><h2>Việc & dự án</h2></div>';
  if (!DH) { $('viec').innerHTML = h + '<div class="the"><p class="nho">Máy chủ chưa có phần Chỉ đạo. Sẽ có sau khi lên bản mới.</p></div>'; return; }
  h += '<div class="the vpCd"><h3>Chỉ đạo</h3><textarea id="cdNd" rows="3" placeholder="Ví dụ: Chuẩn bị Tết cho 3 chi nhánh: lịch ca, giấy in, video TikTok, thưởng Tết"></textarea>' +
    '<div class="vpNut"><select id="cdDa" aria-label="Dự án"><option value="0">Để Chánh văn phòng gợi ý dự án</option>' + DH.du_an.filter(function (d) { return d.tt === 'dang' }).map(function (d) { return '<option value="' + d.id + '">' + esc(d.ten) + '</option>' }).join('') + '</select>' +
    '<button class="n chinh" onclick="guiCD(this)">Chia việc</button></div><p class="nho">Chánh văn phòng chia thành việc cho từng phòng. Anh xem, sửa rồi duyệt 1 lần.</p></div>';
  DH.chi_dao.filter(function (c) { return c.tt === 'cho_duyet' }).forEach(function (c) { h += veDeXuat(c); });
  var t = DH.tuan;
  if (t) h += '<div class="the vpTuan"><h3>Báo cáo tuần ' + dmy(t.tu) + '–' + dmy(t.den) + '</h3><div class="vpSoLon">' + trieu(t.dt.nay) + ' <small>' + soPT(t.dt.pt) + ' so tuần trước</small></div>' +
    '<p class="nho">' + t.dt.cn.map(function (c) { return c.cn + ' ' + trieu(c.nay) }).join(' | ') + '</p><p>' + t.xong.length + ' việc xong' + (t.tre.length ? ' · <span class="do">' + t.tre.length + ' trễ hạn</span>' : '') + (t.toi.length ? ' · ' + t.toi.length + ' tới hạn tuần này' : '') + (t.loi_ngay.length ? ' · <span class="cam">' + t.loi_ngay.length + ' ngày có lỗi tiền</span>' : '') + '</p></div>';
  var da = DH.du_an.filter(function (d) { return d.tt !== 'luu' });
  if (da.length) h += '<h3 class="vpMuc">Dự án</h3><div class="vpDa">' + da.map(function (d) {
    var p = d.tong ? Math.round(d.xong / d.tong * 100) : 0;
    return '<button class="the vpDaThe' + (LOC_DA === d.id ? ' on' : '') + (d.tt === 'xong' ? ' xong' : '') + '" onclick="LOC_DA=LOC_DA===' + d.id + '?0:' + d.id + ';ve()"><span class="t">' + esc(d.ten) + '</span>' +
      '<span class="vpTien"><i style="width:' + p + '%"></i></span><span class="p">' + d.xong + '/' + d.tong + ' việc' + (d.tre ? ' · <span class="do">' + d.tre + ' trễ</span>' : '') + (d.tt === 'xong' ? ' · xong' : '') + (d.han ? ' · hạn ' + dmy(d.han) : '') + '</span>' +
      '<span class="vpPhs">' + d.phong_tham_gia.map(function (k) { return '<i>' + esc(PH_NGAN[k] || k) + '</i>' }).join('') + '</span></button>' }).join('') + '</div>';
  var ds = DH.viec.filter(function (v) { return (!LOC_P || v.phong === LOC_P || v.phoi_hop.indexOf(LOC_P) >= 0) && (!LOC_DA || v.du_an === LOC_DA) });
  var mo = ds.filter(function (v) { return v.tt === 'mo' }), xong = ds.filter(function (v) { return v.tt === 'xong' });
  h += '<div class="vpDau vpMuc"><h3>Việc đang mở' + (LOC_DA ? ' · ' + esc((DH.du_an.filter(function (d) { return d.id === LOC_DA })[0] || {}).ten || '') : '') + '</h3><button class="n" onclick="themViec()">Thêm việc</button></div>' +
    '<div class="vpLoc"><select aria-label="Phòng" onchange="LOC_P=this.value;ve()"><option value="">Mọi phòng</option>' + Object.keys(PH_NGAN).map(function (k) { var n = viecMo().filter(function (v) { return v.phong === k || v.phoi_hop.indexOf(k) >= 0 }).length; return '<option value="' + k + '"' + (LOC_P === k ? ' selected' : '') + '>' + esc(DH.phong[k]) + (n ? ' (' + n + ')' : '') + '</option>' }).join('') + '</select>' +
    (LOC_DA ? '<button class="n" onclick="LOC_DA=0;ve()">Mọi dự án</button>' : '') + '</div>';
  h += mo.length ? '<div class="vpDs">' + mo.map(dongViec).join('') + '</div>' : '<p class="nho">Không có việc nào đang mở.</p>';
  if (xong.length) h += '<details class="vpXong"><summary>Đã xong 14 ngày qua (' + xong.length + ')</summary><div class="vpDs">' + xong.map(dongViec).join('') + '</div></details>';
  $('viec').innerHTML = h;
}
// đề xuất chờ duyệt: sửa tại chỗ rồi Duyệt 1 lần
function dxCua(c) { return DH_SUA[c.id] || (DH_SUA[c.id] = { viec: c.de_xuat.viec.map(function (v) { return { tieu: v.tieu, nd: v.nd, phong: v.phong, phoi_hop: (v.phoi_hop || '').split(',').filter(Boolean), han: v.han, muc: v.muc, bo: false } }), du_an: c.de_xuat.du_an_id || 0, du_an_moi: c.de_xuat.du_an_moi || '' }); }
function veDeXuat(c) {
  var s = dxCua(c), con = s.viec.filter(function (v) { return !v.bo }).length;
  var h = '<div class="the vpDx" id="dx' + c.id + '"><div class="vpDxDau"><span class="nhan vang">Chờ anh duyệt</span><span class="nho">' + (c.model ? 'Chánh văn phòng chia' : 'Chưa chia tự động') + '</span></div>' +
    '<p class="vpDxCd">' + esc(c.noi_dung) + '</p>' + (c.de_xuat.tom_tat ? '<p class="nho">' + esc(c.de_xuat.tom_tat) + '</p>' : '') + (c.de_xuat.hoi_lai ? '<p class="vpHoi">Cần anh nói thêm: ' + esc(c.de_xuat.hoi_lai) + '</p>' : '');
  h += '<div class="vpDs">' + s.viec.map(function (v, i) {
    var k = c.id + ',' + i;
    return '<div class="vpDxV' + (v.bo ? ' bo' : '') + '"><div class="vpDxH"><input value="' + esc(v.tieu) + '" aria-label="Tên việc" onchange="dxDoi(' + k + ',\'tieu\',this.value)"><button class="vpX" aria-label="' + (v.bo ? 'Lấy lại' : 'Bỏ việc này') + '" onclick="dxDoi(' + k + ',\'bo\',' + !v.bo + ')">' + (v.bo ? '↺' : '×') + '</button></div>' +
      (v.nd ? '<div class="nho">' + esc(v.nd) + '</div>' : '') +
      '<div class="vpDxO"><label>Chủ trì<select onchange="dxDoi(' + k + ',\'phong\',this.value)">' + Object.keys(PH_NGAN).map(function (p) { return '<option value="' + p + '"' + (v.phong === p ? ' selected' : '') + '>' + PH_NGAN[p] + '</option>' }).join('') + '</select></label>' +
      '<label>Hạn<input type="date" value="' + esc(v.han) + '" onchange="dxDoi(' + k + ',\'han\',this.value)"></label>' +
      '<label>Mức<select onchange="dxDoi(' + k + ',\'muc\',this.value)">' + ['M1', 'M2', 'M3'].map(function (m) { return '<option value="' + m + '"' + (v.muc === m ? ' selected' : '') + '>' + MUC_VIEC[m] + '</option>' }).join('') + '</select></label></div>' +
      '<div class="vpPhs chon"><span class="nho">Phối hợp</span>' + v.phoi_hop.map(function (p) { return '<button class="on" aria-label="Bỏ ' + PH_NGAN[p] + '" onclick="dxPH(' + k + ',\'' + p + '\')">' + PH_NGAN[p] + ' ×</button>' }).join('') +
      '<select class="vpThemPh" aria-label="Thêm phòng phối hợp" onchange="if(this.value)dxPH(' + k + ',this.value)"><option value="">+ Phòng</option>' + Object.keys(PH_NGAN).filter(function (p) { return p !== v.phong && v.phoi_hop.indexOf(p) < 0 }).map(function (p) { return '<option value="' + p + '">' + PH_NGAN[p] + '</option>' }).join('') + '</select></div></div>' }).join('') + '</div>';
  h += '<label class="vpDxDa">Dự án<select onchange="dxDA(' + c.id + ',this.value)"><option value="0"' + (!s.du_an && !s.du_an_moi ? ' selected' : '') + '>Việc lẻ, không thuộc dự án</option>' +
    (s.du_an_moi ? '<option value="moi" selected>Dự án mới: ' + esc(s.du_an_moi) + '</option>' : '') +
    DH.du_an.filter(function (d) { return d.tt !== 'luu' }).map(function (d) { return '<option value="' + d.id + '"' + (s.du_an === d.id ? ' selected' : '') + '>' + esc(d.ten) + '</option>' }).join('') + '</select></label>';
  h += '<div class="vpNut"><button class="n chinh" onclick="duyetCD(' + c.id + ',this)"' + (con ? '' : ' disabled') + '>Duyệt ' + con + ' việc</button><button class="n" onclick="boCD(' + c.id + ',this)">Bỏ chỉ đạo</button></div></div>';
  return h;
}
function dxDoi(id, i, k, v) { DH_SUA[id].viec[i][k] = v; if (k === 'bo' || k === 'phong') { if (k === 'phong') DH_SUA[id].viec[i].phoi_hop = DH_SUA[id].viec[i].phoi_hop.filter(function (p) { return p !== v }); ve(); } }
function dxPH(id, i, p) { var a = DH_SUA[id].viec[i].phoi_hop, j = a.indexOf(p); if (j >= 0) a.splice(j, 1); else a.push(p); ve(); }
function dxDA(id, v) { var s = DH_SUA[id]; if (v === 'moi') return; s.du_an = +v; if (+v || v === '0') s.du_an_moi = v === '0' ? '' : s.du_an_moi; if (+v) s.du_an_moi = ''; }
function guiCD(nut) {
  var nd = $('cdNd').value.trim(); if (nd.length < 4) { bao('Gõ chỉ đạo'); return; }
  goiDH('dhChiDao', { noi_dung: nd, du_an: +$('cdDa').value || 0 }, nut, 'Đã chia việc, anh xem rồi duyệt');
}
function duyetCD(id, nut) {
  var s = DH_SUA[id], vs = s.viec.filter(function (v) { return !v.bo });
  goiDH('dhDuyet', { id: id, viec: vs, du_an: s.du_an, du_an_moi: s.du_an ? '' : s.du_an_moi }, nut, 'Đã giao ' + vs.length + ' việc').then(function (d) { if (d) delete DH_SUA[id]; });
}
function boCD(id, nut) { if (!haiLan(nut, 'Bấm lần nữa để bỏ')) return; goiDH('dhHuy', { id: id }, nut, 'Đã bỏ chỉ đạo'); }
function xongViec(id, nut) {
  var v = DH.viec.filter(function (x) { return x.id === id })[0]; if (!v) return;
  goiDH('dhViec', { id: id, tt: v.tt === 'xong' ? 'mo' : 'xong' }, nut, v.tt === 'xong' ? 'Đã mở lại' : 'Xong 1 việc');
}
// sửa 1 việc (dùng chung tấm #sua với chứng từ)
function suaViec(id) {
  var v = id ? DH.viec.filter(function (x) { return x.id === id })[0] : { id: 0, tieu: '', nd: '', phong: LOC_P || 'gd', phoi_hop: [], han: '', muc: 'M2', ghi_chu: '', du_an: LOC_DA || 0, tt: 'mo' };
  if (!v) return;
  var ph = Object.keys(PH_NGAN);
  $('suaTam').innerHTML = '<h3>' + (id ? 'Việc #' + id : 'Thêm việc') + '</h3><div class="vpForm">' +
    '<label class="rong">Việc<input id="vcTieu" value="' + esc(v.tieu) + '"></label><label class="rong">Cách làm, kết quả cần có<textarea id="vcNd" rows="2">' + esc(v.nd) + '</textarea></label>' +
    '<label>Phòng chủ trì<select id="vcPh">' + ph.map(function (p) { return '<option value="' + p + '"' + (v.phong === p ? ' selected' : '') + '>' + esc(DH.phong[p]) + '</option>' }).join('') + '</select></label>' +
    '<label>Hạn<input id="vcHan" type="date" value="' + esc(v.han) + '"></label>' +
    '<label>Ai quyết<select id="vcMuc">' + ['M1', 'M2', 'M3'].map(function (m) { return '<option value="' + m + '"' + (v.muc === m ? ' selected' : '') + '>' + MUC_VIEC[m] + '</option>' }).join('') + '</select></label>' +
    '<label>Dự án<select id="vcDa"><option value="0">Không thuộc dự án</option>' + DH.du_an.filter(function (d) { return d.tt !== 'luu' }).map(function (d) { return '<option value="' + d.id + '"' + (v.du_an === d.id ? ' selected' : '') + '>' + esc(d.ten) + '</option>' }).join('') + '</select></label>' +
    '<div class="rong"><span class="nhanO">Phòng phối hợp</span><div class="vpPhs chon" id="vcPhs">' + ph.map(function (p) { return '<button type="button" class="' + (v.phoi_hop.indexOf(p) >= 0 ? 'on' : '') + '" data-p="' + p + '" onclick="this.classList.toggle(\'on\')">' + PH_NGAN[p] + '</button>' }).join('') + '</div></div>' +
    '<label class="rong">Ghi chú tiến độ<textarea id="vcGhi" rows="2">' + esc(v.ghi_chu) + '</textarea></label></div>' +
    '<div class="vpNut"><button class="n chinh" onclick="luuViec(' + v.id + ',this)">Lưu</button>' + (id ? '<button class="n" onclick="luuViec(' + v.id + ',this,\'' + (v.tt === 'xong' ? 'mo' : 'xong') + '\')">' + (v.tt === 'xong' ? 'Mở lại' : 'Xong') + '</button><button class="n do" onclick="if(haiLan(this,\'Bấm lần nữa để huỷ\'))luuViec(' + v.id + ',this,\'huy\')">Huỷ việc</button>' : '') + '<button class="n" onclick="dongSua()">Đóng</button></div>';
  $('sua').classList.add('mo');
}
function themViec() { suaViec(0); }
function luuViec(id, nut, tt) {
  var a = { tieu: $('vcTieu').value, nd: $('vcNd').value, phong: $('vcPh').value, han: $('vcHan').value, muc: $('vcMuc').value, ghi_chu: $('vcGhi').value, du_an: +$('vcDa').value,
    phoi_hop: [].map.call(document.querySelectorAll('#vcPhs button.on'), function (b) { return b.getAttribute('data-p') }) };
  if (id) a.id = id; if (tt) a.tt = tt;
  goiDH(id ? 'dhViec' : 'dhViecMoi', a, nut, id ? 'Đã lưu' : 'Đã thêm việc').then(function (d) { if (d) dongSua(); });
}
// ---------- dùng ở trang khác ----------
// Hộp chờ duyệt (trang đầu): mọi thứ cần anh, gom 1 chỗ
function hopChoDuyet(hdq) {
  var cd = DH ? DH.chi_dao.filter(function (c) { return c.tt === 'cho_duyet' }) : [], ct = theoVP(D.ds).filter(function (r) { return r.tt === 'can_xem' || r.tt === 'cho_gui' });
  var m3 = viecMo().filter(function (v) { return v.muc !== 'M1' && v.phong === 'gd' }), tre = viecMo().filter(function (v) { return v.tre }), hd = (hdq && hdq.cho) || [];
  var dong = [];
  if (cd.length) dong.push(['vang', cd.length + ' chỉ đạo chờ anh duyệt', cd.map(function (c) { return c.noi_dung }).join(' | '), "tab('viec')"]);
  if (ct.length) dong.push(['vang', ct.length + ' chứng từ cần anh xác nhận', ct.slice(0, 2).map(function (r) { return r.tieu_de || r.ten_goc }).join(' | '), "tab('so')"]);
  if (m3.length) dong.push(['cam', m3.length + ' việc chờ anh quyết', m3.slice(0, 2).map(function (v) { return v.tieu }).join(' | '), "LOC_P='gd';tab('viec')"]);
  if (tre.length) dong.push(['do', tre.length + ' việc trễ hạn', tre.slice(0, 2).map(function (v) { return PH_NGAN[v.phong] + ': ' + v.tieu }).join(' | '), "tab('viec')"]);
  if (hd.length) dong.push(['vang', hd.length + ' câu hỏi nhân viên', 'Trả lời ở /booth › Vận hành › Hỏi đáp', "location.href='/booth/#hdn'"]);
  return '<div class="the vpHop"><h3>Chờ anh</h3>' + (dong.length ? '<div class="vpDs">' + dong.map(function (x) { return '<button class="vpDong" onclick="' + x[3] + '"><div><div class="t">' + esc(x[1]) + '</div><div class="p">' + esc(x[2]) + '</div></div><div class="r"><span class="nhan ' + x[0] + '">Mở</span></div></button>' }).join('') + '</div>' : '<p class="la">Không có gì chờ anh.</p>') + '</div>';
}
// việc của 1 phòng trên sơ đồ (chủ trì) → màu phòng
function viecDH(k) {
  return viecMo().filter(function (v) { return v.phong === k }).map(function (v) {
    var c = v.han ? Math.round((Date.parse(v.han) - Date.parse(DH.hom)) / 864e5) : 99;
    return { muc: c < 0 ? 'do' : c <= 7 ? 'cam' : 'vang', tieu: v.tieu, nd: (v.phoi_hop.length ? 'Phối hợp: ' + v.phoi_hop.map(function (p) { return PH_NGAN[p] }).join(', ') + ' · ' : '') + (v.han ? 'hạn ' + dmy(v.han) : 'chưa đặt hạn'), mo: 'viec' };
  });
}
// trang phòng: việc chủ trì + phối hợp
function viecTrongPhong(k) {
  if (!DH) return '';
  var a = viecMo().filter(function (v) { return v.phong === k }), b = viecMo().filter(function (v) { return v.phoi_hop.indexOf(k) >= 0 });
  return '<div class="the"><h3>Việc được giao</h3>' + (a.length + b.length ? (a.length ? '<p class="nho">Chủ trì</p><div class="vpDs">' + a.map(dongViec).join('') + '</div>' : '') +
    (b.length ? '<p class="nho" style="margin-top:10px">Phối hợp</p><div class="vpDs">' + b.map(dongViec).join('') + '</div>' : '') : '<p class="nho">Phòng chưa được giao việc nào.</p>') + '</div>';
}
