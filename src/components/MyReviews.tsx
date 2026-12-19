import React, { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useTabVisits } from '../logic/tabAway';
import { EdgeScroll } from './EdgeScroll';
import { ITEM_BY_KEY, optionLabel, PRICES, WINE_TYPES } from '../data/form';
import { defaultGlass, GLASS_BY_ID, wineColour } from '../data/glasses';
import { Key, useT } from '../i18n';
import type { Review, Wine } from '../logic/types';
import { allWines, useApp } from '../store';
import { body, C, paletteFor } from '../theme';
import { MiniGlass } from './Glass';
import { PhotoThumb } from './parts';
import { boxed, Chip, H, RatingTag, Row, T, TapRow, usePlain, useLines } from './ui';
import { openPage } from '../logic/nav';

// Popis vlastitih analiza (Podrum i kartica Analiza): Sve / Javno / Privatno, sortiranje, osnovni filteri,
// a svaka se analiza u bilo kojem trenutku prebaci iz javne u privatnu i obratno.

type SortKey = 'date' | 'rating' | 'name' | 'vintage' | 'price' | 'country' | 'grape' | 'winery';
const SORTS: [SortKey, Key][] = [['date', 'sDate'], ['rating', 'sRating'], ['name', 'sName'], ['vintage', 'sVintage'], ['price', 'sPrice'], ['country', 'sCountry'], ['grape', 'sGrape'], ['winery', 'sWinery']];
type FilterKey = 'rating' | 'type' | 'price' | 'vintage' | 'country' | 'grape' | 'winery';
const FILTERS: [FilterKey, Key][] = [['rating', 'sRating'], ['type', 'sType'], ['price', 'sPrice'], ['vintage', 'sVintage'], ['country', 'sCountry'], ['grape', 'sGrape'], ['winery', 'sWinery']];

type Entry = { r: Review; w: Wine };
const priceKey = (r: Review) => r.priceExact ?? (PRICES.findIndex((p) => p.id === r.price) + 0.5) * 20;
const ratingBucket = (r: Review) => (typeof r.rating !== 'number' ? 'none' : r.rating >= 4 ? 'r4' : r.rating >= 3 ? 'r3' : 'r0');
const country = (w: Wine) => w.country || w.region || '';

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

