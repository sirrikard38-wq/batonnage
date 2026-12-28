# Kako nastaje public/models/citac-1.bin (čitač teksta s etiketa, 30 MB → 3 MB), 1. korak: ONNX → vlastiti zapis.
#   python -I pretvori.py PP-OCRv6_det_small.onnx PP-OCRv6_rec_small.onnx medju.bin [bitova = 6]
#   node --experimental-strip-types spakiraj.mjs medju.bin ../../public/models/citac-1.bin
# (paketi: onnx, numpy; izvorne mreže su u paketu rapidocr 3.10.1 na PyPI-ju, licenca Apache-2.0)
# Što se radi: od 18.710 znakova ostaju latinični (342), konvolucija + BatchNorm + pomak + ReLU spoje se u jednu operaciju,
# podaci idu redom visina–širina–kanal, a težine se zapišu sa 6 bitova i mjerilom po kanalu. S 5 bitova točnost padne.
import onnx, sys, json, struct, unicodedata, numpy as np
from onnx import numpy_helper as nh

def znakovi(ch):
    keep = []
    for i, c in enumerate(ch):
        o = ord(c)
        lat = o < 0x180 or 0x1e00 <= o <= 0x1eff or c in 'ȘșȚțǎǐǒǔ'
        znak = c in '–—‘’“”„†•…‰′″€₤№™℠®©°ªº·«»‹›½¼¾²³¹×'
        if (lat and unicodedata.category(c)[0] != 'C') or znak: keep.append(i)
    return keep
def rezi(m):
    p = [x for x in m.metadata_props if x.key == 'character'][0]; ch = p.value.split('\n')
    keep = znakovi(ch); idx = [0] + [i + 1 for i in keep] + [len(ch) + 1]
    n = 0
    for t in m.graph.initializer:
        a = nh.to_array(t)
        if a.shape and a.shape[-1] == len(ch) + 2: t.CopyFrom(nh.from_array(a[..., idx].copy(), t.name)); n += 1
    for q in m.graph.node:
        for at in q.attribute:
            if at.name == 'value' and at.t.dims and at.t.dims[-1] == len(ch) + 2:
                a = nh.to_array(at.t); at.t.CopyFrom(nh.from_array(a[..., idx].copy())); n += 1
    p.value = '\n'.join(ch[i] for i in keep); print('znakova', len(ch), '->', len(keep)); return m

