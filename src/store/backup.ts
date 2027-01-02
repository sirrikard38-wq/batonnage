// Sigurnosna kopija (vlasnik, 24. 12.): cijeli podrum u jednoj datoteci – vina, analize, započete analize, fotografije,
// predlošci, kviz i postavke. Vraćanje ništa ne briše: doda se ono čega na mobitelu nema, a kad isto postoji na oba
// mjesta, ostaje novije. Postavke iz kopije vrijede samo na mobitelu na kojem još nema ničega (npr. novom).
import { answeredCount } from '../logic/quiz';
import { Draft, NEW_WINE, Review, Template, uid, Wine } from '../logic/types';
import { cleanSaved } from './clean';
import { draftInfo, draftKey, draftStarted, QuizState, sameName, useApp, withPlanned } from './index';
import { keepPhoto, photoData } from './photos';

const APP = 'batonnage';
/** Vrijedi samo ovdje: skenirana etiketa koja čeka vino i dopuštenje za pokret (njega daje svaki mobitel zasebno). */
const HERE_ONLY = ['scanPhoto', 'scanFor', 'tiltPref'];

type App = ReturnType<typeof useApp.getState>;
type Data = Pick<App, 'myWines' | 'myReviews' | 'draft' | 'drafts' | 'planned' | 'planGroups' | 'myTemplates' | 'quiz' | 'studySeconds'>;
const DATA: (keyof Data)[] = ['myWines', 'myReviews', 'draft', 'drafts', 'planned', 'planGroups', 'myTemplates', 'quiz', 'studySeconds'];
export type Backup = { state: Partial<App>; photos: [string, string][] };
/** Koliko je čega spremljeno ili vraćeno; `lost` = fotografije koje se nisu dale pročitati ili spremiti. */
export type BackupCount = { wines: number; reviews: number; drafts: number; planned: number; photos: number; templates: number; lost: number };
const NONE: BackupCount = { wines: 0, reviews: 0, drafts: 0, planned: 0, photos: 0, templates: 0, lost: 0 };

/** Sve što aplikacija inače pamti, bez onoga što vrijedi samo ovdje. */
function saved(s: App): Record<string, unknown> {
  const all = { ...((useApp.persist.getOptions().partialize?.(s) ?? s) as object) } as Record<string, unknown>;
  HERE_ONLY.forEach((k) => delete all[k]);
  return all;
}

const photosOf = (s: Partial<Data>) => [...new Set([...(s.myReviews || []), s.draft, ...(s.drafts || [])].map((x) => x?.photo).filter((x): x is string => !!x))];
// (probna analiza iz vodiča nije korisnikova)
const started = (s: Partial<Data>) => [s.draft, ...(s.drafts || [])].filter((d): d is Draft => !!d && !d.trial && draftStarted(d));

/** Složi kopiju u datoteku. */
export async function makeBackup(): Promise<{ file: File; count: BackupCount }> {
  const s = useApp.getState();
  const at = new Date();
  // (dio po dio, da se sve fotografije ne slažu u jedan golemi tekst)
  const parts = [`${JSON.stringify({ app: APP, version: useApp.persist.getOptions().version, at: at.toISOString(), state: saved(s) }).slice(0, -1)},"photos":{`];
  const count = { ...NONE, wines: s.myWines.length, reviews: s.myReviews.length, drafts: started(s).length, planned: s.planned.length, templates: s.myTemplates.length };
  for (const id of photosOf(s)) {
    const data = await photoData(id);
    if (!data) {
      count.lost++;
      continue;
    }
    parts.push(`${count.photos ? ',' : ''}${JSON.stringify(id)}:${JSON.stringify(data)}`);
    count.photos++;
  }
  parts.push('}}');
  const two = (n: number) => String(n).padStart(2, '0');
  const name = `batonnage-kopija-${at.getFullYear()}-${two(at.getMonth() + 1)}-${two(at.getDate())}.json`;
  return { file: new File(parts, name, { type: 'application/json' }), count };
}

/** Pročitaj kopiju; null = datoteka nije kopija ove aplikacije ili je oštećena. */
export async function readBackup(file: Blob): Promise<Backup | null> {
  try {
    const x = JSON.parse(await file.text());
    if (x?.app !== APP || !x.state || typeof x.state !== 'object') return null;
    const { migrate, version = 0 } = useApp.persist.getOptions();
    const from = typeof x.version === 'number' ? x.version : version;
    const state = cleanSaved(migrate && from < version ? await migrate(x.state, from) : x.state) as Partial<App>;
    const photos = Object.entries((x.photos || {}) as Record<string, unknown>).filter((p): p is [string, string] => typeof p[1] === 'string' && /^data:image\/(jpeg|png|webp);base64,/.test(p[1]));
    return { state, photos };
  } catch {
    return null;
  }
}

const same = (s: unknown) => String(s || '').trim().toLowerCase();
const wineText = (w: Pick<Wine, 'name' | 'producer' | 'sort' | 'region' | 'type'>) => [w.name, w.producer, w.sort, w.region, w.type].map(same).join('|');
const templateText = (x: Template) => JSON.stringify([x.active, x.vals, x.modes]);

function quizOf(a: QuizState, b?: QuizState): QuizState {
  if (!b) return a;
  const today = b.day > a.day || (b.day === a.day && answeredCount(b.answers) > answeredCount(a.answers)) ? b : a;
  const row = (b.lastDone || '') > (a.lastDone || '') || (b.lastDone === a.lastDone && b.streak > a.streak) ? b : a;
  const daily = { ...(b.daily || {}) };
  Object.entries(a.daily || {}).forEach(([day, n]) => (daily[day] = Math.max(n, daily[day] || 0)));
  return { ...a, day: today.day, answers: today.answers, score: today.score, streak: row.streak, lastDone: row.lastDone, best: Math.max(a.best, b.best), daily };
}

