// PRIMJERI (privremeno): izmišljena vina i recenzije "drugih ljudi" da se vidi kako rade medijan i tražilica.
// Popis i uklanjanje: docs/PRIMJERI.md – za uklanjanje je dovoljno SHOW_DEMO = false.
import { ITEMS, Item, optionsFor, PRICES, WineType } from './form';
import { GLASSES } from './glasses';
import type { Review, Wine } from '../logic/types';

type Profile = Record<string, string | string[]>;
type DemoWine = Omit<Wine, 'createdAt' | 'demo'> & { n: number; years: number[]; alcohol: number; price: string; glass: string; seed: number; profile: Profile };

const DEMO: DemoWine[] = [
  { id: 'demo-grasevina', name: 'Graševina', producer: 'Vinarija Brijeg', sort: 'Graševina', region: 'Slavonija', type: 'bijelo', n: 31, years: [2023, 2022, 2021], alcohol: 12.5, price: 'p1', glass: 'tulipan', seed: 1, profile: { boja: 'slamnatozuta', bistroca: 'kristalno', jakostM: 'izrazen', arome: ['zelena_jabuka', 'bagrem', 'limun'], kompleksnost: 'kompleksno', grupe: ['vocne', 'cvjetne'], seceri: 'suho', svjezina: 'izrazena', struktura: 'srednje', razvoj: 'mlado', sazr: 'nekoliko', uskl: ['riba', 'bijelo_meso'], temp: 't8', suze: ['brojne'] } },
  { id: 'demo-posip', name: 'Pošip', producer: 'Otok Vina', sort: 'Pošip', region: 'Dalmacija', type: 'bijelo', n: 12, years: [2023, 2022], alcohol: 13.5, price: 'p2', glass: 'iso', seed: 2, profile: { boja: 'zlatnozuta', bistroca: 'sjajno', jakostM: 'vrlo', arome: ['breskva', 'limun', 'medit_bilje'], kompleksnost: 'kompleksno', grupe: ['vocne', 'biljne'], seceri: 'suho', svjezina: 'visoka', struktura: 'srednje', razvoj: 'mlado', sazr: 'uskoro', uskl: ['riba', 'skoljke'], temp: 't8', mineral: 'slankasto' } },
  { id: 'demo-malvazija', name: 'Malvazija', producer: 'Podrum Kamen', sort: 'Malvazija istarska', region: 'Istra', type: 'bijelo', n: 22, years: [2022, 2021, 2020], alcohol: 13, price: 'p2', glass: 'burgundija', seed: 3, profile: { boja: 'zlatnozuta', bistroca: 'kristalno', jakostM: 'izrazen', arome: ['kruska', 'breskva', 'bagrem'], kompleksnost: 'vrlo_kompleksno', grupe: ['vocne', 'cvjetne'], seceri: 'suho', svjezina: 'umjerena', struktura: 'puno', razvoj: 'spremno', sazr: 'nekoliko', uskl: ['riba', 'zreli_sirevi'], temp: 't10' } },
  { id: 'demo-rose', name: 'Rosé', producer: 'Vinarija Brijeg', sort: 'Frankovka', region: 'Slavonija', type: 'rose', n: 7, years: [2024, 2023], alcohol: 12, price: 'p0', glass: 'iso', seed: 4, profile: { boja: 'losos', bistroca: 'sjajno', jakostM: 'prilicno', arome: ['jagoda', 'tresnja', 'limun'], kompleksnost: 'jednostavno', grupe: ['vocne', 'cvjetne'], seceri: 'polusuho', svjezina: 'izrazena', struktura: 'lagana', tanini: 'blagi', razvoj: 'mlado', sazr: 'uskoro', uskl: ['riba', 'salate'], temp: 't8' } },
  { id: 'demo-plavac', name: 'Plavac mali', producer: 'Kuća Rt', sort: 'Plavac mali', region: 'Dalmacija', type: 'crno', n: 40, years: [2019, 2018, 2017], alcohol: 14.5, price: 'p3', glass: 'bordeaux', seed: 5, profile: { boja: 'granat', bistroca: 'bistro', jakostM: 'vrlo', arome: ['kupina', 'papar', 'vanilija'], kompleksnost: 'vrlo_kompleksno', grupe: ['vocne', 'zacinske', 'empireumatske'], seceri: 'suho', svjezina: 'umjerena', struktura: 'robusna', tanini: 'izrazeni', razvoj: 'zrelo', sazr: 'dugo', uskl: ['crveno_meso', 'zreli_sirevi'], temp: 't15', njega: ['bacva', 'dekantirati'] } },
  { id: 'demo-teran', name: 'Teran', producer: 'Crvena Zemlja', sort: 'Teran', region: 'Istra', type: 'crno', n: 15, years: [2020, 2019], alcohol: 12.5, price: 'p1', glass: 'burgundija', seed: 6, profile: { boja: 'ljubicasta', bistroca: 'bistro', jakostM: 'izrazen', arome: ['tresnja', 'kupina', 'papar'], kompleksnost: 'kompleksno', grupe: ['vocne', 'zacinske'], seceri: 'suho', svjezina: 'visoka', struktura: 'puno', tanini: 'prilicno', razvoj: 'spremno', sazr: 'nekoliko', uskl: ['crveno_meso', 'divljac'], temp: 't15' } },
  { id: 'demo-muskat', name: 'Muškat žuti', producer: 'Vinarija Brijeg', sort: 'Muškat žuti', region: 'Slavonija', type: 'desertno', n: 9, years: [2022, 2021], alcohol: 11.5, price: 'p1', glass: 'desertna', seed: 7, profile: { boja: 'zlatnozuta', bistroca: 'kristalno', jakostM: 'vrlo', arome: ['breskva', 'med', 'ruza'], kompleksnost: 'kompleksno', grupe: ['vocne', 'cvjetne'], seceri: 'poluslatko', svjezina: 'umjerena', struktura: 'srednje', tanini: 'blagi', razvoj: 'spremno', sazr: 'nekoliko', uskl: ['deserti', 'zreli_sirevi'], temp: 't10' } },
  { id: 'demo-pjenusac', name: 'Pjenušac Brut', producer: 'Podrum Kamen', sort: 'Chardonnay, Pinot crni', region: 'Plešivica', type: 'pjenusavo', n: 14, years: [2020, 2019], alcohol: 12, price: 'p2', glass: 'flauta', seed: 8, profile: { boja: 'slamnatozuta', bistroca: 'sjajno', pjena: 'ovratnik', jakostM: 'izrazen', arome: ['kruh', 'zelena_jabuka', 'brioche'], kompleksnost: 'kompleksno', grupe: ['empireumatske', 'vocne'], seceri: 'brut', svjezina: 'visoka', struktura: 'srednje', razvoj: 'spremno', sazr: 'nekoliko', uskl: ['skoljke', 'riba'], temp: 't6', njega: ['sur_lie', 'boca'] } }
];

