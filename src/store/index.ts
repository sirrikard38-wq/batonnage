import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { create } from 'zustand';
import { persist, PersistStorage, StorageValue } from 'zustand/middleware';
import { answersOf, type Lang, type Level, type WineType } from '../data/form';
import type { Place } from '../data/savjeti';
import { defaultGlass } from '../data/glasses';
import { DEMO_REVIEWS, DEMO_WINES, SHOW_DEMO } from '../data/seed';
import { Draft, GROUP_MAX, NEW_WINE, PlanGroup, Planned, Review, SearchState, Template, uid, Wine, WineInfo } from '../logic/types';
import { deleteAllPhotos, deletePhoto } from './photos';
import { useScan } from './scan';
import { cleanSaved } from './clean';
import { answeredCount, dayBefore } from '../logic/quiz';
import { CurrencyCode, setCurrency } from '../logic/money';
import { fieldsToNewWine, WineFields } from '../logic/wineFilter';
import type { AccentId } from '../theme';
import { cleanTextScale, DEFAULT_TEXT_SCALE, TextScale } from '../logic/textScale';
import { PodrumShape, randomShape, ShapeId } from '../logic/podrumShape';

export type QuizState = { day: string; /** redom po pitanjima; null = preskočeno, još bez odgovora */ answers: (number | null)[]; score: number; streak: number; lastDone: string | null; best: number; /** točni odgovori po danu (za tjedne bodove) */ daily?: Record<string, number> };

/**
 * „Moje analize” u Podrumu: upaljena sortiranja (redom paljenja: prvo je glavno), odabrane vrijednosti filtera po
 * skupinama i prekidači Javno / Privatno. Ne poništava se (ni nakon izbivanja ni nakon ponovnog pokretanja).
 */
export type PodrumView = { sorts: { k: string; desc: boolean }[]; sel: Record<string, string[]>; show: { pub: boolean; priv: boolean } };
export const initialPodrumView: PodrumView = { sorts: [], sel: {}, show: { pub: true, priv: true } };

/** „Planirano analizirati”: otvorena su sva vina (inače oznaka otvorene potkategorije, ili null = nijedna). */
export const ALL_PLANNED = 'sve';
/** Naziv potkategorije bez suvišnih razmaka; isti naziv = ista potkategorija, bez obzira na velika i mala slova. */
export const groupName = (s: string) => s.replace(/\s+/g, ' ').trim().slice(0, GROUP_MAX).trim();
export const sameName = (a: string, b: string) => groupName(a).toLocaleLowerCase('hr') === groupName(b).toLocaleLowerCase('hr');
/** Baza vina i planirana vina kojih u njoj nema (još se nije učitala ili je vino iz nje maknuto), da se i ona mogu otvoriti. */
export function withPlanned(catalog: Wine[], planned: Planned[]): Wine[] {
  const ids = new Set(catalog.map((w) => w.id));
  const lost = planned.filter((p) => !(SHOW_DEMO && p.wine.demo) && !ids.has(p.wine.id)).map((p) => p.wine);
  return lost.length ? [...catalog, ...lost] : catalog;
}

/**
 * Trajno spremanje koje ne usporava aplikaciju ni s jako puno recenzija:
 * - svaki dio stanja (recenzije, vina, nacrt, tražilica…) je pod svojim ključem i zapisuje se samo kad se promijeni
 *   (klik u recenziji ne prepisuje sve recenzije),
 * - zapisi se skupe i spreme ~0,4 s nakon zadnje promjene (i odmah kad se aplikacija zatvara),
 * - nikad ne ruši aplikaciju (npr. preglednik bez localStorage ili pun prostor).
 * Staro spremanje (sve u jednom ključu) se i dalje čita.
 */
function splitStorage<S>(): PersistStorage<S> {
  const saved = new Map<string, unknown>();
  // dio koji nije stao u spremište (npr. desetci tisuća recenzija u localStorage): ne pokušava se iznova dok ne postane manji
  const tooBig = new Map<string, number>();
  let pending: { name: string; value: StorageValue<S> } | null = null;
  let timer: ReturnType<typeof setTimeout> | null = null;
  const flush = async () => {
    if (timer) clearTimeout(timer);
    timer = null;
    const p = pending;
    pending = null;
    if (!p) return;
    const state = p.value.state as Record<string, unknown>;
    const keys = Object.keys(state);
    for (const k of keys) {
      const v = state[k];
      if (saved.has(k) && saved.get(k) === v) continue;
      saved.set(k, v); // i kad zapis ne uspije (pun prostor), ne pokušava se iznova pri svakom kliku
      const len = Array.isArray(v) ? v.length : -1;
      if (len >= 0 && len >= (tooBig.get(k) ?? Infinity)) continue;
      try {
        await AsyncStorage.setItem(`${p.name}:${k}`, JSON.stringify(v));
        tooBig.delete(k);
      } catch {
        if (len >= 0) tooBig.set(k, len);
      }
    }
    const meta = JSON.stringify({ split: 1, version: p.value.version, keys });
    if (saved.get('__meta') !== meta) {
      saved.set('__meta', meta);
      try { await AsyncStorage.setItem(p.name, meta); } catch { /* ništa */ }
    }
  };
  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('pagehide', () => { void flush(); });
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') void flush(); });
  }
  return {
    getItem: async (name) => {
      try {
        const raw = await AsyncStorage.getItem(name);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (parsed && parsed.split === 1) {
          const state: Record<string, unknown> = {};
          for (const k of parsed.keys as string[]) {
            const part = await AsyncStorage.getItem(`${name}:${k}`);
            if (part === null) continue;
            // (dio koji se ne da pročitati preskoči se – ostali spremljeni podaci ostaju)
            try {
              state[k] = JSON.parse(part);
            } catch {
              /* preskoči */
            }
          }
          return { state: state as S, version: parsed.version };
        }
        return parsed as StorageValue<S>; // staro spremanje: cijelo stanje u jednom ključu
      } catch {
        return null;
      }
    },
    setItem: (name, value) => {
      pending = { name, value };
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => { void flush(); }, 400);
    },
    removeItem: async (name) => {
      saved.clear();
      try {
        const keys = (await AsyncStorage.getAllKeys()).filter((k) => k === name || k.startsWith(name + ':'));
        await AsyncStorage.multiRemove(keys);
      } catch { /* ništa */ }
    }
  };
}

/**
 * Baza vina: sažeti zapis [barkod, naziv, proizvođač, vrsta, zemlja, slika, berba?, alkohol?, sorta?, podrijetlo?, izvor?] u datoteci
 * data/wines.json uz aplikaciju. Slika je dio adrese na images.openfoodfacts.org (…/images/products/<slika>.400.jpg, mala .200.jpg).
 * Hrvatska vina iz drugih izvora (scripts/hr) umjesto barkoda imaju šifru koja počinje slovom „h”.
 */
