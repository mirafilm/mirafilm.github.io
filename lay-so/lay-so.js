// Trang bốc số THẬT – giao diện mới (29/11/2026). Logic giống index.html ?cn=CNx (veForm/laySo/xemVe/veVe/timVe/roi), chỉ đổi giao diện.
// Mã quầy, thứ tự, giờ dự kiến do máy chủ quyết định. Khoá localStorage giữ như trang cũ: bs_ma_<CN>_<ngày>, bs_k_<CN>_<ngày>, bs_dev, bs_ten, bs_sdt.
(function () {
  var E = MF.esc, api = MF.api, ls = MF.ls, Q = new URLSearchParams(location.search);
  try { var cn0 = Q.get('cn'); if (cn0) MF.pre('bsThongTin', [cn0]).catch(function () {}); } catch (e) {}
  var S = { st: 'load', cn: Q.get('cn') || '', k: Q.get('k') || '', info: null, d: null, p: 0, ten: ls('bs_ten') || '', sdt: ls('bs_sdt') || '', err: '', busy: false, tim: '', timErr: '', lb: -1, hoi: '', am: false };
  var MAS = [], TIMER = 0, DA_BAO = '', AC = null;
  function en() { return MF.L === 'en'; }
  function hom() { var d = new Date(); d = new Date(d.getTime() + (d.getTimezoneOffset() + 420) * 60000); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function dsMa() { var s = ls('bs_ma_' + S.cn + '_' + hom()); return s ? String(s).split(',').filter(String) : []; }
  function luuMa() { ls('bs_ma_' + S.cn + '_' + hom(), MAS.length ? MAS.join(',') : null); }
  function goc(t) { return String(t || '').replace(/\s*\(.*?\)\s*$/, '').trim(); }
  function kindOf(t) { var k = ''; t = goc(t); MF.BR.forEach(function (b) { b.rooms.forEach(function (r) { if (r[0] === t) k = r[1]; }); }); return k; }
  function br() { return MF.BR.filter(function (b) { return b.cn === S.cn; })[0]; }
  var LOI = [[/nhập (họ )?tên/i, 'Please enter your name'], [/Mã quầy/i, 'Counter code is incorrect – see the 4-digit code at the counter'], [/điện thoại|SĐT/i, 'Please check the phone number (Vietnamese mobile number, 10 digits)'], [/chọn phòng/i, 'Please choose a room'], [/đang bận/i, 'The system is busy – please tap again in a few seconds'], [/Mất kết nối/i, 'Connection lost – please try again'], [/quá nhiều|thử lại sau/i, 'Too many attempts – please try again later']];
  function loi(e) { var m = String((e && e.message) || e || ''); if (!en()) return m; for (var i = 0; i < LOI.length; i++) if (LOI[i][0].test(m)) return LOI[i][1]; return m; }
  var T = {
    vi: { title: 'Lấy số chờ', mine: 'Số của bạn', lead: 'Đang ở tiệm? Chọn chi nhánh và phòng để bốc số chờ.', s0: 'Chi nhánh', code: 'Mã quầy (4 số)', room: 'Phòng muốn chụp', waiting: function (n) { return n ? n + ' người đang chờ' : 'Chưa có ai chờ'; }, calling: function (x) { return 'Đang gọi số ' + x; },
      samples: function (r) { return 'Ảnh mẫu ' + r; }, name: 'Tên', phone: 'Số điện thoại', go: 'Lấy số', getting: 'Đang lấy số…', many: 'Muốn chụp nhiều phòng: lấy số xong bấm “Lấy số phòng khác”. Thông tin chỉ dùng để gọi bạn khi đến lượt.', dlok: 'Tôi đồng ý để Mirafilm dùng tên, số điện thoại để gọi tôi khi đến lượt, theo <a href="/chinh-sach/#bao-mat" target="_blank">Chính sách bảo mật</a>. Nếu dưới 16 tuổi, tôi đã được cha mẹ hoặc người giám hộ đồng ý.', eDl: 'Vui lòng đồng ý Chính sách bảo mật để lấy số', eRoom: 'Vui lòng chọn phòng', pickBr: 'Chọn chi nhánh bạn đang ở',
      have: 'Đã lấy số rồi?', haveP: 'Nhập số điện thoại đã dùng hôm nay', find: 'Xem lại số', notFound: 'Không thấy số đang chờ với SĐT này hôm nay', back: '← Về số của tôi',
      yours: 'Số của bạn', ahead: function (n) { return n ? 'Còn ' + n + ' người trước bạn' : 'Bạn là người tiếp theo!'; }, eta: 'Dự kiến tới lượt', turn: 'ĐẾN LƯỢT BẠN', turnP: 'Mời vào phòng', none: 'Chưa gọi số nào',
      done: { xong: 'Cảm ơn bạn đã chụp tại Mirafilm 💛', boqua: 'Bạn đã bị bỏ qua. Vui lòng báo nhân viên tại quầy', huy: 'Bạn đã rời hàng chờ' }, keep: 'Giữ trang này mở, trang tự cập nhật. Nếu lỡ đóng, mở lại trang và tra bằng số điện thoại.',
      name2: 'Tên', now2: 'Đang gọi', phone2: 'Số điện thoại', leave: 'Rời hàng chờ', hide: 'Ẩn số này', leaveQ: function (x) { return 'Rời hàng chờ số ' + x + '?'; }, leaveP: 'Số này sẽ bị huỷ và không lấy lại được.', stay: 'Ở lại', leaveOk: 'Rời hàng',
      sound: '🔔 Báo khi đến lượt | giữ màn hình mở', soundOn: '🔔 Đã bật báo | giữ màn hình mở', more: '+ Lấy số phòng khác', board: 'Số đang gọi', auto: function (g) { return 'Tự cập nhật | ' + g; }, codeH: 'Mã 4 số có tại quầy, hỏi nhân viên nếu chưa thấy', infoErr: 'Không tải được danh sách phòng.', retry: 'Thử lại', ttl: function (x, n) { return x + ' | ' + (n ? 'còn ' + n : 'sắp tới lượt'); }, lost: 'Mất kết nối, đang thử lại…', load: 'Đang tải…', close: 'Đóng', bell: '🔔 ĐẾN LƯỢT BẠN' },
    en: { title: 'Join the queue', mine: 'Your number', lead: 'At the studio? Choose your branch and room to join the queue.', s0: 'Branch', code: 'Counter code (4 digits)', room: 'Room', waiting: function (n) { return n ? n + ' waiting' : 'No one waiting'; }, calling: function (x) { return 'Now calling ' + x; },
      samples: function (r) { return r + ' samples'; }, name: 'Name', phone: 'Phone number', go: 'Get my number', getting: 'Getting your number…', many: 'Want more than one room? After getting a number, tap “Another room”. Your details are only used to call you when it’s your turn.', dlok: 'I agree that Mirafilm may use my name and phone number to call me when it’s my turn, as described in the <a href="/chinh-sach/#bao-mat" target="_blank">Privacy Policy</a>. If I am under 16, my parent or guardian has agreed.', eDl: 'Please accept the Privacy Policy to get a number', eRoom: 'Please choose a room', pickBr: 'Choose the branch you are at',
      have: 'Already have a number?', haveP: 'Enter the phone number you used today', find: 'Find my number', notFound: 'No active queue number found for this phone number today', back: '← Back to my number',
      yours: 'Your number', ahead: function (n) { return n ? n + (n === 1 ? ' person' : ' people') + ' ahead of you' : 'You’re next!'; }, eta: 'Estimated turn', turn: 'IT’S YOUR TURN', turnP: 'Please come to the room', none: 'No number called yet',
      done: { xong: 'Thank you for shooting at Mirafilm 💛', boqua: 'Your number was skipped – please tell the staff at the counter', huy: 'You have left the queue' }, keep: 'Keep this page open – it updates by itself. If you close it, reopen the page and look up your number by phone.',
      name2: 'Name', now2: 'Now calling', phone2: 'Phone', leave: 'Leave the queue', hide: 'Hide this number', leaveQ: function (x) { return 'Leave the queue for number ' + x + '?'; }, leaveP: 'This number will be cancelled and cannot be restored.', stay: 'Stay', leaveOk: 'Leave',
      sound: '🔔 Alert me at my turn | keep screen on', soundOn: '🔔 Alert on | keep screen on', more: '+ Another room', board: 'Now calling', auto: function (g) { return 'Auto-updating | ' + g; }, codeH: 'The 4-digit code is shown at the counter – ask our staff', infoErr: 'Could not load the room list.', retry: 'Try again', ttl: function (x, n) { return x + ' | ' + (n ? n + ' ahead' : 'next'); }, lost: 'Connection lost – retrying…', load: 'Loading…', close: 'Close', bell: '🔔 YOUR TURN' }
  };
  function nav() { var q = []; if (S.cn) q.push('cn=' + S.cn); try { history.replaceState(null, '', location.pathname + (q.length ? '?' + q.join('&') : '')); } catch (e) {} }
  function gio() { var d = new Date(); return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
  function draw(h) { document.getElementById('app').innerHTML = h; paint(); }

  // ===== Khởi động =====
  function start() {
    if (!S.cn) { S.st = 'form'; render(); return; }
    MAS = dsMa(); var t = Q.get('t'); if (t && MAS.indexOf(t) < 0) { MAS.push(t); luuMa(); }
    if (!S.k) S.k = ls('bs_k_' + S.cn + '_' + hom()) || '';
    nav();
    if (MAS.length) xemVe(); else moForm();
  }
  function moForm() {
    clearTimeout(TIMER); S.st = 'form'; S.p = 0; S.err = ''; render(); window.scrollTo(0, 0);
    if (!S.cn) return;
    var cn = S.cn;
    if (!S.info || S.info._cn !== cn) { S.info = null; api('bsThongTin', [cn], function (info) { if (S.cn !== cn) return; info._cn = cn; S.info = info; render(); }, function (e) { S.err = loi(e); render(); }); }
    taiBang();
  }
  function taiBang() {
    var cn = S.cn; api('bsBang', [cn, []], function (d) { if (S.st === 'form' && S.cn === cn && !d.loi) { S.d = d; if (dangGo() || S.lb >= 0) capNhatCho(); else render(); } }, function () {});
    clearTimeout(TIMER); TIMER = setTimeout(function () { if (S.st === 'form') taiBang(); }, 12000);
  }
  // 10/12 (góp ý Impeccable): đang gõ tên / SĐT / mã thì chỉ sửa số người chờ tại chỗ – vẽ lại cả trang làm iPhone đóng bàn phím giữa chừng
  function dangGo() { var a = document.activeElement; return !!(a && a.tagName === 'INPUT' && a.closest && a.closest('#app')); }
  function capNhatCho() { var t = T[MF.L], d = S.d; if (!d || !d.phong) return; [].forEach.call(document.querySelectorAll('#app .rm button[data-p]'), function (b) { var x = d.phong[+b.getAttribute('data-p') - 1], w = b.querySelector('.w'); if (x && w) w.innerHTML = choTxt(t, x); }); }
  function choTxt(t, x) { return '<span>' + t.waiting(x.cho || 0) + '</span>' + (x.dang ? '<span>' + t.calling(E(x.dang)) + '</span>' : ''); }
  // màn hình sáng khi đang chờ số (iPhone không rung được từ web, tiếng bíp chỉ kêu khi màn hình còn mở)
  var KHOA = null;
  function giuMan(on) { try { if (on && !KHOA && navigator.wakeLock) navigator.wakeLock.request('screen').then(function (k) { KHOA = k; k.addEventListener('release', function () { KHOA = null; }); }).catch(function () {}); else if (!on && KHOA) { KHOA.release(); KHOA = null; } } catch (e) {} }
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && S.am && S.st === 've') giuMan(true); });
  function laySo() {
    grab(); var t = T[MF.L]; S.err = '';
    if (!S.p) { S.err = t.eRoom; render(); return; }
    if (!S.dl) { S.err = t.eDl; render(); return; }   // 09/12 Luật BVDLCN: đồng ý xử lý dữ liệu (ô không tích sẵn)
    var dv = ls('bs_dev'); if (!dv) { dv = Date.now().toString(36) + Math.random().toString(36).slice(2, 10); ls('bs_dev', dv); }
    S.busy = true; render();
    api('bsLaySo', [S.cn, S.k.trim(), S.p, S.ten, S.sdt, dv], function (r) {
      S.busy = false; window.mfSK && mfSK('bs_lay_so_xong'); if (MAS.indexOf(r.ma) < 0) MAS.push(r.ma); luuMa(); ls('bs_k_' + S.cn + '_' + hom(), S.k.trim()); ls('bs_ten', S.ten); ls('bs_sdt', S.sdt); xemVe();
    }, function (e) { S.busy = false; S.err = loi(e); render(); });
  }
  function timVe() {
    grab(); S.timErr = ''; render();
    api('bsTimVe', [S.cn, S.tim], function (ma) {
      if (!ma) { S.timErr = T[MF.L].notFound; render(); return; }
      String(ma).split(',').forEach(function (m) { if (m && MAS.indexOf(m) < 0) MAS.push(m); }); luuMa(); xemVe();
    }, function (e) { S.timErr = loi(e); render(); });
  }
  // ===== Xem số: tự cập nhật 8 giây khi còn số đang chờ / đang gọi =====
  function xemVe() {
    clearTimeout(TIMER); if (S.st !== 've') { S.st = 've'; S.d = null; S.hoi = ''; render(); window.scrollTo(0, 0); }
    api('bsBang', [S.cn, MAS], veVe, function () { S.mat = true; render(); });
    TIMER = setTimeout(function () { if (S.st === 've') xemVe(); }, 8000);
  }
  function veVe(d) {
    if (S.st !== 've' || d.loi) return; S.mat = false;
    var con = (d.ve || []).filter(function (v) { return v.tt !== 'khong'; });
    MAS = con.map(function (v) { return v.ma; }); luuMa();
    if (!con.length) { moForm(); return; }
    S.d = d; S.con = con; render();
    var den = '', sap = '', hd = false;
    con.forEach(function (v) { if (v.tt === 'cho') { hd = true; if (v.truoc <= 1) sap += v.ma + v.truoc; } else if (v.tt === 'goi') { hd = true; den += v.ma; } else if (v.tt === 'boqua') hd = true; });
    var c0 = con.filter(function (v) { return v.tt === 'cho'; })[0];
    if (den) { bao('den' + den, [500, 200, 500, 200, 500]); document.title = T[MF.L].bell; } else { document.title = c0 ? T[MF.L].ttl(c0.nhan, c0.truoc) : T[MF.L].mine + ' – Mirafilm'; if (sap) bao('sap' + sap, [200, 100, 200]); }
    if (!hd) { clearTimeout(TIMER); giuMan(false); }
  }
  function boVe(ma) { MAS = MAS.filter(function (m) { return m !== ma; }); luuMa(); if (MAS.length) xemVe(); else moForm(); }
  function roi(ma) { S.hoi = ''; api('bsRoiHang', [ma], function () { boVe(ma); }, function (e) { S.err = loi(e); render(); }); }
  function beep() { if (!AC) return; [0, 0.35, 0.7].forEach(function (t) { var o = AC.createOscillator(), g = AC.createGain(); o.frequency.value = 880; o.connect(g); g.connect(AC.destination); g.gain.setValueAtTime(.25, AC.currentTime + t); o.start(AC.currentTime + t); o.stop(AC.currentTime + t + .2); }); }
  function bao(loai, rung) { if (DA_BAO === loai) return; DA_BAO = loai; try { navigator.vibrate && navigator.vibrate(rung); } catch (e) {} if (S.am) beep(); }
  function grab() { var a = document.getElementById('ma'); if (a) { S.k = a.value; S.ten = document.getElementById('ten').value; S.sdt = document.getElementById('sdt').value; var q = document.getElementById('okdl'); S.dl = !!(q && q.checked); } var t = document.getElementById('tim'); if (t) S.tim = t.value; }

  // ===== Vẽ =====
  function head(t) { return MF.bar() + MF.header(t, '/'); }
  function render() { var t = T[MF.L]; if (S.st === 've') return veSo(t); if (S.st === 'load') return draw(head(t.title) + '<div class="load">' + t.load + '</div>'); veForm(t); }
  function veForm(t) {
    var b = br(), info = S.info, d = S.d, h = head(t.title);
    h += '<div style="padding:20px 16px 8px;display:flex;flex-direction:column;gap:14px">' + (MAS.length ? '<button type="button" class="lnk" id="back" style="align-self:flex-start;padding:0">' + t.back + '</button>' : '') + '<p class="small muted" style="margin:0">' + t.lead + '</p>' +
      '<h2 class="lbl">' + t.s0 + '</h2><div class="seg">' + MF.BR.map(function (x) { return '<button type="button" class="choice' + (x.cn === S.cn ? ' on' : '') + '" aria-pressed="' + (x.cn === S.cn) + '" data-cn="' + x.cn + '"><b>' + x.dn + '</b><em>' + MF.tp() + '</em><span>' + E(MF.tr(x.street)) + '</span></button>'; }).join('') + '</div>';
    if (!S.cn) { draw(h + '<div class="small muted">' + t.pickBr + '</div></div>'); return; }
    h += '<h2 class="lbl" style="margin-top:6px">' + t.code + '</h2><div class="otp" id="otp"><i></i><i></i><i></i><i></i><input id="ma" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="one-time-code" aria-label="' + t.code + '" aria-describedby="ma-h" value="' + E(S.k) + '"></div><span class="xs muted" id="ma-h" style="margin-top:-6px">' + t.codeH + '</span>';
    h += '<h2 class="lbl" style="margin-top:6px">' + t.room + '</h2>';
    if (!info) h += S.err ? '<div class="box err-box" role="alert" style="margin:0"><b>' + t.infoErr + '</b><span class="small muted">' + E(S.err) + '</span><button type="button" class="pill line" id="rinfo">' + t.retry + '</button>' + MF.lienHe() + '</div>' : '<div class="small muted">' + t.load + '</div>';
    else {
      // 02/01/2027 (Hào): bấm phòng nào thì toàn bộ ảnh mẫu phòng đó mở ngay dưới phòng đó, không phải vuốt; chạm ảnh để phóng to
      var P = S.p ? info.phong[S.p - 1] : '', ph = P ? (MF.PH[goc(P)] || []) : [], mt = P ? MF.R.moTa(kindOf(P)) : '';
      var xem = (ph.length ? '<div class="gal c' + (ph.length === 4 ? 2 : ph.length > 6 ? 4 : 3) + '" id="gal" role="group" aria-label="' + E(t.samples(goc(P))) + '">' + ph.map(function (id, i) { return '<button type="button" data-lb="' + i + '" aria-label="' + E(t.samples(goc(P))) + ' ' + (i + 1) + '"><img src="' + MF.img(id) + '" alt=""></button>'; }).join('') + '</div>' : '') + (mt ? '<span class="xs muted">' + E(mt) + '</span>' : '');
      h += '<div class="rm">' + info.phong.map(function (ten, i) {
        var p = i + 1, x = d && d.phong && d.phong[i], k = kindOf(ten), a = (MF.PH[goc(ten)] || [])[0];
        return '<button type="button" data-p="' + p + '" aria-pressed="' + (S.p === p) + '" class="' + (S.p === p ? 'on' : '') + '">' + (a ? '<img src="' + MF.img(a) + '" alt="" loading="lazy">' : '') + '<b>' + E(goc(ten)) + '</b><small>' + MF.R.loai(k) + '</small>' + (x ? '<small class="w">' + choTxt(t, x) + '</small>' : '') + '</button>' + (S.p === p ? xem : '');
      }).join('') + '</div>';
    }
    h += '<div class="haiO"><label class="fld"><span class="small muted">' + t.name + '</span><input id="ten" autocomplete="name" maxlength="40" value="' + E(S.ten) + '"></label>' +
      '<label class="fld"><span class="small muted">' + t.phone + '</span><input id="sdt" type="tel" inputmode="numeric" maxlength="11" autocomplete="tel" placeholder="09xxxxxxxx" value="' + E(S.sdt) + '"></label></div>' +
      '<label class="chk dlok"><input type="checkbox" id="okdl"' + (S.dl ? ' checked' : '') + '><span class="small">' + t.dlok + '</span></label>' +
      (S.err && info ? '<div class="err" role="alert">' + E(S.err) + '</div>' : '') +
      '<button type="button" class="pill gold ico" id="go"' + (S.busy || !info ? ' disabled' : '') + '>' + (S.busy ? t.getting : t.go) + '<span class="ic">' + MF.IC.ve + '</span></button><span class="xs muted">' + t.many + '</span></div>';
    h += '<div class="pane" style="margin:16px 16px 28px"><h3>' + t.have + '</h3><span class="xs muted">' + t.haveP + '</span><div class="row2"><input id="tim" type="tel" inputmode="numeric" maxlength="11" value="' + E(S.tim) + '"><button type="button" class="pill line" id="find" style="height:44px;padding:0 16px">' + t.find + '</button></div>' + (S.timErr ? '<span class="err">' + E(S.timErr) + '</span>' : '') + '</div>';
    if (S.lb >= 0 && P && ph[S.lb]) h += '<div class="lb"><div class="row" style="padding:16px;color:#F1E6CC"><span>' + E(goc(P)) + ' | ' + (S.lb + 1) + '/' + ph.length + '</span><button type="button" class="lbtn" data-lbx aria-label="' + t.close + '" style="font-size:24px">×</button></div><div class="lbK"><img src="' + MF.img(ph[S.lb], true) + '" alt="" draggable="false"></div><div style="display:flex;justify-content:center;gap:24px;padding:16px"><button type="button" class="lbtn" data-lbs="-1" aria-label="' + (en() ? 'Previous photo' : 'Ảnh trước') + '">‹</button><button type="button" class="lbtn" data-lbs="1" aria-label="' + (en() ? 'Next photo' : 'Ảnh sau') + '">›</button></div></div>';
    var gx = document.getElementById('gal'), keep = gx ? gx.scrollLeft : 0; draw(h); var g2 = document.getElementById('gal'); if (g2 && S._keep) g2.scrollLeft = keep; S._keep = false;
  }
  function bang(t, d) { return '<div style="padding:0 16px 32px;display:flex;flex-direction:column;gap:12px"><h2 class="lbl">' + t.board + '</h2><div class="bang">' + d.phong.map(function (p) { return '<div><span>' + E(goc(p.ten)) + '</span><b>' + (p.dang ? E(p.dang) : '–') + '</b><small>' + t.waiting(p.cho || 0) + '</small></div>'; }).join('') + '</div><span class="xs muted">' + t.auto(gio()) + '</span></div>'; }
  function veSo(t) {
    var b = br(), h = MF.bar() + '<div class="top"><a href="/" aria-label="Mirafilm" style="color:inherit;display:flex">' + MF.LOGO + '</a><div style="display:flex;align-items:center;gap:12px">' + (S.mat ? '<span class="now">' + t.lost + '</span>' : '') + MF.langToggle() + '</div></div>';
    if (!S.d) { draw(h + '<div class="load">' + t.load + '</div>'); return; }
    var sdt = String(S.sdt || '').replace(/\D/g, '');
    h += '<div class="tks">' + S.con.map(function (v) {
      var right = '', cls = '', act = '';
      if (v.tt === 'cho') { right = '<div class="ah">' + t.ahead(v.truoc) + '</div>' + (v.eta ? '<div class="eta">' + t.eta + '<b>~ ' + E(v.eta) + '</b></div>' : ''); act = '<button type="button" data-roi="' + E(v.ma) + '" data-nhan="' + E(v.nhan) + '">' + t.leave + '</button>'; }
      else if (v.tt === 'goi') { cls = ' den'; right = '<div class="ah">' + t.turn + '</div><div class="eta">' + t.turnP + '<b>' + E(goc(v.phong)) + '</b></div>'; }
      else { right = '<div class="ah" style="font-size:19px">' + (t.done[v.tt] || v.tt) + '</div>'; if (v.tt !== 'boqua') act = '<button type="button" data-an="' + E(v.ma) + '">' + t.hide + '</button>'; }
      return '<div class="tk vt' + cls + '"><div class="in"><span class="ad">' + E(b ? MF.tr(b.addr) + ', ' + MF.tr(b.ward) : (S.d.ten || '')) + '</span><h1 class="nm">' + E(goc(v.phong)) + '</h1></div>' +
        '<div class="ve-so"><div><div class="lab">' + t.yours + '</div><div class="no">' + E(v.nhan) + '</div></div><span class="vl"></span><div>' + right + '</div></div>' +
        '<p class="note">' + t.keep + '</p><div class="cut" data-khia></div>' +
        '<div class="meta"><div><div class="k">' + t.name2 + '</div><div class="v">' + E(v.ten || S.ten) + '</div></div><div><div class="k">' + t.now2 + '</div><div class="v">' + (v.dangGoi ? E(v.dangGoi) : '–') + '</div></div><div><div class="k">' + t.phone2 + '</div><div class="v">' + (sdt ? '•••• ' + E(sdt.slice(-4)) : '–') + '</div></div></div>' +
        (act ? '<div class="act">' + act + '</div>' : '') + '</div>';
    }).join('') + '</div>';
    if (S.hoi) h += '<div class="ask" style="margin-top:16px"><b>' + t.leaveQ(E(S.hoiN)) + '</b><span class="small muted">' + t.leaveP + '</span><div class="row2"><button type="button" class="pill line" id="stay">' + t.stay + '</button><button type="button" class="pill red" id="roiok" style="border:1.5px solid #E4776A;background:none;color:#F3A196">' + t.leaveOk + '</button></div></div>';
    if (S.err) h += '<div class="err" style="margin:12px 16px 0">' + E(S.err) + '</div>';
    h += '<div class="acts" style="padding-bottom:12px"><button type="button" class="pill line" id="am"' + (S.am ? ' disabled' : '') + '>' + (S.am ? t.soundOn : t.sound).replace(/ \| (.+)$/, '<small>$1</small>') + '</button><button type="button" class="pill gold ico" id="more">' + t.more + '<span class="ic">' + MF.IC.ve + '</span></button></div>';
    if (S.d.phong) h += bang(t, S.d);
    draw(h);
  }
  function paint() { var inp = document.getElementById('ma'); if (!inp) return; var v = inp.value.replace(/\D/g, '').slice(0, 4); inp.value = v; S.k = v; var c = document.querySelectorAll('#otp i'), f = document.activeElement === inp; for (var i = 0; i < 4; i++) { c[i].textContent = v[i] || ''; c[i].className = f && i === Math.min(v.length, 3) ? 'cur' : ''; } }
  document.addEventListener('input', function (e) { if (e.target.id === 'ma') paint(); else if (e.target.id === 'ten') S.ten = e.target.value; else if (e.target.id === 'sdt') S.sdt = e.target.value; });   // 09/12: giữ chữ đang gõ khi bảng tự tải lại 12 giây/lần
  document.addEventListener('change', function (e) { if (e.target.id === 'okdl') S.dl = e.target.checked; });
  document.addEventListener('focusin', paint); document.addEventListener('focusout', function () { setTimeout(paint, 0); });
  document.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b || b.disabled) return; var d = b.dataset, t = T[MF.L];
    if (d.cn) { grab(); if (d.cn !== S.cn) { S.cn = d.cn; S.info = null; S.d = null; MAS = dsMa(); S.k = ls('bs_k_' + S.cn + '_' + hom()) || ''; nav(); } moForm(); }
    else if (d.p) { var y = b.getBoundingClientRect().top; grab(); S.p = +d.p; S.err = ''; S.lb = -1; render(); var nut = document.querySelector('#app .rm button[data-p="' + d.p + '"]'); if (nut) scrollBy({ top: nut.getBoundingClientRect().top - y, behavior: 'instant' }); }
    else if (d.lb) { grab(); S.lb = +d.lb; S._keep = true; render(); }
    else if (d.lbx !== undefined) { S.lb = -1; S._keep = true; render(); }
    else if (d.lbs) { var P = S.info.phong[S.p - 1], n = (MF.PH[goc(P)] || []).length; S.lb = (S.lb + +d.lbs + n) % n; S._keep = true; render(); }
    else if (b.id === 'go') laySo();
    else if (b.id === 'find') timVe();
    else if (b.id === 'back') xemVe();
    else if (d.roi) { S.hoi = d.roi; S.hoiN = d.nhan; render(); setTimeout(function () { var a = document.querySelector('.ask'); if (a) a.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 30); }
    else if (b.id === 'stay') { S.hoi = ''; render(); }
    else if (b.id === 'roiok') roi(S.hoi);
    else if (d.an) boVe(d.an);
    else if (b.id === 'more') moForm();
    else if (b.id === 'rinfo') { S.err = ''; S.info = null; moForm(); }
    else if (b.id === 'am') { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); S.am = true; beep(); giuMan(true); render(); } catch (x) {} }
  });
  MF.page(function () { if (!S._started) { S._started = true; start(); } else render(); });
})();
