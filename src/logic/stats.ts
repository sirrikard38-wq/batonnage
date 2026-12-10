import { Item, ITEMS, optionsFor, PRICES, WineType } from '../data/form';
import type { Review, Wine, SearchMode } from './types';

export type ItemStat = {
  key: string;
  n: number;
  isMulti: boolean;
  counts: { id: string; n: number }[];
  /** Medijan (ljestvice) ili najčešći odgovor; za višestruke: najčešći. */
  top: string | null;
  topIdx: number;
  /** Za višestruke odgovore: udio recenzija koje navode odgovor. */
  shares: { id: string; pct: number }[];
};

export function itemStat(item: Item, reviews: Review[], type: WineType): ItemStat {
  const vals: string[][] = [];
  for (const r of reviews) {
    const v = r.values[item.key];
    if (v && v.length) vals.push(v);
  }
  return statFromValues(item, vals, type);
}

/** Isto kao itemStat, ali iz već skupljenih odgovora (jedan prolaz kroz recenzije za sve stavke). */
function statFromValues(item: Item, vals: string[][], type: WineType): ItemStat {
  const base = optionsFor(item, type).map((o) => o.id);
  const extra: string[] = [];
  let n = 0;
  const counts = new Map<string, number>(base.map((id) => [id, 0]));
  vals.forEach((v) => {
    n++;
    v.forEach((id) => {
      if (!counts.has(id)) {
        counts.set(id, 0);
        extra.push(id);
      }
      counts.set(id, (counts.get(id) || 0) + 1);
    });
  });
  const list = [...base, ...extra].map((id) => ({ id, n: counts.get(id) || 0 }));
  if (!n) return { key: item.key, n: 0, isMulti: !!item.multi, counts: list, top: null, topIdx: -1, shares: [] };
  if (item.multi) {
    const shares = list.filter((c) => c.n > 0).sort((a, b) => b.n - a.n).map((c) => ({ id: c.id, pct: Math.round((c.n / n) * 100) }));
    return { key: item.key, n, isMulti: true, counts: list, top: shares[0]?.id ?? null, topIdx: base.indexOf(shares[0]?.id ?? ''), shares };
  }
  let idx = 0;
  if (item.ordinal) {
    const tot = list.reduce((a, c) => a + c.n, 0);
    let run = 0;
    for (let i = 0; i < list.length; i++) {
      run += list[i].n;
      if (run >= tot / 2) { idx = i; break; }
    }
  } else {
    list.forEach((c, i) => { if (c.n > list[idx].n) idx = i; });
  }
  return { key: item.key, n, isMulti: false, counts: list, top: list[idx].id, topIdx: idx, shares: [] };
}

function mode(values: (string | undefined)[]): string | null {
  const m = new Map<string, number>();
  values.forEach((v) => { if (v) m.set(v, (m.get(v) || 0) + 1); });
  let best: string | null = null;
  let bn = 0;
  m.forEach((n, k) => { if (n > bn) { best = k; bn = n; } });
  return best;
}

function median(nums: number[]): number | null {
  if (!nums.length) return null;
  const s = [...nums].sort((a, b) => a - b);
  const h = Math.floor(s.length / 2);
  return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2;
}

export type WineSummary = { n: number; years: number[]; price: string | null; alcohol: number | null; glass: string | null; boja: string | null };

export function wineSummary(reviews: Review[]): WineSummary {
  const priceIdx = reviews.map((r) => PRICES.findIndex((p) => p.id === r.price)).filter((i) => i >= 0);
  const pm = median(priceIdx);
  const years = Array.from(new Set(reviews.map((r) => r.year))).sort((a, b) => b - a);
  return {
    n: reviews.length,
    years,
    price: pm === null ? null : PRICES[Math.round(pm)].id,
    alcohol: median(reviews.map((r) => r.alcohol).filter((x) => x > 0)),
    glass: mode(reviews.map((r) => r.glass)),
    boja: mode(reviews.map((r) => (r.values.boja || [])[0]))
  };
}

/** Profil vina za tražilicu: za svaku stavku vrijednosti koje vino "ima". */
export function wineProfile(wine: Wine, reviews: Review[]): Record<string, string[]> {
  const out: Record<string, string[]> = { vrsta: [wine.type] };
  const s = wineSummary(reviews);
  if (s.price) out.cijena = [s.price];
  if (s.glass) out.casa = [s.glass];
  // odgovori po stavkama skupe se jednim prolazom kroz recenzije
  const byKey = new Map<string, string[][]>();
  for (const r of reviews) {
    for (const k in r.values) {
      const v = r.values[k];
      if (!v || !v.length) continue;
      const l = byKey.get(k);
      if (l) l.push(v);
      else byKey.set(k, [v]);
    }
  }
  ITEMS.forEach((item) => {
    if (item.onlyFor && !item.onlyFor.includes(wine.type)) return;
    const vs = byKey.get(item.key);
    if (!vs) return;
    const st = statFromValues(item, vs, wine.type);
    if (!st.n) return;
    if (item.multi) {
      const has = st.shares.filter((x) => x.pct >= 30).map((x) => x.id);
      out[item.key] = has.length ? has : st.shares.slice(0, 1).map((x) => x.id);
    } else if (st.top) out[item.key] = [st.top];
  });
  return out;
}

export function matches(profile: Record<string, string[]>, active: string[], vals: Record<string, string[]>, modes: Record<string, SearchMode>): boolean {
  return active.every((k) => {
    const chosen = vals[k] || [];
    if (!chosen.length) return true;
    const have = profile[k];
    if (!have || !have.length) return false;
    return (modes[k] || 'any') === 'all' ? chosen.every((x) => have.includes(x)) : chosen.some((x) => have.includes(x));
  });
}

/** Profil jednog vina za tražilicu – računa se tek kad zatreba i pamti za isti popis recenzija. */
const profileCache = new WeakMap<Map<string, Review[]>, Map<string, Record<string, string[]>>>();
export function profileOf(w: Wine, byWine: Map<string, Review[]>): Record<string, string[]> {
  let m = profileCache.get(byWine);
  if (!m) {
    m = new Map();
    profileCache.set(byWine, m);
  }
  let p = m.get(w.id);
  if (!p) {
    p = wineProfile(w, byWine.get(w.id) || []);
    m.set(w.id, p);
  }
  return p;
}
