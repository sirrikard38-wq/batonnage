# Iz preuzetih stranica popisa (Vina Croatia, HGK) izvuče vina i vinarije s mjestom.
import re, html, json, sys, glob, os
V = sys.argv[1]
num = lambda f: int(os.path.basename(f).split('.')[0])
txt = lambda s: re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', s))).strip()
wines = []
for f in sorted(glob.glob(V + '/vina/*.html'), key=num):
    t = open(f, encoding='utf-8', errors='replace').read()
    for a in re.findall(r'(?s)<article class="wine">(.*?)</article>', t):
        alt = re.search(r'alt="([^"]*)"', a)
        img = re.search(r'https://vinacroatia\.hr/wp-content/uploads/[^"\' ]+', a)
        title = re.search(r'(?s)<h3 class="title">(.*?)</h3>', a)
        link = re.search(r'href="https://vinacroatia\.hr/vinarije/([^"/]+)/"', a)
        row = {txt(k).rstrip(':'): txt(v) for k, v in re.findall(r'(?s)<tr><th>(.*?)</th><td>(.*?)</td></tr>', a)}
        wines.append({'naziv': html.unescape(alt.group(1)) if alt else '', 'vinarija': txt(title.group(1)) if title else '', 'veza': link.group(1) if link else '', 'slika': img.group(0) if img else '', **row})
winer = []
for f in sorted(glob.glob(V + '/vinarije/*.html'), key=num):
    t = open(f, encoding='utf-8', errors='replace').read()
    for a in re.findall(r'(?s)<article[^>]*>(.*?)</article>', t):
        link = re.search(r'href="https://vinacroatia\.hr/vinarije/([^"/]+)/"', a)
        if link: winer.append({'veza': link.group(1), 'tekst': txt(a)})
json.dump({'vina': wines, 'vinarije': winer}, open(V + '/popis.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
print(len(wines), 'vina;', len(winer), 'vinarija;', len({w['veza'] for w in wines}), 'vinarija s vinima; bez vinarije', sum(not w['vinarija'] for w in wines))