/** Spoji ono što je na mobitelu (`now`) s kopijom; `settings` = vraćene su i postavke. */
function join(now: App, copy: Partial<App>): { next: Partial<App>; count: BackupCount; settings: boolean } {
  const count = { ...NONE };

  // vina: isto vino je ono s istom oznakom, a među ručno upisanima i ono s istim podacima
  const myWines = [...now.myWines];
  const twin = new Map<string, string>();
  for (const w of copy.myWines || []) {
    if (myWines.some((x) => x.id === w.id)) continue;
    const other = w.src ? undefined : now.myWines.find((x) => !x.src && wineText(x) === wineText(w));
    if (other) twin.set(w.id, other.id);
    else {
      myWines.push(w);
      count.wines++;
    }
  }
  const wineId = (id: string) => twin.get(id) || id;

  const reviews = new Map(now.myReviews.map((r) => [r.id, r]));
  for (const r of copy.myReviews || []) {
    const old = reviews.get(r.id);
    if (old && old.updatedAt >= r.updatedAt) continue;
    reviews.set(r.id, { ...r, wineId: wineId(r.wineId) });
    count.reviews++;
  }
  const myReviews = [...reviews.values()].sort((a, b) => b.createdAt - a.createdAt);

  // započeta analiza koja je nakon kopije dovršena (nastala je analiza s istim odgovorima) ne vraća se među započete
  const finished = (d: Draft, r: Review) => {
    const wine = d.wineId === NEW_WINE ? myWines.find((w) => w.id === r.wineId) : undefined;
    if (d.wineId === NEW_WINE ? !wine || same(wine.name) !== same(draftInfo(d).name) : wineId(d.wineId || '') !== r.wineId) return false;
    return r.createdAt >= (d.updatedAt || 0) && Object.entries(d.values).every(([k, v]) => v.every((x) => r.values[k]?.includes(x)));
  };
  let draft = now.draft;
  const drafts = [...now.drafts];
  for (const q of started(copy)) {
    const d = { ...q, id: q.id || uid(), wineId: q.wineId && wineId(q.wineId) };
    const newer = (old: Draft) => (d.updatedAt || 0) > (old.updatedAt || 0);
    const at = drafts.findIndex((x) => draftKey(x) === d.id);
    if (draftKey(draft) === d.id && draft.wineId) {
      if (!newer(draft)) continue;
      draft = d;
    } else if (at >= 0) {
      if (!newer(drafts[at])) continue;
      drafts[at] = d;
    } else if (myReviews.some((r) => finished(d, r))) continue;
    else drafts.push(d);
    count.drafts++;
  }

  // planirano: potkategorija s istim nazivom je ista; vino koje je ovdje već spremljeno ostaje gdje jest
  const planGroups = [...now.planGroups];
  const groupId = new Map<string, string>();
  for (const g of copy.planGroups || []) {
    const old = planGroups.find((x) => x.id === g.id) || planGroups.find((x) => sameName(x.name, g.name));
    if (!old) planGroups.push(g);
    groupId.set(g.id, (old || g).id);
  }
  const planned = [...now.planned];
  for (const p of copy.planned || []) {
    const id = wineId(p.wine.id);
    if (planned.some((x) => x.wine.id === id)) continue;
    planned.push({ ...p, wine: { ...p.wine, id }, group: (p.group && groupId.get(p.group)) || null });
    count.planned++;
  }
  planned.sort((a, b) => b.at - a.at);

  const myTemplates = [...now.myTemplates];
  for (const x of copy.myTemplates || []) {
    if (myTemplates.some((y) => y.id === x.id || templateText(y) === templateText(x))) continue;
    // (predlošci se zovu redom #1, #2… – vraćeni dobije prvi slobodan broj)
    let n = 1;
    while (myTemplates.some((y) => y.name === `#${n}`)) n++;
    myTemplates.push(myTemplates.some((y) => y.name === x.name) ? { ...x, name: `#${n}` } : x);
    count.templates++;
  }

  // postavke samo na mobitel na kojem još nema ničega, i samo one koje aplikacija poznaje
  const empty = !now.myWines.length && !now.myReviews.length && !started(now).length && !now.planned.length && !now.planGroups.length;
  const known = saved(now);
  const settings = empty ? Object.fromEntries(Object.entries(copy).filter(([k]) => k in known && !DATA.includes(k as keyof Data))) : {};
  return {
    settings: Object.keys(settings).length > 0,
    next: { ...settings, myWines, myReviews, draft, drafts, planned, planGroups, catalog: withPlanned(now.catalog, planned), myTemplates, quiz: quizOf(now.quiz, copy.quiz), studySeconds: Math.max(now.studySeconds || 0, copy.studySeconds || 0) },
    count
  };
}

/** Vrati kopiju: prvo fotografije, pa podaci koji na njih pokazuju. */
export async function restoreBackup({ state, photos }: Backup): Promise<BackupCount & { settings: boolean }> {
  const need = new Set(photosOf(join(useApp.getState(), state).next));
  let kept = 0;
  let lost = 0;
  for (const [id, data] of photos) {
    if (!need.has(id) || (await photoData(id))) continue;
    if (await keepPhoto(id, data)) kept++;
    else lost++;
  }
  const { next, count, settings } = join(useApp.getState(), state);
  useApp.setState(next);
  return { ...count, photos: kept, lost, settings };
}
