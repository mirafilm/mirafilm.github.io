// 02/01/2027 (Hào "ok") Lịch › Ca của tôi: lương cuối của mình = lương ca + thưởng + điều chỉnh giờ + phụ cấp, từng dòng theo tuần, tuần nào quản lý đã duyệt.
// Số do máy chủ tính (caToi › du, thang[].tong.tong, dc, tuan; may-chu cloudflare/src/luong-toi.js). Máy chủ cũ không gửi `du` thì dang-ky.js vẽ bảng cũ.
(function () {
  function e(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function so(n) { var p = String(Math.round((Number(n) || 0) * 10) / 10).split('.'); return p[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (p[1] ? ',' + p[1] : ''); }
  function tien(n) { n = Math.round(Number(n) || 0); return (n < 0 ? '−' : '') + so(Math.abs(n)); }
  function dau(n) { return (n > 0 ? '+' : '') + tien(n); }
  function thu(d) { var x = new Date(d + 'T00:00:00Z'); return ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][x.getUTCDay()] + ' ' + d.slice(8, 10) + '/' + d.slice(5, 7); }
  function dong(t, phu, s, mau) { return '<div class="lt-d"><span>' + t + (phu ? '<small>' + phu + '</small>' : '') + '</span><b' + (mau ? ' class="' + mau + '"' : '') + '>' + s + '</b></div>'; }
  function the(th, ql) {
    var t = th.tong, dat = th.ca.filter(function (c) { return c.thuong; }).length;
    var cho = !th.chay && th.tuan.some(function (w) { return w.d && w.d !== 'ok'; });   // tháng đã hết mà còn tuần chưa duyệt: số còn có thể đổi
    return '<div class="the lt"><h2>Lương ' + e(th.nhan.toLowerCase()) + (th.chay ? ', tạm tính' : cho ? ', chờ duyệt' : '') + '</h2><p class="lt-to"><b>' + tien(t.tong) + 'đ</b></p>' +
      (th.lech ? '<p class="lt-lech">' + (t.tong + th.lech ? 'Bảng lương đang ghi ' + tien(t.tong + th.lech) + 'đ, khác số trên.' : 'Bảng lương chưa có tên bạn ở tháng này.') + (th.lechDem ? ' Bảng lương cập nhật mỗi đêm. Hôm sau vẫn khác thì nhắn quản lý.' : ' Nhắn quản lý kiểm lại.') + '</p>' : '') +
      dong('Lương ca', t.ca + ' ca, ' + so(t.gio) + ' giờ', tien(t.luong)) +
      dong('Thưởng doanh thu', dat ? dat + ' ca đạt mốc' : 'chưa ca nào đạt', tien(t.thuong)) +
      (t.dcGio || th.dc.some(function (x) { return x.phut; }) ? dong('Điều chỉnh giờ', 'làm thêm, đi trễ, chia ca', dau(t.dcGio), t.dcGio < 0 ? 'tru' : '') : '') +
      (t.phuCap || th.dc.some(function (x) { return !x.phut; }) ? dong(t.phuCap < 0 ? 'Phạt, phụ cấp' : 'Phụ cấp', '', dau(t.phuCap), t.phuCap < 0 ? 'tru' : '') : '') +
      (ql ? '<p class="cai">Chưa gồm lương quản lý.</p>' : '') + '</div>';
  }
  var TT = { ok: ['Đã duyệt', 'ok'], cho: ['Chờ duyệt', ''], doi: ['Số vừa đổi, chờ duyệt lại', 'doi'], chay: ['Đang chạy', ''] };
  function tuan(w, th) {
    var tt = w.d === 'mot' ? [(w.ok || []).join(', ') + ' đã duyệt, còn chờ chi nhánh khác', ''] : TT[w.d], trong = function (x) { return x.d >= w.tu && x.d <= w.den; };
    var ds = th.ca.filter(trong).map(function (c) { return { d: c.d, k: c.ca, o: 0, c: c }; }).concat(th.dc.filter(trong).map(function (x) { return { d: x.d, k: x.ca, o: 1, x: x }; }));
    ds.sort(function (a, b) { return a.d < b.d ? -1 : a.d > b.d ? 1 : a.k < b.k ? -1 : a.k > b.k ? 1 : a.o - b.o; });
    var ngay = '', ca = '';
    return '<div class="the lt-tuan"><div class="lt-dau"><h2>Tuần ' + e(w.nhan) + '</h2><b>' + tien(w.tong) + '</b>' + (tt ? '<span class="lt-tt ' + tt[1] + '">' + e(tt[0]) + '</span>' : '') + '</div>' + ds.map(function (r) {
      var n = r.d === ngay ? '' : thu(r.d), c = r.c, x = r.x, moc = [(c || x).cn, (c || x).ca].filter(Boolean).join(' | '), cung = moc === ca && !n; ngay = r.d; ca = moc;   // cung: dòng điều chỉnh nằm ngay dưới ca của nó, khỏi ghi lại chi nhánh, ca
      if (c) return '<div class="kd"><span class="km">' + n + '</span><div class="kt"><span>' + e(c.cn) + ' | ' + e(c.ca) + '</span><span class="cai">' + so(c.gio) + ' giờ' + (/^(T\d|CN)/.test(c.loai || '') ? '' : ' | ' + e(c.loai)) + (c.thuong ? ' | gồm thưởng ' + tien(c.thuong) : '') + '</span></div><span class="ks">' + tien(c.luong + c.thuong) + '</span></div>';
      return '<div class="kd lt-dc"><span class="km">' + n + '</span><div class="kt"><span>' + e(x.loai || 'Điều chỉnh') + (x.phut ? ' ' + so(Math.abs(x.phut)) + ' phút' : '') + '</span><span class="cai">' + e([cung ? '' : moc, x.ly].filter(Boolean).join(' | ')) + '</span></div><span class="ks ' + (x.tien < 0 ? 'tru' : 'cong') + '">' + dau(x.tien) + '</span></div>';
    }).join('') + '</div>';
  }
  function ds(th, luc) {
    return (th.tuan.length ? th.tuan.map(function (w) { return tuan(w, th); }).reverse().join('') : '<div class="the"><p class="cai">Chưa có ca nào trong tháng.</p></div>') +
      '<p class="cai">Tính theo Chốt ca. Hết tuần thì quản lý mới duyệt được. Thấy số chưa đúng thì nhắn quản lý chi nhánh đó. Cập nhật lúc ' + e(luc || '') + '.</p>';
  }
  window.LuongToi = { the: the, ds: ds };
})();
