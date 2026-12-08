// Chốt ca dọc trong app nhân viên (04/12/2026). Máy chủ: btNV ccMo / chiThem / chiXoa / ccGui (api.mirafilm.vn, Worker chot-ca.js).
// Nháp tự lưu trong máy (localStorage 'mfcc|CN|ngày|ca'); gửi không được vì mất mạng → giữ trong hộp chờ 'mfcc_hop', tự gửi lại khi có mạng.
(function () {
  var A = null, D = null, V = null, KEY = '', CHON = { cn: '', ngay: '', ca: '' }, $ = function (i) { return document.getElementById(i); };
  function e(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function tien(n) { return (n < 0 ? '−' : '') + Math.abs(Math.round(n || 0)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  function soCua(x) { var s = String(x == null ? '' : x).replace(/\D/g, ''); return s === '' ? '' : +s; }
  function n(x) { return +x || 0; }
  function ls(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || 'null'); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (er) { return null; } }
  function thu(d) { var p = d.split('-'), x = new Date(+p[0], +p[1] - 1, +p[2]); return ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][x.getDay()] + ' ' + p[2] + '/' + p[1]; }
  function thuDai(d) { var p = d.split('-'), x = new Date(+p[0], +p[1] - 1, +p[2]); return ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'][x.getDay()] + ' ' + p[2] + '/' + p[1] + '/' + p[0]; }
  function luuNhap() { if (KEY && V) { V._luc = Date.now(); ls(KEY, V); } }
  function mangLoi(er) { return /Mất kết nối/.test(er && er.message || ''); }

  function hop() { return ls('mfcc_hop') || []; }
  function guiHop() {
    var h = hop(); if (!h.length || !navigator.onLine) return;
    var x = h[0];
    A.nv('ccGui', x).then(function () { ls('mfcc_hop', hop().slice(1)); ls('mfcc|' + x.cn + '|' + x.ngay + '|' + x.ca, null); A.bao('Đã gửi chốt ca ' + x.ca + ' ' + x.cn + ' (gửi lại khi có mạng).', true); if (D && D.cn === x.cn && D.ca === x.ca && D.ngay === x.ngay && !document.getElementById('tabChot').classList.contains('an')) mo(); guiHop(); },
      function (er) { if (!mangLoi(er)) { ls('mfcc_hop', hop().slice(1)); A.bao('Chốt ca chờ gửi bị từ chối: ' + er.message + ' – mở Chốt ca để sửa.'); } });
  }
  window.addEventListener('online', guiHop); setInterval(guiHop, 30000);

  // 08/12 (Hào): chi nhánh CK tự động – Chốt ca GỌN 1 màn hình, tách 2 luồng: TIỀN MẶT (két: + máy, + phụ kiện TM, − đổi tiền, − chi)
  // và CHUYỂN KHOẢN (Lark báo tổng; máy + cọc tự tách, nhân viên chỉ gõ phụ kiện CK, phần còn lại = khách CK đổi tiền) → hoá đơn cần xuất.
  function cssGon() {
    if ($('ccGonCss')) return;
    var s = document.createElement('style'); s.id = 'ccGonCss';
    s.textContent = '.cc2 .the{padding:10px 12px;margin-bottom:8px}' +
      '.cc2 .dau2{display:flex;justify-content:space-between;align-items:baseline;gap:8px;flex-wrap:wrap}.cc2 .dau2 b{font-size:19px}.cc2 .dau2 span{color:var(--phu);font-size:13px}' +
      '.cc2 .dau3{color:var(--phu);font-size:12.5px;margin-top:2px}.cc2 .cn3{display:flex;border:1px solid var(--vien);border-radius:8px;overflow:hidden}.cc2 .cn3 button{background:none;color:var(--phu);border:0;border-radius:0;padding:4px 10px;font-size:13px;margin:0}.cc2 .cn3 button.on{background:var(--vang);color:#141110;font-weight:600}' +
      '.cc2 .nv2{margin-top:6px;display:flex;flex-wrap:wrap;gap:6px;align-items:center}.cc2 .nv2 .chip{padding:4px 10px;font-size:13px;margin:0}.cc2 .nv2 select{width:auto;padding:4px 8px;font-size:13px}' +
      '.cc2 h3{font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:var(--vang);margin:0 0 4px;display:flex;justify-content:space-between;align-items:baseline}.cc2 h3 span{color:var(--phu);letter-spacing:0;text-transform:none;font-weight:400}' +
      '.cc2 .d{display:grid;grid-template-columns:16px 1fr 128px;align-items:center;gap:8px;min-height:38px;font-size:13.5px;border-bottom:1px solid var(--vien);padding:2px 0}' +
      '.cc2 .d>i{font-style:normal;color:var(--phu);font-weight:700;text-align:center}.cc2 .d small{display:block;color:var(--phu);font-size:11.5px;line-height:1.3}' +
      '.cc2 .d input{box-sizing:border-box;width:128px;height:32px;padding:0 10px;font-size:15px;text-align:right;border-radius:8px;font-variant-numeric:tabular-nums}.cc2 .d .so{box-sizing:border-box;width:128px;padding:0 11px;text-align:right;font-variant-numeric:tabular-nums;font-size:15px}' +
      '.cc2 .d.con>div:nth-child(2){padding-left:10px}.cc2 .d.tong{border-bottom:0;font-weight:700}.cc2 .d.tong .so{font-size:17px}.cc2 .d.auto .so{color:var(--phu)}' +
      '.cc2 .kq{display:flex;justify-content:space-between;align-items:center;padding:7px 11px 7px 12px;font-variant-numeric:tabular-nums;border-radius:10px;margin-top:6px;font-weight:700;font-size:15px;background:#2A2522;color:var(--phu)}' +
      '.cc2 .kq.khop{background:rgba(111,191,126,.16);color:var(--xanh)}.cc2 .kq.lech{background:rgba(240,138,126,.16);color:var(--cam)}' +
      '.cc2 .ok{color:var(--xanh)}.cc2 .sai{color:var(--cam)}.cc2 .nho{font-size:12.5px;padding:0}.cc2 textarea{font-size:14px;padding:8px}' +
      '.cc2 .viec2{display:flex;flex-wrap:wrap;gap:6px 14px;font-size:13px}.cc2 .viec2 label{display:flex;gap:6px;align-items:center;margin:0;color:var(--kem);font-size:13px}.cc2 .viec2 input{width:auto}.cc2 .viec2 select{width:auto;padding:4px 6px;font-size:13px}' +
      '.cc2 .mg{margin:4px 0 0}.cc2 .mg div{display:grid;grid-template-columns:16px 1fr 128px;gap:8px;font-size:14px;border-bottom:1px dashed var(--vien);padding:4px 0;font-variant-numeric:tabular-nums}.cc2 .mg span{grid-column:2}.cc2 .mg b{box-sizing:border-box;padding:0 11px;text-align:right;color:var(--xanh)}' +
      '.xem2 .mo-ca{background:none;border:1px solid var(--vien);color:var(--vang);padding:2px 6px;border-radius:6px;font-size:12.5px;font-weight:600;margin:0}.xem2 .mo-ca.on{background:var(--vang);color:#141110}' +
      '.xem2{font-size:13px;padding:10px 12px!important}.xem2 h3{font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:var(--vang);margin:0 0 6px;display:flex;justify-content:space-between;align-items:baseline}.xem2 h3 span{color:var(--phu);letter-spacing:0;text-transform:none;font-weight:400}.xem2 .seg button{padding:7px;font-size:13px}.xem2 .seg{margin:0 0 8px}.xem2 table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}.xem2 th,.xem2 td{padding:5px 4px;border-bottom:1px solid var(--vien);text-align:right;white-space:nowrap}.xem2 th:first-child,.xem2 td:first-child{text-align:left;color:var(--phu);white-space:normal}.xem2 th{color:var(--vang);font-weight:600}.xem2 tr.tong td{font-weight:700;color:var(--kem)}.xem2 .ok{color:var(--xanh)}.xem2 .sai{color:var(--cam)}.xem2 .gt{color:var(--phu);font-size:12px;margin:6px 0 0}' +
      '.cc2 .chinh{margin-top:4px;padding:12px;font-size:16px}';
    document.head.appendChild(s);
  }
  // 08/12 (Hào): xem lại bảng chốt ca hôm nay + hôm qua của chi nhánh (chỉ xem) – cột Ca 1 | Ca 2 | Ca 3
  var XEM = { ngay: 0, d: null, cn: '' };
  function veXem(tai) { try { veXem0(tai); } catch (er) { var o = $('ccXemO'); if (o) o.innerHTML = ''; } }   // lỗi bảng xem lại không được làm hỏng màn chốt ca
  function veXem0(tai) {
    var o = $('ccXemO'); if (!o) return;
    var cn = (D && D.cn) || XEM.cn;
    if (!XEM.d || tai || (cn && XEM.d.cn !== cn && XEM.d.dsCN.indexOf(cn) >= 0)) {
      o.innerHTML = '<h3>Xem lại chốt ca</h3><p class="cai" style="margin:0">Đang tải…</p>';
      A.nv('ccXem', { cn: cn }).then(function (x) { if (!x || !x.ngay || !x.ds) { o.innerHTML = ''; return; } XEM.d = x; veXem(); }, function (er) { o.innerHTML = '<h3>Xem lại chốt ca</h3><p class="cai" style="margin:0">' + e(er.message) + '</p>'; });
      return;
    }
    var x = XEM.d, ng = x.ngay[XEM.ngay], CA3 = ['Ca 1', 'Ca 2', 'Ca 3'], r = {};
    x.ds.forEach(function (y) { if (y.ngay === ng) r[y.ca] = y; });
    var hang = function (ten, f, lop) { return '<tr' + (lop ? ' class="' + lop + '"' : '') + '><td>' + ten + '</td>' + CA3.map(function (c) { return '<td>' + (r[c] ? f(r[c]) : '<span class="cai">–</span>') + '</td>'; }).join('') + '</tr>'; };
    var h = '<h3>Xem lại chốt ca<span>' + e(x.cn) + '</span></h3><div class="seg" style="grid-template-columns:1fr 1fr">' + ['Hôm nay', 'Hôm qua'].map(function (t, i) { return '<button type="button" data-xn="' + i + '" class="' + (XEM.ngay === i ? 'on' : '') + '">' + t + ' ' + thu(x.ngay[i]).slice(3) + '</button>'; }).join('') + '</div>' +
      '<table><tr><th></th>' + CA3.map(function (c) { var on = D && D.ngay === ng && D.ca === c && D.cn === x.cn; return '<th>' + (A.NV.ql ? '<button type="button" class="mo-ca' + (on ? ' on' : '') + '" data-mca="' + c + '">' + c + ' ›</button>' : c) + '</th>'; }).join('') + '</tr>' +
      hang('Giữ két', function (y) { return '<span style="font-size:12px">' + e(y.nv[0] || '') + '</span>'; }) +
      hang('Nhận két', function (y) { return tien(y.nhan); }) +
      hang('+ Tiền mặt máy', function (y) { return tien(y.dtTM); }) +
      hang('+ Phụ kiện TM', function (y) { return tien(y.pkTM); }) +
      hang('− Đổi tiền', function (y) { return tien(y.ckDoi); }) +
      hang('− Chi', function (y) { return tien(y.chi); }) +
      hang('= Phải còn', function (y) { return tien(y.phaiCon); }, 'tong') +
      hang('Đếm thật', function (y) { return tien(y.banGiao); }) +
      hang('Lệch', function (y) { return y.lech ? '<b class="sai">' + (y.lech > 0 ? '+' : '') + tien(y.lech) + '</b>' : '<b class="ok">Khớp</b>'; }) +
      hang('Chủ lấy', function (y) { return y.chuLay ? tien(y.chuLay) : '–'; }) +
      hang('CK trên máy', function (y) { return tien(y.ckBooth); }) +
      hang('Phụ kiện CK', function (y) { return tien(y.pkCK); }) +
      hang('Gửi lúc', function (y) { return e(y.luc); }) + '</table>' +
      CA3.filter(function (c) { return r[c] && r[c].giaiTrinh; }).map(function (c) { return '<p class="gt">' + c + ': ' + e(r[c].giaiTrinh) + '</p>'; }).join('') +
      (x.dsCN.length > 1 ? '<p class="cai" style="margin:6px 0 0;font-size:12px">Chi nhánh khác: ' + x.dsCN.filter(function (c) { return c !== x.cn; }).map(function (c) { return '<button type="button" class="nho" data-xcn="' + c + '">' + c + '</button>'; }).join(' ') + '</p>' : '');
    o.innerHTML = h;
    [].forEach.call(o.querySelectorAll('[data-xn]'), function (b) { b.onclick = function () { XEM.ngay = +b.getAttribute('data-xn'); veXem(); }; });
    [].forEach.call(o.querySelectorAll('[data-mca]'), function (b) { b.onclick = function () { CHON.cn = x.cn; CHON.ngay = ng; CHON.ca = b.getAttribute('data-mca'); mo(); window.scrollTo(0, 0); }; });
    [].forEach.call(o.querySelectorAll('[data-xcn]'), function (b) { b.onclick = function () { XEM.cn = b.getAttribute('data-xcn'); A.nv('ccXem', { cn: XEM.cn }).then(function (y) { XEM.d = y; veXem(); }); }; });
  }
  function ve2() {
    cssGon();
    var d = D, v = V, L = d.doiTien, tongChi = d.chi.reduce(function (t, c) { return t + c.so; }, 0), QL = !!A.NV.ql;
    var tuDien = !!L, conLai = L ? L.t : 0, pkCK = n(v.pkCK), ckDoi = tuDien ? Math.max(0, conLai - pkCK) : n(v.ckDoi), quaPK = tuDien && pkCK > conLai;
    var tmVao = n(v.dtTM) + (d.inThemTM || 0) + n(v.pkTM), phaiCon = n(v.nhan) + tmVao - ckDoi - tongChi;
    var lechMay = d.doiSoat && v.dtTM !== '' ? n(v.dtTM) - (d.mayTM || 0) : 0, quaMay = Math.abs(lechMay) > (d.lechToiDa || 10000);
    var lechNhan = v.nhan !== '' && d.caTruoc != null && n(v.nhan) !== d.caTruoc, lechBG = v.banGiao !== '' && n(v.banGiao) !== phaiCon;
    var canGT = lechNhan || lechBG || quaMay, chuaDu = v.nhan === '' || v.banGiao === '' || !v.nv.length, khoa = chuaDu || (canGT && String(v.giaiTrinh || '').trim().length < 8);
    var o = function (id, val) { return '<input id="' + id + '" inputmode="numeric" value="' + (val === '' ? '' : tien(val)) + '" placeholder="0">'; };
    var dong = function (dau, ten, phai, lop) { return '<div class="d' + (lop ? ' ' + lop : '') + '"><i>' + dau + '</i><div>' + ten + '</div>' + phai + '</div>'; };
    var so = function (x) { return '<div class="so">' + tien(x) + '</div>'; };
    var nut = function (ngay, ca) { var on = ngay === d.ngay && ca === d.ca; return '<button class="chip' + (on ? ' on' : '') + '" data-ngay="' + ngay + '" data-ca="' + ca + '">' + (ngay === d.hienTai.ngay ? '' : thu(ngay) + ' · ') + ca + '</button>'; };
    var hqua = new Date(Date.parse(d.hienTai.ngay + 'T00:00:00Z') - 864e5).toISOString().slice(0, 10);
    var dsCa = QL ? ['Ca 1', 'Ca 2', 'Ca 3'].map(function (c) { return nut(d.hienTai.ngay, c); }).join('') + nut(hqua, 'Ca 3')
      : (d.moCa && d.moCa.length > 1 ? d.moCa.map(function (x) { return '<button class="chip' + (x.ca === d.ca && x.ngay === d.ngay ? ' on' : '') + '" data-ngay="' + x.ngay + '" data-ca="' + x.ca + '" data-cn="' + x.cn + '">' + x.ca + '</button>'; }).join('') : '');
    var toiDa = d.cn2 ? 4 : 2, h = '<div class="cc2">';
    // đầu: ca · giờ · chi nhánh · ngày + người trong ca (người đầu = giữ két)
    // 08/12 (Hào): thẻ đầu gọn – Ca + giờ | chi nhánh (QL bấm đổi) ; ngày + trạng thái ; người trong ca. Chọn ca khác: bấm cột Ca trong bảng Xem lại.
    h += '<div class="the"><div class="dau2"><b>' + e(d.ca) + (d.gio ? ' <span>' + e(d.gio) + '</span>' : '') + '</b>' +
      (QL ? '<div class="cn3">' + ['CN1', 'CN2', 'CN3'].map(function (c) { return '<button type="button" data-cn2="' + c + '"' + (c === d.cn ? ' class="on"' : '') + '>' + c + '</button>'; }).join('') + '</div>' : '<span>' + e(d.cn) + '</span>') + '</div>' +
      '<div class="dau3">' + thu(d.ngay) + (d.ngay !== d.hienTai.ngay ? ' (hôm qua)' : '') + ' | ' + (d.ghi ? 'đã gửi ' + e(String(d.ghi.sua_luc || d.ghi.luc).slice(11, 16)) + ' | ' + e(d.ghi.sua_boi || d.ghi.ten) : 'chưa gửi, tự lưu nháp') + '</div>' +
      (!QL && d.moCa && d.moCa.length > 1 ? '<div class="nv2">' + d.moCa.map(function (x) { return '<button class="chip' + (x.ca === d.ca && x.ngay === d.ngay ? ' on' : '') + '" data-ngay="' + x.ngay + '" data-ca="' + x.ca + '" data-cn="' + x.cn + '">' + x.ca + '</button>'; }).join('') + '</div>' : '') +
      '<div class="nv2">' + v.nv.map(function (t, i) { return '<button type="button" class="chip on" data-bo="' + i + '">' + e(t) + (i === 0 ? ' · giữ két' : '') + ' <span class="x">×</span></button>'; }).join('') +
      (v.nv.length < toiDa ? '<select id="ccThem"><option value="">+ Người</option>' + d.dsNV.filter(function (t) { return v.nv.indexOf(t) < 0; }).map(function (t) { return '<option>' + e(t) + '</option>'; }).join('') + '</select>' : '') + '</div></div>';
    if (d.khoa) h += '<div class="bao">Đã gửi chốt ca – chỉ quản lý được sửa.</div>';
    if (hop().some(function (x) { return x.cn === d.cn && x.ngay === d.ngay && x.ca === d.ca; })) h += '<div class="bao">Chưa gửi được vì mất mạng – app tự gửi lại khi có mạng.</div>';
    // TIỀN MẶT – KÉT
    h += '<div class="the"><h3>Tiền mặt | két</h3>' +
      dong('', 'Nhận két (đếm thật)<small>' + (d.caTruoc == null ? 'ca trước chưa có số' : 'ca trước để lại ' + tien(d.caTruoc) + (v.nhan === '' ? '' : lechNhan ? ' <b class="sai">≠</b>' : ' <b class="ok">✓</b>')) + '</small>', o('ccNhan', v.nhan)) +
      dong('+', 'Tiền mặt từ máy<small>' + (d.mayLuot || d.doiSoat ? 'máy ghi ' + tien(d.mayTM || 0) + ' (' + (d.mayLuot || 0) + ' lượt)' + (d.doiSoat && v.dtTM !== '' ? (quaMay ? ' <b class="sai">lệch ' + tien(lechMay) + '</b>' : ' <b class="ok">✓</b>') : '') : 'đếm hộp tiền máy') + '</small>', o('ccDT', v.dtTM)) +
      (d.inThemLuot ? dong('+', 'In thêm tại quầy<small>app máy tự ghi, ' + d.inThemLuot + ' lần</small>', so(d.inThemTM || 0), 'auto') : '') +
      dong('+', 'Phụ kiện tiền mặt', o('ccPkTM', v.pkTM)) +
      dong('−', 'Khách CK đổi tiền<small>' + (tuDien ? 'tự tính bên Chuyển khoản' : 'chưa lấy được Lark – gõ tay') + '</small>', tuDien ? so(ckDoi) : o('ccCK', v.ckDoi), tuDien ? 'auto' : '') +
      dong('−', 'Chi tiền mặt<small>' + (d.chi.length ? d.chi.map(function (c) { return e(c.khoan) + ' ' + tien(c.so) + (c.cuaToi || QL ? ' <button class="nho" data-xoachi="' + c.id + '">xoá</button>' : ''); }).join(' | ') + ' | ' : '') + '<button type="button" class="nho" id="ccChiMo">+ thêm (chụp HĐ)</button></small>', so(tongChi), 'auto') +
      '<form id="ccChiF" class="an"><label for="ccChiSo">Số tiền</label><input id="ccChiSo" inputmode="numeric" placeholder="0"><label for="ccChiK">Khoản mục</label><select id="ccChiK">' + d.khoan.map(function (k) { return '<option>' + e(k) + '</option>'; }).join('') + '</select>' +
      '<label for="ccChiND">Nội dung</label><input id="ccChiND" maxlength="200" placeholder="VD: 2 bình nước suối"><label for="ccChiAnh">Ảnh hoá đơn</label><input id="ccChiAnh" type="file" accept="image/*"><img id="ccChiXem" class="xem-anh an" alt="">' +
      '<button class="chinh" id="ccChiLuu">Lưu khoản chi</button><div class="bao" id="ccChiBao"></div></form>' +
      dong('=', 'Két phải còn', so(phaiCon), 'tong') +
      dong('', 'Đếm thật cuối ca', o('ccBG', v.banGiao)) +
      '<div class="kq ' + (v.banGiao === '' ? '' : lechBG ? 'lech' : 'khop') + '"><span>' + (v.banGiao === '' ? 'Đếm két rồi gõ số thật' : lechBG ? 'LỆCH ' + (n(v.banGiao) > phaiCon ? '+' : '') + tien(n(v.banGiao) - phaiCon) : 'KHỚP KÉT') + '</span><span>' + (v.banGiao === '' ? '' : lechBG ? 'đếm lại / ghi giải trình' : '✓') + '</span></div>' +
      (d.ca === 'Ca 3' ? dong('', 'Chủ lấy (bỏ phong bì)<small>để lại ' + tien(n(v.banGiao) - n(v.chuLay)) + (n(v.banGiao) > d.ketGiu ? ' | <button type="button" class="nho" id="ccChuDien">điền ' + tien(n(v.banGiao) - d.ketGiu) + '</button>' : '') + '</small>', o('ccChu', v.chuLay)) : '') +
      (canGT ? '<label for="ccGT">Giải trình (bắt buộc khi lệch)</label><textarea id="ccGT" maxlength="400" rows="2" placeholder="VD: thối nhầm khách 50k lúc 16:40">' + e(v.giaiTrinh) + '</textarea>' : '') + '</div>';
    // CHUYỂN KHOẢN – Lark
    h += '<div class="the"><h3>Chuyển khoản | Lark<span>' + (L ? tien(L.tong) + ' | ' + L.n + ' khoản' : '') + '</span></h3>' +
      (L ? dong('', 'CK trên máy<small>' + L.mayN + ' khoản mã PTB, app tự cộng</small>', so(L.may), 'auto') +
        (L.cocN ? dong('', 'Cọc đặt lịch<small>' + L.cocN + ' khoản, tự vào đơn đặt lịch</small>', so(L.coc), 'auto') : '') +
        dong('', 'CK khác cần tách<small>' + (L.ds.length ? L.ds.map(function (x) { return (x.gio ? x.gio + ' ' : '') + tien(x.tien) + (x.caNhan ? ' (TK cá nhân)' : ''); }).join(' | ') : 'không có') + '</small>', so(conLai), 'tong') +
        dong('↳', 'Phụ kiện CK', o('ccPkCK', v.pkCK), 'con') +
        dong('↳', 'Khách CK đổi tiền<small>còn lại, trừ vào két</small>', '<div class="so' + (quaPK ? ' sai' : '') + '">' + tien(ckDoi) + '</div>', 'con auto') +
        (quaPK ? '<div class="bao">Phụ kiện CK lớn hơn phần CK khác – kiểm lại.</div>' : '') +
        '<div class="kq khop"><span>Xuất ' + L.hdN + ' hoá đơn</span><span>' + tien(L.hd) + '</span></div>' +
        (L.hdMG && L.hdMG.length ? '<div class="mg">' + L.hdMG.map(function (x) { return '<div><span>' + tien(x[0]) + '</span><b>× ' + x[1] + '</b></div>'; }).join('') + '</div>' : '') +
        (L.caNhan ? '<p class="cai" style="margin:4px 0 0;font-size:12px">' + tien(L.caNhan) + ' vào TK cá nhân – không xuất hoá đơn.</p>' : '')
        : '<p class="cai" style="margin:0 0 6px">Chưa lấy được tin Lark – gõ tay phụ kiện CK và khách CK đổi tiền.</p>' + dong('', 'Phụ kiện CK', o('ccPkCK', v.pkCK)) + dong('', 'CK trên máy<small>' + d.ckBoothLuot + ' lượt</small>', so(d.ckBooth), 'auto')) + '</div>';
    // việc trong ca – gọn
    if (d.viec.length) h += '<div class="the"><h3>Việc trong ca</h3><div class="viec2">' + d.viec.map(function (x) {
      var val = (v.viec || {})[x.c];
      return x.loai === 'ds' ? '<label>' + e(x.ten) + ' <select data-viec="' + x.c + '"><option value="">–</option>' + x.ds.map(function (t) { return '<option' + (val === t ? ' selected' : '') + '>' + e(t) + '</option>'; }).join('') + '</select></label>'
        : '<label><input type="checkbox" data-viec="' + x.c + '"' + (val ? ' checked' : '') + '>' + e(x.ten) + '</label>';
    }).join('') + '</div></div>';
    h += '<div class="gui"><button class="chinh" id="ccGui"' + (khoa ? ' disabled' : '') + '>' + (d.ghi ? 'Gửi lại chốt ca' : 'Gửi chốt ca') + '</button><p class="cai" style="text-align:center;margin:4px 0 0;font-size:12px">' + (chuaDu ? 'Cần người trong ca, nhận két và đếm thật cuối ca.' : canGT && khoa ? 'Còn lệch – ghi giải trình để gửi.' : 'Gửi xong app ghi vào Sheets chi nhánh.') + '</p></div></div>';
    h += '<div class="the xem2" id="ccXemO"></div>';
    var tab = $('tabChot'), y = window.scrollY, dang = document.activeElement && document.activeElement.id;
    if (d.khoa) h = h.replace(/<div class="gui">[\s\S]*?<\/div><div class="the xem2"/, '<div class="the xem2"');
    tab.innerHTML = h; window.scrollTo(0, y); veXem();
    if (d.khoa) { [].forEach.call(tab.querySelectorAll('.cc2 input, .cc2 textarea, .cc2 select:not(#ccCN), [data-bo], #ccChiMo, [data-xoachi], #ccChuDien'), function (x) { x.disabled = true; if (x.id === 'ccChiMo') x.classList.add('an'); }); }
    if (dang && $(dang)) { var el = $(dang); el.focus(); if (el.setSelectionRange && el.type !== 'file') try { var Ln = el.value.length; el.setSelectionRange(Ln, Ln); } catch (er) { } }
    gan();
  }
  function ve() {
    if (D.ckTD) return ve2();
    var d = D, v = V, cn2 = d.cn2, tongChi = d.chi.reduce(function (t, c) { return t + c.so; }, 0);
    var tuDien = d.ckTD && d.doiTien, ckDoi = tuDien ? Math.max(0, d.doiTien.t - n(v.pkCK)) : n(v.ckDoi);   // 07/12: chi nhánh CK tự động – CK khác (không máy/cọc) trừ phụ kiện CK = đổi tiền
    var phaiCon = n(v.nhan) + n(v.dtTM) + (d.inThemTM || 0) + n(v.pkTM) + (cn2 ? d.sb.tm : 0) - ckDoi - tongChi;   // 07/12: CK máy booth không vào két – ô CK chỉ tiền đổi ở quầy
    // 05/12: đối soát tiền mặt máy MRF (chi nhánh đã bật trong cấu hình) – lệch quá ngưỡng phải giải trình
    var lechMay = d.doiSoat && v.dtTM !== '' ? n(v.dtTM) - (d.mayTM || 0) : 0, quaMay = Math.abs(lechMay) > (d.lechToiDa || 10000);
    var lechNhan = v.nhan !== '' && d.caTruoc != null && n(v.nhan) !== d.caTruoc, lechBG = v.banGiao !== '' && n(v.banGiao) !== phaiCon;
    var canGT = lechNhan || lechBG || quaMay, chuaDu = v.nhan === '' || v.banGiao === '' || !v.nv.length, khoa = chuaDu || (canGT && String(v.giaiTrinh || '').trim().length < 8);
    var o = function (id, nhan, val, phu) { return '<label for="' + id + '">' + nhan + '</label><input id="' + id + '" class="so-lon" inputmode="numeric" value="' + (val === '' ? '' : tien(val)) + '" placeholder="0">' + (phu || ''); };
    var badge = function (dk, dung) { return dk === null ? '<div class="the-nho">—</div>' : '<div class="the-nho ' + (dung ? 'khop' : 'lech') + '">' + (dung ? 'Khớp' : 'Lệch') + '</div>'; };
    var dsCa;
    var nut = function (ngay, ca) { var on = ngay === d.ngay && ca === d.ca; return '<button class="chip' + (on ? ' on' : '') + '" data-ngay="' + ngay + '" data-ca="' + ca + '">' + (ngay === d.hienTai.ngay ? '' : thu(ngay) + ' · ') + ca + '</button>'; };
    var hqua = new Date(Date.parse(d.hienTai.ngay + 'T00:00:00Z') - 864e5).toISOString().slice(0, 10), QL = !!A.NV.ql;
    // nhân viên: chỉ các ca đang mở theo lịch (làm 2–3 ca liền thì có nút chọn); quản lý: chọn chi nhánh + mọi ca
    dsCa = QL ? ['Ca 1', 'Ca 2', 'Ca 3'].map(function (c) { return nut(d.hienTai.ngay, c); }).join('') + nut(hqua, 'Ca 3')
      : (d.moCa && d.moCa.length > 1 ? d.moCa.map(function (x) { return '<button class="chip' + (x.ca === d.ca && x.ngay === d.ngay ? ' on' : '') + '" data-ngay="' + x.ngay + '" data-ca="' + x.ca + '" data-cn="' + x.cn + '">' + x.ca + ' · ' + e(x.gio) + '</button>'; }).join('') : '');
    var h = '';
    // đầu trang gọn (04/12 Hào): 1 thẻ – nhãn CHỐT CA · thứ ngày + trạng thái nháp; dòng to Ca · giờ; chi nhánh (quản lý đổi CN ngay cạnh)
    h += '<div class="the dau-cc"><div class="hang2"><p class="dau-ca">Chốt ca · ' + thu(d.ngay) + '</p><span class="cai" id="ccNhap">' + (d.ghi ? 'Đã gửi ' + e(d.ghi.sua_luc || d.ghi.luc).slice(11, 16) + ' · ' + e(d.ghi.sua_boi || d.ghi.ten) : 'Tự lưu nháp') + '</span></div>' +
      '<div class="hang2" style="align-items:center"><p class="dau-ca-to">' + e(d.ca) + (d.gio ? ' <span style="font-weight:400;color:var(--phu);font-size:20px">' + e(d.gio) + '</span>' : '') + '</p>' +
      (QL ? '<select id="ccCN" style="width:auto;padding:6px 10px">' + ['CN1', 'CN2', 'CN3'].map(function (c) { return '<option' + (c === d.cn ? ' selected' : '') + '>' + c + '</option>'; }).join('') + '</select>' : '') + '</div>' +
      '<p class="dau-ca-cn">' + e(d.cn) + (d.tenCN ? ' – ' + e(d.tenCN) : '') + '</p></div>';
    if (dsCa) h += '<div class="bang-ca">' + dsCa + '</div>';
    if (d.khoa) h += '<div class="the" style="border-color:var(--vang)"><p style="margin:0">Ca này <b>đã gửi chốt ca</b> lúc ' + e(String(d.ghi.sua_luc || d.ghi.luc).slice(11, 16)) + ' (' + e(d.ghi.sua_boi || d.ghi.ten) + '). Chỉ quản lý được sửa – cần sửa gì nhắn quản lý.</p></div>';
    if (hop().some(function (x) { return x.cn === d.cn && x.ngay === d.ngay && x.ca === d.ca; })) h += '<div class="bao">Chốt ca này chưa gửi được vì mất mạng – app sẽ tự gửi lại khi có mạng.</div>';
    // 1
    var toiDa = cn2 ? 4 : 2;
    h += '<div class="the"><h2>1. Người trong ca' + window.hoi('Chọn đúng người làm ca này. Người đầu tiên là người giữ két – chịu trách nhiệm số tiền bàn giao.') + '</h2><div>' + v.nv.map(function (t, i) { return '<button type="button" class="chip on" data-bo="' + i + '">' + e(t) + (i === 0 ? ' · giữ két' : '') + ' <span class="x">×</span></button>'; }).join('') +
      (v.nv.length < toiDa ? '<select id="ccThem" style="width:auto;display:inline-block;padding:7px 10px"><option value="">+ Thêm</option>' + d.dsNV.filter(function (t) { return v.nv.indexOf(t) < 0; }).map(function (t) { return '<option>' + e(t) + '</option>'; }).join('') + '</select>' : '') +
      '</div><p class="cai" style="margin:6px 0 0">Người đầu tiên là người giữ két (NV 1). Tối đa ' + toiDa + ' người.</p></div>';
    // 2
    h += '<div class="the"><h2>2. Đầu ca – nhận két' + window.hoi('Đầu ca đếm tiền trong két rồi gõ số thật. Lệch với số ca trước để lại thì báo ngay người bàn giao / quản lý.') + '</h2><p class="cai" style="margin:0">Ca trước để lại</p><div class="so-lon">' + (d.caTruoc == null ? '<span class="cai">chưa có số</span>' : tien(d.caTruoc)) + '</div>' +
      '<div class="o2"><div>' + o('ccNhan', 'Nhận két (đếm thật)', v.nhan) + '</div>' + badge(v.nhan === '' || d.caTruoc == null ? null : 1, !lechNhan) + '</div></div>';
    // 3
    h += '<div class="the"><h2>3. Tiền vào trong ca' + window.hoi('Tiền mặt máy booth: chỉ tiền mặt lấy từ hộp tiền máy. Phụ kiện: tiền bán phụ kiện theo từng cách trả. Ô CK: chỉ tiền khách chuyển khoản để đổi lấy tiền mặt ở quầy. CK trên máy booth app tự cộng, không gõ vào đây.') + '</h2>' + o('ccDT', 'Tiền mặt lấy từ máy booth (chỉ tiền mặt)', v.dtTM, d.mayLuot || d.doiSoat ? '<div class="goi-y">Máy MRF ghi nhận tiền mặt trong ca: <b>' + tien(d.mayTM || 0) + '</b> (' + (d.mayLuot || 0) + ' lượt)' + (d.doiSoat ? (v.dtTM === '' ? '' : quaMay ? ' – <b style="color:var(--do,#F08A7E)">lệch ' + tien(lechMay) + '</b>, đếm lại rồi ghi giải trình.' : ' – <b style="color:#7FD3A8">khớp</b>') : ' – chi nhánh còn máy Bella/Unibooth nên chưa đối soát.') + '</div>' : '') +
      (d.inThemLuot ? '<div class="goi-y">In thêm tại quầy (app máy tự ghi, ' + d.inThemLuot + ' lần): tiền mặt <b>' + tien(d.inThemTM || 0) + '</b> – đã cộng vào két, không gõ vào ô trên' + (d.inThemCK ? '; CK <b>' + tien(d.inThemCK) + '</b> đã gồm trong CK máy booth' : '') + '.</div>' : '') +
      o('ccPkTM', 'Phụ kiện tiền mặt', v.pkTM) + o('ccPkCK', 'Phụ kiện chuyển khoản', v.pkCK) +
      (d.ckTD ? (tuDien ? '' : o('ccCK', 'Khách CK đổi tiền', v.ckDoi, '<div class="goi-y">Chưa lấy được số từ Lark – gõ tay tổng tiền khách đã CK để đổi tiền mặt.</div>')) +
        '<div class="goi-y" style="margin-top:12px;line-height:1.7">Doanh thu tiền mặt: <b>' + tien(n(v.dtTM) + (d.inThemTM || 0) + n(v.pkTM)) + '</b><br>Doanh thu CK: <b>' + tien(d.ckBooth + n(v.pkCK)) + '</b> (máy ' + tien(d.ckBooth) + ' | phụ kiện ' + tien(n(v.pkCK)) + ' | cọc đặt lịch tự cộng)' +
        (tuDien ? '<br>Đổi tiền: <b>' + tien(ckDoi) + '</b> – app tự điền, tự trừ két' + (d.doiTien.ds.length ? '<br><span style="opacity:.75">CK khác trong ca: ' + d.doiTien.ds.map(function (x) { return (x.gio ? x.gio + ' ' : '') + tien(x.tien) + (x.caNhan ? ' (TK cá nhân)' : ''); }).join(' | ') + (n(v.pkCK) ? ' − phụ kiện CK ' + tien(n(v.pkCK)) : '') + '</span>' : '') : '') + '</div>'
        : o('ccCK', 'Khách CK đổi tiền ở quầy', v.ckDoi, d.ckBooth ? '<div class="goi-y">CK trên máy booth trong ca: <b>' + tien(d.ckBooth) + '</b> (' + d.ckBoothLuot + ' lượt) – app tự cộng, không gõ vào ô này.</div>' : '')) +
      (cn2 ? '<p class="cai" style="margin:12px 0 0">Self-booth tiền mặt (tự cộng): <b>' + tien(d.sb.tm) + '</b> · CK: <b>' + tien(d.sb.ck) + '</b></p>' : '') + '</div>';
    // 4
    h += '<div class="the"><h2>4. Chi tiền mặt từ két' + window.hoi('Mỗi lần lấy tiền trong két để chi (rác, sửa chữa, mua hàng…) ghi 1 khoản và chụp hoá đơn / biên lai.') + '</h2><ul>' + (d.chi.length ? d.chi.map(function (c) {
      return '<li><span>' + e(c.khoan) + (c.nd ? ' – ' + e(c.nd) : '') + '<br><span class="cai">' + e(c.nguoi) + ' · ' + c.gio + (c.anh ? ' · <a href="' + A.API + c.anh + '" target="_blank" style="color:var(--vang)">ảnh HĐ</a>' : ' · chưa có ảnh') + '</span></span><span>' + tien(c.so) + (c.cuaToi || A.NV.ql ? ' <button class="nho" data-xoachi="' + c.id + '">Xoá</button>' : '') + '</span></li>';
    }).join('') : '<li><span class="cai">Chưa chi khoản nào.</span></li>') + '</ul>' +
      '<button type="button" class="nho" id="ccChiMo">+ Thêm khoản chi (chụp hoá đơn)</button>' +
      '<form id="ccChiF" class="an"><label for="ccChiSo">Số tiền</label><input id="ccChiSo" class="so-lon" inputmode="numeric" placeholder="0">' +
      '<label for="ccChiK">Khoản mục</label><select id="ccChiK">' + d.khoan.map(function (k) { return '<option>' + e(k) + '</option>'; }).join('') + '</select>' +
      '<label for="ccChiND">Nội dung</label><input id="ccChiND" maxlength="200" placeholder="VD: 2 bình nước suối">' +
      '<label for="ccChiAnh">Ảnh hoá đơn</label><input id="ccChiAnh" type="file" accept="image/*"><img id="ccChiXem" class="xem-anh an" alt="">' +
      '<button class="chinh" id="ccChiLuu">Lưu khoản chi</button><div class="bao" id="ccChiBao"></div></form>' +
      '<p class="cai" style="margin:8px 0 0">Tổng chi: <b>' + tien(tongChi) + '</b></p></div>';
    // 5
    h += '<div class="the"><h2>5. Cuối ca – bàn giao két' + window.hoi('App tự tính két phải còn = nhận két + tiền mặt vào − chi. Cuối ca đếm két thật rồi gõ; lệch thì ghi giải trình mới gửi được.') + '</h2><p class="cai" style="margin:0">Két phải còn (tự tính)</p><div class="so-lon">' + tien(phaiCon) + '</div>' +
      '<div class="o2"><div>' + o('ccBG', 'Bàn giao két (đếm thật)', v.banGiao) + '</div>' + badge(v.banGiao === '' ? null : 1, !lechBG) + '</div>' +
      (lechBG ? '<div class="bao">Lệch ' + tien(n(v.banGiao) - phaiCon) + ' – đếm lại, vẫn lệch thì ghi giải trình.</div>' : '') +
      (canGT ? '<label for="ccGT">Giải trình (bắt buộc khi lệch)</label><textarea id="ccGT" maxlength="400" placeholder="VD: thối nhầm khách 50k lúc 16:40, đã báo chị Trúc">' + e(v.giaiTrinh) + '</textarea>' : '') + '</div>';
    // 6
    if (d.ca === 'Ca 3') h += '<div class="the"><h2>6. Chủ lấy đi' + window.hoi('Chỉ Ca 3: phần két vượt mức giữ lại bỏ vào phong bì cho chủ, ghi đúng số đã bỏ.') + '</h2>' + o('ccChu', 'Bỏ vào phong bì', v.chuLay, '<div class="goi-y">Phần két trên ' + tien(d.ketGiu) + ' thì bỏ vào phong bì.' + (n(v.banGiao) > d.ketGiu ? ' <button type="button" id="ccChuDien">Điền ' + tien(n(v.banGiao) - d.ketGiu) + '</button>' : '') + '</div>') + '</div>';
    // 7
    if (d.viec.length) h += '<div class="the"><h2>' + (d.ca === 'Ca 3' ? '7' : '6') + '. Việc trong ca' + window.hoi('Tick những việc đã làm trong ca (giống tab Tick việc ca trên Sheets).') + '</h2><ul class="viec">' + d.viec.map(function (x) {
      var val = (v.viec || {})[x.c];
      return x.loai === 'ds' ? '<li style="display:block"><span>' + e(x.ten) + (x.mo ? '<br><span class="cai">' + e(x.mo) + '</span>' : '') + '</span><select data-viec="' + x.c + '" style="margin-top:6px"><option value="">– chọn –</option>' + x.ds.map(function (t) { return '<option' + (val === t ? ' selected' : '') + '>' + e(t) + '</option>'; }).join('') + '</select></li>'
        : '<li><input type="checkbox" data-viec="' + x.c + '"' + (val ? ' checked' : '') + '><span>' + e(x.ten) + (x.mo ? '<br><span class="cai">' + e(x.mo) + '</span>' : '') + '</span></li>';
    }).join('') + '</ul></div>';
    // 8
    var hd = [];
    if (!d.ckTD && n(v.ckDoi)) hd.push(tien(n(v.ckDoi)) + ' · khách CK đổi tiền ở quầy');
    if (d.ckBooth) hd.push(tien(d.ckBooth) + ' · CK trên máy booth');
    if (n(v.pkCK)) hd.push(tien(n(v.pkCK)) + ' · phụ kiện CK');
    if (cn2 && d.sb.ck) hd.push(tien(d.sb.ck) + ' · self-booth CK');
    h += '<div class="the"><h2>' + (d.ca === 'Ca 3' ? '8' : '7') + '. Hoá đơn cần xuất' + window.hoi('Các khoản chuyển khoản trong ca – mỗi khoản xuất 1 hoá đơn.') + '</h2>' + (hd.length ? '<ul>' + hd.map(function (t) { return '<li><span>' + t + '</span></li>'; }).join('') + '</ul>' : '<p class="cai" style="margin:0">Chưa có khoản chuyển khoản nào.</p>') +
      '<p class="cai" style="margin:8px 0 0">Tin hoá đơn cuối ca trong nhóm Lark vẫn gửi như cũ – xuất từng khoản theo tin đó.</p></div>';
    h += '<div class="gui"><button class="chinh" id="ccGui"' + (khoa ? ' disabled' : '') + '>' + (d.ghi ? 'Gửi lại chốt ca' : 'Gửi chốt ca') + '</button></div>' +
      '<p class="cai" style="text-align:center">' + (chuaDu ? 'Điền người trong ca, Nhận két và Bàn giao két để gửi.' : canGT && khoa ? 'Còn lệch – ghi giải trình để gửi.' : 'Gửi xong, app ghi vào tab Chốt ca (mới) của chi nhánh (≤ 10 phút).') + '</p>';
    var tab = $('tabChot'), y = window.scrollY, dang = document.activeElement && document.activeElement.id;
    if (d.khoa) h = h.replace(/<div class="gui">[\s\S]*$/, '');
    cssGon(); h += '<div class="the xem2" id="ccXemO"></div>';
    tab.innerHTML = h; window.scrollTo(0, y); veXem();
    if (d.khoa) { [].forEach.call(tab.querySelectorAll('input, textarea, select:not(#ccCN), [data-bo], #ccChiMo, [data-xoachi], #ccChuDien'), function (x) { x.disabled = true; if (x.id === 'ccChiMo') x.classList.add('an'); }); }
    if (dang && $(dang)) { var el = $(dang); el.focus(); if (el.setSelectionRange && el.type !== 'file') try { var L = el.value.length; el.setSelectionRange(L, L); } catch (er) { } }
    gan();
  }
  function gan() {
    var so = { ccNhan: 'nhan', ccDT: 'dtTM', ccPkTM: 'pkTM', ccPkCK: 'pkCK', ccCK: 'ckDoi', ccBG: 'banGiao', ccChu: 'chuLay' };
    Object.keys(so).forEach(function (id) {
      var el = $(id); if (!el) return;
      el.oninput = function () { var x = soCua(el.value); el.value = x === '' ? '' : tien(x); V[so[id]] = x; luuNhap(); };
      el.onchange = function () { setTimeout(ve, 0); };
    });
    if ($('ccGT')) $('ccGT').oninput = function () { V.giaiTrinh = this.value; luuNhap(); var b = $('ccGui'); if (b) b.disabled = this.value.trim().length < 8; };
    [].forEach.call(document.querySelectorAll('[data-viec]'), function (el) { el.onchange = function () { V.viec[el.getAttribute('data-viec')] = el.type === 'checkbox' ? el.checked : el.value; luuNhap(); }; });
    [].forEach.call(document.querySelectorAll('[data-bo]'), function (b) { b.onclick = function () { V.nv.splice(+b.getAttribute('data-bo'), 1); luuNhap(); ve(); }; });
    if ($('ccThem')) $('ccThem').onchange = function () { if (this.value) { V.nv.push(this.value); luuNhap(); ve(); } };
    [].forEach.call(document.querySelectorAll('#tabChot [data-ca]'), function (b) { b.onclick = function () { CHON.ngay = b.getAttribute('data-ngay'); CHON.ca = b.getAttribute('data-ca'); if (b.getAttribute('data-cn')) CHON.cn = b.getAttribute('data-cn'); mo(); }; });
    if ($('ccCN')) $('ccCN').onchange = function () { CHON.cn = this.value; mo(); };
    [].forEach.call(document.querySelectorAll('#tabChot [data-cn2]'), function (b) { b.onclick = function () { CHON.cn = b.getAttribute('data-cn2'); mo(); }; });
    if ($('ccChuDien')) $('ccChuDien').onclick = function () { V.chuLay = n(V.banGiao) - D.ketGiu; luuNhap(); ve(); };
    $('ccChiMo').onclick = function () { $('ccChiF').classList.toggle('an'); };
    var ANH = '';
    $('ccChiAnh').onchange = function () {
      var f = this.files && this.files[0]; ANH = ''; $('ccChiXem').classList.add('an'); if (!f) return;
      var img = new Image(), u = URL.createObjectURL(f);
      img.onload = function () { var k = Math.min(1, 1280 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); ANH = c.toDataURL('image/jpeg', 0.8); $('ccChiXem').src = ANH; $('ccChiXem').classList.remove('an'); URL.revokeObjectURL(u); };
      img.src = u;
    };
    $('ccChiSo').oninput = function () { var x = soCua(this.value); this.value = x === '' ? '' : tien(x); };
    $('ccChiF').onsubmit = function (ev) {
      ev.preventDefault(); $('ccChiLuu').disabled = true; $('ccChiBao').textContent = 'Đang lưu…';
      A.nv('chiThem', { cn: D.cn, ngay: D.ngay, ca: D.ca, so: soCua($('ccChiSo').value), khoan: $('ccChiK').value, nd: $('ccChiND').value, anh: ANH })
        .then(function () { mo(); }, function (er) { $('ccChiBao').textContent = mangLoi(er) ? 'Mất mạng – khoản chi cần mạng để lưu ảnh, thử lại sau.' : er.message; $('ccChiLuu').disabled = false; });
    };
    [].forEach.call(document.querySelectorAll('[data-xoachi]'), function (b) { b.onclick = function () { window.hai(b, 'Xoá?', function () { b.disabled = true; A.nv('chiXoa', { cn: D.cn, ngay: D.ngay, ca: D.ca, id: +b.getAttribute('data-xoachi') }).then(mo, function (er) { A.bao(er.message); b.disabled = false; }); }); }; });
    if ($('ccGui')) $('ccGui').onclick = function () {
      var b = this, x = { cn: D.cn, ngay: D.ngay, ca: D.ca, v: { nv: V.nv, nhan: V.nhan, dtTM: V.dtTM, pkTM: V.pkTM, pkCK: V.pkCK, ckDoi: V.ckDoi, banGiao: V.banGiao, chuLay: V.chuLay, giaiTrinh: V.giaiTrinh, viec: V.viec } };
      if (b.getAttribute('data-chac') !== '1') { window.hai(b, 'Bấm lần nữa để gửi – bàn giao ' + tien(n(V.banGiao)), function () { b.click(); }); return; }
      clearTimeout(b._t); b.removeAttribute('data-chac'); b.classList.remove('chac'); b.disabled = true; b.textContent = 'Đang gửi…';
      A.nv('ccGui', x).then(function (r) { ls(KEY, null); XEM.d = null; A.bao('Đã gửi chốt ca ' + D.ca + (r.lech ? ' (lệch ' + tien(r.lech) + ', đã ghi giải trình)' : ' – KHỚP') + '.', true); mo(); window.scrollTo(0, 0); },
        function (er) {
          if (mangLoi(er)) { var h = hop().filter(function (y) { return !(y.cn === x.cn && y.ngay === x.ngay && y.ca === x.ca); }); h.push(x); ls('mfcc_hop', h); A.bao('Mất mạng – đã giữ chốt ca trong máy, app tự gửi khi có mạng.'); ve(); }
          else { A.bao(er.message); b.disabled = false; b.textContent = 'Gửi chốt ca'; }
        });
    };
  }
  function mo() {
    var tab = $('tabChot'); if (!A || !A.NV) return;
    var cn = CHON.cn || (A.NV.ql ? (A.NV.dangCa && A.NV.dangCa.cn) || (A.NV.qlCN || [])[0] || 'CN1' : '');
    var kc = 'mfcc_mo|' + cn + '|' + CHON.ngay + '|' + CHON.ca;
    var dung = function (d) {
      if (d.khongCo) {   // chưa tới ca nào của mình theo lịch
        D = null;
        tab.innerHTML = '<h1 style="margin:4px 0 10px">Chốt ca</h1><div class="the"><h2>Chưa tới ca của bạn</h2>' +
          (d.sap.length ? '<p class="cai" style="margin:0 0 8px">Chốt ca mở từ 30 phút trước giờ ca:</p>' + d.sap.map(function (x) { return '<p class="dau-ca-cn" style="margin:6px 0">' + e(x.ca) + ' · ' + e(x.gio) + ' · ' + e(x.cn) + '</p><p class="cai" style="margin:0">' + thuDai(x.ngay) + (x.tenCN ? ' – ' + e(x.tenCN) : '') + '</p>'; }).join('')
            : '<p class="cai">Hôm nay bạn không có tên trong lịch xếp ca.</p>') +
          '<p class="cai" style="margin:12px 0 0">Làm thay / xoay gấp ca không có tên? Gửi yêu cầu để quản lý duyệt – duyệt xong mới chốt ca được.</p>' +
          '<button class="phu" id="ccXinDoi" style="margin-top:10px">Xin đổi ca / xoay gấp</button></div>';
        tab.insertAdjacentHTML('beforeend', '<div class="the xem2" id="ccXemO"></div>'); cssGon(); veXem();
        $('ccXinDoi').onclick = function () { if (window.MoXinDoi) window.MoXinDoi(); };
        return;
      }
      D = d; CHON.cn = d.cn; KEY = 'mfcc|' + d.cn + '|' + d.ngay + '|' + d.ca;
      var nhap = ls(KEY), g = d.ghi && d.ghi.v;
      // 08/12 (Hào): quản lý không chấm công ca này thì không tự thành người giữ két – lấy người đang chấm công
      // 07/12 bản ck2: bản cũ ô CK đã gồm CK máy booth → trừ ra khi mở lại
      var boCK = function (x, ck) { return x === '' || x == null ? '' : Math.max(0, n(x) - (ck || 0)); };
      if (nhap && !nhap.ck2) { nhap.ckDoi = boCK(nhap.ckDoi, d.ckBooth); nhap.ck2 = 1; }
      V = nhap || (g ? { nv: g.nv.slice(), nhan: g.nhan, dtTM: g.dtTM || '', pkTM: g.pkTM || '', pkCK: g.pkCK || '', ckDoi: g.ck2 ? (g.ckDoi || '') : boCK(g.ckDoi || '', g.ckBooth), ck2: 1, banGiao: g.banGiao, chuLay: g.chuLay || '', giaiTrinh: g.giaiTrinh || '', viec: g.viec || {} }
        : { nv: (A.NV.ql && d.dangCa.indexOf(A.NV.ten) < 0 ? d.dangCa.slice() : [A.NV.ten].concat(d.dangCa.filter(function (t) { return t !== A.NV.ten; }))).slice(0, d.cn2 ? 4 : 2), nhan: '', dtTM: '', pkTM: '', pkCK: '', ckDoi: '', ck2: 1, banGiao: '', chuLay: '', giaiTrinh: '', viec: {} });
      ve();
    };
    if (!D) tab.innerHTML = '<div class="the"><p class="cai">Đang mở chốt ca…</p></div>';
    A.nv('ccMo', { cn: cn, ngay: CHON.ngay, ca: CHON.ca }).then(function (d) { ls(kc, d); dung(d); },
      function (er) { var cu = ls(kc); if (mangLoi(er) && cu) { dung(cu); A.bao('Đang mất mạng – dùng số đã tải lúc trước, nháp vẫn tự lưu.'); } else tab.innerHTML = '<div class="the"><p class="bao">' + e(er.message) + '</p></div>'; });
  }
  window.ChotCa = { gan: function (ctx) { A = ctx; }, mo: mo, guiHop: guiHop };
})();
