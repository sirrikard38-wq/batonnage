// Spremljeni podaci se pri pokretanju očiste od neispravnih zapisa (prazan unos u popisu, polje starijeg oblika,
// tekst umjesto popisa…), da jedan loš zapis ne može srušiti aplikaciju pri svakom otvaranju.
// Ispravni zapisi prolaze nepromijenjeni; nepoznata polja ostaju kakva jesu.
import { CRIT_BY_KEY } from '../logic/criteria';
import { GROUP_MAX, type Draft, type PlanGroup, type Planned, type Review, type SearchMode, type SearchState, type Template, type Wine } from '../logic/types';
import { FIELD_KEYS, FieldKey, readFields, WineFields } from '../logic/wineFilter';
import { cleanTextScale } from '../logic/textScale';
import { isShapeId } from '../logic/podrumShape';
import { ACCENT_HUES, ACCENT_IDS, AccentId } from '../theme';
import type { PodrumView, QuizState } from './index';

const TYPES = ['bijelo', 'rose', 'crno', 'pjenusavo', 'desertno'];
type Obj = Record<string, unknown>;

const isObj = (x: unknown): x is Obj => !!x && typeof x === 'object' && !Array.isArray(x);
const str = (x: unknown) => (typeof x === 'string' ? x : x == null ? '' : String(x));
const num = (x: unknown, d = 0) => (typeof x === 'number' && Number.isFinite(x) ? x : d);
const kind = <T extends string>(x: unknown, d: T): T => (typeof x === 'string' && TYPES.includes(x) ? (x as T) : d);

/** Odgovori po stavkama (i vrijednosti predložaka): samo popisi teksta. */
function answers(x: unknown): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  if (!isObj(x)) return out;
  for (const [k, v] of Object.entries(x)) if (Array.isArray(v)) out[k] = v.filter((s): s is string => typeof s === 'string');
  return out;
}

function wine(x: unknown): Wine | null {
  if (!isObj(x) || typeof x.id !== 'string' || !x.id) return null;
  return { ...(x as unknown as Wine), name: str(x.name), producer: str(x.producer), sort: str(x.sort), region: str(x.region), type: kind(x.type, 'crno'), createdAt: num(x.createdAt) };
}

function review(x: unknown): Review | null {
  if (!isObj(x) || typeof x.id !== 'string' || !x.id || typeof x.wineId !== 'string') return null;
  return { ...(x as unknown as Review), values: answers(x.values), notes: str(x.notes), public: x.public !== false, createdAt: num(x.createdAt), updatedAt: num(x.updatedAt, num(x.createdAt)) };
}

function draft(x: unknown): Draft | null {
  if (!isObj(x)) return null;
  return {
    ...(x as unknown as Draft),
    wineId: typeof x.wineId === 'string' && x.wineId ? x.wineId : null,
    type: kind(x.type, 'bijelo'),
    year: str(x.year),
    alcohol: str(x.alcohol),
    price: str(x.price),
    level: x.level === 1 || x.level === 3 ? x.level : 2,
    glass: typeof x.glass === 'string' ? x.glass : null,
    info: isObj(x.info) ? (x.info as Draft['info']) : undefined,
    values: answers(x.values),
    notes: str(x.notes),
    public: x.public !== false
  };
}

function template(x: unknown): Template | null {
  if (!isObj(x) || typeof x.id !== 'string' || !x.id) return null;
  return {
    ...(x as unknown as Template),
    name: str(x.name),
    active: Array.isArray(x.active) ? x.active.filter((s): s is string => typeof s === 'string') : [],
    vals: answers(x.vals),
    modes: isObj(x.modes) ? (x.modes as Template['modes']) : {}
  };
}

function planGroup(x: unknown): PlanGroup | null {
  if (!isObj(x) || typeof x.id !== 'string' || !x.id || !str(x.name).trim()) return null;
  return { id: x.id, name: str(x.name).trim().slice(0, GROUP_MAX) };
}

/** Planirana vina: svako jednom, a potkategorija samo ako postoji. */
function planned(x: unknown, groups: PlanGroup[]): Planned[] | undefined {
  const seen = new Set<string>();
  return list(x, (p) => {
    const w = isObj(p) ? wine(p.wine) : null;
    if (!w || seen.has(w.id)) return null;
    seen.add(w.id);
    const { group, at } = p as Obj;
    return { wine: w, group: groups.some((g) => g.id === group) ? (group as string) : null, at: num(at) };
  });
}

function quiz(x: unknown): QuizState | undefined {
  if (!isObj(x)) return undefined;
  return {
    ...(x as unknown as QuizState),
    day: str(x.day),
    answers: Array.isArray(x.answers) ? x.answers.map((a) => (typeof a === 'number' ? a : null)) : [],
    score: num(x.score),
    streak: num(x.streak),
    lastDone: typeof x.lastDone === 'string' ? x.lastDone : null,
    best: num(x.best),
    daily: isObj(x.daily) ? (x.daily as Record<string, number>) : undefined
  };
}

/** „Moje analize” u Podrumu: sortiranja s ključem i smjerom (svako najviše jednom), filteri kao popisi teksta, prekidači da / ne. */
function podrumView(x: unknown): PodrumView | undefined {
  if (!isObj(x)) return undefined;
  const sorts: PodrumView['sorts'] = [];
  for (const s of Array.isArray(x.sorts) ? x.sorts : []) {
    if (isObj(s) && typeof s.k === 'string' && typeof s.desc === 'boolean' && !sorts.some((q) => q.k === s.k)) sorts.push({ k: s.k, desc: s.desc });
  }
  const show = isObj(x.show) ? x.show : {};
  return { sorts, sel: answers(x.sel), show: { pub: show.pub !== false, priv: show.priv !== false } };
}

