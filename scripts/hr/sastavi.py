# Spaja sve izvore hrvatskih vina u jedan popis: python3 -I sastavi.py <hr> <mapa skripti> <izlaz.json> [ispis]
import json, re, sys, runpy, hashlib, unicodedata, collections
H, SK, OUT = sys.argv[1:4]
im = runpy.run_path(SK + '/imena.py', run_name='x'); norm, key = im['norm'], im['key']
vi = runpy.run_path(SK + '/vinarije.py'); VIN, IZN = vi['VIN'], vi['IZNIMKE']

# ---------- sorte ----------
S = {  # način pisanja (bez kvačica) -> sorta u aplikaciji
 'malvazija istarska':'Malvazija istarska','istarska malvazija':'Malvazija istarska','malvazija ist':'Malvazija istarska','malvazija lstarska':'Malvazija istarska','malvasia istriana':'Malvazija istarska','malvazija':'Malvazija istarska','malvasia':'Malvazija istarska',
 'dubrovacka malvasija':'Malvasija dubrovačka','malvasija dubrovacka':'Malvasija dubrovačka','malvazija dubrovacka':'Malvasija dubrovačka','dubrovacka malvazija':'Malvasija dubrovačka','malvasija':'Malvasija dubrovačka','malvasia nera':'Malvasia nera',
 'grasevina':'Graševina','welschriesling':'Graševina','laski rizling':'Graševina','posip':'Pošip','posip bijeli':'Pošip','teran':'Teran','terrano':'Teran','terano':'Teran','refosk':'Refošk','refosco':'Refošk','refosco dal peduncolo rosso':'Refosco dal peduncolo rosso',
 'merlot':'Merlot','chardonnay':'Chardonnay','zlahtina':'Žlahtina','vrbnicka zlahtina':'Žlahtina','muskat zuti':'Muškat žuti','zuti muskat':'Muškat žuti','moscato giallo':'Muškat žuti','muskat momjanski':'Muškat momjanski','momjanski muskat':'Muškat momjanski','muskat bijeli':'Muškat bijeli','bijeli muskat':'Muškat bijeli','muskat ruza':'Muškat ruža','ruza muskat':'Muškat ruža','muskat ottonel':'Muškat Ottonel',
 'cabernet sauvignon':'Cabernet Sauvignon','cabernet savignon':'Cabernet Sauvignon','cabernet savignion':'Cabernet Sauvignon','cabernet saugvinon':'Cabernet Sauvignon','cabernet franc':'Cabernet Franc','cabernet cortis':'Cabernet Cortis','sauvignon':'Sauvignon Blanc','sauvignon blanc':'Sauvignon Blanc','sauvignon bijeli':'Sauvignon Blanc','sauvignon vert':'Sauvignon vert','muskatni silvanac':'Sauvignon Blanc',
 'borgonja':'Borgonja','burgonja':'Borgonja','duranija':'Duranija','sansigot':'Sansigot','susac':'Sansigot','pinot sivi':'Pinot sivi','sivi pinot':'Pinot sivi','pinot gris':'Pinot sivi','pinot grigio':'Pinot sivi','pinot crni':'Pinot crni','crni pinot':'Pinot crni','pinot noir':'Pinot crni','pinot bijeli':'Pinot bijeli','bijeli pinot':'Pinot bijeli','pinot blanc':'Pinot bijeli',
 'syrah':'Syrah','shiraz':'Syrah','syrah shiraz':'Syrah','plavac mali':'Plavac mali','plavac':'Plavac mali','plavac mali crni':'Plavac mali','plavac mali sivi':'Plavac mali sivi','petit verdot':'Petit Verdot','montepulciano':'Montepulciano','rukatac':'Maraština','marastina':'Maraština','debit':'Debit','plavina':'Plavina','babic':'Babić','lasin':'Lasina','lasina':'Lasina','vranac':'Vranac','trnjak':'Trnjak','zilavka':'Žilavka','kujundzusa':'Kujundžuša','tribidrag':'Tribidrag','crljenak':'Crljenak kaštelanski','crljenak kastelanski':'Crljenak kaštelanski','zinfandel':'Zinfandel','grk':'Grk','vugava':'Vugava','bogdanusa':'Bogdanuša','trbljan':'Trbljan','kuc':'Trbljan','medna':'Medna','zlatarica':'Zlatarica','kadarun':'Kadarun','brajdica':'Brajdica',
 'rajnski rizling':'Rajnski rizling','rizling rajnski':'Rajnski rizling','riesling':'Rajnski rizling','traminac':'Traminac','traminac crveni':'Traminac','traminac mirisavi':'Traminac','gewurztraminer':'Traminac','savagnin blanc':'Traminac','silvanac zeleni':'Silvanac zeleni','zeleni silvanac':'Silvanac zeleni','skrlet':'Škrlet','kraljevina':'Kraljevina','zelenac':'Zelenac','manzoni bijeli':'Manzoni bijeli','manzoni':'Manzoni bijeli','frankovka':'Frankovka','blaufrankisch':'Frankovka','zweigelt':'Zweigelt','portugizac':'Portugizac','purtugizec':'Portugizac','pusipel':'Pušipel','moslavac':'Pušipel','sipon':'Pušipel','viognier':'Viognier','kerner':'Kerner','solaris':'Solaris','alicante bouschet':'Alicante Bouschet','hrvatica':'Hrvatica','nebbiolo':'Nebbiolo','garganja':'Garganja','gegic':'Gegić',
}
SK_S = sorted(S, key=lambda k: -len(k))
CRNE = {'Teran','Refošk','Refosco dal peduncolo rosso','Merlot','Cabernet Sauvignon','Cabernet Franc','Cabernet Cortis','Borgonja','Sansigot','Pinot crni','Syrah','Plavac mali','Petit Verdot','Montepulciano','Plavina','Babić','Lasina','Vranac','Trnjak','Tribidrag','Crljenak kaštelanski','Zinfandel','Kadarun','Brajdica','Frankovka','Zweigelt','Portugizac','Malvasia nera','Alicante Bouschet','Hrvatica','Nebbiolo'}
def words(s): return [w for w in re.split(r'[^a-z0-9]+', norm(s)) if w]
def sorte(s):
    """Sorte u nazivu, redom kojim su napisane."""
    t = ' ' + ' '.join(words(s)) + ' '; out = []
    for k in SK_S:
        i = t.find(' ' + k + ' ')
        if i >= 0: out.append((i, S[k])); t = t[:i] + ' ' + '#' * len(k) + ' ' + t[i + len(k) + 2:]
    return [x for _, x in sorted(out)]

