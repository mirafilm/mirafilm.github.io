"""Soát giao diện trên điện thoại giả lập bằng Mobile Runner.
  python3 chay.py ios|android <mobile-runner> <thư mục ảnh> <máy> [<máy>...]
  python3 chay.py thu - <thư mục ảnh> 390x844     (chạy thử kịch bản bằng Chromium, không cần điện thoại)"""
import base64, concurrent.futures as cf, glob, io, json, os, re, subprocess, sys, time, traceback, urllib.parse
from PIL import Image
import may_chu as M

LOAI, BIN, RA = sys.argv[1:4]; MAY = sys.argv[4:]
os.makedirs(RA, exist_ok=True)
DN = "await new Promise(r=>setTimeout(r,500));dnEmail.value='admin@example.test';dnMk.value='Matkhau123';window.sangBanDo=null;dnNut.click();await new Promise(r=>setTimeout(r,1800));"
def nv(t, them=''): return "var c=document.createElement('style');c.textContent='body>div:has([data-v=ql]){display:none!important}';document.head.appendChild(c);await new Promise(r=>setTimeout(r,900));chonTabNV('%s');await new Promise(r=>setTimeout(r,900));%s" % (t, them)
EN = {'mf_lang': 'en'}
# mã, đường dẫn, localStorage, dữ liệu mẫu, mã chạy sau khi mở, số màn chụp tối đa
KB = [
 ('k01-trang-chu', '/', {}, '', '', 6), ('k02-trang-chu-en', '/', EN, '', '', 6),
 ('k03-dat-lich', '/dat-lich/?cn=CN1', {}, '', '', 4), ('k04-dat-lich-cn2-en', '/dat-lich/?cn=CN2', EN, '', "await new Promise(r=>setTimeout(r,900));document.querySelector('.slot').click()", 5),
 ('k05-lich-da-dat', '/dat-lich/?t=THU', {}, '', '', 3), ('k06-cho-coc', '/dat-lich/?t=CHO', {}, '', '', 3),
 ('k07-boc-so', '/lay-so/?cn=CN1', {}, '', '', 3), ('k08-boc-so-en', '/lay-so/?cn=CN1', EN, '', '', 3),
 ('k09-album', '/a/?abcdefgh2345', {}, '', '', 5), ('k10-album-en', '/a/?abcdefgh2345', EN, '', '', 5),
 ('k11-chon-anh', '/chon-anh/#demo3', {}, '', '', 4), ('k12-chon-anh-khung', '/chon-anh/#demo2buoc3tet', {}, '', '', 4), ('k13-chon-anh-en', '/chon-anh/#demo3', EN, '', '', 3),
 ('k14-than-thiet', '/loyalty/', {}, '', '', 3), ('k15-phong', '/phong/', {}, '', '', 4), ('k16-phong-elevator', '/phong/the-elevator/', {}, '', '', 3),
 ('k17-chi-nhanh-1', '/chi-nhanh/quan-1/', {}, '', '', 3), ('k18-chinh-sach', '/chinh-sach/', {}, '', '', 3),
 ('n01-dang-nhap', '/nhan-vien/', {}, '', '', 1),
 ('n02-ca', '/nhan-vien/', {}, 'nv', nv('tabCa'), 3), ('n03-chot-ca', '/nhan-vien/', {}, 'nv', nv('tabChot'), 4), ('n04-lich', '/nhan-vien/', {}, 'nv', nv('tabLich'), 4),
 ('n05-so-tay', '/nhan-vien/', {}, 'nv', nv('tabSoTay'), 2), ('n06-hoi-dap', '/nhan-vien/', {}, 'nv', nv('tabHoiDap'), 2), ('n07-uu-dai', '/nhan-vien/', {}, 'nv', nv('tabUuDai'), 2),
 ('n08-thong-bao', '/nhan-vien/', {}, 'nv', nv('tabTB'), 2), ('n09-them', '/nhan-vien/', {}, 'nv', nv('tabThem'), 2),
 ('q01-viec-quan-ly', '/nhan-vien/', {'mfdemo_vai': 'ql'}, 'nv', nv('tabDuyet'), 3),
 ('q02-can-duyet', '/nhan-vien/', {'mfdemo_vai': 'ql'}, 'nv', nv('tabDuyet', "document.querySelector('#segQL [data-q=dyNoi]').click()"), 3),
 ('q03-luong', '/nhan-vien/', {'mfdemo_vai': 'ql'}, 'nv', nv('tabDuyet', "document.querySelector('#segQL [data-q=lgNoi]').click()"), 3),
 ('b00-dang-nhap', '/booth/', {}, '', '', 1),
]
# bàn phím: trang, ô cần chạm
PHIM = [('p1-dat-lich', '/dat-lich/?cn=CN2', {}, '', "await new Promise(r=>setTimeout(r,900));document.querySelector('.slot').click()", '#sdt'),
        ('p2-than-thiet', '/loyalty/', {}, '', '', 'input[type=tel],input[inputmode]'), ('p3-nv-dang-nhap', '/nhan-vien/', {}, '', '', '#em'),
        ('p4-chot-ca', '/nhan-vien/', {}, 'nv', nv('tabChot'), '#ccBG'), ('p5-booth-dang-nhap', '/booth/', {}, '', '', '#dnMk'),
        ('p6-album-goi-y', '/a/?abcdefgh2345', {}, '', 'await new Promise(r=>setTimeout(r,2500))', 'textarea'), ('p7-duyet-ghi-chu', '/nhan-vien/', {'mfdemo_vai': 'ql'}, 'nv', nv('tabDuyet', "document.querySelector('#segQL [data-q=dyNoi]').click()"), '#dyGc99')]
