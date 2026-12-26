# rez.py <mapa> <izlaz.png> <x> <y> <š> <v> <stupaca> [mjerilo]
import sys, glob
from PIL import Image
m, izl, x, y, s, v, st = sys.argv[1], sys.argv[2], *map(int, sys.argv[3:8])
k = float(sys.argv[8]) if len(sys.argv) > 8 else 1
f = sorted(glob.glob(m + '/[0-9][0-9].png'))
im = [Image.open(a).convert('RGB').crop((x, y, x + s, y + v)).resize((int(s * k), int(v * k))) for a in f]
w, h = im[0].size
o = Image.new('RGB', (st * (w + 6), ((len(im) + st - 1) // st) * (h + 6)), (60, 60, 60))
for i, a in enumerate(im): o.paste(a, ((i % st) * (w + 6), (i // st) * (h + 6)))
o.save(izl); print(o.size)
