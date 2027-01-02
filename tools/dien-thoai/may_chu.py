"""Máy chủ thử cho điện thoại giả lập: phục vụ web của kho này, máy chủ thật được GIẢ LẬP (dùng lại câu trả lời mẫu của kiem_thu.py).
Mỗi trang được chèn một đoạn mã nghe lệnh, để chay.py điều khiển trang trên Safari và Chrome thật của máy giả lập."""
import datetime, http.server, json, os, queue, re, threading, urllib.parse, time, uuid

GOC = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
CONG = int(os.environ.get('CONG', 8765))
O = 'http://localhost:%d' % CONG
KT = {'__file__': os.path.join(GOC, 'tools/kiem-thu/kiem_thu.py'), '__name__': 'kt'}
import sys; sys.path.insert(0, os.path.join(GOC, 'tools/kiem-thu'))
exec(compile(open(KT['__file__'], encoding='utf-8').read().replace('\nasyncio.run(main())', ''), 'kiem_thu', 'exec'), KT)
_h = datetime.datetime.utcnow() + datetime.timedelta(hours=7)
for i, n in enumerate(KT['NGAY']):
    d = _h + datetime.timedelta(days=i); th = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'][d.weekday()] + d.strftime(' %d/%m')
    n['d'] = d.strftime('%Y-%m-%d'); n['nhan'] = ('Hôm nay · ', 'Ngày mai · ', '')[i] + th

NGHE = r"""<script>(function(){var d=(document.cookie.match(/_d=([^;]+)/)||[])[1];if(!d||window.top!==window)return;window._loi=[];var P=Math.random().toString(36).slice(2);
addEventListener('error',function(e){if(e.message)_loi.push(String(e.message).slice(0,200))});addEventListener('unhandledrejection',function(e){_loi.push('P: '+String(e.reason&&e.reason.message||e.reason).slice(0,200))});
function g(m,u,b,f){var x=new XMLHttpRequest();x.open(m,u);x.onload=function(){f(x.responseText)};x.onerror=function(){setTimeout(function(){f('')},400)};x.send(b)}
function nghe(){g('GET','/_cho?d='+d+'&p='+P+'&t='+Date.now(),null,function(t){if(!t)return nghe();var c=JSON.parse(t);new Promise(function(r){r((0,eval)('(async()=>{'+c.js+'})()'))}).then(function(v){return{v:v===undefined?null:v}},function(e){return{e:String(e)}}).then(function(k){k.id=c.id;g('POST','/_xong',JSON.stringify(k),function(){});nghe()})})}
addEventListener('load',function(){setTimeout(nghe,300)});})();</script>"""
HANG = {}; XONG = {}; TRANG = {};   # TRANG: trang đang mở của từng máy; lượt chờ của trang cũ không được lấy lệnh 
KHOA = threading.Lock(); CU = set(); TOK = {}; KHOA2 = threading.Lock()   # TOK: mỗi máy đăng nhập riêng


def hang(d):
    with KHOA: return HANG.setdefault(d, queue.Queue())


def chay(d, js, cho=40):
    """Chạy mã trong trang đang mở trên máy d, trả về kết quả."""
    i = uuid.uuid4().hex; ev = threading.Event(); XONG[i] = [ev, None]
    hang(d).put({'id': i, 'js': js})
    if not ev.wait(cho):
        XONG.pop(i, None)
        try:
            while True: hang(d).get_nowait()
        except queue.Empty: pass
        raise TimeoutError('trang không trả lời trên ' + d)
    r = XONG.pop(i)[1]
    if 'e' in r: raise RuntimeError(r['e'])
    return r['v']


