# Slaže slike zaslona u jednu ploču: plata.py <mapa> <izlaz.png> [imena…]
import sys, os
from PIL import Image
m, out, *ime = sys.argv[1:]
f = [os.path.join(m, x + '.png') for x in ime] if ime else sorted(os.path.join(m, x) for x in os.listdir(m) if x.endswith('.png'))
s = [Image.open(x).convert('RGB') for x in f]
w = sum(i.width for i in s) + 12 * (len(s) - 1); h = max(i.height for i in s)
p = Image.new('RGB', (w, h), (60, 60, 60)); x = 0
for i in s: p.paste(i, (x, 0)); x += i.width + 12
p.save(out); print(p.size)