type CatalogRow = [string, string, string, string, string, string, number?, number?, string?, string?, string?];
const TYPES: Record<string, WineType> = { b: 'bijelo', r: 'rose', c: 'crno', p: 'pjenusavo', d: 'desertno' };
async function fetchCatalog(): Promise<Wine[]> {
  let base = './';
  if (typeof document !== 'undefined') {
    const script = document.querySelector('script[src*="/_expo/"]') as HTMLScriptElement | null;
    if (script) base = script.src.slice(0, script.src.indexOf('/_expo/')) + '/';
  }
  const r = await fetch(base + 'data/wines.json');
  if (!r.ok) throw new Error('catalog ' + r.status);
  const rows = (await r.json()) as CatalogRow[];
  const IMG = 'https://images.openfoodfacts.org/images/products/';
  return rows.map(([code, name, producer, t, country, img, year, alc, sort, region, from]) => ({
    id: from ? 'hr-' + code.slice(1) : 'off-' + code,
    code,
    name,
    producer,
    sort: sort || '',
    region: region || country,
    country,
    type: TYPES[t] || 'crno',
    createdAt: 0,
    src: from ? ('hr' as const) : ('off' as const),
    from: from || undefined,
    img: img ? IMG + img + '.400.jpg' : undefined,
    thumb: img ? IMG + img + '.200.jpg' : undefined,
    year: year || undefined,
    alc: alc || undefined
  }));
}

export const emptyDraft = (pub = true): Draft => ({
  wineId: null, type: 'bijelo', year: '', alcohol: '', price: '', priceExact: '', level: 2, glass: null, photo: null, values: {}, notes: '', public: pub
});

/**
 * Je li analiza „započeta”: ima vino i barem nešto upisano ili odabrano (odgovor, bilješka, slika, cijena,
 * ocjena, podatak o novom vinu). Samo otvoreno pa zatvoreno vino nije započeta analiza.
 */
export function draftStarted(d: Draft): boolean {
  if (!d.wineId) return false;
  if (Object.keys(d.values).some((k) => (d.values[k] || []).length > 0)) return true;
  if (d.notes.trim() || d.photo || d.price || d.priceExact || typeof d.rating === 'number') return true;
  return !!d.info && Object.values(d.info).some((v) => String(v || '').trim());
}

/** Oznaka započete analize (stariji spremljeni nacrt je još nema). */
export const draftKey = (d: Draft) => d.id || 'current';

export type MissingKey = 'year' | 'alcohol' | 'price' | 'wine' | 'name' | 'producer' | 'sort' | 'region' | 'type';
export type SaveResult = { ok: true; id: string; wineId: string } | { ok: false; missing: MissingKey[] };

/** Podaci o vinu za novo vino: svi su obavezni. */
export const INFO_KEYS = ['name', 'producer', 'sort', 'region', 'type'] as const;

/** Podaci upisani u analizi (i stari zapis sorte s etikete). */
export function draftInfo(d: Draft): WineInfo {
  return { ...(d.sort ? { sort: d.sort } : null), ...(d.info || {}) };
}

export function validateDraft(d: Draft): SaveResult | null {
  const missing: MissingKey[] = [];
  if (!d.wineId) missing.push('wine');
  if (d.wineId === NEW_WINE) {
    const info = draftInfo(d);
    INFO_KEYS.forEach((k) => {
      if (!String(info[k] || '').trim()) missing.push(k);
    });
  }
  const y = parseInt(d.year, 10);
  if (!(y >= 1900 && y <= 2100)) missing.push('year');
  const a = parseFloat(d.alcohol.replace(',', '.'));
  if (!(a >= 3 && a <= 25)) missing.push('alcohol');
  if (!d.price) missing.push('price');
  return missing.length ? { ok: false, missing } : null;
}

export function draftFromReview(r: Review, type: WineType): Draft {
  return {
    wineId: r.wineId, type, year: String(r.year), alcohol: String(r.alcohol).replace('.', ','), price: r.price, priceExact: r.priceExact ? String(r.priceExact).replace('.', ',') : '', level: r.level,
    glass: r.glass || null, photo: r.photo || null, values: JSON.parse(JSON.stringify(r.values)), notes: r.notes, public: r.public, rating: r.rating ?? null
  };
}

function toReview(d: Draft, base?: Review): Review {
  const now = Date.now();
  return {
    id: base?.id || uid(), wineId: d.wineId as string, mine: true, year: parseInt(d.year, 10),
    alcohol: parseFloat(d.alcohol.replace(',', '.')), price: d.price, priceExact: d.priceExact ? parseFloat(d.priceExact.replace(',', '.')) : undefined, level: d.level, glass: d.glass || undefined, photo: d.photo || undefined,
    values: answersOf(draftInfo(d).type || d.type, d.values), notes: d.notes.trim(), public: d.public, rating: typeof d.rating === 'number' ? Math.round(d.rating * 100) / 100 : undefined, createdAt: base?.createdAt || now, updatedAt: now
  };
}

