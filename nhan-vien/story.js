// Tab Ca › thẻ "Ảnh story trong ca" (10/12, Hào duyệt demo): album của chi nhánh từ đầu ca + khách đã đồng ý cho đăng chưa (khách tự bấm trên album /a/).
// Nhân viên: hỏi khách khi đưa ảnh, mời bấm Đồng ý cuối album; gắn sao "Đẹp" để quản lý đăng trước; "QR album" cho khách quét lại.
// Máy chủ: btNV 'storyCa' {cn} → {tu, ds:[{id, phong, gio, mo, anh, chon, tag, dep, tt, kf}]} · 'storyDep' {cn, album, bat}
(function () {
  var A = null, CN = '', DS = [], MO_HET = false, $ = function (i) { return document.getElementById(i); };
  function e(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var SAO = function (d) { return '<svg width="15" height="15" viewBox="0 0 24 24" fill="' + (d ? 'currentColor' : 'none') + '" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/></svg>'; };
  function chip(x) {
    var c = '';
    if (x.chon === 'dong_y') c = '<span class="sc xanh">Khách đồng ý</span>';
    else if (x.chon === 'chinh_sau') c = x.kf ? '<span class="sc xanh">Đồng ý | đã gửi ' + x.kf + ' tệp chỉnh</span>' : '<span class="sc vang">Đồng ý | chờ ảnh chỉnh</span>';
    else if (x.chon === 'khong' || x.chon === 'rut') c = '<span class="sc cam">Khách không đồng ý</span>';
    else c = '<span class="sc">' + (x.mo ? 'Chưa trả lời | mở album ' + x.mo + ' lần' : 'Chưa mở album') + '</span>';
    if (x.tt === 'da_dang' && (x.chon === 'dong_y' || x.chon === 'chinh_sau')) c += ' <span class="sc xanh">Đã đăng</span>';
    return c;
  }
  function ve() {
    var k = $('theStory'); if (!k) return;
    var dy = DS.filter(function (x) { return x.chon === 'dong_y' || x.chon === 'chinh_sau'; }).length, hien = MO_HET ? DS : DS.slice(0, 5);
    var h = '<div class="hang2"><h2>Ảnh story trong ca</h2><span class="cai">' + DS.length + ' album | ' + dy + ' đồng ý</span></div>' +
      '<p class="cai" style="margin:0 0 6px"><span class="nw">Hỏi khách khi đưa ảnh,</span> <span class="nw">mời bấm "Đồng ý" cuối album.</span> <span class="nw">Gắn sao album đẹp</span> <span class="nw">để quản lý đăng trước.</span></p>';
    if (!DS.length) h += '<p class="cai" style="margin:6px 0 0">Chưa có album nào trong ca.</p>';
    h += '<ul class="st-ds">' + hien.map(function (x) {
      var dong = x.chon === 'dong_y' || x.chon === 'chinh_sau', nut = '';
      if (dong) nut = '<button type="button" class="st-n' + (x.dep ? ' on' : '') + '" data-dep="' + e(x.id) + '" aria-pressed="' + !!x.dep + '">' + SAO(!!x.dep) + 'Đẹp</button>';
      else if (!x.chon) nut = '<button type="button" class="st-n" data-qr="' + e(x.id) + '">QR album</button>';
      return '<li>' + (x.anh ? '<img loading="lazy" src="' + e(A.API + '/f/' + x.id + '/' + x.anh) + '" alt="">' : '<span class="st-a"></span>') +
        '<div class="st-g"><b>' + e(String(x.phong || '').replace(/^The /, '')) + ' | ' + e(x.gio) + '</b><div>' + chip(x) + '</div></div>' + nut + '</li>';
    }).join('') + '</ul>';
    if (DS.length > 5) h += '<button type="button" class="st-them" id="stThem">' + (MO_HET ? 'Thu gọn' : 'Xem thêm ' + (DS.length - 5) + ' album') + '</button>';
    k.innerHTML = h; k.classList.remove('an');
    if ($('stThem')) $('stThem').onclick = function () { MO_HET = !MO_HET; ve(); };
    [].forEach.call(k.querySelectorAll('[data-dep]'), function (b) {
      b.onclick = function () {
        var id = b.getAttribute('data-dep'), x = DS.filter(function (y) { return y.id === id; })[0], bat = !x.dep; b.disabled = true;
        A.nv('storyDep', { cn: CN, album: id, bat: bat }).then(function (d) { x.dep = d.dep; ve(); }, function (er) { b.disabled = false; alertNho(er.message); });
      };
    });
    [].forEach.call(k.querySelectorAll('[data-qr]'), function (b) { b.onclick = function () { qr(b.getAttribute('data-qr')); }; });
  }
  function alertNho(t) { if (window.MF_NUT) { window.MF_NUT.bao(t); return; } var b = $('bao'); if (b) { b.textContent = t || ''; b.classList.remove('ok'); } }
  function qr(id) {
    var url = 'https://mirafilm.vn/a/#' + id, m = document.createElement('div');
    m.className = 'st-qr'; m.innerHTML = '<div class="the" style="text-align:center;background:#F1EDE2;color:#141110"><b style="font-size:18px">Quét để mở album</b><div id="stQR" style="display:flex;justify-content:center;margin:16px 0"></div><div style="font-size:13px">Mời khách bấm "Đồng ý" cuối album</div><div style="font-size:13px;margin-top:8px">Chạm để đóng</div></div>';
    m.onclick = function () { m.remove(); }; document.body.appendChild(m);
    var ve2 = function () { try { new window.QRCode($('stQR'), { text: url, width: 240, height: 240, colorDark: '#141110', colorLight: '#F1EDE2' }); } catch (er) { $('stQR').textContent = url; } };
    if (window.QRCode) ve2(); else { var s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js'; s.onload = ve2; s.onerror = function () { if ($('stQR')) $('stQR').textContent = url; }; document.head.appendChild(s); }
  }
  window.StoryCa = {
    qr: qr,
    gan: function (a) { A = a; },
    tai: function (cn) {
      if (!A || !cn) return; CN = cn;
      A.nv('storyCa', { cn: cn }).then(function (d) { DS = d.ds || []; ve(); }, function () { var k = $('theStory'); if (k && !DS.length) k.classList.add('an'); });
    }
  };
})();
