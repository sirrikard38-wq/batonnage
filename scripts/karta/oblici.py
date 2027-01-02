#!/usr/bin/env python3
"""Oblici za kartu u kvizu, 1. korak: države, šira vinska područja (AREA iz `src/data/kvizBaza.ts`) i otoci.

Ulaz je Natural Earth 1 : 10 000 000 (javno dobro, https://github.com/nvkelso/natural-earth-vector, mapa `geojson`):
ne_10m_admin_0_countries_deu (granice kako ih priznaje EU), ne_10m_admin_1_states_provinces i ne_10m_lakes.
Šira područja koja su upravne jedinice spojena su iz pokrajina; doline rijeka i njemačka područja nacrtani su ovdje rukom
prema mjestima koja im pripadaju. Izlaz čita `topologija.mjs` (2. korak), koji slaže `src/data/karta.ts`.

  python -I oblici.py <mapa s ulazom> <izlaz.json>        (shapely, numpy)
"""
import json
import math
import sys

from shapely import maximum_inscribed_circle, transform
from shapely.geometry import MultiPolygon, Point, Polygon, box, mapping, shape
from shapely.ops import unary_union

SRC, OUT = sys.argv[1], sys.argv[2]
load = lambda n: json.load(open(f'{SRC}/{n}.geojson'))['features']

# ——— države ———
COUNTRY = {}
for f in load('ne_10m_admin_0_countries_deu'):
    p = f['properties']
    COUNTRY[p['ADM0_A3']] = shape(f['geometry']).buffer(0) if not shape(f['geometry']).is_valid else shape(f['geometry'])
LAND = dict(FR='FRA', IT='ITA', ES='ESP', PT='PRT', DE='DEU', AT='AUT', HU='HUN', GR='GRC', HR='HRV', SI='SVN', CH='CHE', GE='GEO', US='USA', CA='CAN', AR='ARG', CL='CHL',
            UY='URY', BR='BRA', MX='MEX', AU='AUS', NZ='NZL', ZA='ZAF', RO='ROU', BG='BGR', RS='SRB', MK='MKD', ME='MNE', BA='BIH', LB='LBN', GB='ENG', CY='CYP', TR='TUR', CZ='CZE',
            JP='JPN', CN='CHN', MD='MDA', SK='SVK')
# kviz pita za Englesku, pa je ona svoja država na karti (Škotska, Wales i Sjeverna Irska su joj susjedi)
COUNTRY['ENG'] = next(shape(f['geometry']) for f in load('ne_10m_admin_0_map_subunits') if f['properties']['SUBUNIT'] == 'England').buffer(0)
COUNTRY['GBR'] = COUNTRY['GBR'].difference(COUNTRY['ENG'])
parts = lambda g: list(g.geoms) if hasattr(g, 'geoms') else [g]
polys = lambda g: [x for x in parts(g) if isinstance(x, Polygon)]
multi = lambda L: L[0] if len(L) == 1 else MultiPolygon(L)

# prekomorski dijelovi i daleki otočići nisu na karti (Aljaska jest: susjeda Kanade)
MAIN = dict(FRA=box(-6, 41, 10, 52), ESP=box(-10, 35.9, 5, 44.5), PRT=box(-18, 32, -6, 43), NLD=box(3, 50, 8, 54), NOR=box(4, 57, 32, 72), CHL=box(-76, -57, -66, -17), ECU=box(-82, -6, -75, 2),
            AUS=box(112, -44, 154, -9), NZL=box(166, -48, 179.9, -34), ZAF=box(16, -35.5, 33.5, -22), USA=box(-170, 18, -66, 72), JPN=box(128, 30.9, 146, 46), BRA=box(-75, -34.5, -34, 6),
            GBR=box(-9, 49.7, 2.5, 59.5), ENG=box(-6.5, 49.8, 2.5, 56), DNK=box(7, 54, 16, 58), RUS=box(19, 41, 179.9, 82), CYP=box(32, 34, 35, 36), GRC=box(19, 34, 30, 42), VEN=box(-74, 0, -59, 13))
for k, b in MAIN.items():
    COUNTRY[k] = multi([p for p in polys(COUNTRY[k]) if b.contains(p.representative_point())])

