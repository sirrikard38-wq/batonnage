import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist, StateStorage } from 'zustand/middleware';
import type { Lang, Level, WineType } from '../data/form';
import { defaultGlass } from '../data/glasses';
import { DEMO_REVIEWS, DEMO_WINES } from '../data/seed';
import { Draft, Review, SearchState, Template, uid, Wine } from '../logic/types';
import { deleteAllPhotos, deletePhoto } from './photos';

/** Spremište koje nikad ne ruši aplikaciju (npr. preglednik bez localStorage). */
const safeStorage: StateStorage = {
  getItem: async (k) => {
    try { return await AsyncStorage.getItem(k); } catch { return null; }
  },
  setItem: async (k, v) => {
    try { await AsyncStorage.setItem(k, v); } catch { /* bez trajnog spremanja */ }
  },
  removeItem: async (k) => {
    try { await AsyncStorage.removeItem(k); } catch { /* ništa */ }
  }
};

export const emptyDraft = (pub = true): Draft => ({
  wineId: null, type: 'bijelo', year: '', alcohol: '', price: '', priceExact: '', level: 2, glass: null, photo: null, values: {}, notes: '', public: pub
});

export type SaveResult = { ok: true; id: string; wineId: string } | { ok: false; missing: ('year' | 'alcohol' | 'price' | 'wine')[] };

export function validateDraft(d: Draft): SaveResult | null {
  const missing: ('year' | 'alcohol' | 'price' | 'wine')[] = [];
  if (!d.wineId) missing.push('wine');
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
    glass: r.glass || null, photo: r.photo || null, values: JSON.parse(JSON.stringify(r.values)), notes: r.notes, public: r.public
  };
}

function toReview(d: Draft, base?: Review): Review {
  const now = Date.now();
  return {
    id: base?.id || uid(), wineId: d.wineId as string, mine: true, year: parseInt(d.year, 10),
    alcohol: parseFloat(d.alcohol.replace(',', '.')), price: d.price, priceExact: d.priceExact ? parseFloat(d.priceExact.replace(',', '.')) : undefined, level: d.level, glass: d.glass || undefined, photo: d.photo || undefined,
    values: d.values, notes: d.notes.trim(), public: d.public, createdAt: base?.createdAt || now, updatedAt: now
  };
}

export const BUILTIN_TEMPLATES: Template[] = [
  { id: 'tpl-ljeto', name: 'Svježe ljetno bijelo|Fresh summer white', builtin: true, active: ['vrsta', 'svjezina', 'seceri'], vals: { vrsta: ['bijelo'], svjezina: ['izrazena', 'visoka'], seceri: ['suho'] }, modes: {} },
  { id: 'tpl-lezanje', name: 'Za odležavanje|For ageing', builtin: true, active: ['struktura', 'sazr'], vals: { struktura: ['puno', 'robusna'], sazr: ['nekoliko', 'dugo'] }, modes: {} },
  { id: 'tpl-riba', name: 'Uz ribu|With fish', builtin: true, active: ['uskl'], vals: { uskl: ['riba'] }, modes: {} },
  { id: 'tpl-20', name: 'Do 20 €|Under €20', builtin: true, active: ['cijena'], vals: { cijena: ['p0', 'p1'] }, modes: {} },
  { id: 'tpl-desert', name: 'Slatko uz desert|Sweet with dessert', builtin: true, active: ['seceri'], vals: { seceri: ['poluslatko', 'slatko'] }, modes: {} }
];

type AppState = {
  lang: Lang;
  defaultPublic: boolean;
  myWines: Wine[];
  myReviews: Review[];
  draft: Draft;
  search: SearchState;
  myTemplates: Template[];
  /** Slika etikete iz Skeniraj koja čeka da se odabere vino. */
  scanPhoto: string | null;
  setScanPhoto: (id: string | null) => void;
  /** Je li vino otvoreno na kartici Recenzija (ne pamti se – aplikacija kreće od popisa vina). */
  reviewOpen: boolean;
  /** Broji svako otvaranje vina za recenziju (ne sprema se) – stranica tada kreće od vrha. */
  openSeq: number;
  setReviewOpen: (v: boolean) => void;
  setLang: (l: Lang) => void;
  setDefaultPublic: (p: boolean) => void;
  addWine: (w: Omit<Wine, 'id' | 'createdAt'>) => string;
  startReview: (wineId: string, photo?: string | null) => void;
  setDraft: (patch: Partial<Draft>) => void;
  resetDraft: () => void;
  saveDraft: () => SaveResult;
  saveReview: (id: string, d: Draft) => SaveResult;
  deleteReview: (id: string) => void;
  setSearch: (patch: Partial<SearchState>) => void;
  saveTemplate: () => void;
  deleteTemplate: (id: string) => void;
  resetAll: () => void;
};

// tražilica kreće bez predloška i bez kriterija; poslije pamti zadnji odabir
const initialSearch: SearchState = { q: '', active: [], vals: {}, modes: {}, tpl: null };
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

