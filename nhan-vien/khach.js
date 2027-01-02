// Tab Ca › Lượt khách (gom màn nhân viên nv.html vào app, Hào duyệt bố cục 04/12 12h25).
// Máy chủ: btNV 'khach' {cn, fn: bsNhanVien|bsLenh|bsDoiInfo|bsDoiSlots|bsDoiDL, args} → Durable Object, PIN do máy chủ điền.
// Nhân viên KHÔNG xác nhận cọc (Lark tự xác nhận); quản lý mới thấy Xác nhận / Bỏ xác nhận / Dời giờ.
(function () {
  var A = null, D = null, CN = '', T = null, MO = {}, NGAY_MO = {}, $ = function (i) { return document.getElementById(i); };
  function e(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function tien(n) { return Math.round(n || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  // 30/12: kèm mã khách đang ở trong phòng theo màn này. Bạn khác vừa bấm trước thì máy chủ từ chối, không kết thúc nhầm lượt mới
  // 02/01/2027 đổi người trên cùng máy: LAN tăng lúc đăng xuất, câu trả lời của người trước về muộn thì bỏ
  var LAN = 0;
  function hoiMay(a) { var lan = LAN, im = function () { return new Promise(function () { }); }; return A.nv('khach', a).then(function (d) { return lan === LAN ? d : im(); }, function (er) { if (lan !== LAN) return im(); throw er; }); }
  function quen() { LAN++; clearTimeout(T); clearTimeout(HT_T); D = null; CN = ''; HT = null; MO = {}; NGAY_MO = {}; $('segKhach').innerHTML = ''; var m = $('khModal'); m.classList.add('an'); m.innerHTML = ''; m.onclick = null; }
  function goi(fn, args, dang) { return hoiMay(Object.assign({ cn: CN, fn: fn, args: args || [] }, dang == null ? {} : { dang: dang })); }
  function trong(p) { return (((D && D.phong) || []).filter(function (x) { return x.p === +p; })[0] || { dangGoi: [] }).dangGoi[0] || null; }
  function hoiXong(k) { return 'Kết thúc lượt ' + (k.ten && k.ten !== 'Khách' ? e(k.ten) : (/^Đặt /.test(k.nhan) ? e(k.nhan) : 'số ' + e(k.nhan))) + '?'; }
  function bao(t, ok) { var b = $('khBao'); if (b) { b.textContent = t || ''; b.classList.toggle('ok', !!ok); } }
  function nut(txt, lenh, p, ma, x, chinh) { return '<button class="' + (chinh ? 'kn' : 'kn2') + '" data-l="' + lenh + '" data-p="' + (p || 0) + '" data-ma="' + e(ma || '') + '" data-x="' + e(x || '') + '">' + txt + '</button>'; }
  var TT = { cho_ck: 'Chờ tiền', het_han: 'Hết giữ chỗ', da_xn: 'Đã cọc', checkin: 'Đã đến', goi: 'Đang chụp', xong: 'Xong', khong_den: 'Không đến', huy: 'Đã huỷ' };

  // Mỗi khách 1 khối thẳng hàng: [số / giờ] [tên + trạng thái] [nút chính]; nút phụ (Đôn lên, Dời giờ, Bỏ xác nhận…) LUÔN hiện ở dòng dưới, thụt đúng cột tên
  function dong(trai, mau, ten, phu, chinh, nutPhu, mo) {
    return '<div class="kh' + (mo ? ' mo' : '') + '"><span class="km' + (mau ? ' vang' : '') + '">' + trai + '</span><div class="kt"><span>' + ten + '</span>' + (phu ? '<span class="cai">' + phu + '</span>' : '') + '</div><span class="kc">' + (chinh || '') + '</span>' +
      (nutPhu ? '<div class="kphu">' + nutPhu + '</div>' : '') + '</div>';
  }
  // 22/12: mã 6 ký tự để khách tự dời lịch trên web (SĐT + mã). Chỉ gửi khi khách đọc đúng SĐT đã đặt
  function maDoi(x) { return x.maDoi ? ' | ' + e(x.sdt) + ' | mã dời ' + e(x.maDoi) : ''; }
  function dongLich(x, p, ql) {
    var chinh = '', phu = '';
    // khách đặt lịch tới: 1 nút "Mời vào" (= khách đến + mời vào phòng). Quá giờ hẹn 30′ chưa mời → máy chủ tự chuyển Vắng.
    if (x.tt === 'da_xn' || x.tt === 'checkin') chinh = x.xh ? '<span class="cai" style="color:var(--cam)">trễ quá 15 phút</span>' : '<button class="' + (trong(p) ? 'kn2' : 'kn') + '" data-moi="' + e(x.ma) + '" data-p="' + p + '">Mời vào</button>';
    if (ql && (x.tt === 'da_xn' || x.tt === 'khong_den')) phu += '<button class="kn2" data-doi="' + e(x.ma) + '">Dời giờ</button>';
    if (ql && (x.tt === 'da_xn' || x.tt === 'checkin' || x.tt === 'khong_den')) phu += nut(x.tt === 'da_xn' ? 'Bỏ xác nhận' : 'Hoàn tác đơn', 'boxn', p, x.ma);
    return dong(e(x.gio), 1, e(x.ten) + ' | đặt lịch ' + x.phut + ' phút', e(TT[x.tt] || x.tt) + ' | cọc ' + tien(x.tien) + (x.tq ? ' | thu thêm ' + tien(x.tq) : '') + (x.xh ? ' | đã xếp số cuối hàng' : '') + maDoi(x), chinh, phu);
  }
  function ve() {
    nhoDoi();
    var d = D, ql = !!A.NV.ql && (!A.NV.qlCN || !A.NV.qlCN.length || A.NV.qlCN.indexOf(CN) >= 0), h = '';   // quản lý chỉ ở chi nhánh mình phụ trách (05/12)
    h += '<div class="hang2 kh-dau"><span class="cai">Cập nhật ' + String(d.gio).slice(0, 5) + '</span><button type="button" class="kn2 qr-dau" id="khQRn" aria-label="QR bốc số"><svg viewBox="0 0 24 24"><path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 14h2v2h-2zM14 18h2v2h-2zM18 18h2v2h-2zM16 16h2v2h-2z"/></svg>QR bốc số</button>' +
      ((ql || A.NV.cn.length > 1) ? '<select id="khCN" style="width:auto;height:36px;padding:0 10px">' + (ql ? ['CN1', 'CN2', 'CN3'] : A.NV.cn).map(function (c) { return '<option' + (c === CN ? ' selected' : '') + '>' + c + '</option>'; }).join('') + '</select>' : '') + '</div>';
    h += '<div class="bao" id="khBao"></div>';
    // 1. cọc
    h += '<div class="hang2"><h2>Cọc đặt lịch hôm nay' + window.hoi('Khách đặt lịch online hôm nay. Lark tự xác nhận cọc khi tiền về; chỉ quản lý sửa khi tiền lệch hoặc khách chuyển trễ.') + '</h2><span class="cai">Lark tự xác nhận</span></div><div class="the" style="padding:4px 16px">';
    h += d.choCK.length ? d.choCK.map(function (x) {
      var tt = x.gy ? '<span style="color:var(--cam)">có tiền về lúc ' + e(x.gy) + ', chờ quản lý</span>' : x.tt === 'het_han' ? '<span style="color:var(--cam)">hết giữ chỗ</span>' : (ql ? 'chờ tiền về' : '');
      var b = ql ? (x.gy ? nut('Xác nhận', 'xn', 0, x.ma, '', 1) : nut('Xác nhận tay', 'xnql', 0, x.ma, '', 0)) : '<span class="cai">' + (x.gy ? 'Đã báo quản lý' : 'Chờ tiền') + '</span>';
      return dong(e(x.gio), 1, e(x.phong.replace(/ \(.*\)/, '')) + ' | ' + e(x.ten), e(x.ma) + ' | cọc ' + tien(x.tien) + (tt ? ' | ' + tt : ''), b, '');
    }).join('') : '<p class="cai">Không có lịch nào đang chờ tiền.</p>';
    h += '</div>';
    // 2. từng phòng
    h += '<h2 style="margin-top:16px">Từng phòng: đang chụp và tiếp theo</h2>';
    d.phong.forEach(function (p) {
      var dg = p.dangGoi[0], lich = p.lich.filter(function (x) { return x.tt !== 'xong' && x.tt !== 'goi'; });
      h += '<div class="the"><div class="hang2"><span style="font-weight:500">' + e(p.ten) + '</span><span class="cai" style="color:' + (dg ? 'var(--phu)' : 'var(--xanh)') + '">' + (dg ? 'Đang chụp' + (dg.ra ? ' | xong ~' + e(dg.ra) : '') : 'Trống') + '</span></div>';
      if (dg) {
        var dl = /^Đặt /.test(dg.nhan);
        h += dong(e(dl ? dg.nhan.slice(5) : 'Số ' + dg.nhan), dl, 'Đang chụp' + (dl ? ' | đặt lịch' : ''), e(dg.ten) + (dg.vao ? ' | vào ' + e(dg.vao) : '') + (dg.ra ? ' | xong ~' + e(dg.ra) : ''), p.cho.length ? '' : nut('Xong', 'goi', p.p, '', '', 0),
          (p.sb && p.sb.length ? p.sb.map(function (n) { return nut(n + ' phút', 'phut', p.p, dg.ma, n, dg.p === n); }).join('') : '') + nut('Bỏ qua (khách không có mặt)', 'boqua', p.p), 1);
      }
      lich.forEach(function (x) { h += dongLich(x, p.p, ql); });
      p.cho.forEach(function (x, i) {
        h += dong('Số ' + e(x.nhan), 0, (x.ten ? e(x.ten) : 'Khách'), (x.vao ? 'vào ~' + e(x.vao) + ' | ' : '') + 'bốc ' + e(String(x.bc).slice(0, 5)) + (x.sdt ? ' | ' + e(x.sdt) : ''),
          i === 0 ? nut(dg ? 'Xong, gọi tiếp' : 'Gọi', 'goi', p.p, '', '', 1) : '', i ? nut('Đôn lên đầu', 'don', p.p, x.ma) : '');
      });
      p.boQua.forEach(function (x) { h += dong('Số ' + e(x.nhan), 0, 'Đã bỏ qua', e(x.ten || ''), nut('Gọi lại', 'goilai', p.p, x.ma)); });
      if (!dg && !lich.length && !p.cho.length && !p.boQua.length) h += '<p class="cai" style="margin:8px 0 0">Chưa có khách chờ.</p>';
      if (p.xong) h += '<p class="cai" style="margin:6px 0 0">Đã chụp xong hôm nay: ' + p.xong + '</p>';
      h += '</div>';
    });
    // 3. ngày tới
    var theoNgay = {}; d.sap.forEach(function (x) { (theoNgay[x.ngayNhan] = theoNgay[x.ngayNhan] || []).push(x); });
    h += '<h2 style="margin-top:16px">Đặt lịch các ngày tới' + window.hoi('Khách muốn dời lịch mà mất trang lịch: hỏi số điện thoại đã đặt, đúng thì gửi khách mã dời. Khách vào mirafilm.vn/dat-lich, tìm bằng số điện thoại rồi nhập mã.') + '</h2><div class="the" style="padding:4px 16px">' + (Object.keys(theoNgay).length ? Object.keys(theoNgay).map(function (n) {
      var ds = theoNgay[n];
      return '<div class="kh" data-ngay="' + e(n) + '" style="cursor:pointer"><span class="km">' + e(n) + '</span><div class="kt"><span>' + ds.length + ' lịch đã cọc</span></div><span class="kc cai">' + (NGAY_MO[n] ? 'Thu gọn' + MFIC('len', 'sau') : 'Xem' + MFIC('xuong', 'sau')) + '</span></div>' +
        (NGAY_MO[n] ? ds.map(function (x) { return dong(e(x.gio), 1, e(x.phong.replace(/ \(.*\)/, '')) + ' | ' + x.phut + ' phút', e(x.ten) + maDoi(x), ql ? '<button class="kn2" data-doi="' + e(x.ma) + '">Dời giờ</button>' : ''); }).join('') : '');
    }).join('') : '<p class="cai">Chưa có lịch đã cọc các ngày tới.</p>') + '</div>';
    h += '<div class="kht an" id="khHT"></div>';
    $('segKhach').innerHTML = h; gan(); veHT(); $('khQRn').onclick = qr;
  }
  var HT = null, HT_T = null;   // hoàn tác thao tác vừa bấm (máy chủ giữ 5 phút)
  function veHT() {
    var b = $('khHT'); if (!b) return;
    if (!HT) { b.classList.add('an'); return; }
    b.classList.remove('an'); b.innerHTML = '<span>' + e(HT.ten) + '</span><button type="button" id="khHTn">Hoàn tác</button>';
    $('khHTn').onclick = function () { var id = HT.id; HT = null; veHT(); hoiMay({ cn: CN, fn: 'hoanTac', id: id }).then(function (d) { D = d; ve(); bao('Đã hoàn tác.', true); }, function (er) { bao(er.message); }); };
  }
  function sauLenh(d, ten) { D = d; bao(''); HT = d.hoanTac ? { id: d.hoanTac, ten: ten } : null; clearTimeout(HT_T); if (HT) HT_T = setTimeout(function () { HT = null; veHT(); }, 5 * 60e3); ve(); veHT(); }
  var TEN_L = { goi: 'Đã gọi lượt tiếp', boqua: 'Đã bỏ qua', goilai: 'Đã gọi lại', don: 'Đã đôn lên', phut: 'Đã chọn gói', xnql: 'Đã xác nhận cọc', xn: 'Đã xác nhận cọc', boxn: 'Đã hoàn tác đơn' };
  // phòng vừa đổi khách trong 2 giây (bạn khác gọi, hoặc bấm liền 2 cái): cú chạm "Xong, gọi tiếp" là nhắm khách cũ, bỏ qua
  var DOI = {};
  function nhoDoi() { ((D && D.phong) || []).forEach(function (x) { var c = CN + x.p, m = (x.dangGoi[0] || {}).ma || '', cu = DOI[c]; if (!cu || cu.ma !== m) DOI[c] = { ma: m, luc: cu ? Date.now() : 0 }; }); }
  function khoaNut() { [].forEach.call(document.querySelectorAll('#segKhach [data-chac]'), window.thoiHai); [].forEach.call(document.querySelectorAll('#segKhach button'), function (x) { x.disabled = true; }); }   // gỡ câu hỏi lại đang treo ở nút khác, kẻo danh sách không vẽ lại được
  function hong(er) { tai().then(function () { bao(er.message); if ($('khBao')) $('khBao').scrollIntoView({ block: 'center' }); }); }   // tải lại danh sách mới rồi mới báo, không thì câu báo bị xoá ngay
  function gan() {
    [].forEach.call(document.querySelectorAll('#segKhach [data-moi]'), function (b) {
      b.onclick = function () {
        var p = +b.getAttribute('data-p'), k = trong(p);
        if (k && b.getAttribute('data-chac') !== '1') { window.hai(b, hoiXong(k), function () {}); return; }   // phòng đang có khách: mời người mới là kết thúc lượt đó
        clearTimeout(b._t); b.removeAttribute('data-chac');
        khoaNut();
        goi('moiVao', [p, b.getAttribute('data-moi')], k ? k.ma : '').then(function (d) { sauLenh(d, 'Đã mời ' + b.getAttribute('data-moi') + ' vào'); }, hong);
      };
    });
    [].forEach.call(document.querySelectorAll('#segKhach [data-l]'), function (b) {
      b.onclick = function () {
        var l = b.getAttribute('data-l');
        if ((l === 'boqua' || l === 'boxn') && b.getAttribute('data-chac') !== '1') { window.hai(b, l === 'boqua' ? 'Bấm lần nữa để bỏ qua' : 'Bấm lần nữa để xác nhận', function () { b.click(); }); return; }
        var p = +b.getAttribute('data-p'), k = /^(goi|boqua|goilai)$/.test(l) ? trong(p) : null;
        if (l === 'goilai' && k && b.getAttribute('data-chac') !== '1') { window.hai(b, hoiXong(k), function () {}); return; }
        if (l === 'goi' && k && Date.now() - (DOI[CN + p] || { luc: 0 }).luc < 2000) { bao('Phòng này vừa đổi khách. Xem lại rồi bấm.'); return; }
        clearTimeout(b._t); b.removeAttribute('data-chac');
        khoaNut();
        goi('bsLenh', [l, p, b.getAttribute('data-ma'), b.getAttribute('data-x')], /^(goi|boqua|goilai)$/.test(l) ? (k ? k.ma : '') : null).then(function (d) { sauLenh(d, TEN_L[l] || 'Đã cập nhật'); }, hong);
      };
    });
    [].forEach.call(document.querySelectorAll('#segKhach [data-ngay]'), function (el) { el.onclick = function () { var n = el.getAttribute('data-ngay'); NGAY_MO[n] = !NGAY_MO[n]; ve(); }; });
    [].forEach.call(document.querySelectorAll('#segKhach [data-doi]'), function (b) { b.onclick = function (ev) { ev.stopPropagation(); doiGio(b.getAttribute('data-doi')); }; });
    if ($('khCN')) $('khCN').onchange = function () { CN = this.value; D = null; tai(); };
  }
  function doiGio(ma) {
    clearTimeout(T);
    var m = $('khModal'); m.classList.remove('an'); m.innerHTML = '<div class="the"><p class="cai">Đang tải…</p></div>';
    var DN = { ngay: '', gio: '' }, dong = function () { m.classList.add('an'); m.innerHTML = ''; tai(); };
    goi('bsDoiInfo', [ma]).then(function (d) {
      m.innerHTML = '<div class="the"><h2>Dời giờ ' + e(d.ma) + '</h2><p class="cai">' + e(d.ten) + ' | ' + e(d.phong) + ' | đang đặt ' + e(d.gio + ' ' + d.ngayNhan) + '</p><div class="bang-ca" id="dgN">' +
        d.ngay.map(function (n) { return '<button class="chip" data-n="' + n.d + '">' + e(n.nhan) + '</button>'; }).join('') + '</div><div id="dgG"></div><div class="bao" id="dgB"></div>' +
        '<div style="display:flex;gap:8px"><button class="kn2" id="dgDong">Đóng</button><button class="kn" id="dgOk" disabled>Dời</button></div></div>';
      $('dgDong').onclick = dong;
      [].forEach.call(m.querySelectorAll('[data-n]'), function (b) {
        b.onclick = function () {
          DN.ngay = b.getAttribute('data-n'); DN.gio = ''; $('dgOk').disabled = true;
          [].forEach.call(m.querySelectorAll('[data-n]'), function (x) { x.classList.toggle('on', x === b); });
          $('dgG').innerHTML = '<p class="cai">Đang tìm giờ trống…</p>';
          goi('bsDoiSlots', [ma, DN.ngay]).then(function (a) {
            $('dgG').innerHTML = a.length ? '<div class="bang-ca">' + a.map(function (g) { return '<button class="chip" data-g="' + g + '">' + g + '</button>'; }).join('') + '</div>' : '<p class="cai">Ngày này hết giờ trống</p>';
            [].forEach.call(m.querySelectorAll('[data-g]'), function (c) { c.onclick = function () { DN.gio = c.getAttribute('data-g'); [].forEach.call(m.querySelectorAll('[data-g]'), function (x) { x.classList.toggle('on', x === c); }); $('dgOk').disabled = false; }; });
          }, function (er) { $('dgG').innerHTML = '<p class="bao">' + e(er.message) + '</p>'; });
        };
      });
      $('dgOk').onclick = function () { this.disabled = true; goi('bsDoiDL', [ma, DN.ngay, DN.gio]).then(function (d) { D = d; m.classList.add('an'); m.innerHTML = ''; bao('Đã dời ' + ma + ' sang ' + DN.gio + '.', true); ve(); tai(); }, function (er) { $('dgB').textContent = er.message; $('dgOk').disabled = false; }); };
    }, function (er) { m.innerHTML = '<div class="the"><p class="bao">' + e(er.message) + '</p><button class="kn2" id="dgDong">Đóng</button></div>'; $('dgDong').onclick = dong; });
  }
  function tai() {
    clearTimeout(T); if (!A || !A.NV) return;
    if (!CN) CN = (A.NV.dangCa && A.NV.dangCa.cn) || A.NV.cn[0] || (A.NV.ql ? ((A.NV.qlCN || [])[0] || 'CN1') : '');
    if (!CN) { $('segKhach').innerHTML = '<p class="cai">Tài khoản chưa được xếp chi nhánh.</p>'; return; }
    if (!D) $('segKhach').innerHTML = '<p class="cai">Đang tải lượt khách…</p>';
    return goi('bsNhanVien').then(function (d) { if (D && document.querySelector('#segKhach [data-chac="1"]')) return;   /* đang hỏi lại: giữ nguyên màn tới lần làm mới sau */ D = d; if (!$('khModal').classList.contains('an')) return; ve(); }, function (er) { if (!D) window.loiTai($('segKhach'), er, tai); else { if ($('khModal').classList.contains('an') && !document.querySelector('#segKhach [data-chac="1"]')) ve();   /* lệnh hỏng lúc rớt mạng: vẽ lại để nút bấm được */ bao(er.message); } })
      .then(function () { if (dangXem()) T = setTimeout(tai, 8000); });
  }
  function dangXem() { return !document.hidden && $('segKhach') && !$('segKhach').classList.contains('an') && !$('tabCa').classList.contains('an'); }
  document.addEventListener('visibilitychange', function () { if (dangXem()) tai(); });
  function qr() {
    if (!D) return;
    var url = D.site || (D.url + 'lay-so/?cn=' + encodeURIComponent(CN)), m = $('khModal');
    m.classList.remove('an');
    m.innerHTML = '<div class="the" style="text-align:center;background:#F1EDE2;color:#141110"><b style="font-size:18px">Quét mã để lấy số thứ tự</b><div id="khQR" style="display:flex;justify-content:center;margin:16px 0"></div><div style="font-size:13px">Mã quầy hôm nay</div><div style="font-size:48px;letter-spacing:.2em;font-variant-numeric:tabular-nums">' + e(D.maQuay) + '</div><div style="font-size:13px;margin-top:8px">Chạm để đóng</div></div>';
    m.onclick = function () { m.classList.add('an'); m.innerHTML = ''; m.onclick = null; };
    var o = $('khQR'), con = function () { return o && $('khQR') === o; }, ve2 = function () { if (!con()) return; try { new window.QRCode(o, { text: url, width: 240, height: 240, colorDark: '#141110', colorLight: '#F1EDE2' }); } catch (er) { o.textContent = url; } };
    if (window.QRCode) ve2(); else { var s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js'; s.onload = ve2; s.onerror = function () { if (con()) o.textContent = url; }; document.head.appendChild(s); }
  }
  window.Khach = { quen: quen, gan: function (ctx) { A = ctx; }, mo: tai, dat: function (cn) { if (cn && cn !== CN) { CN = cn; D = null; } }, dung: function () { clearTimeout(T); }, qr: qr };
})();