# velika sjevernoamerička jezera: po njima se prepoznaje gdje je Niagara
LAKES = unary_union([shape(f['geometry']) for f in load('ne_10m_lakes') if f['properties'].get('name') in ('Lake Superior', 'Lake Michigan', 'Lake Huron', 'Lake Erie', 'Lake Ontario', 'Georgian Bay', 'Great Slave Lake', 'Great Bear Lake', 'Lake Winnipeg')])
for k in ('USA', 'CAN'):
    COUNTRY[k] = COUNTRY[k].difference(LAKES)

# ——— pokrajine ———
ADM = {}
for f in load('ne_10m_admin_1_states_provinces'):
    p = f['properties']
    if p['adm0_a3'] in ('FRA', 'ITA', 'ESP', 'HRV', 'AUT', 'USA', 'AUS', 'ARG', 'SVN', 'DEU'):
        g = shape(f['geometry'])
        ADM.setdefault(p['adm0_a3'], []).append((p['name'], p.get('region'), g if g.is_valid else g.buffer(0)))
by_name = lambda c, *n: unary_union([g for a, _, g in ADM[c] if a in n])
by_region = lambda c, *n: unary_union([g for _, r, g in ADM[c] if r in n])


def metric(lat):
    """Ravnina u km oko zadane širine (za širine dolina i zaobljenja)."""
    k = math.cos(math.radians(lat)) * 111.32
    return (lambda x, y: (x * k, y * 110.57)), (lambda x, y: (x / k, y / 110.57))


turn = lambda f, g: transform(g, f, interleaved=False)


def valley(points, soft=3.0):
    """Dolina: točke (dužina, širina, polovica širine u km) spojene u mekan pojas."""
    to, back = metric(sum(p[1] for p in points) / len(points))
    rings = [Point(*to(x, y)).buffer(r, 24) for x, y, r in points]
    band = unary_union([unary_union([a, b]).convex_hull for a, b in zip(rings, rings[1:])])
    band = band.buffer(-soft).buffer(soft * 2).buffer(-soft)
    return turn(back, band)


def drawn(points, soft=2.5):
    """Područje nacrtano po mjestima na njegovu rubu, glatko (kutovi se tri puta odrežu na četvrtinama stranica)."""
    to, back = metric(sum(p[1] for p in points) / len(points))
    ring = [to(x, y) for x, y in points]
    for _ in range(3):
        ring = [(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t) for a, b in zip(ring, ring[1:] + ring[:1]) for t in (0.25, 0.75)]
    g = Polygon(ring).buffer(0)
    return turn(back, g.buffer(-soft, 12).buffer(soft * 2, 12).buffer(-soft, 12))


AREA = {}
# Francuska: departmani, a Rhône, Loire i Beaujolais kao doline
AREA['rho'] = valley([(4.80, 45.50, 6), (4.80, 45.25, 6), (4.86, 45.05, 8), (4.86, 44.85, 9), (4.78, 44.55, 12), (4.86, 44.25, 21), (4.86, 44.02, 20)])
AREA['loi'] = valley([(-1.70, 47.13, 15), (-1.35, 47.15, 20), (-0.62, 47.33, 20), (0.0, 47.22, 18), (0.35, 47.23, 17), (0.75, 47.38, 15), (1.35, 47.50, 16), (1.9, 47.80, 11), (2.4, 47.68, 10), (2.88, 47.32, 15)], 6)
AREA['bea'] = valley([(4.55, 45.88, 12), (4.64, 46.06, 11), (4.71, 46.19, 7), (4.74, 46.23, 5)])
AREA['bdx'] = by_name('FRA', 'Gironde')
AREA['bou'] = by_name('FRA', 'Yonne', "Côte-d'Or", 'Saône-et-Loire').difference(AREA['bea'])
AREA['cha'] = by_name('FRA', 'Marne', 'Aube')
AREA['pro'] = by_name('FRA', 'Bouches-du-Rhône', 'Var', 'Alpes-Maritimes').difference(AREA['rho'])
AREA['lan'] = by_name('FRA', 'Aude', 'Hérault', 'Gard', 'Pyrénées-Orientales').difference(AREA['rho'])
AREA['swf'] = by_name('FRA', 'Dordogne', 'Lot-et-Garonne', 'Lot', 'Tarn', 'Tarn-et-Garonne', 'Gers', 'Haute-Garonne', 'Hautes-Pyrénées', 'Pyrénées-Atlantiques', 'Landes')
AREA['jur'] = by_name('FRA', 'Jura')
AREA['cor'] = by_name('FRA', 'Haute-Corse', 'Corse-du-Sud')
AREA['als'] = by_name('FRA', 'Bas-Rhin', 'Haute-Rhin')
# Italija i Španjolska: pokrajine
for k, n in dict(pie='Piemonte', tos='Toscana', ven='Veneto', fvg='Friuli-Venezia Giulia', taa='Trentino-Alto Adige', lom='Lombardia', emr='Emilia-Romagna', mar='Marche', umb='Umbria', laz='Lazio',
                 abr='Abruzzo', cam='Campania', pug='Apulia', cal='Calabria', sic='Sicily', sar='Sardegna', lig='Liguria').items():
    AREA[k] = by_region('ITA', n)
