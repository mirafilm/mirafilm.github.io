/* global ngGon, lkKem, $, esc, goi, bao, dangTai, ngay, khoang, thuNgay, chipKy, cauHinh, soDo, ttPhong, AT_KY:writable, AT_CN:writable, AT_PHONG:writable, AT_THU:writable */
// ================= HÀNH VI KHÁCH TRÊN MÀN CẢM ỨNG (12/12/2026, Hào "làm") =================
// Số thật từ bảng hanh_vi (app MirafilmBooth ghi từ 07/12: mỗi lượt khách 1 dòng, kể cả bỏ ngang; không ảnh, không thông tin khách).
// Máy chủ gom sẵn (lenh 'hanhVi', chỉ admin): phễu theo màn, bỏ ngang, thời gian mỗi màn, lưới chạm, chạm chết, chạm dồn, theo phòng.
// Ảnh nền bản đồ chạm (hv/*.jpg) là giao diện ngang chung – phòng có giao diện riêng (CN1) nút có thể lệch chút.
// 18/12: dùng chung bộ lọc AT_KY/AT_CN/AT_PHONG/AT_THU với Analytics (tab gộp)
var HV_MAN = '', HV_CHE = 'nhiet', HV_HUONG = 0, HV_KQ = null;
var HV_TEN = [['may', 'Chọn máy ảnh'], ['mau', 'Ảnh mẫu'], ['kho', 'Chọn khổ'], ['sl', 'Số lượng'], ['tt', 'Thanh toán'], ['ck', 'Chuyển khoản'], ['ttok', 'Đã trả tiền'],
  ['khung', 'Chọn khung'], ['cb', 'Chuẩn bị'], ['chup', 'Chụp'], ['chonanh', 'Chọn ảnh'], ['tai', 'Xử lý ảnh'], ['kq', 'Xem ảnh'], ['xong', 'Màn cuối']];
