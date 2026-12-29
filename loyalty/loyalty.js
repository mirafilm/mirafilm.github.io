/* Trang tra số Khách hàng thân thiết | Loyalty Program (15/12/2026, Hào "OK triển khai").
   Khách gõ số → btKq { lenh: 'xem' } (Turnstile + giới hạn lượt tra ở máy chủ). Không hiện tên, chỉ 3 số cuối. "Xoá số của tôi" bấm 2 bước.
   Mốc và quà đọc từ máy chủ (gốc ở cau-hinh/mirafilm.json › loyalty). Chưa tra số thì hiện lộ trình quà lấy thẳng từ cấu hình, không tô vạch (30/12). #demo = dữ liệu mẫu để xem giao diện. */
(function () {
  var E = MF.esc, DEMO = location.hash === '#demo';
  var S = { sdt: '', dang: false, d: null, bang: 'pb', xoa: false, vao: false, loi: '', daXoa: false };
  var T = {
    vi: { title: 'Khách hàng thân thiết', h1: '<span class="nw">Khách hàng thân thiết</span>', lead: 'Xem số lượt đã tích và quà của bạn.', phone: 'Số điện thoại', hint: 'Số đã lưu ở máy chụp, album hoặc quầy.', bad: 'Số điện thoại cần 10 chữ số, bắt đầu bằng 0.', go: 'Kiểm tra',
      num: function (s) { return 'Số ••• ' + s; }, luot: ' lượt', pb: 'Photobooth', sb: 'Selfbooth', gift: function (n) { return n > 1 ? 'Bạn có ' + n + ' quà chưa dùng' : 'Bạn có 1 quà chưa dùng'; }, noGift: 'Chưa có quà', han: function (d) { return 'Dùng tới ' + d; },
      how: { pb: 'Ở màn Thanh toán của máy chụp, chọn tab <span class="nw">Khách hàng thân thiết</span> rồi nhập số điện thoại của bạn.', sb: 'Báo số điện thoại của bạn ở quầy khi thanh toán gói Selfbooth.' },
      next: function (n, m, q) { return '<span class="nw">Còn ' + n + ' lượt nữa tới mốc ' + m + ':</span> <span class="nw">' + q.charAt(0).toLowerCase() + q.slice(1) + '.</span>'; },
      vong: function (v) { return 'Vòng ' + v; }, used: 'Đã dùng', wait: 'Chưa dùng', het: 'Hết hạn', left: function (n) { return 'Còn ' + n + ' lượt'; },
      none: 'Số này chưa có lượt nào', noneP: '<span class="nw">Sau buổi chụp tới, quét QR album</span> <span class="nw">hoặc nhập số ở màn Thanh toán</span> <span class="nw">để tích lượt đầu tiên.</span>',
      keep: 'Tiệm chỉ lưu tên và số này để tính lượt.', del: 'Xoá số của tôi', delQ: function (s) { return 'Xoá số ••• ' + s + ' khỏi chương trình?'; }, delP: function (n) { return (n ? n + ' lượt và quà chưa dùng' : 'Lượt và quà chưa dùng') + ' sẽ mất, không lấy lại được.'; }, giu: 'Giữ lại', xoa: 'Xoá hẳn',
      daXoa: 'Đã xoá số khỏi chương trình.', lo: 'Lộ trình quà tặng', loP: 'Chụp đủ số lượt dưới đây là có quà.', loA: 'Các mốc có quà: lượt ', home: 'Về trang chủ Mirafilm', cs: 'Chính sách', loiMang: 'Chưa kết nối được. Thử lại sau ít phút.' },
    en: { title: 'Loyalty Program', h1: 'Loyalty Program', lead: 'See your visits and rewards.', phone: 'Phone number', hint: 'The number you saved at the booth, in your album or at the counter.', bad: 'Phone numbers have 10 digits and start with 0.', go: 'Check',
      num: function (s) { return 'Number ••• ' + s; }, luot: ' visits', pb: 'Photobooth', sb: 'Selfbooth', gift: function (n) { return n > 1 ? 'You have ' + n + ' unused rewards' : 'You have 1 unused reward'; }, noGift: 'No reward yet', han: function (d) { return 'Valid until ' + d; },
      how: { pb: 'On the booth Payment screen, pick the Loyalty Program tab and enter your phone number.', sb: 'Give your phone number at the counter when you pay for Selfbooth.' },
      next: function (n, m, q) { return '<span class="nw">' + n + ' more ' + (n === 1 ? 'visit' : 'visits') + ' to milestone ' + m + ':</span> <span class="nw">' + q.charAt(0).toLowerCase() + q.slice(1) + '.</span>'; },
      vong: function (v) { return 'Round ' + v; }, used: 'Used', wait: 'Unused', het: 'Expired', left: function (n) { return n + ' to go'; },
      none: 'No visits on this number yet', noneP: 'After your next session, scan the album QR or enter your number on the Payment screen.',
      keep: 'We only keep your name and number to count visits.', del: 'Delete my number', delQ: function (s) { return 'Delete ••• ' + s + ' from Loyalty Program?'; }, delP: function (n) { return (n ? n + ' visits and unused rewards' : 'Visits and unused rewards') + ' will be lost for good.'; }, giu: 'Keep', xoa: 'Delete',
      daXoa: 'Your number has been deleted.', lo: 'Rewards by visit', loP: 'Reach these visit counts to earn a reward.', loA: 'Rewards at visits ', home: 'Mirafilm home', cs: 'Policy', loiMang: 'Could not connect. Please try again shortly.' }
  };
  function so(s) { s = String(s || '').replace(/\D/g, ''); if (/^84\d{9}$/.test(s)) s = '0' + s.slice(2); return /^0\d{9}$/.test(s) ? s : ''; }
  function ten(m) { var x = m && m.ten; return x ? (x[MF.L] || x.vi || '') : ''; }
  function tenG(m) { return E(ten(m)).replace(/(\+ .*|\S+ \S+)$/, function (c) { return c.replace(/ /g, '\u00a0'); }); }   // giữ liền cụm cuối ("miễn phí", "+ 1 móc khoá"): không rớt một từ xuống dòng dưới
  function ngay(s) { var p = String(s || '').split('-'); return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : s; }
  function moTa(m) { var x = m && m.mo_ta; return x ? (x[MF.L] || x.vi || '') : ''; }
  // Thanh lộ trình: các mốc cách đều như máy booth, vạch vàng nhích theo lượt giữa hai mốc. n = null: chưa tra số, không tô
  function thanh(ds, n, nhan) {
    var N = ds.length, tl = 0, truoc = 0;
    if (n) ds.forEach(function (m, i) { if (n >= m.luot) tl = i + 1; else if (n > truoc) tl = i + (n - truoc) / (m.luot - truoc); truoc = m.luot; });
    return '<div class="ly-bar" role="img" aria-label="' + E(nhan) + '"><i style="width:' + (tl / N * 100) + '%"></i>' + ds.map(function (m, i) { return '<b class="' + (n && n >= m.luot ? 'da' : '') + '" style="left:' + ((i + 1) / N * 100) + '%">' + m.luot + '</b>'; }).join('') + '</div>';
  }
  function tab(t, dem) {
    return '<div class="ly-tab">' + ['pb', 'sb'].map(function (k) { return '<button type="button" data-bang="' + k + '" class="' + (k === S.bang ? 'on' : '') + '" aria-pressed="' + (k === S.bang) + '">' + t[k] + (dem ? ' | ' + S.d[k].n : '') + '</button>'; }).join('') + '</div>';
  }
  function loTrinh(t) {
    var c = (MF.CFG && MF.CFG.loyalty) || {}, ds = c['moc_' + S.bang] || [];
    if (!c.bat || !ds.length) return '';
    return '<section class="ly-kq ly-lo"><h2>' + t.lo + '</h2><p class="small muted" style="margin:-8px 0 0">' + t.loP + '</p>' + tab(t) + thanh(ds, null, t.loA + ds.map(function (m) { return m.luot; }).join(', ')) +
      '<ul class="ly-ds">' + ds.map(function (m) { return '<li><span class="m">' + m.luot + '</span><span class="q">' + tenG(m) + (moTa(m) ? '<small>' + E(moTa(m)) + '</small>' : '') + '</span></li>'; }).join('') + '</ul></section>';
  }
  function ket(t) {
    var b = S.bang, x = S.d[b], ds = x.moc || [], max = ds.length ? ds[ds.length - 1].luot : 1, n = x.n_vong;
    var qua = x.qua || [], con = qua.filter(function (q) { return !q.dung && !q.qua_han; });
    var li = ds.map(function (m) {
      var q = qua.filter(function (z) { return z.moc === m.luot && z.vong === x.vong; })[0], c = '', s;
      if (q && q.dung) { c = 'xong'; s = t.used; } else if (q && q.qua_han) { c = 'xong'; s = t.het; } else if (q) { c = 'cho'; s = t.wait; } else s = m.luot > n ? t.left(m.luot - n) : t.used;
      return '<li class="' + c + '"><span class="m">' + m.luot + '</span><span class="q">' + tenG(m) + '</span><span class="c">' + s + '</span></li>';
    }).join('');
    var mq = function (q) { return ds.filter(function (m) { return m.luot === q.moc; })[0]; };
    var hop = con.length ? '<h3>' + t.gift(con.length) + '</h3>' + con.map(function (q) { var m = mq(q) || {}; return '<div class="ly-qua"><div class="ten">' + E(ten(m)) + '</div>' + (m.mo_ta ? '<div class="han">' + E(m.mo_ta[MF.L] || m.mo_ta.vi) + '</div>' : '') + '<div class="han">' + t.han(ngay(q.het)) + '</div><div class="cach">' + t.how[b] + '</div></div>'; }).join('') : '<h3>' + t.noGift + '</h3>';
    var ke = x.ke, mk = ke && ds.filter(function (m) { return m.luot === ke.luot; })[0];
    return '<div class="ly-kq' + (S.vao ? ' vao' : '') + '">' + tab(t, true) +
      '<div class="top2"><span>' + t.num(E(S.d.sdt3)) + (x.vong > 1 ? ' | ' + t.vong(x.vong) : '') + '</span><b>' + x.n + '<span class="small muted" style="font-family:var(--mono)">' + t.luot + '</span></b></div>' + hop +
      thanh(ds, n, n + '/' + max) +
      (ke && mk ? '<p class="small" style="margin:0">' + t.next(ke.con, ke.luot, ten(mk)) + '</p>' : '') + '<ul class="ly-ds">' + li + '</ul></div>';
  }
  function render() {
    var t = T[MF.L], bad = !!S.loi, ok = !!so(S.sdt);
    var h = MF.bar() + MF.header('').replace(MF.LOGO, '<a class="ly-logo" href="/" aria-label="' + t.home + '"><img src="/chon-anh/logo.png" width="137" height="72" alt="Mirafilm Photobooth"></a>') + '<div class="ly"><h1 class="ly-h1">' + t.h1 + '</h1><p class="small muted lead">' + t.lead + '</p>' +
      '<label class="fld"><span class="small muted">' + t.phone + '</span><input id="sdt" type="tel" inputmode="numeric" maxlength="14" autocomplete="tel" placeholder="09xxxxxxxx" value="' + E(S.sdt) + '"' + (bad ? ' class="bad" aria-invalid="true"' : '') + ' aria-describedby="sdt-h"></label>' +
      '<span class="xs muted hint' + (bad ? ' bad' : '') + '" id="sdt-h" style="margin-top:-6px" aria-live="polite">' + (bad ? E(S.loi) : t.hint) + '</span>' +
      '<button type="button" class="pill gold ico" id="go"' + (!ok || S.dang ? ' disabled' : '') + '>' + t.go + '<span class="ic">' + MF.IC.tim + '</span></button></div>';
    if (S.daXoa) h += '<div class="ly-kq' + (S.vao ? ' vao' : '') + '" style="text-align:center"><h3>' + t.daXoa + '</h3></div>' + loTrinh(t);
    else if (S.d && !S.d.co) h += '<div class="ly-kq' + (S.vao ? ' vao' : '') + '" style="text-align:center"><h3>' + t.none + '</h3><p class="small" style="margin:0">' + t.noneP + '</p></div>' + loTrinh(t);
    else if (S.d) {
      h += ket(t);
      h += S.xoa ? '<div class="pane ly-xoa"><h3>' + t.delQ(E(S.d.sdt3)) + '</h3><span class="small">' + t.delP(S.d.pb.n + S.d.sb.n) + '</span><div class="row2"><button type="button" class="pill line" data-l="giu">' + t.giu + '</button><button type="button" class="pill do" data-l="xoa"' + (S.dang ? ' disabled' : '') + '>' + t.xoa + '</button></div></div>'
        : '<p class="ly-chan">' + t.keep + ' <button type="button" class="lnk" data-l="hoi">' + t.del + '</button> | <a class="lnk" href="/chinh-sach/#khach-than-thiet">' + t.cs + '</a></p>';
    } else h += loTrinh(t);
    var a = document.activeElement && document.activeElement.id === 'sdt', pos = a ? document.activeElement.selectionStart : 0;
    document.getElementById('app').innerHTML = h; document.title = t.title + ' | Mirafilm';
    if (a) { var i = document.getElementById('sdt'); i.focus(); try { i.setSelectionRange(pos, pos); } catch (e) { } }
    S.vao = false;
  }
  function goi(lenh, xong) {
    var s = so(S.sdt); if (!s) { S.loi = T[MF.L].bad; render(); return; }
    S.dang = true; render();
    if (DEMO) { setTimeout(function () { S.dang = false; xong(lenh === 'xoa' ? { xoa: true } : mau(s)); }, 300); return; }
    MF.api('btKq', [{ lenh: lenh, sdt: s }], function (d) { S.dang = false; xong(d); }, function (e) { S.dang = false; S.loi = e && e.message && !/kết nối/i.test(e.message) ? e.message : T[MF.L].loiMang; render(); });
  }
  function mau(s) {   // #demo
    var moc = (MF.CFG && MF.CFG.loyalty) || {}, mk = function (ds) { return (ds || []).map(function (m) { return { luot: m.luot, ten: m.ten, mo_ta: m.mo_ta }; }); };
    if (s.slice(-1) === '0') return { co: false };
    return { co: true, sdt3: s.slice(-3), pb: { n: 7, vong: 1, n_vong: 7, moc: mk(moc.moc_pb), qua: [{ moc: 3, vong: 1, dung: 1 }, { moc: 5, vong: 1, het: '2027-02-12' }], ke: { luot: 10, con: 3 } },
      sb: { n: 2, vong: 1, n_vong: 2, moc: mk(moc.moc_sb), qua: [], ke: { luot: 3, con: 1 } } };
  }
  document.addEventListener('input', function (e) {
    if (e.target.id !== 'sdt') return; S.sdt = e.target.value; S.loi = '';
    var g = document.getElementById('go'); if (g) g.disabled = !so(S.sdt) || S.dang;
    var hn = document.getElementById('sdt-h'); if (hn && hn.classList.contains('bad')) { hn.classList.remove('bad'); hn.textContent = T[MF.L].hint; e.target.classList.remove('bad'); e.target.removeAttribute('aria-invalid'); }
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.id === 'sdt') { e.preventDefault(); var g = document.getElementById('go'); if (g && !g.disabled) g.click(); } });
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-bang]'); if (b) { S.bang = b.getAttribute('data-bang'); render(); return; }
    if (e.target.closest('#go')) { S.xoa = false; S.daXoa = false; goi('xem', function (d) { S.d = d; S.vao = true; if (d.co && !d.pb.n && d.sb.n) S.bang = 'sb'; render(); }); return; }
    var l = e.target.closest('[data-l]'); if (!l) return; var c = l.getAttribute('data-l');
    if (c === 'hoi') { S.xoa = true; render(); return; }
    if (c === 'giu') { S.xoa = false; render(); return; }
    if (c === 'xoa') goi('xoa', function () { S.d = null; S.xoa = false; S.daXoa = true; S.vao = true; S.sdt = ''; render(); });
  });
  MF.page(render);
})();
