// Prijedlozi u tražilici vina:
//  · dovršavanje naziva i vinarije dok se piše (napisano + ponuđeni nastavak),
//  · približni nazivi kad se pogriješi u pisanju („Jesi li mislio…”),
//  · popisi mogućnosti za padajuće izbore: sorte i berbe koje se među vinima stvarno pojavljuju.
import { GRAPES } from './labelRead';
import type { Review, Wine } from './types';
import { norm } from './wineFilter';

/** Kandidat za dovršavanje: kako se piše, isto to bez kvačica i malim slovima, i koliko je „težak” (čest, analiziran). */
export type Cand = { label: string; n: string; weight: number };
export type SearchIndex = { names: Cand[]; producers: Cand[]; sorts: string[]; years: string[] };

const NONE: Review[] = [];
const tidy = (s: string) => norm(s).replace(/\s+/g, ' ').trim();
const byWeight = (a: Cand, b: Cand) => b.weight - a.weight || a.n.length - b.n.length || (a.n < b.n ? -1 : 1);

const indexCache = new WeakMap<Wine[], WeakMap<Map<string, Review[]>, SearchIndex>>();
/** Popisi za prijedloge, složeni jednom za zadani popis vina (i njihove analize). */
export function searchIndex(wines: Wine[], byWine: Map<string, Review[]>): SearchIndex {
  let per = indexCache.get(wines);
  if (!per) {
    per = new WeakMap();
    indexCache.set(wines, per);
  }
  const hit = per.get(byWine);
  if (hit) return hit;

  const names = new Map<string, Cand>();
  const producers = new Map<string, Cand>();
  const sorts = new Map<string, string>();
  const years = new Set<number>();
  const loose: string[] = [];
  const add = (m: Map<string, Cand>, text: string, weight: number) => {
    const label = text.replace(/\s+/g, ' ').trim();
    if (!label) return;
    const n = tidy(label);
    const c = m.get(n);
    if (c) c.weight += weight;
    else m.set(n, { label, n, weight });
  };
  for (const w of wines) {
    const revs = byWine.get(w.id) || NONE;
    // vina koja imaju analize nude se prva
    const weight = 1 + Math.min(40, revs.length);
    add(names, w.name, weight);
    add(producers, w.producer, weight);
    if (w.sort) {
      for (const part of w.sort.split(/[,;/]+/)) {
        const label = part.trim();
        if (label && !sorts.has(tidy(label))) sorts.set(tidy(label), label);
      }
    } else loose.push(tidy(w.name));
    if (w.year && w.year >= 1900 && w.year <= 2100) years.add(w.year);
    for (const r of revs) if (r.year >= 1900 && r.year <= 2100) years.add(r.year);
  }
  // vina iz baze nemaju upisanu sortu – tada je u nazivu („Graševina 2020 premium”)
  const big = '\n' + loose.join('\n') + '\n';
  for (const g of GRAPES) {
    const n = tidy(g);
    if (sorts.has(n)) continue;
    const at = big.indexOf(n);
    if (at < 0) continue;
    // cijela riječ (da „Grk” nije dio neke druge riječi)
    if (new RegExp('[^a-z0-9]' + n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '[^a-z0-9]').test(big)) sorts.set(n, g);
  }
  const out: SearchIndex = {
    names: [...names.values()].sort(byWeight),
    producers: [...producers.values()].sort(byWeight),
    sorts: [...sorts.values()].sort((a, b) => a.localeCompare(b, 'hr')),
    years: [...years].sort((a, b) => b - a).map(String)
  };
  per.set(byWine, out);
  return out;
}

/** Što polje nudi uz upisano: nastavak u samom polju (`ghost`), cijeli prijedlog (`best`), popis i je li približan. */
export type Suggest = { ghost: string; best: string | null; list: string[]; fuzzy: boolean };
export const NO_SUGGEST: Suggest = { ghost: '', best: null, list: [], fuzzy: false };

const isWordStart = (s: string, i: number) => i === 0 || !/[a-z0-9]/.test(s[i - 1]);

/**
 * Prijedlozi za upisano: prvo nazivi koji tako počinju, zatim oni u kojima tako počinje neka riječ, zatim ostali
 * koji to sadrže – svaki put češći prvi. Kad ništa ne sadrži upisano, nude se približni (pogreška u pisanju).
 */
