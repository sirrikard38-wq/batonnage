# Upisuje hrvatska vina u bazu aplikacije: python3 -I u_bazu.py <spojeno.json> <mapa skripti> <wines.json> [izlaz.json]
# Redak: [šifra, naziv, vinarija, vrsta, država, slika, berba, alkohol, sorta, podrijetlo, izvor]; prazno na kraju se izostavi.
# Šifra: crtični kod (Open Food Facts) ili „h” + 7 znakova iz vinarije, naziva i vrste (izvori ispod).
# Izvor: V Vinistra · H Vina Croatia (HGK) · X X-Wines · B knjižica vinarija (kušanje u SAD-u) · K Hrvatska vinska priča · P Pelješac – vinsko
# carstvo · D Vinodar Daruvar · S Vinske priče Srijema · A Atlas vina Osječko-baranjske županije · R mlada vina Varaždinske županije
import json, sys, runpy, hashlib, re
IN, SK, BASE = sys.argv[1:4]; OUT = sys.argv[4] if len(sys.argv) > 4 else BASE
norm = runpy.run_path(SK + '/imena.py', run_name='x')['norm']
sp = open(SK + '/spoji.py', encoding='utf-8').read()
M, P, G = 'Malvazija istarska', 'Plavac mali', 'Graševina'
# hrvatska vina s fotografijom (Open Food Facts), pročitano s etiketa: šifra -> naziv, vinarija, vrsta, sorte, podrijetlo, berba, alkohol, slika
OFF = {
 '3859889193054': ('Cabernet Sauvignon', 'Vina Erdut', 'c', ['Cabernet Sauvignon'], 'Erdut'),
 '3859889193030': ('Chardonnay', 'Vina Erdut', 'b', ['Chardonnay'], 'Erdut'),
 '3859893289200': ("Chardonnay & R'kaciteli", 'Touch', 'b', ['Chardonnay', 'Rkaciteli'], ''),
 '3859891102013': ('Chardonnay + Graševina', 'Iuris', 'b', ['Chardonnay', G], 'Podunavlje'),
 '3850257021849': ('Cuvée Rouge', 'Belje', 'c', [], 'Baranja'),
 '3859889556453': (G, 'Iločki podrumi', 'b', [G], 'Ilok', 2020),
 '3850156001133': (G, 'Kutjevo', 'b', [G], 'Kutjevo'),
 '3859889193078': (G, 'Vina Erdut', 'b', [G], 'Erdut'),
 '3850156001003': (G + ', vrhunsko vino', 'Kutjevo', 'b', [G], 'Kutjevo'),
 '3859888932258': (G, 'Đakovačka vina', 'b', [G], 'Đakovo'),
 '3850257019051': (G + ' Premium', 'Belje', 'b', [G], 'Baranja'),
 '3858881190443': (M, 'Vina Istria', 'b', [M], 'Istra'),
 '3859889193160': ('Merlot', 'Vina Erdut', 'c', ['Merlot'], 'Erdut'),
 '3859892237202': ('Muscat Classico', 'San Martino', 'b', ['Muškat žuti'], 'Istra'),
 '3859888568129': ('Plavac barrique', 'Vinarija Roso', 'c', [P], 'Pelješac', 0, 12.5, '385/988/856/8099/front_hr.3'),
 '3850112169143': ('Plavac Hvar', 'Badel 1862', 'c', [P], 'Hvar'),
 '3859892911072': ('Plavac Pelješac', 'Vina Palihnić', 'c', [P], 'Pelješac'),
 '3859893552410': ('Teranino', 'Aura', 'd', ['Teran'], 'Istra'),
 '3859890332091': ('Rosé Teran', 'Veralda', 'r', ['Teran'], 'Istra'),
 '3850112170613': ('Plavac', 'Badel 1862', 'c', [P], 'Dalmacija'),
 '3859888114050': ('Silvanac zeleni', 'PP Orahovica', 'b', ['Silvanac zeleni'], 'Slavonija'),
 '3859889556774': ('Traminac, vrhunsko vino', 'Iločki podrumi', 'b', ['Traminac'], 'Ilok'),
 '3859889556538': ('Traminac', 'Iločki podrumi', 'b', ['Traminac'], 'Ilok'),
 '3859889193016': ('Traminac mirisavi', 'Vina Erdut', 'b', ['Traminac'], 'Erdut'),
 '3859891102020': ('Traminac + Graševina', 'Iuris', 'b', ['Traminac', G], 'Podunavlje'),
 '3859889164252': ('Plavac', 'Tomić', 'c', [P], 'Hvar', 2015, 13.5),
 '3859892911232': ('Rosé Plavac', 'Vina Palihnić', 'r', [P], 'Pelješac'),
 '3858891567822': ('Vince crno stolno vino', '', 'c', [], ''),
 '3859888214460': ('Aria', 'Skaramuča', 'b', ['Maraština', 'Pošip'], 'Dalmacija'),
 '3859888437029': ('Zlatan Plavac', 'Zlatan Otok', 'c', [P], 'Hvar'),
 '3859893375255': ('Cuvée', 'Boškinac', 'c', ['Merlot', 'Cabernet Sauvignon'], 'Dalmacija'),
 # novi crtični kodovi
 '3859892911102': ('Rukatac', 'Vina Palihnić', 'b', ['Maraština'], 'Pelješac', 0, 12.5, '385/989/291/1102/front_hr.7'),
 '3859888154773': ('Rosé', 'Blato 1902', 'r', ['Plavina', 'Tribidrag'], 'Korčula', 2018, 12, ''),
 '3859889276016': ('Žlahtina', 'Gospoja', 'b', ['Žlahtina'], 'Krk', 0, 11.5, '385/988/927/6016/front_hr.3'),
 '3859892196011': ('Alba', 'Matošević', 'b', [M], 'Istra', 2021, 12.5, '385/989/219/6011/front_hr.3'),
 '3859888114074': ('Rajnski rizling', 'PP Orahovica', 'b', ['Rajnski rizling'], 'Slavonija', 2021, 11.5, '385/988/811/4074/front_en.3'),
 '3859888114098': ('Chardonnay', 'PP Orahovica', 'b', ['Chardonnay'], 'Slavonija', 0, 0, '385/988/811/4098/front_de.3'),
 '3857500089717': ('Pošip Grošić', '', 'b', ['Pošip'], 'Dalmacija', 2021, 0, '385/750/008/9717/front_it.3'),
 '3850112170675': ('Cuvée Benkovac', 'Badel 1862 – Vinarija Benkovac', 'c', [], 'Dalmacija', 2022, 0, '385/011/217/0675/front_hr.6'),
 '3859891585014': (M, 'Vinarija Rossi', 'b', [M], 'Istra', 0, 0, '385/989/158/5014/front_de.3'),
 '3859889164191': ('Prošek Hectorovich', 'Tomić', 'd', [], 'Hvar', 0, 0, '385/988/916/4191/front_hr.6'),
 '3859893859076': ('Muškat bijeli', 'Vina Juričić', 'b', ['Muškat bijeli'], 'Istra', 2024, 0, '385/989/385/9076/front_de.3'),
 '3850112170637': ('Pelješac', 'Badel 1862', 'c', [P], 'Pelješac', 0, 0, ''),
 '3859890876038': ('Žlahtina barrique', 'Nada', 'b', ['Žlahtina'], 'Krk', 0, 0, ''),
 '3859892030131': ('Sauvignon', 'Korak', 'b', ['Sauvignon Blanc'], 'Plešivica', 0, 0, ''),
}
# isto vino u spojenom popisu pod drugim imenom (redak s fotografijom ga zamjenjuje)
SAME = {('San Martino', 'Muškat žuti'), ('Veralda', 'Teran Rosé'), ('Zlatan Otok', 'Plavac mali'), ('Vina Palihnić', 'Plavac mali'), ('Vina Erdut', 'Traminac')}
S = json.load(open(IN, encoding='utf-8'))
same = lambda a, b: re.sub(r'[^a-z0-9]', '', norm(a)) == re.sub(r'[^a-z0-9]', '', norm(b))
drop, alc = set(), {}
for code, o in OFF.items():
    for k, r in enumerate(S):
        if r['v'] == o[1] and (same(r['n'], o[0]) or (r['v'], r['n']) in SAME) and r['t'] == o[2] and (not r['s'] or not o[3] or r['s'][0] == o[3][0]):
            drop.add(k); alc[code] = r['a']