for k, n in dict(cyl='Castilla y León', gal='Galicia', cat='Cataluña', ara='Aragón', mur='Murcia', val='Valenciana', clm='Castilla-La Mancha', rio='La Rioja', nav='Foral de Navarra').items():
    AREA[k] = by_region('ESP', n)
AREA['and'] = by_region('ESP', 'Andalucía')
# Njemačka: vinska područja nisu savezne zemlje
AREA['mos'] = valley([(6.38, 49.48, 5), (6.45, 49.65, 5), (6.58, 49.72, 6), (6.72, 49.80, 6), (6.90, 49.84, 6), (7.07, 49.92, 6), (7.15, 50.00, 6), (7.17, 50.13, 6), (7.32, 50.19, 6), (7.46, 50.30, 5), (7.57, 50.36, 4)], 2)
AREA['mos'] = unary_union([AREA['mos'], valley([(6.56, 49.58, 4), (6.58, 49.70, 5)], 1)])
AREA['rhh'] = drawn([(7.90, 49.965), (7.98, 49.975), (8.06, 49.993), (8.14, 50.012), (8.22, 50.022), (8.275, 50.0), (8.34, 49.93), (8.37, 49.87), (8.40, 49.84), (8.46, 49.76), (8.43, 49.70), (8.37, 49.61),
                     (8.28, 49.60), (8.15, 49.63), (8.06, 49.68), (7.97, 49.73), (7.92, 49.80), (7.94, 49.87), (7.87, 49.92)], 1)
AREA['rhg'] = drawn([(7.765, 50.085), (7.80, 50.03), (7.85, 49.985), (7.92, 49.972), (7.98, 49.985), (8.06, 50.004), (8.13, 50.025), (8.20, 50.038), (8.27, 50.015), (8.31, 49.995), (8.41, 50.0), (8.43, 50.04),
                     (8.36, 50.08), (8.25, 50.12), (8.12, 50.11), (8.02, 50.08), (7.93, 50.06), (7.85, 50.08)], 0.8).difference(AREA['rhh'])
AREA['pfa'] = drawn([(8.03, 49.62), (8.24, 49.595), (8.31, 49.52), (8.29, 49.42), (8.27, 49.30), (8.23, 49.18), (8.16, 49.06), (8.03, 49.02), (7.92, 49.05), (7.98, 49.15), (8.04, 49.27), (8.09, 49.38), (8.10, 49.48), (8.03, 49.55)], 2).difference(AREA['rhh'])
AREA['fra'] = drawn([(9.00, 50.08), (9.10, 49.93), (9.13, 49.80), (9.18, 49.68), (9.35, 49.66), (9.55, 49.70), (9.75, 49.62), (9.95, 49.53), (10.15, 49.50), (10.42, 49.53), (10.58, 49.68), (10.58, 49.86), (10.48, 49.98),
                     (10.35, 50.08), (10.05, 50.17), (9.82, 50.18), (9.62, 50.08), (9.42, 50.0), (9.20, 50.10)], 4)
for k in ('mos', 'rhh', 'rhg', 'pfa', 'fra'):
    AREA[k] = AREA[k].intersection(COUNTRY['DEU'])