CUON = r"""function _cuon(){var t=document.scrollingElement;if(t.scrollHeight>t.clientHeight+20)return t;var b=null;document.querySelectorAll('body *').forEach(function(e){if(e.scrollHeight>e.clientHeight+20&&e.clientHeight>200&&/auto|scroll/.test(getComputedStyle(e).overflowY)&&(!b||e.clientHeight>b.clientHeight))b=e});return b||t}
"""
DO = CUON + r"""
var W=document.documentElement.clientWidth,ra=[],nho=[],chu=[],cat=[];
function ten(e){return e.tagName.toLowerCase()+(e.id?'#'+e.id:'')+(typeof e.className==='string'&&e.className?'.'+e.className.trim().split(/\s+/).slice(0,2).join('.'):'')+' "'+(e.innerText||e.value||e.getAttribute('aria-label')||'').trim().replace(/\s+/g,' ').slice(0,40)+'"'}
function hien(e){if(e.checkVisibility&&!e.checkVisibility({checkOpacity:true,checkVisibilityCSS:true}))return false;var r=e.getBoundingClientRect();return r.width>1&&r.height>1}
function cuon(e){for(e=e.parentElement;e&&e!==document.body;e=e.parentElement){var s=getComputedStyle(e);if(/auto|scroll|hidden|clip/.test(s.overflowX))return true}return false}
document.querySelectorAll('body *').forEach(function(e){if(!hien(e))return;var r=e.getBoundingClientRect(),s=getComputedStyle(e);
 if((r.right>W+1||r.left<-1)&&!cuon(e)&&s.pointerEvents!=='none')ra.push(ten(e)+' '+Math.round(r.left)+'..'+Math.round(r.right));
 if(/^(INPUT|SELECT|TEXTAREA)$/.test(e.tagName)&&!/checkbox|radio|file|range|hidden|button|submit/.test(e.type)&&parseFloat(s.fontSize)<16)nho.push(ten(e)+' '+s.fontSize);
 if(/^(BUTTON|A|SUMMARY)$/.test(e.tagName)&&s.display!=='inline'&&(r.height<30||r.width<30))chu.push(ten(e)+' '+Math.round(r.width)+'x'+Math.round(r.height));
 if(/hidden|clip/.test(s.overflowX)&&e.scrollWidth>e.clientWidth+2&&e.children.length===0&&(e.innerText||'').trim())cat.push(ten(e)+' '+e.scrollWidth+'>'+e.clientWidth)});
// chữ đè lên chữ: so khung từng dòng chữ thật, bỏ phần nổi cố định (thanh dưới, nút nổi)
function noi(e){for(;e&&e!==document.body;e=e.parentElement)if(/fixed|sticky/.test(getComputedStyle(e).position))return true;return false}
var dong=[],de=[],tw=document.createTreeWalker(document.body,4);while(tw.nextNode()){var n=tw.currentNode,c=n.parentElement;if(!n.data.trim()||!c||/SCRIPT|STYLE|OPTION/.test(c.tagName)||!hien(c)||noi(c))continue;var g=document.createRange();g.selectNodeContents(n);[].forEach.call(g.getClientRects(),function(q){var k=[q.left,q.top+q.height*.12,q.right,q.bottom-q.height*.12];for(var z=c;z&&z!==document.body;z=z.parentElement){var y=getComputedStyle(z);if(y.overflowX!=='visible'||y.overflowY!=='visible'){var w=z.getBoundingClientRect();k=[Math.max(k[0],w.left),Math.max(k[1],w.top),Math.min(k[2],w.right),Math.min(k[3],w.bottom)]}}if(k[2]-k[0]>3&&k[3]-k[1]>3)dong.push(k.concat([n.data.trim().slice(0,30),c]))})}
dong.sort(function(a,b){return a[1]-b[1]});for(var i=0;i<dong.length;i++)for(var j=i+1;j<dong.length&&dong[j][1]<dong[i][3];j++){var a=dong[i],b=dong[j];if(a[5]!==b[5]&&Math.min(a[2],b[2])-Math.max(a[0],b[0])>3&&Math.min(a[3],b[3])-Math.max(a[1],b[1])>2)de.push(a[4]+' × '+b[4])}
return {de:de.slice(0,8),w:innerWidth,h:innerHeight,cao:_cuon().scrollHeight+innerHeight-_cuon().clientHeight,tran:document.documentElement.scrollWidth-W,url:location.pathname,ra:ra.slice(0,8),nho:nho.slice(0,8),chu:chu.slice(0,10),cat:cat.slice(0,8),loi:_loi.slice(0,5),chuDau:document.body.innerText.trim().slice(0,160)}
"""