export function MyReviews() {
  const { t, lang } = useT();
  const plain = usePlain();
  const lines = useLines();
  const myReviews = useApp((s) => s.myReviews);
  const myWines = useApp((s) => s.myWines);
  const catalog = useApp((s) => s.catalog);
  const setReviewPublic = useApp((s) => s.setReviewPublic);
  const [sort, setSort] = useState<{ k: SortKey; desc: boolean }>({ k: 'date', desc: true });
  const [open, setOpen] = useState(false);
  const [sel, setSel] = useState<Partial<Record<FilterKey, string[]>>>({});
  // javne i privatne analize: dva prekidača, oba uključena (= sve); svaki skriva ili pokazuje svoju skupinu
  const [show, setShow] = useState({ pub: true, priv: true });
  // odabrano sortiranje i odabrani filteri se pri povratku na Podrum (nakon odlaska s njega) premjeste na početak
  // svog reda – ne odmah pri odabiru, da red ne skače pod prstom
  const visits = useTabVisits('podrum');
  const [front, setFront] = useState<{ visit: number; k: SortKey; sel: Partial<Record<FilterKey, string[]>> }>({ visit: visits, k: 'date', sel: {} });
  if (front.visit !== visits) setFront({ visit: visits, k: sort.k, sel });
  // koliko se redaka pokazuje u svakoj skupini (svaka ima svoj „Prikaži još” na svom dnu)
  const [shown, setShown] = useState({ public: 30, private: 30 });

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
  const nSel = Object.values(sel).reduce((a, l) => a + (l?.length || 0), 0);

  const list = useMemo(() => {
    const f = rows.filter((x) => FILTERS.every(([k]) => !sel[k]?.length || sel[k]!.includes(fval(k, x))));
    const key = (x: Entry): number | string => {
      switch (sort.k) {
        case 'date': return x.r.updatedAt;
        case 'rating': return typeof x.r.rating === 'number' ? x.r.rating : -1;
        case 'name': return x.w.name.toLowerCase();
        case 'vintage': return x.r.year;
        case 'price': return priceKey(x.r);
        case 'country': return country(x.w).toLowerCase();
        case 'grape': return x.w.sort.toLowerCase();
        case 'winery': return x.w.producer.toLowerCase();
      }
    };
    const dir = sort.desc ? -1 : 1;
    return [...f].sort((a, b) => {
      const ka = key(a);
      const kb = key(b);
      const c = typeof ka === 'number' ? (ka as number) - (kb as number) : String(ka).localeCompare(String(kb), 'hr');
      return c * dir || b.r.updatedAt - a.r.updatedAt;
    });
  }, [rows, sel, sort]);

  const toggle = (k: FilterKey, v: string) => setSel((s) => ({ ...s, [k]: s[k]?.includes(v) ? s[k]!.filter((x) => x !== v) : [...(s[k] || []), v] }));
  const summary = (values: Record<string, string[]>) =>
    ['svjezina', 'seceri', 'arome'].map((k) => (values[k] || []).slice(0, 2).map((v) => optionLabel(ITEM_BY_KEY[k], v.startsWith('x:') ? v.slice(2) : v, lang)).join(', ')).filter(Boolean).join(' · ');

  if (!rows.length) return null;
  const nPub = rows.filter((x) => x.r.public).length;
  const pub = show.pub ? list.filter((x) => x.r.public) : [];
  const priv = show.priv ? list.filter((x) => !x.r.public) : [];
  /** Ponuđene vrijednosti filtera: one odabrane prije odlaska s Podruma prve, pa ostale. */
  const ordered = (k: FilterKey) => {
    const first = front.sel[k] || [];
    return [...options[k].filter((v) => first.includes(v)), ...options[k].filter((v) => !first.includes(v))];
  };
  const groups: ['public' | 'private', Entry[]][] = [['public', pub], ['private', priv]];
  const row = ({ r, w }: Entry) => {
        const g = (r.glass && GLASS_BY_ID[r.glass]) || defaultGlass(w.type);
        const col = wineColour(w.type, (r.values.boja || [])[0]);
        const tone = paletteFor(col, 1);
        return (
          <TapRow key={r.id} onPress={() => openPage({ pathname: '/analiza/[id]', params: { id: r.id } })} accessibilityRole="button" {...boxed(plain)} style={({ pressed }) => ({ flexDirection: 'row', gap: 12, alignItems: 'center', padding: 12, borderRadius: 16, borderWidth: 1, borderColor: lines.box, backgroundColor: plain ? 'transparent' : pressed ? C.panel2 : C.panel })}>
            <View style={{ width: 42, height: 56, borderRadius: 21, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}>
              <MiniGlass shape={g} colour={col} level={0.75} width={26} height={44} ink={C.glassInk} />
            </View>
            {r.photo ? <PhotoThumb id={r.photo} width={42} height={56} radius={8} /> : null}
            <View style={{ flex: 1, gap: 2 }}>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}>
                <H size={19}>{w.name} {r.year}</H>
                <RatingTag value={r.rating} />
              </View>
              <T size={12} color={C.muted}>{[w.producer, country(w), new Date(r.updatedAt).toLocaleDateString(lang === 'hr' ? 'hr-HR' : 'en-GB')].filter(Boolean).join(' · ')}</T>
              {summary(r.values) ? <T size={12} color={tone.text} numberOfLines={1}>{summary(r.values)}</T> : null}
            </View>
            {/* javno ↔ privatno u svakom trenutku: oznaka uvijek svijetli u boji tog vina i kaže što je odabrano;
                širinu drži dulja od dviju riječi (nevidljiva), pa je oznaka uvijek jednako dugačka */}
            <Pressable onPress={() => setReviewPublic(r.id, !r.public)} accessibilityRole="switch" accessibilityState={{ checked: r.public }} accessibilityLabel={(r.public ? t('public') : t('private')) + ' – ' + t('togglePublicHint')} hitSlop={6} {...({ dataSet: { solid: '1' } } as object)} style={({ pressed }) => ({ minHeight: 32, paddingHorizontal: 12, borderRadius: 999, backgroundColor: tone.sel, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.7 : 1 })}>
              <Text aria-hidden style={[body(700), { fontSize: 11, height: 0, opacity: 0 }]}>{t('public').length >= t('private').length ? t('public') : t('private')}</Text>
              <Text style={[body(700), { fontSize: 11, color: tone.ink }]}>{r.public ? t('public') : t('private')}</Text>
            </Pressable>
          </TapRow>
        );
      };
  return (
    <View style={{ gap: 12 }}>
      {/* javno / privatno: svaki se zasebno uključuje i isključuje; oba uključena = sve analize */}
      <Row gap={6} wrap>
        <Chip small label={`${t('public')} · ${nPub}`} on={show.pub} onPress={() => setShow((q) => ({ ...q, pub: !q.pub }))} />
        <Chip small label={`${t('private')} · ${rows.length - nPub}`} on={show.priv} onPress={() => setShow((q) => ({ ...q, priv: !q.priv }))} />
      </Row>
      {/* sortiranje, bez natpisa: znak poredanih crta pa mogućnosti; odabrana nosi strelicu smjera (dodir na nju
          ga okrene), a nakon odlaska s Podruma i povratka stoji prva slijeva */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Svg width={18} height={18} viewBox="0 0 18 18" accessibilityLabel={t('sortBy')}>
          <Path d="M2 4.5h14M2 9h9.5M2 13.5h5" stroke={C.muted} strokeWidth={1.7} strokeLinecap="round" fill="none" />
        </Svg>
        {/* (pri povratku je odabrano sortiranje prvo – red kreće od početka, inače bi ono ostalo lijevo izvan vidljivog) */}
        <EdgeScroll key={`sort${front.visit}`} style={{ flex: 1 }} contentContainerStyle={{ gap: 6 }}>
          {[...SORTS.filter(([k]) => k === front.k), ...SORTS.filter(([k]) => k !== front.k)].map(([k, l]) => (
            <Chip key={k} small label={t(l) + (sort.k === k ? (sort.desc ? ' ↓' : ' ↑') : '')} on={sort.k === k} onPress={() => setSort((s) => (s.k === k ? { k, desc: !s.desc } : { k, desc: k === 'date' || k === 'rating' || k === 'vintage' || k === 'price' }))} />
          ))}
        </EdgeScroll>
      </View>
      {/* filteri: gumb se pokaže tek kad ima po čemu filtrirati (inače bi otvorio prazan okvir) */}
      {FILTERS.some(([k]) => options[k].length > 1) || nSel ? (
      <Row gap={6} wrap>
        <Chip small action expanded={open} dashed={!nSel} on={nSel > 0} label={t('filters') + (nSel ? ` · ${nSel}` : '') + (open ? ' ▴' : ' ▾')} onPress={() => setOpen(!open)} />
        {nSel ? <Chip small action label={t('clearFilters')} onPress={() => setSel({})} /> : null}
      </Row>
      ) : null}
      {open ? (
        <View {...boxed(plain)} style={{ gap: 10, padding: 12, borderRadius: 14, backgroundColor: plain ? 'transparent' : C.panel, borderWidth: 1, borderColor: lines.box }}>
          {FILTERS.filter(([k]) => options[k].length > 1 || sel[k]?.length).map(([k, l]) => (
            <View key={k} style={{ gap: 6 }}>
              <T size={11} w={700} color={C.muted} style={{ letterSpacing: 1.2 }}>{t(l).toUpperCase()}</T>
              <Row gap={6} wrap style={{ rowGap: 6 }}>
                {ordered(k).map((v) => <Chip key={v} small label={label(k, v)} on={!!sel[k]?.includes(v)} onPress={() => toggle(k, v)} />)}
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
            {items.slice(0, shown[key]).map(row)}
            {items.length > shown[key] ? <Chip dashed action label={t('showMore', { n: items.length - shown[key] })} onPress={() => setShown((q) => ({ ...q, [key]: q[key] + 30 }))} /> : null}
          </View>
        ) : null,
      )}
    </View>
  );
}
