// Tab Ưu đãi (04/12): Mã giảm giá (cấp từ kho chung – quản lý tạo ở /booth/ › Mã ưu đãi) · KM chờ (khách có sẵn khuyến mãi tại tiệm).
// Máy chủ: btNV udMa / udTao (quản lý) / layMa / traMa / kmTim / kmDung / kmBoDung / kmThem.
(function () {
  var A = null, SEG = 'ma', CN = '', GIA = 0, KQ = null, T = null, Q = '', DV = 'Photobooth', KIEU = 'pt', $ = function (i) { return document.getElementById(i); };
  function e(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function k(n) { return (n / 1000) + 'k'; }
  function tien(n) { return Number(n || 0).toLocaleString('vi-VN') + 'đ'; }
  function dsCN() { var dc = A.NV.dangCa && A.NV.dangCa.cn; if (dc && !A.NV.ql) return [dc]; return A.NV.ql ? ['CN1', 'CN2', 'CN3'] : (A.NV.cn || []); }   // 13/12 (Hào): đang trong ca thì cấp mã cho đúng chi nhánh của ca, khỏi bấm nhầm
  function lyChu(t) { return String(t || '').replace(/^KM chờ/, 'Khuyến mãi chờ'); }   // tên lý do lưu ở máy chủ giữ nguyên, chỉ đổi chữ hiện
  function giam(r) { return (r.pt ? r.pt + '%' : tien(r.tien)); }
  function sdtDep(s) { s = String(s || ''); return s.length === 10 ? s.slice(0, 4) + ' ' + s.slice(4, 7) + ' ' + s.slice(7) : s; }
  function khung(h) { $('tabUuDai').innerHTML = h; }
  function dau() {
    var c = dsCN(), h = '<h1 style="margin:4px 0 10px">Ưu đãi</h1><div class="seg" style="grid-template-columns:1fr 1.25fr 1fr;margin-bottom:12px"><button type="button" data-ud="ma" class="' + (SEG === 'ma' ? 'on' : '') + '">Mã giảm giá</button><button type="button" data-ud="km" class="' + (SEG === 'km' ? 'on' : '') + '">Khuyến mãi chờ</button><button type="button" data-ud="tt" class="' + (SEG === 'tt' ? 'on' : '') + '">Thân thiết</button></div>';
    if (c.length > 1 && SEG !== 'tt') h += '<div class="seg" style="grid-template-columns:repeat(' + c.length + ',1fr);margin-bottom:12px">' + c.map(function (x) { return '<button type="button" data-cn="' + x + '" class="' + (x === CN ? 'on' : '') + '">' + x + '</button>'; }).join('') + '</div>';
    return h;
  }
  function ganDau() {
    [].forEach.call(document.querySelectorAll('#tabUuDai [data-ud]'), function (b) { b.onclick = function () { SEG = b.getAttribute('data-ud'); KQ = null; mo(); }; });
    [].forEach.call(document.querySelectorAll('#tabUuDai [data-cn]'), function (b) { b.onclick = function () { CN = b.getAttribute('data-cn'); ve(); }; });
  }
  var D = null, LY = 0, GHI = '';
  function lyDs() { return D.lyDo2 || D.lyDo.map(function (t) { return { id: 0, ten: t, toiDa: 0, ghi: t === 'Khác' ? 1 : 0 }; }); }   // 13/12: lý do quản trị sửa ở /booth/
  function ve() { if (SEG === 'ma') veMa(); else if (SEG === 'tt') veTt(); else veKm(); }
  // ---------- Khách thân thiết (27/12): tra lượt + quà của 1 số, chỉ xem (chung/tra-khach-quen.js) ----------
  function veTt() {
    khung(dau() + '<div class="the"><h2>Tra khách thân thiết' + window.hoi('Khách hỏi có mấy lượt, còn quà không thì gõ số khách đọc. Lượt và quà tính chung cả 3 chi nhánh. Chỉ báo cho đúng chủ số.') + '</h2><div id="ttTra"></div></div>'); ganDau();
    if (!window.MF_TRA_KQ) { $('ttTra').innerHTML = '<p class="bao">Mạng yếu, chưa tải được ô tra. Tắt app mở lại nhé.</p>'; return; }
    window.MF_TRA_KQ.gan($('ttTra'), function (s) { return A.nv('kqTra', { sdt: s }); }).focus();
  }

  // ---------- Mã giảm giá ----------
  // 30/12 (Hào): quản lý tạo mã ngay ở đây, khỏi sang /booth. Kho mã chung 3 chi nhánh.
  var TAO = false, TAO_XONG = '', DANG = false, TAO_LOI = '', TM = null;   // DANG, TM giữ ngoài thẻ: tab tự vẽ lại lúc đang gửi cũng không bấm tạo được lần hai, không mất số đang gõ
  function namSau() { var x = new Date(Date.now() + 7 * 36e5); x.setUTCFullYear(x.getUTCFullYear() + 1); return x.toISOString().slice(0, 10); }
  function formTao() {
    var op = ''; for (var g = 10; g <= 120; g += 10) op += '<option value="' + g + '000"' + (g * 1000 === (TM ? TM.gia : GIA || 50000) ? ' selected' : '') + '>' + g + '.000đ</option>';
    return '<div class="tm"><label>Mệnh giá<select id="tmGia">' + op + '</select></label><label>Số lượng<input id="tmSl" inputmode="numeric" maxlength="3" value="' + e(TM ? TM.sl : 20) + '"></label><label class="r2">Hết hạn<input id="tmHet" type="date" value="' + e(TM ? TM.het : namSau()) + '"></label>' +
      '<p class="cai r2" style="margin:0">Mã vào kho chung của 3 chi nhánh. Các em lấy từng mã theo lý do như cũ.</p><button type="button" class="chinh r2" id="tmLuu"' + (DANG ? ' disabled>Đang tạo…' : '>Tạo mã') + '</button><div class="bao r2" id="tmBao" role="alert" style="margin:0">' + e(TAO_LOI) + '</div></div>';
  }
  function ganTao() {
    if (!$('udTao')) return;
    $('udTao').onclick = function () { TAO = !TAO; TAO_XONG = TAO_LOI = ''; if (!DANG) TM = null; veMa(); };
    if (!$('tmLuu')) return;
    ['tmGia', 'tmSl', 'tmHet'].forEach(function (i) { $(i).disabled = DANG; $(i).oninput = $(i).onchange = function () { TM = { gia: +$('tmGia').value, sl: $('tmSl').value, het: $('tmHet').value }; window.thoiHai($('tmLuu')); }; });
    $('tmLuu').onclick = function () {
      if (DANG) return;
      var b = this, a = { gia: +$('tmGia').value, sl: Math.round(Number($('tmSl').value)) || 0, het: $('tmHet').value };
      if (a.sl < 1 || a.sl > 200) { $('tmBao').textContent = 'Mỗi lần tạo từ 1 đến 200 mã'; return; }
      $('tmBao').textContent = TAO_LOI = '';
      window.hai(b, 'Bấm lần nữa để tạo ' + a.sl + ' mã ' + k(a.gia), function () {
        DANG = true; TM = { gia: a.gia, sl: a.sl, het: a.het }; veMa();
        A.nv('udTao', a).then(function (r) { DANG = TAO = false; TM = null; TAO_XONG = 'Đã thêm ' + r.sl + ' mã ' + k(r.gia) + ' vào kho.'; return taiMa(); }, function (er) { DANG = false; TAO_LOI = er.message; if (SEG === 'ma') veMa(); });
      });
    };
  }
  function veMa() {
    var d = D, h = dau();
    if (!d) { khung(h + '<p class="cai">Đang tải…</p>'); ganDau(); return; }
    if (KQ) h += '<div class="the" style="border-color:var(--vang);text-align:center"><p class="cai" style="margin:0">Mã ' + k(KQ.gia) + ' | đưa khách nhập ở màn thanh toán máy booth</p>' +
      '<div class="dong-ho" style="letter-spacing:6px;font-size:44px" id="udMaMoi">' + e(KQ.ma) + '</div>' +
      '<p class="cai" style="margin:0 0 10px">Dùng 1 lần' + (KQ.het ? ' | hết hạn ' + e(KQ.het.split('-').reverse().join('/')) : '') + ' | còn ' + KQ.con + ' mã ' + k(KQ.gia) + '</p>' +
      '<button class="phu" type="button" id="udChep">Chép mã</button></div>';
    h += '<div class="the"><div class="hang2"><h2>Mệnh giá' + window.hoi('Chọn mệnh giá mã cần cấp cho khách. Số “còn” là mã chưa ai lấy. Sắp hết thì app tự báo quản lý tạo thêm.') + '</h2>' + (A.NV.ql ? '<button type="button" class="kn2" id="udTao" aria-expanded="' + TAO + '">' + (TAO ? 'Đóng' : '+ Tạo mã') + '</button>' : '') + '</div>' + (A.NV.ql && TAO ? formTao() : '') + (TAO_XONG ? '<p class="ok-nho" role="status">' + e(TAO_XONG) + '</p>' : '');
    if (!d.gia.length) h += '<p class="bao">Kho chưa có mã nào. ' + (A.NV.ql ? 'Bấm Tạo mã để thêm.' : 'Báo quản lý tạo thêm.') + '</p>';
    else h += '<div class="luoi" style="grid-template-columns:repeat(auto-fit,minmax(88px,1fr))">' + d.gia.map(function (g) {
      var it = g.con <= (g.nguong != null ? g.nguong : d.nguong);
      return '<button type="button" class="kn2" data-gia="' + g.gia + '" style="padding:12px 6px;font-size:17px;font-weight:600;' + (g.gia === GIA ? 'border-color:var(--vang);color:var(--vang)' : '') + '">' + k(g.gia) +
        '<div style="font-size:12px;font-weight:400;margin-top:3px;color:' + (it ? 'var(--cam)' : 'var(--phu)') + '">còn ' + g.con + '</div></button>';
    }).join('') + '</div>';
    var L = lyDs(), l = L.filter(function (x) { return x.id === LY; })[0] || L[0] || {};
    h += '</div><div class="the"><h2>Lý do cấp mã' + window.hoi('Bắt buộc. Quản lý soát mã cấp ra theo lý do. Lấy nhầm thì bấm Trả lại trong 30 phút.') + '</h2><select id="udLy">' + L.map(function (x) { return '<option value="' + x.id + '"' + (x.id === l.id ? ' selected' : '') + '>' + e(lyChu(x.ten)) + (x.toiDa ? ' (tới ' + k(x.toiDa) + ')' : '') + '</option>'; }).join('') + '</select>' +
      '<input id="udLyGhi" placeholder="' + (l.ghi ? 'Bắt buộc: tên khách, lỗi gì…' : 'Ghi thêm nếu cần') + '" style="margin-top:8px" maxlength="90">' +
      '<button class="chinh" type="button" id="udLay"' + (GIA ? '' : ' disabled') + '>' + (GIA ? 'Lấy mã ' + k(GIA) + ' cho ' + e(CN) : 'Chọn mệnh giá ở trên') + '</button><div class="bao" id="udBao"></div>' +
      '</div>';
    h += '<div class="the"><div class="hang2"><h2>Mã ' + (A.NV.ql ? 'đã cấp' : 'mình đã lấy') + ' (7 ngày)</h2></div>';
    if (!d.da.length) h += '<p class="cai">Chưa có.</p>';
    else h += d.da.map(function (r) {
      var dung = r.tt === 'Đã dùng';
      return '<div class="kh" style="display:grid;grid-template-columns:auto 1fr auto;gap:10px;align-items:center;padding:10px 0;border-top:1px solid var(--vien)">' +
        '<div style="font-family:ui-monospace,Menlo,monospace;font-size:17px;letter-spacing:1px;font-variant-numeric:slashed-zero">' + e(r.ma) + '<div class="cai" style="letter-spacing:0">' + k(r.gia) + ' | ' + e(r.cn) + '</div></div>' +
        '<div style="min-width:0;font-size:13.5px;line-height:1.4"><div style="overflow:hidden;text-overflow:ellipsis">' + e(lyChu(r.ly)) + '</div><div class="cai">' + e(String(r.luc).slice(11, 16)) + ' ' + e(String(r.luc).slice(8, 10) + '/' + String(r.luc).slice(5, 7)) + (A.NV.ql ? ' | ' + e(r.boi) : '') + ' | ' +
        (dung ? '<span style="color:var(--xanh)">đã dùng' + (r.may ? ' ở ' + e(r.may) : '') + '</span>' : 'chưa dùng') + '</div></div>' +
        (!dung && (r.cuaToi || A.NV.ql) ? '<button class="kn2" type="button" data-tra="' + e(r.ma) + '">Trả lại</button>' : '<span></span>') + '</div>';
    }).join('');
    h += '</div>';
    khung(h); ganDau();
    [].forEach.call(document.querySelectorAll('#tabUuDai [data-gia]'), function (b) { b.onclick = function () { GIA = +b.getAttribute('data-gia'); KQ = null; veMa(); }; });
    ganTao();
    if ($('udChep')) $('udChep').onclick = function () { try { navigator.clipboard.writeText(KQ.ma); $('udChep').textContent = 'Đã chép'; } catch (x) { } };
    $('udLy').onchange = function () { LY = +this.value; GHI = $('udLyGhi').value; veMa(); };
    $('udLyGhi').value = GHI; $('udLyGhi').oninput = function () { GHI = this.value; };
    $('udLay').onclick = function () {
      var b = this, ghi = $('udLyGhi').value.trim(), id = +$('udLy').value, x = L.filter(function (y) { return y.id === id; })[0] || {};
      if (x.ghi && ghi.length < 2) { $('udBao').textContent = 'Lý do "' + x.ten + '": ghi thêm vào ô bên trên'; return; }
      if (x.toiDa && GIA > x.toiDa) { $('udBao').textContent = 'Lý do "' + x.ten + '" chỉ cấp mã tới ' + k(x.toiDa); return; }
      window.hai(b, 'Bấm lần nữa để lấy mã ' + k(GIA), function () {
        b.disabled = true;
        A.nv('layMa', x.id ? { cn: CN, gia: GIA, lyId: x.id, ghi: ghi } : { cn: CN, gia: GIA, ly: x.ten + (ghi ? ' – ' + ghi : '') }).then(function (r) { KQ = r; GHI = ''; return taiMa(); }, function (er) { b.disabled = false; $('udBao').textContent = er.message; });
      });
    };
    [].forEach.call(document.querySelectorAll('#tabUuDai [data-tra]'), function (b) { b.onclick = function () {
      window.hai(b, 'Trả lại?', function () { A.nv('traMa', { ma: b.getAttribute('data-tra') }).then(function () { KQ = null; taiMa(); }, function (er) { alertNho(er.message); }); });
    }; });
  }
  function alertNho(t) { var p = document.createElement('p'); p.className = 'bao'; p.textContent = t; $('tabUuDai').insertBefore(p, $('tabUuDai').children[1] || null); setTimeout(function () { p.remove(); }, 6000); }
  function taiMa() { var lan = 0; return A.nho('udMa', {}, function (d) { D = d; if (GIA && !d.gia.some(function (g) { return g.gia === GIA; })) GIA = 0; if (SEG !== 'ma') return; veMa(); if (!lan++) window.scrollTo(0, 0); }).catch(function (er) { if (lan || SEG !== 'ma') return; khung(dau() + '<div class="the"><p class="bao">' + e(er.message) + '</p></div>'); ganDau(); }); }   // 05/12: hiện mã lần trước ngay

  // ---------- KM chờ ----------
  var KM = null, THEM = false;
  function veKm() {
    var h = dau() + '<div class="the"><h2>Tìm khách có khuyến mãi chờ' + window.hoi('Khách có sẵn khuyến mãi tại tiệm (review, voucher, bù lượt…). Tìm theo số điện thoại hoặc tên; áp dụng xong bấm Đã dùng. Khách mới được tặng thì bấm + Thêm khách.') + '</h2><input id="kmQ" type="search" placeholder="Tên hoặc vài số cuối điện thoại" value="' + e(Q) + '" autocomplete="off"><div class="hang2" style="margin-top:8px"><span class="cai" id="kmDem">' +
      (KM ? (Q ? KM.ds.length + ' kết quả' : KM.chua + ' khách còn khuyến mãi | hiện ' + KM.ds.length + ' mới nhất') : '') + '</span><button class="kn2" type="button" id="kmMoThem">+ Thêm khách</button></div></div>';
    if (THEM) h += formThem();
    h += '<div id="kmDs">' + dsKm() + '</div>';
    khung(h); ganDau();
    var o = $('kmQ'); o.oninput = function () { Q = o.value; clearTimeout(T); T = setTimeout(timKm, 350); };
    $('kmMoThem').onclick = function () { THEM = !THEM; veKm(); if (THEM) $('kmTen').focus(); };
    ganDs(); if (THEM) ganThem();
  }
  function dsKm() {
    if (!KM) return '<p class="cai">Đang tải…</p>';
    if (!KM.ds.length) return '<div class="the"><p class="cai">' + (Q ? 'Không tìm thấy khách này.' : 'Chưa có khách nào còn khuyến mãi.') + '</p></div>';
    return '<div class="the" style="padding:4px 16px">' + KM.ds.map(function (r) {
      return '<div style="padding:12px 0;border-top:1px solid var(--vien)" class="kmd">' +
        '<div class="hang2"><div style="min-width:0"><b style="font-weight:600;font-size:16px">' + e(r.ten || '(không tên)') + '</b><div class="cai" style="font-variant-numeric:tabular-nums">' + e(sdtDep(r.sdt)) + (r.moi ? ' | mới thêm' : '') + '</div></div>' +
        '<span class="tag" style="border-color:var(--vang);color:var(--vang);white-space:nowrap">' + e(r.dv) + ' | ' + e(giam(r)) + '</span></div>' +
        (r.ghi ? '<div style="font-size:13.5px;margin-top:4px;color:var(--kem)">' + e(r.ghi) + '</div>' : '') +
        '<div class="hang2" style="margin-top:8px;align-items:center">' + (r.dung
          ? '<span style="font-size:13.5px;color:var(--phu)">' + MFIC('tick') + 'Đã dùng ' + e(r.ngay) + (r.cn ? ' | ' + e(r.cn) : '') + (r.boi ? ' (' + e(r.boi) + ')' : '') + '</span><button class="kn2" type="button" data-bo="' + r.id + '">Bỏ đánh dấu</button>'
          : '<span style="font-size:13.5px;color:var(--xanh)">Chưa dùng, áp dụng được</span><button class="kn" type="button" data-dung="' + r.id + '">Đã dùng ở ' + e(CN) + '</button>') + '</div></div>';
    }).join('') + '</div>';
  }
  function ganDs() {
    [].forEach.call(document.querySelectorAll('#tabUuDai [data-dung]'), function (b) { b.onclick = function () {
      window.hai(b, 'Xác nhận khách dùng', function () { b.disabled = true; A.nv('kmDung', { id: +b.getAttribute('data-dung'), cn: CN }).then(capNhat, function (er) { b.disabled = false; alertNho(er.message); }); });
    }; });
    [].forEach.call(document.querySelectorAll('#tabUuDai [data-bo]'), function (b) { b.onclick = function () {
      window.hai(b, 'Bỏ dấu đã dùng?', function () { A.nv('kmBoDung', { id: +b.getAttribute('data-bo') }).then(capNhat, function (er) { alertNho(er.message); }); });
    }; });
  }
  function capNhat(r) { KM.ds = KM.ds.map(function (x) { return x.id === r.id ? r : x; }); KM.chua += r.dung ? -1 : 1; $('kmDs').innerHTML = dsKm(); ganDs(); }
  function formThem() {
    return '<div class="the" style="border-color:var(--vang)"><h2>Thêm khách có khuyến mãi</h2>' +
      '<input id="kmTen" placeholder="Tên khách" maxlength="60"><input id="kmSdt" placeholder="Số điện thoại (10 số)" inputmode="tel" maxlength="13" style="margin-top:8px">' +
      '<p class="cai" style="margin:10px 0 6px">Dịch vụ</p><div class="seg" style="grid-template-columns:repeat(3,1fr)">' + ['Photobooth', 'Self-booth', 'Bất kì'].map(function (x) { return '<button type="button" data-dv="' + x + '" class="' + (x === DV ? 'on' : '') + '">' + x + '</button>'; }).join('') + '</div>' +
      '<p class="cai" style="margin:10px 0 6px">Giảm</p><div class="seg" style="margin-bottom:8px"><button type="button" data-kieu="pt" class="' + (KIEU === 'pt' ? 'on' : '') + '">Theo %</button><button type="button" data-kieu="tien" class="' + (KIEU === 'tien' ? 'on' : '') + '">Số tiền</button></div>' +
      '<input id="kmGiam" inputmode="numeric" placeholder="' + (KIEU === 'pt' ? 'Ví dụ: 100 hoặc 50 (%)' : 'Ví dụ: 20000 (đồng)') + '">' +
      '<input id="kmGhi" placeholder="Ghi chú: ảnh lớn, 2 lượt chụp…" maxlength="120" style="margin-top:8px">' +
      '<button class="chinh" type="button" id="kmLuu">Lưu khách</button><div class="bao" id="kmBao"></div></div>';
  }
  function ganThem() {
    [].forEach.call(document.querySelectorAll('#tabUuDai [data-dv]'), function (b) { b.onclick = function () { DV = b.getAttribute('data-dv'); [].forEach.call(document.querySelectorAll('#tabUuDai [data-dv]'), function (x) { x.classList.toggle('on', x === b); }); }; });
    [].forEach.call(document.querySelectorAll('#tabUuDai [data-kieu]'), function (b) { b.onclick = function () { KIEU = b.getAttribute('data-kieu'); [].forEach.call(document.querySelectorAll('#tabUuDai [data-kieu]'), function (x) { x.classList.toggle('on', x === b); }); $('kmGiam').placeholder = KIEU === 'pt' ? 'Ví dụ: 100 hoặc 50 (%)' : 'Ví dụ: 20000 (đồng)'; }; });
    $('kmLuu').onclick = function () {
      var b = this, g = Number(String($('kmGiam').value).replace(/\D/g, '')) || 0, a = { ten: $('kmTen').value, sdt: $('kmSdt').value, dv: DV, ghi: $('kmGhi').value, pt: KIEU === 'pt' ? g : 0, tien: KIEU === 'tien' ? g : 0 };
      b.disabled = true; $('kmBao').textContent = '';
      A.nv('kmThem', a).then(function (r) { THEM = false; Q = r.sdt; KM = null; if (SEG === 'km') { veKm(); timKm(); } }, function (er) { b.disabled = false; $('kmBao').textContent = er.message; });
    };
  }
  function timKm() {
    return A.nv('kmTim', { q: Q }).then(function (d) { KM = d; if ($('kmDs')) { $('kmDs').innerHTML = dsKm(); ganDs(); $('kmDem').textContent = Q ? d.ds.length + ' kết quả' : d.chua + ' khách còn khuyến mãi | hiện ' + d.ds.length + ' mới nhất'; } },
      function (er) { if ($('kmDs')) $('kmDs').innerHTML = '<div class="the"><p class="bao">' + e(er.message) + '</p></div>'; });
  }

  function mo() {
    if (!A || !A.NV) return;
    if (!CN || dsCN().indexOf(CN) < 0) CN = (A.NV.dangCa && A.NV.dangCa.cn) || dsCN()[0] || 'CN1';
    if (SEG === 'ma') { if (D) veMa(); else veMa(); taiMa(); }
    else if (SEG === 'tt') veTt();
    else { veKm(); timKm(); }
  }
  window.UuDai = { gan: function (ctx) { if (A && A.NV && ctx.NV && A.NV.email !== ctx.NV.email) window.UuDai.dong(); A = ctx; }, mo: mo, dong: function () { if (window.MF_TRA_KQ) window.MF_TRA_KQ.quen(); if (SEG === 'tt') khung(''); }, chon: function (s) { SEG = s === 'km' || s === 'tt' ? s : 'ma'; KQ = null; } };   // 21/12 Hỏi đáp: nút Mở Mã giảm giá / Mở KM chờ
})();