export const BUILTIN_TEMPLATES: Template[] = [
  { id: 'tpl-ljeto', name: 'Svježe ljetno bijelo|Fresh summer white', builtin: true, active: ['vrsta', 'svjezina', 'seceri'], vals: { vrsta: ['bijelo'], svjezina: ['izrazena', 'visoka'], seceri: ['suho'] }, modes: {} },
  { id: 'tpl-lezanje', name: 'Za odležavanje|For ageing', builtin: true, active: ['struktura', 'sazr'], vals: { struktura: ['puno', 'robusna'], sazr: ['nekoliko', 'dugo'] }, modes: {} },
  { id: 'tpl-riba', name: 'Uz ribu|With fish', builtin: true, active: ['uskl'], vals: { uskl: ['riba'] }, modes: {} },
  { id: 'tpl-20', name: 'Do 20 €|Under €20', builtin: true, active: ['cijena'], vals: { cijena: ['p0', 'p1'] }, modes: {} },
  { id: 'tpl-desert', name: 'Slatko uz desert|Sweet with dessert', builtin: true, active: ['seceri'], vals: { seceri: ['poluslatko', 'slatko'] }, modes: {} },
  { id: 'tpl-mineral', name: 'Mineralno bijelo|Mineral white', builtin: true, active: ['vrsta', 'mineral'], vals: { vrsta: ['bijelo'], mineral: ['mineralno', 'slankasto', 'izrazito'] }, modes: {} },
  { id: 'tpl-meso', name: 'Uz crveno meso|With red meat', builtin: true, active: ['uskl'], vals: { uskl: ['crveno_meso'] }, modes: {} },
  { id: 'tpl-divljac', name: 'Uz divljač|With game', builtin: true, active: ['uskl'], vals: { uskl: ['divljac'] }, modes: {} },
  { id: 'tpl-sir', name: 'Uz sireve|With cheese', builtin: true, active: ['uskl'], vals: { uskl: ['zreli_sirevi'] }, modes: {} },
  { id: 'tpl-skoljke', name: 'Uz školjke|With shellfish', builtin: true, active: ['uskl'], vals: { uskl: ['skoljke'] }, modes: {} },
  { id: 'tpl-lagano-crno', name: 'Lagano crno|Light red', builtin: true, active: ['vrsta', 'struktura', 'tanini'], vals: { vrsta: ['crno'], struktura: ['lagana', 'srednje'], tanini: ['blagi', 'malo'] }, modes: {} },
  { id: 'tpl-snazno-crno', name: 'Snažno crno|Bold red', builtin: true, active: ['vrsta', 'struktura', 'tanini'], vals: { vrsta: ['crno'], struktura: ['puno', 'robusna'], tanini: ['prilicno', 'izrazeni'] }, modes: {} },
  { id: 'tpl-bacva', name: 'Iz bačve|Oak-aged', builtin: true, active: ['drvo'], vals: { drvo: ['srednje', 'jako'] }, modes: {} },
  { id: 'tpl-bez-drva', name: 'Bez drva, svježe|Unoaked and fresh', builtin: true, active: ['drvo', 'svjezina'], vals: { drvo: ['bez'], svjezina: ['izrazena', 'visoka'] }, modes: {} },
  { id: 'tpl-rose', name: 'Rosé za terasu|Rosé for the terrace', builtin: true, active: ['vrsta', 'svjezina'], vals: { vrsta: ['rose'], svjezina: ['izrazena', 'visoka'] }, modes: {} },
  { id: 'tpl-aperitiv', name: 'Pjenušac za aperitiv|Sparkling aperitif', builtin: true, active: ['vrsta', 'seceri'], vals: { vrsta: ['pjenusavo'], seceri: ['pas_dose', 'extra_brut', 'brut'] }, modes: {} },
  { id: 'tpl-spremno', name: 'Spremno za piti|Ready to drink', builtin: true, active: ['razvoj'], vals: { razvoj: ['spremno', 'zrelo'] }, modes: {} },
  { id: 'tpl-kompleksno', name: 'Kompleksno|Complex', builtin: true, active: ['kompleksnost'], vals: { kompleksnost: ['kompleksno', 'vrlo_kompleksno'] }, modes: {} },
  { id: 'tpl-aromaticno', name: 'Jako aromatično|Very aromatic', builtin: true, active: ['jakostM'], vals: { jakostM: ['izrazen', 'vrlo'] }, modes: {} },
  { id: 'tpl-omjer', name: 'Izvrstan omjer cijene i kvalitete|Great value', builtin: true, active: ['omjer'], vals: { omjer: ['izvrstan'] }, modes: {} }
];