/** Je li slika već uz neku spremljenu recenziju ili uz nacrt. */
function photoInUse(id: string, s: { myReviews: Review[]; draft: Draft }): boolean {
  return s.draft.photo === id || s.myReviews.some((r) => r.photo === id);
}

export const useApp = create<AppState>()(
  persist(
    (set, get) => ({
      lang: 'hr',
      defaultPublic: true,
      myWines: [],
      myReviews: [],
      draft: emptyDraft(),
      search: initialSearch,
      myTemplates: [],
      scanPhoto: null,
      reviewOpen: false,
      openSeq: 0,
      setReviewOpen: (reviewOpen) => set({ reviewOpen }),
      setScanPhoto: (id) => {
        const old = get().scanPhoto;
        if (old && old !== id && !photoInUse(old, get())) deletePhoto(old);
        set({ scanPhoto: id });
      },
      setLang: (lang) => set({ lang }),
      setDefaultPublic: (defaultPublic) => set({ defaultPublic }),
      addWine: (w) => {
        const id = uid();
        set({ myWines: [...get().myWines, { ...w, id, createdAt: Date.now() }] });
        return id;
      },
      startReview: (wineId, photo) => {
        const wine = allWines(get().myWines).find((w) => w.id === wineId);
        const d = get().draft;
        // nova recenzija: čaša predodređena za vrstu vina odmah je odabrana
        const fresh = d.wineId === wineId ? d : { ...emptyDraft(get().defaultPublic), level: d.level, glass: defaultGlass(wine?.type).id };
        const next: Draft = { ...fresh, wineId, type: wine?.type || 'bijelo' };
        if (photo) {
          // slika iz Skeniraj ide u recenziju; stara neiskorištena slika nacrta se briše
          if (d.photo && d.photo !== photo && !get().myReviews.some((r) => r.photo === d.photo)) deletePhoto(d.photo);
          next.photo = photo;
        }
        set({ draft: next, reviewOpen: true, openSeq: get().openSeq + 1, scanPhoto: photo && get().scanPhoto === photo ? null : get().scanPhoto });
      },
      setDraft: (patch) => set({ draft: { ...get().draft, ...patch } }),
      resetDraft: () => {
        const ph = get().draft.photo;
        if (ph && !get().myReviews.some((r) => r.photo === ph)) deletePhoto(ph);
        set({ draft: { ...emptyDraft(get().defaultPublic), level: get().draft.level } });
      },
      saveDraft: () => {
        const d = get().draft;
        const bad = validateDraft(d);
        if (bad) return bad;
        const r = toReview(d);
        set({ myReviews: [r, ...get().myReviews], draft: { ...emptyDraft(get().defaultPublic), level: d.level }, reviewOpen: false });
        return { ok: true, id: r.id, wineId: r.wineId };
      },
      saveReview: (id, d) => {
        const bad = validateDraft(d);
        if (bad) return bad;
        const base = get().myReviews.find((r) => r.id === id);
        const r = toReview(d, base);
        if (base?.photo && base.photo !== r.photo) deletePhoto(base.photo);
        set({ myReviews: get().myReviews.map((x) => (x.id === id ? r : x)) });
        return { ok: true, id: r.id, wineId: r.wineId };
      },
      deleteReview: (id) => {
        deletePhoto(get().myReviews.find((r) => r.id === id)?.photo);
        set({ myReviews: get().myReviews.filter((r) => r.id !== id) });
      },
      setSearch: (patch) => set({ search: { ...get().search, ...patch } }),
      saveTemplate: () => {
        const s = get().search;
        const n = get().myTemplates.length + 1;
        const tpl: Template = { id: uid(), name: '#' + n, active: [...s.active], vals: JSON.parse(JSON.stringify(s.vals)), modes: { ...s.modes } };
        set({ myTemplates: [...get().myTemplates, tpl], search: { ...s, tpl: tpl.id } });
      },
      deleteTemplate: (id) => set({ myTemplates: get().myTemplates.filter((t) => t.id !== id), search: { ...get().search, tpl: get().search.tpl === id ? null : get().search.tpl } }),
      resetAll: () => {
        deleteAllPhotos();
        set({ myWines: [], myReviews: [], draft: emptyDraft(get().defaultPublic), search: initialSearch, myTemplates: [], scanPhoto: null });
      }
    }),
    {
      name: 'batonnage-v1',
      version: 3,
      migrate: (state, from) => {
        let s = state;
        if (from < 1) s = migrateGroups(s);
        if (from < 2) s = migrateSearch(s);
        if (from < 3) s = migrateIds(s);
        return s as AppState;
      },
      storage: createJSONStorage(() => safeStorage),
      partialize: (s) => ({ lang: s.lang, defaultPublic: s.defaultPublic, myWines: s.myWines, myReviews: s.myReviews, draft: s.draft, search: s.search, myTemplates: s.myTemplates, scanPhoto: s.scanPhoto })
    }
  )
);

export function allWines(mine: Wine[]): Wine[] {
  return [...mine, ...DEMO_WINES];
}

export function allReviews(mine: Review[]): Review[] {
  return [...mine, ...DEMO_REVIEWS];
}

export type { Level };
