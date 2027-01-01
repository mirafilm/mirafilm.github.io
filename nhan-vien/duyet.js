// Tab Duyệt (chỉ tài khoản quản lý – DS nhân viên cột M): chốt ca hôm nay 3 chi nhánh, ca lệch, ai đang trong ca,
// ghi chú gửi quản lý (đặt hàng), cảnh báo máy, sự cố 48 giờ. Máy chủ: btNV 'duyet' (+ xongGhiChu / xongTB).
(function () {
  var A = null, $ = function (i) { return document.getElementById(i); };
  function e(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function tien(n) { return (n < 0 ? '−' : '') + Math.abs(Math.round(n || 0)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  function thu(d) { var p = d.split('-'), x = new Date(+p[0], +p[1] - 1, +p[2]); return ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][x.getDay()] + ' ' + p[2] + '/' + p[1]; }
  function thuR(d) { return thu(d).replace(/^CN/, 'Chủ nhật'); }   // đứng cạnh tên chi nhánh thì ghi rõ
  function ro(t) { return String(t || '').replace(/^[^\p{L}\p{N}]+/u, '').replace(/≤ ?(\d+)′/g, 'tối đa $1 phút').replace(/(\d)′/g, '$1 phút'); }   // bỏ biểu tượng đầu câu, ghi đủ chữ phút
  function gioCa(g) { return '<span class="nw">' + e(String(g || '').replace(/ - /, '–')) + '</span>'; }
  function tieu(t, n) { return '<h2 class="dy-tieu">' + t + '<span>' + n + ' cần duyệt</span></h2>'; }
  function ve(d) {
    var h = '<div class="bao" id="dyBao"></div>';
    var cho = (d.doi || []).filter(function (x) { return x.tt === 'cho'; });
    if (cho.length) h += tieu('Đổi ca, xoay gấp', cho.length) + '<div class="the" style="border-color:var(--vang)">' + cho.map(function (x) {
      return '<div class="dy-m" style="padding:12px 0;border-top:1px solid var(--vien)"><div class="hang2"><b style="font-weight:600">' + e(x.ten) + ' | ' + (x.loai === 'doi' ? 'đổi ca, làm thay ' + e(x.thay) : 'xoay gấp') + '</b><span class="cai">' + e(x.luc.slice(11, 16)) + '</span></div>' +
        '<p class="cai" style="margin:2px 0 6px">' + e(x.cn) + ' | ' + thuR(x.ngay) + ' | ' + e(x.ca) + ' ' + gioCa(x.gio) + (x.ly_do ? ' | ' + e(x.ly_do) : '') + '</p>' +
        (x.sau_bd ? '<p class="cai" style="color:var(--cam);margin:0 0 6px">Gửi khi ca đã bắt đầu. Ghi chú cho phép mới duyệt được.</p>' : '') +
        '<input id="dyGc' + e(x.id) + '" placeholder="' + (x.sau_bd ? 'Ghi chú cho phép (bắt buộc)' : 'Ghi chú (không bắt buộc)') + '" maxlength="150" style="padding:9px;font-size:15px">' +
        '<div class="dy-nut"><button class="kn" data-dd="' + e(x.id) + '">Duyệt</button><button class="kn2" data-dt="' + e(x.id) + '">Không duyệt</button></div></div>';
    }).join('') + '</div>';
    // 18/12 Đổi chéo 2 chi nhánh: mỗi quản lý duyệt nửa chi nhánh mình; đủ 2 duyệt mới đổi lịch
    var cheo = (d.cheo || []).filter(function (x) { return x.tt === 'cho_ql' || x.tt === 'cho_b'; }), cheoDem = cheo.filter(function (x) { return x.duyetA || x.duyetB; }).length;
    var nuaCheo = function (x, s, coNut, id) {
      return '<div style="display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;align-items:center;padding:6px 0"><div><b style="font-weight:600">' + e(s.cn) + '</b> | ' + thuR(s.ngay) + ' | ' + e(s.ca) + ' <span class="cai" style="display:block">' + gioCa(s.gio) + '</span>' +
        '<div class="cai" style="font-size:12.5px">' + e(s.ten) + ' nghỉ, ' + e(s === x.a ? x.b.ten : x.a.ten) + ' vào làm</div></div>' +
        (s.duyet ? '<span class="cai" style="color:var(--xanh)">' + MFIC('tick') + e(s.duyet) + '</span>' : coNut ? '<span class="cai" style="color:var(--vang)">Bạn duyệt</span>' : '<span class="cai">Chờ quản lý ' + e(s.cn) + '</span>') + '</div>';
    };
    if (cheo.length) h += (cheoDem ? tieu('Đổi chéo chi nhánh', cheoDem) : '<h2 class="dy-tieu">Đổi chéo chi nhánh<span>chờ bên kia</span></h2>') + '<div class="the" style="border-color:var(--vang)">' + cheo.map(function (x) {
      var minh = x.duyetA || x.duyetB;
      return '<div class="dy-m" style="padding:12px 0;border-top:1px solid var(--vien)"><div class="hang2"><b style="font-weight:600">' + e(x.a.ten) + ' đổi với ' + e(x.b.ten) + '</b><span class="cai">' + e(x.luc.slice(11, 16)) + '</span></div>' +
        (x.ly_do ? '<p class="cai" style="margin:2px 0 0">' + e(x.ly_do) + '</p>' : '') + nuaCheo(x, x.a, x.duyetA) + nuaCheo(x, x.b, x.duyetB) +
        (x.tt === 'cho_b' ? '<p class="cai" style="margin:4px 0 0">Chờ ' + e(x.b.ten) + ' đồng ý trước.</p>'
          : minh ? '<input id="chGc' + x.id + '" placeholder="Ghi chú (không bắt buộc)" maxlength="150" style="padding:9px;font-size:15px;margin-top:4px">' +
            '<div class="dy-nut"><button class="kn" data-cd="' + x.id + '">Duyệt phần ' + e([x.duyetA && x.a.cn, x.duyetB && x.b.cn].filter(Boolean).join(' + ')) + '</button><button class="kn2" data-ct="' + x.id + '">Không duyệt</button></div>'
            : '<p class="cai" style="margin:4px 0 0">Bạn đã duyệt. Chờ quản lý chi nhánh kia, đủ 2 bên mới đổi lịch.</p>') + '</div>';
    }).join('') + '</div>';
    // 10/12: Đối chiếu công 7 ngày – Lịch (Bảng chung) ↔ Chốt ca ↔ Vào ca. Lương vẫn theo Chốt ca; mục đỏ = sẽ thiếu lương nếu bỏ qua.
    var dc = (Array.isArray(d.dc) ? d.dc : []).filter(function (x) { return x.tt === 'cho'; }), NHAN = { thieu_chot: ['Thiếu trong chốt ca', 'var(--cam)'], quen_vao: ['Quên vào ca', 'var(--vang)'], ngoai_lich: ['Không có trong lịch', 'var(--vang)'], vao_muon: ['Vào muộn', 'var(--phu)'] };
    if (dc.length) h += tieu('Đối chiếu công 7 ngày', dc.length) + '<div class="the" style="border-color:var(--vang)">' + dc.map(function (x) {
      var n = NHAN[x.loai] || ['', 'var(--phu)'], dau = function (ok, t) { return '<span class="dc-o' + (ok ? '' : ' thieu') + '">' + MFIC(ok ? 'tick' : 'x') + t + '</span>'; };
      var nut = x.loai === 'thieu_chot' ? '<button class="kn" data-dc="' + e(x.id) + '" data-kq="them_chot">Thêm vào chốt ca</button><button class="kn2" data-dc="' + e(x.id) + '" data-kq="khong">Không làm</button>'
        : x.loai === 'quen_vao' ? '<button class="kn" data-dc="' + e(x.id) + '" data-kq="du">Đã làm đủ ca</button><button class="kn2" data-dc="' + e(x.id) + '" data-kq="khong">Không làm ca này</button>'
        : x.loai === 'ngoai_lich' ? '<button class="kn" data-dc="' + e(x.id) + '" data-kq="lam_thay">Đúng, làm thay</button><button class="kn2" data-dc="' + e(x.id) + '" data-kq="sai">Sai tên</button>'
        // 18/12 (Hào): NV đến muộn rồi bấm Vào ca còn muộn hơn → QL soi cam, sửa giờ vào thật (hoặc gõ thẳng số phút), app trừ theo đó
        : '<div class="dc-sua"><label>Giờ vào thật <input id="dcG' + e(x.id) + '" data-bd="' + e(String(x.gio || '').slice(0, 5)) + '" type="time" value="' + e(x.vao) + '"></label>' +
          '<label>Đến muộn <input id="dcP' + e(x.id) + '" type="number" inputmode="numeric" min="0" value="' + (x.phut || 0) + '"> phút</label></div>' +
          '<button class="kn" data-dc="' + e(x.id) + '" data-kq="bo_qua">Đủ ca</button><button class="kn2" id="dcT' + e(x.id) + '" data-dc="' + e(x.id) + '" data-kq="tru">Trừ ' + (x.phut || 0) + ' phút</button>';
      return '<div class="dc-mn"><div class="hang2"><b style="font-weight:600">' + e(x.ten) + '</b><span class="dc-nhan" style="color:' + n[1] + ';border-color:' + n[1] + '">' + n[0] + (x.loai === 'vao_muon' ? ' ' + x.phut + ' phút' : '') + '</span></div>' +
        '<p class="cai" style="margin:2px 0 6px">' + e(x.cn) + ' | ' + thuR(x.ngay) + ' | ' + e(x.ca) + ' ' + e(x.gio || '') + '</p>' +
        '<div class="dc-3">' + dau(!!x.lich, 'Lịch' + (x.lich && x.lich !== 'XẾP' ? ' (' + e(x.lich.toLowerCase()) + ')' : '')) + (x.chot === null ? '<span class="dc-o xam">– Chốt ca</span>' : dau(!!x.chot, 'Chốt ca')) + dau(!!x.vao, x.vao ? 'Vào ' + e(x.vao) : 'Vào ca') + '</div>' +
        (x.chiTiet ? '<p class="cai" style="margin:6px 0 0">' + e(ro(x.chiTiet)) + '</p>' : '') +
        (x.nvBao ? '<p class="dc-bao">' + e(x.ten) + ' báo: “' + e(x.nvBao) + '”</p>' : '') +
        (x.loai === 'thieu_chot' ? '<p class="cai" style="margin:6px 0 0;color:var(--cam)">Chưa có tên trong chốt ca, bảng lương chưa tính ca này.</p>' : '') +
        '<div class="dc-nut">' + nut + '</div></div>';
    }).join('') + '<p class="cai" style="margin:8px 0 0">Lương tính theo tên trong chốt ca, đủ giờ ca. Mục cam phải xử lý trước khi chốt lương tuần.</p></div>';
    // giờ làm: làm thêm / về sớm chờ duyệt, quên ra ca, vào ca chưa xác minh vị trí
    var gio = d.gio || [], choG = gio.filter(function (r) { return r.duyet === 'cho'; }), choX = gio.filter(function (r) { return r.xm === 'cho'; }), khac = gio.filter(function (r) { return r.duyet !== 'cho' && r.xm !== 'cho'; }).slice(0, 12);
    // 11/12: Vào ca không xác minh vị trí (cờ đỏ) – quản lý bấm Xác nhận có mặt để gỡ cờ (Hào: không trừ công, tránh bấm nhầm)
    if (choX.length) h = h.replace('<div class="bao" id="dyBao"></div>', '<div class="bao" id="dyBao"></div>' + tieu('Vào ca không xác minh vị trí', choX.length) + '<div class="the" style="border-color:var(--cam)">' + choX.map(function (r) {
      var v = r.vt || {}, vi = v.tt === 'xa' ? 'GPS báo cách tiệm ' + (v.kc >= 1000 ? (v.kc / 1000).toFixed(1).replace('.', ',') + ' km' : v.kc + ' m') : 'không lấy được vị trí' + (v.loi ? ' (' + v.loi + ')' : '');
      return '<div class="dc-mn"><div class="hang2"><b style="font-weight:600">' + e(r.ten) + '</b><span class="dc-nhan" style="color:var(--cam);border-color:var(--cam)">Không xác minh</span></div>' +
        '<p class="cai" style="margin:2px 0 4px">' + e(r.cn) + ' | ' + thuR(r.ngay) + ' | ' + e(r.ca || 'ngoài lịch') + ' | vào ' + e(String(r.vao).slice(11, 16)) + (/^\d{4}-/.test(r.ra) ? ' – ra ' + e(String(r.ra).slice(11, 16)) : ' | đang trong ca') + '</p>' +
        '<p class="cai" style="margin:0">' + e(vi) + '</p>' + (v.nv ? '<p class="dc-bao">' + e(r.ten) + ': “' + e(v.nv) + '”</p>' : '') +
        '<div class="dc-nut"><button class="kn" data-xm="' + r.id + '" data-co="1">Xác nhận có mặt</button></div></div>';
    }).join('') + '<p class="cai" style="margin:8px 0 0">Xác nhận để gỡ cờ. Công vẫn tính theo chốt ca như bình thường.</p></div>');   // lên đầu tab: việc gấp nhất
    if (choG.length) h += tieu('Làm thêm, về sớm', choG.length) + '<div class="the" style="border-color:var(--vang)">' + choG.map(function (r) {
      var them = r.them > 0, ph = them ? r.them : r.som;
      return '<div class="dy-m" style="padding:12px 0;border-top:1px solid var(--vien)"><div class="hang2"><b style="font-weight:600">' + e(r.ten) + ' | ' + (them ? 'làm thêm ' : 'về sớm ') + ph + ' phút</b><span>' + '</span></div>' +
        '<p class="cai" style="margin:2px 0 0">' + e(r.cn) + ' | ' + thuR(r.ngay) + ' | ' + e(r.ca) + '</p><p class="cai" style="margin:0 0 6px">Hết ca ' + e(String(r.kt).slice(11, 16)) + ', ra ' + e(String(r.ra).slice(11, 16)) + ' | ' + e(r.ly_do || r.ghi || '') + (r.ly_do && /^Ở lại/.test(r.ghi || '') ? ' | được chọn ở lại lúc chốt ca' : '') + '</p>' +
        '<div style="display:flex;gap:8px;align-items:center"><input id="dgP' + r.id + '" type="number" inputmode="numeric" value="' + ph + '" style="width:90px;height:44px"><span class="cai">phút ' + (them ? 'được cộng' : 'bị trừ') + '</span></div><div class="dy-nut">' +
        '<button class="kn" data-gd="' + r.id + '" data-am="' + (them ? 0 : 1) + '">Duyệt</button><button class="kn2" data-gt="' + r.id + '">Không duyệt</button></div></div>';
    }).join('') + '<p class="cai" style="margin:8px 0 0">Duyệt xong tự thêm dòng vào tab Điều chỉnh công của chi nhánh trong 10 phút.</p></div>';
    // 1. chốt ca hôm nay
    // 08/12: bảng gọn – 1 dòng tiêu đề ca, mỗi chi nhánh 1 dòng
    h += '<h2>Chốt ca hôm nay</h2><div class="the"><div class="kd cc3" style="grid-template-columns:44px repeat(3,minmax(0,1fr));padding:0 0 4px;border-top:0"><span></span>' + ['Ca 1', 'Ca 2', 'Ca 3'].map(function (c) { return '<span class="cai">' + c + '</span>'; }).join('') + '</div>';
    (d.pv && d.pv.length ? d.pv : ['CN1', 'CN2', 'CN3']).forEach(function (cn) {   // máy chủ chỉ gửi số của chi nhánh mình phụ trách, dòng chi nhánh khác sẽ trống như chưa chốt
      h += '<div class="kd cc3" style="grid-template-columns:44px repeat(3,minmax(0,1fr))"><span class="km">' + cn + '</span>' + ['Ca 1', 'Ca 2', 'Ca 3'].map(function (ca) {
        var a = d.cc.filter(function (r) { return r.cn === cn && r.ngay === d.hom && r.ca === ca; })[0], s = ((d.sheets[cn] || []).filter(function (r) { return r.ca === ca; })[0]) || {};
        var t = a ? (a.lech || a.lechNhan ? '<span style="color:var(--cam)">Lệch ' + tien(a.lech || a.lechNhan) + '</span>' : '<span style="color:var(--xanh)">Khớp</span>') + ' <span class="cai">' + e(a.ten) + '</span>'
          : s.daGui ? '<span style="color:var(--xanh)">Sheets' + MFIC('tick', 'sau') + '</span>' : '<span class="cai">–</span>';
        return '<span style="font-size:13px;line-height:1.3">' + t + '</span>';
      }).join('') + '</div>';
    });
    h += '</div>';
    // 2. lệch 3 ngày
    var lech = d.cc.filter(function (r) { return r.lech || r.lechNhan; });
    if (lech.length) h += '<h2>Ca lệch 3 ngày gần đây</h2><div class="the">' + lech.map(function (r) {
      return '<div class="kd"><span class="km" style="color:var(--cam)">' + tien(r.lech || r.lechNhan) + '</span><div class="kt"><span>' + e(r.cn) + ' | ' + thuR(r.ngay) + ' | ' + e(r.ca) + ' | ' + e(r.ten) + '</span><span class="cai">' + (r.lechNhan ? 'Nhận két lệch ' + tien(r.lechNhan) + '. ' : '') + e(r.giaiTrinh || 'chưa giải trình') + '</span></div><span></span></div>';
    }).join('') + '</div>';
    // 3. đang trong ca
    h += '<h2>Đang trong ca</h2><div class="the">' + (d.dangCa.length ? d.dangCa.map(function (r) { return '<div class="kd"><span class="km">' + e(r.cn) + '</span><div class="kt"><span>' + e(r.ten) + '</span><span class="cai">vào ' + e(String(r.vao).slice(11, 16)) + '</span></div><span></span></div>'; }).join('') : '<p class="cai">Chưa ai bấm Vào ca.</p>') + '</div>';

    if (khac.length) h += '<h2>Giờ làm cần lưu ý</h2><div class="the">' + khac.map(function (r) {
      var lydo = r.vt && r.vt.tt !== 'ok' ? (r.vt.tt === 'chua_ghim' ? 'chưa ghim vị trí ' + r.cn : 'vào ca không xác minh vị trí' + (r.vt.loi ? ' (' + r.vt.loi + ')' : '')) : '';
      if (r.xm === 'dong' || r.xm === 'tuchoi') lydo += r.xm === 'dong' ? ', quản lý xác nhận có mặt' : '';
      if (/^Quên/.test(r.ghi || '')) lydo = (lydo ? lydo + ' | ' : '') + 'quên ra ca' + (/ở lại/.test(r.ghi) ? ', có ở lại làm thêm. Hỏi lại rồi cộng ở Thêm giờ công' : '');
      if (r.duyet === 'dong' || r.duyet === 'tuchoi') lydo = (lydo ? lydo + ' | ' : '') + (r.them ? 'làm thêm ' + r.them + ' phút' : 'về sớm ' + r.som + ' phút') + (r.duyet === 'dong' ? ', đã duyệt' : ', không duyệt');
      return '<div class="kd"><span class="km">' + e(r.cn) + '</span><div class="kt"><span>' + e(r.ten) + ' | ' + e(r.ca || '') + ' ' + thu(r.ngay) + '</span><span class="cai">' + e(lydo) + '</span></div><span></span></div>';
    }).join('') + '</div>';
    // ghi chú đặt hàng
    h += '<h2>Gửi quản lý (đặt hàng, sửa chữa)</h2><div class="the">' + (d.ghiQL.length ? d.ghiQL.map(function (g) {
      return '<div class="kd"><span class="km">' + e(g.cn) + '</span><div class="kt"><span style="white-space:pre-wrap">' + e(g.nd) + '</span><span class="cai">' + e(g.ten) + ' | ' + thu(g.luc.slice(0, 10)) + ' ' + e(g.luc.slice(11, 16)) + '</span></div><span><button class="kn2" data-g="' + g.id + '">Đã xử lý</button></span></div>';
    }).join('') : '<p class="cai">Không có việc chờ.</p>') + '</div>';
    // máy + sự cố
    h += '<h2>Máy booth và sự cố</h2><div class="the">' + (d.tb.length || d.suCo.length ? d.tb.map(function (t) {
      return '<div class="kd"><span class="km">' + e(t.cn) + '</span><div class="kt"><span>' + e(ro(t.nd)) + '</span><span class="cai">' + e(t.luc.slice(11, 16)) + '</span></div><span><button class="kn2" data-tb="' + t.id + '">Đã xem</button></span></div>';
    }).join('') + d.suCo.map(function (s) {
      return '<div class="kd"><span class="km" style="color:var(--cam)">' + e(s.cn) + '</span><div class="kt"><span>' + e(s.phong) + ': ' + e(s.mo) + '</span><span class="cai">' + e(s.ten) + ' | ' + e(s.luc.slice(11, 16)) + (s.anh ? ' | <a href="https://api.mirafilm.vn/su-co/' + e(s.anh) + '.jpg" target="_blank" style="color:var(--vang)">ảnh</a>' : '') + '</span></div><span></span></div>';
    }).join('') : '<p class="cai">Không có cảnh báo.</p>') + '</div>';
    // 18/12: giữ số quản lý đang gõ khi danh sách tự làm mới (bản lưu trong máy → số mới từ máy chủ)
    var go = {}; [].forEach.call(document.querySelectorAll('#dyNoi input[id]'), function (i) { if (i.value !== i.defaultValue) go[i.id] = i.value; });
    // 01/01/2027 quản lý cộng thêm giờ công (them-gio.js)
    $('dyNoi').innerHTML = '<button type="button" class="kn2 tg-mo" id="tgMo">+ Thêm giờ công</button>' + h;
    $('tgMo').onclick = function () { window.ThemGio.mo(); };
    Object.keys(go).forEach(function (k) { var i = $(k); if (i) i.value = go[k]; });
    // Giờ vào thật ↔ số phút muộn: sửa ô nào ô kia tự tính theo giờ bắt đầu ca
    function phutTu(bd, g) { var a = /^(\d\d):(\d\d)/.exec(bd), b = /^(\d\d):(\d\d)/.exec(g); if (!a || !b) return null; var p = (+b[1] * 60 + +b[2]) - (+a[1] * 60 + +a[2]); if (p < -720) p += 1440; return p; }
    function gioTu(bd, p) { var a = /^(\d\d):(\d\d)/.exec(bd); if (!a) return ''; var m = ((+a[1] * 60 + +a[2] + p) % 1440 + 1440) % 1440; return ('0' + Math.floor(m / 60)).slice(-2) + ':' + ('0' + m % 60).slice(-2); }
    function nhanTru(id) { var p = Math.max(0, Math.round(+(($('dcP' + id) || {}).value || 0))), t = $('dcT' + id); if (t) { t.textContent = p > 0 ? 'Trừ ' + p + ' phút' : 'Trừ phút'; t.disabled = !(p > 0); } }
    [].forEach.call(document.querySelectorAll('#dyNoi input[id^="dcG"]'), function (g) {
      var id = g.id.slice(3), p = $('dcP' + id), bd = g.getAttribute('data-bd');
      g.oninput = function () { var x = phutTu(bd, g.value); if (x != null && p) { p.value = Math.max(0, x); nhanTru(id); } };
      if (p) p.oninput = function () { var x = Math.round(+p.value); if (p.value !== '' && x >= 0) g.value = gioTu(bd, x); nhanTru(id); };
      nhanTru(id);
    });
    [].forEach.call(document.querySelectorAll('#dyNoi [data-dc]'), function (b) {
      b.onclick = function () { var id = b.getAttribute('data-dc'), kq = b.getAttribute('data-kq'), g = $('dcG' + id); b.disabled = true;
        A.nv('dcDuyet', { id: id, kq: kq, phut: kq === 'tru' ? Math.abs(Math.round(+(($('dcP' + id) || {}).value || 0))) : 0, vaoThat: kq === 'tru' && g ? g.value : '' }).then(mo, function (er) { $('dyBao').textContent = er.message; b.disabled = false; }); };
    });
    [].forEach.call(document.querySelectorAll('#dyNoi [data-xm]'), function (b) {
      b.onclick = function () { var id = +b.getAttribute('data-xm'), co = b.getAttribute('data-co') === '1';
        window.hai(b, 'Bấm lần nữa để xác nhận', function () { b.disabled = true;
          A.nv('duyetVT', { id: id, coMat: co ? 1 : 0 }).then(mo, function (er) { $('dyBao').textContent = er.message; b.disabled = false; }); }); };
    });
    $('dyDem').textContent = cheoDem + choX.length + dc.length + cho.length + choG.length + d.ghiQL.length + d.tb.length + d.suCo.length || '';
    [].forEach.call(document.querySelectorAll('#dyNoi [data-gd], #dyNoi [data-gt]'), function (b) {
      b.onclick = function () { var id = +(b.getAttribute('data-gd') || b.getAttribute('data-gt')), dong = b.hasAttribute('data-gd'), ph = Math.abs(+(($('dgP' + id) || {}).value || 0)); b.disabled = true;
        A.nv('duyetGio', { id: id, dong: dong, phut: b.getAttribute('data-am') === '1' ? -ph : ph }).then(mo, function (er) { $('dyBao').textContent = er.message; b.disabled = false; }); };
    });
    [].forEach.call(document.querySelectorAll('#dyNoi [data-dd], #dyNoi [data-dt]'), function (b) {
      b.onclick = function () { var id = +(b.getAttribute('data-dd') || b.getAttribute('data-dt')), dong = b.hasAttribute('data-dd'); b.disabled = true;
        A.nv('duyetDoi', { id: id, dong: dong, gc: ($('dyGc' + id) || {}).value || '' }).then(mo, function (er) { $('dyBao').textContent = er.message; b.disabled = false; }); };
    });
    [].forEach.call(document.querySelectorAll('#dyNoi [data-cd], #dyNoi [data-ct]'), function (b) {
      b.onclick = function () { var id = +(b.getAttribute('data-cd') || b.getAttribute('data-ct')), dong = b.hasAttribute('data-cd'); b.disabled = true;
        A.nv('cheoDuyet', { id: id, dong: dong ? 1 : 0, gc: ($('chGc' + id) || {}).value || '' }).then(function (r) { if (r && r.tt === 'dong') window.MF_NUT.toast('Đủ 2 bên duyệt. Lịch đã đổi.', { loai: 'ok' }); else if (r && r.tt === 'cho_ql') window.MF_NUT.toast('Đã duyệt phần của bạn. Chờ quản lý ' + r.con + '.', { loai: 'ok' }); mo(); }, function (er) { $('dyBao').textContent = er.message; b.disabled = false; }); };
    });
    [].forEach.call(document.querySelectorAll('#dyNoi [data-g]'), function (b) { b.onclick = function () { b.disabled = true; A.nv('xongGhiChu', { id: +b.getAttribute('data-g') }).then(mo, function (er) { $('dyBao').textContent = er.message; b.disabled = false; }); }; });
    [].forEach.call(document.querySelectorAll('#dyNoi [data-tb]'), function (b) { b.onclick = function () { b.disabled = true; A.nv('xongTB', { id: +b.getAttribute('data-tb') }).then(mo, function (er) { $('dyBao').textContent = er.message; b.disabled = false; }); }; });
  }
  function mo() {
    if (!A || !A.NV || !A.NV.ql) return;
    if (!$('dyNoi').innerHTML) $('dyNoi').innerHTML = '<p class="cai">Đang tải…</p>';
    var cu = A.nhoDoc && A.nhoDoc('duyet'), sCu = '';   // 05/12: hiện ngay danh sách lần trước, rồi thay bằng số mới
    if (cu) { cu.doi = A.nhoDoc('dsDoi') || []; cu.gio = A.nhoDoc('dsGio') || []; cu.dc = A.nhoDoc('doiChieu') || []; cu.cheo = A.nhoDoc('cheoDS'); if (!Array.isArray(cu.cheo)) cu.cheo = []; sCu = JSON.stringify(cu); ve(cu); }
    // phần nào tải hỏng thì giữ số lần trước và nói rõ, không để trống như đã hết việc
    var loi = [], phu = function (lenh, ten) { return A.nho(lenh).then(function (x) { return Array.isArray(x) ? x : []; }, function () { loi.push(ten); var c = A.nhoDoc && A.nhoDoc(lenh); return Array.isArray(c) ? c : []; }); };
    Promise.all([A.nho('duyet'), phu('dsDoi', 'đổi ca'), phu('dsGio', 'giờ làm'), phu('doiChieu', 'đối chiếu công'), phu('cheoDS', 'đổi chéo')]).then(function (r) {
      r[0].doi = r[1]; r[0].gio = r[2]; r[0].dc = r[3]; r[0].cheo = r[4];
      if (JSON.stringify(r[0]) !== sCu || $('dyLai')) ve(r[0]);
      if (loi.length) baoLai('Chưa tải được ' + loi.join(', ') + '. Danh sách bên dưới có thể thiếu.');
    }, function (er) { if (!cu) $('dyNoi').innerHTML = '<div class="bao" id="dyBao"></div>'; baoLai(er.message); });
  }
  function baoLai(t) {
    var b = $('dyBao'); if (!b) return;
    b.innerHTML = e(t) + ' <button type="button" class="kn2" id="dyLai">Thử lại</button>'; $('dyLai').onclick = function () { this.disabled = true; mo(); };
  }
  window.Duyet = { gan: function (ctx) { A = ctx; }, mo: mo };
})();
