/* global NN, S, KHUNG, ceDong, dat, esc, khoaGui, oTen, src, toast, ve */   // khai báo trong chon-anh.js (nạp sau, dùng chung trang)
/* Chọn ảnh cùng nhóm (17/12/2026 – bản demo).
   Nhiều điện thoại cùng mở 1 link chọn ảnh (cùng quét QR trên màn phòng, hoặc quét mã "Mời bạn" trên máy bạn mình):
   - ai cũng xem ảnh, phóng to, thả tim; tim của cả nhóm hiện chung trên từng tấm (chấm màu theo người);
   - khung trên máy nào cũng là khung của nhóm, đổi theo máy giữ nút Gửi in (gọi là "máy chốt");
   - máy khác bấm "Gợi ý cho Ô x" thay cho "Đặt vào": máy chốt thấy thanh gợi ý, bấm Dùng là ảnh vào ô;
   - chỉ máy chốt đổi khung, màu/trắng đen, chỉnh vị trí và bấm Gửi in. Máy khác bấm "Xin gửi in" → máy chốt bấm Nhường;
     máy chốt rời trang quá 30 giây thì máy xin được nhận luôn.
   Một mình 1 máy thì trang chạy y như cũ (chỉ thêm nút nhỏ "Mời bạn cùng chọn").
   29/12: máy chốt đang gửi thì chưa đổi khung theo nhóm, gửi xong hoặc lỗi mới dongBo().
   Đường truyền: bản demo (#demo...nhom) đồng bộ giữa các tab cùng trình duyệt qua localStorage + 2 bạn giả lập.
   Bản thật: Worker api.mirafilm.vn/chon-chung (chưa làm) – bật bằng cau-hinh/mirafilm.json › chon_anh_sb.nhom = true. */