# ---------- čišćenje naziva ----------
CAPS = {'RE','IO','WM','BA','TBA','MORO','R5','R6','P9','MM','UNO','XL','IQ'}
SMALL = {'istarska','istarski','mali','crni','sivi','bijeli','zuti','momjanski','zeleni','rizling','bijelo','crno','crna','bijela','i','sur','lie','riserva_','dubrovacka','barrique','sa','iz','od','na','kvasca','berba','kasna','ledena','izborna','prosusenih','bobica','de','di','da','del','della','e','ruza','crveni','mirisavi'}
def cap(w): return w[:1].upper() + w[1:].lower()
def lower_caps(s):
    """NAZIV VELIKIM SLOVIMA -> Naziv velikim slovima (kratice ostaju)."""
    ws = s.split(' ')
    if sum(c.isupper() for c in s) < 0.7 * max(1, sum(c.isalpha() for c in s)) or len(re.sub(r'[^A-Za-zČĆĐŠŽčćđšž]', '', s)) < 4: 
        return ' '.join(cap(w) if len(re.sub(r'\W', '', w)) > 3 and w.isupper() and w not in CAPS else w for w in ws)
    return ' '.join(w if w in CAPS or re.fullmatch(r'[IVX]+\.?', w) else (w.lower() if i and norm(w) in SMALL else cap(w)) for i, w in enumerate(ws))
