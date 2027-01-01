# Ista vina iz više izvora/godina u jedan redak: python3 -I spoji.py <sirovo.json> <mapa skripti> <izlaz.json> [ispis od do]
import json, re, sys, runpy, collections
IN, SK, OUT = sys.argv[1:4]
ss = json.load(open(IN, encoding='utf-8'))
im = runpy.run_path(SK + '/imena.py', run_name='x'); norm = im['norm']
fx = {}
try: fx = runpy.run_path(SK + '/ispravci.py')
except FileNotFoundError: pass
REN, DROP, SET = fx.get('REN', {}), fx.get('DROP', set()), fx.get('SET', {})
SYN = {'plavac mali':'plavac','malvazija istarska':'malvazija','sauvignon blanc':'sauvignon','crljenak kastelanski':'crljenak','malvasija dubrovacka':'dubrovacka malvasija'}
GW = {}   # sorta -> riječi kojima se piše
ALIAS = {'Maraština':['marastina','rukatac'],'Plavac mali':['plavac'],'Malvazija istarska':['malvazija'],'Sauvignon Blanc':['sauvignon'],'Pušipel':['pusipel','moslavac','sipon'],'Crljenak kaštelanski':['crljenak'],'Zinfandel':['zinfandel'],'Trbljan':['trbljan','kuc'],'Teran':['teran','terano'],'Malvasija dubrovačka':['dubrovacka malvasija'],'Refosco dal peduncolo rosso':['refosco dal peduncolo rosso','refosco','refosk'],'Traminac':['traminac']}
def toks(n):
    t = ' ' + ' '.join(w for w in re.split(r'[^a-z0-9]+', norm(n)) if w) + ' '
    for k, v in SYN.items(): t = t.replace(' ' + k + ' ', ' ' + v + ' ')
    return t
def split(n, s):
    t = toks(n); g = []
    for x in s:
        for a in sorted(ALIAS.get(x, [toks(x).strip()]), key=lambda a: -len(a)):
            if ' ' + a + ' ' in t: t = t.replace(' ' + a + ' ', ' ', 1); g.append(x); break
    return tuple(sorted(w for w in t.split() if w not in ('i', 'vino', 'vina', 'cuvee', 'pjenusac'))), g
PRI = 'HXBKSAPDRV'
rows = []
for r in ss:
    k = (r['v'], r['n'])
    if k in DROP or (r['v'], r['n'], r['t']) in DROP: continue
    if (r['v'], r['n'], r['t']) in REN: r['n'] = REN[(r['v'], r['n'], r['t'])]
    elif k in REN: r['n'] = REN[k]
    for kk in (k, (r['v'], r['n'])):
        for f, x in SET.get(kk, {}).items(): r[f] = x
    rest, g = split(r['n'], r['s'])
    r['_r'] = rest; rows.append(r)
g1 = collections.OrderedDict()
for r in rows:
    sig = tuple(r['s']) if len(r['s']) == 1 else ('~',) if r['s'] else ()
    g1.setdefault((r['v'], r['t'], r['_r'], sig), []).append(r)
def merge(a, b): g1[a] += g1.pop(b)
# nepoznata sorta -> uz jedino isto vino poznate sorte; 'd' uz isto vino druge vrste
for k in list(g1):
    if k in g1 and not k[3] and (k[2] or k[1] == 'p'):
        c = [x for x in g1 if x[:3] == k[:3] and x[3]]
        if len(c) == 1: merge(c[0], k)
for k in list(g1):
    if k in g1 and k[1] == 'd':
        c = [x for x in g1 if x[0] == k[0] and x[1] in 'bcr' and x[2:] == k[2:]]
        if len(c) == 1:
            h = any(x['i'] == 'H' for x in g1[k])
            merge(c[0], k)
            if h: 
                for x in g1[c[0]]: x['t'] = 'd'
out, mix = [], []
for k, l in g1.items():
    cnt = collections.Counter(x['n'] for x in l)
    src = ''.join(sorted({x['i'] for x in l}, key=PRI.index))
    best = sorted(l, key=lambda x: (PRI.index(x['i']) if x['i'] == 'H' else 1, -cnt[x['n']], len(x['n'])))[0]
    s = max((x['s'] for x in l), key=len)
    # jedne godine prijavljeno kao kupaža, druge pod jednom sortom koja ne piše u nazivu: kupaža, sorta se ne navodi
    if len(s) == 1 and k[1] in 'bc' and any(not x['s'] for x in l) and not split(best['n'], s)[1] and not (best['v'], best['n']) in SET:
        mix.append((best['v'], best['n'], s[0])); s = []
    rg = collections.Counter(x['r'] for x in l if x['r']).most_common(1)
    alc = next((x['a'] for x in l if x['a']), 0)
    out.append(dict(v=best['v'], n=best['n'], t=best['t'], s=s, r=rg[0][0] if rg else '', a=alc, i=src, b=len(l), var=[n for n in cnt if n != best['n']]))
out.sort(key=lambda r: (norm(r['v']), 'bcrpd'.index(r['t']), norm(r['n'])))
json.dump(out, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False)
if len(sys.argv) > 4:
    a, b = int(sys.argv[4]), int(sys.argv[5])
    vs = collections.OrderedDict()
    for r in out: vs.setdefault(r['v'], []).append(r)
    for n, (v, l) in enumerate(list(vs.items())[a:b], a):
        rr = collections.Counter(x['r'] for x in l).most_common(1)[0][0]
        print(f"{n} {v} {{{rr}}}:", '; '.join(x['t'] + ' ' + x['n'] + ('' if len(x['s']) == 1 and norm(x['s'][0]) == norm(x['n']) else ' [' + ', '.join(x['s']) + ']') + ('' if x['r'] == rr else ' {' + x['r'] + '}') + (' (=' + ' / '.join(x['var'][:5]) + ')' if x['var'] else '') for x in l))
    print(len(vs))
print(len(out), collections.Counter(r['t'] for r in out))
print('kupaže bez navedene sorte:', mix)