base = [r for r in json.load(open(BASE, encoding='utf-8')) if not r[0].startswith('h')]
def trim(r):
    while r and r[-1] in ('', 0, None): r.pop()
    return r
num = lambda x: int(x) if float(x).is_integer() else x
old = {r[0]: r for r in base}
pic, rest, new = [], [], []
for code, o in OFF.items():
    n, v, t, s, reg = o[:5]; e = old.get(code)
    y = o[5] if len(o) > 5 and o[5] else (e[6] if e and len(e) > 6 else 0)
    a = o[6] if len(o) > 6 and o[6] else (e[7] if e and len(e) > 7 else 0) or alc.get(code, 0)
    img = o[7] if len(o) > 7 else e[5] if e else ''
    (pic if img else new).append(trim([code, n, v, t, 'Hrvatska', img, num(y), num(a), ', '.join(s), reg]))
ids = {}
for k, r in enumerate(S):
    if k in drop: continue
    h = int(hashlib.sha1('|'.join([norm(r['v']), norm(r['n']), r['t']]).encode()).hexdigest(), 16); c = ''
    for _ in range(7): h, x = divmod(h, 36); c += '0123456789abcdefghijklmnopqrstuvwxyz'[x]
    c = 'h' + c
    if c in ids: raise SystemExit(f"ista šifra: {r['v']} {r['n']} / {ids[c]}")
    ids[c] = (r['v'], r['n'])
    new.append(trim([c, r['n'], r['v'], r['t'], 'Hrvatska', '', 0, num(r['a']), ', '.join(r['s']), r['r'], r['i']]))
abc = lambda s: [('abcčćdđefghijklmnopqrsštuvwxyzž'.find(ch), ch) if ch.isalpha() else (-1, ch) for ch in s.lower()]
key = lambda r: (abc(r[1]), abc(r[2]))
pic.sort(key=key); new.sort(key=key)
out = pic + new + [r for r in base if r[0] not in OFF and r[4] != 'Hrvatska']
lost = [r for r in base if r[4] == 'Hrvatska' and r[0] not in OFF]
assert not lost, lost
assert len({r[0] for r in out}) == len(out)
json.dump(out, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('hrvatska', len(pic) + len(new), 's fotografijom', len(pic), 'nova', len(new), 'zamijenjeno', len(drop), 'ukupno', len(out))