def tidy(s):
    s = re.sub(r'[˝"„“”«»*]', ' ', s).replace('`', '´').replace('’', "'")
    s = re.sub(r"(?i)\bros(?:e´|è|e'|é|sé)(?=\W|$)", 'Rosé', s)
    s = re.sub(r'(?i)\b(roze|rose|rosse)\b(?!\s*eros)', 'Rosé', s) if not re.search(r'(?i)terr[ae]\s+ross|vie en', s) else s
    s = re.sub(r"\b(19|20)\d\d\b\.?(?:\s*(?:god|g)\.?)?", lambda m: m.group(0) if m.group(0).startswith('19') else ' ', s)
    s = re.sub(r'(?i)\b(kvalitetno|vrhunsko|suho|polusuho|vino|zoi|berba)\b\s*(?=$|[A-ZČĆĐŠŽ(])', lambda m: m.group(0) if norm(m.group(1)) == 'berba' or len(s.split()) < 2 else ' ', s)
    return re.sub(r'\s+', ' ', s).strip(' -–,.;:/|')
GRAPE_CASE = [(re.compile(r'(?i)\b' + p + r'\b'), v) for p, v in [
 (r'istarska malvazija','Malvazija istarska'),(r'malvazija [il]starska','Malvazija istarska'),(r'malvazija ist\.?(?=\s|$)','Malvazija istarska'),(r'malvasia istriana','Malvazija istarska'),
 (r'cabernet\s+savi?gni?on','Cabernet Sauvignon'),(r'cabernet sauvignon','Cabernet Sauvignon'),(r'cabernet franc','Cabernet Franc'),(r'sauvignon blanc','Sauvignon Blanc'),(r'sauvignon bijeli','Sauvignon'),(r'muškat žuti','Muškat žuti'),(r'žuti muškat','Muškat žuti'),(r'muškat momjanski','Muškat momjanski'),(r'momjanski muškat','Muškat momjanski'),(r'muškat bijeli','Muškat bijeli'),(r'bijeli muškat','Muškat bijeli'),(r'muškat ruža','Muškat ruža'),(r'ruža muškat','Muškat ruža'),
 (r'teran istarski','Teran'),(r'teran hrvatska istra','Teran'),(r'istarski teran','Teran'),(r'pinot sivi|sivi pinot|pinot grigio|pinot gris','Pinot sivi'),(r'pinot crni|crni pinot|pinot noir','Pinot crni'),(r'pinot bijeli|bijeli pinot|pinot blanc','Pinot bijeli'),(r'plavac mali','Plavac mali'),(r'rajnski rizling|rizling rajnski','Rajnski rizling'),(r'silvanac zeleni|zeleni silvanac','Silvanac zeleni'),(r'traminac (?:crveni|mirisavi)','Traminac'),
 (r'graševina','Graševina'),(r'pošip|posip','Pošip'),(r'chardonnay','Chardonnay'),(r'merlot','Merlot'),(r'teran','Teran'),(r'refošk','Refošk'),(r'žlahtina','Žlahtina'),(r'syrah','Syrah'),(r'barr?ique','barrique'),(r'sur lie','sur lie'),(r'ris?erva|reserva|reserve','Riserva'),(r'selekcija|selection|selezione','Selekcija'),(r'purtugizec','Portugizac'),(r'cuv[eé]e','Cuvée'),(r'passit?o|pasito','Passito'),
]]
def clean(raw, producer_words):
    s = tidy(raw)
    s = lower_caps(s)
    for rx, v in GRAPE_CASE: s = rx.sub(v, s)
    s = re.sub(r'\s+(?:br\.?\s*)?\d{1,2}(?:/\d{1,2})?\.?$', lambda m: m.group(0) if re.search(r'(?i)(hlam|gold|red|bijelo|luna|cuvée|no|n°|plus)\s*$', s[:m.start()]) else '', s)   # redni broj uzorka
    s = re.sub(r'^(Malvazija istarska|Teran|Merlot|Chardonnay|Rosé|Muškat žuti|Cabernet Sauvignon|Borgonja|Malvazija)\s+(?:I{1,3}|IV|V)\.?$', r'\1', s)
    ws = s.split(' ')
    keep = [w for w in ws if not (norm(re.sub(r'\W', '', w)) in producer_words and norm(re.sub(r'\W', '', w)) not in S)]
    if keep and len(keep) < len(ws): s = ' '.join(keep)
    elif not keep: s = ''
    s = re.sub(r'(?i)\b(vina|winery|vinarija|opg|obitelj)\b', '', s)
    s = re.sub(r'\s+[-–]\s+', ' ', s)
    s = re.sub(r'\s+', ' ', s).strip(' -–,.;:/|')
    if s == 'Malvazija': s = 'Malvazija istarska'
    s = re.sub(r'^Malvazija (?!istarska|dubrovačka|1911|365)', 'Malvazija istarska ', s)
    s = re.sub(r' Malvazija$', ' Malvazija istarska', s)
    return s[:1].upper() + s[1:]

