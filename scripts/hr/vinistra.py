# sva vina iz tablica ocjenjivanja 2023.–2026.: razred, naziv, berba, proizvođač, adresa, bodovi, odličje
import sys, re, json, collections
from html.parser import HTMLParser
class P(HTMLParser):
    def __init__(s):
        super().__init__(); s.t = []; s.row = None; s.cell = None
    def handle_starttag(s, tag, a):
        if tag == 'table': s.t.append([])
        elif tag == 'tr' and s.t: s.row = []
        elif tag in ('td', 'th') and s.row is not None: s.cell = ''
        elif tag == 'br' and s.cell is not None: s.cell += ' '
    def handle_endtag(s, tag):
        if tag in ('td', 'th') and s.cell is not None: s.row.append(re.sub(r'\s+', ' ', s.cell.replace('\xa0', ' ')).strip()); s.cell = None
        elif tag == 'tr' and s.row is not None and s.t: s.t[-1].append(s.row); s.row = None
    def handle_data(s, d):
        if s.cell is not None: s.cell += d
D = sys.argv[1] + '/'
F = [(2026, 'hr_ocjenjivanje-vina-jap-2026'), (2025, 'hr_ocjenjivanje-vina-2025-i-jap'), (2024, 'hr_ocjenjivanje-vina-i-jap-2024'), (2023, 'hr_ocjenjivanje-vina-i-jap-2023'),
     (2026, 'hr_svijet-malvazija-2026'), (2025, 'hr_svijet-malvazija-2025'), (2024, 'hr_svijet-malvazija-2024'), (2023, 'hr_svijet-malvazija-2023')]
out = []; heads = collections.Counter(); odd = []
for y, f in F:
    p = P(); p.feed(open(D + f + '.html', encoding='utf-8', errors='replace').read())
    rows = p.t[0]; sec = []; n = hr = 0
    for r in rows:
        c = [x for x in r if x]
        if len(c) == 1: 
            sec = (sec + [c[0]])[-3:] if sec and sec_open else [c[0]]
            sec_open = True; heads[c[0]] += 1; continue
        sec_open = False
        if len(r) < 7 or not re.match(r'^\d+\.?$', r[0]): odd.append((f, r)); continue
        n += 1
        o = dict(god=y, izvor=f, razred=' > '.join(sec), naziv=r[2], berba=r[3], proizvodjac=r[4], adresa=r[5], bodovi=r[6], odlicje=r[7] if len(r) > 7 else '')
        if re.search(r'\bHR\b|CRO|HRV|Hrvatska|Croatia', o['adresa']): hr += 1
        out.append(o)
    print(f, n, 'redaka, HR', hr)
json.dump(out, open(sys.argv[2], 'w'), ensure_ascii=False, indent=0)
print('neobični', len(odd)); 
for o in odd[:25]: print(o)
print(collections.Counter(re.sub(r'.*,\s*', '', o['adresa']) for o in out).most_common(40))
for h, k in heads.most_common(140): print(k, h[:170])
