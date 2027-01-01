/* Khung chat "Hỏi tiệm" (02/01/2027): trợ lý AI trả lời giá, giờ, phòng, đặt lịch theo cau-hinh/mirafilm.json.
   Chỉ hiện khi cấu hình có tro_ly_web.bat = true (nút do MF.nutHoi vẽ ở thanh đầu trang và menu). Máy chủ: api.mirafilm.vn, lệnh btHoiTiem.
   Nội dung chat chỉ nằm trên trang, tải lại là mất. Trả lời của trợ lý hiện dạng chữ, chỉ link của tiệm mới bấm được. */
(function () {
  'use strict';
  var T = {
    vi: { ten: 'Hỏi tiệm', phu: 'AI trả lời, có thể sai. Đừng gửi số điện thoại hay mật khẩu.', chao: 'Chào bạn, đây là trợ lý AI của Mirafilm. Bạn cần hỏi gì về giá, phòng chụp, giờ mở cửa hay đặt lịch?',
      goi: ['Giá chụp bao nhiêu?', 'Self-booth khác Photobooth thế nào?', 'Hôm nay mở cửa tới mấy giờ?', 'Cọc rồi có dời lịch được không?'], o: 'Nhập câu hỏi', gui: 'Gửi', dong: 'Đóng', soan: 'Đang trả lời', loi: 'Chưa gửi được. Bạn thử lại, hoặc nhắn Mirafilm qua Instagram, TikTok nhé.' },
    en: { ten: 'Ask us', phu: 'Answers by AI, may contain mistakes. Please don’t share phone numbers or passwords.', chao: 'Hi, this is Mirafilm’s AI assistant. What would you like to know about prices, rooms, opening hours or booking?',
      goi: ['How much is a session?', 'Self-booth or Photobooth?', 'What time do you close today?', 'Can I reschedule after paying the deposit?'], o: 'Type your question', gui: 'Send', dong: 'Close', soan: 'Replying', loi: 'Could not send. Please try again, or message Mirafilm on Instagram or TikTok.' } };
  var LINK = /https:\/\/(?:mirafilm\.vn|maps\.app\.goo\.gl|www\.instagram\.com\/mirafilm\.vn|www\.tiktok\.com\/@mirafilm\.vn)(?:\/[^\s]*)?/g;
  var tin = [], ban = false, hop = null, truoc = null;
  function $(s) { return hop.querySelector(s); }
  function el(the, lop, chu) { var e = document.createElement(the); if (lop) e.className = lop; if (chu) e.textContent = chu; return e; }
  function cuon() { var k = $('.htK'); k.scrollTop = k.scrollHeight; }
  function them(lop, chu) {
    var e = el('div', 'htT ' + lop), vt = 0, m; LINK.lastIndex = 0;
    while (lop !== 'k' && (m = LINK.exec(chu))) {
      var u = m[0].replace(/[.,!?;:)]+$/, ''), a = el('a', '', u.replace(/^https:\/\/(www\.)?/, '').replace(/\/$/, '')); a.href = u; if (!/^https:\/\/mirafilm\.vn/.test(u)) { a.target = '_blank'; a.rel = 'noopener'; }
      e.append(chu.slice(vt, m.index), a); vt = m.index + u.length;
    }
    e.append(chu.slice(vt)); $('.htK').append(e); cuon(); return e;
  }
  function nguoiThat() {
    var x = ((MF.CFG.thuong_hieu || {}).mang_xa_hoi) || {}, d = el('div', 'htN');
    [['Instagram', x.instagram], ['TikTok', x.tiktok]].forEach(function (y) { if (!y[1]) return; var a = el('a', 'pill line', y[0]); a.href = y[1]; a.target = '_blank'; a.rel = 'noopener'; d.append(a); });
    $('.htK').append(d); cuon();
  }
  function gui(s) {
    s = String(s || '').trim(); if (!s || ban) return;
    var t = T[MF.L], h = hop, g = $('.htG'); if (g) g.remove();
    ban = true; $('.htF button').disabled = true; them('k', s); tin.push({ v: 'k', c: s });
    var cho = them('m cho', t.soan);
    function xong() { ban = false; cho.remove(); if (hop === h) { $('.htF button').disabled = false; } }
    MF.api('btHoiTiem', [{ tin: tin.slice(-10), en: MF.L === 'en' }], function (d) {
      xong(); tin.push({ v: 't', c: d.tra_loi }); if (hop !== h) return;
      them('m', d.tra_loi); if (d.loai === 'chuyen') nguoiThat();
    }, function (e) { xong(); tin.pop(); if (hop !== h) return; them('m', e && /Instagram/.test(e.message) ? e.message : t.loi); nguoiThat(); });
  }
  function dong() { if (!hop) return; hop.remove(); hop = null; document.documentElement.classList.remove('htMo'); if (truoc && truoc.isConnected) truoc.focus(); }
  function mo(nut) {
    if (hop) return; var t = T[MF.L]; truoc = nut;
    hop = el('div', 'ht'); hop.setAttribute('role', 'dialog'); hop.setAttribute('aria-modal', 'true'); hop.setAttribute('aria-label', t.ten);
    hop.innerHTML = '<div class="htH"><div class="htD"><div><b></b><span></span></div><button type="button" class="htX"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div><div class="htK" aria-live="polite"></div><form class="htF"><input maxlength="500" autocomplete="off" enterkeyhint="send"><button class="pill gold"></button></form></div>';
    $('.htD b').textContent = t.ten; $('.htD span').textContent = t.phu; $('.htX').setAttribute('aria-label', t.dong); $('.htF input').placeholder = t.o; $('.htF input').setAttribute('aria-label', t.o); $('.htF button').textContent = t.gui; $('.htF button').disabled = ban;
    document.body.append(hop); document.documentElement.classList.add('htMo');
    them('m', t.chao); tin.forEach(function (x) { them(x.v === 'k' ? 'k' : 'm', x.c); });
    if (!tin.length) { var g = el('div', 'htG'); t.goi.forEach(function (c) { var b = el('button', '', c); b.type = 'button'; b.addEventListener('click', function () { gui(c); }); g.append(b); }); $('.htK').append(g); }
    $('.htF').addEventListener('submit', function (e) { e.preventDefault(); if (ban) return; var o = $('.htF input'), s = o.value; o.value = ''; gui(s); });
    hop.addEventListener('click', function (e) { if (e.target === hop || e.target.closest('.htX')) dong(); });
    $(matchMedia('(pointer:fine)').matches ? '.htF input' : '.htX').focus();
  }
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-hoi]'); if (b) { e.preventDefault(); mo(b); } });
  document.addEventListener('keydown', function (e) {
    if (!hop) return; if (e.key === 'Escape') { e.stopPropagation(); dong(); return; }
    if (e.key === 'Tab') { var f = hop.querySelectorAll('button:not(:disabled),input,a[href]'), a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
  }, true);
})();