AREA['noe'] = by_name('AUT', 'Niederösterreich')
AREA['bur'] = by_name('AUT', 'Burgenland')
AREA['ste'] = by_name('AUT', 'Steiermark')
for k, n in dict(ca='California', wa='Washington', ny='New York').items():
    AREA[k] = by_name('USA', n).difference(LAKES)
AREA['or'] = by_name('USA', 'Oregon')
AREA['sa'] = by_name('AUS', 'South Australia')
AREA['vic'] = by_name('AUS', 'Victoria')
AREA['nsw'] = by_name('AUS', 'New South Wales', 'Australian Capital Territory', 'Jervis Bay Territory')
AREA['waa'] = by_name('AUS', 'Western Australia')
AREA['tas'] = by_name('AUS', 'Tasmania')
AREA['men'] = by_name('ARG', 'Mendoza')
part = lambda c, lon, lat: max((p for p in polys(COUNTRY[c]) if p.distance(Point(lon, lat)) < 0.12), key=lambda p: -p.distance(Point(lon, lat)))
AREA['nth'] = part('NZL', 175.5, -39.0)
AREA['sth'] = unary_union([part('NZL', 170.5, -43.8), part('NZL', 167.9, -47.0)])

# ——— otoci: isti obrisi koje već ima država ———
SPOT = {n: part('HRV', x, y) for n, x, y in (('Krk', 14.61, 45.07), ('Rab', 14.76, 44.77), ('Pag', 15.02, 44.46), ('Hvar', 16.65, 43.16), ('Brač', 16.65, 43.33), ('Vis', 16.15, 43.04), ('Korčula', 16.88, 42.95),
                                         ('Šolta', 16.30, 43.38), ('Lastovo', 16.88, 42.76))}
SPOT['Cres-Lošinj'] = unary_union([part('HRV', 14.39, 44.90), part('HRV', 14.47, 44.53)])
SPOT['Samos'] = part('GRC', 26.82, 37.75)
SPOT['Santorini'] = part('GRC', 25.46, 36.38)
SPOT['Pantelleria'] = part('ITA', 11.99, 36.79)
SPOT['Madeira'] = part('PRT', -17.0, 32.75)
SPOT['Waiheke Island'] = part('NZL', 175.1, -36.8)
SPOT['Pelješac'] = part('HRV', 17.2, 42.965).intersection(Polygon([(16.95, 43.03), (17.09, 43.07), (17.35, 43.02), (17.60, 42.90), (17.715, 42.835), (17.70, 42.80), (17.55, 42.82), (17.3, 42.88), (17.0, 42.93), (16.95, 43.0)]))

AREA['nth'] = unary_union([AREA['nth'], SPOT['Waiheke Island']])

# Hrvatska: županije; Pag je vinogorje Hrvatskog primorja iako je grad Pag u Zadarskoj, a Daruvar Slavonije iako je u Bjelovarsko-bilogorskoj
DARUVAR = drawn([(16.98, 45.52), (17.02, 45.68), (17.18, 45.75), (17.45, 45.75), (17.5, 45.45), (17.1, 45.42)], 2).intersection(by_name('HRV', 'Bjelovarsko-bilogorska'))
AREA['sla'] = unary_union([DARUVAR, by_name('HRV', 'Viroviticko-Podravska', 'Osjecko-Baranjska', 'Vukovarsko-Srijemska', 'Brodsko-Posavska')])
AREA['brg'] = by_name('HRV', 'Medimurska', 'Koprivničko-Križevačka', 'Sisacko-Moslavacka', 'Karlovacka', 'Varaždinska', 'Krapinsko-Zagorska', 'Zagrebacka', 'Bjelovarsko-bilogorska', 'Grad Zagreb').difference(DARUVAR)
AREA['ist'] = unary_union([by_name('HRV', 'Istarska', 'Primorsko-Goranska').difference(SPOT['Pag']), SPOT['Pag']])
AREA['dal'] = by_name('HRV', 'Zadarska', 'Šibensko-Kninska', 'Splitsko-Dalmatinska', 'Dubrovacko-Neretvanska').difference(SPOT['Pag'])
# Slovenija: vinorodne dežele, granice po općinama zaobljene
S = COUNTRY['SVN']
AREA['pri'] = drawn([(13.2, 46.10), (13.66, 46.10), (13.80, 46.00), (14.02, 45.93), (14.08, 45.80), (14.02, 45.70), (14.07, 45.58), (13.98, 45.44), (13.3, 45.3)], 4).intersection(S)
AREA['pod'] = drawn([(15.10, 46.80), (15.22, 46.52), (15.20, 46.36), (15.36, 46.26), (15.62, 46.20), (15.80, 46.10), (17.0, 46.2), (17.0, 47.1), (15.2, 47.1)], 4).intersection(S)
AREA['pos'] = drawn([(15.90, 46.13), (15.60, 46.17), (15.32, 46.14), (15.05, 46.00), (14.88, 45.90), (14.90, 45.74), (15.06, 45.62), (15.02, 45.35), (15.9, 45.35), (16.0, 45.8)], 4).intersection(S)

