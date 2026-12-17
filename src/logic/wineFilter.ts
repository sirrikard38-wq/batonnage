// Tražilica vina po poljima: Naziv, Sorta, Vrsta, Vinarija, Berba, Postotak alkohola, Ocjena, Cijena.
// Vino se traži samo po poljima koja su ispunjena; sva ispunjena moraju odgovarati.
//  · tekst (naziv, vinarija, sorta): vino sadrži sve upisane riječi, bez obzira na velika slova i kvačice;
//  · vrsta: odabrana vrsta (ili, u starijem zapisu, početak njezina naziva: „cr” → crno, „roze” → rosé);
//  · berba: odabrana godina; alkohol: odabrani korak od 0,5 % (vinu odgovara najbliži: 13,2 % → 13,0);
//  · ocjena: od odabrane naviše; cijena: do odabranog iznosa.
import type { WineType } from '../data/form';
import { priceBounds, toEur } from './money';
import type { Review, Wine } from './types';

export const FIELD_KEYS = ['name', 'sort', 'type', 'producer', 'year', 'alc', 'rating', 'price'] as const;
export type FieldKey = (typeof FIELD_KEYS)[number];
export type WineFields = Record<FieldKey, string>;
export const EMPTY_FIELDS: WineFields = { name: '', sort: '', type: '', producer: '', year: '', alc: '', rating: '', price: '' };
/** Vrsta upisa po polju: tekst, cijeli broj (godina) ili decimalni broj. */
export const FIELD_KIND: Record<FieldKey, 'text' | 'int' | 'dec'> = { name: 'text', sort: 'text', type: 'text', producer: 'text', year: 'int', alc: 'dec', rating: 'dec', price: 'dec' };

/** Je li ijedno polje ispunjeno. */
export const hasFields = (f: WineFields) => FIELD_KEYS.some((k) => (f[k] || '').trim() !== '');
/** Polja iz spremljenog stanja: uvijek sva, uvijek tekst (stariji zapis ima samo upit za naziv). */
export function readFields(f: Partial<WineFields> | undefined | null, oldQuery = ''): WineFields {
  const out = { ...EMPTY_FIELDS };
  if (f) {
    for (const k of FIELD_KEYS) if (typeof f[k] === 'string') out[k] = f[k] as string;
  } else if (oldQuery) out.name = oldQuery;
  return out;
}

/** Mala slova, bez kvačica i naglasaka („Rosé” → „rose”, „Pošip” → „posip”). */
export function norm(s: string): string {
  return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
}
const words = (s: string) => norm(s.trim()).split(/\s+/).filter(Boolean);

// vrste vina: nazivi i riječi kojima ih ljudi upisuju (već bez kvačica)
const TYPE_WORDS: Record<WineType, string[]> = {
  bijelo: ['bijelo', 'bijela', 'bijeli', 'white'],
  rose: ['rose', 'roze', 'ruzicasto', 'ruzicasta'],
  crno: ['crno', 'crna', 'crni', 'crveno', 'crvena', 'red'],
  pjenusavo: ['pjenusavo', 'pjenusac', 'pjenusci', 'sparkling'],
  desertno: ['desertno', 'desertna', 'slatko', 'dessert']
};
/** Je li tekst oznaka vrste vina (bijelo, rose, crno, pjenusavo, desertno). */
export const isWineType = (s: string): s is WineType => Object.prototype.hasOwnProperty.call(TYPE_WORDS, s);
const FILLER = new Set(['vino', 'vina', 'wine', 'wines']);
/** Vrste vina koje odgovaraju upisanom („cr” → crno; „r” → rosé i crno (red); prazno → sve). */
export function typesFor(text: string): WineType[] {
  const ws = words(text).filter((w) => !FILLER.has(w));
  const all = Object.keys(TYPE_WORDS) as WineType[];
  if (!ws.length) return all;
  return all.filter((t) => ws.every((w) => TYPE_WORDS[t].some((a) => a.startsWith(w))));
}

type NumQ = { text: string; value: number; decimals: number };
/** Upisani broj („13”, „13,5”, „13.”): tekst s točkom, vrijednost i broj upisanih decimala; null ako nije broj. */
function numQ(s: string): NumQ | null {
  const t = s.trim().replace(',', '.').replace(/\.$/, '');
  if (!t || !/^\d*\.?\d+$/.test(t)) return null;
  const value = Number(t);
  if (!isFinite(value)) return null;
  const i = t.indexOf('.');
  return { text: t, value, decimals: i < 0 ? 0 : t.length - i - 1 };
}
// cijeli broj se čita kao početak („13” → 13,0–13,9; dok se piše „1” → i 11, 12, 13…), s decimalama točno na toliko decimala
const numMatch = (v: number, q: NumQ) => (q.decimals ? v.toFixed(q.decimals) === q.value.toFixed(q.decimals) : String(Math.floor(v + 1e-9)).startsWith(q.text));
// alkohol se bira u koracima od 0,5 %: vinu odgovara najbliži korak (13,2 % → 13,0; 13,3 % → 13,5)
const alcMatch = (v: number, q: NumQ) => (Number.isInteger(q.value * 2) ? Math.round(v * 2) / 2 === q.value : numMatch(v, q));

