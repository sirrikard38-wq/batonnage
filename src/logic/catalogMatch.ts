// Prepoznavanje vina s etikete: pročitani tekst usporedi se s nazivom i vinarijom svih vina u bazi.
// Vino se prihvati samo kad se na etiketi nađe većina riječi njegova naziva i vinarije (i bar dvije riječi).
import type { Wine } from './types';

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd');

// česte riječi koje ništa ne govore o kojem je vinu riječ
const STOP = new Set([
  'vino', 'vina', 'wine', 'wines', 'vin', 'vini', 'wein', 'red', 'white', 'rose', 'crno', 'bijelo', 'the', 'and', 'del', 'della', 'des', 'les', 'von', 'und',
  'brut', 'dry', 'suho', 'kvalitetno', 'vrhunsko', 'zgp', 'doc', 'docg', 'aoc', 'igp', 'igt', 'reserva', 'riserva', 'reserve', 'selection', 'cuvee', 'cl', 'ml'
]);

const words = (s: string) => norm(s).split(/[^a-z0-9]+/).filter((w) => w.length >= 3 && !STOP.has(w) && !/^\d+$/.test(w));

type Index = { byWord: Map<string, number[]>; tokens: string[][] };
const cache = new WeakMap<Wine[], Index>();

function indexOf(catalog: Wine[]): Index {
  let ix = cache.get(catalog);
  if (!ix) {
    const byWord = new Map<string, number[]>();
    const tokens = catalog.map((w, i) => {
      const t = [...new Set(words(`${w.name} ${w.producer}`))];
      t.forEach((x) => {
        const l = byWord.get(x);
        if (l) l.push(i);
        else byWord.set(x, [i]);
      });
      return t;
    });
    ix = { byWord, tokens };
    cache.set(catalog, ix);
  }
  return ix;
}

/** Vino iz baze kojem pripada pročitana etiketa, ili ništa ako nije jasno. */
export function matchCatalog(text: string, catalog: Wine[]): Wine | undefined {
  if (!text || !catalog.length) return undefined;
  const ix = indexOf(catalog);
  const seen = new Set(words(text));
  // težina riječi: što je rjeđa u bazi, to više govori (npr. ime vinarije više od „loire”)
  const idf = (w: string) => Math.log(catalog.length / (ix.byWord.get(w)?.length || 1));
  const hits = new Map<number, number>();
  seen.forEach((w) => {
    const l = ix.byWord.get(w);
    if (l && l.length <= 60) l.forEach((i) => hits.set(i, (hits.get(i) || 0) + 1));
  });
  let best: { i: number; score: number } | null = null;
  let second = 0;
  hits.forEach((n, i) => {
    const t = ix.tokens[i];
    if (n < 2 || t.length < 2) return;
    const all = t.reduce((a, w) => a + idf(w), 0);
    const got = t.filter((w) => seen.has(w));
    const score = got.reduce((a, w) => a + idf(w), 0) / all;
    // bar jedna rijetka riječ (najviše u 5 vina) mora biti na etiketi
    if (!got.some((w) => (ix.byWord.get(w)?.length || 0) <= 5)) return;
    if (!best || score > best.score) {
      if (best) second = Math.max(second, best.score);
      best = { i, score };
    } else second = Math.max(second, score);
  });
  const b = best as { i: number; score: number } | null;
  if (!b || b.score < 0.85 || b.score - second < 0.1) return undefined;
  return catalog[b.i];
}
