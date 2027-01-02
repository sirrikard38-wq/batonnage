#!/usr/bin/env python3
"""Oblici za kartu u kvizu, 2. korak: iz `oblici.py` u `src/data/karta.ts`.

Granica koju dijele dvije države (ili pokrajina i obala njezine države) zapisana je samo jednom – kao luk – pa se susjedi
uvijek točno poklapaju. Svaki je luk pojednostavljen (Visvalingam) tek toliko da se razlika ne vidi na karti na kojoj je
najveći: granica Slovenije zato ima više točaka od kineske.

  python -I lukovi.py <oblici.json> <izlaz.ts>
"""
import heapq
import json
import math
import sys

SRC, OUT = sys.argv[1], sys.argv[2]
D = json.load(open(SRC))
SNAP = 20000  # hvatište (1/20000°) da se isti rubovi sigurno prepoznaju
Q = 200  # zapis: 1/200° (oko pola kilometra)
W, H = 350, 250  # karta na mobitelu (px)
PX = 0.6  # dopuštena razlika (px)

ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'


def rings_of(g):
    for p in [g['coordinates']] if g['type'] == 'Polygon' else g['coordinates']:
        for r in p:
            out = []
            for x, y in r:
                q = (round(x * SNAP), round(y * SNAP))
                if not out or out[-1] != q:
                    out.append(q)
            if out[0] == out[-1]:
                out.pop()
            if len(out) >= 3:
                yield out


SHAPES = {}
for kind in ('land', 'near', 'area', 'spot'):
    for k, g in D[kind].items():
        SHAPES[(kind, k)] = list(rings_of(g))

# ——— lukovi ———
pair = {}
joint = set()
for rs in SHAPES.values():
    for r in rs:
        n = len(r)
        for i, v in enumerate(r):
            a, b = r[i - 1], r[(i + 1) % n]
            key = (a, b) if a < b else (b, a)
            if pair.setdefault(v, key) != key:
                joint.add(v)
arcs, index = [], {}


def arc(points, closed):
    """Redni broj luka (negativan = obrnuto: -1 - i)."""
    if closed:  # cijeli prsten bez čvorova: kreće uvijek od iste točke i u istom smjeru
        m = points.index(min(points))
        a = points[m:] + points[:m]
        b = [a[0]] + a[:0:-1]
        flip = b < a
        pts = tuple((b if flip else a) + [a[0]])
    else:
        a = list(points)
        flip = a[::-1] < a
        pts = tuple(a[::-1] if flip else a)
    if pts not in index:
        index[pts] = len(arcs)
        arcs.append(pts)
    i = index[pts]
    return -1 - i if flip else i


REFS, OWN = {}, {}
for key, rs in SHAPES.items():
    L = []
    for r in rs:
        cut = [i for i, v in enumerate(r) if v in joint]
        if not cut:
            ids = [arc(r, True)]
        else:
            ids = []
            for a, b in zip(cut, cut[1:] + [cut[0] + len(r)]):
                ids.append(arc([r[i % len(r)] for i in range(a, b + 1)], False))
        L.append(ids)
        for i in ids:
            OWN.setdefault(i if i >= 0 else -1 - i, set()).add(key)
    REFS[key] = L

# ——— koliko se gdje vidi ———
LAND_OF = {}
for land, ks in dict(FR='bdx bou bea rho loi cha pro lan swf jur cor als', IT='pie tos ven fvg taa lom emr mar umb laz abr cam pug cal sic sar lig', ES='cyl gal cat and ara mur val clm rio nav', DE='mos rhg pfa rhh fra',
                     AT='noe bur ste', US='ca or wa ny', AU='sa vic nsw waa tas', NZ='nth sth', AR='men', HR='sla brg ist dal', SI='pri pod pos').items():
    for k in ks.split():
        LAND_OF[k] = land