GEN = {'selekcija','riserva','barrique','premium','grand','gran','cru','akacija','sur','lie','superiore','classic','exclusive'}
rows = []   # {v, n, t, s, r, a, i}
def add(v, n, t, s, r, i, a=0, k=''):
    s = list(s)
    if len(s) == 1 and all(w in GEN for w in words(n)): n = s[0] + ' ' + n            # „Selekcija” -> „Merlot Selekcija”
    if norm(n) == 'muskat' and len(s) == 1 and s[0] != 'Muškat': n = s[0]              # „Muškat” u razredu Muškat žuti
    n = re.sub(r'^Dubrovačka malvasija|^Malvasija Dubrovačka', 'Malvasija dubrovačka', n)
    if n.endswith('Sauvignon Blanc') and s == ['Sauvignon Blanc'] and len(n) < 16: n = 'Sauvignon'
    rows.append(dict(v=v, n=n, t=t, s=s, r=r or '', a=a, i=i, k=k))

# ---------- 1. Vina Croatia (HGK) ----------
d = json.load(open(H + '/vinacroatia/popis.json', encoding='utf-8'))
K = {'Bijelo':'b','Crno':'c','Rosé':'r','Pjenušac':'p','Desertno':'d'}
for w in d['vina']:
    if not w['vinarija'] or w['vinarija'] == 'Traminac': continue
    v, r = VIN[key(w['vinarija'])]
    n = w['naziv'].strip(); t = K[w['Kategorija']]
    g = sorte(n)[:1]
    if not g and n not in ('Dingač', 'Postup'): raise SystemExit('sorta? ' + n)
    if n in ('Dingač', 'Postup'): g = ['Plavac mali']; r = 'Pelješac'
    if g == ['Pošip'] and t == 'c': t = 'b'
    n = {'Purtugizec':'Portugizac','Crljenak':'Crljenak kaštelanski'}.get(n, n)
    n = clean(n, set()) if n not in ('Kuč',) else n
    if t == 'r': n = 'Rosé'
    if t == 'p': n = 'Pjenušac ' + n
    if v in ('Meneghetti', 'Saints Hills'): r = {'Dalmacija':'Dalmacija','Hrvatska Istra i Kvarner':'Istra'}[w['Regija']]
    add(v, n, t, g, IZN.get((v, g[0]), r), 'H')

