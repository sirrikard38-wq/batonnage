# Popis svih načina pisanja vinarija iz svih izvora, složen po ključu (bez pravnih oblika i općih riječi).
import json, re, unicodedata, collections, sys
H = sys.argv[1] if len(sys.argv) > 1 else ''
def norm(s):
    s = s.lower().replace('đ', 'd')
    return ''.join(c for c in unicodedata.normalize('NFD', s) if not unicodedata.combining(c))
DROP = set('vina vino vini vinarija vinarijae winery wines wine opg sopg obrt doo jdoo dd d o j podrum podrumi cellar cellars vinogradarstvo vinarstvo podrumarstvo i za family familija obitelj obiteljska vinogradi kuca vinska house of the trgovinu ugostiteljstvo turizam proizvodnju vl zadruga pz p z poljoprivredna'.split())
def key(s):
    w = [x for x in re.split(r'[^a-z0-9]+', norm(s)) if x]
    k = [x for x in w if x not in DROP]
    return ' '.join(sorted(k or w))
if __name__ == '__main__':
    g = collections.defaultdict(lambda: collections.defaultdict(set))
    for r in json.load(open(H + '/vinistra.json', encoding='utf-8')):
        if 'HR' in r['adresa']: g[key(r['proizvodjac'])][r['proizvodjac'].strip()].add('V:' + re.sub(r'\s+', ' ', r['adresa'])[:60])
    d = json.load(open(H + '/vinacroatia/popis.json', encoding='utf-8'))
    have = {w['veza'] for w in d['vina']}
    for w in d['vina']:
        if w['vinarija']: g[key(w['vinarija'])][w['vinarija']].add('H')
    for r in json.load(open(H + '/xw-hr.json', encoding='utf-8')): g[key(r['WineryName'])][r['WineryName']].add('X:' + r['RegionName'])
    for k in sorted(g):
        print(k, '=>', ' | '.join(f"{n} [{'; '.join(sorted(a))[:110]}]" for n, a in g[k].items()))
    print(len(g))