/** Upit složen iz polja jednom (ne za svako vino ispočetka). */
export type FieldQuery = {
  any: boolean;
  /** Nešto je upisano, a ne može se pročitati (npr. slova u ocjeni) ili ne postoji takva vrsta: ništa ne odgovara. */
  none: boolean;
  name: string[];
  sort: string[];
  producer: string[];
  types: Set<WineType> | null;
  year: string;
  alc: NumQ | null;
  rating: number | null;
  priceEur: number | null;
};
export function fieldQuery(f: WineFields): FieldQuery {
  const q: FieldQuery = { any: hasFields(f), none: false, name: words(f.name), sort: words(f.sort), producer: words(f.producer), types: null, year: '', alc: null, rating: null, priceEur: null };
  if (!q.any) return q;
  const type = f.type.trim();
  if (type) {
    const ts = isWineType(type) ? [type] : typesFor(type);
    q.types = new Set(ts);
    if (!ts.length) q.none = true;
  }
  const year = f.year.trim();
  if (year) {
    if (/^\d+$/.test(year)) q.year = year;
    else q.none = true;
  }
  const num = (s: string) => {
    if (!s.trim()) return null;
    const n = numQ(s);
    if (!n) q.none = true;
    return n;
  };
  q.alc = num(f.alc);
  const rating = num(f.rating);
  if (rating) q.rating = rating.value;
  const price = num(f.price);
  if (price) q.priceEur = toEur(price.value);
  return q;
}

/** Što tražilica treba znati osim samog vina: prosječne ocjene i analize po vinu (berba, alkohol i cijena iz analiza). */
export type FilterData = { ratings: Map<string, number>; byWine: Map<string, Review[]> };

const NONE: Review[] = [];
const textCache = new WeakMap<Wine, { name: string; sort: string; producer: string }>();
function texts(w: Wine) {
  let t = textCache.get(w);
  if (!t) {
    const name = norm(w.name);
    // vina iz baze često nemaju upisanu sortu ni vinariju – tada su u nazivu („Graševina 2020 premium”)
    t = { name, sort: w.sort ? norm(w.sort) : name, producer: w.producer ? norm(w.producer) : name };
    textCache.set(w, t);
  }
  return t;
}
const hasAll = (hay: string, ws: string[]) => {
  for (const w of ws) if (!hay.includes(w)) return false;
  return true;
};

/** Odgovara li vino svim ispunjenim poljima. */
export function matchesFields(w: Wine, q: FieldQuery, d: FilterData): boolean {
  if (!q.any) return true;
  if (q.none) return false;
  if (q.types && !q.types.has(w.type)) return false;
  if (q.name.length || q.sort.length || q.producer.length) {
    const t = texts(w);
    if (!hasAll(t.name, q.name) || !hasAll(t.sort, q.sort) || !hasAll(t.producer, q.producer)) return false;
  }
  if (q.rating !== null) {
    const r = d.ratings.get(w.id);
    if (typeof r !== 'number' || r < q.rating - 1e-9) return false;
  }
  if (!q.year && !q.alc && q.priceEur === null) return true;
  const revs = d.byWine.get(w.id) || NONE;
  if (q.year) {
    const y = q.year;
    if (!(w.year && String(w.year).startsWith(y)) && !revs.some((r) => r.year > 0 && String(r.year).startsWith(y))) return false;
  }
  if (q.alc) {
    const a = q.alc;
    if (!(typeof w.alc === 'number' && w.alc > 0 && alcMatch(w.alc, a)) && !revs.some((r) => r.alcohol > 0 && alcMatch(r.alcohol, a))) return false;
  }
  if (q.priceEur !== null) {
    // cijena je poznata iz analiza: točan iznos, ili raspon (on odgovara ako počinje ispod upisanog iznosa);
    // vino odgovara kad to vrijedi za barem polovicu analiza s cijenom – jedna jeftina kupnja ne čini vino jeftinim
    const max = q.priceEur + 1e-9;
    let priced = 0;
    let ok = 0;
    for (const r of revs) {
      if (typeof r.priceExact === 'number' && r.priceExact > 0) {
        priced++;
        if (r.priceExact <= max) ok++;
        continue;
      }
      const b = priceBounds(r.price);
      if (!b) continue;
      priced++;
      if ((b[0] ?? 0) < q.priceEur) ok++;
    }
    if (!priced || ok * 2 < priced) return false;
  }
  return true;
}

/** Podaci za novu analizu iz ispunjenih polja tražilice (vino koje nije nađeno dodaje se s onim što je već upisano). */
export function fieldsToNewWine(f: WineFields): { name?: string; sort?: string; producer?: string; type?: WineType; year?: string; alcohol?: string } {
  const out: { name?: string; sort?: string; producer?: string; type?: WineType; year?: string; alcohol?: string } = {};
  if (f.name.trim()) out.name = f.name.trim();
  if (f.sort.trim()) out.sort = f.sort.trim();
  if (f.producer.trim()) out.producer = f.producer.trim();
  if (f.type.trim()) {
    const ts = isWineType(f.type.trim()) ? [f.type.trim() as WineType] : typesFor(f.type);
    if (ts.length === 1) out.type = ts[0];
  }
  if (/^\d{4}$/.test(f.year.trim())) out.year = f.year.trim();
  const alc = numQ(f.alc);
  if (alc && alc.value > 0 && alc.value <= 25) out.alcohol = alc.text.replace('.', ',');
  return out;
}
