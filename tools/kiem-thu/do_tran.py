import asyncio, functools, http.server, os, socketserver, sys, threading
sys.path.insert(0, 'tools/kiem-thu')
import types
F='tools/kiem-thu/kiem_thu.py'; src=open(F).read(); K=types.ModuleType('kt'); K.__file__=os.path.abspath(F); exec(compile(src[:src.rindex('\n'+[l for l in src.splitlines() if 'asyncio.run(' in l and not l.startswith(' ')][-1])], F, 'exec'), K.__dict__)
from playwright.async_api import async_playwright
JS = """()=>{const o=[innerWidth,document.documentElement.scrollWidth,document.fonts.size,[...document.fonts].filter(f=>f.status=='loaded').length];document.querySelectorAll('body *').forEach(e=>{const b=e.getBoundingClientRect();const r=document.createRange();r.selectNodeContents(e);const c=r.getBoundingClientRect();const m=Math.max(b.right,c.right);if(m>innerWidth-22)o.push(e.tagName+'.'+e.className+' '+m.toFixed(1)+' '+getComputedStyle(e).fontSize+' '+(e.textContent||'').slice(0,60))});return o.join('\\n')}"""
async def main():
    srv = K.chay_may_chu()
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for d in ('cn=CN1&t=THU', 'cn=CN1', 'cn=CN2&lang=en'):
            pg = await K.trang(b, '/dat-lich/?' + d, kich=(320, 844)); await pg.wait_for_timeout(500)
            print('==', d); print(await pg.evaluate(JS))
        await b.close()
    srv.shutdown()
asyncio.run(main())
