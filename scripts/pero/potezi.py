#!/usr/bin/env python3
"""Potezi pera za slova: iz fonta izvuče središnju crtu svakog slova, debljinu duž nje te redoslijed i smjer pisanja.

Time se u analizi nazivi ispisuju kao nalivperom (`src/components/pero.ts`): preko stvarnog slova ide maska koja raste duž ovih
poteza, pa je svaki dio slova vidljiv tek kad pero dođe do njega. Zapis je `src/data/pero.ts`.

Pokretanje (numpy, scipy, scikit-image, pillow, fonttools i brotli u vlastitom okruženju):
  python potezi.py <mapa s .ttf> <izlaz.ts> [<mapa za pregled>]
Fontovi su s https://github.com/google/fonts (licenca OFL 1.1).
"""
import base64
import io
import math
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage
from skimage.morphology import skeletonize

# obitelj fonta (kako se zove u CSS-u; kosi rez s „Italic” na kraju) → datoteka. Redom: deset fontova za nazive i podatke u analizi
# (`src/components/pera.ts`), pa pisani fontovi naziva vina (Andersenovi stilovi; Parisienne je u oba popisa).
FONTS = {
    'Playball': 'Playball-Regular.ttf',
    'Berkshire Swash': 'BerkshireSwash-Regular.ttf',
    'Norican': 'Norican-Regular.ttf',
    'DM Serif Display Italic': 'DMSerifDisplay-Italic.ttf',
    'Playfair Display Italic': 'PlayfairDisplay-Italic[wght].ttf',
    'Courgette': 'Courgette-Regular.ttf',
    'Damion': 'Damion-Regular.ttf',
    'Style Script': 'StyleScript-Regular.ttf',
    'Dancing Script': 'DancingScript[wght].ttf',
    'Parisienne': 'Parisienne-Regular.ttf',
    'Pinyon Script': 'PinyonScript-Regular.ttf',
    'Petit Formal Script': 'PetitFormalScript-Regular.ttf',
    'Great Vibes': 'GreatVibes-Regular.ttf',
    'Italianno': 'Italianno-Regular.ttf',
}
# slova bez kvačica: č, ć, š, ž, é… su isto slovo i znak iznad njega (on se dopiše na kraju)
CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyzđĐßøØłŁæÆœŒı' + '0123456789%€&()/,.-–:;!?\'’"„”+°·'
PX = 420  # veličina slova pri mjerenju (px po em)
N8 = [(-1, -1), (-1, 0), (-1, 1), (0, -1), (0, 1), (1, -1), (1, 0), (1, 1)]


def raster(font, ch):
    """Slovo kao slika; vraća (maska, x0, y0) – položaj lijevog ruba i osnovne crte u slici."""
    pad = PX // 2
    im = Image.new('L', (PX * 3, PX * 3), 0)
    ImageDraw.Draw(im).text((pad * 2, PX * 2), ch, font=font, fill=255, anchor='ls')
    return np.asarray(im) > 127, pad * 2, PX * 2


