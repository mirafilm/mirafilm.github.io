"""In ảnh (thu nhỏ) và số đo ra nhật ký, để đọc được cả khi không tải được tệp đính kèm."""
import base64, glob, io, os, sys
from PIL import Image
for f in sorted(glob.glob(sys.argv[1] + '/*')):
    n = os.path.basename(f)
    if f.endswith('.json'): b = open(f, 'rb').read()
    elif f.endswith('.png'):
        a = Image.open(f).convert('RGB'); w = 2200 if n == 'studio.png' else 720 if '-p' in n else 480
        if a.width > w: a = a.resize((w, round(a.height * w / a.width)))
        o = io.BytesIO(); a.save(o, 'WEBP', quality=72); b = o.getvalue(); n = n[:-4] + '.webp'
    else: continue
    s = base64.b64encode(b).decode(); k = [s[i:i + 30000] for i in range(0, len(s), 30000)]
    for i, x in enumerate(k): print('@@%s|%d|%d|%s' % (n, i, len(k), x))
