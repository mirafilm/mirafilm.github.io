// Tab Lịch: Ca của tôi (ca + lương ước tính, xin đổi ca / xoay gấp) · Bảng ca (cả tuần của chi nhánh, tự làm mới 15 giây).
// 30/12: đổi số phiên bản, vì bộ nhớ đệm giữ bản cũ ở địa chỉ mới.
// 06/12 (Hào): Bảng ca là chỗ đăng ký + xếp ca – chạm 1 ô ca mở bảng thao tác: nhân viên đăng ký / bỏ / xin xoay gấp / làm thay; quản lý xếp người (chỉ CN mình phụ trách, CN khác chỉ xem).
// Máy chủ: btNV 'dk' {fn: dkThongTin3 | dkTuan3 | dkBam | dkQL | dkGhi} → Durable Object (tên = tài khoản, PIN máy chủ tự điền);
//          btNV 'caToi' (Apps Script dkCaToi) · 'xinDoi' / 'dsDoi' (doi-ca.js).
(function () {
  var A = null, INFO = null, D = null, TUAN = '', CN = '', CHE = 'toi', MENU = '', T = null, LOC = 'cn', MO = null, TRUNG_MO = false, $ = function (i) { return document.getElementById(i); };
  function e(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function tien(n) { return Math.round(n || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  function dk(fn, args, ql) { return A.nv('dk', { fn: fn, args: args || [], ql: !!ql }); }
  function dkNho(fn, args, ql, ve) { return A.nho('dk', { fn: fn, args: args || [], ql: !!ql }, ve); }   // 05/12: hiện lịch lần trước ngay, rồi thay bằng lịch mới
  function bao(t, ok) { var b = $('dkBao'); if (b) { b.textContent = t || ''; b.classList.toggle('ok', !!ok); } }
  function thu(d) { var p = d.split('-'), x = new Date(+p[0], +p[1] - 1, +p[2]); return ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][x.getDay()] + ' ' + p[2] + '/' + p[1]; }
  function thuR(d) { return thu(d).replace(/^CN/, 'Chủ nhật'); }   // cạnh tên chi nhánh thì ghi rõ, vì CN còn là chi nhánh
  var KY = { 'ĐK': ['', 'đăng ký'], 'XẾP': [MFIC('tick'), 'đã xếp'], 'XOAY GẤP': [MFIC('set'), 'xoay gấp'], 'ĐỔI/NGHỈ': ['', 'đổi / nghỉ'] };
  // 23/12 (Hào): nhãn "Lễ x3" / "Nghỉ bù x2" cạnh ngày. Chỉ để hiện; lương tính theo Bảng ca trên Sheets (cột L: Lễ ×3, Nghỉ bù ×2)
  function heSo(le) { return le ? (le.loai === 'Nghỉ bù' ? 'x2' : 'x3') : ''; }
  function nhanLe(le) { return le ? '<span class="lex">' + e(le.loai) + ' <b>' + heSo(le) + '</b></span>' : ''; }
  function qlO(cn) { return !!A.NV.ql && (!A.NV.qlCN || !A.NV.qlCN.length || A.NV.qlCN.indexOf(cn) >= 0); }   // quản lý được xếp ở CN này (máy chủ cũng chặn)
  function cnCua() {   // 18/12: cột tên ở file Đăng ký ca không bị xoá khi bỏ CN → lọc theo chi nhánh trong hồ sơ app (quản lý chỉnh ở Thêm › Nhân viên theo chi nhánh)
    if (A.NV.ql) return ['CN1', 'CN2', 'CN3'];
    var cot = ((INFO.nv.filter(function (x) { return x.ten === A.NV.ten; })[0]) || {}).cns, hs = A.NV.cn || [];
    return cot ? (hs.length ? cot.filter(function (c) { return hs.indexOf(c) >= 0; }) : cot) : hs;
  }

  function khung(noiDung) {
    var segs = [['toi', 'Ca của tôi'], ['chung', A.NV.ql ? 'Bảng ca | Xếp ca' : 'Bảng ca | Đăng ký']];
    var h = '<div class="seg" id="dkChe" style="grid-template-columns:repeat(' + segs.length + ',1fr);margin-bottom:12px">' + segs.map(function (s) { return '<button type="button" data-c="' + s[0] + '" class="' + (CHE === s[0] ? 'on' : '') + '">' + s[1] + '</button>'; }).join('') + '</div><div class="bao" id="dkBao"></div>';
    $('dkNoi').innerHTML = h + noiDung;
    [].forEach.call(document.querySelectorAll('#dkChe [data-c]'), function (b) { b.onclick = function () { CHE = b.getAttribute('data-c'); MENU = ''; MO = null; tai(); }; });
  }
  // 05/12 (Hào): 2 tuần nằm 1 hàng (tên tuần + ngày 2 dòng ngắn), chi nhánh ghi CN1/CN2/CN3
  function chonTuan() {
    return '<div class="seg tuan" style="grid-template-columns:repeat(' + INFO.tuan.length + ',1fr);margin-bottom:10px">' + INFO.tuan.map(function (t) { var p = String(t.nhan).split(' · '); return '<button type="button" class="' + (t.d === TUAN ? 'on' : '') + '" data-tuan="' + t.d + '"><b>' + e(p[0]) + '</b>' + (p[1] ? '<span>' + e(p[1]) + '</span>' : '') + '</button>'; }).join('') + '</div>';
  }
  function chonTuanCN() {
    var ds = cnCua(); if (ds.indexOf(CN) < 0) CN = A.NV.ql ? ((A.NV.qlCN || [])[0] || ds[0]) : ds[0];
    return chonTuan() +
      (INFO.tuan.some(function (t) { return String(t.nhan).split(' · ')[0] === D.tt; }) ? '' : '<p class="cai" style="margin:0 0 8px">' + e(D.tt) + '</p>') +
      '<div class="seg" style="grid-template-columns:repeat(' + ds.length + ',1fr);margin-bottom:12px">' + ds.map(function (c) { return '<button type="button" data-cn="' + c + '" class="' + (c === CN ? 'on' : '') + '">' + e(c) + '</button>'; }).join('') + '</div>';
  }
  function ganTuanCN() {
    [].forEach.call(document.querySelectorAll('#dkNoi [data-tuan]'), function (b) { b.onclick = function () { TUAN = b.getAttribute('data-tuan'); tai(); }; });
    [].forEach.call(document.querySelectorAll('#dkNoi [data-cn]'), function (b) { b.onclick = function () { CN = b.getAttribute('data-cn'); MENU = ''; MO = null; ve(); }; });
  }
  // ---- Bảng chung: cả tuần, 3 ca, ai đăng ký / được xếp – tự làm mới 20 giây
  // màu tên giống trang Đăng ký ca (ca.html): mỗi người 1 màu cố định theo thứ tự danh sách
  var PAL = [['#f8d7da', '#842029'], ['#ffe5cc', '#8a4b08'], ['#fff3bf', '#7a5d00'], ['#d3f9d8', '#1b5e20'], ['#d0ebff', '#0b4f8a'], ['#e5dbff', '#4b2a8f'], ['#ffdeeb', '#8a1c4a'], ['#c3fae8', '#0b6b52'],
    ['#e9ecef', '#343a40'], ['#fde2c8', '#7c3a00'], ['#d8f5a2', '#3d6b00'], ['#bac8ff', '#2b3a8f'], ['#ffc9c9', '#8a1111'], ['#99e9f2', '#0b5f6b'], ['#eebefa', '#6b1f7a'], ['#ffd8a8', '#7a4100'], ['#b2f2bb', '#1e6b2e'], ['#a5d8ff', '#114a7a']];
  function mau(t) { var i = INFO.nv.map(function (x) { return x.ten; }).indexOf(t); return PAL[(i < 0 ? PAL.length - 1 : i) % PAL.length]; }
  function the(x, me) {
    var m = mau(x.ten), st;
    if (x.tt === 'ĐỔI/NGHỈ') st = 'background:transparent;color:var(--phu);border-color:var(--vien);text-decoration:line-through';
    else if (x.tt === 'ĐK') st = 'background:transparent;color:' + m[0] + ';border:1.5px dashed ' + m[0];
    else st = 'background:' + m[0] + ';color:' + m[1] + ';border-color:' + m[0];
    return '<span class="tn' + (x.tt === 'XẾP' ? ' xep' : '') + '" style="' + st + (x.tl ? ';outline:2px solid ' + (x.tl === 'do' ? 'var(--cam)' : 'var(--vang)') + ';outline-offset:1px' : '') + (x.ten === me ? ';box-shadow:0 0 0 2px var(--vang)' : '') + '">' + (x.tt === 'XẾP' ? MFIC('tick') : x.tt === 'XOAY GẤP' ? MFIC('set') : '') + e(x.ten) + '</span>';
  }
  function coTen() { return INFO.nv.some(function (x) { return x.ten === A.NV.ten; }); }
  // Lọc "Chỉ ca của tôi" (04/12 Hào): gom ca của mình ở cả 3 chi nhánh trong tuần – như bộ lọc tab Lịch tuần trên Sheets
  function veCuaToi() {
    var me = A.NV.ten, hom = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10), ds = [];
    ['CN1', 'CN2', 'CN3'].forEach(function (cn) { ((D.cns[cn] || {}).ngay || []).forEach(function (n) { n.ca.forEach(function (c, i) { c.ds.forEach(function (x) { if (x.ten === me) ds.push({ d: n.d, nhan: n.nhan, qua: n.qua, ca: i + 1, gio: String(c.gio || ''), cn: cn, tt: x.tt, le: n.le }); }); }); }); });
    ds.sort(function (a, b) { return a.d < b.d ? -1 : a.d > b.d ? 1 : a.ca - b.ca; });
    var xep = ds.filter(function (x) { return x.tt === 'XẾP' || x.tt === 'XOAY GẤP'; }).length, dk = ds.filter(function (x) { return x.tt === 'ĐK'; }).length;
    var h = '<p class="cai" style="margin:0 0 8px">' + (ds.length ? 'Tuần này bạn có <b style="color:var(--kem)">' + xep + ' ca đã xếp</b>' + (dk ? ' | ' + dk + ' ca mới đăng ký (chờ quản lý xếp)' : '') : 'Tuần này bạn chưa có ca nào ở cả 3 chi nhánh.') + '</p>';
    if (ds.length) h += '<div class="the" style="padding:4px 16px">' + ds.map(function (x, i) {
      var mot = i === 0 || ds[i - 1].d !== x.d, m = KY[x.tt] || ['', x.tt];
      return '<div style="display:grid;grid-template-columns:64px 1fr auto;gap:10px;align-items:center;padding:10px 0;border-top:' + (i ? '1px solid var(--vien)' : '0') + ';' + (x.qua ? 'opacity:.5;' : '') + '">' +
        '<div style="font-size:13.5px;' + (x.d === hom ? 'color:var(--vang);font-weight:600' : 'color:var(--phu)') + '">' + (mot ? e(x.nhan).replace(' ', '<br>') + nhanLe(x.le) : '') + '</div>' +
        '<div><b style="font-weight:600">Ca ' + x.ca + '</b> <span class="cai">' + e(x.gio) + '</span><div style="font-size:13.5px">' + e(x.cn) + '</div></div>' +
        '<span class="tag" style="' + (x.tt === 'ĐK' ? 'border-style:dashed' : x.tt === 'ĐỔI/NGHỈ' ? 'text-decoration:line-through;color:var(--phu)' : 'border-color:var(--vang);color:var(--vang)') + '">' + m[0] + e(m[1]) + '</span></div>';
    }).join('') + '</div>';
    return h;
  }
  function veChung() {
    if (LOC === 'toi' && (!coTen() || A.NV.ql)) LOC = 'cn';
    var locH = coTen() && !A.NV.ql ? '<div class="seg" style="margin-bottom:10px"><button type="button" data-loc="cn" class="' + (LOC === 'cn' ? 'on' : '') + '">Cả chi nhánh</button><button type="button" data-loc="toi" class="' + (LOC === 'toi' ? 'on' : '') + '">Chỉ ca của tôi</button></div>' : '';
    if (LOC === 'toi') {
      var hc = locH + chonTuan() + veCuaToi();
      khung(hc); ganTuanCN(); ganLoc(); henLamMoi(); return;
    }
    var me = A.NV.ten, h = locH + chonTuanCN(), sua = A.NV.ql ? qlO(CN) : cnCua().indexOf(CN) >= 0, ngay = (D.cns[CN] || {}).ngay || [], hom = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
    // giờ ca khác nhau theo loại ngày (Bảng ca: T2-T5 / T6 / T7-CN, VD Ca 3 T6–CN tới 23:30) → tiêu đề ghi đủ các giờ kết thúc trong tuần
    // 07/12: nhóm ngày theo khung giờ (VD Ca 1 T7–CN 08:30, Ca 3 T6–CN tới 23:30) – dòng 1 khung giờ nhiều ngày nhất, dòng dưới "T7–CN 08:30–13:30"
    var THU7 = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
    function gomThu(ds) { var so = ds.map(function (t) { return THU7.indexOf(t); }).filter(function (x) { return x >= 0; }).sort(), r = [], i = 0;
      while (i < so.length) { var j = i; while (j + 1 < so.length && so[j + 1] === so[j] + 1) j++; r.push(j > i ? THU7[so[i]] + '–' + THU7[so[j]] : THU7[so[i]]); i = j + 1; } return r.join(', '); }
    var gio = [0, 1, 2].map(function (i) {
      var nhom = {}, thuTu = [];
      ngay.forEach(function (n) { var m = /(\d\d:\d\d)\s*-\s*(\d\d:\d\d)/.exec(String((n.ca[i] || {}).gio || '')); if (!m) return; var k = m[1] + '–' + m[2]; if (!nhom[k]) { nhom[k] = []; thuTu.push(k); } var t = thu(n.d).slice(0, 2); if (nhom[k].indexOf(t) < 0) nhom[k].push(t); });
      if (!thuTu.length) return '';
      thuTu.sort(function (a, b) { return nhom[b].length - nhom[a].length; });
      return e(thuTu[0]) + thuTu.slice(1).map(function (k) { return '<br><small>' + e(gomThu(nhom[k])) + ' ' + e(k) + '</small>'; }).join('');
    });
    var trung = (D.trung || []).filter(function (t) { return A.NV.ql || t.ten === me; });
    if (trung.length) h += '<div class="the" style="border-color:var(--cam);padding:10px 14px;margin-bottom:10px"><button type="button" id="dkTrung" style="background:none;border:0;padding:0;color:var(--cam);font-size:14px;font-weight:600;width:100%;text-align:left">' + (A.NV.ql ? Object.keys(trung.reduce(function (o, t) { o[t.ten] = 1; return o; }, {})).length + ' người trùng ca ở 2 chi nhánh' : 'Bạn đăng ký trùng ca') + ' <span class="cai">' + (TRUNG_MO ? 'Thu gọn' + MFIC('len', 'sau') : 'Xem' + MFIC('xuong', 'sau')) + '</span></button>' +
      (TRUNG_MO ? trung.map(function (t) { return '<p class="cai" style="margin:6px 0 0;color:' + (t.muc === 'do' ? 'var(--cam)' : 'var(--vang)') + '">' + e(t.ten) + ' | ' + e(t.ngay) + ' ' + e(t.ca) + ': ' + e(t.o) + '</p>'; }).join('') : '') + '</div>';
    h += '<p class="cai" style="margin:0 0 8px">' + (sua ? 'Chạm vào ô ca để ' + (A.NV.ql ? 'xếp người' : 'đăng ký hoặc xin xoay gấp') + '.' : A.NV.ql ? 'Chi nhánh này bạn chỉ xem.' : '') + '</p><table class="bc"><tr><th></th>' + ['Ca 1', 'Ca 2', 'Ca 3'].map(function (c, i) { return '<th>' + c + '<br><span>' + gio[i] + '</span></th>'; }).join('') + '</tr>' +
      ngay.map(function (n) {
        // 22/12/2026: ngày tiệm nghỉ trong đợt đăng ký sớm (VD Tết) → 1 ô gộp, không bấm được
        if (n.nghi) return '<tr class="nghi' + (n.qua ? ' qua' : '') + '"><td class="ng">' + e(n.nhan).replace(' ', '<br>') + '</td><td colspan="3" style="text-align:center;color:var(--vang);font-weight:600">' + e(n.nghi) + '</td></tr>';
        return '<tr class="' + (n.d === hom ? 'hom' : '') + (n.qua ? ' qua' : '') + '"><td class="ng">' + e(n.nhan).replace(' ', '<br>') + nhanLe(n.le) + '</td>' +
          n.ca.map(function (c) { var co = c.ds.filter(function (x) { return x.tt !== 'ĐỔI/NGHỈ'; }).length; return '<td data-o="' + c.r + '"' + (sua && !n.qua ? ' tabindex="0" aria-label="' + e(CN + ', ' + n.nhan + ', ' + c.ca + ', ' + co + ' trên ' + c.dm + ' người' + (c.ds.length ? ': ' + c.ds.map(function (x) { return x.ten; }).join(', ') : '')) + '"' : '') + ' class="' + (co < c.dm && !n.qua ? 'thieu' : '') + (sua && !n.qua ? ' bam' : '') + (MO && MO.cn === CN && MO.r === c.r ? ' mo' : '') + '">' + (c.ds.length ? c.ds.map(function (x) { return the(x, me); }).join('') : co < c.dm && !n.qua ? '' : '<span class="cai">—</span>') + (co < c.dm && !n.qua ? '<small class="thieu-so">' + co + '/' + c.dm + '</small>' : '') + '</td>'; }).join('') + '</tr>';
      }).join('') + '</table>';
    h += ngay.filter(function (n) { return n.le && !n.nghi; }).map(function (n) { return '<p class="cai" style="margin:8px 0 0;color:var(--vang)">' + e(n.nhan) + ' ' + e(n.le.ten || n.le.loai) + ': ' + heSo(n.le) + ' lương giờ</p>'; }).join('') + '<ul class="chu-thich"><li><i class="xep"></i>Đã xếp</li><li><i class="dk"></i>Mới đăng ký</li><li><i class="xep">' + MFIC('set') + '</i>Xoay gấp</li><li><i class="nghi"></i>Đổi hoặc nghỉ</li><li><i class="thieu"></i>Còn thiếu người</li><li><i class="trung"></i>Trùng ca 2 chi nhánh</li></ul>';
    khung(h); ganTuanCN(); ganLoc(); henLamMoi();
    if ($('dkTrung')) $('dkTrung').onclick = function () { TRUNG_MO = !TRUNG_MO; veChung(); };
    [].forEach.call(document.querySelectorAll('#dkNoi td[data-o]'), function (td) { if (td.classList.contains('bam')) { td.onclick = function () { MO = { cn: CN, r: +td.getAttribute('data-o') }; veChung(); }; td.onkeydown = function (ev) { if (ev.key !== 'Enter' && ev.key !== ' ') return; ev.preventDefault(); td.onclick(); if ($('dkODong')) $('dkODong').focus(); }; } });
    veO();
  }
  function ganLoc() { [].forEach.call(document.querySelectorAll('#dkNoi [data-loc]'), function (b) { b.onclick = function () { LOC = b.getAttribute('data-loc'); veChung(); }; }); }
  function henLamMoi() { clearTimeout(T); T = setTimeout(function () { if (!dangXem() || CHE !== 'chung' || BAN) return henLamMoi(); dk('dkTuan3', [TUAN], !!A.NV.ql).then(function (d) { if (BAN) return henLamMoi(); D = d; if (CHE === 'chung') veChung(); }, henLamMoi); }, 15000); }
  function dangXem() { return !document.hidden && $('tabLich') && !$('tabLich').classList.contains('an'); }
  // ---- Bảng thao tác 1 ô ca (06/12): quản lý xếp người · nhân viên đăng ký / bỏ / xin xoay gấp / làm thay
  var BAN = false;   // đang gõ lý do / đang gửi → tạm không tự làm mới
  var CHO = null;   // cảnh báo xếp ca dồn đang chờ quản lý chọn {cn, r, ten, tt, ok}; bảng vẽ lại thì hiện lại
  function dongO() { MO = null; BAN = false; CHO = null; var o = $('dkO'); if (o) o.remove(); [].forEach.call(document.querySelectorAll('#dkNoi td.mo'), function (x) { x.classList.remove('mo'); }); }
  function trongO() { var o = MO; dongO(); if (o) { var td = document.querySelector('#dkNoi td[data-o="' + o.r + '"]'); if (td && td.tabIndex === 0) td.focus({ preventScroll: true }); } }   // đóng bằng nút hoặc phím Esc: trả con trỏ về ô vừa mở
  document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && $('dkO') && !BAN) trongO(); });
  function baoO(t, ok) { var b = $('dkOBao'); if (b) { b.textContent = t || ''; b.style.color = ok ? 'var(--xanh)' : 'var(--cam)'; } }
  // 30/12 (Hào) cảnh báo xếp ca dồn, không chặn: 3 ca trong ngày, Ca 1 + Ca 3 (đi lại nhiều), 2 ca liền mà một mình (không ai trông tiệm để nghỉ 30′).
  // Cùng quy tắc với máy chủ (may-chu src/ca-don.js, báo cáo tuần). Đổi ở đây thì đổi cả bên đó.
  function daXep(tt) { return tt === 'XẾP' || tt === 'XOAY GẤP'; }
  function oNgay(cn, d, i) { var n = ((D.cns[cn] || {}).ngay || []).filter(function (x) { return x.d === d; })[0]; return n && n.ca[i]; }
  function caTrongNgay(ten, d) {   // [cn Ca 1, cn Ca 2, cn Ca 3] đã xếp của 1 người, gộp 3 chi nhánh
    return [0, 1, 2].map(function (i) { return ['CN1', 'CN2', 'CN3'].filter(function (cn) { var c = oNgay(cn, d, i); return c && c.ds.some(function (x) { return x.ten === ten && daXep(x.tt); }); })[0] || ''; });
  }
  function loaiDon(s) { return s[0] && s[2] ? (s[1] ? '3ca' : 'cach') : ''; }
  // xếp `ten` vào ca thứ i của CN đang mở thì thành gì → null hoặc {tieu, nd, thay: [tên bạn đã đăng ký ca này, xếp vào vẫn ổn]}
  function xetDon(ten, d, i) {
    var s = caTrongNgay(ten, d); if (s[i] === CN) return null;   // đã xếp sẵn ở ô này (đổi Xếp ↔ Xoay gấp): không hỏi lại
    s[i] = CN;
    var loai = loaiDon(s), so = [0, 1, 2].filter(function (k) { return s[k]; });
    if (!loai && so.length === 2 && so.every(function (k) { var c = oNgay(s[k], d, k), n = c.ds.filter(function (x) { return daXep(x.tt) && x.ten !== ten; }).length + 1; return Math.max(n, c.dm) === 1; })) loai = 'mot';
    if (!loai) return null;
    return { tieu: ten + (loai === '3ca' ? ' sẽ làm 3 ca trong ngày' : loai === 'cach' ? ' sẽ làm Ca 1 và Ca 3' : ' sẽ làm một mình cả ' + so.map(function (k) { return 'Ca ' + (k + 1); }).join(' và ')),
      nd: loai === '3ca' ? 'Mỗi bạn tối đa 2 ca một ngày, 2 ca cạnh nhau.' : loai === 'cach' ? 'Trống Ca 2 ở giữa, bạn ấy phải đi lại nhiều. Nên xếp 2 ca cạnh nhau.' : 'Không có ai trông tiệm để bạn ấy nghỉ 30 phút.',
      thay: oNgay(CN, d, i).ds.filter(function (x) { if (x.tt !== 'ĐK' || x.ten === ten) return false; var t = caTrongNgay(x.ten, d); if (t[i]) return false; t[i] = CN; return !loaiDon(t); }).map(function (x) { return x.ten; }) };
  }
  function veO() {
    var o = $('dkO');
    if (!MO || MO.cn !== CN || CHE !== 'chung' || !dangXem()) { if (o) o.remove(); return; }
    var ngay = (D.cns[CN] || {}).ngay || [], n = null, c = null, ci = -1;
    ngay.forEach(function (x) { x.ca.forEach(function (y, i) { if (y.r === MO.r) { n = x; c = y; ci = i; } }); });
    if (!c) { dongO(); return; }
    var me = A.NV.ten, ql = qlO(CN), co = c.ds.filter(function (x) { return x.tt !== 'ĐỔI/NGHỈ'; }).length;
    var oCN = {};   // ai đang có ca trùng giờ ở chi nhánh khác
    ['CN1', 'CN2', 'CN3'].forEach(function (k) { if (k === CN) return; var nn = ((D.cns[k] || {}).ngay || []).filter(function (x) { return x.d === n.d; })[0], cc = nn && nn.ca[ci]; if (cc) cc.ds.forEach(function (x) { if (x.tt !== 'ĐỔI/NGHỈ') oCN[x.ten] = k; }); });
    var h = '<div class="oca-dau"><div><b>' + e(CN) + ' | ' + e(n.nhan) + ' | ' + e(c.ca) + '</b><div class="cai">' + e(c.gio) + ' | ' + co + '/' + c.dm + ' người' + (co < c.dm ? ' | <b style="color:var(--cam)">còn thiếu</b>' : '') + '</div>' + (n.le ? '<div class="cai" style="color:var(--vang)">' + e(n.le.ten || n.le.loai) + ', ' + heSo(n.le) + ' lương giờ</div>' : '') + '</div><button type="button" class="kn2" id="dkODong">Đóng</button></div>';
    var caKhac = function (ten) {   // các ca khác bạn này đã được xếp trong ngày
      var s = caTrongNgay(ten, n.d), k = [0, 1, 2].filter(function (i) { return i !== ci && s[i]; });
      return k.length ? ' <span class="cai">đã xếp ' + k.map(function (i) { return 'Ca ' + (i + 1) + (s[i] === CN ? '' : ' ' + s[i]); }).join(', ') + '</span>' : '';
    };
    if (ql) {
      h += c.ds.length ? c.ds.map(function (x) {
        return '<div class="oca-ng"><div>' + the(x, '') + (oCN[x.ten] ? ' <span class="cai" style="color:var(--cam)">cũng ở ' + oCN[x.ten] + '</span>' : '') + caKhac(x.ten) + '</div><div class="oca-nut">' +
          [['XẾP', 'Xếp'], ['XOAY GẤP', 'Xoay gấp'], ['ĐK', 'Chỉ đăng ký'], ['ĐỔI/NGHỈ', 'Đổi, nghỉ'], ['', 'Gỡ']].map(function (k) { return '<button type="button" class="kn2' + (k[0] && x.tt === k[0] ? ' on' : '') + '" data-tt="' + k[0] + '" data-ten2="' + e(x.ten) + '">' + k[1] + '</button>'; }).join('') + '</div></div>';
      }).join('') : '<p class="cai">Chưa có ai đăng ký ca này.</p>';
      var dsNV = ((D.cns[CN] || {}).nv || []).filter(function (t) { return !c.ds.some(function (x) { return x.ten === t; }); });
      h += '<select id="dkOThem" style="margin-top:10px"><option value="">+ Xếp thêm người…</option>' + dsNV.map(function (t) { return '<option value="' + e(t) + '">' + e(t) + (oCN[t] ? ', đang ở ' + oCN[t] : '') + '</option>'; }).join('') + '</select>';
    } else {
      var cuaToi = c.ds.filter(function (x) { return x.ten === me; })[0], hom = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10), gap = n.d >= hom && Date.parse(n.d) - Date.parse(hom) < 7 * 864e5;
      h += '<div style="margin:2px 0 10px">' + (c.ds.length ? c.ds.map(function (x) { return the(x, me); }).join(' ') : '<span class="cai">Chưa có ai.</span>') + '</div>';
      if (!cuaToi) h += '<button type="button" class="kn" data-bam="1" style="width:100%;padding:12px">Đăng ký ca này</button>' + (D.conHan === false ? '<p class="cai" style="margin:6px 0 0">Đã hết hạn đăng ký, vẫn đăng ký được nhưng sẽ ghi là đăng ký trễ.</p>' : '');
      else if (cuaToi.tt === 'ĐK') h += '<p class="cai" style="margin:0 0 8px">Bạn đã đăng ký, chờ quản lý xếp.</p><button type="button" class="kn2" data-bam="1" style="width:100%;padding:11px">Bỏ đăng ký</button>';
      else h += '<p class="cai" style="margin:0">' + (cuaToi.tt === 'ĐỔI/NGHỈ' ? 'Bạn đã đổi / nghỉ ca này.' : 'Bạn đã được xếp ca này. Muốn nghỉ: nhờ bạn khác chạm vào ô này và chọn "Làm thay", hoặc báo quản lý.') + '</p>';
      if (gap && (!cuaToi || cuaToi.tt === 'ĐK')) {
        var lamThay = c.ds.filter(function (x) { return x.ten !== me && (x.tt === 'XẾP' || x.tt === 'XOAY GẤP'); });
        h += '<div class="oca-gap"><b style="font-size:14px">Ca gấp (gửi quản lý duyệt)</b><div class="seg" id="dkOLoai" style="margin:8px 0"><button type="button" data-l="xoay" class="on">Xoay gấp (thêm mình)</button><button type="button" data-l="doi"' + (lamThay.length ? '' : ' disabled') + '>Làm thay bạn khác</button></div>' +
          '<div id="dkOThayK" class="an"><select id="dkOThay">' + lamThay.map(function (x) { return '<option value="' + e(x.ten) + '">Làm thay ' + e(x.ten) + '</option>'; }).join('') + '</select></div>' +
          '<input id="dkOLy" maxlength="200" placeholder="Lý do, ví dụ: chị Thoa bận" style="margin-top:6px"><button type="button" class="kn" id="dkOGui" style="width:100%;padding:12px;margin-top:8px">Gửi quản lý duyệt</button></div>';
      }
    }
    if (ql) h += '<div id="dkOCanh" class="oca-canh" role="alert" hidden></div>';
    h += '<p class="cai" id="dkOBao" style="margin:8px 0 0;min-height:1em"></p>';
    if (!o) { o = document.createElement('div'); o.id = 'dkO'; o.className = 'oca'; o.innerHTML = '<div class="oca-nen"></div><div class="oca-the"></div>'; document.body.appendChild(o); o.firstChild.onclick = dongO; }
    o.lastChild.innerHTML = h;
    $('dkODong').onclick = trongO;
    var lam = function (p, ok) { BAN = true; [].forEach.call(o.querySelectorAll('button,select,input'), function (b) { b.disabled = true; }); baoO('Đang lưu…', true); p.then(function (d) { BAN = false; if (d && d.cns) { D = d; ve(); } else veO(); baoO(ok || 'Đã lưu.', true); }, function (er) { BAN = false; veO(); baoO(er.message); }); };
    var gui = function (ten, tt, ok) { CHO = null; lam(dk('dkQL', [CN, c.r, ten, tt], true), ok); };
    var xep = function (ten, tt, ok) {
      var x = daXep(tt) && xetDon(ten, n.d, ci), k = $('dkOCanh');
      if (!x) return gui(ten, tt, ok);
      CHO = { cn: CN, r: c.r, ten: ten, tt: tt, ok: ok }; BAN = true;   // đang chờ quản lý chọn: không tự làm mới đè mất cảnh báo
      baoO('');
      k.innerHTML = '<b>' + e(x.tieu) + '</b><p>' + e(x.nd) + '</p>' + (x.thay.length ? '<p>Bạn khác đã đăng ký ca này:</p>' : '<p>Chưa có bạn nào khác đăng ký ca này mà phù hợp.</p>') +
        '<div class="oca-nut">' + x.thay.map(function (t) { return '<button type="button" class="kn2" data-thay="' + e(t) + '">Xếp ' + e(t) + '</button>'; }).join('') + '</div>' +
        '<div class="oca-nut"><button type="button" class="kn2" id="dkOThoi">Không xếp</button><button type="button" class="kn2" id="dkOVan">Vẫn xếp ' + e(ten) + '</button></div>';
      k.hidden = false; k.scrollIntoView({ block: 'nearest' });
      [].forEach.call(k.querySelectorAll('[data-thay]'), function (b) { b.onclick = function () { var t = b.getAttribute('data-thay'); xep(t, tt, 'Đã xếp ' + t + '.'); }; });
      $('dkOThoi').onclick = function () { BAN = false; CHO = null; veO(); };
      $('dkOVan').onclick = function () { gui(ten, tt, 'Đã xếp ' + ten + '.'); };
    };
    if (CHO) {   // lịch mới về làm bảng vẽ lại giữa lúc chờ: còn dồn thì hiện lại cảnh báo, hết dồn thì ẩn, không tự lưu
      if (!ql || CHO.cn !== CN || CHO.r !== c.r) CHO = null;
      if (CHO && xetDon(CHO.ten, n.d, ci)) xep(CHO.ten, CHO.tt, CHO.ok); else BAN = false;   // giữ CHO: bản lịch nhớ sẵn trong máy có thể cũ, bản mới về ngay sau đó
    }
    [].forEach.call(o.querySelectorAll('[data-tt]'), function (b) { b.onclick = function () { xep(b.getAttribute('data-ten2'), b.getAttribute('data-tt')); }; });
    if ($('dkOThem')) $('dkOThem').onchange = function () { var v = this.value; if (v) xep(v, 'XẾP', 'Đã xếp ' + v + '.'); };
    [].forEach.call(o.querySelectorAll('[data-bam]'), function (b) { b.onclick = function () { lam(dk('dkBam', [CN, c.r]), 'Đã cập nhật đăng ký.'); }; });
    var loai = 'xoay';
    [].forEach.call(o.querySelectorAll('#dkOLoai button'), function (b) { b.onclick = function () { loai = b.getAttribute('data-l'); [].forEach.call(o.querySelectorAll('#dkOLoai button'), function (x) { x.classList.toggle('on', x === b); }); $('dkOThayK').classList.toggle('an', loai !== 'doi'); }; });
    if ($('dkOLy')) { $('dkOLy').onfocus = function () { BAN = true; }; $('dkOLy').onblur = function () { BAN = !!this.value; }; }
    if ($('dkOGui')) $('dkOGui').onclick = function () {
      var ly = $('dkOLy').value.trim(); if (!ly) { baoO('Ghi lý do để quản lý duyệt.'); return; }
      lam(A.nv('xinDoi', { cn: CN, ngay: n.d, ca: c.ca, loai: loai, thay: loai === 'doi' ? $('dkOThay').value : '', lyDo: ly }).then(function (r) { if (typeof taiToi === 'function') taiToi(); return r; }), 'Đã gửi quản lý duyệt.');
    };
  }
  // ---- Ca của tôi: ca + lương ước tính (Apps Script) + xin đổi ca / xoay gấp
  var CT = null, CT_TH = 0, DOI = [], CHEO = [], DK_DAU = true;
  var TT_DOI = { cho: ['Chờ quản lý duyệt', 'var(--vang)'], dong: ['Đã duyệt', 'var(--xanh)'], tuchoi: ['Không duyệt', 'var(--cam)'] };
  // 25/12 (Hào) Mốc thưởng doanh thu ca: số lấy từ tab Danh mục thưởng 3 file Quản lý ca (CT.moc, máy chủ đẩy sang), không ghi mốc ở đây.
  // Chỉ hiện ở tháng này (mốc đang áp dụng). Chi nhánh cùng mốc gộp chung; 2 nhóm ca liền nhau cùng mốc gộp 1 dòng.
  var MOC_MO = false, NHOM = [['A', '1', 'T2 đến T6'], ['B', '2', 'T2 đến T6'], ['C', '3', 'T2 đến T5'], ['D', '1', 'T7, chủ nhật'], ['E', '2', 'T7, chủ nhật'], ['F', '3', 'T6 đến chủ nhật'], ['Nghỉ bù ca 1&2', '1, 2', 'Nghỉ bù (x2)'], ['Nghỉ bù ca 3', '3', 'Nghỉ bù (x2)'], ['Lễ ca 1&2', '1, 2', 'Lễ (x3)'], ['Lễ ca 3', '3', 'Lễ (x3)']];
  function trieu(n) { return String(Math.round(n / 1e4) / 100).replace('.', ',') + ' <i>triệu</i>'; }
  function veMoc() {
    var ds = [];
    cnCua().forEach(function (cn) {
      var m = (CT.moc || {})[cn]; if (!m) return;
      var k = JSON.stringify(NHOM.map(function (n) { return m[n[0]] || []; })), cu = ds.filter(function (x) { return x.k === k; })[0];
      if (cu) cu.cn.push(cn); else ds.push({ k: k, cn: [cn], m: m });
    });
    if (!ds.length) return '';
    return '<details class="the moc" id="dkMoc"' + (MOC_MO ? ' open' : '') + '><summary><h2>Mốc thưởng doanh thu ca</h2></summary>' + ds.map(function (x) {
      var dong = [];
      NHOM.forEach(function (n) {
        var b = x.m[n[0]], c = dong[dong.length - 1]; if (!b || !b.length) return;
        if (c && c.ngay === n[2] && JSON.stringify(c.b) === JSON.stringify(b)) c.ca += ', ' + n[1]; else dong.push({ ca: n[1], ngay: n[2], b: b });
      });
      return '<h3>' + e(x.cn.join(', ')) + '</h3>' + dong.map(function (d) { return '<div class="md"><div><b>Ca ' + d.ca + '</b><span class="cai">' + d.ngay + '</span></div>' + d.b.map(function (y) { return '<div><b>' + trieu(y[0]) + '</b><span class="tt">+' + tien(y[1]) + '</span></div>'; }).join('') + '</div>'; }).join('');
    }).join('') + '<p class="cai">Ca đạt mốc nào, mỗi bạn trong ca nhận mức của mốc cao nhất đạt được. Doanh thu ca gồm booth, phụ kiện và cọc đặt lịch' + (ds.some(function (x) { return x.cn.indexOf('CN2') >= 0; }) ? ', CN2 thêm self-booth' : '') + '.</p></details>';
  }
  function veToi() {
    var h = '';
    h += '<div class="the"><div class="hang2 giua-hang"><h2>Đổi ca / xoay gấp</h2><button class="kn2" id="xdMo" type="button">+ Gửi yêu cầu</button></div>' +
      '<form id="xdF" class="an" style="margin-top:8px"></form>' +
      (DOI.length ? DOI.map(function (x) { var t = TT_DOI[x.tt] || [x.tt, 'var(--phu)']; return '<div class="yc"><b>' + (x.loai === 'doi' ? 'Làm thay ' + e(x.thay) : 'Xoay gấp') + '</b><div class="yc-ca"><b>' + e(x.cn) + ' | ' + e(x.ca) + '</b> ' + thuR(x.ngay) + '</div>' + (x.ly_do ? '<p class="cai">' + e(x.ly_do) + '</p>' : '') + (x.ql_gc ? '<p class="cai">Quản lý ghi: ' + e(x.ql_gc) + '</p>' : '') + '<p class="cai" style="color:' + t[1] + '">' + t[0] + '</p></div>'; }).join('')
        : (CHEO.length ? '' : '<p class="cai" style="margin:6px 0 0">Gửi <b>trước giờ ca</b>, quản lý duyệt xong mới chốt ca được.</p>')) + '<div id="xdCheoDS">' + veCheo() + '</div></div>';
    if (!CT) h += '<p class="cai">Đang tải ca và lương…</p>';
    else if (CT.loi) h += '<div class="the"><p class="bao">' + e(CT.loi) + '</p></div>';
    else {
      var th = CT.thang[CT_TH] || CT.thang[0];
      h += '<div class="bang-ca">' + CT.thang.map(function (t, i) { return '<button class="chip' + (i === CT_TH ? ' on' : '') + '" data-th="' + i + '">' + e(t.nhan) + '</button>'; }).join('') + '</div>';
      var moi = CT.du && th.tuan && window.LuongToi;   // 02/01/2027 lương cuối (luong-toi.js); máy chủ cũ, bản lưu cũ chưa có thì vẽ như trước
      if (moi) h += window.LuongToi.the(th, A.NV.ql) + window.LuongToi.ds(th, CT.luc);
      else {
        var dat = th.ca.filter(function (c) { return c.thuong; }).length;   // 25/12 (Hào): ô Thưởng cả tháng riêng, Tổng lương đã gồm thưởng
        h += '<div class="kpi" style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:12px">' + [['Số ca', th.tong.ca, th.tong.gio + ' giờ'], ['Thưởng', tien(th.tong.thuong), dat ? dat + ' ca đạt mốc' : 'chưa ca nào đạt'], ['Tổng lương', tien(th.tong.luong + th.tong.thuong), 'đã gồm thưởng']].map(function (k) { return '<div class="the" style="margin:0;padding:10px 12px"><div class="cai" style="font-size:12px">' + k[0] + '</div><div style="font-size:18px;font-weight:600">' + k[1] + '</div><div class="cai">' + k[2] + '</div></div>'; }).join('') + '</div>';
      }
      if (!CT_TH) h += veMoc() + (window.GioNam ? window.GioNam.the(CT.nam) : '');   // 29/12 giờ làm cả năm, thâm niên từng đợt (gio-nam.js)
      if (!moi) {
        h += '<div class="the">' + (th.ca.length ? th.ca.map(function (c) { return '<div class="kd"><span class="km">' + thu(c.d) + '</span><div class="kt"><span>' + e(c.cn) + ' | ' + e(c.ca) + '</span><span class="cai">' + c.gio + ' giờ' + (/^(T\d|CN)/.test(c.loai || '') ? '' : ' | ' + e(c.loai)) + (c.thuong ? ' | thưởng ' + tien(c.thuong) : '') + '</span></div><span class="ks">' + tien(c.luong) + '</span></div>'; }).join('') : '<p class="cai">Chưa có ca nào trong tháng.</p>') + '</div>';
        h += '<p class="cai">Ước tính theo Chốt ca, chưa gồm điều chỉnh và phụ cấp. Cập nhật lúc ' + e(CT.luc || '') + '.</p>';
      }
    }
    khung(h);
    $('xdMo').onclick = xinDoiForm;
    if ($('dkMoc')) $('dkMoc').ontoggle = function () { MOC_MO = this.open; };
    ganCheo();
    [].forEach.call(document.querySelectorAll('#dkNoi [data-th]'), function (b) { b.onclick = function () { CT_TH = +b.getAttribute('data-th'); veToi(); }; });
  }
  // 18/12 Đổi chéo 2 chi nhánh: người kia đồng ý → quản lý 2 chi nhánh mỗi người duyệt nửa mình → đủ 2 duyệt mới đổi lịch (may-chu doi-cheo.js)
  var TT_CHEO = { cho_b: 'Chờ bạn ấy đồng ý', cho_ql: 'Chờ quản lý duyệt', dong: 'Đã đổi lịch', tuchoi: 'Không đổi', huy: 'Đã rút lại' };
  function nua(x, s) { return '<div class="yc-ca"><b>' + e(s.cn) + ' | ' + e(s.ca) + '</b> ' + thuR(s.ngay) + '<span class="cai">' + e(s === x.a ? x.a.ten : x.b.ten) + ' nghỉ, ' + e(s === x.a ? x.b.ten : x.a.ten) + ' làm</span></div>'; }
  function veCheo() {
    return CHEO.map(function (x) {
      var mau = x.tt === 'dong' ? 'var(--xanh)' : x.tt === 'tuchoi' || x.tt === 'huy' ? 'var(--cam)' : 'var(--vang)';
      var ql = x.tt === 'cho_ql' ? ' | ' + x.a.cn + ' ' + (x.a.duyet ? 'đã duyệt' : 'chưa duyệt') + ', ' + x.b.cn + ' ' + (x.b.duyet ? 'đã duyệt' : 'chưa duyệt') : x.tt === 'tuchoi' && x.tuchoi ? ' | ' + e(x.tuchoi) : '';
      var dau = x.toiTraLoi ? e(x.a.ten) + ' muốn đổi ca với bạn' : x.toiXin ? 'Bạn xin đổi chéo với ' + e(x.b.ten) : 'Đổi chéo ' + e(x.a.ten) + ' với ' + e(x.b.ten);
      return '<div class="yc"><b>' + dau + '</b>' + nua(x, x.a) + nua(x, x.b) +
        (x.ly_do ? '<p class="cai">' + e(x.ly_do) + '</p>' : '') +
        '<p class="cai" style="color:' + mau + '">' + TT_CHEO[x.tt] + ql + '</p>' +
        (x.toiTraLoi ? '<div style="display:flex;gap:8px;margin-top:8px"><button class="kn" type="button" data-chd="' + x.id + '">Đồng ý đổi</button><button class="kn2" type="button" data-chk="' + x.id + '">Không</button></div>' : '') +
        (x.toiXin && (x.tt === 'cho_b' || x.tt === 'cho_ql') ? '<button class="kn2" type="button" data-chh="' + x.id + '" style="margin-top:8px">Rút lại</button>' : '') + '</div>';
    }).join('');
  }
  function ganCheo() {
    [].forEach.call(document.querySelectorAll('#dkNoi [data-chd], #dkNoi [data-chk]'), function (b) { b.onclick = function () {
      var id = +(b.getAttribute('data-chd') || b.getAttribute('data-chk')), dong = b.hasAttribute('data-chd'); b.disabled = true;
      A.nv('cheoTraLoi', { id: id, dong: dong ? 1 : 0 }).then(function () { bao(dong ? 'Đã đồng ý. Chờ quản lý 2 chi nhánh duyệt.' : 'Đã từ chối.', true); taiToi(); }, function (er) { bao(er.message); b.disabled = false; }); }; });
    [].forEach.call(document.querySelectorAll('#dkNoi [data-chh]'), function (b) { b.onclick = function () { window.hai(b, 'Rút lại?', function () {
      A.nv('cheoHuy', { id: +b.getAttribute('data-chh') }).then(function () { bao('Đã rút lại.', true); taiToi(); }, function (er) { bao(er.message); }); }); }; });
  }
  function xinDoiForm() {
    var f = $('xdF'); f.classList.remove('an');
    var hom = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10), ngay = [];
    for (var i = 0; i < 7; i++) ngay.push(new Date(Date.parse(hom) + i * 864e5).toISOString().slice(0, 10));
    f.innerHTML = '<label>Chi nhánh</label><select id="xdCN">' + cnCua().map(function (c) { return '<option value="' + c + '">' + e(INFO.ten[c] || c) + '</option>'; }).join('') + '</select>' +
      '<label>Ngày</label><select id="xdNgay">' + ngay.map(function (d, i) { return '<option value="' + d + '">' + (i ? thu(d) : 'Hôm nay ' + thu(d)) + '</option>'; }).join('') + '</select>' +
      '<label>Ca</label><select id="xdCa"><option>Ca 1</option><option>Ca 2</option><option>Ca 3</option></select>' +
      '<div class="seg" id="xdLoai" style="margin-top:12px;grid-template-columns:1fr 1fr 1fr"><button type="button" data-l="xoay" class="on">Xoay gấp</button><button type="button" data-l="doi">Làm thay</button><button type="button" data-l="cheo">Đổi chéo</button></div>' +
      '<p class="cai" id="xdGiai" style="margin:6px 0 0">Thêm mình vào ca này.</p>' +
      '<div id="xdThayK" class="an"><label>Làm thay ai</label><select id="xdThay"></select></div>' +
      '<div id="xdCheoK" class="an"><label>Đổi lấy ca ở chi nhánh</label><select id="xdCN2"></select><label>Ngày</label><select id="xdNgay2">' + ngay.map(function (d, i) { return '<option value="' + d + '">' + (i ? thu(d) : 'Hôm nay ' + thu(d)) + '</option>'; }).join('') + '</select>' +
        '<label>Ca</label><select id="xdCa2"><option>Ca 1</option><option>Ca 2</option><option>Ca 3</option></select><label>Đổi với ai</label><select id="xdTen2"></select><p class="cai" id="xdGio2" style="margin:6px 0 0"></p></div>' +
      '<label>Lý do</label><input id="xdLy" maxlength="200" placeholder="Ví dụ: chị Thoa bận việc gia đình">' +
      '<p class="cai" id="xdGio" style="margin:8px 0 0"></p><button class="chinh" id="xdGui">Gửi quản lý duyệt</button>';
    var loai = 'xoay', lich = null;
    var napNguoi = function () {
      var cn = $('xdCN').value, ng = $('xdNgay').value, ca = $('xdCa').value;
      $('xdGio').textContent = 'Đang xem lịch…';
      dk('dkTuan3', [ng], false).then(function (d) {
        if (!$('xdThay')) return;
        lich = d; var n = ((d.cns[cn] || {}).ngay || []).filter(function (x) { return x.d === ng; })[0], c = n && n.ca.filter(function (x) { return x.ca === ca; })[0];
        var ds = c ? c.ds.filter(function (x) { return x.ten !== A.NV.ten && x.tt !== 'ĐỔI/NGHỈ'; }) : [];
        $('xdThay').innerHTML = ds.length ? ds.map(function (x) { return '<option>' + e(x.ten) + '</option>'; }).join('') : '<option value="">(ca này chưa có ai)</option>';
        $('xdGio').textContent = c ? c.ca + ' ' + c.gio + ' | đang có: ' + (c.ds.map(function (x) { return x.ten + (x.tt === 'ĐK' ? ' (mới đăng ký)' : ''); }).join(', ') || 'chưa ai') : '';
      }, function (er) { $('xdGio').textContent = er.message; });
    };
    var napCN2 = function () { var cu = $('xdCN2').value; $('xdCN2').innerHTML = ['CN1', 'CN2', 'CN3'].filter(function (c) { return c !== $('xdCN').value; }).map(function (c) { return '<option value="' + c + '"' + (c === cu ? ' selected' : '') + '>' + c + (INFO.ten[c] && INFO.ten[c] !== c ? ' | ' + e(INFO.ten[c]) : '') + '</option>'; }).join(''); };
    var napNguoi2 = function () {
      var cn = $('xdCN2').value, ng = $('xdNgay2').value, ca = $('xdCa2').value; $('xdGio2').textContent = 'Đang xem lịch…';
      dk('dkTuan3', [ng], false).then(function (d) {
        if (!$('xdTen2')) return;
        var n = ((d.cns[cn] || {}).ngay || []).filter(function (x) { return x.d === ng; })[0], c = n && n.ca.filter(function (x) { return x.ca === ca; })[0];
        var ds = c ? c.ds.filter(function (x) { return x.ten !== A.NV.ten && (x.tt === 'XẾP' || x.tt === 'XOAY GẤP'); }) : [];
        $('xdTen2').innerHTML = ds.length ? ds.map(function (x) { return '<option>' + e(x.ten) + '</option>'; }).join('') : '<option value="">(ca này chưa xếp ai)</option>';
        $('xdGio2').textContent = c ? c.ca + ' ' + c.gio : '';
      }, function (er) { if ($('xdGio2')) $('xdGio2').textContent = er.message; });
    };
    ['xdCN', 'xdNgay', 'xdCa'].forEach(function (id) { $(id).onchange = function () { napNguoi(); if (loai === 'cheo') { napCN2(); napNguoi2(); } }; }); napNguoi();
    ['xdCN2', 'xdNgay2', 'xdCa2'].forEach(function (id) { $(id).onchange = napNguoi2; });
    var GIAI = { xoay: 'Thêm mình vào ca này.', doi: 'Bạn làm thay một người trong ca này.', cheo: 'Bạn đổi ca này lấy ca của một bạn ở chi nhánh khác. Bạn đó đồng ý rồi quản lý 2 chi nhánh cùng duyệt mới đổi lịch.' };
    [].forEach.call(f.querySelectorAll('#xdLoai button'), function (b) { b.onclick = function () { loai = b.getAttribute('data-l'); [].forEach.call(f.querySelectorAll('#xdLoai button'), function (x) { x.classList.toggle('on', x === b); }); $('xdThayK').classList.toggle('an', loai !== 'doi'); $('xdCheoK').classList.toggle('an', loai !== 'cheo'); $('xdGiai').textContent = GIAI[loai]; $('xdGui').textContent = loai === 'cheo' ? 'Gửi bạn ấy đồng ý' : 'Gửi quản lý duyệt'; if (loai === 'cheo') { napCN2(); napNguoi2(); } }; });
    f.onsubmit = function (ev) {
      ev.preventDefault(); $('xdGui').disabled = true;
      if (loai === 'cheo') {
        if (!$('xdTen2').value) { bao('Chọn người đổi với bạn'); $('xdGui').disabled = false; return; }
        A.nv('xinCheo', { cn: $('xdCN').value, ngay: $('xdNgay').value, ca: $('xdCa').value, cn2: $('xdCN2').value, ngay2: $('xdNgay2').value, ca2: $('xdCa2').value, ten2: $('xdTen2').value, lyDo: $('xdLy').value })
          .then(function () { bao('Đã gửi ' + $('xdTen2').value + '. Bạn ấy đồng ý xong thì quản lý 2 chi nhánh duyệt.', true); taiToi(true); }, function (er) { bao(er.message); $('xdGui').disabled = false; });
        return;
      }
      A.nv('xinDoi', { cn: $('xdCN').value, ngay: $('xdNgay').value, ca: $('xdCa').value, loai: loai, thay: $('xdThay').value, lyDo: $('xdLy').value })
        .then(function (r) { bao(r.sauBD ? 'Đã gửi, ca đã bắt đầu nên quản lý cần ghi chú cho phép khi duyệt.' : 'Đã gửi quản lý duyệt.', true); taiToi(true); }, function (er) { bao(er.message); $('xdGui').disabled = false; });
    };
  }
  function taiToi(xong) {
    var dangMoForm = function () { var f = $('xdF'); return !xong && f && !f.classList.contains('an'); };   // xong = vừa gửi xong → vẽ lại   // 18/12: đang gõ yêu cầu thì không vẽ lại (mất form)
    A.nho('dsDoi', {}, function (d) { DOI = d; if (CHE === 'toi' && !dangMoForm()) veToi(); }).catch(function () { });
    A.nho('cheoDS', {}, function (d) { CHEO = Array.isArray(d) ? d : []; if (CHE !== 'toi') return; if (!dangMoForm()) veToi(); else if ($('xdCheoDS')) { $('xdCheoDS').innerHTML = veCheo(); ganCheo(); } }).catch(function () { });
    var coCT = false;
    A.nho('caToi', {}, function (d) { coCT = true; CT = d; if (CHE === 'toi' && !dangMoForm()) veToi(); }).catch(function (er) { if (coCT) return; CT = { loi: er.message }; if (CHE === 'toi') veToi(); });
  }
  function ve() { if (CHE !== 'toi') CHE = 'chung'; if (CHE === 'toi') veToi(); else veChung(); }
  function tai() {
    if (!A || !A.NV) return; clearTimeout(T);
    if (!D && CHE !== 'toi') $('dkNoi').innerHTML = '<p class="cai">Đang tải lịch…</p>';
    var coD = false, tuCu = '';
    var tiep = function (i) {
      INFO = i; if (!TUAN) TUAN = (i.tuan[0] || {}).d;
      if (CHE === 'toi' && A.NV.ql && !coTen()) CHE = 'chung';   // tài khoản admin / quản lý không có tên trong file Đăng ký ca → mở thẳng Bảng chung
      if (CHE === 'toi') { veToi(); taiToi(); return Promise.resolve(); }
            if (CHE !== 'toi') CHE = 'chung';
      return dkNho('dkTuan3', [TUAN], !!A.NV.ql, function (d) { coD = true; D = d; ve(); });   // quản lý / admin xem Bảng chung bằng quyền quản lý
    };
    var loi = function (er) { if (coD) return; window.loiTai($('dkNoi'), er, function () { window.DangKy.mo(); }); };
    if (INFO) { tiep(INFO).catch(loi); return; }
    // 05/12: có thông tin tuần lưu lần trước → tải lịch luôn, không chờ; thông tin mới khác tuần (sang tuần mới) → tải lại theo tuần mới
    dkNho('dkThongTin3', [], false, function (i, cu) {
      if (cu) { tuCu = !TUAN ? (i.tuan[0] || {}).d : ''; tiep(i).catch(loi); return; }
      var dauMoi = (i.tuan[0] || {}).d;
      if (tuCu && dauMoi !== tuCu) { TUAN = ''; DK_DAU = true; }
      tiep(i).catch(loi);
    }).catch(loi);
  }
  window.MoXinDoi = function () { CHE = 'toi'; if (window.chonTabNV) window.chonTabNV('tabLich'); setTimeout(function () { if ($('xdMo')) xinDoiForm(); }, 600); };
  // 02/01/2027 đăng xuất: bỏ hết số của người vừa dùng máy, người sau đăng nhập không thấy lương người trước
  function quen() { dongO(); CHE = 'toi'; CT = null; CT_TH = 0; DOI = []; CHEO = []; if ($('dkNoi')) $('dkNoi').innerHTML = ''; }
  window.DangKy = { quen: quen, gan: function (ctx) { A = ctx; }, mo: tai, dong: dongO };
})();