class MCP:
    """Nói chuyện với Mobile Runner Studio đang chạy, như một agent."""
    def __init__(s, url):
        s.p = subprocess.Popen([BIN, 'mcp', '--join'], env=dict(os.environ, MOBILE_STUDIO_URL=url), stdin=subprocess.PIPE, stdout=subprocess.PIPE); s.n = 0
    def goi(s, ten, **a):
        s.n += 1; s.p.stdin.write(json.dumps({'jsonrpc': '2.0', 'id': s.n, 'method': 'tools/call', 'params': {'name': ten, 'arguments': a}}).encode() + b'\n'); s.p.stdin.flush()
        while True:
            l = s.p.stdout.readline()
            if not l: raise RuntimeError('Mobile Runner đóng kết nối khi ' + ten)
            r = json.loads(l)
            if r.get('id') == s.n: break
        if 'error' in r or r['result'].get('isError'): raise RuntimeError('%s: %s' % (ten, str(r)[:900]))
        for c in r['result']['content']:
            if c.get('type') == 'image': return base64.b64decode(c['data'])
        try: return json.loads(r['result']['content'][0]['text'])
        except (ValueError, KeyError): return r['result']['content']


def lenh(*a, cho=120): return subprocess.run(a, capture_output=True, text=True, timeout=cho)