type AppState = {
  lang: Lang;
  defaultPublic: boolean;
  myWines: Wine[];
  myReviews: Review[];
  draft: Draft;
  /** Ostale započete analize (uz `draft` – onu koja je otvorena ili zadnja otvarana). Ništa se ne gubi kad se počne druga. */
  drafts: Draft[];
  search: SearchState;
  myTemplates: Template[];
  /** Slika etikete iz Skeniraj koja čeka da se odabere vino. */
  scanPhoto: string | null;
  /** Za koje je vino skenirana etiketa (prepoznato s etikete); null = za vino koje se odabere sljedeće. */
  scanFor: string | null;
  setScanPhoto: (id: string | null, forWine?: string | null) => void;
  /** Je li vino otvoreno na kartici Recenzija (ne pamti se – aplikacija kreće od popisa vina). */
  reviewOpen: boolean;
  /** Baza vina (učitava se iz datoteke uz aplikaciju, ne sprema se u uređaj). */
  catalog: Wine[];
  catalogState: 'idle' | 'loading' | 'ready' | 'error';
  loadCatalog: () => void;
  /** Broji svako otvaranje vina za recenziju (ne sprema se) – stranica tada kreće od vrha. */
  openSeq: number;
  setReviewOpen: (v: boolean) => void;
  setLang: (l: Lang) => void;
  setDefaultPublic: (p: boolean) => void;
  addWine: (w: Omit<Wine, 'id' | 'createdAt'>) => string;
  /** inline = analiza se otvara na kartici Analiza; inače kao zaseban ekran (natrag vraća odakle se došlo). */
  startReview: (wineId: string, photo?: string | null, inline?: boolean) => void;
  /** Nova analiza vina kojeg još nema u popisu (podaci o vinu upisuju se u samoj analizi). */
  /** Nova analiza vina kojeg nema u popisu; `from` je naziv ili polja tražilice (upisano se prenosi u analizu). */
  startNewReview: (photo?: string | null, from?: string | WineFields, inline?: boolean) => void;
  /** Analiza novog vina se poveže s vinom iz baze (npr. prepoznatim s etikete). */
  linkDraftWine: (wineId: string) => void;
  setDraft: (patch: Partial<Draft>) => void;
  resetDraft: () => void;
  /** Nastavi započetu analizu iz popisa (ona koja je bila otvorena ostaje sačuvana). */
  resumeDraft: (id: string, inline?: boolean) => void;
  /** Obriši započetu analizu; vraća je, da se brisanje može poništiti (slika se briše tek s `dropDraftPhoto`). */
  deleteDraft: (id: string) => Draft | null;
  /** Vrati obrisanu započetu analizu u popis – na mjesto `at` među započetima (0 = prva), tamo gdje je bila. */
  restoreDraft: (d: Draft, at?: number) => void;
  /** Brisanje je konačno: makni i sliku obrisane analize (ako je nitko drugi ne koristi). */
  dropDraftPhoto: (d: Draft) => void;
  saveDraft: () => SaveResult;
  saveReview: (id: string, d: Draft) => SaveResult;
  deleteReview: (id: string) => void;
  /** Analiza se u bilo kojem trenutku prebaci u javnu ili privatnu. */
  setReviewPublic: (id: string, pub: boolean) => void;
  /** Valuta prikaza cijena (spremljeno je u eurima). */
  currency: CurrencyCode;
  setCurrencyCode: (c: CurrencyCode) => void;
  /** Dnevni kviz: odgovori za danas, rezultat i niz dana zaredom. */
  quiz: QuizState;
  /** Ukupno vrijeme (s) provedeno u akademiji – lekcije i dnevni kviz. */
  studySeconds: number;
  addStudy: (seconds: number) => void;
  answerQuiz: (day: string, i: number, choice: number, correct: boolean, total: number) => void;
  /** Izgled ikone aplikacije: boja vina (bira se u Postavkama). */
  appIcon: WineType;
  setAppIcon: (t: WineType) => void;
  /** Žive pozadine prate nagib mobitela: null = nije birano (iPhone tada ne pita), true/false = izbor u postavkama. */
  tiltPref: boolean | null;
  setTiltPref: (on: boolean) => void;
  /** Prozirni okviri (samo obrub i tekst preko žive pozadine) – jedna postavka za sve kartice; zadano uključeno. */
  traziPlain: boolean;
  setTraziPlain: (on: boolean) => void;
  /** Boja obruba elemenata (odgovori, polja, okviri): bijeli ili crni – bira se u postavkama. */
  outline: 'white' | 'black';
  setOutline: (o: 'white' | 'black') => void;
  /** Boja teme: naglasna boja aplikacije, nazvana po vrsti vina (zadano bijelo = zlatna). */
  accent: AccentId;
  /** Nijansa unutar vrste (ACCENT_HUES); null = osnovna boja vrste. Nova vrsta kreće od svoje osnovne boje. */
  accentHue: string | null;
  setAccent: (a: AccentId) => void;
  setAccentHue: (h: string | null) => void;
  /** Pjenušavo: mjehurići u odabranim ispunama, uz bilo koju boju teme (zadano ugašeno). */
  sparkling: boolean;
  setSparkling: (on: boolean) => void;
  /** Veličina slova: povećanje u % (0, 5, 10, 15, 20; zadano 10). Sprema se i NE poništava pri novom pokretanju. */
  textScale: TextScale;
  setTextScale: (p: TextScale) => void;
  /** Savjeti: pri prvom dolasku na zaslon i nakon 20–40 s bez dodira nešto zasvijetli uz kratku rečenicu (zadano upaljeno). */
  hints: boolean;
  setHints: (on: boolean) => void;
  /** Zasloni na kojima je prvi savjet već viđen. */
  hintsSeen: Place[];
  seeHint: (p: Place) => void;
  /** Vinska akademija se samo prvi put otvori na „Vodiču”, poslije na prvoj lekciji. */
  guideSeen: boolean;
  seeGuide: () => void;
  /** Sortiranje, filteri i prekidači Javno / Privatno u „Moje analize” (Podrum). */
  podrumView: PodrumView;
  setPodrumView: (patch: Partial<PodrumView>) => void;
  /** Podrum, „Planirano analizirati”: spremljena vina (najnovija prva) i korisnikove potkategorije. */
  planned: Planned[];
  planGroups: PlanGroup[];
  /** Što je od toga otvoreno: sva vina, jedna potkategorija ili ništa (ne sprema se). */
  planOpen: string | null;
  setPlanOpen: (id: string | null) => void;
  /** Spremi vino, ili već spremljeno premjesti u drugu potkategoriju. */
  planWine: (wine: Wine, group: string | null) => void;
  unplanWine: (id: string) => void;
  /** Nova potkategorija; ako s tim nazivom već postoji, vrati nju. */
  addPlanGroup: (name: string) => string;
  renamePlanGroup: (id: string, name: string) => void;
  /** Potkategorije više nema, a njezina vina ostaju spremljena. */
  deletePlanGroup: (id: string) => void;
  /** Oblik gumba za kviz u Podrumu: jedan od pet oblika ili „Nasumično” (zadano). */
  podrumShape: PodrumShape;
  setPodrumShape: (s: ShapeId) => void;
  /** Oblik za „Nasumično”: nasumičan pri svakom ulasku u aplikaciju (ne sprema se). */
  blindShape: ShapeId;
  /** Dodir na „Nasumično”: odmah drugi oblik (različit od onoga koji se vidi). */
  blindTasting: () => void;
  setSearch: (patch: Partial<SearchState>) => void;
  /** Isprazni tražilicu: polja, predloške i kriterije. */
  resetSearch: () => void;
  saveTemplate: () => void;
  deleteTemplate: (id: string) => void;
  resetAll: () => void;
};

// tražilica kreće bez predloška i bez kriterija; poslije pamti zadnji odabir
const initialSearch: SearchState = { q: '', active: [], vals: {}, modes: {}, tpl: null, tpls: [] };

/** Uključeni predlošci (i stari zapis s jednim predloškom). */
export const activeTemplates = (s: SearchState): string[] => s.tpls ?? (s.tpl ? [s.tpl] : []);

/**
 * Više uključenih predložaka: kriteriji se spoje (vino mora zadovoljiti sve), a kad dva predloška
 * diraju isti kriterij, vrijedi bilo koji od njihovih odgovora.
 */
export function combineTemplates(ids: string[], all: Template[]): Pick<SearchState, 'active' | 'vals' | 'modes'> {
  const active: string[] = [];
  const vals: Record<string, string[]> = {};
  const modes: SearchState['modes'] = {};
  ids.forEach((id) => {
    const tp = all.find((x) => x.id === id);
    if (!tp) return;
    tp.active.forEach((k) => {
      if (!active.includes(k)) active.push(k);
      vals[k] = [...new Set([...(vals[k] || []), ...(tp.vals[k] || [])])];
      if (tp.modes[k]) modes[k] = tp.modes[k];
    });
  });
  return { active, vals, modes };
}
const OLD_DEFAULT_SEARCH = JSON.stringify({ active: ['svjezina', 'seceri', 'arome'], vals: { svjezina: ['izrazena', 'visoka'], seceri: ['suho'] } });

/** Grupe aroma Primarne/Sekundarne/Tercijarne su ukinute – maknemo ih iz spremljenih podataka. */
const OLD_GROUPS = ['primarne', 'sekundarne', 'tercijarne'];
function migrateGroups(state: unknown): unknown {
  const s = state as Partial<AppState> | undefined;
  if (!s) return state;
  const clean = (v?: Record<string, string[]>) => (v && v.grupe ? { ...v, grupe: v.grupe.filter((x) => !OLD_GROUPS.includes(x)) } : v);
  return {
    ...s,
    myReviews: (s.myReviews || []).map((r) => ({ ...r, values: clean(r.values) || {} })),
    draft: s.draft ? { ...s.draft, values: clean(s.draft.values) || {} } : s.draft,
    search: s.search ? { ...s.search, vals: clean(s.search.vals) || {} } : s.search,
    myTemplates: (s.myTemplates || []).map((t) => ({ ...t, vals: clean(t.vals) || {} }))
  };
}

/** Stara zadana pretraga (Svježina, Šećeri, Arome) zamijeni se praznom – kreće se bez predloška. */
function migrateSearch(state: unknown): unknown {
  const s = state as Partial<AppState> | undefined;
  if (!s || !s.search) return state;
  const same = JSON.stringify({ active: s.search.active, vals: s.search.vals }) === OLD_DEFAULT_SEARCH && !s.search.tpl;
  return same ? { ...s, search: { ...initialSearch, q: s.search.q || '' } } : state;
}

