// Tab Lịch: Đăng ký ca (nhân viên) + Xếp ca (quản lý) – cùng dữ liệu với mirafilm.vn/ca.html, đăng nhập bằng tài khoản app (không gõ PIN).
// Máy chủ: btNV 'dk' {fn: dkThongTin3 | dkTuan3 | dkBam | dkQL | dkGhi, args, ql} → Durable Object (tên = tài khoản, PIN máy chủ tự điền).
(function () {
  var A = null, INFO = null, D = null, TUAN = '', CN = '', CHE = 'nv', MENU = '', $ = function (i) { return document.getElementById(i); };
  function e(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function dk(fn, args, ql) { return A.nv('dk', { fn: fn, args: args || [], ql: !!ql }); }
  function bao(t, ok) { var b = $('dkBao'); if (b) { b.textContent = t || ''; b.classList.toggle('ok', !!ok); } }
  var KY = { 'ĐK': ['', 'đăng ký'], 'XẾP': ['✓ ', 'đã xếp'], 'XOAY GẤP': ['⚡ ', 'xoay gấp'], 'ĐỔI/NGHỈ': ['', 'đổi / nghỉ'] };
  function ve() {
    var d = D, ql = CHE === 'ql', me = A.NV.ten, h = '';
    if (A.NV.ql) h += '<div class="seg" id="dkChe" style="margin-bottom:12px"><button type="button" data-c="nv" class="' + (ql ? '' : 'on') + '">Đăng ký của tôi</button><button type="button" data-c="ql" class="' + (ql ? 'on' : '') + '">Xếp ca</button></div>';
    h += '<div class="bang-ca">' + INFO.tuan.map(function (t) { return '<button class="chip' + (t.d === TUAN ? ' on' : '') + '" data-tuan="' + t.d + '">' + e(t.nhan) + '</button>'; }).join('') + '</div>';
    h += '<p class="cai" style="margin:0 0 8px">' + e(d.tt) + '</p><div class="bao" id="dkBao"></div>';
    var cnCua = ql ? ['CN1', 'CN2', 'CN3'] : (((INFO.nv.filter(function (x) { return x.ten === me; })[0]) || {}).cns || []);
    if (!cnCua.length) { $('dkNoi').innerHTML = h + '<div class="the"><p class="cai">Tên "' + e(me) + '" chưa có cột trong file Đăng ký ca – báo quản lý.</p></div>'; gan(); return; }
    if (cnCua.indexOf(CN) < 0) CN = cnCua[0];
    h += '<div class="seg" style="grid-template-columns:repeat(' + cnCua.length + ',1fr);margin-bottom:12px">' + cnCua.map(function (c) { return '<button type="button" data-cn="' + c + '" class="' + (c === CN ? 'on' : '') + '">' + e(INFO.ten[c] || c) + '</button>'; }).join('') + '</div>';
    var trung = d.trung.filter(function (t) { return ql || t.ten === me; });
    if (trung.length) h += '<div class="the" style="border-color:var(--cam)"><h2>' + (ql ? 'Trùng ca 2 chi nhánh' : 'Bạn đăng ký trùng ca') + '</h2>' + trung.map(function (t) { return '<p class="cai" style="margin:4px 0;color:' + (t.muc === 'do' ? 'var(--cam)' : 'var(--vang)') + '">' + e(t.ten) + ' · ' + e(t.ngay) + ' ' + e(t.ca) + ': ' + e(t.o) + '</p>'; }).join('') + '</div>';
    var dsNV = (d.cns[CN] || {}).nv || [];
    ((d.cns[CN] || {}).ngay || []).forEach(function (n) {
      h += '<div class="the"' + (n.qua ? ' style="opacity:.55"' : '') + '><div class="hang2"><h2>' + e(n.nhan) + '</h2>' + (n.le ? '<span class="cai" style="color:var(--vang)">' + e(n.le.ten || n.le.loai) + '</span>' : '') + '</div>';
      n.ca.forEach(function (c) {
        var co = c.ds.filter(function (x) { return x.tt !== 'ĐỔI/NGHỈ'; }).length, cuaToi = c.ds.filter(function (x) { return x.ten === me; })[0];
        h += '<div class="kd" style="grid-template-columns:52px minmax(0,1fr) auto;align-items:start"><span class="km">' + e(c.ca) + '</span><div class="kt"><span class="cai">' + e(c.gio) + ' · ' + co + '/' + c.dm + (co < c.dm && !n.qua ? ' <b style="color:var(--cam)">thiếu</b>' : '') + '</span><div>' +
          c.ds.map(function (x) { var k = KY[x.tt] || ['', x.tt], id = c.r + '|' + x.ten; return '<button type="button" class="chip' + (x.tt === 'XẾP' || x.tt === 'XOAY GẤP' ? ' on' : '') + '"' + (ql ? ' data-ten="' + e(x.ten) + '" data-r="' + c.r + '"' : '') + ' style="' + (x.tt === 'ĐỔI/NGHỈ' ? 'text-decoration:line-through;opacity:.6;' : '') + (x.tl ? 'border-color:' + (x.tl === 'do' ? 'var(--cam)' : 'var(--vang)') + ';' : '') + '">' + k[0] + e(x.ten) + (x.tt === 'ĐK' ? ' <span class="cai">ĐK</span>' : '') + '</button>' + (ql && MENU === id ? menu(c.r, x.ten) : ''); }).join('') +
          (ql && !n.qua ? '<select data-them="' + c.r + '" style="width:auto;display:inline-block;padding:6px 8px;font-size:13px"><option value="">+ Xếp người</option>' + dsNV.filter(function (t) { return !c.ds.some(function (x) { return x.ten === t; }); }).map(function (t) { return '<option>' + e(t) + '</option>'; }).join('') + '</select>' : '') +
          (c.gc ? '<div class="cai">Ghi chú: ' + e(c.gc) + '</div>' : '') + '</div></div><span>' +
          (!ql && !n.qua ? (cuaToi ? (cuaToi.tt === 'ĐK' ? '<button class="kn2" data-bam="' + c.r + '">Bỏ</button>' : '<span class="cai">' + e(KY[cuaToi.tt] ? KY[cuaToi.tt][1] : cuaToi.tt) + '</span>') : '<button class="kn" data-bam="' + c.r + '">Đăng ký</button>') : '') + '</span></div>';
      });
      h += '</div>';
    });
    $('dkNoi').innerHTML = h; gan();
  }
  function menu(r, ten) {
    return '<div class="kphu" style="padding-left:0">' + [['XẾP', '✓ Xếp'], ['XOAY GẤP', '⚡ Xoay gấp'], ['ĐK', 'Chỉ đăng ký'], ['ĐỔI/NGHỈ', 'Đổi / nghỉ'], ['', '✕ Xoá']].map(function (o) { return '<button class="kn2" data-tt="' + o[0] + '" data-r="' + r + '" data-ten2="' + e(ten) + '">' + o[1] + '</button>'; }).join('') + '</div>';
  }
  function khoa() { [].forEach.call(document.querySelectorAll('#dkNoi button, #dkNoi select'), function (b) { b.disabled = true; }); }
  function xong(d) { D = d; bao(''); ve(); }
  function loi(er) { bao(er.message); tai(); }
  function gan() {
    [].forEach.call(document.querySelectorAll('#dkNoi [data-tuan]'), function (b) { b.onclick = function () { TUAN = b.getAttribute('data-tuan'); tai(); }; });
    [].forEach.call(document.querySelectorAll('#dkNoi [data-cn]'), function (b) { b.onclick = function () { CN = b.getAttribute('data-cn'); MENU = ''; ve(); }; });
    [].forEach.call(document.querySelectorAll('#dkChe [data-c]'), function (b) { b.onclick = function () { CHE = b.getAttribute('data-c'); MENU = ''; tai(); }; });
    [].forEach.call(document.querySelectorAll('#dkNoi [data-bam]'), function (b) { b.onclick = function () { khoa(); dk('dkBam', [CN, +b.getAttribute('data-bam')]).then(function (d) { xong(d); bao('Đã cập nhật đăng ký.', true); }, loi); }; });
    [].forEach.call(document.querySelectorAll('#dkNoi [data-ten]'), function (b) { b.onclick = function () { var id = b.getAttribute('data-r') + '|' + b.getAttribute('data-ten'); MENU = MENU === id ? '' : id; ve(); }; });
    [].forEach.call(document.querySelectorAll('#dkNoi [data-tt]'), function (b) { b.onclick = function () { MENU = ''; khoa(); dk('dkQL', [CN, +b.getAttribute('data-r'), b.getAttribute('data-ten2'), b.getAttribute('data-tt')], true).then(xong, loi); }; });
    [].forEach.call(document.querySelectorAll('#dkNoi [data-them]'), function (s) { s.onchange = function () { if (!s.value) return; khoa(); dk('dkQL', [CN, +s.getAttribute('data-them'), s.value, 'XẾP'], true).then(xong, loi); }; });
  }
  function tai() {
    if (!A || !A.NV) return;
    var noi = $('dkNoi'); if (!D) noi.innerHTML = '<p class="cai">Đang tải lịch…</p>';
    (INFO ? Promise.resolve(INFO) : dk('dkThongTin3')).then(function (i) {
      INFO = i; if (!TUAN) TUAN = (i.tuan[i.tuan.length - 1] || {}).d;
      return dk('dkTuan3', [TUAN], CHE === 'ql');
    }).then(function (d) { D = d; ve(); }, function (er) { noi.innerHTML = '<div class="the"><p class="bao">' + e(er.message) + '</p></div>'; });
  }
  window.DangKy = { gan: function (ctx) { A = ctx; if (ctx.NV.ql) CHE = 'ql'; }, mo: tai };
})();