class May:
    def __init__(s, ten, mcp): s.ten, s.mcp, s.ma = ten, mcp, re.sub('[^a-z0-9]+', '-', ten.lower()).strip('-')
    def bat(s):
        if LOAI == 'ios':
            ds = [(k, x) for k, v in json.loads(lenh('xcrun', 'simctl', 'list', 'devices', 'available', '--json').stdout)['devices'].items() for x in v if x['name'] == s.ten]
            if not ds:   # máy GitHub chưa có sẵn cỡ này thì tạo bằng iOS mới nhất đang cài
                rt = [r for r in json.loads(lenh('xcrun', 'simctl', 'list', 'runtimes', '--json').stdout)['runtimes'] if r['isAvailable'] and 'iOS' in r['identifier']][-1]
                u = lenh('xcrun', 'simctl', 'create', s.ten, s.ten, rt['identifier']); print('tạo', s.ten, u.stdout, u.stderr, flush=True); ds = [(rt['identifier'], {'udid': u.stdout.strip()})]
            s.os, x = sorted(ds, key=lambda d: [int(n) for n in re.findall(r'\d+', d[0])])[-1]; s.uid = x['udid']
            print(s.ten, s.os, lenh('xcrun', 'simctl', 'bootstatus', s.uid, '-b', cho=900).returncode, flush=True)
            s.tt = s.mcp.goi('start_ios', target=s.ma, udid=s.uid, device=s.ten)
        else:
            s.tt = s.mcp.goi('start_android', target=s.ma, avd=s.ten, options={'gpu': 'swiftshader', 'memory_mb': 3072, 'cores': 2, 'scale': 1})
            s.sr = s.tt['serial']; s.mcp.goi('wait_ready', target=s.ma, android='foreground', timeout_ms=300000); s.os = lenh(ADB, '-s', s.sr, 'shell', 'getprop', 'ro.build.version.release').stdout.strip()
            lenh(ADB, '-s', s.sr, 'reverse', 'tcp:8765', 'tcp:8765')
            lenh(ADB, '-s', s.sr, 'shell', 'pm grant com.android.chrome android.permission.POST_NOTIFICATIONS; am set-debug-app --persistent com.android.chrome; echo "chrome --disable-fre --no-default-browser-check --no-first-run" > /data/local/tmp/chrome-command-line; settings put secure show_ime_with_hard_keyboard 1')
            print('chrome', lenh(ADB, '-s', s.sr, 'shell', 'dumpsys package com.android.chrome | grep versionName').stdout.strip(), flush=True)
        print('SẴN SÀNG', s.ten, s.os, str(s.tt)[:300], flush=True)
    def url(s, u):
        if LOAI == 'ios': lenh('xcrun', 'simctl', 'openurl', s.uid, u)
        else: lenh(ADB, '-s', s.sr, 'shell', "am start -a android.intent.action.VIEW -n com.android.chrome/com.google.android.apps.chrome.Main -d '%s'" % u)
    def anh(s): return Image.open(io.BytesIO(s.mcp.goi('screenshot', target=s.ma))).convert('RGB')
    def cham(s, x, y): s.mcp.goi('tap', target=s.ma, x=x, y=y)
    def js(s, m, cho=40): return M.chay(s.ma, m, cho)


class Simctl(May):   # Mobile Runner không bám được vào iPhone này: mở trang và chụp bằng công cụ của Xcode, không chạm được
    def bat(s): s.os += ' (không qua Mobile Runner)'; print('DÙNG XCODE', s.ten, flush=True)
    def anh(s):
        f = '/tmp/%s.png' % s.ma; lenh('xcrun', 'simctl', 'io', s.uid, 'screenshot', f); return Image.open(f).convert('RGB')
    def cham(s, x, y): raise RuntimeError('không chạm được khi chạy bằng Xcode')


class Thu(May):   # Chromium thay điện thoại, để thử kịch bản
    def bat(s):
        from playwright.sync_api import sync_playwright
        w, h = map(int, s.ten.split('x')); s.pw = sync_playwright().start(); s.b = s.pw.chromium.launch(); s.p = s.b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2, is_mobile=True, has_touch=True).new_page(); s.os = 'chromium'
    def url(s, u): s.p.goto(u); s.p.wait_for_timeout(300)
    def anh(s): return Image.open(io.BytesIO(s.p.screenshot())).convert('RGB')
    def cham(s, x, y): s.p.touchscreen.tap(x / 2, y / 2)
    def js(s, m, cho=40):   # Playwright phải được nhường lượt thì trang mới chạy
        with cf.ThreadPoolExecutor(1) as e:
            f = e.submit(M.chay, s.ma, m, cho)
            while not f.done(): s.p.wait_for_timeout(50)
            return f.result()