# ——— što se ikad može vidjeti: okolica svake države iz kviza i cijela Europa ———
WINDOW = [box(-16, 26, 54, 63), box(-84, -57, -32, 14)]
MAINBOX = {'US': (-125, 24.4, -66.9, 49.5)}
BOXES = {}
for k, a in LAND.items():
    if k in MAINBOX:
        b = MAINBOX[k]
    else:
        L = polys(COUNTRY[a])
        big = max(p.area for p in L)
        b = unary_union([p for p in L if p.area >= big * (0.0008 if k in ('GR', 'HR', 'IT') else 0.004) and not (k == 'PT' and p.bounds[0] < -12)]).bounds
    BOXES[k] = [round(v, 2) for v in b]
    w, h = b[2] - b[0], b[3] - b[1]
    WINDOW.append(box(b[0] - w * 0.45 - 1, max(-58, b[1] - h * 0.4 - 1), b[2] + w * 0.45 + 1, min(83, b[3] + h * 0.4 + 1)))
SEEN = unary_union(WINDOW)


def middle(g):
    """Gdje stoji naziv: sredina najvećeg kruga koji stane u glavni dio, s polumjerom (km)."""
    p = max(polys(g), key=lambda q: q.area * math.cos(math.radians(q.centroid.y)))
    to, back = metric(p.centroid.y)
    line = maximum_inscribed_circle(turn(to, p), tolerance=0.5)
    (x, y), _ = line.coords
    lon, lat = back(x, y)
    return [round(lon, 2), round(lat, 2), round(line.length)]


out = {'land': {}, 'near': {}, 'area': {}, 'spot': {}, 'box': BOXES}
MID = {k: middle(COUNTRY[a].intersection(box(*MAINBOX[k])) if k in MAINBOX else COUNTRY[a]) for k, a in LAND.items()}
MID.update({k: middle(g) for k, g in AREA.items()})
MID.update({'@' + k: middle(g) for k, g in SPOT.items()})
out['mid'] = MID
inv = {v: k for k, v in LAND.items()}
for a, g in COUNTRY.items():
    if a == 'ATA' or not g.intersects(SEEN):
        continue
    if a in inv:
        out['land'][inv[a]] = mapping(g)
    else:
        L = [p.intersection(SEEN) if not SEEN.contains(p) else p for p in polys(g) if p.intersects(SEEN) and (p.area > 0.03 or g.area < 0.3)]
        L = [q for p in L for q in polys(p) if q.area > 0.01]
        if L:
            out['near'][a] = mapping(multi(L))
for k, g in AREA.items():
    assert not g.is_empty, k
    out['area'][k] = mapping(multi([p for p in polys(g) if p.area > 1e-5]))
for k, g in SPOT.items():
    out['spot'][k] = mapping(g)
json.dump(out, open(OUT, 'w'))
n = lambda d: sum(len(r) for g in d.values() for p in ([g['coordinates']] if g['type'] == 'Polygon' else g['coordinates']) for r in p)
print('države', len(out['land']), n(out['land']), '· susjedi', len(out['near']), n(out['near']), '· područja', len(out['area']), n(out['area']), '· otoci', len(out['spot']), n(out['spot']))
