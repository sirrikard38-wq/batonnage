import csv, json, sys, collections
rows = list(csv.DictReader(open(sys.argv[1], encoding='utf-8')))
print(len(rows), list(rows[0].keys()))
c = collections.Counter(r['Country'] for r in rows)
print([ (k, v) for k, v in c.most_common(70)])
hr = [r for r in rows if r['Country'] == 'Croatia' or r['Code'] == 'HR']
print('hrvatska', len(hr))
print(collections.Counter(r['Type'] for r in hr))
print(collections.Counter(r['RegionName'] for r in hr).most_common(80))
print(len({r['WineryName'] for r in hr}), 'vinarija')
json.dump(hr, open(sys.argv[2], 'w'), ensure_ascii=False, indent=0)
