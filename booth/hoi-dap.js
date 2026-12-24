// 20/12 (Hào duyệt đề xuất "Văn phòng: nền tối, Hỏi đáp NV…"): câu hỏi nhân viên là chuyện vận hành tiệm → /booth › Vận hành › Hỏi đáp
// (trước nằm ở /van-phong/ phòng Vận hành). Chỉ anh trả lời câu mới (quyết định 20/12); quản lý xem câu chờ + Hỏi đáp đã duyệt + câu hay hỏi để dặn ca.
// Máy chủ (cloudflare/src/hoi-dap.js): btQL hdCho (admin + quản lý chỉ xem) / hdDuyet / hdBo / hdFaq (chỉ admin).
//   → { chi_xem, cho[{id, luc, ten, cn, hoi, danh_gia, tra_loi, de_xuat{tom_tat, dang_co, goi_y, cau_gon, phuong_an[{ten, tra_loi, thay_doi, ly_do}]}, giong}],
//       faq[{id, cn, hoi, tra, luc}], gan[], tuan{co, gap, chua, ngoai}, hay[{k, n, cn{}, vd}] }
/* global $, esc, goi, bao, mayChu, mucGon */
// 21/12 Hỏi đáp nhóm chat: anh gõ tự nhiên → Gọt (AI viết gọn, đúng câu hỏi, gắn nút làm ngay) → Duyệt; câu đang chờ quản lý (quá 30′ tự chuyển anh);
// Bổ sung Sổ tay sáng thứ Hai (hdBSDuyet ghi thẳng vào Sổ tay D1, app NV đổi ngay; hdBSBo; hdSoTayLai đưa về bản trong code).
// 21/12 03:14 hỏi riêng: câu hỏi chỉ người hỏi thấy; anh tick "Đưa vào Cả tiệm hay hỏi" (cong) thì hôm sau câu viết lại hiện ở mục chung, không tên;
// góp ý ẩn danh (hdGYDoc / hdGYTL): chỉ anh thấy, máy chủ không lưu ai gửi; quản lý xem ở đây không thấy câu hỏi riêng của từng người.
/* exported veHdn, chonHdPa, duyetHdn, boHdn, boHdFaq, gotHdn, bsHdn, bsSuaHdn, stLaiHdn, congHdFaq, gyDocHdn, gyMoHdn, gyTLHdn, gySoanHdn, gyHuyHdn, gyHenHdn */
var HDN_GOC = '', HDN = null, HDN_CHON = {}, HDN_HAI = {}, HDN_TIM = '', HDN_GOT = {};
(function () {
  var s = document.createElement('style');
  s.textContent = '.hdnDau{display:flex;align-items:baseline;justify-content:space-between;gap:8px;margin:0 0 6px}.hdnDau h2{margin:0}.hdnDau small{color:var(--phu);font-size:12px}' +
    '.hdnThe{border-top:1px solid var(--vien);padding:14px 0 6px}.hdnThe:first-of-type{border-top:0;padding-top:4px}' +
    '.hdnHoi{background:var(--lom);border-radius:10px;padding:10px 12px;margin:6px 0 10px;font-style:italic;line-height:1.45}' +
    '.hdnThe h4{margin:8px 0 4px;font-size:14px}' +
    '.hdnPa{display:flex;gap:10px;align-items:flex-start;border:1px solid var(--vien);border-radius:10px;padding:10px 12px;margin:8px 0;cursor:pointer}' +
    '.hdnPa.on{border-color:var(--vang)}.hdnPa input{margin-top:3px;accent-color:var(--vang)}.hdnPa>span{display:flex;flex-direction:column;gap:3px;min-width:0}' +
    '.hdnPa code{font-family:inherit;font-size:12px;background:var(--lom);border-radius:6px;padding:3px 6px;align-self:flex-start;overflow-wrap:anywhere}' +
    '.hdnLb{display:block;font-size:13px;color:var(--phu);margin:10px 0 0}.hdnLb textarea,.hdnLb input{display:block;width:100%;box-sizing:border-box;margin-top:4px;font-size:16px;padding:10px;border-radius:8px}' +
    '.hdnChk{display:flex;gap:8px;align-items:center;font-size:14px;margin:10px 0}.hdnChk input{width:18px;height:18px;accent-color:var(--vang)}' +
    '.hdnCong{display:flex;gap:10px;align-items:flex-start;margin:10px 0;padding:10px 11px;border-radius:10px;border:1px solid rgba(232,176,74,.4);background:rgba(232,176,74,.06);cursor:pointer;font-size:14px}' +
    '.hdnCong input{width:20px;height:20px;flex:none;margin:1px 0 0;accent-color:var(--vang)}.hdnCong small{display:block;color:var(--phu);font-size:12.5px;margin-top:3px;line-height:1.45}' +
    '.hdnFaqNut{grid-row:1/3;grid-column:2;display:flex;flex-direction:column;gap:6px}.hdnFaqNut button{height:36px}' +
    '.hdnNut{display:flex;gap:8px;flex-wrap:wrap;margin-top:6px}.hdnNut button{height:44px;padding:0 16px}' +
    '.hdnHinh{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 10px}.hdnHinh a{display:block;width:150px;height:150px;border-radius:10px;overflow:hidden;border:1px solid var(--vien);background:var(--lom)}.hdnHinh a:focus-visible{outline:2px solid var(--vang);outline-offset:2px}.hdnHinh img{width:100%;height:100%;object-fit:cover;display:block}' +
    '.hdnHay{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 12px;padding:10px 0;border-bottom:1px solid var(--vien);font-size:14px;font-variant-numeric:tabular-nums}' +
    '.hdnHay .r{text-align:right;white-space:nowrap}.hdnHay small{display:block;color:var(--phu);font-size:12px;margin-top:2px}' +
    '.hdnFaq{border-bottom:1px solid var(--vien);padding:10px 0;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 10px;align-items:start}' +
    '.hdnFaq b{font-weight:500}.hdnFaq p{margin:0;color:var(--phu);font-size:14px;grid-column:1}.hdnFaq button{grid-row:1/3;grid-column:2;height:36px}' +
    '.hdnTim{width:100%;box-sizing:border-box;font-size:16px;margin:4px 0 6px}' +
    '.hdnLb select{display:block;width:100%;margin-top:4px;font-size:16px;padding:10px;border-radius:8px}.hdnCanh{color:#F08A7E;font-size:13px;margin:6px 0 0}' +
    '.hdnTag{font-size:11px;border:1px solid var(--vien);border-radius:6px;padding:1px 6px;margin-left:6px;color:var(--phu)}' +
    '.hdnBs{border-top:1px solid var(--vien);padding:12px 0}.hdnBs:first-of-type{border-top:0}.hdnBs h4{margin:4px 0 6px;font-size:15px;line-height:1.35}' +
    '.hdnMoi{font-size:14px;line-height:1.45;background:rgba(111,191,126,.08);border-left:3px solid #6FBF7E;padding:7px 9px;border-radius:0 8px 8px 0;white-space:pre-wrap}' +
    '.hdnNoiO{font-size:12px;color:var(--phu);margin-top:7px;display:flex;gap:6px;flex-wrap:wrap}.hdnNoiO span{border:1px solid var(--vien);border-radius:6px;padding:2px 7px}';
  s.textContent += '.hdnNhap{border:1px solid rgba(232,176,74,.4);background:rgba(232,176,74,.06);border-radius:10px;padding:10px 12px;margin:8px 0;font-size:14px;line-height:1.45}.hdnNhap b{font-weight:600}.hdnNhap p{margin:4px 0 0}' +
    '.hdnHen{border-left:3px solid var(--vang);padding:6px 0 6px 11px;margin:8px 0;white-space:pre-wrap;line-height:1.45}.hdnLb input[type=datetime-local]{color-scheme:dark}';
  document.head.appendChild(s);
})();
// 22/12 ảnh kèm câu hỏi (≤ 2, tự xoá sau 30 ngày): bấm mở to ở thẻ mới
function hdnHinh(r) {
  if (!(r.hinh || []).length) return '';
  return '<div class="hdnHinh">' + r.hinh.map(function (u, i) { var x = esc(u.charAt(0) === '/' ? (HDN_GOC || 'https://api.mirafilm.vn') + u : u); return '<a href="' + x + '" target="_blank" rel="noopener"><img src="' + x + '" alt="Ảnh ' + (i + 1) + ' nhân viên gửi" loading="lazy"></a>'; }).join('') + '</div>' +
    (r.mo_anh ? '<p class="nho">Trợ lý đọc ảnh: ' + esc(r.mo_anh) + '</p>' : '');
}
function hdnGio(luc) { var t = new Date(luc * 1000 + 7 * 3600e3).toISOString(); return t.slice(11, 16) + ' ' + t.slice(8, 10) + '/' + t.slice(5, 7); }
var HDN_CHU_DE = { 'chua-co': 'Chưa có trong Sổ tay', khac: 'Khác' };
function hdnChuDe(k) { if (HDN_CHU_DE[k]) return HDN_CHU_DE[k]; var m = /^hoi-dap:(\d+)$/.exec(k); if (m) { var f = ((HDN && HDN.faq) || []).filter(function (x) { return x.id === +m[1] })[0]; return f ? 'Hỏi đáp: ' + f.hoi : 'Hỏi đáp #' + m[1]; } return 'Sổ tay: ' + k.replace(/-/g, ' '); }
function veHdn() {
  if (window.HDN_MAU) { HDN = window.HDN_MAU; hdnVe(); return; }
  $('hdn').innerHTML = '<p class="nho">Đang tải…</p>';
  Promise.all([goi('hdCho', {}), mayChu()]).then(function (k) { var d = k[0]; HDN_GOC = String(k[1] || '').replace(/\/*\?api=1$/, ''); HDN = d; hdnVe(); }, function (e) { $('hdn').innerHTML = '<p class="nho">' + esc(e.message) + '</p>'; });
}
function hdnVe() {
  hdnGyGiu(); HDN = HDN || {}; var d = HDN; d.cho = d.cho || []; d.faq = d.faq || []; d.hay = d.hay || [];
  var t = d.tuan || {}, h = '<div class="hdnDau"><h2>Hỏi đáp nhân viên</h2><small>' + (d.chi_xem ? 'Chỉ xem · anh Hào trả lời câu mới' : '7 ngày: trợ lý trả lời ' + ((t.co || 0) + (t.ngoai || 0)) + ' câu, ' + (t.gap || 0) + ' gấp, ' + (t.chua || 0) + ' gửi anh') + '</small></div>';
  h += '<div class="the"><h3>Chờ ' + (d.chi_xem ? 'anh Hào' : 'anh') + ' trả lời' + (d.cho.length ? ' <span class="nhan vang">' + d.cho.length + '</span>' : '') + '</h3>';
  if (!d.cho.length) h += '<p class="nho">Không có câu nào đang chờ.</p>';
  d.cho.forEach(function (r) {
    var dx = r.de_xuat || {}, pa = dx.phuong_an || [], chon = HDN_CHON[r.id] != null ? HDN_CHON[r.id] : pa.length ? (dx.goi_y || 0) : -1;
    h += '<div class="hdnThe"><div class="nho">' + esc([r.ten, r.cn, hdnGio(r.luc)].filter(Boolean).join(' · ')) + (r.kenh === 'rieng' ? '<span class="hdnTag">Chuyện riêng</span>' : '<span class="hdnTag">Hỏi riêng</span>') + (r.giong ? ' · <b>' + (r.giong + 1) + ' người hỏi giống</b>' : '') + '</div><div class="hdnHoi">"' + esc(r.hoi) + '"</div>' + hdnHinh(r);
    if (r.danh_gia === 'sai') h += '<p class="nho">Trợ lý đã trả lời, nhân viên bấm Chưa đúng: ' + esc(r.tra_loi) + '</p>';
    if (d.chi_xem) { h += '</div>'; return; }
    if (pa.length) {
      h += '<h4>Đề xuất của trợ lý</h4>' + (dx.tom_tat ? '<p class="nho">' + esc(dx.tom_tat) + (dx.dang_co ? ' Đang có: ' + esc(dx.dang_co) : '') + '</p>' : '');
      h += pa.map(function (x, i) {
        return '<label class="hdnPa' + (i === chon ? ' on' : '') + '"><input type="radio" name="hdnp' + r.id + '"' + (i === chon ? ' checked' : '') + ' onchange="chonHdPa(' + r.id + ',' + i + ')"><span><b>' + esc(x.ten) + (i === dx.goi_y ? ' <span class="nhan vang">gợi ý</span>' : '') + '</b>' +
          '<span class="nho">' + esc(x.tra_loi) + '</span>' + (x.thay_doi ? '<code>' + esc(x.thay_doi) + '</code>' : '') + (x.ly_do ? '<span class="nho">' + esc(x.ly_do) + '</span>' : '') + '</span></label>';
      }).join('') + '<label class="hdnPa' + (chon === -1 ? ' on' : '') + '"><input type="radio" name="hdnp' + r.id + '"' + (chon === -1 ? ' checked' : '') + ' onchange="chonHdPa(' + r.id + ',-1)"><span><b>Anh tự trả lời</b><span class="nho">Gõ câu trả lời bên dưới.</span></span></label>';
    } else h += '<p class="nho">Trợ lý đang soạn đề xuất (tối đa 5 phút). Anh có thể trả lời luôn.</p>';
    var tl = chon >= 0 && pa[chon] ? pa[chon].tra_loi : '', g = HDN_GOT[r.id] || {};
    if (g.ban_gon != null) tl = g.ban_gon;
    h += '<label class="hdnLb">Câu gửi nhân viên' + (g.ban_gon != null && !g.khong_got ? ' (AI đã gọt, sửa được)' : '') + '<textarea id="hdnTl' + r.id + '" rows="4">' + esc(tl) + '</textarea></label>' +
      (g.lech ? '<p class="hdnCanh">AI thấy câu trả lời chưa đúng câu hỏi: ' + esc(g.lech_ly_do || 'thiếu ý chính') + '</p>' : '') +
      '<label class="hdnLb">Nút làm ngay dưới câu trả lời<select id="hdnNut' + r.id + '"><option value="">Không có nút</option>' + Object.keys(d.nut || {}).map(function (k) { return '<option value="' + k + '"' + (g.nut === k ? ' selected' : '') + '>' + esc(d.nut[k]) + '</option>' }).join('') + '</select></label>' +
      '<label class="hdnLb">Câu hỏi viết lại (không tên, không chi nhánh)<input id="hdnCg' + r.id + '" value="' + esc(g.cau_gon || dx.cau_gon || r.cau_gon || '') + '" placeholder="Vd: Khách xin mang phụ kiện về được không?"></label>' +
      '<label class="hdnCong"><input type="checkbox" id="hdnFq' + r.id + '"' + (r.kenh === 'rieng' ? '' : ' checked') + '><span>Đưa vào Cả tiệm hay hỏi<small>' + (r.kenh === 'rieng' ? 'Chuyện riêng (lương, sức khoẻ, các bạn khác) mặc định chỉ người hỏi thấy.' : 'Từ ngày mai câu viết lại ở trên hiện ở mục chung, không tên, không chi nhánh' + ((r.hinh || []).length ? ', không kèm ảnh' : '') + '. Trợ lý cũng dùng câu này trả lời người hỏi sau.') + '</small></span></label>' +
      (chon >= 0 && pa[chon] && pa[chon].thay_doi && /mirafilm\.json/.test(pa[chon].thay_doi) ? '<p class="nho">Phương án này đổi quy tắc trong mirafilm.json: sau khi duyệt, nhắn Claude "OK triển khai" để sửa cấu hình.</p>' : '') +
      '<div class="hdnNut"><button class="n" onclick="gotHdn(' + r.id + ', this)">' + (g.ban_gon != null ? 'Gọt lại' : 'Gọt bằng AI') + '</button><button class="n chinh" onclick="duyetHdn(' + r.id + ', this)">Duyệt và gửi</button><button class="n" onclick="boHdn(' + r.id + ', this)">Đóng câu</button></div>' +
      '<p class="nho">Anh gõ tự nhiên rồi bấm Gọt: AI giữ đúng ý, viết gọn, gắn nút và bước Sổ tay. ' + 'Câu trả lời chỉ gửi người hỏi.' + '</p></div>';
  });
  h += '</div>';
  var cq = d.cho_ql || [];
  if (cq.length) h += '<div class="the"><h3>Đang chờ quản lý trả lời <span class="nhan">' + cq.length + '</span></h3><p class="nho">Quá 30 phút quản lý chưa trả lời thì câu tự chuyển lên mục trên cho anh.</p>' + cq.map(function (r) {
    return '<div class="hdnHay"><div>' + esc(r.hoi) + '<small>' + esc([r.ten, r.cn, hdnGio(r.luc)].filter(Boolean).join(' · ')) + (r.kenh === 'rieng' ? ' · chuyện riêng' : '') + '</small>' + hdnHinh(r) + '</div><div class="r">QL ' + esc(r.cn || '') + '</div></div>' }).join('') + '</div>';
  if (!d.chi_xem) h += hdnGyHtml(d.gop_y || [], d.chu_de_gy || {}) + hdnBsHtml(d.bo_sung || []);
  // câu hay hỏi 4 tuần: chủ đề nào hỏi nhiều → sửa Sổ tay / nhắc khi giao ca
  if ((d.hay || []).length) h += '<div class="the"><h3>Hay hỏi 4 tuần qua</h3><p class="nho">Chủ đề hỏi nhiều nên viết rõ hơn trong Sổ tay hoặc nhắc khi giao ca.</p>' + d.hay.map(function (x) {
    var cn = Object.keys(x.cn || {}).sort().map(function (k) { return k + ' ' + x.cn[k] }).join(' | ');
    return '<div class="hdnHay"><div>' + esc(hdnChuDe(x.k)) + '' + (x.vd ? '<small>Ví dụ: "' + esc(x.vd) + '"</small>' : '') + '</div><div class="r">' + x.n + ' câu<small>' + esc(cn) + '</small></div></div>' }).join('') + '</div>';
  var faq = (d.faq || []).filter(function (f) { return !HDN_TIM || (f.hoi + ' ' + f.tra).toLowerCase().indexOf(HDN_TIM) >= 0 });
  h += '<div class="the"><h3>Hỏi đáp đã duyệt (' + (d.faq || []).length + ')</h3><input class="hdnTim" type="search" placeholder="Tìm câu hỏi" value="' + esc(HDN_TIM) + '" oninput="HDN_TIM=this.value.toLowerCase();hdnVeFaq()"><div id="hdnFaq">' + hdnFaqHtml(faq) + '</div></div>';
  $('hdn').innerHTML = h; hdnGon();
}
// 24/12 mỗi khối 1 dòng (muc-gon.js); khối nào không có thì không có dòng
function hdnGon() {
  var d = HDN, the = {}, gyMoi = (d.gop_y || []).filter(function (x) { return x.tt === 'moi' }).length, bs = (d.bo_sung || []).filter(function (x) { return x.tt === 'cho' }).length, hayN = (d.hay || [])[0], gap = d.cho.length, cq = (d.cho_ql || []).length;
  [].forEach.call($('hdn').querySelectorAll(':scope > .the'), function (e) { var t = e.querySelector('h3').textContent; the[/^Chờ/.test(t) ? 'cho' : /^Đang chờ/.test(t) ? 'ql' : /^Góp ý/.test(t) ? 'gy' : /^Bổ sung/.test(t) ? 'bs' : /^Hay hỏi/.test(t) ? 'hay' : 'faq'] = e });
  var m = function (k, ten, tt, chu) { return { k: k, ten: ten, el: [the[k]], tom: function () { return { tt: tt, chu: chu } } } };
  mucGon('hdn', [
    m('cho', 'Chờ ' + (d.chi_xem ? 'anh Hào' : 'anh') + ' trả lời', gap ? 'do' : 'la', gap ? gap + ' câu | ' + d.cho[0].hoi : 'Không có câu nào chờ'),
    m('ql', 'Đang chờ quản lý', 'vang', cq + ' câu, quá 30 phút tự chuyển anh'),
    m('gy', 'Góp ý ẩn danh', gyMoi ? 'vang' : (d.gop_y || []).length ? 'la' : '', gyMoi ? gyMoi + ' góp ý mới' : (d.gop_y || []).length ? 'Đã đọc hết' : 'Chưa có góp ý'),
    m('bs', 'Bổ sung Sổ tay', bs ? 'vang' : 'la', bs ? bs + ' đề xuất chờ duyệt' : 'Không có đề xuất chờ'),
    m('hay', 'Hay hỏi 4 tuần qua', '', hayN ? hdnChuDe(hayN.k) + ' ' + hayN.n + ' câu' : ''),
    m('faq', 'Hỏi đáp đã duyệt', '', d.faq.length + ' câu')]);
}
function hdnFaqHtml(ds) {
  return ds.length ? ds.map(function (f) {
    return '<div class="hdnFaq"><b>' + esc(f.hoi) + (f.cong ? '<span class="hdnTag">Cả tiệm hay hỏi</span>' : '') + '</b><p>' + esc(f.tra) + '</p>' +
      (HDN.chi_xem ? '' : '<div class="hdnFaqNut"><button class="n" onclick="congHdFaq(' + f.id + ', ' + (f.cong ? 0 : 1) + ', this)">' + (f.cong ? 'Gỡ khỏi mục chung' : 'Đưa lên mục chung') + '</button><button class="n" onclick="boHdFaq(' + f.id + ', this)">Bỏ</button></div>') + '</div>';
  }).join('') : '<p class="nho">Chưa có câu nào.</p>';
}
function hdnVeFaq() { var ds = (HDN.faq || []).filter(function (f) { return !HDN_TIM || (f.hoi + ' ' + f.tra).toLowerCase().indexOf(HDN_TIM) >= 0 }); $('hdnFaq').innerHTML = hdnFaqHtml(ds); }
window.hdnVeFaq = hdnVeFaq;
function chonHdPa(id, i) {
  HDN_CHON[id] = i; var r = HDN.cho.filter(function (x) { return x.id === id })[0], pa = (r && r.de_xuat && r.de_xuat.phuong_an) || [];
  var t = $('hdnTl' + id), cg = $('hdnCg' + id), giu = t ? t.value : '', cgv = cg ? cg.value : '';
  hdnVe(); t = $('hdnTl' + id); if (t) t.value = i >= 0 && pa[i] ? pa[i].tra_loi : giu; if (cg) $('hdnCg' + id).value = cgv; if (i < 0 && t) t.focus();
}
function hdnGoi(lenh, a) { return goi(lenh, a).then(function (d) { HDN = d; hdnVe(); return d; }); }
function duyetHdn(id, nut) {
  var tl = $('hdnTl' + id).value.trim(); if (tl.length < 2) { bao('Gõ câu trả lời trước khi duyệt'); $('hdnTl' + id).focus(); return; }
  nut.disabled = true;
  var g = HDN_GOT[id] || {};
  return hdnGoi('hdDuyet', { id: id, tra_loi: tl, cau_gon: $('hdnCg' + id).value.trim(), cong: $('hdnFq' + id).checked, nut: $('hdnNut' + id) ? $('hdnNut' + id).value : '', muc: g.muc || '' }).then(function () { delete HDN_GOT[id]; bao('Đã gửi câu trả lời, người hỏi nhận chuông', true); }, function (e) { nut.disabled = false; bao(e.message); });
}
function boHdn(id, nut) {   // bấm 2 lần (không dùng confirm)
  if (!HDN_HAI[id]) { HDN_HAI[id] = 1; nut.textContent = 'Bấm lần nữa để đóng'; setTimeout(function () { HDN_HAI[id] = 0; if (nut.isConnected) nut.textContent = 'Đóng câu'; }, 3000); return; }
  HDN_HAI[id] = 0; return hdnGoi('hdBo', { id: id, ly_do: 'Câu này không cần trả lời thêm.' }).then(function () { bao('Đã đóng câu hỏi', true); }, function (e) { bao(e.message); });
}
function congHdFaq(id, cong, nut) {
  nut.disabled = true;
  return hdnGoi('hdFaq', { id: id, faq: true, cong: !!cong }).then(function () { bao(cong ? 'Từ ngày mai câu này hiện ở Cả tiệm hay hỏi, không tên' : 'Đã gỡ khỏi Cả tiệm hay hỏi', true); }, function (e) { nut.disabled = false; bao(e.message); });
}
// ---------- góp ý ẩn danh: chỉ anh thấy, không biết ai gửi ----------
var HDN_GY = {};   // đang mở ô trả lời: id → { tieu, tl, cong, hen } (giữ chữ anh đang gõ khi vẽ lại)
function hdnGyGiu() { Object.keys(HDN_GY).forEach(function (id) { var o = HDN_GY[id], l = $('hdnGyL' + id); if (!o || !l) return; o.tieu = $('hdnGyT' + id).value; o.tl = l.value; o.cong = $('hdnGyC' + id).checked; o.hen = $('hdnGyH' + id).value; }); }
function hdnGyHtml(ds, cd) {
  var moi = ds.filter(function (x) { return x.tt === 'moi' }).length;
  var h = '<div class="the"><h3>Góp ý ẩn danh' + (moi ? ' <span class="nhan vang">' + moi + ' mới</span>' : '') + '</h3><p class="nho">Máy chủ không lưu tên, email, chi nhánh hay giờ gửi, chỉ có ngày. Sáng hôm sau trợ lý soạn sẵn câu trả lời, anh duyệt thì mới đăng lên Cả tiệm hay hỏi, không hiện nguyên văn góp ý.</p>';
  if (!ds.length) h += '<p class="nho">Chưa có góp ý nào.</p>';
  ds.forEach(function (x) {
    var ngay = x.ngay ? x.ngay.slice(8, 10) + '/' + x.ngay.slice(5, 7) : '', n = x.nhap, chua = x.tt === 'moi' || x.tt === 'doc';
    h += '<div class="hdnThe" id="hdnGy' + x.id + '"><div class="nho">' + esc([cd[x.chu_de] || 'Khác', ngay].filter(Boolean).join(' · ')) + (x.tt === 'moi' ? '<span class="hdnTag" style="color:var(--vang)">Mới</span>' : x.tt === 'tl' ? '<span class="hdnTag">Đã trả lời</span>' : x.tt === 'hen' ? '<span class="hdnTag" style="color:var(--vang)">Chờ đăng</span>' : '') + '</div><div class="hdnHoi" style="font-style:normal">' + esc(x.nd) + '</div>';
    if (x.tt === 'tl') h += '<p class="nho"><b>' + esc(x.tieu_de) + ':</b> ' + esc(x.tra_loi) + (x.cong ? '' : ' (không đưa lên mục chung)') + '</p>';
    else if (x.tt === 'hen') h += '<p class="nho">Anh đã duyệt. Tự đăng lúc <b>' + hdnGio(x.hen) + '</b>' + (x.cong ? '' : ' (không đưa lên mục chung)') + '</p><div class="hdnHen"><b>' + esc(x.tieu_de) + '</b>\n' + esc(x.tra_loi) + '</div><div class="hdnNut"><button class="n" onclick="gyHuyHdn(' + x.id + ', this)">Huỷ hẹn để sửa</button></div>';
    if (chua && n) h += '<div class="hdnNhap"><b>Trợ lý soạn sẵn</b>' + (n.nen_dang ? '' : '<p class="hdnCanh">Nên nói riêng, chưa nên đăng cho cả tiệm.</p>') + (n.can_quyet ? '<p>Anh cần quyết: ' + esc(n.can_quyet) + '</p>' : '') + (n.ly_do ? '<p class="nho">' + esc(n.ly_do) + '</p>' : '') + '</div>';
    if (chua && (HDN_GY[x.id] || n)) {
      var g = HDN_GY[x.id] || (HDN_GY[x.id] = { tieu: (n && n.tieu_de) || cd[x.chu_de] || '', tl: (n && n.tra_loi) || '', cong: !n || n.nen_dang, hen: '' });
      h += '<label class="hdnLb">Tiêu đề ở mục chung<input id="hdnGyT' + x.id + '" value="' + esc(g.tieu) + '" placeholder="Vd: Giờ dọn ca tối"></label><label class="hdnLb">Anh trả lời<textarea id="hdnGyL' + x.id + '" rows="4">' + esc(g.tl) + '</textarea></label>' +
        '<label class="hdnChk"><input type="checkbox" id="hdnGyC' + x.id + '"' + (g.cong ? ' checked' : '') + '> Đưa lên Cả tiệm hay hỏi</label>' +
        '<label class="hdnLb">Hẹn giờ đăng (để trống là đăng ngay)<input type="datetime-local" id="hdnGyH' + x.id + '" value="' + esc(g.hen) + '" oninput="gyHenHdn(' + x.id + ')"></label>' +
        '<div class="hdnNut">' + (x.tt === 'moi' ? '<button class="n" onclick="gyDocHdn(' + x.id + ', this)">Đã đọc</button>' : '') + (x.ai ? '<button class="n" onclick="gySoanHdn(' + x.id + ', this)">' + (n ? 'Soạn lại' : 'Trợ lý soạn') + '</button>' : '') + '<button class="n chinh" id="hdnGyN' + x.id + '" onclick="gyTLHdn(' + x.id + ', this)">' + (g.hen ? 'Duyệt, hẹn đăng' : 'Duyệt và đăng') + '</button></div>';
    } else if (chua) h += '<div class="hdnNut">' + (x.tt === 'moi' ? '<button class="n" onclick="gyDocHdn(' + x.id + ', this)">Đã đọc</button>' : '') + (x.ai ? '<button class="n" onclick="gySoanHdn(' + x.id + ', this)">Trợ lý soạn</button>' : '') + '<button class="n chinh" onclick="gyMoHdn(' + x.id + ')">Trả lời chung</button></div>';
    h += '</div>';
  });
  return h + '</div>';
}
function hdnGyLoi(nut, chu) { return function (e) { nut.disabled = false; if (chu) nut.textContent = chu; bao(e.message); }; }
function gyDocHdn(id, nut) { nut.disabled = true; hdnGyGiu(); return hdnGoi('hdGYDoc', { id: id }).then(null, hdnGyLoi(nut)); }
function gyMoHdn(id) { var x = (HDN.gop_y || []).filter(function (y) { return y.id === id })[0] || {}; hdnGyGiu(); HDN_GY[id] = { tieu: (HDN.chu_de_gy || {})[x.chu_de] || '', tl: '', cong: true, hen: '' }; hdnVe(); var t = $('hdnGyL' + id); if (t) t.focus(); }
function gyHenHdn(id) { $('hdnGyN' + id).textContent = $('hdnGyH' + id).value ? 'Duyệt, hẹn đăng' : 'Duyệt và đăng'; }
function gySoanHdn(id, nut) {   // trợ lý soạn nháp, không đăng
  var chu = nut.textContent; nut.disabled = true; nut.textContent = 'Trợ lý đang soạn…'; hdnGyGiu(); var giu = HDN_GY[id];
  delete HDN_GY[id];
  return hdnGoi('hdGYSoan', { id: id }).then(function () { bao('Đã soạn xong, anh xem lại rồi duyệt', true); }, function (e) { if (giu) HDN_GY[id] = giu; hdnGyLoi(nut, chu)(e); });
}
function gyHuyHdn(id, nut) {   // huỷ hẹn → mở lại ô sửa với đúng chữ đã duyệt
  var x = (HDN.gop_y || []).filter(function (y) { return y.id === id })[0] || {}; nut.disabled = true; hdnGyGiu();
  HDN_GY[id] = { tieu: x.tieu_de || '', tl: x.tra_loi || '', cong: !!x.cong, hen: '' };
  return hdnGoi('hdGYHuy', { id: id }).then(function () { bao('Đã huỷ hẹn, câu này chưa đăng', true); }, function (e) { delete HDN_GY[id]; hdnGyLoi(nut)(e); });
}
function gyTLHdn(id, nut) {
  var tl = $('hdnGyL' + id).value.trim(), hv = $('hdnGyH' + id).value, hen = hv ? Math.floor(Date.parse(hv + ':00+07:00') / 1000) : 0;   // giờ gõ là giờ Việt Nam
  if (tl.length < 2) { bao('Gõ câu trả lời trước'); $('hdnGyL' + id).focus(); return; }
  if (hv && !(hen > Date.now() / 1000)) { bao('Giờ hẹn phải ở phía trước'); $('hdnGyH' + id).focus(); return; }
  nut.disabled = true; hdnGyGiu(); var giu = HDN_GY[id], a = { id: id, tieu_de: $('hdnGyT' + id).value.trim(), tra_loi: tl, cong: $('hdnGyC' + id).checked, hen: hen };
  delete HDN_GY[id];
  return hdnGoi('hdGYTL', a).then(function () { bao(hen ? 'Đã duyệt. Tự đăng lúc ' + hdnGio(hen) : 'Đã trả lời góp ý', true); }, function (e) { HDN_GY[id] = giu; hdnGyLoi(nut)(e); });
}
function boHdFaq(id, nut) {
  if (!HDN_HAI['f' + id]) { HDN_HAI['f' + id] = 1; nut.textContent = 'Bấm lần nữa'; setTimeout(function () { HDN_HAI['f' + id] = 0; if (nut.isConnected) nut.textContent = 'Bỏ'; }, 3000); return; }
  return hdnGoi('hdFaq', { id: id, faq: false }).then(function () { bao('Đã bỏ khỏi Hỏi đáp', true); }, function (e) { bao(e.message); });
}

// ---------- 21/12 Bổ sung Sổ tay (sáng thứ Hai, từ câu đã chốt trong Hỏi đáp) ----------
function hdnKhoiChu(k) { if (!k) return ''; if (k.k === 're') return (k.hoi || '') + '\n' + (k.nhanh || []).map(function (x) { return '· Nếu ' + x.neu + ': ' + x.thi }).join('\n'); return k.t || ''; }
function hdnBsHtml(ds) {
  var tom = ds.filter(function (x) { return x.tt === 'tom' })[0], cho = ds.filter(function (x) { return x.tt === 'cho' });
  var h = '<div class="the"><h3>Bổ sung Sổ tay' + (cho.length ? ' <span class="nhan vang">' + cho.length + '</span>' : '') + '</h3>';
  h += '<p class="nho">Sáng thứ Hai trợ lý đọc câu đã chốt tuần qua và soạn chỗ cần thêm. Anh Duyệt là Sổ tay trong app NV đổi ngay, trợ lý dùng ngay, không cần triển khai.' + (tom && tom.tuan ? ' Tuần ' + esc(tom.tuan.slice(8, 10) + '/' + tom.tuan.slice(5, 7)) + '.' : '') + '</p>';
  if (tom && tom.ghi) h += '<p><b>Chỗ hay vấp:</b> ' + esc(tom.ghi) + '</p>';
  if (!cho.length) h += '<p class="nho">Chưa có đề xuất nào đang chờ.</p>';
  cho.forEach(function (x) {
    var noi = x.loai === 'quy_trinh' ? 'Quy trình / app' : x.muc ? 'Sổ tay: ' + x.muc.replace(/-/g, ' ') : 'Sổ tay: chủ đề mới "' + ((x.muc_moi || {}).ten || '') + '"';
    h += '<div class="hdnBs"><div class="nho">Từ ' + (x.tu || []).length + ' câu hỏi' + ((x.tu || []).length ? ' (#' + x.tu.join(', #') + ')' : '') + '</div><h4>' + esc(x.tieu_de) + '</h4>' +
      '<div class="hdnMoi" id="hdnBsT' + x.id + '">' + esc(hdnKhoiChu(x.khoi)) + '</div>' +
      '<div class="hdnNoiO"><span>' + esc(noi) + '</span>' + (x.ly_do ? '<span>' + esc(x.ly_do) + '</span>' : '') + '</div>' +
      '<div class="hdnNut"><button class="n" onclick="bsSuaHdn(' + x.id + ', this)">Sửa</button><button class="n" onclick="bsHdn(' + x.id + ', 0, this)">Bỏ</button><button class="n chinh" onclick="bsHdn(' + x.id + ', 1, this)">' + (x.loai === 'quy_trinh' ? 'Ghi nhận' : 'Duyệt') + '</button></div></div>';
  });
  h += '<div class="hdnNut" style="margin-top:12px"><button class="n" onclick="stLaiHdn(this)">Đưa Sổ tay về bản gốc</button></div></div>';
  return h;
}
function bsSuaHdn(id, nut) {   // sửa chữ trước khi duyệt: khối ghi = câu ghi, khối rẽ nhánh = câu hỏi
  var x = (HDN.bo_sung || []).filter(function (y) { return y.id === id })[0], o = $('hdnBsT' + id); if (!x || !o) return;
  if (o.tagName === 'TEXTAREA') { o.focus(); return; }
  var v = x.khoi && x.khoi.k === 're' ? x.khoi.hoi : (x.khoi || {}).t;
  o.outerHTML = '<textarea id="hdnBsT' + id + '" rows="3" style="width:100%;box-sizing:border-box;font-size:16px;padding:10px;border-radius:8px">' + esc(v || '') + '</textarea>';
  $('hdnBsT' + id).focus(); nut.textContent = 'Đang sửa';
}
function bsHdn(id, duyet, nut) {
  var o = $('hdnBsT' + id), sua = o && o.tagName === 'TEXTAREA' ? o.value.trim() : '';
  var lam = function () { nut.disabled = true; return hdnGoi(duyet ? 'hdBSDuyet' : 'hdBSBo', { id: id, sua: sua }).then(function () { bao(duyet ? 'Đã thêm vào Sổ tay. App NV đổi ngay.' : 'Đã bỏ đề xuất', true); }, function (e) { nut.disabled = false; bao(e.message); }); };
  if (duyet) return lam();
  if (!HDN_HAI['b' + id]) { HDN_HAI['b' + id] = 1; nut.textContent = 'Bấm lần nữa để bỏ'; setTimeout(function () { HDN_HAI['b' + id] = 0; if (nut.isConnected) nut.textContent = 'Bỏ'; }, 3000); return; }
  HDN_HAI['b' + id] = 0; return lam();
}
function stLaiHdn(nut) {
  if (!HDN_HAI.st) { HDN_HAI.st = 1; nut.textContent = 'Bấm lần nữa: bỏ hết phần đã thêm'; setTimeout(function () { HDN_HAI.st = 0; if (nut.isConnected) nut.textContent = 'Đưa Sổ tay về bản gốc'; }, 4000); return; }
  HDN_HAI.st = 0; nut.disabled = true; return hdnGoi('hdSoTayLai', {}).then(function () { bao('Sổ tay đã về bản gốc', true); }, function (e) { nut.disabled = false; bao(e.message); });
}
function gotHdn(id, nut) {   // anh gõ tự nhiên → AI gọt (không đăng)
  var t = $('hdnTl' + id), v = t && t.value.trim(); if (!v || v.length < 2) { bao('Gõ câu trả lời trước'); if (t) t.focus(); return; }
  nut.disabled = true; nut.textContent = 'AI đang gọt…';
  return goi('hdGot', { id: id, nhap: v }).then(function (g) { HDN_GOT[id] = g; hdnVe(); if (g.khong_got) bao('AI đang nghỉ, giữ nguyên câu anh gõ'); }, function (e) { nut.disabled = false; nut.textContent = 'Gọt bằng AI'; bao(e.message); });
}