km = lambda b: ((b[2] - b[0]) * 111.32 * math.cos(math.radians((b[1] + b[3]) / 2)), (b[3] - b[1]) * 110.57)
SCALE, WIN = {}, {}
for k, b in D['box'].items():
    w, h = km(b)
    SCALE[k] = min(W * 0.9 / w, H * 0.94 / h, 1.3)
    # što stane na kartu oko te države
    cx, cy = (b[0] + b[2]) / 2, (b[1] + b[3]) / 2
    dx, dy = W / SCALE[k] / 2 / (111.32 * math.cos(math.radians(cy))), H / SCALE[k] / 2 / 110.57
    WIN[k] = (cx - dx, cy - dy, cx + dx, cy + dy)
# njemačka vinska područja imaju svoju, bližu kartu
ZOOM = {'mos': 1.05, 'rhg': 1.05, 'pfa': 1.05, 'rhh': 1.05, 'fra': 1.05}
WIN['DE2'], SCALE['DE2'] = (5.9, 48.75, 10.9, 50.9), 0.8


def tolerance(i):
    """Za luk i: dopuštena razlika (km) u točki (dužina, širina)."""
    own = 1e9
    for kind, k in OWN[i]:
        if kind == 'land':
            own = min(own, PX / SCALE[k])
        elif kind == 'area':
            own = min(own, PX / ZOOM.get(k, SCALE[LAND_OF[k]]))
        elif kind == 'spot':
            own = min(own, 0.45)

    def at(x, y):
        t = min(own, 14.0)
        for c, (x0, y0, x1, y1) in WIN.items():
            if x0 <= x <= x1 and y0 <= y <= y1:
                t = min(t, 2.2 * PX / SCALE[c])
        return t

    return at


def thin(pts, at):
    """Visvalingam: točka ispada dok je trokut koji čini sa susjedima manji od dopuštenog."""
    n = len(pts)
    P = [(x / SNAP, y / SNAP) for x, y in pts]
    k = math.cos(math.radians(sum(y for _, y in P) / n)) * 111.32
    X = [(x * k, y * 110.57) for x, y in P]
    lim = [at(*p) ** 2 for p in P]
    area = lambda a, b, c: abs((X[b][0] - X[a][0]) * (X[c][1] - X[a][1]) - (X[c][0] - X[a][0]) * (X[b][1] - X[a][1])) / 2
    prev, nxt = list(range(-1, n - 1)), list(range(1, n + 1))
    val = [1e18] * n
    hq = []
    for i in range(1, n - 1):
        val[i] = area(i - 1, i, i + 1) / lim[i]
        hq.append((val[i], i))
    heapq.heapify(hq)
    gone = [False] * n
    left = n
    keep = 4 if pts[0] == pts[-1] else 2
    top = 0.0
    while hq and left > keep:
        v, i = heapq.heappop(hq)
        if gone[i] or v != val[i]:
            continue
        if v >= 1:
            break
        top = max(top, v)
        gone[i] = True
        left -= 1
        a, b = prev[i], nxt[i]
        nxt[a], prev[b] = b, a
        for j in (a, b):
            if 0 < j < n - 1:
                val[j] = max(top, area(prev[j], j, nxt[j]) / lim[j])
                heapq.heappush(hq, (val[j], j))
    return [pts[i] for i in range(n) if not gone[i]]


def ring_area(ids, src):
    """Površina prstena (km²)."""
    pts = []
    for i in ids:
        a = src[i] if i >= 0 else src[-1 - i][::-1]
        pts += list(a)[:-1]
    if len(pts) < 3:
        return 0
    k = math.cos(math.radians(sum(y for _, y in pts) / len(pts) / SNAP)) * 111.32 / SNAP
    m = 110.57 / SNAP
    return abs(sum(pts[i - 1][0] * p[1] - p[0] * pts[i - 1][1] for i, p in enumerate(pts))) * k * m / 2