def edges_of(sk):
    """Kostur kao graf: bridovi su lanci piksela između čvorova (krajeva i raskrižja)."""
    pts = set(map(tuple, np.argwhere(sk)))

    def nb(p):
        out = []
        for dy, dx in N8:
            q = (p[0] + dy, p[1] + dx)
            if q in pts:
                # (kut: dijagonala koja samo skraćuje pravi kut nije poseban susjed)
                if dy and dx and ((p[0] + dy, p[1]) in pts or (p[0], p[1] + dx) in pts):
                    continue
                out.append(q)
        return out

    nbs = {p: nb(p) for p in pts}
    nodes = {p for p in pts if len(nbs[p]) != 2}
    # susjedna raskrižja su jedno
    group = {}
    for p in nodes:
        if p in group or len(nbs[p]) < 3:
            continue
        stack = [p]
        group[p] = p
        while stack:
            a = stack.pop()
            for b in nbs[a]:
                if b in nodes and len(nbs[b]) >= 3 and b not in group:
                    group[b] = p
                    stack.append(b)
    for p in nodes:
        group.setdefault(p, p)
    edges = []
    seen = set()
    for p in nodes:
        for q in nbs[p]:
            if q in group and group[q] == group[p]:
                continue
            if (p, q) in seen:
                continue
            path = [p, q]
            while path[-1] not in nodes:
                nxt = [r for r in nbs[path[-1]] if r != path[-2]]
                if not nxt:
                    break
                path.append(nxt[0])
            seen.add((path[0], path[1]))
            seen.add((path[-1], path[-2]))
            edges.append(path)
    used = {p for e in edges for p in e} | set(nodes)
    # zatvorene petlje bez raskrižja (o, 0)
    left = pts - used
    while left:
        start = min(left)  # najviša točka
        loop = [start]
        prev = None
        while True:
            nxt = [r for r in nbs[loop[-1]] if r != prev and (r in left or r == start)]
            if not nxt:
                break
            # od vrha prvo ulijevo, kako se slovo piše
            n = min(nxt, key=lambda r: r[1]) if len(loop) == 1 else nxt[0]
            if n == start:
                loop.append(start)
                break
            prev = loop[-1]
            loop.append(n)
            left.discard(n)
        left.discard(start)
        for p in loop:
            left.discard(p)
        if len(loop) > 2:
            edges.append(loop)
    singles = [[p] for p in nodes if not nbs[p]]
    return edges, singles, group


def length(path):
    return sum(math.hypot(a[0] - b[0], a[1] - b[1]) for a, b in zip(path, path[1:]))


def strokes_of(mask):
    dist = ndimage.distance_transform_edt(mask)
    sk = skeletonize(mask)
    # kratki ogranci (kutovi debelih poteza, serifi) nisu potezi
    for _ in range(3):
        edges, singles, group = edges_of(sk)
        deg = {}
        for e in edges:
            for end in (e[0], e[-1]):
                g = group.get(end, end)
                deg[g] = deg.get(g, 0) + 1
        cut = False
        for e in edges:
            for a, b in ((e[0], e[-1]), (e[-1], e[0])):
                ga, gb = group.get(a, a), group.get(b, b)
                if deg.get(ga, 0) == 1 and deg.get(gb, 0) >= 3 and length(e) < dist[b] * 1.25 + PX * 0.008:
                    for p in e:
                        if group.get(p, None) != gb:
                            sk[p] = False
                    cut = True
                    break
        if not cut:
            break
        sk = skeletonize(sk)
    edges, singles, group = edges_of(sk)

    # na raskrižju se potez nastavlja ravno: spoji se par bridova koji najmanje skreće
    def away(e, at_start):
        p = e if at_start else e[::-1]
        far = p[min(len(p) - 1, int(PX * 0.07))]
        near = p[min(len(p) - 1, int(PX * 0.012))]
        v = (far[0] - near[0], far[1] - near[1])
        n = math.hypot(*v) or 1
        return v[0] / n, v[1] / n

    ends = {}
    for i, e in enumerate(edges):
        if e[0] == e[-1] and len(e) > 2 and len([1 for f in edges if group.get(f[0], f[0]) == group.get(e[0], e[0]) or group.get(f[-1], f[-1]) == group.get(e[0], e[0])]) == 1:
            continue
        ends.setdefault(group.get(e[0], e[0]), []).append((i, True))
        ends.setdefault(group.get(e[-1], e[-1]), []).append((i, False))
    link = {}
    for g, es in ends.items():
        if len(es) < 2:
            continue
        pairs = []
        for a in range(len(es)):
            for b in range(a + 1, len(es)):
                if es[a][0] == es[b][0] and len(es) > 2:
                    continue
                va, vb = away(edges[es[a][0]], es[a][1]), away(edges[es[b][0]], es[b][1])
                pairs.append((va[0] * vb[0] + va[1] * vb[1], es[a], es[b]))
        pairs.sort(key=lambda t: t[0])
        for dot, a, b in pairs:
            if dot > -0.35 or a in link or b in link:
                continue
            link[a] = b
            link[b] = a
    done = set()
    out = []

    def walk(i, from_start):
        path = []
        while True:
            done.add(i)
            e = edges[i] if from_start else edges[i][::-1]
            path += e if not path else e
            nxt = link.get((i, not from_start))
            if nxt is None or nxt[0] in done:
                return path
            i, from_start = nxt

    for i, e in enumerate(edges):
        if i in done:
            continue
        # od kraja koji se ne nastavlja
        if (i, True) not in link:
            out.append(walk(i, True))
        elif (i, False) not in link:
            out.append(walk(i, False))
    for i in range(len(edges)):
        if i not in done:
            out.append(walk(i, True))
    out += singles
    return out, dist