class Mreza:
    def __init__(s, m, bits):
        s.m = m; g = m.graph; s.K = {t.name: nh.to_array(t) for t in g.initializer}; s.al = {}; s.N = []
        for n in g.node:
            if n.op_type == 'Identity': s.al[n.output[0]] = n.input[0]
            elif n.op_type == 'Constant': s.K[n.output[0]] = nh.to_array([a for a in n.attribute if a.name == 'value'][0].t)
            else: s.N.append(n)
        s.po = {o: n for n in s.N for o in n.output}; s.kor = {}
        for n in s.N:
            for i in n.input:
                if i: s.kor.setdefault(s.r(i), []).append(n)
        s.ops = []; s.W = []; s.v = {}; s.bits = bits; s.gotovo = set(); s.gr = 0
    def r(s, x):
        while x in s.al: x = s.al[x]
        return x
    def k(s, x): return s.K.get(s.r(x))
    def at(s, n): return {a.name: onnx.helper.get_attribute_value(a) for a in n.attribute}
    def jedini(s, x):
        c = s.kor.get(x, []); return c[0] if len(c) == 1 else None
    def dodaj(s, *op): s.ops.append(list(op)); return len(s.ops)
    def tez(s, a, q=True):
        a = np.ascontiguousarray(a.astype(np.float32)); s.W.append((a, s.bits if q and a.ndim == 4 and a.size > a.shape[-1] else 0)); return len(s.W) - 1
    # množenje težinama pa pomak: vrati (izlaz lanca, pomak, relu)
    def rep(s, n, C):
        x = n.output[0]; b = np.zeros(C, np.float32); s.gotovo.add(id(n)); sc = None
        while True:
            c = s.jedini(x)
            if c is None: break
            if c.op_type == 'BatchNormalization':
                g, be, mu, va = [s.k(i).astype(np.float64) for i in c.input[1:]]; sc = g / np.sqrt(va + s.at(c)['epsilon']); b = (b - mu) * sc + be
            elif c.op_type == 'Add' and any(s.k(i) is not None for i in c.input) and sc is None:
                kk = [s.k(i) for i in c.input if s.k(i) is not None][0]
                if kk.size not in (1, C): break
                b = b + kk.ravel()
            else: break
            s.gotovo.add(id(c)); x = c.output[0]
        akt = 0; c = s.jedini(x)
        if c is not None and c.op_type == 'Relu': akt = 1; s.gotovo.add(id(c)); x = c.output[0]
        return x, b.astype(np.float32), akt, sc
    def conv(s, n):
        a = s.at(n); w = s.k(n.input[1]); g = a.get('group', 1); dw = g > 1; ul = s.v[s.r(n.input[0])]
        pad = 's' if a.get('auto_pad') == b'SAME_UPPER' else list(a['pads'][:2]); assert pad == 's' or list(a['pads'][:2]) == list(a['pads'][2:])
        if dw: assert w.shape[0] == g and w.shape[1] == 1
        x, b, akt, sc = s.rep(n, w.shape[0])
        if sc is not None: w = w * sc.reshape(-1, 1, 1, 1)
        w = w.transpose(2, 3, 0, 1) if dw else w.transpose(2, 3, 1, 0)
        if dw: w = w[..., 0][..., None].reshape(w.shape[0], w.shape[1], g)[:, :, :]   # [h, w, c] (zadnja os = kanal)
        w4 = w if not dw else w.reshape(1, w.shape[0], w.shape[1], g)
        s.v[x] = s.dodaj('d' if dw else 'c', ul, s.tez(w4), s.tez(b, False), akt, list(a['strides']), pad)
    def gusto(s, n):
        w = s.k(n.input[1]); x, b, akt, _ = s.rep(n, w.shape[1]); s.v[x] = s.dodaj('c', s.v[s.r(n.input[0])], s.tez(w[None, None]), s.tez(b, False), akt, [1, 1], [0, 0])
    def okreni(s, n):
        w = s.k(n.input[1]).transpose(2, 3, 1, 0); x, b, akt, _ = s.rep(n, w.shape[2]); s.v[x] = s.dodaj('t', s.v[s.r(n.input[0])], s.tez(w), s.tez(b, False), akt)
    def sve(s, ulaz='x'):
        s.v[ulaz] = 0
        for n in s.N:
            if id(n) in s.gotovo: continue
            t = n.op_type; o = n.output[0]; I = [s.r(i) for i in n.input if i]
            if t == 'Conv': s.conv(n)
            elif t == 'ConvTranspose': s.okreni(n)
            elif t == 'MatMul' and s.k(I[1]) is not None: s.gusto(n)
            elif t == 'Div' and s.k(I[1]) is not None and abs(float(s.k(I[1]).ravel()[0]) - 2 ** .5) < 1e-4:
                e = s.jedini(o); p = s.jedini(e.output[0]); m = s.jedini(p.output[0]); h = s.jedini(m.output[0]); assert [q.op_type for q in (e, p, m, h)] == ['Erf', 'Add', 'Mul', 'Mul']
                assert I[0] in [s.r(i) for i in m.input]; s.gotovo |= {id(q) for q in (n, e, p, m, h)}; s.v[h.output[0]] = s.dodaj('g', s.v[I[0]])
            elif t == 'Sigmoid' and any(c.op_type == 'Mul' and I[0] in [s.r(i) for i in c.input] for c in s.kor.get(o, [])):
                m = s.jedini(o); s.gotovo |= {id(n), id(m)}; s.v[m.output[0]] = s.dodaj('w', s.v[I[0]])
            elif t == 'Sigmoid': s.v[o] = s.dodaj('s', s.v[I[0]])
            elif t == 'GlobalAveragePool' or (t == 'ReduceMean' and list(s.at(n)['axes']) == [2, 3]): s.v[o] = s.dodaj('a', s.v[I[0]])
            elif t == 'HardSigmoid': a = s.at(n); s.v[o] = s.dodaj('h', s.v[I[0]], round(a['alpha'], 6), a['beta'])
            elif t == 'MaxPool': s.v[o] = s.dodaj('m', s.v[I[0]])
            elif t == 'AveragePool': assert list(s.at(n)['kernel_shape']) == [3, 2]; s.v[o] = s.dodaj('p', s.v[I[0]])
            elif t == 'Resize': z = s.k(n.input[2]); s.v[o] = s.dodaj('u', s.v[I[0]], int(z[2]))
            elif t == 'Concat' and all(i in s.v for i in I): s.v[o] = s.dodaj('k', [s.v[i] for i in I])
            elif t == 'ReduceMean' and list(s.at(n)['axes']) == [-1]:
                # LayerNorm: ReduceMean, Sub, Pow, ReduceMean, Add eps, Sqrt, Div, Mul mjerilo, Add pomak
                sub = [c for c in s.kor[o] if c.op_type == 'Sub'][0]; po = [c for c in s.kor[sub.output[0]] if c.op_type == 'Pow'][0]; dv = [c for c in s.kor[sub.output[0]] if c.op_type == 'Div'][0]
                r2 = s.jedini(po.output[0]); ad = s.jedini(r2.output[0]); sq = s.jedini(ad.output[0]); mu = s.jedini(dv.output[0]); ap = s.jedini(mu.output[0]); eps = [float(s.k(i).ravel()[0]) for i in ad.input if s.k(i) is not None][0]
                sk = [s.k(i) for i in mu.input if s.k(i) is not None][0]; bk = [s.k(i) for i in ap.input if s.k(i) is not None][0]
                s.gotovo |= {id(q) for q in (n, sub, po, dv, r2, ad, sq, mu, ap)}; s.v[ap.output[0]] = s.dodaj('n', s.v[I[0]], s.tez(sk, False), s.tez(bk, False), eps)
            elif t == 'Reshape' and s.k(n.input[1]) is not None and list(s.k(n.input[1])) == [0, -1, 3, 8, 15]:
                # pažnja: q, k, v (8 glava po 15), q · k · 15^-½, softmax, · v
                cur = n; niz = [n]; kraj = None
                for q in s.N[s.N.index(n):]:
                    niz.append(q)
                    if q.op_type == 'Reshape' and s.k(q.input[1]) is not None and list(s.k(q.input[1])) == [0, -1, 120]: kraj = q; break
                assert sum(q.op_type == 'MatMul' for q in niz) == 2 and sum(q.op_type == 'Softmax' for q in niz) == 1
                s.gotovo |= {id(q) for q in niz}; s.v[kraj.output[0]] = s.dodaj('q', s.v[I[0]])
            elif t in ('Reshape', 'Transpose', 'Squeeze') and I[0] in s.v: s.v[o] = s.v[I[0]]      # u NHWC-u isti podaci
            elif t in ('Shape', 'Slice', 'Concat', 'Squeeze', 'Reshape', 'Unsqueeze'): pass          # računanje oblika
            elif t in ('Add', 'Mul') and all(i in s.v for i in I): s.v[o] = s.dodaj('+' if t == 'Add' else '*', s.v[I[0]], s.v[I[1]])
            elif t == 'Softmax' and o == s.m.graph.output[0].name: s.v[o] = s.v[I[0]]; s.izlaz = 'logiti'
            else: raise SystemExit(f'neobrađeno: {t} {I} -> {o}')
        assert s.v[s.r(s.m.graph.output[0].name)] == len(s.ops), 'izlaz nije zadnji'
        return s

