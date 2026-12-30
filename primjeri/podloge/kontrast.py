import json, sys, re
from PIL import Image
m = sys.argv[1]
def lum(c):
    f = lambda v: v/12.92 if v <= .03928 else ((v+.055)/1.055)**2.4
    r, g, b = (f(x/255) for x in c[:3]); return .2126*r+.7152*g+.0722*b
najg = {}
for s in json.load(open(m+'/sve.json')):
    im = Image.open(s['f']).convert('RGB')
    for x in s['r']:
        c = [float(v) for v in re.findall(r'[\d.]+', x['c'])]; a = c[3] if len(c) > 3 else 1
        X, Y, W, H = x['r']; L = []
        for yy in range(int(Y+H*.2), int(Y+H*.85)):
            for xx in range(int(X), int(X+W)):
                if 0 <= xx < im.width and 0 <= yy < im.height:
                    p = im.getpixel((xx, yy)); t = [c[i]*a+p[i]*(1-a) for i in range(3)]
                    A, B = lum(t), lum(p); L.append((max(A, B)+.05)/(min(A, B)+.05))
        if not L: continue
        L.sort(); q = L[int(len(L)*.03)]
        izlazi = X < x['g'][0]+2 or X+W > x['g'][0]+x['g'][2]-2
        d = najg.setdefault(s['k'], []); d.append((q, s['vino'], x['t'], izlazi))
for k in sorted(najg):
    d = sorted(najg[k]); print(k, 'najslabiji kontrast', ' · '.join('%.1f %s %s' % (q, v, t) for q, v, t, _ in d[:3]), '| sredina %.1f' % d[len(d)//2][0], '| tekst izlazi:', sum(1 for z in d if z[3]))