/** Obrazac usklađen s HSK karticom i knjigom: stari ID-jevi odgovora prevode se u nove. */
const RENAMED: Record<string, Record<string, string>> = {
  grupe: { mlijecne: 'zivotinjske', pekarske: 'empireumatske', drvenaste: 'zacinske', zemljane: 'biljne', przene: 'empireumatske' },
  kakvocaM: { prilicno_fina: 'fina' },
  kakvocaO: { jednostavna: 'osrednja', prilicno_fina: 'fina' },
  refleksije: { zelenkaste: 'zelene', sivozelene: 'zelene', slamnate: 'svjetloslamnate', zlatne: 'staro_zlato', zelenozlatne: 'topaz', blago_ruzicaste: 'blagoruzicaste', zivahno_ruzicaste: 'zivahnoruzicaste' }
};
function renameVals(v?: Record<string, string[]>): Record<string, string[]> | undefined {
  if (!v) return v;
  const out: Record<string, string[]> = { ...v };
  Object.keys(RENAMED).forEach((k) => {
    if (out[k]) out[k] = Array.from(new Set(out[k].map((x) => RENAMED[k][x] || x)));
  });
  return out;
}
function migrateIds(state: unknown): unknown {
  const s = state as Partial<AppState> | undefined;
  if (!s) return state;
  return {
    ...s,
    myReviews: (s.myReviews || []).map((r) => ({ ...r, values: renameVals(r.values) || {} })),
    draft: s.draft ? { ...s.draft, values: renameVals(s.draft.values) || {} } : s.draft,
    search: s.search ? { ...s.search, vals: renameVals(s.search.vals) || {} } : s.search,
    myTemplates: (s.myTemplates || []).map((t) => ({ ...t, vals: renameVals(t.vals) || {} }))
  };
}

/**
 * Izmišljena (primjer) vina i recenzije su uklonjeni. Ako je korisnik pisao recenziju za takvo vino,
 * vino se prepiše u njegova vina, da njegova recenzija ostane.
 */
function migrateDemo(state: unknown): unknown {
  const s = state as Partial<AppState> | undefined;
  if (!s) return state;
  const mine = s.myWines || [];
  const used = new Set([...(s.myReviews || []).map((r) => r.wineId), s.draft?.wineId].filter(Boolean) as string[]);
  const add = DEMO_WINES.filter((w) => used.has(w.id) && !mine.some((m) => m.id === w.id)).map((w) => ({ ...w, demo: false }));
  return add.length ? { ...s, myWines: [...mine, ...add] } : state;
}

/** Vino iz baze (ili primjer) se pri spremanju recenzije prepiše u vlastita vina (ostaje dostupno i bez mreže). */
function keepWine(mine: Wine[], catalog: Wine[], id: string): Wine[] {
  if (mine.some((w) => w.id === id)) return mine;
  // i vino-primjer: korisnikova recenzija mora ostati i kad se primjeri uklone (docs/PRIMJERI.md)
  const demo = DEMO_WINES.find((x) => x.id === id);
  const w = catalog.find((x) => x.id === id) || (demo ? { ...demo, demo: false } : undefined);
  return w ? [w, ...mine] : mine;
}

/** Sorta pročitana s etikete upiše se vinu koje je još nema. */
/** Podaci upisani u analizi popune samo ono što vinu nedostaje (postojeći podaci se ne mijenjaju). */
function withInfo(mine: Wine[], id: string, info: WineInfo): Wine[] {
  const keys = (['name', 'producer', 'sort', 'region'] as const).filter((k) => String(info[k] || '').trim());
  if (!keys.length) return mine;
  return mine.map((w) => {
    if (w.id !== id) return w;
    const patch: Partial<Wine> = {};
    keys.forEach((k) => {
      if (!w[k]) patch[k] = String(info[k]).trim();
    });
    return Object.keys(patch).length ? { ...w, ...patch } : w;
  });
}

/** Je li slika već uz neku spremljenu recenziju ili uz nacrt. */
function photoInUse(id: string, s: { myReviews: Review[]; draft: Draft; drafts?: Draft[] }): boolean {
  return s.draft.photo === id || (s.drafts || []).some((d) => d.photo === id) || s.myReviews.some((r) => r.photo === id);
}

/**
 * Trenutna analiza odlazi u pričuvu kad se počne ili nastavi druga: ako je započeta, sačuva se na vrhu popisa;
 * ako u njoj nema ničega, samo se odbaci (i njena neiskorištena slika, osim ako je to slika `keep`).
 */
function parked(s: { draft: Draft; drafts: Draft[]; myReviews: Review[] }, keep?: string | null): Draft[] {
  const d = s.draft;
  if (draftStarted(d)) return [{ ...d, id: d.id || uid() }, ...s.drafts];
  if (d.photo && d.photo !== keep && !s.drafts.some((x) => x.photo === d.photo) && !s.myReviews.some((r) => r.photo === d.photo)) deletePhoto(d.photo);
  return s.drafts;
}

