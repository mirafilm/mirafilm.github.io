// 20/12 (Hào duyệt đề xuất "Văn phòng: nền tối, Hỏi đáp NV…"): câu hỏi nhân viên là chuyện vận hành tiệm → /booth › Vận hành › Hỏi đáp
// (trước nằm ở /van-phong/ phòng Vận hành). Chỉ anh trả lời câu mới (quyết định 20/12); quản lý xem câu chờ + Hỏi đáp đã duyệt + câu hay hỏi để dặn ca.
// Máy chủ (cloudflare/src/hoi-dap.js): btQL hdCho (admin + quản lý chỉ xem) / hdDuyet / hdBo / hdFaq (chỉ admin).
//   → { chi_xem, cho[{id, luc, ten, cn, hoi, danh_gia, tra_loi, de_xuat{tom_tat, dang_co, goi_y, cau_gon, phuong_an[{ten, tra_loi, thay_doi, ly_do}]}, giong}],
//       faq[{id, cn, hoi, tra, luc}], gan[], tuan{co, gap, chua, ngoai}, hay[{k, n, cn{}, vd}] }
/* global $, esc, goi, bao */
/* exported veHdn, chonHdPa, duyetHdn, boHdn, boHdFaq */
var HDN = null, HDN_CHON = {}, HDN_HAI = {}, HDN_TIM = '';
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
    '.hdnNut{display:flex;gap:8px;flex-wrap:wrap;margin-top:6px}.hdnNut button{height:44px;padding:0 16px}' +
    '.hdnHay{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 12px;padding:10px 0;border-bottom:1px solid var(--vien);font-size:14px;font-variant-numeric:tabular-nums}' +
    '.hdnHay .r{text-align:right;white-space:nowrap}.hdnHay small{display:block;color:var(--phu);font-size:12px;margin-top:2px}' +
    '.hdnFaq{border-bottom:1px solid var(--vien);padding:10px 0;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 10px;align-items:start}' +
    '.hdnFaq b{font-weight:500}.hdnFaq p{margin:0;color:var(--phu);font-size:14px;grid-column:1}.hdnFaq button{grid-row:1/3;grid-column:2;height:36px}' +
    '.hdnTim{width:100%;box-sizing:border-box;font-size:16px;margin:4px 0 6px}';
  document.head.appendChild(s);
})();
function hdnGio(luc) { var t = new Date(luc * 1000 + 7 * 3600e3).toISOString(); return t.slice(11, 16) + ' ' + t.slice(8, 10) + '/' + t.slice(5, 7); }
var HDN_CHU_DE = { 'chua-co': 'Chưa có trong Sổ tay', khac: 'Khác' };
function hdnChuDe(k) { if (HDN_CHU_DE[k]) return HDN_CHU_DE[k]; var m = /^hoi-dap:(\d+)$/.exec(k); if (m) { var f = ((HDN && HDN.faq) || []).filter(function (x) { return x.id === +m[1] })[0]; return f ? 'Hỏi đáp: ' + f.hoi : 'Hỏi đáp #' + m[1]; } return 'Sổ tay: ' + k.replace(/-/g, ' '); }
function veHdn() {
  if (window.HDN_MAU) { HDN = window.HDN_MAU; hdnVe(); return; }
  $('hdn').innerHTML = '<p class="nho">Đang tải…</p>';
  goi('hdCho', {}).then(function (d) { HDN = d; hdnVe(); }, function (e) { $('hdn').innerHTML = '<p class="nho">' + esc(e.message) + '</p>'; });
}
function hdnVe() {
  HDN = HDN || {}; var d = HDN; d.cho = d.cho || []; d.faq = d.faq || []; d.hay = d.hay || [];
  var t = d.tuan || {}, h = '<div class="hdnDau"><h2>Hỏi đáp nhân viên</h2><small>' + (d.chi_xem ? 'Chỉ xem · anh Hào trả lời câu mới' : '7 ngày: trợ lý trả lời ' + ((t.co || 0) + (t.ngoai || 0)) + ' câu, ' + (t.gap || 0) + ' gấp, ' + (t.chua || 0) + ' gửi anh') + '</small></div>';
  h += '<div class="the"><h3>Chờ ' + (d.chi_xem ? 'anh Hào' : 'anh') + ' trả lời' + (d.cho.length ? ' <span class="nhan vang">' + d.cho.length + '</span>' : '') + '</h3>';
  if (!d.cho.length) h += '<p class="nho">Không có câu nào đang chờ.</p>';
  d.cho.forEach(function (r) {
    var dx = r.de_xuat || {}, pa = dx.phuong_an || [], chon = HDN_CHON[r.id] != null ? HDN_CHON[r.id] : pa.length ? (dx.goi_y || 0) : -1;
    h += '<div class="hdnThe"><div class="nho">' + esc([r.ten, r.cn, hdnGio(r.luc)].filter(Boolean).join(' · ')) + (r.giong ? ' · <b>' + (r.giong + 1) + ' người hỏi giống</b>' : '') + '</div><div class="hdnHoi">"' + esc(r.hoi) + '"</div>';
    if (r.danh_gia === 'sai') h += '<p class="nho">Trợ lý đã trả lời, nhân viên bấm Chưa đúng: ' + esc(r.tra_loi) + '</p>';
    if (d.chi_xem) { h += '</div>'; return; }
    if (pa.length) {
      h += '<h4>Đề xuất của trợ lý</h4>' + (dx.tom_tat ? '<p class="nho">' + esc(dx.tom_tat) + (dx.dang_co ? ' Đang có: ' + esc(dx.dang_co) : '') + '</p>' : '');
      h += pa.map(function (x, i) {
        return '<label class="hdnPa' + (i === chon ? ' on' : '') + '"><input type="radio" name="hdnp' + r.id + '"' + (i === chon ? ' checked' : '') + ' onchange="chonHdPa(' + r.id + ',' + i + ')"><span><b>' + esc(x.ten) + (i === dx.goi_y ? ' <span class="nhan vang">gợi ý</span>' : '') + '</b>' +
          '<span class="nho">' + esc(x.tra_loi) + '</span>' + (x.thay_doi ? '<code>' + esc(x.thay_doi) + '</code>' : '') + (x.ly_do ? '<span class="nho">' + esc(x.ly_do) + '</span>' : '') + '</span></label>';
      }).join('') + '<label class="hdnPa' + (chon === -1 ? ' on' : '') + '"><input type="radio" name="hdnp' + r.id + '"' + (chon === -1 ? ' checked' : '') + ' onchange="chonHdPa(' + r.id + ',-1)"><span><b>Anh tự trả lời</b><span class="nho">Gõ câu trả lời bên dưới.</span></span></label>';
    } else h += '<p class="nho">Trợ lý đang soạn đề xuất (tối đa 5 phút). Anh có thể trả lời luôn.</p>';
    var tl = chon >= 0 && pa[chon] ? pa[chon].tra_loi : '';
    h += '<label class="hdnLb">Câu gửi nhân viên<textarea id="hdnTl' + r.id + '" rows="3">' + esc(tl) + '</textarea></label>' +
      '<label class="hdnLb">Câu hỏi trong mục Hỏi đáp<input id="hdnCg' + r.id + '" value="' + esc(dx.cau_gon || r.hoi) + '"></label>' +
      '<label class="hdnChk"><input type="checkbox" id="hdnFq' + r.id + '" checked> Thêm vào Hỏi đáp để trợ lý trả lời lần sau</label>' +
      (chon >= 0 && pa[chon] && pa[chon].thay_doi && /mirafilm\.json/.test(pa[chon].thay_doi) ? '<p class="nho">Phương án này đổi quy tắc trong mirafilm.json: sau khi duyệt, nhắn Claude "OK triển khai" để sửa cấu hình.</p>' : '') +
      '<div class="hdnNut"><button class="n chinh" onclick="duyetHdn(' + r.id + ', this)">Duyệt và gửi</button><button class="n" onclick="boHdn(' + r.id + ', this)">Đóng câu</button></div></div>';
  });
  h += '</div>';
  // câu hay hỏi 4 tuần: chủ đề nào hỏi nhiều → sửa Sổ tay / nhắc khi giao ca
  if ((d.hay || []).length) h += '<div class="the"><h3>Hay hỏi 4 tuần qua</h3><p class="nho">Chủ đề hỏi nhiều nên viết rõ hơn trong Sổ tay hoặc nhắc khi giao ca.</p>' + d.hay.map(function (x) {
    var cn = Object.keys(x.cn || {}).sort().map(function (k) { return k + ' ' + x.cn[k] }).join(' | ');
    return '<div class="hdnHay"><div>' + esc(hdnChuDe(x.k)) + '<small>Ví dụ: "' + esc(x.vd) + '"</small></div><div class="r">' + x.n + ' câu<small>' + esc(cn) + '</small></div></div>' }).join('') + '</div>';
  var faq = (d.faq || []).filter(function (f) { return !HDN_TIM || (f.hoi + ' ' + f.tra).toLowerCase().indexOf(HDN_TIM) >= 0 });
  h += '<div class="the"><h3>Hỏi đáp đã duyệt (' + (d.faq || []).length + ')</h3><input class="hdnTim" type="search" placeholder="Tìm câu hỏi" value="' + esc(HDN_TIM) + '" oninput="HDN_TIM=this.value.toLowerCase();hdnVeFaq()"><div id="hdnFaq">' + hdnFaqHtml(faq) + '</div></div>';
  $('hdn').innerHTML = h;
}
function hdnFaqHtml(ds) {
  return ds.length ? ds.map(function (f) { return '<div class="hdnFaq"><b>' + esc(f.hoi) + '</b><p>' + esc(f.tra) + '</p>' + (HDN.chi_xem ? '' : '<button class="n" onclick="boHdFaq(' + f.id + ', this)">Bỏ</button>') + '</div>' }).join('') : '<p class="nho">Chưa có câu nào.</p>';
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
  return hdnGoi('hdDuyet', { id: id, tra_loi: tl, cau_gon: $('hdnCg' + id).value.trim(), faq: $('hdnFq' + id).checked }).then(function () { bao('Đã gửi câu trả lời cho nhân viên', true); }, function (e) { nut.disabled = false; bao(e.message); });
}
function boHdn(id, nut) {   // bấm 2 lần (không dùng confirm)
  if (!HDN_HAI[id]) { HDN_HAI[id] = 1; nut.textContent = 'Bấm lần nữa để đóng'; setTimeout(function () { HDN_HAI[id] = 0; if (nut.isConnected) nut.textContent = 'Đóng câu'; }, 3000); return; }
  HDN_HAI[id] = 0; return hdnGoi('hdBo', { id: id, ly_do: 'Câu này không cần trả lời thêm.' }).then(function () { bao('Đã đóng câu hỏi', true); }, function (e) { bao(e.message); });
}
function boHdFaq(id, nut) {
  if (!HDN_HAI['f' + id]) { HDN_HAI['f' + id] = 1; nut.textContent = 'Bấm lần nữa'; setTimeout(function () { HDN_HAI['f' + id] = 0; if (nut.isConnected) nut.textContent = 'Bỏ'; }, 3000); return; }
  return hdnGoi('hdFaq', { id: id, faq: false }).then(function () { bao('Đã bỏ khỏi Hỏi đáp', true); }, function (e) { bao(e.message); });
}