var HV_ANH = { may: 1, kho: 1, sl: 1, tt: 1, khung: 1, chonanh: 1, xong: 1 };   // có ảnh nền hv/<màn>.jpg (bản ngang)
function hvTen(id) { for (var i = 0; i < HV_TEN.length; i++) if (HV_TEN[i][0] === id) return HV_TEN[i][1]; return id; }
function hvThuTu(id) { for (var i = 0; i < HV_TEN.length; i++) if (HV_TEN[i][0] === id) return i; return 99; }
function hvNut(t, man) {   // tên nút app ghi (id phần tử, hoặc lớp:thứ tự trong màn) → chữ dễ đọc (12/12)
  var ID = { mayNext: 'Next', khoNext: 'Next', kNext: 'Next', caNext: 'Next', khoNho: 'Khổ nhỏ', khoLon: 'Khổ lớn', slTru: 'Bớt (−)', ttTraNut: 'Trả tiền', ttNhet: 'Tiền mặt', ttBack: 'Back',
    kTruoc: 'Trang khung trước', kSau: 'Trang khung sau', nutCK: 'Chuyển khoản', ttMa: 'Ô mã giảm giá', xongQrO: 'Mã QR', xongVid: 'Video', 'chuNut': 'Finish', 'chuNut imbue': 'Finish' };
  if (ID[t]) return ID[t];
  if (/^o\d+$/.test(t)) return 'Ô ảnh ' + t.slice(1);   // ô ảnh (kso) màn Chọn ảnh
  var NUT = { may: ['Back'], mau: ['Back', 'Next'], kho: ['Back'], sl: ['Bớt (−)', 'Thêm (+)', 'Back', 'Next'], ck: ['Huỷ chuyển khoản'], kq: ['Next (in ảnh)'], khung: [] };
  var m = /^([a-zA-Z]+)(?::(\d+))?$/.exec(t); if (!m) return t;
  var lop = m[1], so = +(m[2] || 1);
  if (lop === 'nutA' && NUT[man] && NUT[man][so - 1]) return NUT[man][so - 1];
  if (lop === 'cam') return 'Máy ảnh thứ ' + so;
  if (lop === 'ttNut') return ['Trả tiền', 'Tiền mặt', 'Chuyển khoản'][so - 1] || 'Nút thanh toán';
  if (lop === 'vien') return so === 1 ? 'Chụp lại' : 'Giữ ảnh';
  if (lop === 'kso') return 'Ô ảnh';
  if (lop === 'kc' || lop === 'khung') return 'Khung ' + so;
  if (lop === 'anh' || lop === 'ca') return 'Ảnh ' + so;
  return t.replace(/:(\d+)$/, ' #$1');
}
function hvSo(n) { return Number(n || 0).toLocaleString('vi-VN'); }
function hvPt(a, b) { return b ? Math.round(a / b * 100) : 0; }
function veHv() {
  dangTai('hv'); var d = new Date(), k;
  if (AT_KY === '7' || AT_KY === '30') { var t = new Date(d); t.setDate(d.getDate() - (AT_KY === '7' ? 6 : 29)); k = { tu: ngay(t), den: ngay(d) }; } else k = khoang(AT_KY);
  cauHinh().then(function (c) {
    var sd = soDo(c), live = {}; sd.cn.forEach(function (x) { if (x.live) live[x.ma] = x.live; });
    if (AT_PHONG && AT_CN && sd.phongCn[AT_PHONG] !== AT_CN) AT_PHONG = '';
    var a = { tu: k.tu, den: k.den }; if (AT_CN) a.cn = AT_CN; if (AT_PHONG) a.phong = AT_PHONG; if (!AT_THU) a.live = live;
    return goi('hanhVi', a).then(function (kq) { HV_KQ = { kq: kq, sd: sd, k: k }; veHvMoi(); });
  }).catch(function (e) { $('hv').innerHTML = ''; bao(e.message) });
}
function veHvMoi() {
  var kq = HV_KQ.kq, sd = HV_KQ.sd, n = kq.luot;
  var cnLive = sd.cn.filter(function (c) { return c.live }), cnThu = sd.cn.filter(function (c) { return !c.live });
  var h = '<div class="chip">' + chipKy('AT_KY', 'veHv', [['7', '7 ngày'], ['30', '30 ngày'], ['thang', 'Tháng này'], ['thangtruoc', 'Tháng trước']]) +
    '<select onchange="AT_CN=this.value;AT_PHONG=\'\';veHv()" aria-label="Chi nhánh"><option value="">Mọi CN</option>' + sd.cn.map(function (c) { return '<option value="' + esc(c.ma) + '"' + (c.ma === AT_CN ? ' selected' : '') + '>' + esc(c.ma) + (c.live || AT_THU ? '' : ' (chưa go live)') + '</option>' }).join('') + '</select>' +
    '<select onchange="AT_PHONG=this.value;veHv()" aria-label="Phòng"><option value="">' + (AT_CN ? 'Mọi phòng ' + esc(AT_CN) : 'Phòng') + '</option>' + sd.cn.filter(function (c) { return !AT_CN || c.ma === AT_CN }).map(function (c) { return '<optgroup label="' + esc(c.ma) + '">' + c.phong.map(function (x) { return '<option' + (x === AT_PHONG ? ' selected' : '') + '>' + esc(x) + '</option>' }).join('') + '</optgroup>' }).join('') + '</select>' +
    '<button class="' + (AT_THU ? 'on' : '') + '" onclick="AT_THU=!AT_THU;veHv()">Xem cả dữ liệu thử</button>' + '</div>' +
    '<p class="nho ghiChu" style="margin:-6px 0 12px">' + esc(ngGon(HV_KQ.k.tu)) + ' đến ' + esc(ngGon(HV_KQ.k.den)) + ' | ' + hvSo(n) + ' lượt khách. Mỗi lượt tính từ lúc khách chạm màn chờ tới khi về lại màn chờ, kể cả bỏ ngang. Không tính lượt test của nhân viên và lượt <b>chạm thử rồi đi</b> (chỉ ở màn Chọn máy ảnh ≤ 20 giây, chưa chọn máy' + (kq.thu ? ': ' + hvSo(kq.thu) + ' lượt' : '') + '). ' +
    (AT_THU ? '<b style="color:var(--cam,#E39A3B)">Đang xem cả dữ liệu thử.</b>' : cnLive.length ? 'Chỉ tính từ lúc go live: ' + cnLive.map(function (c) { return esc(c.ma) + ' từ ' + thuNgay(c.live) }).join(' · ') + '.' : '') +
    (kq.cat ? ' <b>Quá nhiều lượt, chỉ tính 5.000 lượt gần nhất.</b>' : '') + '</p>';
  if (!n) { $('hv').innerHTML = h + '<div class="the"><p class="nho">Chưa có lượt khách nào trong khoảng này. App ghi hành vi từ 07/12 (CN3) và 09/12 (CN1).</p></div>'; return; }
  var ids = Object.keys(kq.man).sort(function (a, b) { return hvThuTu(a) - hvThuTu(b) });
  var tongCham = 0, tongChet = 0, tongDon = 0; ids.forEach(function (id) { var m = kq.man[id]; tongCham += m.cham; tongChet += m.chet; tongDon += m.don; });
  var boDs = Object.keys(kq.bo).map(function (x) { var p = x.split('|'); return { man: p[0], kieu: p[1], n: kq.bo[x] } }).sort(function (a, b) { return b.n - a.n });
  var boMan = {}; boDs.forEach(function (b) { boMan[b.man] = (boMan[b.man] || 0) + b.n; });
  var boNhat = Object.keys(boMan).sort(function (a, b) { return boMan[b] - boMan[a] })[0];
  var caLuot = kq.man.chonanh ? kq.man.chonanh.luot : 0;
  h += '<div class="kpi"><div><span>Lượt khách</span><b>' + hvSo(n) + '</b><span>' + (kq.thu ? 'không tính ' + hvSo(kq.thu) + ' lượt chạm thử rồi đi' : 'khách bắt đầu chọn máy') + '</span></div>' +
    '<div><span>Đi hết tới in</span><b>' + hvPt(kq.xong, n) + '%</b><span>' + hvSo(kq.xong) + ' lượt</span></div>' +
    '<div><span>Bỏ ngang</span><b class="xuong">' + hvSo(n - kq.xong) + '</b><span>' + (boNhat ? 'nhiều nhất ở ' + esc(hvTen(boNhat)) + ' (' + boMan[boNhat] + ')' : '—') + '</span></div>' +
    '<div><span>Chạm chết</span><b>' + (tongCham ? (tongChet / tongCham * 100).toFixed(1).replace('.', ',') : '0') + '%</b><span>chạm không trúng nút nào</span></div>' +
    '<div><span>Chạm dồn</span><b>' + hvSo(tongDon) + '</b><span>≥3 lần/giây cùng chỗ</span></div>' +
    '<div><span>Hết giờ chọn ảnh</span><b>' + hvPt(kq.het.chonanh || 0, caLuot) + '%</b><span>số lượt tới màn Chọn ảnh</span></div></div>';
  // 1. ban do cham
  var coCham = ids.filter(function (id) { return kq.man[id].cham > 0 });
  if (!HV_MAN || coCham.indexOf(HV_MAN) < 0) HV_MAN = coCham.indexOf('tt') >= 0 ? 'tt' : coCham[0] || '';
  var m = kq.man[HV_MAN];
  if (m) {
    var coDoc = Object.keys(m.o[1]).length > 0, coNgang = Object.keys(m.o[0]).length > 0;
    if (HV_HUONG === 1 && !coDoc) HV_HUONG = 0; if (HV_HUONG === 0 && !coNgang && coDoc) HV_HUONG = 1;
    var anh = HV_HUONG === 0 && HV_ANH[HV_MAN] ? 'hv/' + HV_MAN + '.jpg' : '';
    var vung = hvVungChet(m.oc[HV_HUONG], kq.luoi, HV_HUONG), dChet = 0; Object.keys(m.oc[HV_HUONG]).forEach(function (x) { dChet += m.oc[HV_HUONG][x] });
    var nut = Object.keys(m.nut).sort(function (a, b) { return m.nut[b] - m.nut[a] }), tongNut = 0; nut.forEach(function (x) { tongNut += m.nut[x] });
    h += '<div class="the"><h3>1. Khách chạm vào đâu</h3><div class="chip">' + coCham.map(function (id) { return '<button class="' + (id === HV_MAN ? 'on' : '') + '" onclick="HV_MAN=\'' + id + '\';veHvMoi()">' + esc(hvTen(id)) + '</button>' }).join('') + '</div>' +
      '<div class="chip"><button class="' + (HV_CHE === 'nhiet' ? 'on' : '') + '" onclick="HV_CHE=\'nhiet\';veHvMoi()">Bản đồ nhiệt</button><button class="' + (HV_CHE === 'chet' ? 'on' : '') + '" onclick="HV_CHE=\'chet\';veHvMoi()">Chỉ chạm chết &amp; chạm dồn</button>' +
      (coDoc && coNgang ? '<button class="' + (HV_HUONG === 0 ? 'on' : '') + '" onclick="HV_HUONG=0;veHvMoi()">Máy màn ngang</button><button class="' + (HV_HUONG === 1 ? 'on' : '') + '" onclick="HV_HUONG=1;veHvMoi()">Máy màn dọc</button>' : '') + '</div>' +
      '<div class="hvBoc"><div><div class="hvKhung' + (HV_HUONG ? ' doc' : '') + (anh ? '' : ' trong') + '">' + (anh ? '<img src="' + anh + '" alt="">' : '') + '<canvas id="hvCv"></canvas>' +
      (HV_CHE === 'chet' ? vung.map(function (v) { return '<div class="hvVung" style="left:' + v.x + '%;top:' + v.y + '%;width:' + v.w + '%;height:' + v.h + '%"><b>' + hvPt(v.n, dChet) + '%</b></div>' }).join('') : '') + '</div>' +
      (HV_CHE === 'nhiet' ? '<div class="hvThang"><span>Ít</span><i></i><span>Nhiều</span><span>· ' + hvSo(m.cham) + ' lần chạm ở ' + hvSo(m.luot) + ' lượt' + (anh ? ' · nền là giao diện ngang chung, phòng có giao diện riêng nút có thể lệch' : '') + '</span></div>'
        : '<div class="hvThang"><span style="color:#F08A7E">● chạm chết</span> <span style="color:#E8B04A">● chạm dồn</span> · khung = vùng có nhiều chạm chết nhất</div>') + '</div>' +
      '<div class="hvDs"><div class="muc"><span class="nho">Khách ở màn này (trung vị)</span><span class="so vang">' + m.giay + ' giây</span></div>' +
      '<div class="muc"><b>Chạm chết</b><span class="so">' + hvSo(m.chet) + ' · ' + hvPt(m.chet, m.cham) + '%</span><div class="nho">Chạm không trúng nút nào. ' + (vung.length ? 'Nhiều nhất ở vùng ' + esc(vung[0].ten) + ' (' + hvPt(vung[0].n, dChet) + '%). Bật "Chỉ chạm chết" để xem chỗ.' : '') + '</div></div>' +
      '<div class="muc"><b>Chạm dồn</b><span class="so vang">' + hvSo(m.don) + ' lần</span><div class="nho">Chạm ≥3 lần trong 1 giây cùng chỗ, thường là khách sốt ruột vì màn chưa phản hồi.</div></div>' +
      (kq.het[HV_MAN] ? '<div class="muc"><b>Hết giờ tự chuyển</b><span class="so">' + hvPt(kq.het[HV_MAN], m.luot) + '%</span><div class="nho">' + hvSo(kq.het[HV_MAN]) + ' lượt hết đếm ngược ở màn này.</div></div>' : '') +
      '<div class="muc"><span class="nho">Nút được chạm nhiều nhất</span>' + (nut.length ? nut.slice(0, 6).map(function (x) { return '<div class="thanh" style="grid-template-columns:120px minmax(0,1fr) 40px;margin:5px 0"><span>' + esc(hvNut(x, HV_MAN)) + '</span><i><em style="width:' + hvPt(m.nut[x], tongNut) + '%"></em></i><small>' + hvPt(m.nut[x], tongNut) + '%</small></div>' }).join('') : '<div class="nho">—</div>') + '</div>' +
      '</div></div></div>';
  }
  // 2. pheu + 3. ly do bo
  var pheu = [['Bắt đầu chọn máy', n]];
  ids.forEach(function (id) { if (id === 'ttok' || id === 'ck') return; pheu.push([hvTen(id), kq.man[id].luot]); if (id === 'tt') pheu.push(['Đã trả tiền', kq.tra]); });
  if (kq.man.xong) pheu[pheu.length - 1][1] = Math.max(pheu[pheu.length - 1][1], kq.xong);
  var roiMx = 0, roiTen = ''; pheu.forEach(function (b, i) { if (i && pheu[i - 1][1] - b[1] > roiMx) { roiMx = pheu[i - 1][1] - b[1]; roiTen = pheu[i - 1][0] + '</b> và <b>' + b[0]; } });
  var KIEU = { bo: 'để yên tới hết giờ', het: 'hết đếm ngược', ve: 'quay về màn chờ' };
  h += '<div class="hvHai"><div class="the pheu"><h3>2. Khách đi tới bước nào</h3>' + pheu.map(function (b, i) { var roi = i ? pheu[i - 1][1] - b[1] : 0;
      return '<div class="thanh"><span>' + esc(b[0]) + '</span><i><em style="width:' + hvPt(b[1], n) + '%;background:' + (b[0] === 'Đã trả tiền' ? 'var(--do)' : 'var(--vang)') + '"></em></i><small>' + hvSo(b[1]) + (roi > 0 ? ' <span class="roi">−' + roi + '</span>' : '') + '</small></div>' }).join('') +
    (roiMx ? '<p class="nho">Rơi nhiều nhất giữa <b>' + roiTen + '</b> (−' + roiMx + ' lượt).</p>' : '') + '</div>' +
    '<div class="the"><h3>3. Khách bỏ ngang ở đâu</h3>' + (boDs.length ? (function () { var mx = boDs[0].n; return boDs.slice(0, 8).map(function (b) { return '<div class="thanh"><span>' + esc(hvTen(b.man)) + ' <small class="nho">' + KIEU[b.kieu] + '</small></span><i><em style="width:' + hvPt(b.n, mx) + '%;background:var(--do)"></em></i><small>' + b.n + '</small></div>' }).join('') })() : '<p class="nho">Không có lượt bỏ ngang.</p>') +
    '<p class="nho">Thanh toán: ' + (Object.keys(kq.tt).length ? Object.keys(kq.tt).sort(function (a, b) { return kq.tt[b] - kq.tt[a] }).map(function (x) { return esc({ TM: 'tiền mặt', CK: 'chuyển khoản', 'TM+CK': 'tiền mặt + CK', Ma: 'mã ưu đãi' }[x] || x) + ' ' + hvPt(kq.tt[x], kq.tra || n) + '%' }).join(' · ') : '—') + '.</p></div></div>';
  // 4. thoi gian + 5. phong
  var tg = ids.filter(function (id) { return kq.man[id].giay > 0 && id !== 'tai' }), gm = Math.max.apply(null, tg.map(function (id) { return kq.man[id].giay }).concat([1]));
  var ph = Object.keys(kq.phong).sort(function (a, b) { return ttPhong(sd, a) - ttPhong(sd, b) || (a < b ? -1 : 1) });
  h += '<div class="hvHai"><div class="the"><h3>4. Khách dừng ở mỗi màn bao lâu</h3>' + tg.map(function (id) { return '<div class="thanh"><span>' + esc(hvTen(id)) + '</span><i><em style="width:' + hvPt(kq.man[id].giay, gm) + '%"></em></i><small>' + kq.man[id].giay + ' giây</small></div>' }).join('') +
    '<p class="nho">Trung vị (lượt ở giữa). Màn chờ lâu bất thường: xem bản đồ chạm của màn đó.</p></div>' +
    '<div class="the"><h3>5. So sánh phòng</h3>' + ph.map(function (p) { var r = kq.phong[p], bo = hvPt(r.luot - r.xong, r.luot); return '<div class="thanh"><span>' + lkKem('ph', { ngay: HV_KQ.k.tu, den: HV_KQ.k.den, phong: p }, esc(p)) + '</span><i><em style="width:' + bo + '%;background:var(--do)"></em></i><small>' + bo + '% bỏ · ' + r.luot + ' lượt' + ((kq.thuPhong || {})[p] ? ' (+' + kq.thuPhong[p] + ' chạm thử)' : '') + ' · chạm chết ' + hvPt(r.chet, r.cham) + '%</small></div>' }).join('') +
    '<p class="nho">Mỗi lần đổi giao diện, so tỉ lệ bỏ ngang và chạm chết trước/sau để biết thay đổi có hiệu quả không.</p></div></div>';
  $('hv').innerHTML = h;
  if (m) { var cv = $('hvCv'), ve = function () { hvVe(cv, m, kq.luoi, HV_HUONG, HV_CHE) }, img = cv.previousSibling; if (img && img.tagName === 'IMG' && !img.complete) img.onload = ve; else ve(); }
}
function hvVungChet(oc, luoi, doc) {   // chia màn 3 x 3, trả các vùng có ≥15% chạm chết (nhiều nhất trước)
  var gx = doc ? luoi[1] : luoi[0], gy = doc ? luoi[0] : luoi[1], o = {}, tong = 0, TEN = [['trên trái', 'trên giữa', 'trên phải'], ['giữa trái', 'chính giữa', 'giữa phải'], ['dưới trái', 'dưới giữa', 'dưới phải']];
  Object.keys(oc).forEach(function (k) { var i = +k, x = i % gx, y = Math.floor(i / gx), c = Math.min(2, Math.floor(x / gx * 3)), r = Math.min(2, Math.floor(y / gy * 3)), kk = r * 3 + c; o[kk] = (o[kk] || 0) + oc[k]; tong += oc[k]; });
  return Object.keys(o).filter(function (k) { return o[k] >= tong * 0.15 && o[k] >= 3 }).sort(function (a, b) { return o[b] - o[a] }).slice(0, 3).map(function (k) { var r = Math.floor(k / 3), c = k % 3;
    return { x: c * 33.33 + 1, y: r * 33.33 + 1, w: 31.33, h: 31.33, n: o[k], ten: TEN[r][c] } });
}
function hvVe(cv, m, luoi, doc, che) {
  var W = cv.width = cv.clientWidth * 2, H = cv.height = cv.clientHeight * 2, g = cv.getContext('2d');
  if (che === 'chet') {
    m.diem.forEach(function (p) { if (p[0] !== doc) return; g.fillStyle = p[3] === 1 ? 'rgba(240,138,126,.8)' : 'rgba(232,176,74,.7)'; g.beginPath(); g.arc(p[1] / 100 * W, p[2] / 100 * H, W / (doc ? 140 : 240), 0, 7); g.fill(); });
    return;
  }
  var gx = doc ? luoi[1] : luoi[0], gy = doc ? luoi[0] : luoi[1], S = 4, w = gx * S, hh = gy * S, A = new Float32Array(w * hh), r = S * 1.3, mx = 0, i, x, y, bin = m.o[doc];
  Object.keys(bin).forEach(function (k) { var j = +k, cx = (j % gx + .5) * S, cy = (Math.floor(j / gx) + .5) * S, v = bin[k];
    for (y = Math.max(0, Math.floor(cy - r * 2.5)); y < Math.min(hh, cy + r * 2.5); y++) for (x = Math.max(0, Math.floor(cx - r * 2.5)); x < Math.min(w, cx + r * 2.5); x++) A[y * w + x] += v * Math.exp(-((x - cx) * (x - cx) + (y - cy) * (y - cy)) / (r * r)); });
  for (i = 0; i < A.length; i++) if (A[i] > mx) mx = A[i];
  var nho = document.createElement('canvas'); nho.width = w; nho.height = hh; var g2 = nho.getContext('2d'), im = g2.createImageData(w, hh), d = im.data;
  var bang = [[0, 120, 30, 60, 0], [.25, 200, 50, 60, .45], [.6, 240, 140, 60, .65], [1, 255, 235, 130, .82]];
  for (i = 0; i < A.length; i++) {
    var v = Math.pow(A[i] / (mx || 1), .6), o = i * 4; if (v < .08) { d[o + 3] = 0; continue; }
    for (var kk = 1; kk < bang.length - 1 && v > bang[kk][0]; kk++);
    var a = bang[kk - 1], b = bang[kk], t = Math.min(1, (v - a[0]) / (b[0] - a[0]));
    d[o] = a[1] + (b[1] - a[1]) * t; d[o + 1] = a[2] + (b[2] - a[2]) * t; d[o + 2] = a[3] + (b[3] - a[3]) * t; d[o + 3] = 255 * (a[4] + (b[4] - a[4]) * t);
  }
  g2.putImageData(im, 0, 0); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(nho, 0, 0, W, H);
}