export const useApp = create<AppState>()(
  persist(
    (set, get) => ({
      lang: 'hr',
      defaultPublic: true,
      myWines: [],
      myReviews: [],
      draft: emptyDraft(),
      drafts: [],
      search: initialSearch,
      myTemplates: [],
      scanPhoto: null,
      scanFor: null,
      reviewOpen: false,
      openSeq: 0,
      catalog: [],
      catalogState: 'idle',
      loadCatalog: () => {
        if (get().catalogState === 'loading' || get().catalogState === 'ready') return;
        set({ catalogState: 'loading' });
        fetchCatalog().then(
          (catalog) => set({ catalog: withPlanned(catalog, get().planned), catalogState: 'ready' }),
          () => set({ catalogState: 'error' })
        );
      },
      setReviewOpen: (reviewOpen) => set({ reviewOpen }),
      setScanPhoto: (id, forWine = null) => {
        const old = get().scanPhoto;
        if (old && old !== id && !photoInUse(old, get())) deletePhoto(old);
        set({ scanPhoto: id, scanFor: id ? forWine : null });
      },
      setLang: (lang) => set({ lang }),
      setDefaultPublic: (defaultPublic) => set({ defaultPublic }),
      addWine: (w) => {
        const id = uid();
        set({ myWines: [...get().myWines, { ...w, id, createdAt: Date.now() }] });
        return id;
      },
      startReview: (wineId, photo, inline = true) => {
        const wine = allWines(get().myWines, get().catalog).find((w) => w.id === wineId);
        const d = get().draft;
        let drafts = get().drafts;
        let base: Draft;
        if (d.wineId === wineId) base = d;
        else {
          // druga analiza: ona koja je bila otvorena ostaje sačuvana; ako za ovo vino već postoji započeta, nastavlja se
          const waiting = drafts.find((x) => x.wineId === wineId);
          drafts = parked(get(), photo).filter((x) => x !== waiting);
          // nova recenzija: čaša predodređena za vrstu vina odmah je odabrana
          // podaci iz baze vina (berba iz naziva, alkohol) upišu se sami; korisnik ih može promijeniti
          const known = { year: wine?.year ? String(wine.year) : '', alcohol: wine?.alc ? String(wine.alc).replace('.', ',') : '' };
          base = waiting || { ...emptyDraft(get().defaultPublic), id: uid(), level: d.level, glass: defaultGlass(wine?.type).id, ...known };
        }
        const next: Draft = { ...base, wineId, type: wine?.type || 'bijelo' };
        if (photo) {
          // slika iz Skeniraj ide u recenziju; stara neiskorištena slika te analize se briše
          if (base.photo && base.photo !== photo && !drafts.some((x) => x.photo === base.photo) && !get().myReviews.some((r) => r.photo === base.photo)) deletePhoto(base.photo);
          next.photo = photo;
        }
        set({ draft: next, drafts, reviewOpen: inline, openSeq: get().openSeq + 1, scanPhoto: photo && get().scanPhoto === photo ? null : get().scanPhoto });
      },
      startNewReview: (photo, from, inline = true) => {
        const d = get().draft;
        // (analiza koja je bila otvorena ostaje sačuvana ako je započeta)
        const drafts = parked(get(), photo);
        // što je već upisano u tražilici (naziv, sorta, vinarija, vrsta, berba, alkohol) ide u novu analizu
        const known = typeof from === 'string' ? (from.trim() ? { name: from.trim() } : {}) : from ? fieldsToNewWine(from) : {};
        const { year, alcohol, ...info } = known as ReturnType<typeof fieldsToNewWine>;
        const type = info.type || 'bijelo';
        const next: Draft = { ...emptyDraft(get().defaultPublic), id: uid(), level: d.level, wineId: NEW_WINE, type, glass: defaultGlass(type).id, info, year: year || '', alcohol: alcohol || '', photo: photo || null };
        set({ draft: next, drafts, reviewOpen: inline, openSeq: get().openSeq + 1, scanPhoto: photo && get().scanPhoto === photo ? null : get().scanPhoto });
      },
      linkDraftWine: (wineId) => {
        const wine = allWines(get().myWines, get().catalog).find((w) => w.id === wineId);
        if (!wine) return;
        const d = get().draft;
        const glass = !d.glass || d.glass === defaultGlass(d.type).id ? defaultGlass(wine.type).id : d.glass;
        set({
          draft: {
            ...d, wineId, type: wine.type, glass,
            year: d.year || (wine.year ? String(wine.year) : ''),
            alcohol: d.alcohol || (wine.alc ? String(wine.alc).replace('.', ',') : '')
          }
        });
      },
      setDraft: (patch) => set({ draft: { ...get().draft, ...patch, id: get().draft.id || uid(), updatedAt: Date.now() } }),
      resetDraft: () => {
        const ph = get().draft.photo;
        if (ph && !get().drafts.some((x) => x.photo === ph) && !get().myReviews.some((r) => r.photo === ph)) deletePhoto(ph);
        set({ draft: { ...emptyDraft(get().defaultPublic), level: get().draft.level } });
      },
      resumeDraft: (id, inline = true) => {
        const d = get().draft;
        if (draftKey(d) === id) return set({ reviewOpen: inline, openSeq: get().openSeq + 1 });
        const next = get().drafts.find((x) => draftKey(x) === id);
        if (!next) return;
        set({ draft: next, drafts: parked(get()).filter((x) => x !== next), reviewOpen: inline, openSeq: get().openSeq + 1 });
      },
      deleteDraft: (id) => {
        const d = get().draft;
        if (draftKey(d) === id && d.wineId) {
          set({ draft: { ...emptyDraft(get().defaultPublic), level: d.level }, reviewOpen: false });
          return { ...d, id: d.id || uid() };
        }
        const gone = get().drafts.find((x) => draftKey(x) === id) || null;
        if (gone) set({ drafts: get().drafts.filter((x) => x !== gone) });
        return gone;
      },
      restoreDraft: (d, at = 0) => {
        const cur = get().draft;
        const drafts = get().drafts;
        if ((cur.wineId && draftKey(cur) === draftKey(d)) || drafts.some((x) => draftKey(x) === draftKey(d))) return;
        const curStarted = draftStarted(cur);
        // bila je prva, a mjesto trenutne analize je slobodno (nema ničeg započetog): vrati je baš tamo
        if (at <= 0 && !curStarted && !get().reviewOpen) return set({ draft: d });
        // inače među ostale, na isto mjesto u nizu (trenutna, ako je započeta, zauzima prvo mjesto)
        const i = Math.max(0, Math.min(drafts.length, at - (curStarted ? 1 : 0)));
        set({ drafts: [...drafts.slice(0, i), d, ...drafts.slice(i)] });
      },
      dropDraftPhoto: (d) => {
        if (d.photo && !photoInUse(d.photo, get())) deletePhoto(d.photo);
      },
      saveDraft: () => {
        const d = get().draft;
        const bad = validateDraft(d);
        if (bad) return bad;
        const r = toReview(d);
        let myWines = get().myWines;
        if (d.wineId === NEW_WINE) {
          // novo vino nastaje tek sada, s podacima upisanima u analizi
          const info = draftInfo(d);
          const w: Wine = { id: uid(), name: String(info.name).trim(), producer: String(info.producer).trim(), sort: String(info.sort).trim(), region: String(info.region).trim(), type: info.type || d.type, createdAt: Date.now() };
          myWines = [...myWines, w];
          r.wineId = w.id;
        } else {
          myWines = withInfo(keepWine(myWines, get().catalog, r.wineId), r.wineId, draftInfo(d));
        }
        set({ myReviews: [r, ...get().myReviews], myWines, draft: { ...emptyDraft(get().defaultPublic), level: d.level }, reviewOpen: false });
        return { ok: true, id: r.id, wineId: r.wineId };
      },
      saveReview: (id, d) => {
        const bad = validateDraft(d);
        if (bad) return bad;
        const base = get().myReviews.find((r) => r.id === id);
        const r = toReview(d, base);
        if (base?.photo && base.photo !== r.photo) deletePhoto(base.photo);
        set({ myReviews: get().myReviews.map((x) => (x.id === id ? r : x)), myWines: withInfo(keepWine(get().myWines, get().catalog, r.wineId), r.wineId, draftInfo(d)) });
        return { ok: true, id: r.id, wineId: r.wineId };
      },
      currency: 'EUR',
      setCurrencyCode: (currency) => {
        setCurrency(currency);
        set({ currency });
      },
      quiz: { day: '', answers: [], score: 0, streak: 0, lastDone: null, best: 0 },
      studySeconds: 0,
      addStudy: (seconds) => set({ studySeconds: (get().studySeconds || 0) + seconds }),
      answerQuiz: (day, i, choice, correct, total) => {
        let q = get().quiz;
        if (q.day !== day) q = { ...q, day, answers: [], score: 0 };
        if (q.answers[i] != null) return;
        const answers = [...q.answers];
        answers[i] = choice;
        const score = q.score + (correct ? 1 : 0);
        // bodovi: broj točnih odgovora po danu (čuva se zadnjih ~2 mjeseca)
        let daily = q.daily || {};
        if (correct) {
          daily = { ...daily, [day]: (daily[day] || 0) + 1 };
          const keys = Object.keys(daily).sort();
          if (keys.length > 70) for (const k of keys.slice(0, keys.length - 70)) delete daily[k];
        }
        let { streak, lastDone, best } = q;
        // svih 5 odgovoreno: niz dana raste ako je riješen i dan prije
        if (answeredCount(answers) === total && lastDone !== day) {
          // (lastDone > day: zapis iz vremena kad se dan kviza mijenjao u ponoć – niz se zbog toga ne prekida)
          if (!(lastDone && lastDone > day)) streak = lastDone === dayBefore(day) ? streak + 1 : 1;
          lastDone = day;
          best = Math.max(best, streak);
        }
        set({ quiz: { day, answers, score, streak, lastDone, best, daily } });
      },
      appIcon: 'crno',
      setAppIcon: (appIcon) => set({ appIcon }),
      tiltPref: null,
      setTiltPref: (tiltPref) => set({ tiltPref }),
      // zadano: prozirni okviri (samo obrub i tekst preko žive pozadine); puni se biraju u postavkama
      traziPlain: true,
      setTraziPlain: (traziPlain) => set({ traziPlain }),
      outline: 'white',
      setOutline: (outline) => set({ outline }),
      accent: 'bijelo',
      accentHue: null,
      setAccent: (accent) => set(accent === get().accent ? {} : { accent, accentHue: null }),
      setAccentHue: (accentHue) => set({ accentHue }),
      sparkling: false,
      setSparkling: (sparkling) => set({ sparkling }),
      textScale: DEFAULT_TEXT_SCALE,
      setTextScale: (p) => set({ textScale: cleanTextScale(p) }),
      hints: true,
      // (ponovno upaljeni kreću ispočetka; na Podrumu, gdje je prekidač, prvi savjet se ne ponavlja)
      setHints: (hints) => set(hints === get().hints ? {} : hints ? { hints, hintsSeen: ['podrum'] } : { hints }),
      hintsSeen: [],
      seeHint: (p) => {
        if (!get().hintsSeen.includes(p)) set({ hintsSeen: [...get().hintsSeen, p] });
      },
      guideSeen: false,
      seeGuide: () => {
        if (!get().guideSeen) set({ guideSeen: true });
      },
      podrumView: initialPodrumView,
      setPodrumView: (patch) => set({ podrumView: { ...get().podrumView, ...patch } }),
      planned: [],
      planGroups: [],
      planOpen: null,
      setPlanOpen: (planOpen) => set({ planOpen }),
      planWine: (wine, group) => {
        const old = get().planned.find((p) => p.wine.id === wine.id);
        if (old && old.group === group) return;
        // (spremljeno se u Podrumu odmah vidi: njegova je potkategorija otvorena)
        set({ planned: [{ wine, group, at: Date.now() }, ...get().planned.filter((p) => p !== old)], planOpen: group ?? ALL_PLANNED });
      },
      unplanWine: (id) => {
        const planned = get().planned.filter((p) => p.wine.id !== id);
        set({ planned, planOpen: !planned.length && get().planOpen === ALL_PLANNED ? null : get().planOpen });
      },
      addPlanGroup: (name) => {
        const old = get().planGroups.find((g) => sameName(g.name, name));
        if (old) return old.id;
        const id = uid();
        set({ planGroups: [...get().planGroups, { id, name: groupName(name) }] });
        return id;
      },
      renamePlanGroup: (id, name) => set({ planGroups: get().planGroups.map((g) => (g.id === id ? { ...g, name: groupName(name) } : g)) }),
      deletePlanGroup: (id) =>
        set({
          planGroups: get().planGroups.filter((g) => g.id !== id),
          planned: get().planned.map((p) => (p.group === id ? { ...p, group: null } : p)),
          planOpen: get().planOpen === id ? null : get().planOpen
        }),
      podrumShape: 'blind',
      setPodrumShape: (podrumShape) => set({ podrumShape }),
      blindShape: randomShape(),
      blindTasting: () => {
        const s = get();
        set({ podrumShape: 'blind', blindShape: randomShape(s.podrumShape === 'blind' ? s.blindShape : s.podrumShape) });
      },
      setReviewPublic: (id, pub) => set({ myReviews: get().myReviews.map((r) => (r.id === id ? { ...r, public: pub } : r)) }),
      deleteReview: (id) => {
        deletePhoto(get().myReviews.find((r) => r.id === id)?.photo);
        set({ myReviews: get().myReviews.filter((r) => r.id !== id) });
      },
      setSearch: (patch) => set({ search: { ...get().search, ...patch } }),
      resetSearch: () => set({ search: initialSearch }),
      saveTemplate: () => {
        const s = get().search;
        const n = get().myTemplates.length + 1;
        const tpl: Template = { id: uid(), name: '#' + n, active: [...s.active], vals: JSON.parse(JSON.stringify(s.vals)), modes: { ...s.modes } };
        set({ myTemplates: [...get().myTemplates, tpl], search: { ...s, tpl: null, tpls: [tpl.id] } });
      },
      deleteTemplate: (id) => set({ myTemplates: get().myTemplates.filter((t) => t.id !== id), search: { ...get().search, tpl: null, tpls: activeTemplates(get().search).filter((x) => x !== id) } }),
      resetAll: () => {
        deleteAllPhotos();
        set({ myWines: [], myReviews: [], draft: emptyDraft(get().defaultPublic), drafts: [], search: initialSearch, myTemplates: [], scanPhoto: null, podrumView: initialPodrumView, planned: [], planGroups: [], planOpen: null, podrumShape: 'blind' });
      }
    }),
    {
      name: 'batonnage-v1',
      version: 7,
      migrate: (state, from) => {
        let s = state;
        if (from < 1) s = migrateGroups(s);
        if (from < 2) s = migrateSearch(s);
        if (from < 3) s = migrateIds(s);
        if (from < 4) s = migrateDemo(s);
        // prozirni okviri postali su zadani: jednom se uključe svima (puni se i dalje mogu odabrati u postavkama)
        if (from < 5 && s && typeof s === 'object') s = { ...(s as object), traziPlain: true };
        // (stari zapisi tražilice iz vremena kad se nije pazilo na oblik kreću prazni; od verzije 6 se sprema i čisti)
        if (from < 6 && s && typeof s === 'object') s = { ...(s as object), search: initialSearch };
        // Pjenušavo više nije boja, nego dodatak bilo kojoj boji: tko ga je imao, ima najbližu boju i mjehuriće
        if (from < 7 && s && (s as { accent?: string }).accent === 'pjenusavo') s = { ...(s as object), accent: 'bijelo', sparkling: true };
        return s as AppState;
      },
      // neispravan spremljeni zapis ne smije srušiti aplikaciju pri svakom otvaranju (vidi clean.ts)
      merge: (saved, current) => {
        const s = { ...current, ...cleanSaved(saved) } as AppState;
        return { ...s, catalog: withPlanned(s.catalog, s.planned) };
      },
      storage: splitStorage(),
      // (tražilica se sprema: polja, predlošci i kriteriji ostaju i nakon ponovnog pokretanja)
      // (tražilica i sortiranje/filtri Podruma se NE spremaju: dok je aplikacija otvorena ostaju, a pri novom
      // pokretanju kreću od početka – vlasnik, 21. 12.; vrijeme učenja se sprema)
      partialize: (s) => ({ currency: s.currency, quiz: s.quiz, studySeconds: s.studySeconds, appIcon: s.appIcon, tiltPref: s.tiltPref, traziPlain: s.traziPlain, outline: s.outline, accent: s.accent, accentHue: s.accentHue, sparkling: s.sparkling, textScale: s.textScale, hints: s.hints, hintsSeen: s.hintsSeen, guideSeen: s.guideSeen, lang: s.lang, defaultPublic: s.defaultPublic, myWines: s.myWines, myReviews: s.myReviews, draft: s.draft, drafts: s.drafts, myTemplates: s.myTemplates, planned: s.planned, planGroups: s.planGroups, scanPhoto: s.scanPhoto, scanFor: s.scanFor, podrumShape: s.podrumShape })
    }
  )
);

