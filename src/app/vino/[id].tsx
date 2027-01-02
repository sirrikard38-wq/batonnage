import { router, useLocalSearchParams } from 'expo-router';
import React, { memo, useCallback, useMemo, useRef, useState } from 'react';
import { Image, Pressable, useWindowDimensions, View, ViewInstance } from 'react-native';
import { Text } from '../../components/Txt';
import { EdgeScroll } from '../../components/EdgeScroll';
import { BatonScroll } from '../../components/BatonScroll';
import { dateLabel } from '../../logic/date';
import { openPage, pageBack } from '../../logic/nav';
import { PageBackground } from '../../components/LiveBackground';
import { lookFromReviews } from '../../logic/wineLook';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SutonStage } from '../../components/SutonStage';
import { makeStage } from '../../logic/stage';
import { MiniGlass } from '../../components/Glass';
import { fullImage, PhotoViewer } from '../../components/PhotoViewer';
import { makePosChannel, OwnPhoto, Pager, PhotoThumb } from '../../components/parts';
import { PlanChip } from '../../components/Planned';
import { StatRow } from '../../components/StatRow';
import { VINE_PAD } from '../../components/Vine';
import { nextStage, PourStage } from '../../components/Spill';
import { useColourFade } from '../../components/useColourFade';
import { useSwipeBack } from '../../components/useSwipeBack';
import { Rub } from '../../components/rub';
import { Btn, Chip, DemoTag, FitLine, H, Row, T, Tone, TapRow, TitleRow, RatingTag, useFills, useLevelFit, useLines } from '../../components/ui';
import { CATEGORIES, Item, Level, LEVELS, PRICES, tr, visibleItems, WINE_TYPES, WineType } from '../../data/form';
import { defaultGlass, GLASS_BY_ID, wineColour } from '../../data/glasses';
import { sourceNames } from '../../data/izvori';
import { mark } from '../../data/savjeti';
import { useT, reviewsLabel } from '../../i18n';
import { itemStat, wineSummary } from '../../logic/stats';
import { allWines, reviewsByWine, useApp, ratingsByWine } from '../../store';
import type { Review } from '../../logic/types';
import { body, C, MAX_W, paletteFor } from '../../theme';

const itemD = (i: number) => Math.min(1, 0.3 + 0.15 * i);

/**
 * Stranica jedne kategorije (naslov i stavke). Kroz sve stavke ide JEDNA loza-puzavica: kreće slijeva na vrhu,
 * u svakoj stavci prelazi preko širine s grozdovima i niz rub se spušta do sljedeće (stavke naizmjence počinju
 * slijeva i zdesna); svaka stavka crta svoj dio, a stavke se dodiruju (bez razmaka), pa je loza neprekinuta.
 * Zapamćena: crta se iznova samo kad se promijene njezini podaci (odabrano godište, razina, boja, faza neke
 * stavke) – ne i kad se samo prelista na drugu kategoriju.
 */
const CatPage = memo(function CatPage({ c, items, sel, type, active, stages, onToggle, colour, vineW }: { c: number; items: Item[]; sel: Review[]; type: WineType; active: string[]; stages: Record<string, PourStage>; onToggle: (key: string) => void; colour: string; vineW: number }) {
  const { t, lang } = useT();
  const its = useMemo(() => items.filter((i) => i.cat === c), [items, c]);
  const stats = useMemo(() => its.map((item) => itemStat(item, sel, type)), [its, sel, type]);
  const nf = its.filter((i) => active.includes(i.key)).length;
  const noData = t('noData');
  return (
    <View style={{ paddingHorizontal: VINE_PAD, paddingTop: 12, paddingBottom: 24, alignItems: 'center' }}>
      <Tone d={0.2}>
        <View style={{ alignItems: 'center', gap: 2, marginBottom: 4 }}>
          <H size={28} {...({ dataSet: { naslov: '' } } as object)}>{tr(CATEGORIES[c], lang)}</H>
          <T size={12} color={C.muted}>{its.length} {t('items')}{nf ? ` · ${nf} ${t('fromFilter')}` : ''}</T>
        </View>
      </Tone>
      {its.map((item, idx) => (
        <Tone key={item.key} d={itemD(idx)}>
          <StatRow item={item} stat={stats[idx]} filtered={active.includes(item.key)} stage={stages[item.key] || 0} onToggle={onToggle} lang={lang} noData={noData} colour={colour} vineW={vineW} idx={idx} count={its.length} />
        </Tone>
      ))}
    </View>
  );
});

