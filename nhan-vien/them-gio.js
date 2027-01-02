// 01/01/2027 Quản lý › Cần duyệt › Thêm giờ công: cộng phút cho bạn ở lại mà app không tự ghi (ở lại 15 phút trở xuống, hoặc đã Ra ca rồi mới ở lại).
// Máy chủ (them-gio.js): btNV 'tgDS' → { hom, toiDa, ca[{cn, ngay, ca, nv[]}], ds[{id, cn, ngay, ca, ten, phut, lyDo, nguoi}] } · 'tgThem' {cn, ngay, ca, ten, phut, lyDo} · 'tgXoa' {id}
(function () {
  var A = null, D = null, F = null, LUOT = 0, HUY = {}, truoc = null, $ = function (i) { return document.getElementById(i); };
  function e(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function thu(d) { var p = d.split('-'), x = new Date(+p[0], +p[1] - 1, +p[2]); return ['Chủ nhật', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][x.getDay()] + ' ' + p[2] + '/' + p[1]; }
  function dong() { var o = $('tgO'); if (o) o.remove(); document.removeEventListener('keydown', phim); if (truoc && document.contains(truoc)) truoc.focus(); }
  function phim(ev) {
    if (ev.key === 'Escape') return dong();
    if (ev.key !== 'Tab' || !$('tgO')) return;   // phím Tab chỉ đi trong hộp này
    var t = $('tgO').lastChild, ds = [].filter.call(t.querySelectorAll('button, input, select'), function (x) { return !x.disabled; }), a = ds[0], z = ds[ds.length - 1], o = document.activeElement;
    if (a && (!t.contains(o) || o === (ev.shiftKey ? a : z))) { ev.preventDefault(); (ev.shiftKey ? z : a).focus(); }
  }
  function loc(k) { return D.ca.filter(function (c) { return (k === 'cn' || c.cn === F.cn) && (k !== 'ca' || c.ngay === F.ngay); }); }
  function rieng(ds, k) { return ds.map(function (x) { return x[k]; }).filter(function (v, i, a) { return a.indexOf(v) === i; }).sort(); }
  function nut(ten, ds, on, k) { return '<div class="oca-nut" role="group" aria-label="' + ten + '">' + ds.map(function (v) { var n = k === 'phut' ? v + ' phút' : v; return '<button type="button" class="kn2' + (String(v) === String(on) ? ' on' : '') + '" aria-pressed="' + (String(v) === String(on)) + '" data-' + k + '="' + e(v) + '">' + e(n) + '</button>'; }).join('') + '</div>'; }
  // giữ lựa chọn đang có nếu còn hợp lệ, không thì lấy ngày và ca mới nhất; không tự chọn tên để khỏi cộng nhầm người
  function chinh() {
    var cns = rieng(D.ca, 'cn'); if (cns.indexOf(F.cn) < 0) F.cn = cns[0] || '';
    var ng = rieng(loc('ngay'), 'ngay'); if (ng.indexOf(F.ngay) < 0) F.ngay = ng[ng.length - 1] || '';
    var ca = rieng(loc('ca'), 'ca'); if (ca.indexOf(F.ca) < 0) F.ca = ca[ca.length - 1] || '';
    var c = loc('ca').filter(function (x) { return x.ca === F.ca; })[0]; F.nv = c ? c.nv : []; if (F.nv.indexOf(F.ten) < 0) F.ten = '';
  }
  function bao(t) { var b = $('tgBao'); if (b) b.textContent = t || ''; }
  function ve() {
    chinh();
    var h = '<div class="oca-dau"><b id="tgTieu">Thêm giờ công</b><button type="button" class="kn2" id="tgDong">Đóng</button></div>', cns = rieng(D.ca, 'cn'), ng = rieng(loc('ngay'), 'ngay').reverse();
    if (!D.ca.length) h += '<p class="cai">7 ngày gần đây chưa có chốt ca nào. Gửi chốt ca xong mới cộng được.</p>';
    else {
      h += (cns.length > 1 ? '<label>Chi nhánh</label>' + nut('Chi nhánh', cns, F.cn, 'cn') : '') +
        '<label for="tgNgay">Ngày</label><select id="tgNgay">' + ng.map(function (d) { return '<option value="' + d + '"' + (d === F.ngay ? ' selected' : '') + '>' + (d === D.hom ? 'Hôm nay, ' : '') + thu(d) + '</option>'; }).join('') + '</select>' +
        '<label>Ca đã chốt</label>' + nut('Ca đã chốt', rieng(loc('ca'), 'ca'), F.ca, 'ca') + '<label>Cộng cho</label>' + nut('Cộng cho', F.nv, F.ten, 'ten') +
        '<label for="tgPhut">Số phút ở lại</label><div class="tg-ph">' + nut('Chọn nhanh số phút', [15, 30, 45, 60], F.phut, 'phut') + '<input id="tgPhut" type="number" inputmode="numeric" placeholder="Số phút khác" min="1" max="' + D.toiDa + '" value="' + e(F.phut) + '"></div>' +
        '<label for="tgLy">Lý do</label><input id="tgLy" maxlength="150" autocomplete="off" placeholder="Ví dụ: ca sau đến trễ" value="' + e(F.lyDo) + '">' +
        '<div class="bao" id="tgBao" role="status"></div><button type="button" class="chinh" id="tgLuu"></button>';
    }
    if (D.ds.length) h += '<div class="oca-gap"><h2>Đã cộng 7 ngày gần đây</h2>' + D.ds.map(function (x) {
      return '<div class="oca-ng tg-r"><div><b>' + e(x.ten) + ' <span class="nw">+' + x.phut + ' phút</span></b><span class="cai">' + e(x.cn) + ' | ' + thu(x.ngay) + ' | ' + e(x.ca) + '</span><span class="cai">' + e([x.lyDo, x.nguoi].filter(Boolean).join(' | ')) + '</span>' + canh(x) + '</div>' + (x.hong ? '' : '<button type="button" class="kn2"' + (HUY[x.id] ? ' disabled' : '') + ' data-huy="' + x.id + '" aria-label="Huỷ ' + x.phut + ' phút của ' + e(x.ten) + '">Huỷ</button>') + '</div>';
    }).join('') + '</div>';
    var t = $('tgO').lastChild, cuon = t.scrollTop, fo = document.activeElement && t.contains(document.activeElement) ? [].slice.call(document.activeElement.attributes).filter(function (a) { return /^(id|data-(cn|ca|ten|phut))$/.test(a.name); })[0] : null;
    t.innerHTML = h; t.scrollTop = cuon; gan();
    if (fo) { var f = [].filter.call(t.querySelectorAll('[' + fo.name + ']'), function (b) { return b.getAttribute(fo.name) === fo.value; })[0]; if (f) f.focus(); }
  }
  function canh(x) { var t = x.hong === 'full2' ? 'Dòng cũ không tính lương, ca này đã cộng lại bằng dòng khác. Không cần làm gì.' : x.hong === 'full' ? 'Chưa vào lương vì lý do có chữ "full 3 ca". Bạn này có ở lại thật thì cộng lại ở trên.' : x.hong === 'chua' ? 'Chưa vào lương: Google Sheets đã có dòng làm thêm khác của ca này. Nhắn anh Hào kiểm lại.' : x.hong === 'huy' ? 'Đã bấm Huỷ nhưng Google Sheets có dòng sửa tay nên app chưa trừ. Nhắn anh Hào kiểm lại.' : x.sau ? 'Có tên trong chốt ca sau, đang tính 2 lần. Bấm Huỷ.' : x.ngoai ? 'Chốt ca không còn tên bạn này, xem lại.' : x.sheets < 0 ? 'Google Sheets có dòng trừ ' + -x.sheets + ' phút ở ca này. Nhắn anh Hào kiểm lại.' : x.sheets ? 'Google Sheets có dòng khác ' + x.sheets + ' phút nên số này có thể chưa được ghi. Nhắn anh Hào kiểm lại.' : ''; return t ? '<span class="cai" style="color:var(--cam)">' + t + '</span>' : ''; }
  function khoa(k) { if ($('tgO')) [].forEach.call($('tgO').lastChild.querySelectorAll('button, input, select'), function (x) { if (x.id !== 'tgDong') x.disabled = k || !!HUY[x.getAttribute('data-huy')]; }); }   // đang lưu thì không cho sửa
  function nhan() { var b = $('tgLuu'); if (!b) return; window.thoiHai(b); b.textContent = F.ten && +F.phut > 0 ? 'Cộng ' + (+F.phut) + ' phút cho ' + F.ten : 'Cộng giờ'; }
  function gan() {
    var t = $('tgO').lastChild; $('tgDong').onclick = dong; nhan();
    ['cn', 'ca', 'ten', 'phut'].forEach(function (k) { [].forEach.call(t.querySelectorAll('[data-' + k + ']'), function (b) { b.onclick = function () { F[k] = b.getAttribute('data-' + k); ve(); }; }); });
    if ($('tgNgay')) $('tgNgay').onchange = function () { F.ngay = this.value; ve(); };
    if ($('tgPhut')) $('tgPhut').oninput = function () { F.phut = this.value; [].forEach.call(t.querySelectorAll('[data-phut]'), function (b) { var on = b.getAttribute('data-phut') === F.phut; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); nhan(); };
    if ($('tgLy')) $('tgLy').oninput = function () { F.lyDo = this.value; };
    if ($('tgLuu')) $('tgLuu').onclick = function () {
      var b = this, n = Number(F.phut);
      if (!F.ten) return bao('Chọn bạn được cộng giờ.');
      if (!(n >= 1 && n <= D.toiDa && n % 1 === 0)) return bao('Nhập số phút từ 1 tới ' + D.toiDa + '.');
      if (F.lyDo.trim().length < 3) { bao('Ghi lý do.'); $('tgLy').focus(); return; }
      var g = { cn: F.cn, ngay: F.ngay, ca: F.ca, ten: F.ten, phut: n, lyDo: F.lyDo.trim() }, f = F; f.luu = true; khoa(true); bao('');   // f: màn lúc bấm lưu. Đóng rồi mở lại là màn khác, không được xoá hay khoá nhầm
      A.nv('tgThem', g).then(function () { f.luu = false; f.ten = ''; f.phut = ''; f.lyDo = ''; return tai('Đã cộng ' + n + ' phút cho ' + g.ten + '.', f); }, function (er) { f.luu = false; if (f === F && $('tgBao')) { khoa(false); bao(er.message); } else window.MF_NUT.toast('Chưa cộng được cho ' + g.ten + ': ' + er.message, { loai: 'loi' }); });
    };
    [].forEach.call(t.querySelectorAll('[data-huy]'), function (b) { b.onclick = function () { window.hai(b, 'Huỷ thật?', function () { var f = F, id = +b.getAttribute('data-huy'); HUY[id] = 1; b.disabled = true;   // HUY: đang chờ máy chủ, vẽ lại màn vẫn khoá nút
      A.nv('tgXoa', { id: id }).then(function () { return tai('Đã nhận lệnh huỷ. Lương trừ lại sau khi Google Sheets ghi, có vướng thì app báo.', f); }, function (er) { window.MF_NUT.toast(er.message, { loai: 'loi' }); }).then(function () { delete HUY[id]; if (F && !F.luu && $('tgO')) khoa(false); }); }); }; });
  }
  function tai(xong, f) {
    if (xong) window.MF_NUT.toast(xong, { loai: 'ok' });
    if (f && f !== F) return;   // đã mở màn khác: chỉ báo xong, không vẽ lại màn đang dùng
    var l = ++LUOT;   // nhiều lượt tải chồng nhau: chỉ lấy lượt gọi sau cùng
    return A.nv('tgDS').then(function (d) { if (l !== LUOT) return; D = d; if ($('tgO')) { ve(); if (F.luu) khoa(true); } }, function (er) { if (l !== LUOT || !$('tgO')) return; var t = $('tgO').lastChild;
      t.innerHTML = '<div class="oca-dau"><b id="tgTieu">Thêm giờ công</b><button type="button" class="kn2" id="tgDong">Đóng</button></div><div id="tgLoi"></div>'; $('tgDong').onclick = dong; window.loiTai($('tgLoi'), er, function () { tai(); }); });
  }
  function mo() {
    dong(); truoc = document.activeElement; F = { cn: '', ngay: '', ca: '', ten: '', phut: '', lyDo: '', nv: [] };
    var o = document.createElement('div'); o.id = 'tgO'; o.className = 'oca'; o.innerHTML = '<div class="oca-nen"></div><div class="oca-the" role="dialog" aria-modal="true" aria-labelledby="tgTieu"><div class="oca-dau"><b id="tgTieu">Thêm giờ công</b><button type="button" class="kn2" id="tgDong">Đóng</button></div><p class="cai">Đang tải…</p></div>';
    document.body.appendChild(o); o.firstChild.onclick = dong; $('tgDong').onclick = dong; $('tgDong').focus(); document.addEventListener('keydown', phim); tai();
  }
  window.ThemGio = { gan: function (ctx) { A = ctx; }, mo: mo, dong: dong };
})();