/** Jesu li spremljeni podaci učitani (stižu malo nakon prvog crtanja aplikacije). */
export const useHydrated = () =>
  useSyncExternalStore(
    (f) => useApp.persist.onFinishHydration(f),
    () => useApp.persist.hasHydrated(),
    () => true
  );

// isti popis za isti ulaz (ne stvara se novi niz pri svakom crtanju – izračuni ostaju zapamćeni)
// vlastita vina su prva, pa primjeri (privremeno, SHOW_DEMO), pa vina iz baze (bez onih koja su već prepisana u vlastita)
let winesCache: { mine: Wine[]; catalog: Wine[]; all: Wine[] } | null = null;
export function allWines(mine: Wine[], catalog: Wine[] = []): Wine[] {
  if (!winesCache || winesCache.mine !== mine || winesCache.catalog !== catalog) {
    const own = new Set(mine.map((w) => w.id));
    const demo = SHOW_DEMO ? DEMO_WINES.filter((w) => !own.has(w.id)) : [];
    winesCache = { mine, catalog, all: [...mine, ...demo, ...(own.size ? catalog.filter((w) => !own.has(w.id)) : catalog)] };
  }
  return winesCache.all;
}

/** Sve recenzije: vlastite + izmišljene recenzije primjera (privremeno, SHOW_DEMO; zajedničke dolaze s poslužiteljem). */
let reviewsCache: { mine: Review[]; all: Review[] } | null = null;
export function allReviews(mine: Review[]): Review[] {
  if (!SHOW_DEMO) return mine;
  if (!reviewsCache || reviewsCache.mine !== mine) reviewsCache = { mine, all: [...mine, ...DEMO_REVIEWS] };
  return reviewsCache.all;
}