def kvant(a, b):
    L = 2 ** (b - 1) - 1; f = a.reshape(-1, a.shape[-1]); mx = np.abs(f).max(0) + 1e-12; best = None
    for z in ([1.0] if b >= 8 else np.linspace(1, .5, 26)):
        s = mx * z / L; q = np.clip(np.round(f / s), -L, L); e = ((q * s - f) ** 2).sum(0)
        if best is None: best = [e, q, s]
        else: m = e < best[0]; best = [np.where(m, e, best[0]), np.where(m, q, best[1]), np.where(m, s, best[2])]
    return best[1].astype(np.int8).reshape(a.shape), best[2].astype(np.float32)

if __name__ == '__main__':
    det, rec, izl = sys.argv[1:4]; b = int(sys.argv[4]) if len(sys.argv) > 4 else 6
    M = {'det': Mreza(onnx.load(det), b).sve(), 'rec': Mreza(rezi(onnx.load(rec)), b).sve()}; zag = {}; fl = []; bajt = []; nf = nb = 0
    for ime, m in M.items():
        T = []
        for a, b in m.W:
            if b: q, sk = kvant(a, b); T.append([list(a.shape), nb, nf]); bajt.append(q.tobytes()); nb += q.size; fl.append(sk); nf += sk.size
            else: T.append([list(a.shape), -1, nf]); fl.append(a.ravel()); nf += a.size
        zag[ime] = {'ops': m.ops, 'w': T}
        print(ime, 'operacija', len(m.ops), 'težina', sum(a.size for a, _ in m.W), 'vrste', {k: sum(o[0] == k for o in m.ops) for k in sorted({o[0] for o in m.ops})})
    ch = [x for x in M['rec'].m.metadata_props if x.key == 'character'][0].value.split('\n'); zag['znakovi'] = ''.join(ch) + ' '; zag['f'] = nf; assert len(ch) == len(''.join(ch))
    Z = json.dumps(zag, ensure_ascii=False, separators=(',', ':')).encode(); Z += b' ' * (-len(Z) % 4); F = np.concatenate(fl).astype('<f4').tobytes(); B = b''.join(bajt)
    open(izl, 'wb').write(struct.pack('<I', len(Z)) + Z + F + B); print('zaglavlje %d, mali brojevi %d, težine %d B' % (len(Z), len(F), len(B)))