def rdp(p, eps):
    """Pojednostavi crtu (x, y, r) na što manje točaka."""
    if len(p) < 3:
        return p
    a, b = np.array(p[0]), np.array(p[-1])
    q = np.array(p)
    ab = b - a
    n2 = float(ab[:2] @ ab[:2])
    t = np.clip(((q[:, :2] - a[:2]) @ ab[:2]) / n2, 0, 1) if n2 > 1e-9 else np.zeros(len(q))
    d = np.hypot(*(q[:, :2] - (a[:2] + t[:, None] * ab[:2])).T) + 0.6 * np.abs(q[:, 2] - (a[2] + t * ab[2]))
    i = int(d.argmax())
    if d[i] <= eps:
        return [p[0], p[-1]]
    return rdp(p[: i + 1], eps)[:-1] + rdp(p[i:], eps)


def glyph(font, ch):
    mask, x0, y0 = raster(font, ch)
    if not mask.any():
        return None
    raw, dist = strokes_of(mask)
    label, _ = ndimage.label(mask, np.ones((3, 3)))
    sizes = {}
    st = []
    for path in raw:
        # glatko: pomični prosjek (kostur ide po pikselima)
        a = np.array([(p[1], p[0], dist[p]) for p in path], float)
        loop = len(a) > 8 and np.hypot(*(a[0, :2] - a[-1, :2])) < 3
        k = 9
        if len(a) > 2 * k:
            w = np.ones(2 * k + 1) / (2 * k + 1)
            if loop:
                ext = np.vstack([a[-k - 1 : -1], a, a[1 : k + 1]])
            else:
                ext = np.vstack([2 * a[0] - a[k:0:-1], a, 2 * a[-1] - a[-2 : -k - 2 : -1]])
            sm = np.stack([np.convolve(ext[:, j], w, 'valid') for j in range(3)], 1)
            a[:, :2] = sm[:, :2]
            a[:, 2] = np.maximum(a[:, 2], sm[:, 2])
        comp = int(label[path[len(path) // 2]])
        sizes[comp] = sizes.get(comp, 0) + len(path)
        a[:, 0] = (a[:, 0] - x0) / PX
        a[:, 1] = (a[:, 1] - y0) / PX
        a[:, 2] /= PX
        if not loop and len(a) > 1:
            # počinje gore i lijevo: kosi stupovi odozgo prema dolje, položene spojnice slijeva nadesno
            s = lambda q: q[0] + 0.9 * q[1]
            if s(a[-1]) < s(a[0]):
                a = a[::-1]
        st.append((comp, a))
    main = max(sizes, key=sizes.get)
    # prvo glavni dio slova slijeva nadesno, a točke i crtice iznad na kraju
    st.sort(key=lambda t: (t[0] != main and t[1][:, 1].max() < -0.3, t[1][0][0] + 0.3 * t[1][0][1]))
    res = [rdp([tuple(v) for v in a], 0.011) for _, a in st]
    # koliko slova potezi pokriju
    cover = Image.new('L', (mask.shape[1], mask.shape[0]), 0)
    d = ImageDraw.Draw(cover)
    for s in res:
        pts = [(x * PX + x0, y * PX + y0, (r * 1.16 + 0.011) * PX) for x, y, r in s]
        for i, (x, y, r) in enumerate(pts):
            d.ellipse((x - r, y - r, x + r, y + r), fill=255)
            if i:
                X, Y, R = pts[i - 1]
                n = max(1, int(math.hypot(x - X, y - Y) / 2))
                for j in range(n):
                    t = j / n
                    cx, cy, cr = X + (x - X) * t, Y + (y - Y) * t, R + (r - R) * t
                    d.ellipse((cx - cr, cy - cr, cx + cr, cy + cr), fill=255)
    c = np.asarray(cover) > 0
    return res, float((mask & c).sum() / mask.sum()), mask, (x0, y0)


def pack(strokes):
    """Potezi u bajtove: po potezu broj točaka, pa x, y (−1,2…1,98 em, korak 0,0125… → 1/80) i polumjer (1/500 em)."""
    b = bytearray()
    for s in strokes:
        while s:
            part, s = s[:255], s[254:] if len(s) > 255 else []
            b.append(len(part))
            for x, y, r in part:
                b += bytes((clamp((x + 0.6) * 100), clamp((y + 1.2) * 128), clamp(r * 1000)))
    return base64.b64encode(bytes(b)).decode().rstrip('=')


def clamp(v):
    return max(0, min(255, int(round(v))))


def sheet(out, name, got):
    """Pregled: svako slovo sivo, potezi u boji (početak je točka), redni broj poteza."""
    cell = 150
    cols = 14
    rows = (len(got) + cols - 1) // cols
    im = Image.new('RGB', (cols * cell, rows * cell), 'white')
    d = ImageDraw.Draw(im)
    col = ['#d11', '#16c', '#092', '#b60', '#80a', '#088', '#555']
    for i, (ch, (st, cov, mask, (x0, y0))) in enumerate(got.items()):
        ox, oy = (i % cols) * cell, (i // cols) * cell
        z = 88
        g = Image.fromarray(np.where(mask, 205, 255).astype('uint8')).resize((int(mask.shape[1] * z / PX), int(mask.shape[0] * z / PX)), Image.LANCZOS)
        im.paste(g, (ox + 34 - int(x0 * z / PX), oy + 100 - int(y0 * z / PX)), Image.fromarray((np.asarray(g) < 250).astype('uint8') * 255))
        for k, s in enumerate(st):
            p = [(ox + 34 + x * z, oy + 100 + y * z) for x, y, _ in s]
            if len(p) > 1:
                d.line(p, fill=col[k % 7], width=2)
            d.ellipse((p[0][0] - 3, p[0][1] - 3, p[0][0] + 3, p[0][1] + 3), fill=col[k % 7])
        d.text((ox + 4, oy + 4), f'{len(st)} {cov * 100:.0f}', fill='#b00' if cov < 0.97 else '#666')
    im.save(Path(out) / f'{name.replace(" ", "")}.png')


# Playball za malo đ ima islandsko ð, pa „Usklađivanje” i „Međimurje” izgledaju krivo. Zato je u aplikaciji uz njega mali font s
# jednim jedinim znakom: Playballovo d i crtica preko njegova vrata, kakva je i na velikom Đ.
BAR = [(352, 505), (344, 505), (360, 532), (380, 553), (388, 553), (612, 553), (620, 553), (606, 526), (586, 505), (578, 505)]


def own_dj(file):
    """Font samo sa slovom đ (WOFF2, base64) i potez njegove crtice."""
    play = TTFont(file)
    pen = TTGlyphPen(None)
    draw = DecomposingRecordingPen(play.getGlyphSet())
    play.getGlyphSet()['d'].draw(draw)
    draw.replay(pen)
    pen.moveTo(BAR[0])
    pen.qCurveTo(*BAR[1:5])
    pen.lineTo(BAR[5])
    pen.qCurveTo(*BAR[6:])
    pen.closePath()
    hh, os2 = play['hhea'], play['OS/2']
    fb = FontBuilder(play['head'].unitsPerEm, isTTF=True)
    fb.setupGlyphOrder(['.notdef', 'dj'])
    fb.setupCharacterMap({0x111: 'dj'})
    fb.setupGlyf({'.notdef': TTGlyphPen(None).glyph(), 'dj': pen.glyph()})
    fb.setupHorizontalMetrics({'.notdef': (500, 0), 'dj': (play['hmtx']['d'][0], fb.font['glyf']['dj'].xMin)})
    fb.setupHorizontalHeader(ascent=hh.ascent, descent=hh.descent, lineGap=hh.lineGap)
    fb.setupOS2(sTypoAscender=os2.sTypoAscender, sTypoDescender=os2.sTypoDescender, sTypoLineGap=os2.sTypoLineGap, usWinAscent=os2.usWinAscent, usWinDescent=os2.usWinDescent, fsSelection=os2.fsSelection, version=4)
    fb.setupNameTable({'familyName': 'Batonnage Pero', 'styleName': 'Regular', 'copyright': play['name'].getDebugName(0), 'licenseDescription': play['name'].getDebugName(13), 'licenseInfoURL': play['name'].getDebugName(14)})
    fb.setupPost()
    fb.font.flavor = 'woff2'
    buf = io.BytesIO()
    fb.save(buf)
    y = -(BAR[0][1] + BAR[4][1]) / 2000
    return base64.b64encode(buf.getvalue()).decode(), [(0.37, y, 0.03), (0.6, y, 0.03)]


def read(path):
    """Svi znakovi jednog fonta."""
    font = ImageFont.truetype(str(path), PX)
    cmap = TTFont(path).getBestCmap()
    got = {ch: glyph(font, ch) for ch in CHARS if ord(ch) in cmap}
    return {ch: g for ch, g in got.items() if g}


def main():
    src, dst = Path(sys.argv[1]), Path(sys.argv[2])
    lines = []
    dj, bar = own_dj(src / FONTS['Playball'])
    with ProcessPoolExecutor() as pool:
        all_ = list(pool.map(read, [src / f for f in FONTS.values()]))
    for name, got in zip(FONTS, all_):
        if name == 'Playball':
            d = got['d']
            got['đ'] = (d[0] + [bar], *d[1:])
        low = [c for c, g in got.items() if g[1] < 0.97]
        n = sum(len(s) for g in got.values() for s in g[0])
        body = {c: pack(g[0]) for c, g in got.items()}
        size = sum(len(v) for v in body.values())
        print(f'{name}: {len(got)} znakova, {n} točaka, {size} B, pokrivenost najmanje {min(g[1] for g in got.values()) * 100:.1f} %, ispod 97 %: {"".join(low)}')
        q = lambda c: "'" + ('\\' + c if c in "'\\" else c) + "'"
        lines.append(f"  {q(name)}: {{\n" + '\n'.join(f"    {q(c)}: '{v}'," for c, v in body.items()) + '\n  },')
        if len(sys.argv) > 3:
            sheet(sys.argv[3], name, got)
    dst.write_text(
        '// Potezi pera za svako slovo (središnja crta, debljina, redoslijed), izvedeni iz fontova `scripts/pero/potezi.py` – ne mijenjati rukom.\n'
        '// Fontovi: Google Fonts, licenca SIL OFL 1.1. Zapis: po potezu broj točaka, pa za svaku x·100+60, y·128+154 i polumjer·1000 (em).\n'
        'export const PERO: Record<string, Record<string, string>> = {\n' + '\n'.join(lines) + '\n};\n'
        '/** Font sa samo jednim znakom, đ: u Playballu je na tom mjestu islandsko ð (WOFF2). */\n'
        f"export const PERO_DJ = '{dj}';\n",
        encoding='utf-8',
    )


main()
