import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { ITEM_BY_KEY, optionLabel, PRICES, WINE_TYPES } from '../data/form';
import { defaultGlass, GLASS_BY_ID, wineColour } from '../data/glasses';
import { Key, useT } from '../i18n';
import type { Review, Wine } from '../logic/types';
import { allWines, useApp } from '../store';
import { body, C, paletteFor } from '../theme';
import { MiniGlass } from './Glass';
import { PhotoThumb } from './parts';
import { Chip, H, RatingTag, Row, T, TapRow, usePlain, PLAIN_LINE, SlideChips } from './ui';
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
  const myReviews = useApp((s) => s.myReviews);
  const myWines = useApp((s) => s.myWines);
  const catalog = useApp((s) => s.catalog);
  const setReviewPublic = useApp((s) => s.setReviewPublic);
  const [vis, setVis] = useState<'all' | 'pub' | 'priv'>('all');
  const [sort, setSort] = useState<{ k: SortKey; desc: boolean }>({ k: 'date', desc: true });
  const [open, setOpen] = useState(false);
  const [sel, setSel] = useState<Partial<Record<FilterKey, string[]>>>({});
  const [shown, setShown] = useState(30);

  const rows = useMemo(() => {
    const byId = new Map(allWines(myWines, catalog).map((w) => [w.id, w]));
    return myReviews.map((r) => ({ r, w: byId.get(r.wineId) })).filter((x): x is Entry => !!x.w);
  }, [myReviews, myWines, catalog]);
  const nPub = rows.filter((x) => x.r.public).length;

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
    const f = rows.filter((x) => (vis === 'all' || (vis === 'pub') === x.r.public) && FILTERS.every(([k]) => !sel[k]?.length || sel[k]!.includes(fval(k, x))));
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
  }, [rows, vis, sel, sort]);

  const toggle = (k: FilterKey, v: string) => setSel((s) => ({ ...s, [k]: s[k]?.includes(v) ? s[k]!.filter((x) => x !== v) : [...(s[k] || []), v] }));
  const summary = (values: Record<string, string[]>) =>
    ['svjezina', 'seceri', 'arome'].map((k) => (values[k] || []).slice(0, 2).map((v) => optionLabel(ITEM_BY_KEY[k], v.startsWith('x:') ? v.slice(2) : v, lang)).join(', ')).filter(Boolean).join(' · ');

  if (!rows.length) return null;
  return (
    <View style={{ gap: 12 }}>
      {/* javno / privatno */}
      <SlideChips
        small
        items={[
          { id: 'all', label: `${t('allShort')} · ${rows.length}` },
          { id: 'pub', label: `${t('public')} · ${nPub}` },
          { id: 'priv', label: `${t('private')} · ${rows.length - nPub}` },
        ]}
        value={vis}
        onPick={(v) => setVis(v as typeof vis)}
      />
      {/* sortiranje: dodir na odabrano okrene smjer */}
      <View style={{ gap: 6 }}>
        <T size={11} w={700} color={C.muted} style={{ letterSpacing: 1.2 }}>{t('sortBy').toUpperCase()}</T>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
          <SlideChips
            small
            wrap={false}
            items={SORTS.map(([k, l]) => ({ id: k, label: t(l) + (sort.k === k ? (sort.desc ? ' ↓' : ' ↑') : '') }))}
            value={sort.k}
            onPick={(id) => {
              const k = id as typeof sort.k;
              setSort((s) => (s.k === k ? { k, desc: !s.desc } : { k, desc: k === 'date' || k === 'rating' || k === 'vintage' || k === 'price' }));
            }}
          />
        </ScrollView>
      </View>
      {/* filteri: gumb se pokaže tek kad ima po čemu filtrirati (inače bi otvorio prazan okvir) */}
      {FILTERS.some(([k]) => options[k].length > 1) || nSel ? (
      <Row gap={6} wrap>
        <Chip small dashed={!nSel} on={nSel > 0} label={t('filters') + (nSel ? ` · ${nSel}` : '') + (open ? ' ▴' : ' ▾')} onPress={() => setOpen(!open)} />
        {nSel ? <Chip small label={t('clearFilters')} onPress={() => setSel({})} /> : null}
      </Row>
      ) : null}
      {open ? (
        <View style={{ gap: 10, padding: 12, borderRadius: 14, backgroundColor: plain ? 'transparent' : C.panel, borderWidth: 1, borderColor: plain ? PLAIN_LINE : C.line }}>
          {FILTERS.filter(([k]) => options[k].length > 1 || sel[k]?.length).map(([k, l]) => (
            <View key={k} style={{ gap: 6 }}>
              <T size={11} w={700} color={C.muted} style={{ letterSpacing: 1.2 }}>{t(l).toUpperCase()}</T>
              <Row gap={6} wrap style={{ rowGap: 6 }}>
                {options[k].map((v) => <Chip key={v} small label={label(k, v)} on={!!sel[k]?.includes(v)} onPress={() => toggle(k, v)} />)}
              </Row>
            </View>
          ))}
        </View>
      ) : null}
      {!list.length ? <T size={13} color={C.muted}>{t('noMatch')}</T> : null}
      {list.slice(0, shown).map(({ r, w }) => {
        const g = (r.glass && GLASS_BY_ID[r.glass]) || defaultGlass(w.type);
        const col = wineColour(w.type, (r.values.boja || [])[0]);
        return (
          <TapRow key={r.id} onPress={() => openPage({ pathname: '/analiza/[id]', params: { id: r.id } })} accessibilityRole="button" style={({ pressed }) => ({ flexDirection: 'row', gap: 12, alignItems: 'center', padding: 12, borderRadius: 16, borderWidth: 1, borderColor: plain ? PLAIN_LINE : C.line, backgroundColor: plain ? 'transparent' : pressed ? C.panel2 : C.panel })}>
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
              {summary(r.values) ? <T size={12} color={paletteFor(col, 1).text} numberOfLines={1}>{summary(r.values)}</T> : null}
            </View>
            {/* javno ↔ privatno u svakom trenutku */}
            <Pressable onPress={() => setReviewPublic(r.id, !r.public)} accessibilityRole="switch" accessibilityState={{ checked: r.public }} accessibilityLabel={(r.public ? t('public') : t('private')) + ' – ' + t('togglePublicHint')} hitSlop={6} style={({ pressed }) => ({ minHeight: 32, paddingHorizontal: 10, borderRadius: 999, borderWidth: 1, borderColor: r.public ? C.gold : C.chipLine, backgroundColor: r.public ? C.gold + '22' : 'transparent', justifyContent: 'center', opacity: pressed ? 0.7 : 1 })}>
              <Text style={[body(700), { fontSize: 11, color: r.public ? C.gold : C.muted }]}>{r.public ? t('public') : t('private')}</Text>
            </Pressable>
          </TapRow>
        );
      })}
      {list.length > shown ? <Chip dashed label={t('showMore', { n: list.length - shown })} onPress={() => setShown(shown + 30)} /> : null}
    </View>
  );
}
