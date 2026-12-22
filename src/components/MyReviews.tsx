import React, { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { Platform, Pressable, StyleSheet, useWindowDimensions, View, ViewStyle } from 'react-native';
import { Text } from './Txt';
import { AWAY_MS, useTabHides } from '../logic/tabAway';
import { EdgeScroll } from './EdgeScroll';
import { ITEM_BY_KEY, Lang, optionLabel, PRICES, WINE_TYPES, WineType } from '../data/form';
import { defaultGlass, GLASS_BY_ID, wineColour } from '../data/glasses';
import { Key, useT } from '../i18n';
import { dateLabel } from '../logic/date';
import type { Review, Wine } from '../logic/types';
import { allWines, useApp } from '../store';
import { useK } from '../textScale';
import { body, C, paletteFor } from '../theme';
import { MiniGlass } from './Glass';
import { PhotoThumb } from './parts';
import { boxed, Chip, RatingTag, Row, T, TapRow, TitleRow, useGold, usePlain, useLines } from './ui';
import { openPage } from '../logic/nav';

// Popis vlastitih analiza (Podrum): Javno / Privatno, sortiranje po više kategorija, osnovni filteri, a svaka se
// analiza u bilo kojem trenutku prebaci iz javne u privatnu i obratno. Filter koji bi ispraznio popis se ne pali –
// prozorčić kaže točno zašto. Sve odabrano stoji u spremištu (`podrumView`) dok aplikacija radi; novo pokretanje sve poništava.
// Retci su memoizirani, a nakon promjene popisa crta se prvo samo početak (WARM), ostatak u idućim kadrovima.

type SortKey = 'date' | 'rating' | 'name' | 'vintage' | 'price' | 'country' | 'grape' | 'winery';
const SORTS: [SortKey, Key][] = [['date', 'sDate'], ['rating', 'sRating'], ['name', 'sName'], ['vintage', 'sVintage'], ['price', 'sPrice'], ['country', 'sCountry'], ['grape', 'sGrape'], ['winery', 'sWinery']];
type FilterKey = 'rating' | 'type' | 'price' | 'vintage' | 'country' | 'grape' | 'winery';
const FILTERS: [FilterKey, Key][] = [['rating', 'sRating'], ['type', 'sType'], ['price', 'sPrice'], ['vintage', 'sVintage'], ['country', 'sCountry'], ['grape', 'sGrape'], ['winery', 'sWinery']];

/** Jedno upaljeno sortiranje. Upaljena se drže redom paljenja: prvo je glavno, drugo odlučuje među jednakima itd. */
type Sort = { k: SortKey; desc: boolean };
/** Ova se pri paljenju slažu silazno (najnovije, najbolje, najmlađa berba, najskuplje prvo); ostala abecedno. */
const DESC_FIRST: SortKey[] = ['date', 'rating', 'vintage', 'price'];
/** Redni broj uz strelicu smjera kad je upaljeno više sortiranja. */
const SUP = ['¹', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸'];
const COLL = new Intl.Collator('hr');
const WEB = Platform.OS === 'web';
/** Koliko se redaka po skupini crta u prvom i drugom koraku nakon promjene popisa (zatim svi do „Prikaži još”). */
const WARM = [6, 14];

type Entry = { r: Review; w: Wine };
const priceKey = (r: Review) => r.priceExact ?? (PRICES.findIndex((p) => p.id === r.price) + 0.5) * 20;
const ratingBucket = (r: Review) => (typeof r.rating !== 'number' ? 'none' : r.rating >= 4 ? 'r4' : r.rating >= 3 ? 'r3' : 'r0');
const country = (w: Wine) => w.country || w.region || '';

/** Dan analize (onako kako piše u retku): datum se uspoređuje po danu, a unutar istog dana odlučuje sljedeće sortiranje. */
function dayOf(ms: number): number {
  const d = new Date(ms);
  return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
}

/** Vrijednost analize za sortiranje. */
function sval(k: SortKey, x: Entry): number | string {
  switch (k) {
    case 'date': return dayOf(x.r.updatedAt);
    case 'rating': return typeof x.r.rating === 'number' ? x.r.rating : -1;
    case 'name': return (x.w.name || '').toLowerCase();
    case 'vintage': return x.r.year;
    case 'price': return priceKey(x.r);
    case 'country': return country(x.w).toLowerCase();
    case 'grape': return (x.w.sort || '').toLowerCase();
    case 'winery': return (x.w.producer || '').toLowerCase();
  }
}

/** Vrijednost analize za filter (tekst, uspoređuje se točno). */
function fval(k: FilterKey, x: Entry): string {
  switch (k) {
    case 'rating': return ratingBucket(x.r);
    case 'type': return x.w.type;
    case 'price': return x.r.price;
    case 'vintage': return String(x.r.year);
    case 'country': return country(x.w);
    case 'grape': return x.w.sort;
    case 'winery': return x.w.producer;
  }
}

/**
 * Uvjet popisa: odabrane vrijednosti jedne skupine filtera (analiza ima bilo koju od njih) ili vidljivost
 * (uključen je samo jedan od prekidača Javno / Privatno, pa se vide samo te analize).
 */
type Cond = { k: FilterKey; vals: string[] } | { k: 'vis'; pub: boolean };
const fits = (x: Entry, c: Cond) => (c.k === 'vis' ? x.r.public === c.pub : c.vals.includes(fval(c.k, x)));
/** Ima li barem jedna analiza sve zadane uvjete. */
const meets = (rows: Entry[], cs: Cond[]) => rows.some((x) => cs.every((c) => fits(x, c)));

/**
 * Zašto vrijednost `me` uz već upaljene uvjete ne ostavlja nijednu analizu: skupine koje SAME s njom nemaju
 * zajedničkih analiza, a ako takve nema – najmanja kombinacija skupina koja tek zajedno s njom ne ostavlja ništa.
 */
function culprits(rows: Entry[], me: Cond, others: Cond[]): { one: Cond[] } | { all: Cond[] } {
  const one = others.filter((c) => !meets(rows, [me, c]));
  if (one.length) return { one };
  // (kombinacije od dviju skupina naviše, redom kojim skupine stoje u filterima)
  const pick = (n: number, from: number, acc: Cond[]): Cond[] | null => {
    if (acc.length === n) return meets(rows, [me, ...acc]) ? null : acc;
    for (let i = from; i < others.length; i++) {
      const hit = pick(n, i + 1, [...acc, others[i]]);
      if (hit) return hit;
    }
    return null;
  };
  for (let n = 2; n <= others.length; n++) {
    const hit = pick(n, 0, []);
    if (hit) return { all: hit };
  }
  return { all: others };
}

type Tr = (key: Key, vars?: Record<string, string | number>) => string;
type Lab = (k: FilterKey, v: string) => string;

/** Vrsta vina kao pridjev uz „vina” (hr u genitivu: „crnog vina”; en: „of red wine”). */
const TYPE_ADJ: Record<WineType, Record<Lang, string>> = {
  bijelo: { hr: 'bijelog', en: 'white' },
  rose: { hr: 'rosé', en: 'rosé' },
  crno: { hr: 'crnog', en: 'red' },
  pjenusavo: { hr: 'pjenušavog', en: 'sparkling' },
  desertno: { hr: 'desertnog', en: 'dessert' }
};

/** Genitiv zemalja iz baze vina koje se ne sklanjaju po pravilu (ostale su jedna riječ na -a: Njemačka → Njemačke). */
const GEN: Record<string, string> = {
  SAD: 'SAD-a', 'Ujedinjeno Kraljevstvo': 'Ujedinjenog Kraljevstva', 'Južna Afrika': 'Južne Afrike', 'Novi Zeland': 'Novog Zelanda', 'Crna Gora': 'Crne Gore',
  Čile: 'Čilea', Cipar: 'Cipra', Meksiko: 'Meksika', Maroko: 'Maroka', Portugal: 'Portugala', Brazil: 'Brazila', Izrael: 'Izraela', Luksemburg: 'Luksemburga', Tunis: 'Tunisa'
};
/** „iz …”: genitiv zemlje ili kraja; null kad se ime ne zna sigurno skloniti (tada ostaje kako je napisano). */
function genitive(s: string): string | null {
  if (GEN[s]) return GEN[s];
  return /^[A-ZČĆĐŠŽ][a-zčćđšž]+a$/.test(s) ? s.slice(0, -1) + 'e' : null;
}

/** Što se u rečenici „Nijedna tvoja analiza {a} nije {b}.” radije stavlja uz „analiza” (vidljivost uvijek iza „nije”). */
const RANK: Record<Cond['k'], number> = { type: 0, rating: 1, grape: 2, winery: 3, vintage: 4, price: 5, country: 6, vis: 9 };

/**
 * Uvjet riječima. `a` – uz „analiza” (više vrijednosti s „ili”), `b` – iza „nije” (s „ni”).
 * Npr. a: „crnog ili rosé vina”, „s ocjenom 4 i više”; b: „iz Njemačke ni iz Italije”, „javna”.
 */
function phrase(c: Cond, pos: 'a' | 'b', t: Tr, lang: Lang, lab: Lab): string {
  if (c.k === 'vis') return t(c.pub ? 'pPublic' : 'pPrivate');
  const join = (xs: string[]) => xs.join(` ${t(pos === 'a' ? 'or' : 'nor')} `);
  const vals = c.vals;
  switch (c.k) {
    case 'type':
      return t('pType', { v: join(vals.map((v) => TYPE_ADJ[v as WineType]?.[lang] || lab('type', v).toLowerCase())) });
    case 'rating': {
      const rated = vals.filter((v) => v !== 'none');
      const parts = rated.length ? [t('pRated', { v: join(rated.map((v) => lab('rating', v))) })] : [];
      // (sama „bez ocjene” iza „nije” glasi „nije neocijenjena”, ne „nije bez ocjene”)
      if (vals.includes('none')) parts.push(t(pos === 'b' && !rated.length ? 'pUnratedB' : 'pUnratedA'));
      return join(parts);
    }
    case 'price':
      return t('pPrice', { v: join(vals.map((v) => lab('price', v))) });
    case 'vintage':
      return t('pVintage', { v: join(vals.map((v) => t('yearFmt', { v }))) });
    case 'grape':
      // (sorta sa zarezom, npr. „Chardonnay, Pinot crni”, ide u navodnike – da se ne čita kao dvije)
      return t('pGrape', { v: join(vals.map((v) => (v.includes(',') ? t('qt', { v }) : v))) });
    case 'winery':
      return t('pWinery', { v: join(vals.map((v) => t('qt', { v }))) });
    case 'country':
      return join(
        vals.map((v) => {
          const g = lang === 'hr' ? genitive(v) : v;
          return g ? t('pFrom', { v: g }) : t('pOrigin', { v: t('qt', { v }) });
        }),
      );
  }
}

/** Točan razlog zašto se vrijednost `v` skupine `k` ne može uključiti (uz ostale upaljene uvjete `others`). */
function reason(rows: Entry[], k: FilterKey, v: string, others: Cond[], t: Tr, lang: Lang, lab: Lab): string {
  const me: Cond = { k, vals: [v] };
  const r = culprits(rows, me, others);
  if ('one' in r) {
    // jedna kriva skupina: uz „analiza” stoji ono što se tamo prirodnije čita (vrsta prije ocjene prije ostalog)
    const swap = r.one.length === 1 && RANK[r.one[0].k] < RANK[k];
    const a = swap ? r.one[0] : me;
    const b = swap ? [me] : r.one;
    const s = t('whyNone', { a: phrase(a, 'a', t, lang, lab), b: b.map((c) => phrase(c, 'b', t, lang, lab)).join(` ${t('nor')} `) });
    // (berba na kraju već ima točku: „iz berbe 2019.”)
    return s.replace(/\.\.$/, '.');
  }
  // tek kombinacija: popis tih filtera (vrijednosti iste skupine s „/”)
  const items = [me, ...r.all].map((c) => (c.k === 'vis' ? t('qt', { v: t(c.pub ? 'public' : 'private') }) : c.vals.map((x) => t('qt', { v: lab(c.k as FilterKey, x) })).join(' / ')));
  const list = items.length > 1 ? `${items.slice(0, -1).join(', ')} ${t('and')} ${items[items.length - 1]}` : items[0];
  return t('whyAll', { list });
}

/** Prozorčić s razlogom: tekst i mjesto (web: u px od gornjeg ili od donjeg ruba popisa). */
type Note = { head: string; why: string; top?: number; bottom?: number };

// spremljeno stanje stiže malo nakon prvog crtanja (učitava se iz uređaja): tek tada se odabrano stavlja na početak
const onHydrated = (f: () => void) => useApp.persist?.onFinishHydration(f) ?? (() => undefined);
const isHydrated = () => useApp.persist?.hasHydrated() ?? true;

const S = StyleSheet.create({
  // prozorčić se pojavi blago (animaciju vodi preglednik)
  fade: (WEB ? { animationKeyframes: [{ from: { opacity: 0 }, to: { opacity: 1 } }], animationDuration: '160ms', animationTimingFunction: 'ease-out' } : {}) as ViewStyle
});

const summaryOf = (values: Record<string, string[]>, lang: Lang) =>
  ['svjezina', 'seceri', 'arome'].map((k) => (values[k] || []).slice(0, 2).map((v) => optionLabel(ITEM_BY_KEY[k], v.startsWith('x:') ? v.slice(2) : v, lang)).join(', ')).filter(Boolean).join(' · ');

/** Jedan redak popisa. Memoiziran: dodir na sortiranje/filter preslaže retke, a ne crta ih iznova (isti `r`, `w`, jezik). */
const ReviewRow = React.memo(function ReviewRow({ r, w, lang }: { r: Review; w: Wine; lang: Lang }) {
  const { t } = useT();
  const plain = usePlain();
  const lines = useLines();
  const setReviewPublic = useApp((s) => s.setReviewPublic);
  // vrlo velika slova (25 % i više) na uskom zaslonu: prekidač Javno / Privatno ide ispod teksta, da naziv vina dobije
  // cijelu širinu (inače se dugi nazivi lome usred riječi)
  const kk = useK();
  const stacked = useWindowDimensions().width < 400 && kk > 1.2;
  const g = (r.glass && GLASS_BY_ID[r.glass]) || defaultGlass(w.type);
  const col = wineColour(w.type, (r.values.boja || [])[0]);
  const tone = paletteFor(col, 1);
  const sum = summaryOf(r.values, lang);
  // javno ↔ privatno u svakom trenutku: oznaka uvijek svijetli u boji tog vina i kaže što je odabrano;
  // širinu drži dulja od dviju riječi (nevidljiva), pa je oznaka uvijek jednako dugačka
  const toggle = (
    <Pressable onPress={() => setReviewPublic(r.id, !r.public)} accessibilityRole="switch" accessibilityState={{ checked: r.public }} accessibilityLabel={(r.public ? t('public') : t('private')) + ' – ' + t('togglePublicHint')} hitSlop={6} {...({ dataSet: { solid: '1' } } as object)} style={({ pressed }) => ({ alignSelf: stacked ? 'flex-start' : 'auto', marginTop: stacked ? 6 : 0, minHeight: 32, paddingHorizontal: 12, borderRadius: 999, backgroundColor: tone.sel, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.7 : 1 })}>
      <Text aria-hidden style={[body(700), { fontSize: 11, height: 0, opacity: 0 }]}>{t('public').length >= t('private').length ? t('public') : t('private')}</Text>
      <Text style={[body(700), { fontSize: 11, color: tone.ink }]}>{r.public ? t('public') : t('private')}</Text>
    </Pressable>
  );
  // datum recenzije: zasebno u donjem desnom kutu kartice, uvijek u jednom retku
  const date = <T size={11} color={C.muted} numberOfLines={1} style={{ flexShrink: 0 }}>{dateLabel(r.updatedAt, lang)}</T>;
  return (
      <TapRow key={r.id} onPress={() => openPage({ pathname: '/analiza/[id]', params: { id: r.id } })} accessibilityRole="button" {...boxed(plain)} style={({ pressed }) => ({ flexDirection: 'row', gap: 12, alignItems: 'center', padding: 12, borderRadius: 16, borderWidth: 1, borderColor: lines.box, backgroundColor: plain ? 'transparent' : pressed ? C.panel2 : C.panel })}>
        <View style={{ width: 42, height: 56, borderRadius: 21, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}>
          <MiniGlass shape={g} colour={col} level={0.75} width={26} height={44} ink={C.glassInk} />
        </View>
        {r.photo ? <PhotoThumb id={r.photo} width={42} height={56} radius={8} /> : null}
        <View style={{ flex: 1, gap: 2 }}>
          <TitleRow text={`${w.name} ${r.year}`} size={19}>
            <RatingTag value={r.rating} />
          </TitleRow>
          <T size={12} color={C.muted}>{[w.producer, country(w)].filter(Boolean).join(' · ')}</T>
          {sum ? <T size={12} color={tone.text} numberOfLines={1}>{sum}</T> : null}
          {stacked ? (
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 8 }}>
              {toggle}
              {date}
            </View>
          ) : null}
        </View>
        {/* gore Javno / Privatno, dolje desno datum recenzije */}
        {stacked ? null : (
          <View style={{ alignSelf: 'stretch', alignItems: 'flex-end', justifyContent: 'space-between', gap: 8 }}>
            {toggle}
            {date}
          </View>
        )}
      </TapRow>
  );
});

export function MyReviews() {
  const { t, lang } = useT();
  const plain = usePlain();
  const lines = useLines();
  const gold = useGold();
  const myReviews = useApp((s) => s.myReviews);
  const myWines = useApp((s) => s.myWines);
  const catalog = useApp((s) => s.catalog);
  // sortiranja, filteri i prekidači Javno / Privatno stoje u spremištu: ne poništavaju se ni nakon dugog
  // izbivanja s kartice, nego tek kad se aplikacija ponovo pokrene
  const view = useApp((s) => s.podrumView);
  const setView = useApp((s) => s.setPodrumView);
  // upaljena sortiranja redom paljenja (samo poznata); nijedno = zadano (najnovije prvo)
  const sorts = useMemo(() => view.sorts.filter((s): s is Sort => SORTS.some(([k]) => k === s.k)), [view.sorts]);
  const sel = view.sel as Partial<Record<FilterKey, string[]>>;
  // javne i privatne analize: dva prekidača, oba uključena (= sve); svaki skriva ili pokazuje svoju skupinu
  const show = view.show;
  const [open, setOpen] = useState(false);
  // koliko se redaka pokazuje u svakoj skupini (svaka ima svoj „Prikaži još” na svom dnu)
  const [shown, setShown] = useState({ public: 30, private: 30 });
  // nakon promjene sortiranja, filtera ili prekidača prvo se nacrta samo početak popisa (to se jedino vidi), a
  // ostatak u idućim kadrovima – promjena se vidi odmah, bez čekanja da se nacrta svih 60 redaka
  const [warm, setWarm] = useState({ view, step: WARM.length });
  if (warm.view !== view) setWarm({ view, step: 0 });
  useEffect(() => {
    if (warm.step >= WARM.length) return;
    const id = setTimeout(() => setWarm((w) => (w.view === warm.view ? { ...w, step: w.step + 1 } : w)), 40);
    return () => clearTimeout(id);
  }, [warm]);
  const cap = warm.step < WARM.length ? WARM[warm.step] : Infinity;
  // prozorčić „ovaj filter se ne može uključiti” s razlogom
  const [note, setNote] = useState<Note | null>(null);
  // upaljena sortiranja i odabrani filteri stoje na početku svog reda, a red sortiranja je odlistan na početak.
  // Preslaže se samo dok se kartica ne vidi (odlazak na drugu karticu ili iz aplikacije) i pri pokretanju – nikad
  // odmah pri odabiru (red ne skače pod prstom) ni pri povratku, pa se preslagivanje nikad ne vidi.
  const hides = useTabHides('podrum');
  const hydrated = useSyncExternalStore(onHydrated, isHydrated, () => true);
  const [front, setFront] = useState(() => ({ hide: hides, ready: hydrated, ks: sorts.map((s) => s.k), sel }));
  if (front.hide !== hides || front.ready !== hydrated) {
    setFront({ hide: hides, ready: hydrated, ks: sorts.map((s) => s.k), sel });
    // (prozorčić iz prošlog posjeta ne čeka povratak)
    if (note) setNote(null);
  }
  const root = useRef<React.ComponentRef<typeof View> | null>(null);
  const groupEls = useRef<Partial<Record<FilterKey, HTMLElement | null>>>({});
  // rastvoreni filteri se zatvore nakon više od minute izvan kartice – i to dok se kartica još ne vidi
  useEffect(() => {
    if (!open || !hides || !WEB || typeof document === 'undefined') return;
    const id = setTimeout(() => {
      const el = root.current as unknown as HTMLElement | null;
      if (el && (document.visibilityState === 'hidden' || getComputedStyle(el).visibility === 'hidden')) setOpen(false);
    }, AWAY_MS);
    return () => clearTimeout(id);
  }, [hides, open]);
  useEffect(() => {
    if (!note) return;
    const close = () => setNote(null);
    const id = setTimeout(close, 5000);
    if (!WEB || typeof document === 'undefined') return () => clearTimeout(id);
    // dodir bilo gdje (ili kotačić miša, tipka) ga zatvori – a dodir pritom napravi i ono što inače radi
    const evs = ['pointerdown', 'wheel', 'keydown'] as const;
    evs.forEach((e) => document.addEventListener(e, close, { capture: true, passive: true }));
    return () => {
      clearTimeout(id);
      evs.forEach((e) => document.removeEventListener(e, close, true));
    };
  }, [note]);

  const rows = useMemo(() => {
    const byId = new Map(allWines(myWines, catalog).map((w) => [w.id, w]));
    return myReviews.map((r) => ({ r, w: byId.get(r.wineId) })).filter((x): x is Entry => !!x.w);
  }, [myReviews, myWines, catalog]);

  // ponuđene vrijednosti filtera: samo one koje se javljaju u mojim analizama
  const options = useMemo(() => {
    const o: Record<FilterKey, string[]> = { rating: [], type: [], price: [], vintage: [], country: [], grape: [], winery: [] };
    FILTERS.forEach(([k]) => {
      const set = new Set(rows.map((x) => fval(k, x)).filter(Boolean));
      o[k] = [...set];
    });
    o.rating = ['r4', 'r3', 'r0', 'none'].filter((v) => o.rating.includes(v));
    o.type = WINE_TYPES.map((x) => x.id).filter((v) => o.type.includes(v));
    o.price = PRICES.map((x) => x.id).filter((v) => o.price.includes(v));
    o.vintage.sort((a, b) => +b - +a);
    (['country', 'grape', 'winery'] as const).forEach((k) => o[k].sort((a, b) => a.localeCompare(b, 'hr')));
    return o;
  }, [rows]);
  const label = (k: FilterKey, v: string): string => {
    if (k === 'rating') return v === 'none' ? t('rNone') : t(v as Key);
    if (k === 'type') return WINE_TYPES.find((x) => x.id === v)?.[lang] || v;
    if (k === 'price') return PRICES.find((x) => x.id === v)?.[lang] || v;
    return v;
  };
  const nSel = FILTERS.reduce((a, [k]) => a + (sel[k]?.length || 0), 0);

  const list = useMemo(() => {
    const f = rows.filter((x) => FILTERS.every(([k]) => !sel[k]?.length || sel[k]!.includes(fval(k, x))));
    // ključevi se izračunaju jednom po analizi; usporedba ide redom upaljenih sortiranja
    const keyed = f.map((x) => ({ x, v: sorts.map((s) => sval(s.k, x)) }));
    // kad su svi ključevi jednaki: točno vrijeme analize (smjerom datuma ako je on upaljen, inače najnovije prvo)
    const date = sorts.find((s) => s.k === 'date');
    const last = date && !date.desc ? 1 : -1;
    keyed.sort((a, b) => {
      for (let i = 0; i < sorts.length; i++) {
        const ka = a.v[i];
        const kb = b.v[i];
        const c = typeof ka === 'number' && typeof kb === 'number' ? ka - kb : COLL.compare(String(ka), String(kb));
        if (c) return sorts[i].desc ? -c : c;
      }
      return (a.x.r.updatedAt - b.x.r.updatedAt) * last;
    });
    return keyed.map((q) => q.x);
  }, [rows, sel, sorts]);

  /** Dodir na sortiranje kruži: isključeno → uključeno (zadani smjer) → obrnuti smjer → isključeno. Novo upaljeno je zadnje po prednosti. */
  const cycle = (k: SortKey) => {
    const i = sorts.findIndex((s) => s.k === k);
    const first = DESC_FIRST.includes(k);
    if (i < 0) setView({ sorts: [...sorts, { k, desc: first }] });
    else if (sorts[i].desc === first) setView({ sorts: sorts.map((s, j) => (j === i ? { k, desc: !first } : s)) });
    else setView({ sorts: sorts.filter((_, j) => j !== i) });
  };

  /**
   * Gdje stoji prozorčić (web): u širini popisa, ispod dodirnutog gumba ako je on u gornjoj polovici vidljivog
   * dijela kartice, inače iznad njega – uvijek unutar vidljivog dijela. Leži u samom popisu (ne „fixed”: popis
   * koji se lista hvata takve elemente), pa ga kartica obrezuje iznad trake kartica.
   */
  const place = (k: FilterKey, v: string): Pick<Note, 'top' | 'bottom'> => {
    if (!WEB || typeof window === 'undefined') return {};
    const group = groupEls.current[k];
    const box = root.current as unknown as HTMLElement | null;
    if (!group || !box) return {};
    const name = label(k, v);
    const chip = Array.from(group.querySelectorAll('[role="button"]')).find((e) => e.getAttribute('aria-label') === name) || group;
    const c = chip.getBoundingClientRect();
    // vidljivi dio kartice: najbliži roditelj koji se lista okomito (ispod njega je traka kartica)
    let sc: HTMLElement | null = box.parentElement;
    while (sc && !/auto|scroll/.test(getComputedStyle(sc).overflowY)) sc = sc.parentElement;
    const s = sc ? sc.getBoundingClientRect() : { top: 0, bottom: window.innerHeight };
    const b = box.getBoundingClientRect();
    if ((c.top + c.bottom) / 2 < (s.top + s.bottom) / 2) return { top: Math.round(Math.max(s.top, c.bottom) + 8 - b.top) };
    return { bottom: Math.round(b.bottom - Math.min(s.bottom, c.top) + 8) };
  };

  /**
   * Vrijednost filtera: gašenje je uvijek dopušteno. Paljenje samo ako nakon njega ostane barem jedna analiza
   * (unutar skupine vrijednosti se zbrajaju, među skupinama vrijede sve zajedno); inače se ne pali, nego se
   * pokaže prozorčić s točnim razlogom.
   */
  const toggle = (k: FilterKey, v: string) => {
    if (sel[k]?.includes(v)) {
      setView({ sel: { ...sel, [k]: sel[k]!.filter((x) => x !== v) } });
      return;
    }
    const next = { ...sel, [k]: [...(sel[k] || []), v] };
    const conds: Cond[] = FILTERS.filter(([g]) => next[g]?.length).map(([g]) => ({ k: g, vals: next[g]! }));
    // uključen samo jedan od prekidača Javno / Privatno: vidi se samo ta skupina, pa se i ona računa
    if (show.pub !== show.priv) conds.push({ k: 'vis', pub: show.pub });
    if (meets(rows, conds)) {
      setView({ sel: next });
      return;
    }
    setNote({ head: t('cantOn', { v: label(k, v) }), why: reason(rows, k, v, conds.filter((c) => c.k !== k), t, lang, label), ...place(k, v) });
  };
  if (!rows.length) return null;
  const nPub = rows.filter((x) => x.r.public).length;
  const pub = show.pub ? list.filter((x) => x.r.public) : [];
  const priv = show.priv ? list.filter((x) => !x.r.public) : [];
  /**
   * Ponuđene vrijednosti filtera: one odabrane prije odlaska s kartice prve, pa ostale. (Odabrana vrijednost koje
   * među analizama više nema – npr. obrisana analiza – i dalje se vidi, da se može isključiti.)
   */
  const ordered = (k: FilterKey) => {
    const first = front.sel[k] || [];
    const all = [...options[k], ...(sel[k] || []).filter((v) => !options[k].includes(v))];
    return [...all.filter((v) => first.includes(v)), ...all.filter((v) => !first.includes(v))];
  };
  const groups: ['public' | 'private', Entry[]][] = [['public', pub], ['private', priv]];
  return (
    <View ref={root} style={{ gap: 12 }}>
      {/* javno / privatno: svaki se zasebno uključuje i isključuje; oba uključena = sve analize */}
      <Row gap={6} wrap>
        <Chip small label={`${t('public')} · ${nPub}`} on={show.pub} onPress={() => setView({ show: { ...show, pub: !show.pub } })} />
        <Chip small label={`${t('private')} · ${rows.length - nPub}`} on={show.priv} onPress={() => setView({ show: { ...show, priv: !show.priv } })} />
      </Row>
      {/* sortiranje, bez natpisa i bez znaka: samo mogućnosti. Svaka se pali i gasi, može ih biti upaljeno
          više – popis se slaže redom paljenja; upaljena nosi strelicu smjera, a kad ih je više i redni broj.
          Upaljena stoje prva slijeva (redom paljenja) – presloženo dok se kartica nije vidjela. */}
      <View accessibilityLabel={t('sortBy')} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        {/* (pri preslagivanju red se samo odlista na početak – gumbi ostaju isti i već ispunjeni; da se slože iznova,
            ispuna bi se crtala tek pri povratku na karticu, pa bi svi upaljeni gumbi „kliknuli” pred očima) */}
        <EdgeScroll home={front.hide} style={{ flex: 1 }} contentContainerStyle={{ gap: 6 }}>
          {[...front.ks.flatMap((k) => SORTS.filter(([x]) => x === k)), ...SORTS.filter(([k]) => !front.ks.includes(k))].map(([k, l]) => {
            const i = sorts.findIndex((s) => s.k === k);
            const s = i >= 0 ? sorts[i] : null;
            const many = sorts.length > 1;
            return (
              <Chip
                key={k}
                small
                label={t(l) + (s ? (s.desc ? ' ↓' : ' ↑') + (many ? SUP[i] : '') : '')}
                accessibilityLabel={s ? [t(l), t(s.desc ? 'sortDesc' : 'sortAsc'), ...(many ? [t('sortNth', { n: i + 1 })] : [])].join(', ') : undefined}
                on={!!s}
                onPress={() => cycle(k)}
              />
            );
          })}
        </EdgeScroll>
      </View>
      {/* filteri: gumb se pokaže tek kad ima po čemu filtrirati (inače bi otvorio prazan okvir) */}
      {FILTERS.some(([k]) => options[k].length > 1) || nSel ? (
      <Row gap={6} wrap>
        <Chip small action expanded={open} dashed={!nSel} on={nSel > 0} label={t('filters') + (nSel ? ` · ${nSel}` : '') + (open ? ' ▴' : ' ▾')} onPress={() => setOpen(!open)} />
        {nSel ? <Chip small action label={t('clearFilters')} onPress={() => setView({ sel: {} })} /> : null}
      </Row>
      ) : null}
      {open ? (
        <View {...boxed(plain)} style={{ gap: 10, padding: 12, borderRadius: 14, backgroundColor: plain ? 'transparent' : C.panel, borderWidth: 1, borderColor: lines.box }}>
          {FILTERS.filter(([k]) => options[k].length > 1 || sel[k]?.length).map(([k, l]) => (
            <View
              key={k}
              ref={(el) => {
                groupEls.current[k] = el as unknown as HTMLElement | null;
              }}
              style={{ gap: 6 }}
            >
              <T size={11} w={700} color={C.muted} style={{ letterSpacing: 1.2 }}>{t(l).toUpperCase()}</T>
              <Row gap={6} wrap style={{ rowGap: 6 }}>
                {/* (dug naziv, npr. vinarije s adresom, prelomi se unutar ploče) */}
                {ordered(k).map((v) => <Chip key={v} small wrap label={label(k, v)} on={!!sel[k]?.includes(v)} onPress={() => toggle(k, v)} />)}
              </Row>
            </View>
          ))}
        </View>
      ) : null}
      {!pub.length && !priv.length ? <T size={13} color={C.muted}>{t('noMatch')}</T> : null}
      {/* dvije skupine: javne pa privatne analize (oznaka uz analizu je premješta u drugu skupinu) */}
      {groups.map(([key, items]) =>
        items.length ? (
          <View key={key} style={{ gap: 10 }}>
            <T size={11} w={700} color={C.muted} style={{ letterSpacing: 1.6 }}>{t(key).toUpperCase()} · {items.length}</T>
            {items.slice(0, Math.min(shown[key], cap)).map(({ r, w }) => <ReviewRow key={r.id} r={r} w={w} lang={lang} />)}
            {items.length > shown[key] ? <Chip dashed action label={t('showMore', { n: items.length - shown[key] })} onPress={() => setShown((q) => ({ ...q, [key]: q[key] + 30 }))} /> : null}
          </View>
        ) : null,
      )}
      {/* prozorčić: filter se ne može uključiti jer ne bi ostala nijedna analiza – i točno zašto. Lebdi uz dodirnuti
          gumb preko popisa (ništa ne pomiče, ne prekriva traku kartica); zatvara ga dodir bilo gdje ili sam nakon 5 s. */}
      {note ? (
        <Pressable
          onPress={() => setNote(null)}
          focusable={false}
          accessibilityRole="alert"
          {...({ dataSet: { solid: '1' } } as object)}
          style={[
            { position: 'absolute', left: 0, right: 0, ...(note.bottom !== undefined ? { bottom: note.bottom } : { top: note.top ?? 0 }) },
            { zIndex: 40, gap: 4, paddingVertical: 12, paddingHorizontal: 14, borderRadius: 16, borderWidth: 1, borderColor: gold, backgroundColor: C.panel, shadowColor: '#000', shadowOpacity: 0.55, shadowRadius: 18, shadowOffset: { width: 0, height: 8 } },
            S.fade,
          ]}
        >
          <Text style={[body(700), { fontSize: 14, lineHeight: 19, color: gold }]}>{note.head}</Text>
          <Text style={[body(500), { fontSize: 13, lineHeight: 19, color: C.text }]}>{note.why}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}