# ---------- 2. Vinistra ----------
def razred(z):
    z0 = z.upper(); z = norm(z)
    t = 'b'; g = []
    for k, x in [('malvazija istarska','Malvazija istarska'),('malvasija dubrovacka','Malvasija dubrovačka'),('refosco dal peduncolo','Refosco dal peduncolo rosso'),('refosk','Refošk'),('teran','Teran'),('merlot','Merlot'),('chardonnay','Chardonnay'),('zlahtina','Žlahtina'),('muskat zuti','Muškat žuti'),('muskat momjanski','Muškat momjanski'),('muskat bijeli','Muškat bijeli'),('muskat ruza','Muškat ruža'),('muskat (','Muškat'),('cabernet sauvignon','Cabernet Sauvignon'),('cabernet franc','Cabernet Franc'),('sauvignon bijeli','Sauvignon Blanc'),('borgonja','Borgonja'),('duranija','Duranija'),('pinot sivi','Pinot sivi'),('pinot crni','Pinot crni'),('pinot bijeli','Pinot bijeli'),('sansigot','Sansigot'),('syrah','Syrah'),('petit verdot','Petit Verdot'),('montepulciano','Montepulciano'),('plavac','Plavac mali'),('rukatac','Maraština'),('marastina','Maraština'),('grasevina','Graševina'),('malvasia nera','Malvasia nera')]:
        if k in z and not (k == 'malvazija istarska' and 'najbolja' in z): g = [x]; break
    if g and g[0] in CRNE: t = 'c'
    if z.startswith('rose') or '> rose' in z: t, g = 'r', []
    if 'crno mijesano' in z: t = 'c'
    if 'pjenusava' in z or 'biser' in z: t = 'p'
    if 'likerska' in z: t = 'd'
    return t, g
SPARK = re.compile(r'(?i)pjenu|\bbrut\b|\bperla\b|blanc de (moi|noir)|^RE$|^Rea$|ružica vinodola|sabion')
SWEET = re.compile(r'(?i)passito|prošek|predikat|kasna berba|ledena|izborna|san salvatore|sorbus|\bslatk')
for w in json.load(open(H + '/vinistra.json', encoding='utf-8')):
    if 'HR' not in w['adresa'] or 'NAJBOLJA' in w['razred'] or 'BEST IN SHOW' in w['razred']: continue
    if re.search(r'(?i)vermouth', w['naziv']): continue
    pr = w['proizvodjac'].strip()
    if pr == 'Merlot': pr = 'Agrolaguna d.d.'
    v, r = VIN[key(pr)]
    t, g = razred(w['razred'])
    if v == 'Galić' and re.search(r'(?i)ego', w['naziv']): v, r = 'Ego vina', 'Dalmacija'
    n = clean(w['naziv'], set(words(pr)) | set(words(v)) - {'terra', 'monte', 'san', 'red', 'black'})
    gn = sorte(n)
    if re.search(r'(?i)\bros[ée]\b|rosen eros', n) and t != 'p': t = 'r'
    if SPARK.search(n): t = 'p'
    if SWEET.search(n): t = 'd'
    if 'Muškat ruža' in (g or gn) and t != 'd': t = 'r'
    if not n: n = (g[0] if g else {'r':'Rosé','p':'Pjenušac','c':'Crno','b':'Bijelo'}[t])
    if t == 'r' and g == [] and n in ('Cuvée',): n = 'Rosé Cuvée'
    if gn and not g: g = gn
    if g and g[0] == 'Sauvignon Blanc' and n == 'Sauvignon Blanc': n = 'Sauvignon'
    add(v, n, t, g, IZN.get((v, g[0] if g else ''), r), 'V', k=w['naziv'])