export function suggest(cands: Cand[], typed: string, max = 6): Suggest {
  const raw = typed.replace(/^\s+/, '');
  const q = norm(raw).replace(/\s+/g, ' ');
  const core = q.trim();
  if (core.length < 2) return NO_SUGGEST;
  const pre: Cand[] = [];
  const word: Cand[] = [];
  const inner: Cand[] = [];
  let any = false;
  for (const c of cands) {
    const i = c.n.indexOf(core);
    if (i < 0) continue;
    any = true;
    if (c.n === core) continue;
    if (i === 0) {
      if (pre.length < max) pre.push(c);
    } else if (isWordStart(c.n, i)) {
      if (word.length < max) word.push(c);
    } else if (inner.length < max) inner.push(c);
  }
  if (!any) {
    if (core.length < 3) return NO_SUGGEST;
    const list = approx(cands, core, Math.min(4, max));
    return list.length ? { ghost: '', best: null, list, fuzzy: true } : NO_SUGGEST;
  }
  // nastavak u polju: najčešći naziv koji počinje točno ovako (i s razmakom na kraju, npr. „plavac ” → „mali”)
  const lead = pre.find((c) => c.n.startsWith(q) && c.n.length > q.length && c.label.length === c.n.length);
  const list: string[] = [];
  for (const c of [...pre, ...word, ...inner]) {
    if (list.length >= max) break;
    if (!list.includes(c.label)) list.push(c.label);
  }
  return { ghost: lead ? lead.label.slice(raw.length) : '', best: lead ? lead.label : null, list, fuzzy: false };
}

/** Razlika dvaju nizova u broju pogrešaka (krivo slovo, višak, manjak, zamijenjena susjedna slova); preko `max` vraća max + 1. */
export function typoDistance(a: string, b: string, max: number): number {
  const la = a.length;
  const lb = b.length;
  if (Math.abs(la - lb) > max) return max + 1;
  let prev2: number[] = [];
  let prev: number[] = Array.from({ length: lb + 1 }, (_, j) => j);
  for (let i = 1; i <= la; i++) {
    const cur: number[] = [i];
    let best = i;
    for (let j = 1; j <= lb; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, prev2[j - 2] + 1);
      cur.push(v);
      if (v < best) best = v;
    }
    if (best > max) return max + 1;
    prev2 = prev;
    prev = cur;
  }
  return prev[lb];
}

// riječi iz naziva (za približno traženje), s težinom – složene jednom po popisu kandidata
const wordCache = new WeakMap<Cand[], [string, number][]>();
function wordsOf(cands: Cand[]): [string, number][] {
  let ws = wordCache.get(cands);
  if (!ws) {
    const m = new Map<string, number>();
    for (const c of cands) for (const w of c.n.split(/[^a-z0-9]+/)) if (w.length >= 3) m.set(w, (m.get(w) || 0) + c.weight);
    ws = [...m.entries()];
    wordCache.set(cands, ws);
  }
  return ws;
}
const allowed = (len: number) => (len <= 4 ? 1 : len <= 8 ? 2 : 3);

/** Približni nazivi za upisano u kojem je pogreška: svaka riječ se zamijeni najbližom riječi iz naziva. */
function approx(cands: Cand[], core: string, max: number): string[] {
  const dict = wordsOf(cands);
  const tokens = core.split(' ').filter(Boolean);
  // za svaku upisanu riječ: ako njome počinje neka riječ iz naziva, ostaje kakva je; inače se uzmu riječi iz
  // naziva kojima je (cijelima ili njihovu početku) najbliža – samo one s najmanjom razlikom
  const options: string[][] = [];
  for (const tk of tokens) {
    if (tk.length < 3) {
      options.push([tk]);
      continue;
    }
    const lim = allowed(tk.length);
    const near: { w: string; d: number; weight: number }[] = [];
    let exact = false;
    for (const [w, weight] of dict) {
      if (w.length < tk.length - lim) continue;
      if (w.startsWith(tk)) {
        exact = true;
        break;
      }
      let d = typoDistance(tk, w, lim);
      // dok se još piše: usporedba s početkom riječi iste duljine („grasv” ↔ „grase|vina”)
      if (w.length > tk.length && tk.length >= 4) d = Math.min(d, typoDistance(tk, w.slice(0, tk.length), Math.max(1, lim - 1)) + 0.5);
      if (d <= lim) near.push({ w, d, weight });
    }
    if (exact) {
      options.push([tk]);
      continue;
    }
    if (!near.length) return [];
    near.sort((a, b) => a.d - b.d || b.weight - a.weight);
    options.push(near.filter((x) => x.d <= near[0].d).slice(0, 3).map((x) => x.w));
  }
  // nazivi koji sadrže po jednu od ponuđenih riječi za svaku upisanu (češći prvi; popis je već tako poredan)
  const out: string[] = [];
  for (let rank = 0; rank < 3 && out.length < max; rank++) {
    const want = options.map((o) => o[Math.min(rank, o.length - 1)]);
    for (const c of cands) {
      if (out.length >= max) break;
      if (out.includes(c.label)) continue;
      let ok = true;
      for (const w of want) {
        const i = c.n.indexOf(w);
        if (i < 0 || !isWordStart(c.n, i)) {
          ok = false;
          break;
        }
      }
      if (ok) out.push(c.label);
    }
  }
  return out;
}