function rng(seed: number) {
  let a = seed * 9301 + 49297;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickWeighted(r: () => number, weights: number[]): number {
  const sum = weights.reduce((a, b) => a + b, 0);
  let x = r() * sum;
  for (let i = 0; i < weights.length; i++) {
    x -= weights[i];
    if (x <= 0) return i;
  }
  return weights.length - 1;
}

function valueFor(item: Item, type: WineType, target: string | string[] | undefined, r: () => number): string[] {
  const opts = optionsFor(item, type).map((x) => x.id);
  // demo vina nemaju mana
  if (item.key === 'mane') return ['bez_mana'];
  if (item.multi) {
    const wanted = Array.isArray(target) ? target : [opts[Math.floor(r() * opts.length)], opts[Math.floor(r() * opts.length)]];
    const out = opts.filter((id) => {
      const j = wanted.indexOf(id);
      return r() < (j >= 0 ? 0.82 - 0.17 * j : Math.min(0.05, 0.3 / opts.length));
    });
    return out.length ? out : [wanted[0]];
  }
  const m = typeof target === 'string' && opts.includes(target) ? opts.indexOf(target) : Math.round((opts.length - 1) * 0.65);
  if (!item.ordinal) {
    const k = r() < 0.72 ? m : Math.max(0, Math.min(opts.length - 1, m + (r() < 0.5 ? -1 : 1)));
    return [opts[k]];
  }
  const W = [1, 0.42, 0.1, 0.03, 0.01];
  const weights = opts.map((_, i) => W[Math.min(4, Math.abs(i - m))] * (i < m ? 0.85 : 1));
  return [opts[pickWeighted(r, weights)]];
}

function build(): { wines: Wine[]; reviews: Review[] } {
  const wines: Wine[] = [];
  const reviews: Review[] = [];
  const now = Date.UTC(2026, 10, 30);
  const priceIds = PRICES.map((p) => p.id);
  const glassIds = GLASSES.map((g) => g.id);
  DEMO.forEach((d) => {
    wines.push({ id: d.id, name: d.name, producer: d.producer, sort: d.sort, region: d.region, type: d.type, demo: true, createdAt: now - 400 * 86400000 });
    const r = rng(d.seed);
    for (let k = 0; k < d.n; k++) {
      const values: Record<string, string[]> = {};
      ITEMS.forEach((item) => {
        if (item.onlyFor && !item.onlyFor.includes(d.type)) return;
        if (r() < 0.08) return;
        values[item.key] = valueFor(item, d.type, d.profile[item.key], r);
      });
      const yi = pickWeighted(r, d.years.map((_, i) => [0.55, 0.3, 0.15][i] ?? 0.1));
      const pi = priceIds.indexOf(d.price);
      const price = r() < 0.75 ? d.price : priceIds[Math.max(0, Math.min(priceIds.length - 1, pi + (r() < 0.5 ? -1 : 1)))];
      const glass = r() < 0.65 ? d.glass : glassIds[Math.floor(r() * glassIds.length)];
      const t = now - Math.floor(r() * 700) * 86400000;
      reviews.push({
        id: d.id + '-r' + k, wineId: d.id, mine: false, year: d.years[yi], alcohol: Math.round((d.alcohol + (r() - 0.5)) * 2) / 2,
        price, level: 3, glass, values, notes: '', public: true, createdAt: t, updatedAt: t,
        // izmišljena ocjena 0–5 oko „kakvoće” primjera (dvije decimale)
        rating: Math.round(Math.max(0, Math.min(5, 3.1 + (d.seed % 4) * 0.35 + (r() - 0.5) * 1.4)) * 100) / 100
      });
    }
  });
  return { wines, reviews };
}

const BUILT = build();
export const DEMO_WINES: Wine[] = BUILT.wines;
export const DEMO_REVIEWS: Review[] = BUILT.reviews;

/** Prikazuju li se primjeri u aplikaciji (Traži, Nova recenzija, stranica vina). Za uklanjanje: false. */
export const SHOW_DEMO = true;