# ---------- 3. X-Wines ----------
XT = {'White':'b','Red':'c','Rosé':'r','Sparkling':'p','Dessert':'d'}
XG = {'Malvasia':'Malvazija istarska'}
for w in json.load(open(H + '/xw-hr.json', encoding='utf-8')):
    v, r = VIN[key(w['WineryName'])]
    n = w['WineName']; t = next(x for k, x in XT.items() if w['Type'].startswith(k))
    g = []
    for x in re.findall(r"'([^']+)'", w['Grapes']) or [y.strip() for y in w['Grapes'].strip('[]').split(',')]:
        y = S.get(' '.join(words(x))) or XG.get(x)
        if x == 'Malvasia' and 'Rukatac' in n: y = 'Maraština'
        if not y: raise SystemExit('X sorta? ' + x)
        if y not in g: g.append(y)
    FX = {'Vrhunsko Vino Plavac Mali':'Plavac mali','Barrique Plavac Mali':'Plavac mali barrique','Kvalitetno Vino Babić':'Babić','Vrhunsko Plavac Mali Crni':'Plavac mali','Vrhunsko Prapratno Plavac Mali':'Prapratno Plavac mali','Za Inspiraciju Vrhunsko Plavac Mali Barrique':'Za inspiraciju Plavac mali barrique','Posip Special Kvalitetno Vino':'Pošip Special','Vinogorje Pelješac Polozaj Postup':'Postup','Misno Vino Žlahtina':'Misno vino Žlahtina','Pošip Vinogorje':'Pošip','Pošip Vinogorje Korčula':'Pošip vinogorje Korčula','Pošip Smokvica':'Pošip','5 Bf Pošip Garbinada':'Pošip Garbinada','Vina Punta Skala Pošip':'Punta Skala Pošip','Pošip Rukatac Cuvée Arte Classica':'Arte Classica Pošip Rukatac','Rosé Xtrian':'Xtrian Rosé','Xtrian Brut':'Xtrian Brut','Jeličić Ego Pošip':'Ego Pošip','Amber Selection Traminac Crveni':'Amber Selection Traminac','Traminac':'Traminac','Rajnski Rizling Ice':'Rajnski rizling ledena berba','Rajnski Rizling Radosh':'Radosh Rajnski rizling','Cabernet Sauvignon':'Cabernet Sauvignon','Cuvée Red':'Cuvée','Premium Limited Edition Chardonnay Sur Lie':'Chardonnay sur lie Premium','Vallis Aurea Rajnski Rizling':'Vallis Aurea Rajnski rizling','Položaj Milna Grand Cru Plavac Mali':'Milna Grand Cru Plavac mali','Plavac Mali Majstor Barrique':'Plavac mali Majstor','Cabernet Sauvignon Rosé':'Rosé Cabernet Sauvignon','Laškovec Rajnski Rizling':'Laškovec Rajnski rizling','Crljenak Zinfandel Organic':'Crljenak Organic','Barrlie Pošip':'Barrlie Pošip','Barrique Plavac Mali Grand Cru':'Plavac mali Grand Cru barrique','Vrhunsko':'Plavac mali','Merlot Boutique':'Korlat Boutique Merlot','Syrah':'Korlat Syrah'}
    n0 = n
    if n in FX and not (n == 'Syrah' and 'Korlat' not in w['WineryName']): n = FX[n]
    if 'Korlat' in w['WineryName'] and not n.startswith('Korlat'): n = 'Korlat ' + n
    n = clean(n, set()) if n == n0 or n in ('Traminac',) else n
    if v == 'Galić' and 'Ego' in n: v, r = 'Ego vina', 'Dalmacija'
    a = float(w['ABV']) if w['ABV'] else 0
    if t == 'c' and n == 'Reuben´s Private Riserva Plavac mali': n = 'Reuben’s Private Reserve Plavac mali'
    if 'vinogorje Korčula' in n: r = 'Korčula'
    elif n in ('Postup', 'Dingač') or 'Dingač' in n: r = 'Pelješac'
    else: r = IZN.get((v, g[0] if g else ''), r)
    add(v, n, t, g, r, 'X', a=a, k=n0)

# ---------- 4. ručno pročitani popisi ----------
for l in open(SK + '/rucno.txt', encoding='utf-8'):
    if l.startswith('#') or not l.strip(): continue
    i, v, r, ws = l.rstrip('\n').split('|')
    for w in ws.split(';'):
        m = re.match(r'\s*([bcrpd]) ([^\[{]+?)\s*(?:\[([^\]]*)\])?\s*(?:\{([^}]*)\})?\s*$', w)
        if not m: raise SystemExit('? ' + w)
        t, n, g, r2 = m.groups()
        g = [] if g == '-' else [x.strip() for x in g.split(',')] if g else sorte(n)
        if not g and m.group(3) is None: raise SystemExit('sorta? ' + w)
        rr = r2 if r2 is not None else r
        add(v, n, t, g, '' if rr == '-' else rr, i)
json.dump(rows, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False)
print(len(rows), collections.Counter(x['i'] for x in rows))
