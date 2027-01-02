// Pitanja dnevnog kviza složena iz baze činjenica (data/kvizBaza.ts): država i šire područje vinskog
// područja, njegova glavna sorta i vrsta vina po kojoj je najpoznatije; boja, podrijetlo i druga imena sorti.
import type { L } from '../data/form';
import { AREA, AREA_NEAR, LAND, PODRUCJA, SORTE } from '../data/kvizBaza';
import { COUNTRIES, GRAPES } from '../data/svijet';
import type { Option, Spot } from './karta';
import type { QuizQ } from './quiz';

type Rnd = () => number;
export type Make = (r: Rnd) => QuizQ;
/** Točan odgovor + pogrešni (prva tri nakon miješanja), izmiješano; `spot` = područje iz pitanja (za kartu) – daje ga quiz.ts. */
type Compose = (id: string, q: L, correct: Option, wrong: Option[], why: L, r: Rnd, spot?: Spot) => QuizQ;

const l = (hr: string, en: string): L => ({ hr, en });
const same = (s: string): L => ({ hr: s, en: s });
const pair = (p: [string, string]): L => ({ hr: p[0], en: p[1] });
/** „hr~en” → dvojezični naziv. */
const named = (s: string): L => {
  const [hr, en] = s.split('~');
  return { hr, en: en || hr };
};
const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

type Area = { n: L; key: string; land: string; area: string; grape: string; type: string; also: string[]; star: boolean };
type Grape = { name: string; colour: 'b' | 'c'; land: string; not: string[]; syn: { n: string; land: string }[] };

const rows = (s: string) => s.split('\n').map((x) => x.trim()).filter(Boolean);

function areas(): Area[] {
  return rows(PODRUCJA).map((row) => {
    const star = row.startsWith('*');
    const [n, land, area = '', grape = '', type = '', also = ''] = (star ? row.slice(1) : row).split('|');
    return { n: named(n), key: n.split('~')[0], land, area, grape, type, also: also ? also.split(',') : [], star };
  });
}
function grapes(): Grape[] {
  return rows(SORTE).map((row) => {
    const [name, colour, origin = '', syn = ''] = row.split('|');
    const [land, not = ''] = origin.split('-');
    return {
      name,
      colour: colour as 'b' | 'c',
      land,
      not: not ? not.split(',') : [],
      syn: syn ? syn.split(';').map((x) => ({ n: x.split('=')[0], land: x.split('=')[1] })) : [],
    };
  });
}

const TYPE: Record<string, [L, L]> = {
  // [odgovor, „najpoznatije po …”]
  c: [l('Crno', 'Red'), l('crnim vinima', 'red wines')],
  b: [l('Bijelo', 'White'), l('bijelim vinima', 'white wines')],
  r: [l('Rosé', 'Rosé'), l('roséu', 'rosé')],
  p: [l('Pjenušavo', 'Sparkling'), l('pjenušcima', 'sparkling wines')],
  s: [l('Slatko (desertno)', 'Sweet (dessert)'), l('slatkim vinima', 'sweet wines')],
  f: [l('Pojačano (likersko)', 'Fortified'), l('pojačanim vinima', 'fortified wines')],
};
// slatko i pojačano često vrijede za isto vino – nikad se ne nude jedno uz drugo
const TYPE_NEAR: Record<string, string> = { s: 'f', f: 's' };
// Države koje se nude kao pogrešan odgovor: prvo one iz istog „kruga” (susjedi, sličan jezik naziva), da
// pitanje ne bude prelagano; ostatak se dopuni velikim vinskim zemljama.
const CIRCLES = [
  ['FR', 'IT', 'ES', 'PT', 'CH'],
  ['DE', 'AT', 'CH', 'FR', 'HU', 'CZ', 'SK'],
  ['HR', 'SI', 'RS', 'BA', 'ME', 'MK', 'BG', 'HU', 'IT', 'AT'],
  ['RO', 'MD', 'BG', 'HU', 'GE', 'GR', 'RS'],
  ['GR', 'CY', 'TR', 'LB', 'GE', 'IT', 'BG'],
  ['US', 'AU', 'NZ', 'ZA', 'CA', 'GB'],
  ['CL', 'AR', 'UY', 'MX', 'BR', 'ES', 'PT', 'US'],
  ['JP', 'CN', 'AU', 'NZ', 'US'],
];
const MAJOR = ['FR', 'IT', 'ES', 'PT', 'DE', 'AT', 'US', 'AU', 'AR', 'CL', 'ZA', 'NZ', 'HU', 'GR'];
/** Tri pogrešne države za točnu `id` (bez onih u `not`), samo među ponuđenima `among`. */
function wrongLands(id: string, among: string[], not: string[], r: Rnd): string[] {
  const ok = (x: string) => x !== id && !not.includes(x) && among.includes(x);
  const near = [...new Set(CIRCLES.filter((c) => c.includes(id)).flat())].filter(ok);
  const far = MAJOR.filter((x) => ok(x) && !near.includes(x));
  return [...pickSome(near, 3, r), ...pickSome(far, 3, r)].slice(0, 3);
}