// polja s kotačića: samo vrijednosti oblika kakve kotačić daje (inače polje ostane prazno)
const WHEEL_FIELD: Partial<Record<FieldKey, RegExp>> = { year: /^\d{4}$/, alc: /^\d{1,2}([.,]\d{1,2})?$/, rating: /^\d([.,]\d{1,2})?$/, price: /^\d{1,7}$/ };

/** Tražilica: polja (uvijek svih osam, kao tekst), poznati kriteriji, odgovori, načini i uključeni predlošci. */
function search(x: unknown): SearchState | undefined {
  if (!isObj(x)) return undefined;
  const strs = (v: unknown) => (Array.isArray(v) ? v.filter((s): s is string => typeof s === 'string') : []);
  const f = readFields(isObj(x.f) ? (x.f as Partial<WineFields>) : null, typeof x.q === 'string' ? x.q : '');
  for (const k of FIELD_KEYS) {
    const re = WHEEL_FIELD[k];
    f[k] = re ? (re.test(f[k]) ? f[k] : '') : f[k].slice(0, 80);
  }
  const modes: Record<string, SearchMode> = {};
  if (isObj(x.modes)) for (const [k, v] of Object.entries(x.modes)) if (v === 'any' || v === 'all') modes[k] = v;
  return {
    q: '',
    f,
    active: [...new Set(strs(x.active))].filter((k) => Object.prototype.hasOwnProperty.call(CRIT_BY_KEY, k)),
    vals: answers(x.vals),
    modes,
    tpl: typeof x.tpl === 'string' ? x.tpl : null,
    tpls: Array.isArray(x.tpls) ? strs(x.tpls) : undefined
  };
}

function list<T>(x: unknown, f: (y: unknown) => T | null): T[] | undefined {
  return Array.isArray(x) ? x.map(f).filter((y): y is T => y !== null) : undefined;
}

/** Očišćeno spremljeno stanje (ključ koji se ne može popraviti izostavi se – vrijedi zadano). */
export function cleanSaved(p: unknown): Obj {
  if (!isObj(p)) return {};
  const out: Obj = { ...p };
  const put = (k: string, v: unknown) => {
    if (v === undefined) delete out[k];
    else out[k] = v;
  };
  if ('myWines' in p) put('myWines', list(p.myWines, wine));
  if ('myReviews' in p) put('myReviews', list(p.myReviews, review));
  // (probna analiza iz vodiča prekinutog zatvaranjem aplikacije ne ostaje; skenirana etiketa koju je preuzela opet čeka)
  const saved = [p.draft, ...(Array.isArray(p.drafts) ? p.drafts : [])];
  const trial = saved.find((d) => isObj(d) && d.trial === true) as Obj | undefined;
  if ('drafts' in p) put('drafts', list(p.drafts, draft)?.filter((d) => !d.trial));
  if ('myTemplates' in p) put('myTemplates', list(p.myTemplates, template));
  const planGroups = list(p.planGroups, planGroup) || [];
  if ('planGroups' in p) put('planGroups', planGroups.filter((g, i) => planGroups.findIndex((q) => q.id === g.id) === i));
  if ('planned' in p) put('planned', planned(p.planned, planGroups));
  if ('draft' in p) put('draft', trial && trial === p.draft ? undefined : draft(p.draft) ?? undefined);
  if ('quiz' in p) put('quiz', quiz(p.quiz));
  if ('search' in p) put('search', search(p.search));
  if ('studySeconds' in p) put('studySeconds', Math.max(0, num(p.studySeconds)));
  if ('podrumView' in p) put('podrumView', podrumView(p.podrumView));
  if ('textScale' in p) out.textScale = cleanTextScale(p.textScale);
  if ('accent' in p && !ACCENT_IDS.includes(p.accent as AccentId)) delete out.accent;
  if ('accentHue' in p && !(typeof p.accentHue === 'string' && ACCENT_HUES[(out.accent as AccentId) || 'bijelo']?.[p.accentHue])) delete out.accentHue;
  if ('sparkling' in p) out.sparkling = p.sparkling === true;
  if ('hints' in p) out.hints = p.hints !== false;
  if ('hintsSeen' in p) out.hintsSeen = Array.isArray(p.hintsSeen) ? p.hintsSeen.filter((x) => typeof x === 'string') : [];
  if ('guideSeen' in p) out.guideSeen = p.guideSeen === true;
  if ('lang' in p && p.lang !== 'hr' && p.lang !== 'en') delete out.lang;
  // oblik Akademije i kviza: samo poznati par ili „Nasumično” (inače zadano); nasumični par se ne sprema
  if ('podrumShape' in p && p.podrumShape !== 'blind' && !isShapeId(p.podrumShape)) delete out.podrumShape;
  delete out.blindShape;
  for (const k of ['scanPhoto', 'scanFor']) if (k in p && p[k] !== null && typeof p[k] !== 'string') out[k] = null;
  if (typeof trial?.photo === 'string' && !out.scanPhoto) out.scanPhoto = trial.photo;
  return out;
}