class H(http.server.SimpleHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'
    def __init__(s, *a): super().__init__(*a, directory=GOC)
    def log_message(s, *a): pass
    def gui(s, b, ct='application/json', ma=200, them=()):
        b = b if isinstance(b, bytes) else b.encode()
        s.send_response(ma); s.send_header('Content-Type', ct); s.send_header('Content-Length', str(len(b))); s.send_header('Cache-Control', 'no-store')
        for k, v in them: s.send_header(k, v)
        s.end_headers(); s.wfile.write(b)
    def do_GET(s):
        u = urllib.parse.urlsplit(s.path); q = dict(urllib.parse.parse_qsl(u.query)); p = u.path
        if p == '/_cho':
            d, g = q['d'], q['p']; het = time.time() + 15
            if TRANG.get(d) != g:
                if (d, g) in CU: return s.gui('')
                CU.add((d, g)); TRANG[d] = g
            while time.time() < het and TRANG.get(d) == g:
                try: return s.gui(json.dumps(hang(d).get(timeout=.1)))
                except queue.Empty: pass
            return s.gui('')
        if p == '/_di':   # mở trang mới tinh: xoá dữ liệu cũ, đặt dữ liệu cần, rồi sang trang
            TRANG.pop(q['d'], None); TOK[q['d']] = ''
            return s.gui("<!doctype html><script>localStorage.clear();sessionStorage.clear();var l=%s;for(var k in l)localStorage.setItem(k,l[k]);location.replace(%s)</script>" % (q.get('ls', '{}'), json.dumps(q['u'])),
                         'text/html;charset=utf-8', them=[('Set-Cookie', '_d=%s;path=/' % q['d']), ('Set-Cookie', '_mau=%s;path=/' % q.get('mau', ''))])
        if p.startswith('/album/'):
            f = ['anh1.jpg', 'anh2.jpg', 'anh3.jpg', 'ghep.jpg']
            return s.gui(json.dumps({'ok': True, 'd': {'luc': KT['NGAY'][0]['d'] + ' 14:20:00', 'phong': 'The Pop Art', 'het': KT['NGAY'][2]['d'], 'bat_st': True, 'st': {'toi_da': 3}, 'bat_gy': True, 'gy': False, 'bat_gn': True, 'gn': 0, 'kq': {'loai': 'pb', 'da': ''}, 'file': [{'t': t, 'kb': 1} for t in f]}}))
        if re.match('/(f|story|goi-y)/', p):
            ds = sorted(x for x in os.listdir(GOC + '/anh') if x.endswith('.jpg')); return s.gui(open(GOC + '/anh/' + ds[sum(map(ord, p)) % len(ds)], 'rb').read(), 'image/jpeg')
        if p.startswith(('/gs', '/_chan', '/dl', '/chon-chung')): return s.gui('{"loi":"gia lap"}', ma=404)
        f = os.path.normpath(GOC + urllib.parse.unquote(p))
        if f.startswith(GOC) and os.path.isdir(f): f += '/index.html'
        if f.startswith(GOC) and f.endswith(('.html', '.js', '.json')) and os.path.isfile(f):
            t = open(f, encoding='utf-8').read()
            t = re.sub(r'https://script\.google\.com/macros/s/[\w-]+/exec', O + '/gs', t).replace('https://api.mirafilm.vn', O)
            t = re.sub(r'https://(challenges\.cloudflare\.com|static\.cloudflareinsights\.com)', O + '/_chan', t)
            if f.endswith('.html'):
                them = NGHE
                if '_mau=nv' in (s.headers.get('Cookie') or '') and p.startswith('/nhan-vien/'):
                    them += '<script src="/nhan-vien/luong-mau.js"></script><script src="/nhan-vien/demo-mock.js"></script>'
                t = re.sub(r'(<head[^>]*>)', lambda m: m[1] + them, t, count=1)
            return s.gui(t, {'html': 'text/html', 'js': 'text/javascript', 'json': 'application/json'}[f.rsplit('.', 1)[1]] + ';charset=utf-8')
        return super().do_GET()
    def do_POST(s):
        b = s.rfile.read(int(s.headers.get('Content-Length') or 0)); p = s.path.split('?')[0]
        if p == '/_xong':
            k = json.loads(b); x = XONG.get(k.get('id'))
            if x: x[1] = k; x[0].set()
            return s.gui('{}')
        if p in ('/dem', '/loi'): return s.gui('{}')
        try: d = json.loads(b or b'{}')
        except ValueError: d = {}
        m = (re.search('_d=([^;]+)', s.headers.get('Cookie') or '') or [0, ''])[1]
        with KHOA2:
            KT['PHIEN_GIA']['tok'] = TOK.get(m, '')
            try: r = {'ok': True, 'd': KT['gia_lap'](d.get('fn'), d.get('args') or [])}
            except Exception as e: r = {'ok': False, 'err': str(e)}
            TOK[m] = KT['PHIEN_GIA'].get('tok', '')
        s.gui(json.dumps(r))


def mo():
    class S(http.server.ThreadingHTTPServer): daemon_threads = True; handle_error = lambda *a: None; request_queue_size = 64
    srv = S(('0.0.0.0', CONG), H); threading.Thread(target=srv.serve_forever, daemon=True).start(); return srv
