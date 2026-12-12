# Čita Open Food Facts CSV (gzip, tab) sa standardnog ulaza i izdvaja proizvode iz kategorije vina.
import sys, csv, gzip, io, json
csv.field_size_limit(10**9)
out = open(sys.argv[1], 'w', encoding='utf-8')
keep = ['code', 'product_name', 'brands', 'alcohol_100g', 'alcohol_value', 'image_url', 'image_small_url', 'countries_en', 'countries_tags', 'categories_tags', 'categories_en', 'origins', 'origins_en', 'manufacturing_places', 'quantity', 'labels_en', 'generic_name', 'lang']
f = io.TextIOWrapper(gzip.GzipFile(fileobj=sys.stdin.buffer), encoding='utf-8', errors='replace', newline='')
r = csv.reader(f, delimiter='\t', quoting=csv.QUOTE_NONE)
head = next(r)
idx = {k: head.index(k) for k in keep if k in head}
print('columns found', sorted(idx), file=sys.stderr)
n = kept = 0
ci = head.index('categories_tags')
for row in r:
    n += 1
    if len(row) <= ci:
        continue
    cats = row[ci]
    if 'en:wines' not in cats.split(','):
        continue
    kept += 1
    out.write(json.dumps({k: row[i] for k, i in idx.items() if i < len(row)}, ensure_ascii=False) + '\n')
    if kept % 2000 == 0:
        print('rows', n, 'wines', kept, file=sys.stderr, flush=True)
print('done rows', n, 'wines', kept, file=sys.stderr)