def small(key, ids):
    """Otočić koji se ni na najbližoj karti ne bi vidio."""
    kind, k = key
    a = ring_area(ids, arcs)
    if kind == 'spot':
        return False
    if any(o[0] == 'spot' for i in ids for o in OWN[i if i >= 0 else -1 - i]):
        return False
    x, y = (v / SNAP for v in arcs[ids[0] if ids[0] >= 0 else -1 - ids[0]][0])
    s = max([SCALE[c] for c, (x0, y0, x1, y1) in WIN.items() if x0 <= x <= x1 and y0 <= y <= y1] + [SCALE[k] if kind == 'land' else 0.03])
    return a * s * s < (5 if kind == 'land' else 9)


KEEP = {key: [ids for ids in rs if not small(key, ids)] for key, rs in REFS.items()}
used = sorted({i if i >= 0 else -1 - i for rs in KEEP.values() for ids in rs for i in ids})
new = {old: j for j, old in enumerate(used)}
slim = []
for i in used:
    pts = [(round(x * Q / SNAP), round(y * Q / SNAP)) for x, y in thin(list(arcs[i]), tolerance(i))]
    out = [pts[0]]
    for p in pts[1:]:
        if p != out[-1]:
            out.append(p)
    if len(out) == 1:
        out.append(pts[-1])
    slim.append(out)


def code(v):
    v = v * 2 if v >= 0 else -v * 2 - 1
    s = ''
    while True:
        d = v & 31
        v >>= 5
        s += ABC[d | (32 if v else 0)]
        if not v:
            return s


text = []
for a in slim:
    x = y = 0
    s = ''
    for px, py in a:
        s += code(px - x) + code(py - y)
        x, y = px, py
    text.append(s)
# susjedne (kandidati nikad nisu) idu u jednu skupinu: samo blijeda pozadina
name = lambda key: key[1] if key[0] in ('land', 'area') else ('@' + key[1] if key[0] == 'spot' else '~' + key[1])
ref = lambda i: new[i] if i >= 0 else -1 - new[-1 - i]
rows = {name(key): ';'.join(','.join(str(ref(i)) for i in ids) for ids in rs) for key, rs in KEEP.items() if rs}
with open(OUT, 'w') as f:
    f.write('// Obrisi za kartu u kvizu (države, šira vinska područja, otoci) – izvedeno, ne mijenjati rukom: `scripts/karta/oblici.py` pa `lukovi.py`.\n')
    f.write('// Izvor: Natural Earth (javno dobro). LUK: lukovi odvojeni točkom, točke kao razlike u 1/200° (5 bita po znaku). OBLIK: prsteni (;)\n')
    f.write('// od rednih brojeva lukova (negativan = obrnut, -1 - i). OKVIR: glavni dio države [zapad, jug, istok, sjever].\n')
    f.write(f"export const LUK =\n  '{'.'.join(text)}';\n")
    f.write('export const OBLIK: Record<string, string> = {\n')
    for k, v in rows.items():
        f.write(f"  '{k}': '{v}',\n")
    f.write('};\n')
    f.write('export const OKVIR: Record<string, [number, number, number, number]> = {\n')
    for k, b in D['box'].items():
        f.write(f'  {k}: {json.dumps(b)},\n')
    f.write('};\n')
    f.write('/** Gdje stoji naziv: [dužina, širina, koliko je oblik oko te točke širok (polumjer, km)]. */\n')
    f.write('export const SREDINA: Record<string, [number, number, number]> = {\n')
    for k, b in D['mid'].items():
        f.write(f"  '{k}': {json.dumps(b)},\n")
    f.write('};\n')
pts = sum(len(a) for a in slim)
shared = sum(1 for i in used if len(OWN[i]) > 1)
print(f'lukova {len(slim)} (zajedničkih {shared}), točaka {pts}, LUK {sum(map(len, text)) + len(text)} znakova, OBLIK {sum(len(k) + len(v) + 8 for k, v in rows.items())}')
for k in ('SI', 'HR', 'IT', 'FR', 'DE', 'US', 'CN'):
    print(k, 'mjerilo', round(SCALE[k], 3), 'točaka', sum(len(slim[new[i if i >= 0 else -1 - i]]) for ids in KEEP[('land', k)] for i in ids), 'prstena', len(KEEP[('land', k)]))