/** Vino analize u izradi: postojeće vino, ili za novo vino „vino” složeno od upisanih podataka. */
export function draftWine(d: Draft, mine: Wine[], catalog: Wine[]): Wine | undefined {
  if (d.wineId === NEW_WINE) {
    const i = d.info || {};
    return { id: NEW_WINE, name: i.name || '', producer: i.producer || '', sort: i.sort || '', region: i.region || '', type: i.type || d.type, createdAt: 0 };
  }
  return allWines(mine, catalog).find((x) => x.id === d.wineId);
}

/** Prosječna ocjena (0–5, na dvije decimale) svih analiza po vinu – samo analize koje imaju ocjenu. */
const ratingCache = new WeakMap<Review[], Map<string, number>>();
export function ratingsByWine(mine: Review[]): Map<string, number> {
  return avgRatings(allReviews(mine));
}
/** Isto, za već složen popis svih analiza. */
export function avgRatings(all: Review[]): Map<string, number> {
  let m = ratingCache.get(all);
  if (!m) {
    const sum = new Map<string, [number, number]>();
    for (const r of all) {
      if (typeof r.rating !== 'number') continue;
      const a = sum.get(r.wineId) || [0, 0];
      sum.set(r.wineId, [a[0] + r.rating, a[1] + 1]);
    }
    m = new Map([...sum].map(([k, [t, n]]) => [k, Math.round((t / n) * 100) / 100]));
    ratingCache.set(all, m);
  }
  return m;
}

/** Recenzije razvrstane po vinu (jednom za cijeli popis, ne za svako vino ispočetka). */
const byWineCache = new WeakMap<Review[], Map<string, Review[]>>();
export function reviewsByWine(mine: Review[]): Map<string, Review[]> {
  let m = byWineCache.get(mine);
  if (!m) {
    m = new Map();
    for (const r of allReviews(mine)) {
      const l = m.get(r.wineId);
      if (l) l.push(r);
      else m.set(r.wineId, [r]);
    }
    byWineCache.set(mine, m);
  }
  return m;
}

export type { Level };

// samo za testiranje opterećenja (zasebna testna verzija s EXPO_PUBLIC_STRESS=1); u pravoj aplikaciji ne postoji
if (process.env.EXPO_PUBLIC_STRESS === '1' && typeof window !== 'undefined') {
  (window as unknown as Record<string, unknown>).__bat = { useApp, useScan, DEMO_REVIEWS, DEMO_WINES };
}

// valuta prikaza prati spremljeni odabir (i nakon učitavanja iz uređaja)
setCurrency(useApp.getState().currency);
useApp.subscribe((st) => setCurrency(st.currency));
