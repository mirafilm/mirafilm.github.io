#!/usr/bin/env python3
"""Ghi bản TĨNH của chân trang pháp lý (+ nội dung trang /chinh-sach/) vào HTML – 12/12/2026.

Vì sao: chân trang (chung/phap-ly.js) và trang chính sách (chinh-sach/chinh-sach.js) do JavaScript vẽ, nên máy quét
tuân thủ, người duyệt hồ sơ TMĐT và máy tìm kiếm đọc HTML gốc không thấy tên công ty, MST, địa chỉ, link chính sách.
Công cụ này mở từng trang bằng Chromium (tiếng Việt), lấy đúng HTML mà JS vẽ ra, rồi ghi vào giữa các dấu
<!--tinh:...--> ... <!--/tinh:...--> trong file HTML. Khi trang chạy, JS vẫn vẽ lại (đổi ngôn ngữ, số liệu mới).

Chạy lại SAU KHI sửa cau-hinh/mirafilm.json › doanh_nghiep / thuong_hieu / luu_anh / dat_lich hoặc câu chữ chính sách:
    PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers python3 tools/tinh-phap-ly.py
Kiểm thử (tools/kiem-thu/kiem_thu.py) báo lỗi nếu bản tĩnh lệch với bản JS vẽ.
"""
import asyncio, functools, http.server, os, re, socketserver, sys, threading

GOC = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TRANG = {'index.html': '/', 'phong/index.html': '/phong/', 'dat-lich/index.html': '/dat-lich/',
         'lay-so/index.html': '/lay-so/', 'a/index.html': '/a/', 'chinh-sach/index.html': '/chinh-sach/'}


class Tinh(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def bo_tinh(html):
    html = re.sub(r'<!--tinh:([\w-]+)-->.*?<!--/tinh:\1-->\n?', '', html, flags=re.S)
    return html


def gan(html, ten, noi_dung, cho):
    """Chèn khối <!--tinh:ten-->noi_dung<!--/tinh:ten--> vào vị trí 'cho' (regex, chèn ngay sau/trước)."""
    khoi = '<!--tinh:%s-->%s<!--/tinh:%s-->' % (ten, noi_dung, ten)
    if ten == 'css':
        return html.replace('</head>', khoi + '\n</head>', 1)
    if ten == 'chan-trang':
        return html.replace('</body>', khoi + '\n</body>', 1)
    if ten == 'cs':
        return html.replace('<div class="wrap" id="app"></div>', '<div class="wrap" id="app">' + khoi + '</div>', 1)
    raise ValueError(ten)


async def lay(pg, duong):
    await pg.goto('http://127.0.0.1:%d%s' % (CONG, duong))
    await pg.wait_for_selector('footer.mfpl .dau', timeout=10000)
    await pg.wait_for_timeout(300)
    return await pg.evaluate('''() => ({
        css: document.getElementById('mfpl-css').textContent,
        ft: document.querySelector('footer.mfpl').outerHTML,
        cs: (document.querySelector('#app .cs') || {}).outerHTML || ''
    })''')


async def main(chi_kiem=False):
    from playwright.async_api import async_playwright
    # máy chủ phục vụ bản HTML đã bỏ phần tĩnh (để JS vẽ từ đầu, không lấy lại bản cũ)
    goc_tam = {f: bo_tinh(open(os.path.join(GOC, f), encoding='utf-8').read()) for f in TRANG}

    class PV(Tinh):
        def do_GET(self):
            p = self.path.split('?')[0]
            for f, d in TRANG.items():
                if p == d or p == d + 'index.html':
                    b = goc_tam[f].encode('utf-8')
                    self.send_response(200); self.send_header('Content-Type', 'text/html; charset=utf-8'); self.send_header('Content-Length', str(len(b))); self.end_headers(); self.wfile.write(b)
                    return
            return super().do_GET()

    socketserver.TCPServer.allow_reuse_address = True
    srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(PV, directory=GOC))
    global CONG
    CONG = srv.server_address[1]
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    lech = []
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, locale='vi-VN', timezone_id='Asia/Ho_Chi_Minh')
        await ctx.add_init_script("try{localStorage.setItem('mf_lang','vi')}catch(e){}")
        await ctx.route(re.compile(r'^https://(?!127\.0\.0\.1).*'), lambda r: r.abort())   # không gọi máy chủ thật / đo lường
        pg = await ctx.new_page()
        for f, d in TRANG.items():
            r = await lay(pg, d)
            html = goc_tam[f]
            html = gan(html, 'css', '<style id="mfpl-css">' + r['css'] + '</style>', None)
            html = gan(html, 'chan-trang', r['ft'], None)
            if f == 'chinh-sach/index.html':
                html = gan(html, 'cs', r['cs'], None)
            cu = open(os.path.join(GOC, f), encoding='utf-8').read()
<<<<<<< Updated upstream
            nam = lambda h: re.sub(r'© 20\d\d', '©', h) if chi_kiem else h   # chỉ khác năm bản quyền thì không tính là lệch: sang năm mới kiểm thử sẽ chặn mọi lần đưa lên
=======
            nam = (lambda x: re.sub(r'© 20\d\d', '©', x)) if chi_kiem else (lambda x: x)   # 01/01: sang năm mới chỉ khác số năm thì không chặn việc đưa web lên, JS vẫn hiện năm đúng
>>>>>>> Stashed changes
            if nam(cu) != nam(html):
                lech.append(f)
                if not chi_kiem:
                    open(os.path.join(GOC, f), 'w', encoding='utf-8').write(html)
        await b.close()
    srv.shutdown()
    return lech


if __name__ == '__main__':
    chi_kiem = '--kiem' in sys.argv
    lech = asyncio.run(main(chi_kiem))
    if chi_kiem:
        print('LỆCH: ' + ', '.join(lech) if lech else 'Bản tĩnh khớp.')
        sys.exit(1 if lech else 0)
    print('Đã ghi: ' + (', '.join(lech) if lech else 'không có gì đổi'))