export default function WinePage() {
  // povlačenje udesno: natrag na ono što je otvorilo vino (po vrhu s čašom i po stranicama listaju se kategorije, u krug)
  useSwipeBack();
  const top = useRef<ViewInstance>(null);
  const lines = useLines();
  const { t, lang, zn } = useT();
  const insets = useSafeAreaInsets();
  const width = Math.min(useWindowDimensions().width, MAX_W);
  const { id, saved } = useLocalSearchParams<{ id: string; saved?: string }>();
  const myWines = useApp((s) => s.myWines);
  const catalog = useApp((s) => s.catalog);
  const catalogState = useApp((s) => s.catalogState);
  const myReviews = useApp((s) => s.myReviews);
  const active = useApp((s) => s.search.active);
  const startReview = useApp((s) => s.startReview);
  // etiketa skenirana u Traži ide u sljedeću novu analizu – i kad je prepoznato krivo vino pa se otvori drugo
  const scanPhoto = useApp((s) => s.scanPhoto);
  const wine = useMemo(() => allWines(myWines, catalog).find((w) => w.id === id), [myWines, catalog, id]);
  const type = wine?.type;
  const revs = useMemo(() => reviewsByWine(myReviews).get(id) || [], [myReviews, id]);
  const [year, setYear] = useState<number | null>(null);
  // odabrano godište (ili sva): zbroj i stavke računaju se samo kad se ono promijeni
  const sel = useMemo(() => (year ? revs.filter((r) => r.year === year) : revs), [revs, year]);
  const sum = useMemo(() => wineSummary(sel), [sel]);
  // čaša u pozadini: ovo vino kako ga opisuju analize (odabrane berbe) – boja, bistroća, suze, mjehurići
  const look = useMemo(() => (type ? lookFromReviews(type, sel, sum.glass) : undefined), [type, sel, sum.glass]);
  // vrh stranice: čaša u pozadini stoji iza njega, kategorije su u kutovima („Suton”)
  const [stage] = useState(makeStage);
  const allSum = useMemo(() => wineSummary(revs), [revs]);
  // razina (kao u recenziji): prikazane su samo stavke te razine i nižih; zadano ona iz recenzije
  const draftLevel = useApp((s) => s.draft.level);
  const [lvl, setLvl] = useState<Level>(draftLevel);
  const items = useMemo(() => (type ? visibleItems(type, lvl) : []), [type, lvl]);
  const firstCat = items.find((i) => active.includes(i.key))?.cat ?? 0;
  const [cat, setCat] = useState<number>(firstCat);
  // ikona boce i čaše uz svaku stavku: faza 0–3 u krug (kao u analizi)
  const [stages, setStages] = useState<Record<string, PourStage>>({});
  const toggle = useCallback((key: string) => setStages((st) => ({ ...st, [key]: nextStage(st[key] || 0) })), []);
  const [viewer, setViewer] = useState(false);
  const [ownUri, setOwnUri] = useState<string | null>(null);
  const [pos] = useState(makePosChannel);

  // boja (medijan boje odabranih berbi) se pri promjeni glatko pretopi
  const fadeTarget = type ? wineColour(type, sum.boja || undefined) : '#E8CF6A';
  const colour = useColourFade(fadeTarget);
  const fills = useFills({ pal: paletteFor(colour, 1) });
  // četiri stranice kategorija: iste dok se ne promijene podaci (listanje kategorija ih ne gradi iznova)
  const pages = useMemo(
    () => (type ? [0, 1, 2, 3].map((c) => <CatPage key={c} c={c} items={items} sel={sel} type={type} active={active} stages={stages} onToggle={toggle} colour={colour} vineW={width - 2 * VINE_PAD} />) : []),
    [type, items, sel, active, stages, toggle, colour, width],
  );
  const mine = useMemo(() => myReviews.filter((r) => r.wineId === id), [myReviews, id]);
  // vlastite fotografije ovog vina (iz recenzija), najnovije prve
  const ownPhotos = useMemo(() => Array.from(new Set([...revs].sort((x, y) => y.updatedAt - x.updatedAt).map((r) => r.photo).filter(Boolean) as string[])), [revs]);
  const dialLabels = useMemo(() => CATEGORIES.map((c) => tr(c, lang)), [lang]);

  // razine u retku (širina minus rubovi 12 + 12, uz natpis razmak 4 + 4): uz velika slova na uskom zaslonu svaka
  // dobije koliko joj treba, a po potrebi se slova smanje
  const lvFit = useLevelFit(LEVELS.map((lv) => tr(lv, lang)), width - 24, [8, 8, 8]);

  if (!wine) {
    return (
      <View style={{ flex: 1, paddingTop: insets.top + 40, alignItems: 'center', gap: 16 }}>
        <T>{catalogState === 'loading' || catalogState === 'idle' ? t('catalogLoading') : t('wineNotFound')}</T>
        <Btn label={t('back')} onPress={() => router.replace('/')} />
      </View>
    );
  }
  const price = PRICES.find((p) => p.id === sum.price);
  const dots = [0, 1, 2, 3].map((c) => items.some((i) => i.cat === c && active.includes(i.key)));
  const typeLabel = WINE_TYPES.find((x) => x.id === wine.type);
  const pFar = paletteFor(colour, 1);

  return (
    // u pozadini čaša baš ovog vina, kako ga u prosjeku opisuju analize
    <PageBackground kind="vino" look={look} stage={stage}>
    <Tone wine={colour} d={1}>
    <BatonScroll key={id} contentContainerStyle={{ paddingTop: insets.top, paddingBottom: insets.bottom + 28 }}>
      <View style={{ paddingHorizontal: 20, paddingTop: 12, gap: 6 }}>
        <Row gap={10}>
          <Pressable {...mark('natrag')} onPress={() => pageBack()} accessibilityRole="button" accessibilityLabel={t('back')} style={{ width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: lines.chip, backgroundColor: fills.button(), alignItems: 'center', justifyContent: 'center' }}>
            <T size={18}>←</T>
            <Rub line={lines.chip} />
          </Pressable>
          {/* analiza ovog vina: na vrhu, uz strelicu, kao „Spremi analizu” u samoj analizi (vlasnik, 30. 12.) */}
          <View {...mark('nova-ovog')} style={{ flexShrink: 1 }}>
            <Btn label={t('newReviewOfWine')} onPress={() => { startReview(wine.id, scanPhoto, false); /* analiza iznad stranice vina: natrag vraća na ovo vino */ openPage('/analiza/nova'); }} style={{ minHeight: 44, paddingHorizontal: 18 }} />
          </View>
        </Row>
        {/* spremi vino u „Planirano analizirati” (Podrum) */}
        <PlanChip wine={wine} />
        {saved ? <T size={13} color={pFar.selText} w={700}>{t('saved')}</T> : null}
        {scanPhoto ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <PhotoThumb id={scanPhoto} width={30} height={40} radius={6} />
            <T size={12} color={C.muted} style={{ flex: 1 }}>{t('scanForWine')}</T>
          </View>
        ) : null}
        {wine.img ? (
          // fotografija butelje iz baze vina
          <Pressable onPress={() => setViewer(true)} accessibilityRole="button" accessibilityLabel={wine.name} style={{ alignItems: 'center', paddingTop: 4 }}>
            <Image source={{ uri: wine.img }} style={{ width: 150, height: 200, borderRadius: 12 }} resizeMode="contain" />
          </Pressable>
        ) : null}
        {/* naziv i pored njega prosječna ocjena svih analiza (preduga riječ naziva smanji slova, ne izlazi preko ruba) */}
        <TitleRow text={wine.name} size={34} gap={10} style={{ marginTop: 6 }}>
          <RatingTag value={ratingsByWine(myReviews).get(wine.id)} size={16} />
        </TitleRow>
        {wine.demo ? <DemoTag /> : null}
        <T size={13} color={C.muted}>{[wine.producer, wine.sort, wine.region, typeLabel ? typeLabel[lang] : ''].filter(Boolean).join(' · ')}</T>
        {!revs.length ? <T size={13} color={pFar.selText}>{t('noReviewsYet')}</T> : null}
        {/* izvor podataka: uvijek u jednom retku (slova se po potrebi smanje) */}
        {wine.src ? <FitLine text={wine.from ? t('wineSource', { list: sourceNames(wine.from, lang) }) : t('offCredit')} size={10.5} color={C.muted} center={false} /> : null}
        {/* arhiva fotografija vina: slika iz baze i fotografije iz recenzija */}
        {ownPhotos.length ? (
          <View style={{ gap: 6, paddingTop: 2 }}>
            <T size={11} w={700} color={C.muted} style={{ letterSpacing: 1.4 }}>{t('photoArchive').toUpperCase()} · {ownPhotos.length + (wine.img ? 1 : 0)}</T>
            <EdgeScroll contentContainerStyle={{ gap: 8 }}>
              {wine.img ? (
                <Pressable onPress={() => setViewer(true)} accessibilityRole="button" accessibilityLabel={wine.name} style={{ width: 54, height: 72, borderRadius: 8, overflow: 'hidden', backgroundColor: '#FFFFFF' }}>
                  <Image source={{ uri: wine.thumb || wine.img }} style={{ width: 54, height: 72 }} resizeMode="contain" />
                </Pressable>
              ) : null}
              {ownPhotos.map((id) => <OwnPhoto key={id} id={id} width={54} height={72} onOpen={setOwnUri} />)}
            </EdgeScroll>
          </View>
        ) : null}
        <PhotoViewer uri={viewer && wine.img ? fullImage(wine.img) || wine.img : ownUri} fallback={viewer ? wine.img : undefined} caption={viewer ? t('offCredit') : undefined} onClose={() => { setViewer(false); setOwnUri(null); }} />
        <Tone d={0.8}>
        <Row wrap gap={6} style={{ paddingTop: 4 }}>
          <Chip small label={`${t('allVintages')} · ${revs.length}`} on={year === null} onPress={() => setYear(null)} />
          {allSum.years.map((y) => <Chip key={y} small label={`${y} · ${revs.filter((r) => r.year === y).length}`} on={year === y} onPress={() => setYear(y)} />)}
        </Row>
        <T size={12} color={C.muted}>
          {reviewsLabel(lang, sum.n)}
          {price ? ` · ${t('medianPrice')} ${price[lang]}` : ''}
          {sum.alcohol ? ` · ${String(sum.alcohol).replace('.', ',')} % vol.` : ''}
          {sum.glass ? ` · ${t('glassShort')}: ${GLASS_BY_ID[sum.glass]?.name[lang] ?? ''}` : ''}
        </T>
        </Tone>
      </View>

      <View style={{ flexDirection: 'row', paddingHorizontal: 12, paddingTop: 10 }}>
        {LEVELS.map((lv, i) => {
          const on = lvl === i + 1;
          return (
            <Pressable key={i} onPress={() => setLvl((i + 1) as Level)} accessibilityRole="button" accessibilityState={{ selected: on }} style={{ ...(lvFit.equal ? { flex: 1 } : { flexGrow: 1, flexShrink: 0, flexBasis: 'auto' }), minHeight: 40, alignItems: 'center', justifyContent: 'center' }}>
              <View style={{ paddingVertical: 6, paddingHorizontal: 4, borderBottomWidth: 2, borderColor: on ? pFar.sel : 'transparent' }}>
                <Text style={[body(600), { fontSize: lvFit.size, color: on ? pFar.selText : pFar.muted }]}>{tr(lv, lang)}</Text>
              </View>
            </Pressable>
          );
        })}
      </View>

      {/* vrh: četiri kategorije u kutovima, a u sredini (u pozadini) čaša ovog vina */}
      <View ref={top}>
        <SutonStage stage={stage} labels={dialLabels} active={cat} onPick={setCat} pos={pos} dots={dots} />
      </View>

      <View style={{ borderTopWidth: 1, borderColor: C.line }}>
        <Pager width={width} index={cat} onIndex={setCat} pages={pages} pos={pos} grab={top} />
      </View>

      <View style={{ paddingHorizontal: 20, gap: 14 }}>
        {mine.length ? <H size={22} style={{ marginTop: 8 }}>{t('yourReviews')}</H> : null}
        {mine.map((r) => (
          <TapRow key={r.id} onPress={() => openPage({ pathname: '/analiza/[id]', params: { id: r.id } })} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 16, borderWidth: 1, borderColor: lines.box, backgroundColor: fills.solid() }}>
            {r.photo ? <PhotoThumb id={r.photo} width={30} height={40} radius={6} /> : <MiniGlass shape={(r.glass && GLASS_BY_ID[r.glass]) || defaultGlass(wine.type)} colour={wineColour(wine.type, (r.values.boja || [])[0])} level={0.7} width={22} height={36} ink={pFar.text} />}
            <View style={{ flex: 1 }}>
              <T size={14} w={700}>{r.year} · {dateLabel(r.updatedAt, lang)}</T>
              {r.notes ? <T size={12} color={C.muted} numberOfLines={1}>{r.notes}</T> : null}
            </View>
            <T size={12} color={pFar.text} w={600} style={{ textDecorationLine: zn ? 'none' : 'underline' }}>{t('edit')}</T>
          </TapRow>
        ))}
      </View>
    </BatonScroll>
    </Tone>
    </PageBackground>
  );
}
