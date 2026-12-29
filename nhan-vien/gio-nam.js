// 29/12 (Hào) Lịch › Ca của tôi: thẻ Giờ làm cả năm + tiến độ lương thâm niên theo từng đợt xét (không hạng, không tổng kết năm).
// Số do máy chủ tính (caToi › nam, may-chu cloudflare/src/gio-nam.js). Chỉ để xem, không ảnh hưởng lương. nam trống = ẩn thẻ.
(function () {
  function so(n) { var p = String(Math.round((Number(n) || 0) * 10) / 10).split('.'); return p[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (p[1] ? ',' + p[1] : ''); }
  function th(ym) { return +ym.slice(5, 7) + '/' + (+ym.slice(0, 4)); }
  function ngay(ym) { return '01/' + ('0' + +ym.slice(5, 7)).slice(-2) + '/' + (+ym.slice(0, 4)); }
  function lui1(ym) { var t = +ym.slice(0, 4) * 12 + (+ym.slice(5, 7)) - 2; return Math.floor(t / 12) + '-' + ('0' + (t % 12 + 1)).slice(-2); }
  function dot(k, min) {
    var p = Math.max(0, Math.min(100, k.gio / min * 100)), cong = 'cộng <b>' + so(k.muc) + 'đ mỗi giờ</b>.';
    var cau = k.qua ? (k.con ? 'Thiếu <b>' + so(k.con) + ' giờ</b>, đợt này chưa được cộng.' : 'Đủ giờ, được ' + cong) : (k.con ? 'Còn <b>' + so(k.con) + ' giờ</b> nữa là đủ.' : 'Đã đủ giờ. Từ ' + ngay(k.thang) + ' được ' + cong);
    return '<div class="gn-dot' + (k.con ? '' : ' du') + '"><div class="hang2"><span class="gn-ngay">Đợt ' + ngay(k.thang) + (k.qua ? ', đã xét' : '') + '</span><span class="gn-so"><b>' + so(k.gio) + '</b> / ' + so(min) + ' giờ</span></div>' +
      '<div class="gn-thanh" role="img" aria-label="Đã có ' + so(k.gio) + ' trên ' + so(min) + ' giờ"><i style="width:' + p.toFixed(1) + '%"></i></div>' +
      '<p class="gn-cau">' + cau + '</p><p class="cai">Tính giờ làm từ tháng ' + th(k.tu) + ' đến hết tháng ' + th(lui1(k.thang)) + '.</p></div>';
  }
  function the(nam) {
    if (!nam || typeof nam.tong !== 'number') return '';
    var t = nam.tn, r = '<div class="the gn"><h2>Giờ làm năm ' + (+nam.nam) + '</h2><p class="gn-to"><b>' + so(nam.tong) + '</b> giờ</p>';
    if (nam.truoc) r += '<p class="cai">Cả năm ' + (+nam.truoc.nam) + ' bạn làm ' + so(nam.truoc.tong) + ' giờ.</p>';
    if (t && t.ky && t.ky.length) r += '<div class="gn-tn"><h2>Lương thâm niên</h2>' + (t.cong ? '<p class="gn-dc">Bạn đang được cộng ' + so(t.cong) + 'đ mỗi giờ.</p>' : '') + t.ky.map(function (k) { return dot(k, t.min); }).join('') + '</div>';
    return r + '<p class="cai gn-cuoi">Giờ tính theo Chốt ca của cả 3 chi nhánh, chưa gồm phút làm thêm hay về sớm.</p></div>';
  }
  window.GioNam = { the: the };
})();
