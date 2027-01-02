// Trang chủ điện ảnh – dùng chung cho demo/cinema.html và trang chủ thật /trang-chu/ (MF.LIVE)
(function () {
  // Đường dẫn: bản demo → các trang demo; trang thật (MF.LIVE) → luồng thật trong index.html (?view=dat, ?cn=CNx)
  function cnOf(id) { var b = MF.BR.filter(function (x) { return x.id === id; })[0]; return b ? b.cn : ''; }
  function lDat(id) { return MF.LIVE ? '/dat-lich/' + (id ? '?cn=' + cnOf(id) : '') : 'dat-lich.html' + (id ? '?cn=' + id : ''); }
  function lRoom(id, r) { return MF.LIVE ? '/phong/?cn=' + cnOf(id) + '&r=' + encodeURIComponent(r) : 'phong.html?r=' + encodeURIComponent(r); }
  var fTab = 'pb', fSize = '2x6', fList = [], fIdx = -1;
  var NB = ' ', printed = false;
  var T = {
    vi: { pres: 'Mirafilm giới thiệu', by: 'Sản xuất bởi', at: 'Chiếu tại', l1: 'Đi chụp', l2: 'photobooth', l3: 'không?', lead: 'Khám phá những không gian chụp ảnh được thiết kế độc bản tại MIRAFILM, lấy cảm hứng từ điện ảnh, kiến trúc và văn hóa đại chúng.',
      book: 'Đặt lịch', queue: 'Lấy số chờ', genre: 'Thể loại', genreV: 'Photobooth<br>Self-booth', show: 'Hôm nay', open: 'Đang mở', shut: 'Đã đóng cửa', rooms: 'Phòng', roomsV: function (n) { return n + ' phòng'; },
      from: 'từ ', cb: function (n) { return n + ' combo ảnh'; }, now: 'Đang chiếu', see: 'Xem phòng', front: 'Mặt tiền tiệm ', price: 'Giá chụp', ticket: 'Mirafilm · Vé chụp', perS: 'Góc chụp ngang', regular: 'Thường', small: '2 tấm nhỏ <em class="kt">(5×15' + NB + 'cm)</em>', large: '2 tấm lớn <em class="kt">(10×15' + NB + 'cm)</em>', oh: 'Overhead (chụp góc cao)', extra: 'In thêm (photobooth)', extraSb: 'In thêm (self-booth)', exS: 'tấm nhỏ, 2 tấm', exL: 'tấm lớn, 1 tấm', sb: 'Self-booth (chụp không giới hạn)', min: ' phút', sbx: 'in thêm / combo', cod: 'Giữ vé này trong đầu, đặt lịch bên dưới',
      frames: 'Khung ảnh', swipe: 'Lướt sang phải để xem thêm khung →', frame: 'Khung', sbNote: 'Chọn khung và ghép ảnh ngay trên điện thoại sau khi chụp. In màu hoặc trắng đen cả tấm.', slots: function (n) { return n + ' ô ảnh'; }, close: 'Đóng', prev: 'Ảnh trước', next: 'Ảnh sau', cast: 'Chi nhánh', dir: 'Chỉ đường', bookHere: 'Đặt lịch ở đây', hours: 'Giờ mở cửa', d1: 'Thứ Hai – Thứ Năm', d2: 'Thứ Sáu', d3: 'Thứ Bảy, Chủ Nhật', fin: '', priceS: 'Bảng giá', skip: 'Bỏ qua' },
    en: { pres: 'Mirafilm presents', by: 'Produced by', at: 'Now showing in', l1: 'Shall we', l2: 'photobooth', l3: 'tonight?', lead: 'Discover one-of-a-kind photo spaces at MIRAFILM, inspired by cinema, architecture and pop culture.',
      book: 'Book a session', queue: 'Join the queue', genre: 'Genre', genreV: 'Photobooth<br>Self-booth', show: 'Today', open: 'Open now', shut: 'Closed', rooms: 'Rooms', roomsV: function (n) { return n + ' rooms'; },
      from: 'from ', cb: function (n) { return n + ' print set' + (n > 1 ? 's' : ''); }, now: 'Now showing', see: 'See room', front: 'Storefront, ', price: 'Prices', ticket: 'Mirafilm · Photo ticket', perS: 'Eye-level shots', regular: 'Regular', small: '2 small strips <em class="kt">(5×15' + NB + 'cm)</em>', large: '2 large prints <em class="kt">(10×15' + NB + 'cm)</em>', oh: 'Overhead – high-angle shots', extra: 'Extra prints (photobooth)', extraSb: 'Extra prints (self-booth)', exS: 'small, 2 strips', exL: 'large, 1 print', sb: 'Self-booth – unlimited shots', min: ' min', sbx: 'extra print set', cod: 'Keep this ticket in mind, book below',
      frames: 'Frames', swipe: 'Swipe for more frames →', frame: 'Frame', sbNote: 'Pick a frame and place your photos on your phone after the shoot. Print in colour or black & white.', slots: function (n) { return n + ' photo slots'; }, close: 'Close', prev: 'Previous photo', next: 'Next photo', cast: 'Locations', dir: 'Directions', bookHere: 'Book here', hours: 'Opening hours', d1: 'Monday – Thursday', d2: 'Friday', d3: 'Saturday, Sunday', fin: '', priceS: 'Prices', skip: 'Skip' }
  };
  var pin = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/></svg>';
  function chev(d) { return '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + (d < 0 ? 'M15 18l-6-6 6-6' : 'M9 18l6-6-6-6') + '"/></svg>'; }
  var arrow = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M6 13l6 6 6-6"/></svg>';
  // Mở màn: chỉ lần đầu trong phiên, chạm để bỏ qua, tắt nếu máy đang giảm chuyển động
  function intro() {
    var seen = false; try { seen = sessionStorage.getItem('mf_intro') === '1'; sessionStorage.setItem('mf_intro', '1'); } catch (e) {}
    if (seen || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var d = document.createElement('div'); d.className = 'intro'; d.setAttribute('aria-hidden', 'true');
    d.innerHTML = MF.LOGO + '<span class="cr">' + T[MF.L].pres + '</span>';
    document.body.appendChild(d); document.body.classList.add('mo-man');   // 14/12: credits trang chủ đợi màn đen tắt rồi mới lên (cinema.css mục 14/12)
    var end = function () { d.classList.add('out'); setTimeout(function () { d.remove(); }, 400); };
    d.addEventListener('click', end); setTimeout(end, 650);   // 10/12: rút từ 1,5 s xuống 0,65 s (khách từ TikTok/Instagram tưởng web lỗi)
  }
  // giá thấp nhất của 1 loại phòng (đọc mirafilm.json)
  function tuGia(k) { var G = MF.CFG.gia; return k === 'sb' ? Math.min.apply(null, MF.R.goi().map(function (p) { return p.gia; })) : (G[k] || G.pb).nho; }
  function render() {
    var t = T[MF.L], E = MF.esc, m = MF.money, G = MF.CFG.gia, R = MF.R;
    var n = 0; MF.BR.forEach(function (b) { n += b.rooms.length; });
    var hours = MF.CFG.gio_mo_cua, open = Math.min.apply(null, hours.map(function (g) { return g.mo; })), close = Math.max.apply(null, hours.map(function (g) { return g.dong; }));
    // 10/12 (góp ý Impeccable): hero ghi giờ HÔM NAY theo giờ VN + đang mở/đã đóng (trước ghi 9:00–23:00 gộp cả tuần, sai vào ngày thường)
    var vn = new Date(Date.now() + (new Date().getTimezoneOffset() + 420) * 60000), thuNay = vn.getDay(), phutNay = vn.getHours() * 60 + vn.getMinutes(), gNay = hours.filter(function (g) { return g.thu.indexOf(thuNay) >= 0; })[0] || hours[0], moNay = phutNay >= gNay.mo && phutNay < gNay.dong;
    var hero = MF.PH['The Spotlight'][0];
    var h = MF.bar();
    h += '<section class="hero"><div class="shot"><img src="' + MF.img(hero, 'm') + '" srcset="' + MF.srcset(hero) + '" sizes="(min-width: 1024px) 50vw, (max-width: 480px) 100vw, 480px" alt="" fetchpriority="high"><div class="grain" aria-hidden="true"></div></div><div class="top2">' +
      '<div class="hbar">' + MF.LOGO + navPC(t) + MF.langToggle().replace('class="lang', 'class="lang cl') + '</div>' +
      '<div class="credits"><div class="cr">' + t.by + '<b>Mirafilm</b></div><div class="cr r">' + t.at + '<b>' + MF.BR.map(function (b) { return b.d; }).join(' | ') + '</b><b>' + MF.tp() + '</b></div></div></div>' +
      '<div class="hbody"><h1 class="h1c" aria-label="' + E(MF.tr(MF.CFG.thuong_hieu.tieu_de)) + '"><span class="a" aria-hidden="true">PHOTOBOOTH,</span><span class="cin" aria-hidden="true"><span class="b foil">Cinema.</span><span class="m">but make it</span></span></h1>' +
      '<p class="lead2">' + E(MF.tr(MF.CFG.thuong_hieu.mo_ta)) + '</p>' +
      '<div class="cta2"><a class="tk bgold" href="' + lDat() + '">' + t.book + '</a><a class="tk bline" href="' + (MF.LIVE ? '#lay-so' : 'lay-so.html') + '" data-q>' + t.queue + '</a></div>' +
      '<div class="credrow"><div class="cr">' + t.genre + '<b>' + t.genreV + '</b></div><div class="cr">' + (moNay ? t.open : t.shut) + '<b>' + R.hm(gNay.mo) + ' – ' + R.hm(gNay.dong) + '</b></div><div class="cr">' + t.rooms + '<b>' + t.roomsV(n) + '</b></div></div>' +
      '<a class="scrollcue" href="#dang-chieu" aria-label="' + t.now + '">' + arrow + '</a></div></section>';
    // 28/12: mỗi chi nhánh 1 thẻ mặt tiền (để khách nhận ra tiệm), hàng poster nhỏ ở mép dưới là các phòng của chi nhánh đó
    h += '<section class="wall" id="dang-chieu"><div class="sechead"><h2 class="h2c disp">' + t.now + '</h2></div><div class="rapds">' + MF.BR.map(function (b) {
      return '<article class="rapc" id="tiem-' + b.id + '" data-cn="' + b.id + '" aria-label="Mirafilm ' + b.ten + '">' +
        (b.mt ? '<div class="mt"><img loading="lazy" decoding="async" src="' + MF.img(b.mt.anh, 'm') + '" alt="' + t.front + b.ten + '"></div>' : '') +
        '<div class="rn"><h3 class="disp">' + b.ten + '</h3><p class="dc">' + E(MF.tr(b.addr) + ', ' + MF.tr(b.ward).replace(/ \(.*$/, '').replace(/^P\. /, 'Phường ')) + '</p>' +
        '<div class="aps" style="--n:' + b.rooms.length + '">' + b.rooms.map(function (r) {
          var ps = MF.PH[r[0]] || [], ten = r[0].replace(/^The /, ''), loai = E(MF.tr(MF.KIND[r[1]]).replace(/^.*\((.*)\)$/, '$1'));
          return '<a class="pf" data-r="' + E(r[0]) + '" data-i="0" href="' + lRoom(b.id, r[0]) + '" aria-label="' + E(r[0]) + ', ' + loai + ', ' + t.see + '"><span class="ph"><img class="on" loading="lazy" decoding="async" src="' + MF.img(ps[0]) + '" alt="" style="object-position:' + canh(ps[0]) + '"></span><span class="tp disp" translate="no"><i>The</i>' + E(ten) + '</span><span class="lp">' + loai + '</span></a>';
        }).join('') + '</div>' +
        '<div class="nutr"><a class="pill line" target="_blank" rel="noopener" href="' + b.map + '">' + pin + t.dir + '</a><a class="pill gold" href="' + lDat(b.id) + '">' + t.book + '</a></div></div></article>';
    }).join('') + '</div></section>';
    var li = function (a, b) { return '<div class="pl"><span>' + a + '</span><i></i><b>' + b + '</b></div>'; };
    h += '<section class="booth" id="bang-gia"><div class="sechead" style="padding:0"><h2 class="h2c disp">' + t.price + '</h2></div><div class="slot" aria-hidden="true"></div><div class="paperwrap"><div class="paper' + (printed ? ' out' : '') + '" id="paper">' +
      '<h3>Photobooth - ' + t.regular + '</h3><div class="pr">' + t.perS + '</div>' + li(t.small, m(G.pb.nho)) + li(t.large, m(G.pb.lon)) + '<hr>' +
      '<h3>Photobooth - Overhead</h3><div class="pr">' + t.oh + '</div>' + li(t.small, m(G.oh.nho)) + li(t.large, m(G.oh.lon)) + '<hr>' +
      '<div class="sub">' + t.extra + '</div>' + li(t.exS, '+' + m(G.in_them_pb.nho_2_tam)) + li(t.exL, '+' + m(G.in_them_pb.lon_1_tam)) + '<hr>' +
      '<h3>Self-booth</h3><div class="pr">' + t.sb + '</div>' + R.goi().map(function (p) { return li(p.phut + t.min + ' | ' + t.cb(p.combo) + R.bai(p.combo, 'nho'), m(p.gia)); }).join('') + (R.moTa('combo_ngan') ? '<div class="pr cbT">' + E(R.moTa('combo_ngan')) + '</div>' : '') + '<hr><div class="sub">' + t.extraSb + '</div>' + li(t.cb(1), '+' + m(G.in_them_sb_moi_combo)) +
      lyTem() + '<div class="bars" aria-hidden="true"></div><div class="ctr">MF · ' + R.hm(open).replace(':', '') + ' · ' + R.hm(close).replace(':', '') + ' · ADMIT ONE</div></div></div></section>';
    var KA = MF.CFG.khung_anh, nh = KA.photobooth.filter(function (x) { return x.kho === fSize; })[0];
    h += '<section class="frm" id="khung"><div class="sechead"><h2 class="h2c disp">' + t.frames + '</h2></div>' +
      '<div class="ftab" role="tablist"><button type="button" data-ft="pb" class="' + (fTab === 'pb' ? 'on' : '') + '">Photobooth</button><button type="button" data-ft="sb" class="' + (fTab === 'sb' ? 'on' : '') + '">Self-booth</button></div>';
    if (fTab === 'pb') {
      h += '<div class="fsz">' + KA.photobooth.map(function (x) { return '<button type="button" data-fs="' + x.kho + '" class="' + (x.kho === fSize ? 'on' : '') + '">' + x[MF.L] + '</button>'; }).join('') + '</div>' +
        '<div class="fgrid ' + (fSize === '2x6' ? 'c4' : fSize === '6x4' ? 'c2' : 'c3') + '" id="fgrid">' + Array.apply(null, Array(nh.so_luong)).map(function (_, k) { var f = '../khung/pb/' + fSize + '-' + ('0' + (k + 1)).slice(-2); return '<button type="button" data-fz="' + f + '.webp" aria-label="' + t.frame + ' ' + (k + 1) + '"><img loading="lazy" decoding="async" src="' + f + '_s.webp" alt=""></button>'; }).join('') + '</div><p class="fhint">' + t.swipe + '</p>';
    } else {
      h += '<div class="fgrid fset" id="fgrid">' + KA.selfbooth.map(function (x, k) { var f = '../khung/sb/' + x.anh.replace(/\.jpg$/, ''); return '<button type="button" data-fz="' + f + '.webp" aria-label="' + t.frame + ' ' + (k + 1) + '"><img loading="lazy" decoding="async" src="' + f + '_s.webp" alt=""></button>'; }).join('') + '</div><p class="fhint">' + t.swipe + '</p>';
    }
    h += '</section>';
    h += duongDi();
    h += '<section class="endc" id="gio-mo-cua">' +
      '<div><h2 class="h2c disp etl">' + t.hours + '</h2><div class="hrsg">' + hours.map(function (g) { return '<div class="hrow' + (g === gNay ? ' nay' : '') + '"><span>' + (g.thu.length === 4 ? t.d1 : g.thu.length === 1 ? t.d2 : t.d3) + '</span><b>' + R.hm(g.mo) + ' – ' + R.hm(g.dong) + '</b></div>'; }).join('') + '</div></div>'+ '</section>';
    // 09/12: trang thật dùng chân trang gộp chung/phap-ly.js (logo + doanh nghiệp + liên hệ + chính sách); foot2 chỉ còn ở bản demo
    if (!MF.LIVE) h += '<footer class="foot2">' + MF.LOGO.replace('class="mf"', 'class="mf" style="height:36px"') + '<span><a href="mailto:contact@mirafilm.vn">contact@mirafilm.vn</a><br><a target="_blank" rel="noopener" href="https://www.instagram.com/mirafilm.vn/">Instagram</a> | <a target="_blank" rel="noopener" href="https://www.tiktok.com/@mirafilm.vn">TikTok</a></span></footer>';
      '<div class="frow fsmall"><span><a href="mailto:contact@mirafilm.vn">contact@mirafilm.vn</a></span><span><a target="_blank" rel="noopener" href="https://www.instagram.com/mirafilm.vn/">Instagram</a> · <a target="_blank" rel="noopener" href="https://www.tiktok.com/@mirafilm.vn">TikTok</a></span></div>' +
      '<div class="fcopy">© ' + new Date().getFullYear() + ' Mirafilm Photobooth · TP HCM</div></footer>';
    document.getElementById('app').innerHTML = h;
    nutMenu(); if (document.querySelector('.mnu')) moMenu(true);
    watch(); veTiem(); chayAnh();
  }
  // 29/12 (Hào): ảnh mẫu trong poster phòng tự đổi 4 giây/lần, mờ chồng ảnh mới lên ảnh cũ.
  // Chỉ chạy ở hàng poster đang trên màn hình, ảnh sau tải xong mới đổi. Máy bật giảm chuyển động hoặc tiết kiệm dữ liệu: đứng yên ảnh đầu.
  var DOI_ANH = 4000, ioAnh = null, henAnh = [];
  function chayAnh() {
    henAnh.splice(0).forEach(clearInterval); if (ioAnh) { ioAnh.disconnect(); ioAnh = null; }
    if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches || (navigator.connection && navigator.connection.saveData)) return;
    var hen = henAnh, hang = document.querySelectorAll('.aps');
    ioAnh = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var i = [].indexOf.call(hang, e.target); clearInterval(hen[i]);
        if (e.isIntersecting) hen[i] = setInterval(function () { if (!document.hidden) [].forEach.call(e.target.querySelectorAll('.pf'), doiAnh); }, DOI_ANH);
      });
    }, { threshold: .3 });
    [].forEach.call(hang, function (x) { ioAnh.observe(x); });
  }
  function canh(id) { var x = (MF.CFG.canh_anh_poster || {})[id]; return (x === undefined ? 50 : x) + '% 25%'; }
  function doiAnh(a) {
    var ds = MF.PH[a.getAttribute('data-r')] || [], o = a.querySelector('.ph'); if (ds.length < 2 || a._tai) return;
    var i = (+a.getAttribute('data-i') + 1) % ds.length, im = new Image();
    a._tai = true; im.alt = ''; im.style.objectPosition = canh(ds[i]); im.decoding = 'async';
    var xong = function () { a._tai = false; a.setAttribute('data-i', i); };   // ảnh hỏng cũng tính là đã qua, lượt sau thử ảnh kế
    im.onload = function () { xong(); o.appendChild(im); setTimeout(function () { while (o.children.length > 1) o.removeChild(o.firstChild); }, 900); };
    im.onerror = xong; im.src = MF.img(ds[i]);
  }
  // Quay lại từ trang phòng (/#dang-chieu): về đúng thẻ tiệm vừa xem, không về thẻ đầu tiên
  // Cấu hình mới về làm trang vẽ lại, thẻ có thể đổi chiều cao: khách chưa cuộn đi thì canh lại lần nữa
  var tiemVe = null, yVe = -1;
  function veTiem() {
    if (tiemVe === null) {
      tiemVe = '';
      var nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
      if (location.hash !== '#dang-chieu' || (nav && nav.type !== 'navigate')) return;
      try { tiemVe = sessionStorage.getItem('mf_br') || ''; sessionStorage.removeItem('mf_br'); } catch (e) {}
      if (!document.getElementById('tiem-' + tiemVe)) { tiemVe = ''; return; }
      history.replaceState(history.state, '', '#tiem-' + tiemVe);
    } else if (!tiemVe || Math.abs(window.scrollY - yVe) > 2) return;
    var c = document.getElementById('tiem-' + tiemVe); if (!c) return;
    c.scrollIntoView({ block: 'start', behavior: 'instant' }); yVe = window.scrollY;
  }
  // Vé in ra khi cuộn tới; thanh đặt lịch hiện khi đã qua poster đầu
  // Viền chỉ bên trong đi theo đúng hình vé (góc khuyết + khía giữa cạnh)
  // Vẽ viền vé (thẻ .tk) trên trang chủ – khác hình MF.ve (thẻ .vt ở đặt lịch / bốc số)
  function veVienVe() {
    Array.prototype.forEach.call(document.querySelectorAll('.tk'), function (b) {
      var w = b.offsetWidth, h = b.offsetHeight, d = 6, r = 6, k = 4, x0 = d, y0 = d, x1 = w - d, y1 = h - d, ym = h / 2;
      var p = 'M' + (x0 + r) + ' ' + y0 + 'H' + (x1 - r) + 'A' + r + ' ' + r + ' 0 0 0 ' + x1 + ' ' + (y0 + r) + 'V' + (ym - k) + 'A' + k + ' ' + k + ' 0 0 0 ' + x1 + ' ' + (ym + k) + 'V' + (y1 - r) +
        'A' + r + ' ' + r + ' 0 0 0 ' + (x1 - r) + ' ' + y1 + 'H' + (x0 + r) + 'A' + r + ' ' + r + ' 0 0 0 ' + x0 + ' ' + (y1 - r) + 'V' + (ym + k) + 'A' + k + ' ' + k + ' 0 0 0 ' + x0 + ' ' + (ym - k) + 'V' + (y0 + r) + 'A' + r + ' ' + r + ' 0 0 0 ' + (x0 + r) + ' ' + y0 + 'Z';
      var o = b.querySelector('svg.ln'); if (!o) { b.insertAdjacentHTML('beforeend', '<svg class="ln" aria-hidden="true"><path fill="none" stroke-width="1.5"/></svg>'); o = b.querySelector('svg.ln'); }
      o.setAttribute('viewBox', '0 0 ' + w + ' ' + h); o.firstChild.setAttribute('d', p);
    });
  }
  window.addEventListener('resize', function () { veVienVe(); });
  function keep(fn) { var y = window.scrollY; fn(); window.scrollTo(0, y); }
  function showF() {
    var o = document.querySelector('.flb'); if (!o) { o = document.createElement('div'); o.className = 'flb'; document.body.appendChild(o); }
    var t = T[MF.L];
    o.innerHTML = '<img src="' + fList[fIdx] + '" alt=""><div class="bar2"><button type="button" data-fn="-1" aria-label="' + t.prev + '">‹</button><span>' + (fIdx + 1) + ' | ' + fList.length + '</span><button type="button" data-fn="1" aria-label="' + t.next + '">›</button><button type="button" data-fx aria-label="' + t.close + '">×</button></div>';
  }
  function watch() {
    veVienVe(); if (document.fonts) document.fonts.ready.then(veVienVe);
    var p = document.getElementById('paper');
    if (p && !printed && 'IntersectionObserver' in window) { var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { printed = true; p.classList.add('out'); io.disconnect(); } }, { threshold: .15 }); io.observe(p.parentNode); } else if (p) p.classList.add('out');
  }
  var raf = 0;
  window.addEventListener('scroll', function () { if (raf) return; raf = requestAnimationFrame(function () { raf = 0; var d = document.getElementById('dock'); if (d) d.classList.toggle('on', window.scrollY > window.innerHeight * .75); document.body.classList.toggle('cuon', window.scrollY > 24); }); }, { passive: true });
  // Trang thật: "Lấy số chờ" mở bảng chọn chi nhánh → ?cn=CNx (luồng bốc số thật, cần mã quầy 4 số)
  // Menu trang chủ (☰ góc trên phải, luôn hiện): Đặt lịch · Lấy số chờ · Xem lại lịch đã đặt · các mục trong trang
  // 15/12: lối vào trang Khách hàng thân thiết (/loyalty/): 1 mục trong menu ☰ + 1 dòng cuống vé ở cuối bảng giá. Ẩn khi loyalty.bat = false. Chữ quà lấy từ mốc đầu tiên trong cấu hình.
  function lyCfg() { var L = MF.CFG && MF.CFG.loyalty; return L && L.bat ? L : null; }
  function lyQua() { var L = lyCfg(), q = L && L.moc_pb && L.moc_pb[0]; return q ? { n: q.luot, ten: MF.tr(q.ten) } : null; }
  function lyMenu(I) {
    var q = lyQua(); if (!q) return ''; var vi = MF.L === 'vi';
    return '<a class="mi" href="/loyalty/">' + I('<rect x="3" y="8" width="18" height="13" rx="1.5"/><path d="M12 8v13M3 12h18M12 8c-1.5-3-5-4-5-1.5S10 8 12 8Zm0 0c1.5-3 5-4 5-1.5S14 8 12 8Z"/>') + '<span>' + (vi ? 'Khách hàng thân thiết' : 'Loyalty Program') + '<small>' + (vi ? 'Đạt mốc, nhận quà' : 'Reach a milestone, get a gift') + '</small></span></a>';
  }
  function lyTem() {
    var q = lyQua(); if (!q) return ''; var vi = MF.L === 'vi';
    return '<a class="lytem" href="/loyalty/"><span class="k">' + (vi ? 'Khách quen' : 'Loyalty') + '</span><span class="v">' + (vi ? 'Lượt thứ ' + q.n + ' được ' + q.ten.toLowerCase() : 'Visit ' + q.n + ': ' + q.ten.toLowerCase()) + '</span><span class="x">' + (vi ? 'Xem quà và tra lượt tích →' : 'See gifts and check your visits →') + '</span></a>';
  }
  // 02/01/2027: đường đi theo mốc + chỗ gửi xe từng chi nhánh (mirafilm.json › chi_nhanh[].duong_di {vi,en}, gui_xe [{ten, ghi, ban_do}]). Chưa chi nhánh nào có dữ liệu thì không hiện mục này.
  function cnDuong() { return ((MF.CFG && MF.CFG.chi_nhanh) || []).filter(function (x) { return x.duong_di || (x.gui_xe || []).length; }); }
  function coDuong() { return cnDuong().length > 0; }
  var DIEM = null;
  function diem(cn) { var d = DIEM && DIEM[cn]; return d ? '<a class="ddG" target="_blank" rel="noopener" href="' + MF.esc(d.link) + '">' + (MF.L === 'vi' ? String(d.sao).replace('.', ',') + ' sao trên Google | ' + d.so + ' đánh giá' : d.sao + ' stars on Google | ' + d.so + ' reviews') + '</a>' : ''; }
  var ddMo = 0;   // điện thoại: mỗi lần hiện 1 chi nhánh cho trang khỏi dài, máy tính hiện cả 3
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-dd]'); if (!b) return; ddMo = +b.getAttribute('data-dd');
    [].forEach.call(document.querySelectorAll('[data-dd]'), function (x, i) { x.setAttribute('aria-pressed', i === ddMo); });
    [].forEach.call(document.querySelectorAll('.ddT'), function (x, i) { x.classList.toggle('on', i === ddMo); });
  });
  function duongDi() {
    var ds = cnDuong(), vi = MF.L === 'vi', E = MF.esc; if (!ds.length) return '';
    return '<section class="ddi" id="duong-di"><div class="sechead"><h2 class="h2c disp">' + (vi ? 'Đường đi' : 'Directions') + '</h2></div>' + (ds.length > 1 ? '<div class="ddN">' + ds.map(function (x, i) { return '<button type="button" data-dd="' + i + '" aria-pressed="' + (i === ddMo) + '"><b>' + E((MF.BR.filter(function (b) { return b.cn === x.ma_noi_bo; })[0] || {}).dn || x.quan) + '</b>' + E(MF.tr(x.duong)) + '</button>'; }).join('') + '</div>' : '') + '<div class="ddL">' + ds.map(function (x, i) {
      return '<article class="ddT' + (i === ddMo ? ' on' : '') + '">' + (MF.soDo ? MF.soDo(x.ma_noi_bo) : '') + '<h3 class="disp">' + E(MF.tr(x.dia_chi)) + '</h3><span data-diem="' + x.ma_noi_bo + '">' + diem(x.ma_noi_bo) + '</span>' + (x.duong_di ? '<p>' + E(MF.tr(x.duong_di)) + '</p>' : '') +
        ((x.gui_xe || []).length ? '<h4>' + (vi ? 'Chỗ gửi xe' : 'Parking') + '</h4><ul>' + x.gui_xe.map(function (g) { return '<li><b>P</b><div><strong>' + E(MF.tr(g.ten)) + '</strong>' + (g.ghi ? '<span>' + E(MF.tr(g.ghi)) + '</span>' : '') + (g.ban_do ? '<a target="_blank" rel="noopener" href="' + E(g.ban_do) + '">' + (vi ? 'Mở bản đồ chỗ gửi xe' : 'Open parking on the map') + '</a>' : '') + '</div></li>'; }).join('') + '</ul>' : '') +
        '<a class="pill line" target="_blank" rel="noopener" href="' + E(x.ban_do) + '">' + (vi ? 'Mở Google Maps' : 'Open Google Maps') + '</a></article>';
    }).join('') + '</div></section>';
  }
  function layDiem() {
    if (!MF.CFG.diem_google || MF.CFG.diem_google.bat !== true || !coDuong()) return;
    MF.api('btDiemGoogle', [], function (d) {
      DIEM = {}; MF.CFG.chi_nhanh.forEach(function (x) { var k = d && d[x.ma_noi_bo]; if (k && k.so > 0) DIEM[x.ma_noi_bo] = { sao: +k.sao, so: +k.so, link: x.ban_do }; });
      [].forEach.call(document.querySelectorAll('[data-diem]'), function (e) { e.innerHTML = diem(e.getAttribute('data-diem')); });
    }, function () {});
  }
  MF.ready(layDiem);
  // 02/01: mục trên thanh đầu trang, chỉ có ở giao diện máy tính (CSS .navPC)
  function muc() { var vi = MF.L === 'vi'; return [['#dang-chieu', vi ? 'Chi nhánh | phòng' : 'Locations | rooms'], ['#bang-gia', vi ? 'Giá chụp' : 'Prices'], ['#khung', vi ? 'Khung ảnh' : 'Frames']].concat(coDuong() ? [['#duong-di', vi ? 'Đường đi | gửi xe' : 'Directions | parking']] : [], [['#gio-mo-cua', vi ? 'Giờ mở cửa' : 'Opening hours']]); }
  function navPC(t) { return document.documentElement.classList.contains('pc') ? '<nav class="navPC">' + muc().map(function (x) { return '<a href="' + x[0] + '">' + x[1] + '</a>'; }).join('') + MF.nutHoi('nutHoi') + '<a class="dat" href="' + lDat() + '">' + t.book + '</a></nav>' : ''; }
  function menuHTML() {
    var vi = MF.L === 'vi', I = function (d) { return '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; };
    var cal = I('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>'), tix = I('<path d="M3 8a2 2 0 0 0 2-2h14a2 2 0 0 0 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 0-2 2H5a2 2 0 0 0-2-2v-2a2 2 0 0 0 0-4Z"/><path d="M13 6v12" stroke-dasharray="2 2"/>'), srch = I('<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>');
    var sec = muc();
    return '<div class="mnu" role="dialog" aria-modal="true" aria-label="Menu"><div class="mbox">' +
      '<a class="mi gold" href="' + lDat() + '">' + cal + '<span>' + (vi ? 'Đặt lịch' : 'Book a session') + '</span></a>' +
      '<a class="mi" href="' + (MF.LIVE ? '#lay-so' : 'lay-so.html') + '" data-q>' + tix + '<span>' + (vi ? 'Lấy số chờ' : 'Join the queue') + '<small>' + (vi ? 'Cần mã quầy 4 số, có tại quầy' : 'Needs the 4-digit code shown at the counter') + '</small></span></a>' +
      '<a class="mi" href="' + (MF.LIVE ? '/dat-lich/#tra-cuu' : lDat()) + '">' + srch + '<span>' + (vi ? 'Xem lại / dời lịch đã đặt' : 'View or reschedule my booking') + '<small>' + (vi ? 'Tra bằng số điện thoại' : 'Look up by phone number') + '</small></span></a>' +
      lyMenu(I) + MF.nutHoi('mi') +
      '<div class="msec">' + sec.map(function (x) { return '<a href="' + x[0] + '" data-mx>' + x[1] + '</a>'; }).join('') + '</div>' +
      '<div class="msoc"><a target="_blank" rel="noopener" href="https://www.instagram.com/mirafilm.vn/">Instagram</a><span>|</span><a target="_blank" rel="noopener" href="https://www.tiktok.com/@mirafilm.vn">TikTok</a></div></div></div>';
  }
  function moMenu(on) { var m = document.querySelector('.mnu'), b = document.getElementById('mnb'); if (m) m.remove(); if (on) document.body.insertAdjacentHTML('beforeend', menuHTML()); if (b) { b.setAttribute('aria-expanded', on ? 'true' : 'false'); b.classList.toggle('on', !!on); } }
  function nutMenu() { if (document.getElementById('mnb')) return; document.body.insertAdjacentHTML('beforeend', '<button type="button" class="mnb" id="mnb" aria-label="Menu" aria-expanded="false"><i></i><i></i><i></i></button>'); }
  function bangLaySo() {
    var vi = MF.L === 'vi', E = MF.esc;
    var h = '<div class="qsh" role="dialog" aria-modal="true"><div class="qbox"><div class="qt">' + (vi ? 'Lấy số chờ' : 'Join the queue') + '</div><p>' + (vi ? 'Cần mã quầy 4 số, có tại quầy (hỏi nhân viên nếu chưa thấy)' : 'You need the 4-digit code shown at the counter (ask our staff)') + '</p>' +
      MF.BR.map(function (b) { return '<a class="pill line" href="/lay-so/?cn=' + b.cn + '"><b>' + b.ten + '</b>' + E(MF.tr(b.street)) + '</a>'; }).join('') +
      '<button type="button" class="qx" data-qx>' + (vi ? 'Đóng' : 'Close') + '</button></div></div>';
    document.body.insertAdjacentHTML('beforeend', h);
  }
  document.addEventListener('click', function (e) {
    if (e.target.closest('#mnb')) { moMenu(!document.querySelector('.mnu')); return; }
    if (e.target.closest('[data-mx],.mnu [data-hoi]')) { moMenu(false); return; }
    if (e.target.classList.contains('mnu')) { moMenu(false); return; }
    if (MF.LIVE && e.target.closest('[data-q]')) { e.preventDefault(); moMenu(false); bangLaySo(); return; }
    if (e.target.closest('[data-qx]') || e.target.classList.contains('qsh')) { var q = document.querySelector('.qsh'); if (q) q.remove(); return; }
    var ft = e.target.closest('[data-ft]'); if (ft) { fTab = ft.getAttribute('data-ft'); keep(render); return; }
    var fs = e.target.closest('[data-fs]'); if (fs) { fSize = fs.getAttribute('data-fs'); keep(render); return; }
    var fz = e.target.closest('[data-fz]'); if (fz) { fList = [].map.call(fz.parentNode.querySelectorAll('[data-fz]'), function (b) { return b.getAttribute('data-fz'); }); fIdx = fList.indexOf(fz.getAttribute('data-fz')); showF(); return; }
    var fn = e.target.closest('[data-fn]'); if (fn) { fIdx = (fIdx + +fn.getAttribute('data-fn') + fList.length) % fList.length; showF(); return; }
    if (e.target.closest('[data-fx]') || e.target.classList.contains('flb')) { var o = document.querySelector('.flb'); if (o) o.remove(); return; } });
  // 10/12 (góp ý Impeccable): phím Esc đóng menu / bảng lấy số / khung phóng to; ← → chuyển khung; vuốt ngang trên khung phóng to
  document.addEventListener('keydown', function (e) {
    var o = document.querySelector('.flb');
    if (e.key === 'Escape') { if (o) o.remove(); else if (document.querySelector('.qsh')) document.querySelector('.qsh').remove(); else if (document.querySelector('.mnu')) { moMenu(false); var b = document.getElementById('mnb'); if (b) b.focus(); } }
    else if (o && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { fIdx = (fIdx + (e.key === 'ArrowLeft' ? -1 : 1) + fList.length) % fList.length; showF(); }
  });
  var vx = null;
  document.addEventListener('touchstart', function (e) { vx = e.target.closest && e.target.closest('.flb img') ? e.touches[0].clientX : null; }, { passive: true });
  document.addEventListener('touchend', function (e) { if (vx === null) return; var d = e.changedTouches[0].clientX - vx; vx = null; if (Math.abs(d) > 40 && fList.length) { fIdx = (fIdx + (d > 0 ? -1 : 1) + fList.length) % fList.length; showF(); } }, { passive: true });
  MF.ready(intro);
  MF.page(render);
  document.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('a[href*="dat-lich"],a[href*="/phong/"]'); if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || a.target === '_blank') return; a.classList.add('dang-mo'); setTimeout(function () { a.classList.remove('dang-mo'); }, 4000); });
  window.addEventListener('pageshow', function () { [].forEach.call(document.querySelectorAll('a.dang-mo'), function (a) { a.classList.remove('dang-mo'); }); });
})();
