import { router, useLocalSearchParams } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { BatonScroll } from '../../components/BatonScroll';
import { PageBackground } from '../../components/LiveBackground';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Dial } from '../../components/Dial';
import { MiniGlass } from '../../components/Glass';
import { fullImage, PhotoViewer } from '../../components/PhotoViewer';
import { makePosChannel, OwnPhoto, Pager, PhotoThumb } from '../../components/parts';
import { StatRow } from '../../components/StatRow';
import { nextStage, PourStage } from '../../components/Spill';
import { useColourFade } from '../../components/useColourFade';
import { useSwipeBack } from '../../components/useSwipeBack';
import { Btn, DemoTag, H, Row, T, Tone, TapRow, RatingTag, SlideChips } from '../../components/ui';
import { CATEGORIES, Level, LEVELS, PRICES, tr, visibleItems, WINE_TYPES } from '../../data/form';
import { defaultGlass, GLASS_BY_ID, wineColour } from '../../data/glasses';
import { useT, reviewsLabel } from '../../i18n';
import { itemStat, wineSummary } from '../../logic/stats';
import { allWines, reviewsByWine, useApp, ratingsByWine } from '../../store';
import { body, C, MAX_W, paletteFor } from '../../theme';

export default function WinePage() {
  // povlačenje udesno: natrag na ono što je otvorilo vino
  useSwipeBack();
  const { t, lang } = useT();
  const insets = useSafeAreaInsets();
  const width = Math.min(useWindowDimensions().width, MAX_W);
  const { id, saved } = useLocalSearchParams<{ id: string; saved?: string }>();
  const myWines = useApp((s) => s.myWines);
  const catalog = useApp((s) => s.catalog);
  const catalogState = useApp((s) => s.catalogState);
  const myReviews = useApp((s) => s.myReviews);
  const active = useApp((s) => s.search.active);
  const startReview = useApp((s) => s.startReview);
  // etiketa skenirana u Traži: ide u novu analizu ovog vina (ako je prepoznato ovo vino ili još nije odabrano)
  const scanPhoto = useApp((s) => s.scanPhoto);
  const scanFor = useApp((s) => s.scanFor);
  const scanHere = !!scanPhoto && (!scanFor || scanFor === id);
  const wine = allWines(myWines, catalog).find((w) => w.id === id);
  const revs = useMemo(() => reviewsByWine(myReviews).get(id) || [], [myReviews, id]);
  const [year, setYear] = useState<number | null>(null);
  // razina (kao u recenziji): prikazane su samo stavke te razine i nižih; zadano ona iz recenzije
  const draftLevel = useApp((s) => s.draft.level);
  const [lvl, setLvl] = useState<Level>(draftLevel);
  const items = wine ? visibleItems(wine.type, lvl) : [];
  const firstCat = items.find((i) => active.includes(i.key))?.cat ?? 0;
  const [cat, setCat] = useState<number>(firstCat);
  // ikona boce i čaše uz svaku stavku: faza 0–3 u krug (kao u analizi)
  const [stages, setStages] = useState<Record<string, PourStage>>({});
  const [viewer, setViewer] = useState(false);
  const [ownUri, setOwnUri] = useState<string | null>(null);
  const [pos] = useState(makePosChannel);

  // boja (medijan boje odabranih berbi) se pri promjeni glatko pretopi
  const fadeTarget = wine ? wineColour(wine.type, wineSummary(year ? revs.filter((r) => r.year === year) : revs).boja || undefined) : '#E8CF6A';
  const faded = useColourFade(fadeTarget);

  if (!wine) {
    return (
      <View style={{ flex: 1, paddingTop: insets.top + 40, alignItems: 'center', gap: 16 }}>
        <T>{catalogState === 'loading' || catalogState === 'idle' ? t('catalogLoading') : t('wineNotFound')}</T>
        <Btn label={t('back')} onPress={() => router.replace('/')} />
      </View>
    );
  }
  // vlastite fotografije ovog vina (iz recenzija), najnovije prve
  const ownPhotos = Array.from(new Set([...revs].sort((x, y) => y.updatedAt - x.updatedAt).map((r) => r.photo).filter(Boolean) as string[]));
  const sel = year ? revs.filter((r) => r.year === year) : revs;
  const sum = wineSummary(sel);
  const allSum = wineSummary(revs);
  const glass = (sum.glass && GLASS_BY_ID[sum.glass]) || defaultGlass(wine.type);
  const price = PRICES.find((p) => p.id === sum.price);
  const mine = myReviews.filter((r) => r.wineId === wine.id);
  const dots = [0, 1, 2, 3].map((c) => items.some((i) => i.cat === c && active.includes(i.key)));
  const typeLabel = WINE_TYPES.find((x) => x.id === wine.type);
  const colour = faded;
  const pFar = paletteFor(colour, 1);
  const itemD = (i: number) => Math.min(1, 0.3 + 0.15 * i);

  const page = (c: number) => {
    const its = items.filter((i) => i.cat === c);
    const nf = its.filter((i) => active.includes(i.key)).length;
    return (
      <View style={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: 24, gap: 16, alignItems: 'center' }}>
        <Tone d={0.2}>
          <View style={{ alignItems: 'center', gap: 2 }}>
            <H size={28}>{tr(CATEGORIES[c], lang)}</H>
            <T size={12} color={C.muted}>{its.length} {t('items')}{nf ? ` · ${nf} ${t('fromFilter')}` : ''}</T>
          </View>
        </Tone>
        {its.map((item, idx) => (
          <Tone key={item.key} d={itemD(idx)}>
          <StatRow
            item={item}
            stat={itemStat(item, sel, wine.type)}
            filtered={active.includes(item.key)}
            stage={stages[item.key] || 0}
            onToggle={() => setStages((st) => ({ ...st, [item.key]: nextStage(st[item.key] || 0) }))}
            lang={lang}
            noData={t('noData')}
            colour={colour}
          />
          </Tone>
        ))}
      </View>
    );
  };

  return (
    // ista čaša kao u Traži, puno tamnija – recenzija dolazi do izražaja
    <PageBackground kind="case">
    <Tone wine={colour} d={1}>
    <BatonScroll key={id} contentContainerStyle={{ paddingTop: insets.top, paddingBottom: insets.bottom + 28 }}>
      <View style={{ paddingHorizontal: 20, paddingTop: 12, gap: 6 }}>
        <Row gap={10}>
          <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/trazi'))} accessibilityRole="button" accessibilityLabel={t('back')} style={{ width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: C.chipLine, alignItems: 'center', justifyContent: 'center' }}>
            <T size={18}>←</T>
          </Pressable>
          {saved ? <T size={13} color={pFar.selText} w={700} style={{ flex: 1 }}>{t('saved')}</T> : null}
        </Row>
        {wine.img ? (
          // fotografija butelje iz baze vina
          <Pressable onPress={() => setViewer(true)} accessibilityRole="button" accessibilityLabel={wine.name} style={{ alignItems: 'center', paddingTop: 4 }}>
            <Image source={{ uri: wine.img }} style={{ width: 150, height: 200, borderRadius: 12 }} resizeMode="contain" />
          </Pressable>
        ) : null}
        {/* naziv i pored njega prosječna ocjena svih analiza */}
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 10, flexWrap: 'wrap', marginTop: 6 }}>
          <H size={34}>{wine.name}</H>
          <RatingTag value={ratingsByWine(myReviews).get(wine.id)} size={16} />
        </View>
        {wine.demo ? <DemoTag /> : null}
        <T size={13} color={C.muted}>{[wine.producer, wine.sort, wine.region, typeLabel ? typeLabel[lang] : ''].filter(Boolean).join(' · ')}</T>
        {!revs.length ? <T size={13} color={pFar.selText}>{t('noReviewsYet')}</T> : null}
        {wine.src === 'off' ? <T size={10.5} color={C.dim}>{t('offCredit')}</T> : null}
        {/* arhiva fotografija vina: slika iz baze i fotografije iz recenzija */}
        {ownPhotos.length ? (
          <View style={{ gap: 6, paddingTop: 2 }}>
            <T size={11} w={700} color={C.muted} style={{ letterSpacing: 1.4 }}>{t('photoArchive').toUpperCase()} · {ownPhotos.length + (wine.img ? 1 : 0)}</T>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              {wine.img ? (
                <Pressable onPress={() => setViewer(true)} accessibilityRole="button" accessibilityLabel={wine.name} style={{ width: 54, height: 72, borderRadius: 8, overflow: 'hidden', backgroundColor: '#FFFFFF' }}>
                  <Image source={{ uri: wine.thumb || wine.img }} style={{ width: 54, height: 72 }} resizeMode="contain" />
                </Pressable>
              ) : null}
              {ownPhotos.map((id) => <OwnPhoto key={id} id={id} width={54} height={72} onOpen={setOwnUri} />)}
            </ScrollView>
          </View>
        ) : null}
        <PhotoViewer uri={viewer && wine.img ? fullImage(wine.img) || wine.img : ownUri} fallback={viewer ? wine.img : undefined} caption={viewer ? t('offCredit') : undefined} onClose={() => { setViewer(false); setOwnUri(null); }} />
        <Tone d={0.8}>
        <SlideChips
          small
          style={{ paddingTop: 4 }}
          items={[{ id: 'all', label: `${t('allVintages')} · ${revs.length}` }, ...allSum.years.map((y) => ({ id: String(y), label: `${y} · ${revs.filter((r) => r.year === y).length}` }))]}
          value={year === null ? 'all' : String(year)}
          onPick={(id) => setYear(id === 'all' ? null : Number(id))}
        />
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
            <Pressable key={i} onPress={() => setLvl((i + 1) as Level)} accessibilityRole="button" accessibilityState={{ selected: on }} style={{ flex: 1, minHeight: 40, alignItems: 'center', justifyContent: 'center' }}>
              <View style={{ paddingVertical: 6, paddingHorizontal: 4, borderBottomWidth: 2, borderColor: on ? pFar.sel : 'transparent' }}>
                <Text style={[body(600), { fontSize: 14, color: on ? pFar.selText : pFar.muted }]}>{tr(lv, lang)}</Text>
              </View>
            </Pressable>
          );
        })}
      </View>

      <Dial
        labels={CATEGORIES.map((c) => tr(c, lang))}
        active={cat}
        progress={[0, 0, 0, 0]}
        counts={[0, 1, 2, 3].map((c) => items.filter((i) => i.cat === c).length)}
        dots={dots}
        onPick={setCat}
        pos={pos}
        glass={glass}
        colour={colour}
        level={sel.length ? 0.86 : 0.1}
        sparkling={wine.type === 'pjenusavo'}
      />

      <View style={{ borderTopWidth: 1, borderColor: C.line }}>
        <Pager width={width} index={cat} onIndex={setCat} pages={[0, 1, 2, 3].map(page)} pos={pos} />
      </View>

      <View style={{ paddingHorizontal: 20, gap: 14 }}>
        {scanHere && scanPhoto ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <PhotoThumb id={scanPhoto} width={30} height={40} radius={6} />
            <T size={12} color={C.muted} style={{ flex: 1 }}>{t('scanForWine')}</T>
          </View>
        ) : null}
        <Btn label={t('newReviewOfWine')} onPress={() => { startReview(wine.id, scanHere ? scanPhoto : null, false); /* analiza iznad stranice vina: natrag vraća na ovo vino */ router.push('/analiza/nova'); }} />
        {mine.length ? <H size={22} style={{ marginTop: 8 }}>{t('yourReviews')}</H> : null}
        {mine.map((r) => (
          <TapRow key={r.id} onPress={() => router.push({ pathname: '/analiza/[id]', params: { id: r.id } })} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 16, borderWidth: 1, borderColor: C.line, backgroundColor: C.panel }}>
            {r.photo ? <PhotoThumb id={r.photo} width={30} height={40} radius={6} /> : <MiniGlass shape={(r.glass && GLASS_BY_ID[r.glass]) || defaultGlass(wine.type)} colour={wineColour(wine.type, (r.values.boja || [])[0])} level={0.7} width={22} height={36} ink={pFar.text} />}
            <View style={{ flex: 1 }}>
              <T size={14} w={700}>{r.year} · {new Date(r.updatedAt).toLocaleDateString(lang === 'hr' ? 'hr-HR' : 'en-GB')}</T>
              {r.notes ? <T size={12} color={C.muted} numberOfLines={1}>{r.notes}</T> : null}
            </View>
            <T size={12} color={pFar.text} w={600} style={{ textDecorationLine: 'underline' }}>{t('edit')}</T>
          </TapRow>
        ))}
      </View>
    </BatonScroll>
    </Tone>
    </PageBackground>
  );
}