const WHITE = l('Bijela sorta', 'White grape');
const RED = l('Crna sorta', 'Red (black) grape');

export type Bank = { country: Make[]; area: Make[]; grape: Make[]; type: Make[]; colour: Make[]; origin: Make[]; syn: Make[] };

/** Sva pitanja iz baze, po vrstama. Ono što već pitaju pitanja iz Škole (ista područja i sorte) preskače se. */
export function buildBank(make: Compose): Bank {
  const A = areas();
  const G = grapes();
  const gBy = new Map(G.map((g) => [g.name, g]));
  const oldRegion = new Set(COUNTRIES.flatMap((c) => c.regions.map((r) => plain(r.n))));
  const oldRegionGrape = new Set(COUNTRIES.flatMap((c) => c.regions.filter((r) => r.g).map((r) => plain(r.n))));
  const oldGrape = new Set(GRAPES.map((g) => plain(g.name)));
  const oldSyn = new Set(GRAPES.flatMap((g) => (g.also || []).map((a) => plain(a.n))));

  // (odgovor koji je mjesto nosi i svoju oznaku na karti)
  const land = (id: string): Option => ({ ...pair(LAND[id]), at: id });
  const area = (id: string): Option => ({ ...pair(AREA[id]), at: id });
  const spot = (a: Area): Spot => ({ key: a.key, name: a.n, land: a.land, area: a.area || undefined });
  const about = (a: Area): L => {
    const g = a.grape;
    const t = a.type ? TYPE[a.type][1] : null;
    const where = (lang: 'hr' | 'en') => land(a.land)[lang] + (a.area ? ', ' + area(a.area)[lang] : '');
    return l(
      `${a.n.hr}: ${where('hr')}${g ? `; glavna sorta ${g}` : ''}${t ? `; najpoznatije po ${t.hr}` : ''}.`,
      `${a.n.en}: ${where('en')}${g ? `; main grape ${g}` : ''}${t ? `; best known for ${t.en}` : ''}.`,
    );
  };
  const aboutGrape = (g: Grape): L => {
    const syn = g.syn.map((x) => x.n).join(', ');
    return l(
      `${g.name}: ${g.colour === 'b' ? 'bijela' : 'crna'} sorta${g.land ? `, podrijetlom iz države: ${land(g.land).hr}` : ''}${syn ? `; druga imena: ${syn}` : ''}.`,
      `${g.name}: a ${g.colour === 'b' ? 'white' : 'red'} grape${g.land ? `, originally from ${land(g.land).en}` : ''}${syn ? `; also known as ${syn}` : ''}.`,
    );
  };

  // država vinskog područja
  const lands = [...new Set(A.map((a) => a.land))];
  const country: Make[] = A.filter((a) => !a.star && !oldRegion.has(plain(a.key))).map(
    (a) => (r: Rnd) => make(`pc:${a.key}`, l(`U kojoj je državi vinsko područje ${a.n.hr}?`, `In which country is the ${a.n.en} wine region?`), land(a.land), wrongLands(a.land, lands, [], r).map(land), about(a), r, spot(a)),
  );

  // šire područje (pokrajina, regija, savezna država): nude se samo područja iste države
  const areasOf = new Map<string, string[]>();
  for (const a of A) if (a.area) areasOf.set(a.land, [...new Set([...(areasOf.get(a.land) || []), a.area])]);
  const areaQ: Make[] = A.filter((a) => a.area && (areasOf.get(a.land) || []).length >= 2).map((a) => (r: Rnd) => {
    const others = (areasOf.get(a.land) || []).filter((x) => x !== a.area && !(AREA_NEAR[a.area] || []).includes(x));
    return make(`pa:${a.key}`, l(`Gdje se nalazi vinsko područje ${a.n.hr} (${land(a.land).hr})?`, `Where is the ${a.n.en} wine area (${land(a.land).en})?`), area(a.area), others.map(area), about(a), r, spot(a));
  });

  // glavna sorta (ne pita se kad je sorta već u nazivu područja)
  const mainCount = new Map<string, number>();
  for (const a of A) if (a.grape) mainCount.set(a.grape, (mainCount.get(a.grape) || 0) + 1);
  const mains = [...mainCount.keys()];
  // poznatije sorte (glavne u više područja) – uvjerljiviji pogrešni odgovori od rijetkih
  const known = mains.filter((g) => (mainCount.get(g) || 0) >= 2);
  const mainsOf = (landId: string) => [...new Set(A.filter((a) => a.land === landId && a.grape).map((a) => a.grape))];
  const grapeQ: Make[] = A.filter((a) => a.grape && !plain(a.key).includes(plain(a.grape)) && !oldRegionGrape.has(plain(a.key))).map((a) => (r: Rnd) => {
    const colour = gBy.get(a.grape)?.colour;
    const ok = (g: string) => g !== a.grape && !a.also.includes(g) && gBy.get(g)?.colour === colour;
    // prvo sorte iste države (uvjerljiviji pogrešni odgovori), pa ostale
    const near = mainsOf(a.land).filter(ok);
    const far = known.filter((g) => ok(g) && !near.includes(g));
    const rest = mains.filter((g) => ok(g) && !near.includes(g) && !far.includes(g));
    const wrong = [...pickSome(near, 2, r), ...pickSome(far, 3, r), ...pickSome(rest, 3, r)].slice(0, 3);
    return make(`pg:${a.key}`, l(`Koja je glavna sorta vinskog područja ${a.n.hr} (${land(a.land).hr})?`, `What is the main grape of ${a.n.en} (${land(a.land).en})?`), same(a.grape), wrong.map(same), about(a), r, spot(a));
  });

  // vrsta vina po kojoj je područje najpoznatije
  // (sela i vinogorja se o tome ne pitaju – to je već pitanje o njihovoj glavnoj sorti)
  const typeQ: Make[] = A.filter((a) => a.type && !a.star).map((a) => (r: Rnd) => {
    const wrong = Object.keys(TYPE).filter((t) => t !== a.type && t !== TYPE_NEAR[a.type]);
    return make(`pt:${a.key}`, l(`Po kakvom je vinu najpoznatije vinsko područje ${a.n.hr} (${land(a.land).hr})?`, `What kind of wine is ${a.n.en} (${land(a.land).en}) best known for?`), TYPE[a.type][0], wrong.map((t) => TYPE[t][0]), about(a), r, spot(a));
  });

  // boja sorte (sorte iz Škole već imaju to pitanje)
  const colour: Make[] = G.filter((g) => !oldGrape.has(plain(g.name))).map((g) => () => ({ id: `sb:${g.name}`, q: l(`${g.name} je…`, `${g.name} is a…`), options: [WHITE, RED], answer: g.colour === 'b' ? 0 : 1, why: aboutGrape(g) }));

  // država podrijetla sorte
  const origins = [...new Set(G.map((g) => g.land).filter(Boolean))];
  const origin: Make[] = G.filter((g) => g.land).map(
    (g) => (r: Rnd) => make(`so:${g.name}`, l(`Iz koje države potječe sorta ${g.name}?`, `Which country does the ${g.name} grape come from?`), land(g.land), wrongLands(g.land, origins, g.not, r).map(land), aboutGrape(g), r),
  );

  // druga imena sorti
  const syn: Make[] = G.flatMap((g) =>
    g.syn
      .filter((x) => !oldSyn.has(plain(x.n)))
      .map((x) => (r: Rnd) =>
        make(`sy:${g.name}:${x.n}`, l(`„${x.n}” (${land(x.land).hr}) drugo je ime za koju sortu?`, `“${x.n}” (${land(x.land).en}) is another name for which grape?`), same(g.name), G.filter((o) => o.name !== g.name && o.colour === g.colour && !o.syn.some((y) => y.n === x.n)).map((o) => same(o.name)), aboutGrape(g), r),
      ),
  );

  return { country, area: areaQ, grape: grapeQ, type: typeQ, colour, origin, syn };
}

/** Do `n` nasumičnih iz popisa (bez ponavljanja). */
function pickSome<T>(arr: T[], n: number, r: Rnd): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a.slice(0, n);
}
