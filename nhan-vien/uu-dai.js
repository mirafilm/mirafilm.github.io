// Tab Ưu đãi (04/12): Mã giảm giá (cấp từ kho chung – quản lý tạo ở /booth/ › Mã ưu đãi) · KM chờ (khách có sẵn khuyến mãi tại tiệm). | 31/12: khuyến mãi chờ lấy mã theo số lượt
// Máy chủ: btNV udMa / udTao (quản lý) / layMa / traMa / udSuaLy (quản lý) / kmTim / kmLay / kmDung / kmBoDung / kmThem / kmGan / kmSua (quản lý).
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
    [].forEach.call(document.querySelectorAll('#tabUuDai [data-ud]'), function (b) { b.onclick = function () { SEG = b.getAttribute('data-ud'); KQ = null; if (SEG !== 'km') dongMo(); mo(); }; });
    [].forEach.call(document.querySelectorAll('#tabUuDai [data-cn]'), function (b) { b.onclick = function () { CN = b.getAttribute('data-cn'); HOI = null; if (MO) MO.cn0 = ''; ve(); }; });
  }
  var D = null, LAY = false, GUI = {}, LY = 0, GHI = '', HOI = null, SUA = null, BAO = '';   // HOI: máy chủ hỏi lại lý do; SUA: mã quản lý đang sửa lý do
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
    var xem = d.da.filter(function (x) { return x.nghi; });
    if (xem.length) h += '<div class="the" id="udXem" style="border-color:var(--vang)"><h2>Xem lại lý do (' + xem.length + ')' + window.hoi('Phần ghi thêm không khớp lý do nhân viên chọn. Sửa ở đây thì thống kê ở /booth đúng theo.') + '</h2>' + xem.slice(0, 2).map(function (x) {
      return '<div class="ud-xem"><div><b>' + e(x.ma) + '</b> <span class="cai">' + k(x.gia) + ' | ' + e(x.cn) + ' | ' + e(x.boi) + ' | ' + gio(x.luc) + '</span></div><div>' + e(lyChu(x.ly)) + '</div>' +
        '<div class="ud-2"><button type="button" class="kn" data-doi="' + e(x.ma) + '">Đổi thành ' + e(lyChu(x.nghi.ten)) + '</button><button type="button" class="kn2" data-dung-ly="' + e(x.ma) + '">Giữ nguyên</button></div></div>'; }).join('') + (xem.length > 2 ? '<p class="cai" style="margin:0">Xử lý xong thì hiện tiếp ' + (xem.length - 2) + ' mã.</p>' : '') + '</div>';
    if (KQ) h += '<div class="the" style="border-color:var(--vang);text-align:center"><p class="cai" style="margin:0">Mã ' + k(KQ.gia) + ' | đưa khách nhập ở màn thanh toán máy booth</p>' +
      '<div class="dong-ho" style="letter-spacing:6px;font-size:44px" id="udMaMoi">' + e(KQ.ma) + '</div>' +
      '<p class="cai" style="margin:0 0 10px">Dùng 1 lần' + (KQ.het ? ' | hết hạn ' + e(KQ.het.split('-').reverse().join('/')) : '') + ' | còn ' + KQ.con + ' mã ' + k(KQ.gia) + '</p>' +
      '<button class="phu" type="button" id="udChep">Chép mã</button></div>';
    h += '<div class="the"><div class="hang2"><h2>Mệnh giá' + window.hoi('Chọn mệnh giá mã cần cấp cho khách. Số “còn” là mã chưa ai lấy. Sắp hết thì app tự báo quản lý tạo thêm.') + '</h2>' + (A.NV.ql && !(A.NV.chiXem || A.NV.admin) ? '<button type="button" class="kn2" id="udTao" aria-expanded="' + TAO + '">' + (TAO ? 'Đóng' : '+ Tạo mã') + '</button>' : '') + '</div>' + (A.NV.ql && TAO ? formTao() : '') + (TAO_XONG ? '<p class="ok-nho" role="status">' + e(TAO_XONG) + '</p>' : '');
    if (!d.gia.some(function (g) { return g.con; })) h += '<p class="bao">Kho hết mã. ' + (A.NV.ql ? 'Bấm Tạo mã để thêm.' : 'Báo quản lý tạo thêm.') + '</p>';
    h += '<div class="luoi" style="grid-template-columns:repeat(auto-fit,minmax(88px,1fr))">' + d.gia.map(function (g) {
      var it = g.con <= (g.nguong != null ? g.nguong : d.nguong);
      return '<button type="button" class="kn2" data-gia="' + g.gia + '"' + (g.con ? '' : ' disabled') + ' style="padding:12px 6px;font-size:17px;font-weight:600;' + (g.gia === GIA ? 'border-color:var(--vang);color:var(--vang)' : '') + '">' + k(g.gia) +
        '<div style="font-size:12px;font-weight:400;margin-top:3px;color:' + (it ? 'var(--cam)' : 'var(--phu)') + '">' + (g.con ? 'còn ' + g.con : 'hết mã') + '</div></button>';
    }).join('') + '</div>';
    // 30/12 (Hào): không chọn sẵn lý do nào, mỗi lý do có 1 dòng giải thích. Trước đây "Máy lỗi" chọn sẵn nên hay bị ghi nhầm
    var L = lyDs(), l = L.filter(function (x) { return x.id === LY; })[0], laKm = l && laKMC(l);
    h += '</div><div class="the"><h2>Lý do cấp mã' + window.hoi('Bắt buộc. Quản lý soát mã cấp ra theo lý do. Lấy nhầm thì bấm Trả lại trong 30 phút.') + '</h2>' + chonLy(L, LY, 'udLyDs', 'data-ly') +
      (laKm ? '<p class="cai" style="margin:12px 0 0">Tìm khách rồi bấm Sử dụng để lấy mã. App tự ghi lý do và trừ lượt.</p><button class="chinh" type="button" id="udSangKm">Mở Khuyến mãi chờ</button>'
        : (l ? '<input id="udLyGhi" aria-label="Ghi thêm" placeholder="' + (l.ghi ? 'Bắt buộc: tên khách, vì sao tặng…' : 'Tên khách, phòng, lỗi gì…') + '" style="margin-top:8px" maxlength="90">' : '') +
          (HOI ? '<div class="ud-hoi" role="alert"><p>' + (HOI.hoi === 'ly' ? 'Bạn ghi “' + e(GHI.trim()) + '” thì lý do đúng là <b>' + e(lyChu(HOI.ten)) + '</b>.' : '<b>' + e(HOI.ten) + '</b> đang có trong Khuyến mãi chờ. Lấy mã ở đó thì app tự trừ lượt.') + '</p><div class="ud-2"><button type="button" class="kn" id="udDoi">' + (HOI.hoi === 'ly' ? 'Đổi rồi lấy mã' : 'Mở khách này') + '</button><button type="button" class="kn2" id="udGiu">' + (HOI.hoi === 'ly' ? 'Giữ ' + e(lyChu(l && l.ten)) : 'Không phải khách đó') + '</button></div></div>'
            : '<button class="chinh" type="button" id="udLay"' + (GIA && l ? '' : ' disabled') + '>' + (!GIA ? 'Chọn mệnh giá ở trên' : !l ? 'Chọn lý do' : 'Lấy mã ' + k(GIA) + ' cho ' + e(CN)) + '</button>')) + '<div class="bao" id="udBao" role="alert">' + e(BAO) + '</div></div>';
    h += '<div class="the"><div class="hang2"><h2>Mã ' + (A.NV.ql ? 'đã cấp' : 'mình đã lấy') + ' (7 ngày)</h2></div>';
    if (!d.da.length) h += '<p class="cai">Chưa có.</p>';
    else h += d.da.map(function (r) {
      var dung = r.tt === 'Đã dùng';
      return '<div class="kh ud-ma"><div class="ud-so">' + e(r.ma) + '<div class="cai">' + k(r.gia) + ' | ' + e(r.cn) + '</div></div>' +
        '<div style="min-width:0;font-size:13.5px;line-height:1.4"><div style="overflow:hidden;text-overflow:ellipsis">' + e(lyChu(r.ly)) + '</div><div class="cai">' + gio(r.luc) + (A.NV.ql ? ' | ' + e(r.boi) : '') + ' | ' +
        (dung ? '<span class="cum" style="color:var(--xanh)">đã dùng' + (r.phong || r.may ? ' ở ' + e(r.phong || r.may) : '') + '</span>' : '<span class="cum">chưa dùng</span>') + '</div>' + (r.lyCu ? '<div class="cai">Đã sửa. Trước là: ' + e(lyChu(r.lyCu)) + '</div>' : '') + '</div>' +
        '<div class="ud-nut">' + (!dung && (r.cuaToi || A.NV.ql) ? '<button class="kn2" type="button" data-tra="' + e(r.ma) + '">Trả lại</button>' : '') + (r.sua ? '<button class="kn2" type="button" data-sua="' + e(r.ma) + '" aria-expanded="' + !!(SUA && SUA.ma === r.ma) + '">Sửa lý do</button>' : '') + '</div>' +
        (SUA && SUA.ma === r.ma ? '<div class="ud-sua">' + chonLy(L, SUA.ly, 'suaLyDs', 'data-sly') + '<input id="suaGhi" aria-label="Ghi thêm" maxlength="90" placeholder="Ghi thêm" value="' + e(SUA.ghi) + '" style="margin-top:8px"><div class="bao" id="suaBao" role="alert"></div><div class="ud-2"><button type="button" class="kn" id="suaLuu">Lưu lý do</button><button type="button" class="kn2" id="suaHuy">Huỷ</button></div></div>' : '') + '</div>';
    }).join('');
    h += '</div>';
    khung(h); ganDau();
    [].forEach.call(document.querySelectorAll('#tabUuDai [data-gia]'), function (b) { b.onclick = function () { GIA = +b.getAttribute('data-gia'); KQ = HOI = null; BAO = ''; veMa(); }; });
    ganTao();
    if ($('udChep')) $('udChep').onclick = function () { try { navigator.clipboard.writeText(KQ.ma); $('udChep').textContent = 'Đã chép'; } catch (x) { } };
    moi('[data-ly]', function (b) { b.onclick = function () { LY = +b.getAttribute('data-ly'); HOI = null; BAO = ''; veMa(); var o = $('udLyGhi'); if (o) o.focus(); }; });
    if ($('udLyGhi')) { $('udLyGhi').value = GHI; $('udLyGhi').oninput = function () { GHI = this.value; if (HOI) { HOI = null; veMa(); var o = $('udLyGhi'); o.focus(); o.setSelectionRange(o.value.length, o.value.length); } }; }
    if ($('udSangKm')) $('udSangKm').onclick = function () { SEG = 'km'; Q = ''; KM = MO = null; mo(); };
    // đang gửi thì khoá cả ô chọn: tab vẽ lại cũng không lấy thêm mã được, câu hỏi lại luôn đúng với lần vừa gửi
    if (LAY) moi('[data-gia],#tabUuDai [data-ly],#tabUuDai [data-cn],#udLay,#udLyGhi,#udDoi,#udGiu', function (x) { x.disabled = true; });
    var lay = function (hoi) {
      if (LAY) return; if (!l) { HOI = null; veMa(); return; }   // lý do vừa bật ở /booth, máy này chưa tải
      var ghi = GHI.trim(), cn = CN; BAO = ''; LAY = true; veMa();
      return A.nv('layMa', l.id ? { cn: CN, gia: GIA, lyId: l.id, ghi: ghi, hoi: hoi } : { cn: CN, gia: GIA, ly: l.ten + (ghi ? ' – ' + ghi : '') }).then(function (r) {
        LAY = false; if (r.hoi) { HOI = cn === CN ? r : null; if (SEG === 'ma') veMa(); return; }
        KQ = r; GHI = ''; LY = 0; HOI = null; return taiMa();
      }, function (er) { LAY = false; HOI = null; BAO = er.message; if (SEG === 'ma') veMa(); taiMa(); });
    };
    if ($('udLay')) $('udLay').onclick = function () {
      var b = this, ghi = GHI.trim();
      if (l.ghi && ghi.length < 2) { $('udBao').textContent = 'Lý do "' + lyChu(l.ten) + '": ghi thêm vào ô bên trên'; return; }
      if (l.toiDa && GIA > l.toiDa) { $('udBao').textContent = 'Lý do "' + lyChu(l.ten) + '" chỉ cấp mã tới ' + k(l.toiDa); return; }
      window.hai(b, 'Bấm lần nữa để lấy mã ' + k(GIA), function () { lay(1); });
    };
    if ($('udDoi')) $('udDoi').onclick = function () {
      if (HOI.hoi === 'km') { Q = HOI.q; HOI = KM = MO = null; SEG = 'km'; mo(); return; }
      LY = HOI.lyId; l = L.filter(function (x) { return x.id === LY; })[0]; lay(0);
    };
    if ($('udGiu')) $('udGiu').onclick = function () { lay(0); };
    var tachGhi = function (ly) { var i = String(ly).indexOf(' – '); return i < 0 ? '' : ly.slice(i + 3); }, maCua = function (m) { return d.da.filter(function (x) { return x.ma === m; })[0]; };
    var suaLy = function (b, a, loi) { b.disabled = true; A.nv('udSuaLy', a).then(function (r) { SUA = null; return taiMa().then(function () { alertNho(a.dung ? 'Đã giữ lý do cũ.' : 'Đã sửa lý do mã ' + r.ma + '.' + (r.tich ? ' Lượt này đã tích cho khách thân thiết số cuối ' + r.tich + ', app không tự trừ.' : ''), 1); }); }, function (er) { b.disabled = false; loi(er.message); }); };
    moi('[data-doi]', function (b) { b.onclick = function () { var x = maCua(b.getAttribute('data-doi')); suaLy(b, { ma: x.ma, lyId: x.nghi.id, ghi: tachGhi(x.ly) }, alertNho); }; });
    moi('[data-dung-ly]', function (b) { b.onclick = function () { suaLy(b, { ma: b.getAttribute('data-dung-ly'), dung: 1 }, alertNho); }; });
    moi('[data-sua]', function (b) { b.onclick = function () { var x = maCua(b.getAttribute('data-sua')); SUA = SUA && SUA.ma === x.ma ? null : { ma: x.ma, ly: x.lyId, ghi: tachGhi(x.ly) }; veMa(); }; });
    moi('[data-sly]', function (b) { b.onclick = function () { SUA.ly = +b.getAttribute('data-sly'); veMa(); }; });
    if ($('suaGhi')) { $('suaGhi').oninput = function () { SUA.ghi = this.value; }; $('suaHuy').onclick = function () { SUA = null; veMa(); }; $('suaLuu').onclick = function () { suaLy(this, { ma: SUA.ma, lyId: SUA.ly, ghi: SUA.ghi }, function (t) { $('suaBao').textContent = t; }); }; }
    [].forEach.call(document.querySelectorAll('#tabUuDai [data-tra]'), function (b) { b.onclick = function () {
      window.hai(b, 'Trả lại?', function () { A.nv('traMa', { ma: b.getAttribute('data-tra') }).then(function () { KQ = null; var ma = b.getAttribute('data-tra'); Object.keys(XONG).forEach(function (i) { XONG[i] = XONG[i].filter(function (m) { return m.ma !== ma; }); }); taiMa(); }, function (er) { alertNho(er.message); }); });
    }; });
  }
  function moi(o, f) { [].forEach.call(document.querySelectorAll('#tabUuDai ' + o), f); }
  function gio(l) { l = String(l || ''); return e(l.slice(11, 16) + ' ' + l.slice(8, 10) + '/' + l.slice(5, 7)); }
  function chonLy(L, dang, id, thuoc) {   // danh sách lý do bấm chọn, dùng chung: lấy mã, sửa lý do, thêm khách
    return '<div class="ud-ly" id="' + id + '" role="radiogroup" aria-label="Lý do">' + L.map(function (x) { var on = x.id === dang; return '<button type="button" role="radio" aria-checked="' + on + '" class="' + (on ? 'on' : '') + '" ' + thuoc + '="' + x.id + '"><b>' + e(lyChu(x.ten)) + (x.toiDa ? ' (tới ' + k(x.toiDa) + ')' : '') + '</b>' + (x.mo ? '<span>' + e(x.mo) + '</span>' : '') + '</button>'; }).join('') + '</div>';
  }
  function alertNho(t, ok) { var p = document.createElement('p'); p.className = 'bao' + (ok ? ' ok' : ''); p.setAttribute('role', 'status'); p.textContent = t; $('tabUuDai').insertBefore(p, $('tabUuDai').children[1] || null); setTimeout(function () { p.remove(); }, 6000); }
  function taiMa() { var lan = 0; return A.nho('udMa', {}, function (d) { D = d; if (GIA && !d.gia.some(function (g) { return g.con && g.gia === GIA; })) GIA = 0; if (SEG !== 'ma') return; veMa(); if (!lan++) window.scrollTo(0, 0); }).catch(function (er) { if (lan || SEG !== 'ma') return; khung(dau() + '<div id="udLoi"></div>'); ganDau(); window.loiTai($('udLoi'), er, taiMa); }); }   // 05/12: hiện mã lần trước ngay

  // ---------- KM chờ ----------
  var KM = null, THEM = false, MO = null, LUOT_MOI = 1, LY_MOI = 0;   // MO: khách đang mở để dùng { id, n, gia, luot, noi, boQua, bao, sua }
  var XONG = {}, TREO = {}, NHAC = {}, SO_GHI = 0, SO_TAI = 0, LUOT_DOI = 'Mạng vừa rớt và số lượt của khách vừa đổi. Xem số lượt còn ở trên. Nếu chưa đúng thì đóng khách này, mở lại rồi bấm';   // TREO: những lần bấm bị rớt mạng, chưa biết máy chủ ghi chưa (xem doiChieu)
    // XONG: mã vừa lấy của từng khách, giữ ngoài thẻ để đóng lại, rời tab vẫn còn mà đưa khách. SO_GHI: đếm lần bấm, biết danh sách tải về có cũ hơn lần bấm không
  function dongMo() { var c = MO && MO.cn0; MO = null; if (c) CN = c; return c; }   // trừ ở quầy CN2 xong thì về lại chi nhánh đang làm
  function veKm() {
    var h = dau() + '<div class="the"><h2>Tìm khách có khuyến mãi chờ' + window.hoi('Khách có sẵn khuyến mãi tại tiệm (review, voucher, bù lượt…). Tìm theo số điện thoại hoặc tên rồi bấm Sử dụng để lấy mã, app tự trừ lượt. Khách có nhiều lượt thì dùng hết trong 1 lần đến. Khách mới được tặng thì bấm + Thêm khách.') + '</h2><input id="kmQ" type="search" placeholder="Tên hoặc vài số cuối điện thoại" value="' + e(Q) + '" autocomplete="off"><div class="hang2" style="margin-top:8px"><span class="cai" id="kmDem">' +
      (KM ? (Q ? KM.ds.length + ' kết quả' : KM.chua + ' khách còn khuyến mãi | hiện ' + KM.ds.length + ' mới nhất') : '') + '</span><button class="kn2" type="button" id="kmMoThem">+ Thêm khách</button></div></div>';
    if (THEM) h += formThem();
    h += '<div id="kmDs">' + dsKm() + '</div>';
    khung(h); ganDau();
    var o = $('kmQ'); o.oninput = function () { Q = o.value; clearTimeout(T); T = setTimeout(timKm, 350); if (MO) { var h = dongMo(); if (h) { ve(); $('kmQ').focus(); } else veDs(); } };
    $('kmMoThem').onclick = function () {
      if (THEM || D) { THEM = !THEM; LUOT_MOI = 1; LY_MOI = 0; veKm(); if (THEM) $('kmTen').focus(); return; }
      var b = this; b.disabled = true; A.nho('udMa', {}, function (d) { var dau = !D; D = d; if (dau && SEG === 'km') { THEM = true; veKm(); $('kmTen').focus(); } }).catch(function (er) { b.disabled = false; alertNho(er.message); });   // cần danh sách lý do
    };
    ganDs(); if (THEM) ganThem();
  }
  function dsKm() {
    if (!KM) return '<p class="cai">Đang tải…</p>';
    if (!KM.ds.length) return '<div class="the"><p class="cai">' + (Q ? 'Không tìm thấy khách này.' : 'Chưa có khách nào còn khuyến mãi.') + '</p></div>';
    return '<div class="the" style="padding:4px 16px">' + KM.ds.map(function (r) {
      return '<div style="padding:12px 0;border-top:1px solid var(--vien)" class="kmd">' +
        '<div class="hang2"><div style="min-width:0"><b style="font-weight:600;font-size:16px">' + e(r.ten || '(không tên)') + '</b><div class="cai" style="font-variant-numeric:tabular-nums">' + e(sdtDep(r.sdt)) + (r.moi ? ' | mới thêm' : '') + '</div></div>' +
        '<span class="tag" style="border-color:var(--vang);color:var(--vang);white-space:nowrap">' + e(r.dv) + ' | ' + e(giam(r)) + '</span></div>' +
        (r.ghi ? '<div style="font-size:13.5px;margin-top:4px;color:var(--kem);overflow-wrap:anywhere">' + e(r.ghi) + '</div>' : '') +
        '<div class="hang2" style="margin-top:8px;align-items:center">' + (r.dung
          ? '<span style="font-size:13.5px;color:var(--phu)">' + MFIC('tick') + 'Đã dùng ' + (r.luot > 1 ? r.da + '/' + r.luot + ' lượt, ' : '') + e(r.ngay) + (r.cn ? ' | ' + e(r.cn) : '') + (r.boi ? ' (' + e(r.boi) + ')' : '') + '</span>' + '<span class="cum">' + (A.NV.ql || (MO && MO.id === r.id) ? '<button class="kn2" type="button" data-mo="' + r.id + '" aria-expanded="' + !!(MO && MO.id === r.id) + '">' + (MO && MO.id === r.id ? 'Đóng' : 'Sửa lượt') + '</button> ' : '') + (r.ma && r.ma.length && !(r.da < r.luot) && !r.tay ? '' : '<button class="kn2" type="button" data-bo="' + r.id + '">Bỏ đánh dấu</button>') + '</span>'
          : '<span style="font-size:13.5px;color:var(--xanh)">' + (r.luot ? 'Còn ' + r.con + '/' + r.luot + ' lượt' : 'Chưa dùng') + '</span><button class="' + (MO && MO.id === r.id ? 'kn2' : 'kn') + '" type="button" data-mo="' + r.id + '" aria-expanded="' + !!(MO && MO.id === r.id) + '">' + (MO && MO.id === r.id ? 'Đóng' : 'Sử dụng') + '</button>') + '</div>' + (MO && MO.id === r.id ? oDung(r) : khoiMa(r)) + '</div>';
    }).join('') + '</div>';
  }
  // 30/12 (Hào): dùng khuyến mãi = lấy mã ngay tại đây, theo mệnh giá và số lượt còn của khách. App tự ghi lý do, tự trừ lượt
  function lyTang(giu) { return lyDs().filter(function (x) { return x.id === giu || !laKMC(x); }); }
  function laKMC(x) { return x.km != null ? !!x.km : /^KM chờ/.test(x.ten); }   // máy chủ báo lý do nào là “KM chờ”, nên đổi tên ở /booth vẫn đúng   // vì sao khách được tặng: "KM chờ" không phải là lý do
  function tangGiam(ten, v, max, nhan) { return '<div class="ud-tg"><span>' + nhan + '</span><div><button type="button" class="kn2" data-tg="' + ten + '" data-b="-1" aria-label="Bớt"' + (v <= 1 ? ' disabled' : '') + '>−</button><b aria-live="polite">' + v + '</b><button type="button" class="kn2" data-tg="' + ten + '" data-b="1" aria-label="Thêm"' + (v >= max ? ' disabled' : '') + '>+</button></div></div>'; }
  function tran(r) { return A.NV.ql ? 50 : r.goiY || 1; }   // khách cũ chưa ghi số lượt: nhân viên theo số trong ghi chú, quản lý đặt được cao hơn
  function conCua(r) { return r.luot ? r.con : Math.max(0, MO.luot - r.da); }
  function maMoi(r) { return r ? (XONG[r.id] || []).filter(function (m) { return r.ma.some(function (y) { return y.ma === m.ma && y.tt === 'Chưa dùng'; }); }) : []; }
  function khoiMa(r) {   // mã vừa lấy, đưa khách nhập ở máy. Mã đã trả lại hoặc đã dùng thì thôi
    var x = maMoi(r);
    return x.length ? '<div class="ud-xong' + (r.dung ? ' het' : '') + '"><p class="cai">Đưa khách nhập ở màn Thanh toán của máy chụp. Mỗi mã 1 lượt.</p>' + x.map(function (m) { return '<div class="ud-tg"><span class="ud-to">' + e(m.ma) + '</span><div><span class="cai">' + k(m.gia) + '</span><button type="button" class="kn2" data-chep="' + e(m.ma) + '">Chép mã</button></div></div>'; }).join('') + '<button type="button" class="kn2" data-xong="' + r.id + '">Đã đưa khách</button></div>' : '';
  }
  function oSua(r) { return A.NV.ql && MO.sua ? '<div class="ud-sua">' + tangGiam('sua', MO.sua.luot, 50, 'Số lượt được tặng') + (D ? chonLy(lyTang(MO.sua.ly), MO.sua.ly, 'kmSuaLy', 'data-kly') : '') + '<button type="button" class="kn" id="kmSuaLuu" style="margin-top:10px">Lưu</button></div>' : ''; }
  function oDung(r) {
    var h = '<div class="ud-dung">' + khoiMa(r);
    if (r.dung) return h + oSua(r) + '<div class="bao" id="kmDBao" role="alert">' + e(MO.bao) + '</div></div>';
    if (MO.sua) h += '';
    else if (!r.luot && A.NV.ql) h += tangGiam('luot', MO.luot, tran(r), 'Số lượt được tặng') + '<p class="cai">' + (r.goiY ? 'Theo ghi chú: ' + r.goiY + ' lượt. Xem lại rồi bấm tiếp.' : 'Ghi chú không ghi số lượt.') + '</p>';
    else if (!r.luot) h += '<p class="cai">' + (r.goiY ? 'Theo ghi chú: ' + r.goiY + ' lượt. Không đúng thì nhờ quản lý sửa.' : 'Ghi chú không ghi số lượt nên tính 1 lượt. Nhiều hơn thì nhờ quản lý sửa.') + '</p>';
    if (r.cu.length && !MO.boQua) return h + '<div class="ud-hoi"><p>Đã có <b>' + r.cu.length + ' mã</b> ghi tên ' + e(r.ten) + ' mà chưa trừ lượt:</p><p class="cai">' + r.cu.map(function (m) { return '<span class="cum">' + e(m.ma) + ' (' + k(m.gia) + ', ' + gio(m.luc) + ', ' + e(m.boi) + ')</span>'; }).join('<br>') + '</p><div class="ud-2"><button type="button" class="kn" id="kmGan"' + (Math.min(r.cu.length, conCua(r)) ? '' : ' disabled') + '>Đúng, trừ ' + Math.min(r.cu.length, conCua(r)) + ' lượt</button><button type="button" class="kn2" id="kmKhac">Của khách khác</button></div></div><div class="bao" id="kmDBao" role="alert">' + e(MO.bao) + '</div></div>';
    if (r.dv === 'Self-booth' && CN !== 'CN2') return h + '<p class="cai">Khuyến mãi này chỉ dùng ở quầy self-booth CN2.</p></div>';
    var con = conCua(r), sb = noi(r) === 'sb', gia = !sb && D ? giaCua(r) : [], g0 = gia.filter(function (g) { return g.con && g.gia === MO.gia; })[0];
    if (!sb) { if (D && !g0) MO.gia = 0; if (g0) con = Math.min(con, g0.con); }
    if (MO.n > con) MO.n = Math.max(1, con);
    if (r.dv === 'Bất kì') h += coSB() ? '<div class="seg" style="margin-top:10px"><button type="button" data-noi="pb" class="' + (sb ? '' : 'on') + '">Máy chụp</button><button type="button" data-noi="sb" class="' + (sb ? 'on' : '') + '">Quầy self-booth' + (CN === 'CN2' ? '' : ' CN2') + '</button></div>' : '<p class="cai" style="margin-top:10px">Khách muốn chụp self-booth thì qua quầy CN2.</p>';
    if (sb) h += '<p class="cai" style="margin-top:10px">Self-booth không cần mã. Ở app quầy: chọn gói, bấm Giảm giá, ' + (r.pt === 100 ? 'gõ Thực thu 0' : 'gõ số tiền khách trả') + ', ghi tên khách ở Ghi chú. Xong thì trừ lượt ở đây.</p>';
    else if (!D) h += '<p class="cai" style="margin-top:10px">Đang tải mệnh giá…</p>';
    else if (!gia.some(function (g) { return g.con; })) h += '<p class="bao">Kho hết mã hợp với mức giảm của khách. Báo quản lý tạo thêm.</p>';
    if (!sb && D && gia.length) h += '<p class="cai" style="margin:10px 0 6px">Mệnh giá' + (r.tien ? ' (khách được giảm ' + tien(r.tien) + ')' : r.pt && r.pt < 100 ? ' (khách được giảm ' + r.pt + '% giá phòng)' : '') + '</p><div class="luoi" style="grid-template-columns:repeat(auto-fit,minmax(72px,1fr))">' + gia.map(function (g) { return '<button type="button" class="kn2 ud-gia' + (g.gia === MO.gia ? ' on' : '') + '" data-kg="' + g.gia + '"' + (g.con ? '' : ' disabled') + ' aria-pressed="' + (g.gia === MO.gia) + '">' + k(g.gia) + '<span>' + (g.con ? 'còn ' + g.con : 'hết mã') + '</span></button>'; }).join('') + '</div>';
    if (con > 1) h += tangGiam('n', MO.n, con, sb ? 'Khách dùng mấy lượt?' : 'Lấy mấy mã?');
    h += '<button type="button" class="chinh" id="kmLay"' + (sb || MO.gia ? '' : ' disabled') + '>' + (sb ? 'Trừ ' + MO.n + ' lượt ở quầy ' + e(CN) : MO.gia ? 'Lấy ' + MO.n + ' mã ' + k(MO.gia) + ' cho ' + e(CN) : 'Chọn mệnh giá') + '</button><div class="bao" id="kmDBao" role="alert">' + e(MO.bao) + '</div>' + (sb ? '' : '<p class="cai">Lý do tự ghi: ' + e(lyChu(r.ly)) + '</p>');
    if (r.ma.length && !khoiMa(r)) h += '<p class="cai">Mã đã lấy: ' + r.ma.map(function (m) { return '<span class="cum">' + e(m.ma) + ' (' + k(m.gia) + ', ' + (m.tt === 'Đã dùng' ? 'đã dùng' : 'chưa dùng') + ')</span>'; }).join(', ') + '. Lấy nhầm thì trả lại ở mục Mã giảm giá.</p>';
    if (r.tay) h += '<button type="button" class="kn2" data-bo="' + r.id + '" style="margin-top:8px">Bỏ lần trừ lượt gần nhất ở quầy</button>';
    h += '<div class="ud-2"><button type="button" class="kn2" id="kmXong">Không dùng nữa</button>' + (A.NV.ql ? '<button type="button" class="kn2" id="kmSua" aria-expanded="' + !!MO.sua + '">Sửa số lượt, lý do</button>' : '') + '</div>';
    h += oSua(r);
    return h + '</div>';
  }
  function giaCua(r) { return D.gia.filter(function (g) { return !r.tranGia || g.gia <= r.tranGia; }); }   // mệnh giá không vượt mức khách được giảm (máy chủ tính, quản lý không bị chặn)
  function coSB() { return (A.NV.ql ? (A.NV.qlCN || []).concat(A.NV.cn || []) : dsCN()).indexOf('CN2') >= 0; }   // quản lý không phụ trách CN2 thì máy chủ không cho trừ lượt ở đó
  function noi(r) { return r.dv === 'Self-booth' ? 'sb' : r.dv === 'Photobooth' || CN !== 'CN2' ? 'pb' : MO.noi; }
  function khach(id) { return KM && KM.ds.filter(function (x) { return x.id === id; })[0]; }
  function veDs() { if ($('kmDs')) { $('kmDs').innerHTML = dsKm(); ganDs(); } }
  function ganDs() {
    moi('[data-mo]', function (b) { b.onclick = function () {
      var r = khach(+b.getAttribute('data-mo')), doi = ''; if (MO && MO.id === r.id) { if (dongMo()) { ve(); return; } }
      else { doi = dongMo(); var nhac = Date.now() - (NHAC[r.id] || 0) < 18e5; MO = { bao: nhac ? LUOT_DOI : '', khoa: nhac, id: r.id, n: 1, luot: r.goiY || 1, noi: 'pb', gia: D && r.tien && D.gia.some(function (g) { return g.con && g.gia === r.tien; }) ? r.tien : 0, sua: r.dung ? { luot: r.luot || Math.max(1, r.da), cu: r.luot || Math.max(1, r.da), ly: r.lyId } : null }; delete NHAC[r.id]; A.nho('udMa', {}, function (d) { var cu = D && JSON.stringify(D.gia); D = d; if (SEG === 'km' && cu !== JSON.stringify(d.gia)) veDs(); }).catch(function (er) { if ($('kmDBao')) $('kmDBao').textContent = er.message; }); if (doi) { ve(); return; } }   // mỗi lần mở khách đều xem lại kho: quản lý có thể vừa tạo thêm mã
      veDs();
    }; });
    moi('[data-bo]', function (b) { var id = +b.getAttribute('data-bo'); b.disabled = !!(GUI[id] || (MO && MO.id === id && MO.khoa)); b.onclick = function () { window.hai(b, 'Bỏ dấu đã dùng?', function () { var x = khach(id); guiKm(id, 'kmBoDung', { id: id, dung: x.dung }, capNhat); }); }; });
    moi('[data-xong]', function (b) { b.onclick = function () { var id = +b.getAttribute('data-xong'), x = khach(id); delete XONG[id]; if (x && x.dung && MO && MO.id === id) dongMo(); veDs(); }; });
    moi('[data-chep]', function (b) { b.onclick = function () { try { navigator.clipboard.writeText(b.getAttribute('data-chep')); b.textContent = 'Đã chép'; } catch (x) { } }; });
    if (!MO || !KM) return;
    var r = khach(MO.id); if (!r) return;
    moi('#kmDs [data-tg]', function (b) { b.onclick = function () { var t = b.getAttribute('data-tg'), c = +b.getAttribute('data-b'); if (t === 'sua') MO.sua.luot = Math.max(1, Math.min(50, MO.sua.luot + c)); else MO[t] = Math.max(1, MO[t] + c); veDs(); }; });
    moi('[data-kg]', function (b) { b.onclick = function () { MO.gia = +b.getAttribute('data-kg'); veDs(); }; });
    moi('[data-noi]', function (b) { b.onclick = function () { MO.noi = b.getAttribute('data-noi'); var c = MO.noi === 'sb' ? 'CN2' : MO.cn0 || CN; if (c !== CN) { MO.cn0 = MO.noi === 'sb' ? CN : ''; CN = c; ve(); return; } veDs(); }; });   // self-booth chỉ có ở CN2: bấm là đổi luôn chi nhánh, đổi ý thì về chi nhánh cũ
    moi('[data-kly]', function (b) { b.onclick = function () { MO.sua.ly = +b.getAttribute('data-kly'); veDs(); }; });
    // 1 khách chỉ gửi 1 lần một lúc: vẽ lại, đóng mở lại cũng không bấm chồng được khi mạng chậm
    if (GUI[r.id] || MO.khoa) moi('.ud-dung button:not([data-chep]):not([data-xong])', function (b) { b.disabled = true; });
    var gui = function (lenh, a, f) { guiKm(r.id, lenh, a, f); }, L = function (a) { if (!r.luot) a.luot = MO.luot; a.id = r.id; a.cn = CN; return a; };
    var giu = function (x) { var c = ''; if (MO && MO.id === r.id) { MO.n = 1; MO.sua = null; if (MO.cn0) { c = CN = MO.cn0; MO.cn0 = ''; MO.noi = 'pb'; } } capNhat(x); if (c && SEG === 'km') ve(); };
    if ($('kmLay')) $('kmLay').onclick = function () { var b = this, sb = noi(r) === 'sb';
      window.hai(b, sb ? 'Bấm lần nữa để trừ ' + MO.n + ' lượt' : 'Bấm lần nữa để lấy ' + MO.n + ' mã ' + k(MO.gia), function () {
        if (sb) { gui('kmDung', L({ n: MO.n }), giu); return; }
        var gia = MO.gia; gui('kmLay', L({ gia: gia, n: MO.n }), function (x) { D.gia.forEach(function (g) { if (g.gia === gia) g.con = x.con; }); XONG[r.id] = x.ds.concat(XONG[r.id] || []); giu(x.km); if (SEG === 'km' && !khach(r.id)) alertNho('Đã lấy ' + x.ds.length + ' mã cho ' + (r.ten || 'khách') + '. Xem ở mục Mã giảm giá.', 1); }); }); };
    if ($('kmGan')) $('kmGan').onclick = function () { gui('kmGan', L({ ds: r.cu.slice(0, conCua(r)).map(function (m) { return m.ma; }) }), giu); };
    if ($('kmKhac')) $('kmKhac').onclick = function () { MO.boQua = true; veDs(); };
    if ($('kmXong')) $('kmXong').onclick = function () { var b = this; window.hai(b, 'Đánh dấu Đã dùng?', function () { gui('kmDung', { id: r.id, cn: CN }, giu); }); };
    if ($('kmSua')) $('kmSua').onclick = function () { MO.sua = MO.sua ? null : { luot: r.luot || MO.luot, ly: r.lyId }; veDs(); };
    if ($('kmSuaLuu')) $('kmSuaLuu').onclick = function () { gui('kmSua', { id: r.id, luot: r.dung && MO.sua.luot === MO.sua.cu ? 0 : MO.sua.luot, lyId: MO.sua.ly }, function (x) { if (MO && MO.id === r.id) { MO.n = 1; MO.sua = null; } capNhat(x); }); };   // chỉ sửa, chưa trừ lượt: giữ nguyên Quầy self-booth đang chọn
  }
  // 01/01: gửi kèm số lượt đã dùng mà app đang thấy, máy chủ thấy khác thì không trừ. Rớt mạng mà máy chủ đã ghi rồi thì bấm lại không mất thêm lượt
  // 02/01: mỗi lần lấy mã có số riêng (lan), máy chủ ghi số đó vào mã. Rớt mạng thì nhìn số mà biết đúng mã của lần mình bấm, không nhận nhầm mã của tab khác
  function guiKm(id, lenh, a, f) {
    if (GUI[id]) return; var cu = khach(id), lan = '', ai = A.NV.email, khacNguoi = function () { return !A.NV || A.NV.email !== ai; };   // người khác đăng nhập thì bỏ câu trả lời của người trước
    if (MO && MO.id === id) MO.bao = '';
    a.da = cu.da; if (lenh === 'kmLay') lan = a.lan = soLan(); GUI[id] = 1; SO_GHI++; veDs();
    A.nv(lenh, a).then(function (x) { if (khacNguoi()) return; delete GUI[id]; SO_GHI++;
      // máy chủ nhận lệnh có kèm số lượt đang thấy thì số lượt mới là đúng, chỉ còn ngóng mã của lần rớt trước. Lệnh sửa, gắn mã thì không xét số lượt nên vẫn phải đối chiếu
      if (/^km(Lay|Dung|BoDung)$/.test(lenh)) TREO[id] = (TREO[id] || []).filter(function (l) { l.luc = 0; return l.lan; }); else if (TREO[id]) TREO[id].forEach(function (l) { l.da += lenh === 'kmGan' ? a.ds.length : 0; l.dung = x.dung; });
      f(x);
      if (lenh === 'kmLay' && MO && MO.id === id && MO.bao) { MO.bao = daLay(maMoi(khach(id)).length, cu); veDs(); }   // có cả mã của lần rớt trước: báo đủ số mã đang hiện
    }, function (er) {
      if (khacNguoi()) return;
      // không biết máy chủ đã ghi chưa: mất kết nối, cổng mạng trả trang lỗi, trả lời đứt giữa chừng. Còn lại là máy chủ từ chối, chắc chắn chưa ghi
      var mang = er.name !== 'Error' || /Mất kết nối|Lỗi máy chủ/.test(er.message), t = er.name === 'Error' ? er.message : 'Mất kết nối. Kiểm tra mạng rồi thử lại', dau = { lan: lan, da: cu.da, dung: cu.dung, luc: Date.now() };
      if (mang) (TREO[id] = TREO[id] || []).push(dau);
      var xong = function (moi) {   // moi: khách vừa tải lại. Tải lại cũng rớt thì xét theo dữ liệu đang có trên màn, vì danh sách có thể vừa tải xen vào
        var mo = MO && MO.id === id, san = mo ? MO.bao : '', r = moi || khach(id), co = (XONG[id] || []).length, doi = r && doiChieu(r), n = r && lan ? r.ma.filter(function (m) { return m.lan === lan; }).length : 0, truoc = (XONG[id] || []).length - co, khoa = doi;
        if (doi) t = LUOT_DOI;
        else if (n) t = daLay(n, cu);
        else if (mang && truoc > 0) { khoa = 1; t = 'Lần bấm trước đã lấy được ' + truoc + ' mã ' + noiMa(cu) + '. Lần này mất mạng, chưa rõ đã ghi chưa. Đóng khách này, mở lại xem số lượt rồi mới bấm tiếp'; }
        else if (mang && (san || !dau.luc || TREO[id].indexOf(dau) < 0)) {   // danh sách tải xen vào đã thấy lượt đổi hoặc mã của lần trước: không quay lại câu "thử lại", cũng không nhận là lần này đã xong
          khoa = 1; t = san && san !== LUOT_DOI ? 'Mã của lần bấm trước đã hiện ' + noiMa(cu) + '. Lần này mất mạng, chưa rõ đã ghi chưa. Đóng khách này, mở lại xem số lượt rồi mới bấm tiếp' : LUOT_DOI;
        }
        else if (lan && truoc > 0) t = 'Lần bấm trước đã lấy được ' + truoc + ' mã ' + noiMa(cu) + '. Lần này chưa lấy thêm.' + (/vừa được trừ lượt/.test(t) ? '' : ' ' + t);
        delete GUI[id]; SO_GHI++;
        if (mo) { MO.bao = t; if (khoa) MO.khoa = 1; } else { if (khoa) NHAC[id] = Date.now(); if (SEG === 'km') alertNho(t); }
        if (moi) capNhat(moi); else veDs();
      };
      (function doLai() {
        var so = SO_TAI; A.nv('kmTim', { q: cu.sdt || cu.ten }).then(function (d) {
          if (khacNguoi()) return; if (so !== SO_TAI) { doLai(); return; }   // danh sách vừa tải xen vào: câu trả lời này có thể cũ hơn màn hình
          xong(d.ds.filter(function (x) { return x.id === id; })[0]);
        }, function () { if (!khacNguoi()) xong(); });
      })();
    });
  }
  function noiMa(r) { return SEG === 'km' && khach(r.id) ? 'ở trên' : 'cho ' + (r.ten || 'khách') + ', xem ở mục Mã giảm giá'; }
  function daLay(n, r) { return 'Đã lấy được ' + n + ' mã ' + noiMa(r) + '. Không cần bấm lại'; }
  function soLan() { return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 10); }
  // Mỗi lần có dữ liệu mới của khách mà trước đó có lần bấm bị rớt mạng (TREO). Thấy mã mang số của lần đó thì đưa lên thẻ và báo đã lấy.
  // Số lượt đổi mà không phải do mã đó thì nhắc xem lại và khoá nút, kẻo câu "thử lại" cũ làm bấm trừ thêm lần nữa. Thẻ đang đóng thì để dành câu nhắc (NHAC) tới lúc mở. → true khi khoá
  function doiChieu(r) {
    var t = (TREO[r.id] || []).filter(function (l) { return l.lan || Date.now() - l.luc < 18e5; }), mo = MO && MO.id === r.id; if (!t.length) return false;
    var ds = (r.ma || []).filter(function (m) { return m.lan && t.some(function (l) { return l.lan === m.lan; }); }), n = ds.length,
      doi = t.some(function (l) { return Date.now() - l.luc < 18e5 && (r.da !== l.da + n || (!n && l.dung !== r.dung)); });
    TREO[r.id] = t.filter(function (l) { return l.lan ? !ds.some(function (m) { return m.lan === l.lan; }) : !doi; }); TREO[r.id].forEach(function (l) { l.da = r.da; l.dung = r.dung; if (doi) l.luc = 0; });   // nhắc 1 lần rồi thôi xét số lượt, chỉ còn ngóng mã
    if (n) {
      XONG[r.id] = ds.concat(XONG[r.id] || []); if (mo) { MO.n = 1; MO.bao = daLay(n, r); }
      A.nv('udMa', {}).then(function (d) { D = d; if (SEG === 'km') veDs(); }, function () { });   // kho vừa bớt mã
    }
    if (doi) { if (mo) { MO.khoa = 1; MO.bao = LUOT_DOI; } else NHAC[r.id] = Date.now(); }
    return doi;
  }
  function capNhat(r) {
    if (!KM) return; doiChieu(r); var cu = khach(r.id), c = ''; KM.ds = KM.ds.map(function (x) { return x.id === r.id ? r : x; }); if (cu && cu.dung !== r.dung) KM.chua += r.dung ? -1 : 1;
    if (r.dung && MO && MO.id === r.id && !MO.bao && !khoiMa(r)) c = dongMo(); if (c && SEG === 'km') ve(); else veDs();
  }
  function formThem() {
    return '<div class="the" style="border-color:var(--vang)"><h2>Thêm khách có khuyến mãi</h2>' +
      '<input id="kmTen" placeholder="Tên khách" maxlength="60"><input id="kmSdt" placeholder="Số điện thoại (10 số)" inputmode="tel" maxlength="13" style="margin-top:8px">' + tangGiam('moi', LUOT_MOI, 50, 'Số lượt được tặng') + (D ? '<p class="cai" style="margin:10px 0 6px">Vì sao được tặng</p>' + chonLy(lyTang(), LY_MOI, 'kmLyDs', 'data-mly') : '') +
      '<p class="cai" style="margin:10px 0 6px">Dịch vụ</p><div class="seg" style="grid-template-columns:repeat(3,1fr)">' + ['Photobooth', 'Self-booth', 'Bất kì'].map(function (x) { return '<button type="button" data-dv="' + x + '" class="' + (x === DV ? 'on' : '') + '">' + x + '</button>'; }).join('') + '</div>' +
      '<p class="cai" style="margin:10px 0 6px">Giảm</p><div class="seg" style="margin-bottom:8px"><button type="button" data-kieu="pt" class="' + (KIEU === 'pt' ? 'on' : '') + '">Theo %</button><button type="button" data-kieu="tien" class="' + (KIEU === 'tien' ? 'on' : '') + '">Số tiền</button></div>' +
      '<input id="kmGiam" inputmode="numeric" placeholder="' + (KIEU === 'pt' ? 'Ví dụ: 100 hoặc 50 (%)' : 'Ví dụ: 20000 (đồng)') + '">' +
      '<input id="kmGhi" placeholder="Ghi chú: ảnh lớn, tên kênh…" maxlength="120" style="margin-top:8px">' +
      '<button class="chinh" type="button" id="kmLuu">Lưu khách</button><div class="bao" id="kmBao"></div></div>';
  }
  function ganThem() {
    moi('[data-tg="moi"]', function (b) { b.onclick = function () { LUOT_MOI = Math.max(1, Math.min(50, LUOT_MOI + +b.getAttribute('data-b'))); var o = b.parentNode; o.querySelector('b').textContent = LUOT_MOI; o.firstChild.disabled = LUOT_MOI <= 1; o.lastChild.disabled = LUOT_MOI >= 50; }; });
    moi('[data-mly]', function (b) { b.onclick = function () { LY_MOI = +b.getAttribute('data-mly'); $('kmBao').textContent = ''; moi('[data-mly]', function (x) { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', x === b); }); }; });
    [].forEach.call(document.querySelectorAll('#tabUuDai [data-dv]'), function (b) { b.onclick = function () { DV = b.getAttribute('data-dv'); [].forEach.call(document.querySelectorAll('#tabUuDai [data-dv]'), function (x) { x.classList.toggle('on', x === b); }); }; });
    [].forEach.call(document.querySelectorAll('#tabUuDai [data-kieu]'), function (b) { b.onclick = function () { KIEU = b.getAttribute('data-kieu'); [].forEach.call(document.querySelectorAll('#tabUuDai [data-kieu]'), function (x) { x.classList.toggle('on', x === b); }); $('kmGiam').placeholder = KIEU === 'pt' ? 'Ví dụ: 100 hoặc 50 (%)' : 'Ví dụ: 20000 (đồng)'; }; });
    $('kmLuu').onclick = function () {
      var b = this, g = Number(String($('kmGiam').value).replace(/\D/g, '')) || 0, a = { ten: $('kmTen').value, sdt: $('kmSdt').value, dv: DV, ghi: $('kmGhi').value, pt: KIEU === 'pt' ? g : 0, tien: KIEU === 'tien' ? g : 0, luot: LUOT_MOI, lyId: LY_MOI };
      if (D && !LY_MOI) { $('kmBao').textContent = 'Chọn vì sao khách được tặng'; return; }
      b.disabled = true; $('kmBao').textContent = '';
      A.nv('kmThem', a).then(function (r) { THEM = false; LUOT_MOI = 1; LY_MOI = 0; Q = r.sdt; KM = null; if (SEG === 'km') { veKm(); timKm(); } }, function (er) { b.disabled = false; $('kmBao').textContent = er.message; });
    };
  }
  function timKm() {
    var q = Q, so = SO_GHI;   // câu trả lời của lần tìm cũ về sau thì bỏ
    return A.nv('kmTim', { q: q }).then(function (d) { if (q !== Q) return; if (so !== SO_GHI) return timKm();   // vừa bấm dùng lượt trong lúc tải: danh sách này đã cũ
      SO_TAI++; d.ds.forEach(doiChieu);
      if (KM && KM.q === q) d.ds = KM.ds.filter(function (r) { return (GUI[r.id] || khoiMa(r)) && !d.ds.some(function (x) { return x.id === r.id; }); }).concat(d.ds);   KM = d;   // khách vừa lấy lượt cuối vẫn giữ lại để đưa mã
      KM.ds.forEach(function (r) { var luc = SO_GHI; if (!GUI[r.id] && (XONG[r.id] || []).length && r.dung) A.nv('kmTim', { q: r.sdt || r.ten }).then(function (y) { if (luc === SO_GHI) y.ds.forEach(function (x) { if (x.id === r.id && !GUI[x.id]) capNhat(x); }); }, function () { }); });   // mã vừa đưa khách có thể đã dùng ở máy
      KM.q = q; if (MO && !khach(MO.id)) dongMo(); if ($('kmDs')) { $('kmDs').innerHTML = dsKm(); ganDs(); $('kmDem').textContent = Q ? d.ds.length + ' kết quả' : d.chua + ' khách còn khuyến mãi | hiện ' + d.ds.length + ' mới nhất'; } },
      function (er) { if (q !== Q || !$('kmDs')) return; if (KM && KM.q === q) { alertNho(er.message); return; } if (so !== SO_GHI) return timKm(); window.loiTai($('kmDs'), er, timKm); });
  }

  function mo() {
    if (!A || !A.NV) return;
    if (!CN || dsCN().indexOf(CN) < 0) CN = (A.NV.dangCa && A.NV.dangCa.cn) || dsCN()[0] || 'CN1';
    if (SEG === 'ma') { if (D) veMa(); else veMa(); taiMa(); }
    else if (SEG === 'tt') veTt();
    else { veKm(); timKm(); }
  }
  window.UuDai = { gan: function (ctx) { if (A && A.NV && ctx.NV && A.NV.email !== ctx.NV.email) { window.UuDai.dong(); D = KM = MO = SUA = HOI = KQ = null; XONG = {}; TREO = {}; NHAC = {}; GUI = {}; } A = ctx; }, mo: mo, dong: function () { if (window.MF_TRA_KQ) window.MF_TRA_KQ.quen(); if (SEG === 'tt') khung(''); }, chon: function (s) { if (s !== 'km') dongMo(); SEG = s === 'km' || s === 'tt' ? s : 'ma'; KQ = HOI = null; } };   // 21/12 Hỏi đáp: nút Mở Mã giảm giá / Mở KM chờ
})();