var NHOM = (function () {
  var MAU = ['#D4A95E', '#7FB7A4', '#E58F7B', '#9DB4E0', '#C9A0DC', '#E6D27A'];
  var ONLINE = 30000, API_NHOM = 'https://api.mirafilm.vn/chon-chung';
  var TXN = {
    vi: { moi: 'Đi cùng bạn bè? Mời cùng chọn ảnh', moiNut: 'Mời bạn', ban: 'Bạn', toi: ' (bạn)', nguoi: '{0} người đang chọn cùng',
      giuNut: 'Bạn giữ nút Gửi in', aiGiu: '{0} giữ nút Gửi in', goiYcho: 'Gợi ý cho ', daO: 'Đang ở ',
      daGoiY: 'Đã gợi ý tấm #{0} cho {1}. {2} sẽ thấy ngay.', goiY: '{0} gợi ý tấm #{1} cho {2}', dung: 'Dùng', bo: 'Bỏ', xem: 'Xem',
      chiChot: '{0} đang giữ nút Gửi in. Bạn thả tim hoặc gợi ý ảnh nhé, hoặc bấm Xin gửi in.', xinGui: 'Xin gửi in', daXin: 'Đã xin…',
      xinNut: '{0} muốn giữ nút Gửi in', nhuong: 'Nhường', thoi: 'Thôi', nhanNut: 'Bạn đã giữ nút Gửi in', nhom: 'Cả nhóm',
      qrH: 'Cùng chọn ảnh', qrP: 'Bạn bè quét mã này để mở cùng bộ ảnh. Mọi người thả tim, gợi ý ảnh; chỉ 1 máy bấm Gửi in.', dong: 'Đóng',
      tenH: 'Tên của bạn', tenP: 'Để cả nhóm biết ai thả tim, ai gợi ý ảnh', tenVD: 'Ví dụ: Lan', boQua: 'Bỏ qua', luu: 'Lưu', daGuiN: '{0} đã gửi combo {1}', moiVao: '{0} vừa vào chọn cùng', timN: '{0} thả tim', du: 'Nhóm đã đủ {0} máy. Bạn vẫn xem và tải ảnh được.' },
    en: { moi: 'With friends? Invite them to choose together', moiNut: 'Invite', ban: 'Friend', toi: ' (you)', nguoi: '{0} people choosing together',
      giuNut: 'You hold the Send button', aiGiu: '{0} holds the Send button', goiYcho: 'Suggest for ', daO: 'Already in ',
      daGoiY: 'Suggested photo #{0} for {1}. {2} sees it now.', goiY: '{0} suggests #{1} for {2}', dung: 'Use', bo: 'Skip', xem: 'View',
      chiChot: '{0} holds the Send button. Like or suggest photos, or tap Ask to send.', xinGui: 'Ask to send', daXin: 'Asked…',
      xinNut: '{0} wants the Send button', nhuong: 'Hand over', thoi: 'No', nhanNut: 'You now hold the Send button', nhom: 'Group',
      qrH: 'Choose together', qrP: 'Friends scan this to open the same photos. Everyone can like and suggest; one phone sends to print.', dong: 'Close',
      tenH: 'Your name', tenP: 'So the group knows who liked and suggested what', tenVD: 'e.g. Anna', boQua: 'Skip', luu: 'Save', daGuiN: '{0} sent combo {1}', moiVao: '{0} joined', timN: '{0} liked', du: 'This group is full ({0} phones). You can still view and download photos.' }
  };
  function TN(k) { var s = (TXN[NN] && TXN[NN][k] !== undefined ? TXN[NN][k] : TXN.vi[k]), a = arguments; return String(s).replace(/\{(\d)\}/g, function (_, i) { return a[+i + 1]; }); }

  // mã máy theo trình duyệt (localStorage, 20/12): quét lại QR, mở thêm tab, tải lại trang vẫn là 1 người.
  // Trước đây theo từng tab (sessionStorage): khách quét QR 2–3 lần thành 2–3 "người", tab cũ chạy ngầm giữ nút Gửi in làm máy đang cầm kẹt.
  // Bản demo (#demo...) vẫn theo từng tab để mở nhiều tab giả nhiều người.
  var me = (function () {
    var kho, v; try { kho = /demo/.test(location.hash) ? sessionStorage : localStorage; v = kho.getItem('ca_may'); } catch (e) { kho = null; }
    if (!v || !/^[a-z0-9]{4,12}$/.test(v)) { v = Math.random().toString(36).slice(2, 8); try { if (kho) kho.setItem('ca_may', v); } catch (e) {} }
    return v;
  })();
  var daHoiTen = false, D = null, bat = false, that = false, DU = false, khoiTao = false, TOI_DA = 6, tp = null, banCu = '', banLa = '', banHen = null, timCu = '', gyBo = {}, xinCho = false, timerChao = null;

  // ---------- luật chung (máy chủ thật chạy đúng hàm này) ----------
  function songMay(d, id, now) { return !!(d.may[id] && now - d.may[id].luc < ONLINE); }
  function apDung(d, op, may, now) {
    d = d || { v: 0, may: {}, chot: '', tim: {}, ban: null, goiY: [], xin: null, gui: null };
    var m = d.may[may], chot = d.chot === may;
    switch (op.t) {
      case 'chao':
        if (!m && Object.keys(d.may).filter(function (k) { return songMay(d, k, now); }).length >= TOI_DA) return d;   // nhóm đủ người (máy chủ trả du)
        if (!m) { var n = Object.keys(d.may).length; m = d.may[may] = { ten: '', mau: n % MAU.length, so: n + 1, vao: now }; }
        if (op.ten) m.ten = String(op.ten).trim().slice(0, 16);
        m.luc = now;
        if (!d.chot || !songMay(d, d.chot, now)) d.chot = may;
        break;
      case 'ten': if (m) m.ten = String(op.ten || '').trim().slice(0, 16); break;
      case 'tim':
        var l = (d.tim[op.id] || []).filter(function (x) { return x !== may; });
        if (op.on) l.push(may);
        if (l.length) d.tim[op.id] = l; else delete d.tim[op.id];
        break;
      case 'ban': if (chot) d.ban = op.ban; break;
      case 'goiy':
        if (chot) break;
        d.goiY = d.goiY.filter(function (g) { return !(g.may === may && g.khung === op.khung && g.o === op.o); });
        d.goiY.push({ may: may, khung: op.khung, o: op.o, id: op.id, so: op.so, luc: now });
        d.goiY = d.goiY.slice(-20);
        break;
      case 'goiyXong': if (chot) d.goiY = d.goiY.filter(function (g) { return !(g.may === op.may && g.khung === op.khung && g.o === op.o); }); break;
      case 'xin':
        if (chot) break;
        if (!songMay(d, d.chot, now)) { d.chot = may; d.xin = null; } else d.xin = { may: may, luc: now };
        break;
      case 'nhuong': if (chot && d.may[op.cho]) { d.chot = op.cho; d.xin = null; } break;
      case 'thoi': if (chot) d.xin = null; break;
      case 'gui': if (chot) { d.gui = { combo: op.combo, tong: op.tong, may: may, luc: now }; d.goiY = []; } break;
    }
    d.v++;
    return d;
  }

  // ---------- đường truyền ----------
  function tpDemo() {
    var key = 'ca_nhom_' + S.f;
    function doc() { try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) { return null; } }
    window.addEventListener('storage', function (e) { if (e.key === key && e.newValue) nhan(JSON.parse(e.newValue)); });
    var t = {
      op: function (op, may) { var d = apDung(doc(), op, may || me, Date.now()); localStorage.setItem(key, JSON.stringify(d)); nhan(d); }
    };
    return t;
  }
  function tpThat() {   // Worker: POST {f, may, op} → {ok, d}; GET ?f=&v= → {ok, d} (d null nếu chưa đổi)
    var hen = null;
    function hoi() {
      clearTimeout(hen);
      fetch(API_NHOM + '?f=' + encodeURIComponent(S.f) + '&v=' + (D ? D.v : 0)).then(function (r) { return r.json(); })
        .then(function (r) { if (r.ok && r.d) nhan(r.d); }).catch(function () {})
        .then(function () { hen = setTimeout(hoi, nOnline() > 1 ? 2500 : 8000); });
    }
    return {
      op: function (op) {
        return fetch(API_NHOM, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ f: S.f, may: me, op: op }) })
          .then(function (r) { return r.json(); }).then(function (r) { DU = !!r.du; if (r.ok && r.d) nhan(r.d); if (!hen) hoi(); }).catch(function () {});
      },
      // Gửi in qua Worker: nhóm ≥ 2 máy thì chỉ máy giữ nút gửi được; Worker chuyển tiếp tới Apps Script "Chon anh"
      guiIn: function (body) {
        return fetch(API_NHOM, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ f: S.f, may: me, op: { t: 'guiIn', body: body } }) })
          .then(function (r) { return r.json(); }).then(function (r) { if (r.d) nhan(r.d); return r; });
      }
    };
  }
  function gui(op) { if (tp) tp.op(op); }

  // ---------- trạng thái ----------
  function nOnline() { if (!D) return 1; var now = Date.now(); return Object.keys(D.may).filter(function (k) { return songMay(D, k, now); }).length; }
  function nhom() { return bat && D && !DU && D.may[me] && nOnline() > 1; }
  function laChot() { return !D || D.chot === me || !nhom(); }
  function tenMay(id) { var m = D && D.may[id]; if (!m) return TN('ban'); return m.ten || (TN('ban') + ' ' + m.so); }
  function mauMay(id) { var m = D && D.may[id]; return MAU[m ? m.mau : 0]; }
  function banTuS() {
    var gan = {}; Object.keys(S.gan).forEach(function (o) { var a = S.anh[S.gan[o]]; if (a) gan[o] = a.id; });
    // góc xoay, lật đi cùng vùng cắt: máy nhận nút Gửi in phải gửi đúng ảnh đã chỉnh. Đang chỉnh dở thì lấy bản trước khi mở
    function truocKhiMo(d, cu) { if (!S.ce) return d; var k = S.khung + '|' + S.ce.o, m = Object.assign({}, d); if (cu) m[k] = cu; else delete m[k]; return m; }
    return { khung: S.khung, gan: gan, bw: S.bw, cat: truocKhiMo(S.cat, S.ce && S.ce.cu[0]), xl: truocKhiMo(S.xl, S.ce && S.ce.cu[1]), xong: !!S.xong };
  }
  function theoBan(b) {   // máy không giữ nút: khung trên máy = khung của máy chốt
    if (!KHUNG[b.khung]) { banLa = JSON.stringify(banTuS()); return; }   // trang mở từ trước khi có khung này: giữ nguyên khung đang xem, không làm hỏng trang
    var vt = {}; S.anh.forEach(function (a, i) { vt[a.id] = i; });
    S.khung = b.khung; S.bw = !!b.bw; S.cat = b.cat || {}; S.xl = b.xl || {}; S.gan = {};
    Object.keys(b.gan || {}).forEach(function (o) { if (vt[b.gan[o]] !== undefined) S.gan[o] = vt[b.gan[o]]; });
    if (S.act >= KHUNG[S.khung].o.length) S.act = 0;
    if (b.xong && D.gui) { S.daGui = Math.max(S.daGui, D.gui.combo); S.xong = { combo: D.gui.combo, tong: D.gui.tong }; } else S.xong = null;
    S.ce = null; S.xem = false;
  }
  function dongBo() {   // máy không giữ nút theo khung của nhóm; đang gửi thì hoãn, gửi lỗi xong trang gọi lại
    if (!D || laChot() || S.dangGui || !D.ban || !S.anh.length) return false;
    var bm = JSON.stringify(D.ban); if (bm === banCu) return false;
    banCu = bm; theoBan(D.ban); return true;
  }
  var chotCu = null, gyCu = '', mayCu = {};
  function nhan(d) {
    var cu = D; D = d;
    if (!bat) return;
    var toi = D.may[me];
    // thông báo nhỏ: có người vào, nhận nút
        if (chotCu !== null && chotCu !== D.chot && D.chot === me && nOnline() > 1) toast(esc(TN('nhanNut')));
    if (cu && cu.gui && D.gui && D.gui.luc !== cu.gui.luc && D.gui.may !== me) toast(esc(TN('daGuiN', tenMay(D.gui.may), D.gui.combo)));
    var can = chotCu !== D.chot;   // đổi máy giữ nút: vẽ lại chân trang, nút đặt ảnh
    if (can && S.ce && chotCu === me && !laChot()) ceDong();   // vừa mất nút Gửi in: màn chỉnh đóng lại, khung theo máy mới
    chotCu = D.chot;
    if (D.xin && D.xin.may === me) xinCho = true; else if (!D.xin || D.chot === me) xinCho = false;
    // tim của tôi = tim trong nhóm
    var timMoi = JSON.stringify(D.tim);
    if (timMoi !== timCu) { timCu = timMoi; S.tim = {}; Object.keys(D.tim).forEach(function (id) { if (D.tim[id].indexOf(me) >= 0) S.tim[id] = true; }); can = true; }
    if (!khoiTao && S.anh.length) {   // mở (lại) trang: khung đang có của nhóm thì nhận về, không đè bằng khung trống
      khoiTao = true;
      if (D.ban && !Object.keys(S.gan).length) { banCu = JSON.stringify(D.ban); theoBan(D.ban); can = true; }
    }
    if (dongBo()) can = true;
    if (laChot()) { var gm = JSON.stringify(D.goiY) + JSON.stringify(D.xin); if (gm !== gyCu) { gyCu = gm; } }
    veDai();
    if (can && (S.anh.length || S.xong)) ve(); else veTim();
    if (!toi && !DU && !S.demo) gui({ t: 'chao', ten: tenLuu() });
    if (nhom() && !daHoiTen && !(D.may[me] && D.may[me].ten) && !S.ce && S.zoom == null) { daHoiTen = true; veTen(true); }   // 17/12 (Hào): có từ 2 người thì hỏi tên 1 lần
  }

  // ---------- vẽ ----------
  function chu(id) { var m = D && D.may[id]; return m && m.ten ? esc(m.ten.slice(0, 1).toUpperCase()) : String(m ? m.so : ''); }   // chữ đầu tên, chưa đặt tên thì số thứ tự
  function cham(id) { return '<i class="nc" style="background:' + mauMay(id) + '">' + chu(id) + '</i>'; }
  function timHtml(id) {   // chấm màu những người đã thả tim tấm này (chỉ khi có nhóm)
    if (!nhom() || !D.tim[id] || !D.tim[id].length) return '';
    var l = D.tim[id];
    return '<span class="ntim">' + l.slice(0, 3).map(function (k) { return '<i style="background:' + mauMay(k) + '"></i>'; }).join('') + (l.length > 1 ? '<b>' + l.length + '</b>' : '') + '</span>';
  }
  function veTim() {
    [].forEach.call(document.querySelectorAll('.tile[data-anh]'), function (b) {
      var a = S.anh[+b.dataset.anh]; if (!a) return;
      var o = b.querySelector('.ntim'), h = timHtml(a.id);
      if (o) o.remove();
      if (h) b.insertAdjacentHTML('beforeend', h);
      var t = b.querySelector('[data-tim]'); if (t) t.classList.toggle('on', !!S.tim[a.id]);
    });
  }
  function goiYDau() {
    if (!laChot() || !nhom()) return null;
    return D.goiY.filter(function (g) { return g.khung === S.khung && !gyBo[g.may + g.khung + g.o + g.id]; })[0] || null;
  }
  function veDai() {
    var el = document.getElementById('nhom');
    if (!el) { var top = document.querySelector('.app .top'); if (!top) return; top.insertAdjacentHTML('afterend', '<div class="nhom" id="nhom"></div>'); el = document.getElementById('nhom'); }
    if (!bat || S.het) { el.innerHTML = ''; el.className = 'nhom an'; return; }
    var h = '';
    if (DU) {
      h = '<div class="nr"><span class="nt">' + esc(TN('du', TOI_DA)) + '</span></div>';
    } else if (!nhom()) {
      h = '<div class="nr"><span class="nt">' + TN('moi') + '</span><button class="nb" data-k="nmoi">' + svgNguoi() + TN('moiNut') + '</button></div>';
    } else {
      var now = Date.now(), ds = Object.keys(D.may).filter(function (k) { return songMay(D, k, now); })
        .sort(function (a, b) { return (b === D.chot) - (a === D.chot) || D.may[a].so - D.may[b].so; });
      h = '<div class="nr"><span class="nav2">' + ds.map(function (k) {
        return '<button class="na' + (k === D.chot ? ' chot' : '') + (k === me ? ' toi' : '') + '" ' + (k === me ? 'data-k="nten"' : 'tabindex="-1"') + ' style="--m:' + mauMay(k) + '" aria-label="' + esc(tenMay(k) + (k === me ? TN('toi') : '')) + '">' + chu(k) + '</button>';
      }).join('') + '</span><span class="nt"><b>' + esc(TN('nguoi', ds.length)) + '</b><small>' +
        (laChot() ? TN('giuNut') : esc(TN('aiGiu', tenMay(D.chot)))) + '</small></span><button class="nb" data-k="nmoi" aria-label="' + TN('moiNut') + '">' + svgNguoi() + '</button></div>';
      if (laChot() && D.xin && songMay(D, D.xin.may, now)) {
        h += '<div class="ng"><span>' + esc(TN('xinNut', tenMay(D.xin.may))) + '</span><button data-k="nthoi" class="g2">' + TN('thoi') + '</button><button data-k="nnhuong">' + TN('nhuong') + '</button></div>';
      } else {
        var g = goiYDau();
        if (g) {
          var vt = -1; S.anh.forEach(function (a, i) { if (a.id === g.id) vt = i; });
          h += '<div class="ng">' + (vt >= 0 && src(vt) ? '<img alt="" src="' + src(vt) + '">' : '') + '<span>' + cham(g.may) + esc(TN('goiY', tenMay(g.may), g.so, oTen(g.o))) + '</span>' +
            '<button data-k="ngybo" class="g2">' + TN('bo') + '</button><button data-k="ngydung">' + TN('dung') + '</button></div>';
        }
      }
    }
    el.className = 'nhom' + (nhom() ? ' co' : '');
    if (el.innerHTML !== h) el.innerHTML = h;
  }
  function svgNguoi() { return '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.2"/><path d="M3 19c.6-3.3 3-5 6-5s5.4 1.7 6 5"/><path d="M16 4.5a3 3 0 0 1 0 6M18 14c1.7.6 2.8 2.2 3 5"/></svg>'; }
  function veQr() {
    if (typeof qrcode === 'undefined') { var sc = document.createElement('script'); sc.src = 'qrcode.min.js'; sc.onload = veQr; document.head.appendChild(sc); return; }
    var u = location.origin + location.pathname + (S.demo ? '' : '?qr=1') + '#' + encodeURIComponent(S.f), qr = '';
    try { var q = qrcode(0, 'M'); q.addData(u); q.make(); qr = q.createSvgTag({ cellSize: 6, margin: 2, scalable: true }); } catch (e) { qr = '<p>' + esc(u) + '</p>'; }
    document.getElementById('app').insertAdjacentHTML('beforeend', '<div class="klon nqr"><h3>' + TN('qrH') + '</h3><div class="qrw">' + qr + '</div><div class="lb">' + TN('qrP') + '</div>' +
      '<button class="btn ghost" data-k="nqrdong" style="min-width:160px">' + TN('dong') + '</button></div>');
  }
  function tenLuu() { try { return localStorage.getItem('ca_ten') || ''; } catch (e) { return ''; } }
  function veTen(dau) {   // dau = tự hỏi lần đầu khi có nhóm (nút Bỏ qua)
    if (document.querySelector('.nten')) return;
    var m = D && D.may[me], v = m && m.ten || '';
    document.getElementById('app').insertAdjacentHTML('beforeend', '<div class="klon nten"><h3>' + TN('tenH') + '</h3><div class="lb">' + TN('tenP') + '</div><input id="ntenv" maxlength="16" value="' + esc(v) + '" placeholder="' + esc(TN('tenVD')) + '" autocomplete="given-name" enterkeyhint="done">' +
      '<div class="hai"><button class="btn ghost" data-k="ntendong">' + TN(dau ? 'boQua' : 'dong') + '</button><button class="btn" data-k="ntenluu">' + TN('luu') + '</button></div></div>');
    setTimeout(function () { var i = document.getElementById('ntenv'); if (i) i.focus(); }, 50);
  }

  // ---------- móc vào trang chọn ảnh ----------
  function sauVe() {
    if (!bat) return;
    veDai(); veTim();
    if (!laChot()) [].forEach.call(document.querySelectorAll('.msg [data-k="combo"]'), function (x) { x.style.display = 'none'; });   // combo tiếp theo do máy chốt mở
    if (laChot() && D && khoiTao && !DU) {
      var b = JSON.stringify(banTuS());
      if (D.ban && D.ban.khung && !KHUNG[D.ban.khung] && b === banLa) return;   // nhóm đang ghép khung máy này chưa có: chưa tự chỉnh gì thì không đè khung của nhóm
      if (b !== banCu) { banCu = b; clearTimeout(banHen); banHen = setTimeout(function () { gui({ t: 'ban', ban: JSON.parse(banCu) }); }, 250); }
    }
  }
  function chan(viec, i) {   // true = đã xử lý theo kiểu nhóm, trang không làm tiếp
    if (!nhom() || laChot()) return false;
    if (viec === 'dat') {
      var a = S.anh[i]; if (!a) return true;
      gui({ t: 'goiy', khung: S.khung, o: S.act, id: a.id, so: a.so });
      S.zoom = null; ve();
      toast(esc(TN('daGoiY', a.so, oTen(S.act), tenMay(D.chot))));
      return true;
    }
    toast(esc(TN('chiChot', tenMay(D.chot))));
    return true;
  }
  function nutDat(at, act) {   // nhãn nút ở màn xem lớn cho máy không giữ nút
    if (!nhom() || laChot()) return null;
    if (at === S.act) return '<button class="btn" disabled>' + TN('daO') + act + '</button>';
    return '<button class="btn" data-k="dat">' + TN('goiYcho') + act + '</button>';
  }
  function footHtml() {
    if (!nhom() || laChot()) return null;
    return '<button class="btn ghost" data-k="nxin"' + (xinCho ? ' disabled' : '') + '>' + (xinCho ? esc(TN('daXin', tenMay(D.chot))) : TN('xinGui')) + '</button>';
  }
  function daGui(r) { if (bat && !that) gui({ t: 'gui', combo: r.combo, tong: S.tong }); }

  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-k]'); if (!b || !bat) return;
    var x;
    switch (b.dataset.k) {
      case 'nmoi': return veQr();
      case 'nqrdong': x = document.querySelector('.nqr'); if (x) x.remove(); return;
      case 'nten': return veTen();
      case 'ntendong': x = document.querySelector('.nten'); if (x) x.remove(); return;
      case 'ntenluu': var v = document.getElementById('ntenv').value.trim(); x = document.querySelector('.nten'); if (x) x.remove(); try { localStorage.setItem('ca_ten', v); } catch (e) {} return gui({ t: 'ten', ten: v });
      case 'nxin': xinCho = true; gui({ t: 'xin' }); return ve();
      case 'nnhuong': if (khoaGui()) return; return gui({ t: 'nhuong', cho: D.xin.may });
      case 'nthoi': return gui({ t: 'thoi' });
      case 'ngybo': var g = goiYDau(); if (g) { gyBo[g.may + g.khung + g.o + g.id] = 1; gui({ t: 'goiyXong', may: g.may, khung: g.khung, o: g.o }); } return veDai();
      case 'ngydung':
        if (khoaGui()) return;   // 28/12: đang gửi thì giữ gợi ý lại, gửi xong mới dùng
        var g2 = goiYDau(); if (!g2) return;
        var vt = -1; S.anh.forEach(function (a, k) { if (a.id === g2.id) vt = k; });
        gui({ t: 'goiyXong', may: g2.may, khung: g2.khung, o: g2.o });
        if (vt < 0) return;
        S.act = g2.o; dat(vt); return;
    }
  });

  document.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target && e.target.id === 'ntenv') { e.preventDefault(); var b = document.querySelector('[data-k="ntenluu"]'); if (b) b.click(); } });

  // ---------- bật ----------
  function batDau(t, toiDa) {
    if (bat) return;
    bat = true; that = !!t; if (+toiDa > 1) TOI_DA = +toiDa;
    tp = that ? tpThat() : tpDemo();
    gui({ t: 'chao', ten: tenLuu() });
    // 20/12: trang ẩn (khoá màn hình, chuyển app/tab) thì thôi báo "còn đây" → quá 30 giây máy khác tự nhận nút Gửi in; mở lại thì báo ngay
    timerChao = setInterval(function () { if (!document.hidden) gui({ t: 'chao' }); }, that ? 12000 : 5000);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) gui({ t: 'chao' }); });
    if (!that && /nhom/.test(location.hash)) gia();
  }
  // 2 bạn giả lập cho bản demo: Linh vào, thả tim; Minh vào, thả tim, gợi ý ảnh cho ô
  function gia() {
    var key = 'ca_nhom_' + S.f, linh = 'linh00', minh = 'minh00';
    try { var d0 = JSON.parse(localStorage.getItem(key) || 'null'); if (d0 && d0.may[linh]) return; } catch (e) {}
    function op(o, may) { tp.op(o, may); }
    function giu(may) { setInterval(function () { op({ t: 'chao' }, may); }, 5000); }
    setTimeout(function () { op({ t: 'chao', ten: 'Linh' }, linh); giu(linh); }, 1500);
    setTimeout(function () { op({ t: 'tim', id: 'd3', on: 1 }, linh); }, 3000);
    setTimeout(function () { op({ t: 'tim', id: 'd7', on: 1 }, linh); }, 4200);
    setTimeout(function () { op({ t: 'chao', ten: 'Minh' }, minh); giu(minh); }, 4000);
    setTimeout(function () { op({ t: 'tim', id: 'd7', on: 1 }, minh); }, 5500);
    setTimeout(function () { op({ t: 'tim', id: 'd2', on: 1 }, minh); }, 6000);
    setTimeout(function () { op({ t: 'goiy', khung: S.khung, o: 1, id: 'd7', so: '07' }, minh); }, 8000);
    setTimeout(function () { op({ t: 'goiy', khung: S.khung, o: 2, id: 'd3', so: '03' }, linh); }, 11000);
  }
  return { batDau: batDau, sauVe: sauVe, dongBo: dongBo, chan: chan, nutDat: nutDat, footHtml: footHtml, timHtml: timHtml, daGui: daGui, tim: function (id, on) { if (bat) gui({ t: 'tim', id: id, on: on ? 1 : 0 }); },
    co: function () { return bat; }, laChinh: laChot, coThat: function () { return bat && that; }, guiIn: function (b) { return tp.guiIn(b); }, apDung: apDung, _me: function () { return me; } };
})();