def soat(s):
    kq = {'may': s.ten, 'os': s.os, 'kb': []}; lan1 = [1]
    def mo(u, ls, mau, sau):
        d = '/_di?' + urllib.parse.urlencode({'d': s.ma, 'u': u, 'ls': json.dumps(dict({'mf_lang': 'vi'}, **ls)), 'mau': mau})
        for lan in range(3):
            try:
                if lan1[0] or lan or LOAI == 'thu': s.url(M.O + d)
                else: s.js("setTimeout(function(){location.href=%s},50)" % json.dumps(d)); time.sleep(.6)
                for _ in range(20):
                    r = s.js("return [location.pathname,document.readyState]", 90 if lan1[0] else 30)
                    if r[0] == u.split('?')[0].split('#')[0]: break
                    time.sleep(.5)
                lan1[0] = 0; break
            except TimeoutError:
                s.anh().save('%s/%s-KET-%d.png' % (RA, s.ma, lan)); print('mở lại', s.ma, u, flush=True)
                if lan == 2: raise
        time.sleep(1.2)
        if sau: s.js(sau); time.sleep(.8)
    def chup(ma, toi_da, chuan):
        r = s.js(DO); n = min(toi_da, max(1, -(-r['cao'] // max(1, r['h'] - 60))))
        for i in range(n):
            s.js(CUON + "_cuon().scrollTo({top:%d,behavior:'instant'});await new Promise(r=>setTimeout(r,%d))" % (i * (r['h'] - 60), 1300 if LOAI == 'android' else 600)); s.anh().save('%s/%s-%s-%d.png' % (RA, s.ma, ma, i + 1))
        r.update(ma=ma, n=n); kq['kb'].append(r); print(s.ma, ma, {k: r[k] for k in ('w', 'h', 'cao', 'tran', 'ra', 'de', 'nho', 'cat', 'loi') if r[k]}, flush=True)
    def thu(ma, f):
        try: f()
        except Exception as e: kq['kb'].append({'ma': ma, 'hong': str(e)[:400]}); print('HỎNG', s.ma, ma, traceback.format_exc()[-700:], flush=True)
        json.dump(kq, open('%s/%s.json' % (RA, s.ma), 'w'), ensure_ascii=False, indent=1)
    if LOAI != 'thu': thu('khoi-dong', lambda: (mo('/', {}, '', ''), time.sleep(25)))   # máy ảo vẽ bằng CPU, lần mở đầu rất chậm
    if LOAI == 'ios':   # chạm một cái giữa màn để đóng bong bóng mẹo của Safari, nếu không nó che nửa dưới mọi ảnh
        def dong_meo(): mo('/', {}, '', ''); time.sleep(6); a = s.anh(); s.cham(a.width // 2, round(a.height * .4)); time.sleep(3)
        thu('dong-meo', dong_meo)
    for ma, u, ls, mau, sau, n in KB:
        thu(ma, lambda: (mo(u, ls, mau, sau), chup(ma, n, 0)))
    def booth():
        mo('/booth/', {}, '', DN); ds = s.js("return tabCo(TOI).map(function(t){return [t[0],t[1]]})"); print(ds, flush=True)
        for t, ten in ds:
            thu('b-' + t, lambda: (s.js("tab('%s');await new Promise(r=>setTimeout(r,1100))" % t), chup('b-' + t, 2, 0)))
    if re.match(os.environ.get('CHI') or '', 'booth'): thu('booth', booth)
    def phim(ma, u, ls, mau, sau, o):
        mo(u, ls, mau, sau); q = json.dumps(o)
        s.js("var e=document.querySelector(%s);e.scrollIntoView({block:'center',behavior:'instant'});var m=document.createElement('div');m.id='_moc';m.style.cssText='position:fixed;left:0;top:0;width:100%%;height:14px;background:#f0f;z-index:2147483647';document.documentElement.appendChild(m);await new Promise(r=>setTimeout(r,500))" % q)
        for _ in range(4):   # tìm vạch hồng = mép trên của trang, để đổi toạ độ trang sang toạ độ màn hình
            a = s.anh(); x = a.width // 3; hong = [y for y in range(a.height // 3) if (lambda c: c[0] > 170 and c[1] < 110 and c[2] > 170)(a.getpixel((x, y)))]; oy = None
            if hong: oy = max(0, round(hong[-1] + 1 - 14 * a.width / s.js('return innerWidth')))   # tính từ mép dưới: Safari iOS 26 tô màu vạch lên cả thanh trạng thái
            if oy is not None: break
            time.sleep(1)
        else: a.save('%s/%s-%s-LOI.png' % (RA, s.ma, ma)); raise RuntimeError('không thấy vạch mốc')
        r = s.js("_moc.remove();var r=document.querySelector(%s).getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2,innerWidth,innerHeight]" % q)
        k = a.width / r[2]; s.cham(round(r[0] * k), round(oy + r[1] * k)); time.sleep(2.2); s.anh().save('%s/%s-%s.png' % (RA, s.ma, ma))
        v = s.js("var e=document.querySelector(%s),r=e.getBoundingClientRect(),v=visualViewport;return {o:document.activeElement===e,tren:r.top-v.offsetTop,duoi:r.bottom-v.offsetTop,vh:v.height,phong:v.scale,cao:innerHeight}" % q)
        v.update(ma=ma, truoc=r[3]); kq['kb'].append(v); print(s.ma, v, flush=True)
    for p in PHIM: thu(p[0], lambda: phim(*p))
    return kq


def main():
    if os.environ.get('CHI'): KB[:] = [k for k in KB if re.match(os.environ['CHI'], k[0])]; PHIM[:] = [k for k in PHIM if re.match(os.environ['CHI'], k[0])]
    global ADB
    ADB = os.path.join(os.environ.get('ANDROID_HOME', ''), 'platform-tools', 'adb')
    M.mo()
    if LOAI == 'thu':
        for t in MAY: m = Thu(t, None); m.bat(); soat(m)
        return
    nha = os.environ['MOBILE_RUNNER_HOME']; os.makedirs(nha, exist_ok=True)
    st = subprocess.Popen([BIN, 'studio', '--no-browser'], stdin=subprocess.DEVNULL, stdout=open(RA + '/studio.log', 'w'), stderr=subprocess.STDOUT)
    for _ in range(60):
        f = glob.glob(nha + '/studio-url-*.txt')
        if f: break
        time.sleep(.5)
    url = open(f[0]).read().strip(); san = []
    for t in MAY:   # bật lần lượt cho đỡ tốn bộ nhớ
        m = May(t, MCP(url))
        try: m.bat(); san.append(m)
        except Exception as e:
            print('KHÔNG BẬT ĐƯỢC', t, str(e)[:900], flush=True)
            if LOAI == 'ios' and getattr(m, 'uid', ''): m.__class__ = Simctl; m.bat(); san.append(m)
    if not san: sys.exit('không bật được máy nào')
    with cf.ThreadPoolExecutor(len(san)) as e: list(e.map(soat, san))
    try:   # ảnh cửa sổ Studio với các máy đang mở
        for m in san: m.js("location.href='/_di?'+new URLSearchParams({d:'%s',u:'/'})" % m.ma)
    except Exception: pass
    time.sleep(5)
    try:
        from playwright.sync_api import sync_playwright
        with sync_playwright() as p:
            b = p.chromium.launch(); g = b.new_page(viewport={'width': 1440, 'height': 900}, device_scale_factor=2); g.goto(url); g.wait_for_timeout(9000); g.evaluate("history.replaceState(0,'','/')"); g.screenshot(path=RA + '/studio.png'); b.close()
    except Exception as e: print('ảnh Studio:', str(e)[:300])
    for m in san:
        try: m.mcp.goi('stop', target=m.ma)
        except Exception as e: print(str(e)[:200])
    st.terminate()


main()
