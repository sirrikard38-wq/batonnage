import { router, useFocusEffect, usePathname } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { Platform, ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ReviewEditor } from '../../components/ReviewEditor';
import { Btn, H, Label, T, TapRow } from '../../components/ui';
import { WineList } from '../../components/WineList';
import { useT } from '../../i18n';
import { allReviews, allWines, useApp } from '../../store';
import { C, MAX_W } from '../../theme';

export default function ReviewTab() {
  const { t } = useT();
  const insets = useSafeAreaInsets();
  const width = Math.min(useWindowDimensions().width, MAX_W);
  const draft = useApp((s) => s.draft);
  const setDraft = useApp((s) => s.setDraft);
  const saveDraft = useApp((s) => s.saveDraft);
  const startReview = useApp((s) => s.startReview);
  const myWines = useApp((s) => s.myWines);
  const catalog = useApp((s) => s.catalog);
  const catalogState = useApp((s) => s.catalogState);
  const myReviews = useApp((s) => s.myReviews);
  const [q, setQ] = useState('');
  // vino ostaje otvoreno (i kad se mijenjaju kartice) dok se ne spremi; aplikacija kreće od popisa vina
  const reviewOpen = useApp((s) => s.reviewOpen);
  const openSeq = useApp((s) => s.openSeq);
  const setReviewOpen = useApp((s) => s.setReviewOpen);
  const wines = allWines(myWines, catalog);
  const wine = reviewOpen ? wines.find((x) => x.id === draft.wineId) : undefined;
  const pending = !wine ? wines.find((x) => x.id === draft.wineId) : undefined;
  const open = (id: string) => startReview(id);

  // web/Android: otvoreno vino dodaje korak u povijest, pa gumb natrag na ovoj kartici vraća na popis vina
  const wid = wine?.id;
  // oznaka se postavlja tek kad i adresa u pregledniku pokazuje ovu karticu: pri zatvaranju npr. stranice vina
  // usmjerivač je već ovdje, a preglednik se tek vraća korak natrag – ta bi „natrag” inače zatvorila vino
  const path = usePathname();
  const onTop = path === '/';
  useFocusEffect(
    useCallback(() => {
      if (Platform.OS !== 'web' || !wid || !onTop) return;
      const marked = () => !!(window.history.state && (window.history.state as { __bat?: string }).__bat);
      const stacked = () => /\/(vino|recenzija|novo-vino|skola)(\/|$)/.test(window.location.pathname);
      let here = '';
      const onPop = () => {
        // natrag s našeg koraka (ista kartica, bez oznake) zatvara vino; natrag na drugu karticu ga ostavlja
        if (here && window.location.pathname === here && !marked()) setReviewOpen(false);
      };
      let tries = 0;
      const arm = () => {
        if (stacked() && tries++ < 20) return void (timer = setTimeout(arm, 50));
        if (!marked()) window.history.pushState({ ...(window.history.state || {}), __bat: wid }, '', window.location.href);
        here = window.location.pathname;
        window.addEventListener('popstate', onPop);
      };
      let timer: ReturnType<typeof setTimeout> | null = setTimeout(arm, 0);
      return () => {
        if (timer) clearTimeout(timer);
        window.removeEventListener('popstate', onPop);
      };
    }, [wid, onTop, setReviewOpen])
  );

  if (!wine) {
    return (
      <ScrollView key="chooser" keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: insets.top + 18, paddingHorizontal: 20, paddingBottom: 32, gap: 16 }}>
        <Label>{t('newReview').toUpperCase()}</Label>
        <H size={32}>{t('chooseWine')}</H>
        {pending ? (
          <TapRow onPress={() => open(pending.id)} accessibilityRole="button" style={({ pressed }) => ({ padding: 14, borderRadius: 18, borderWidth: 1, borderColor: C.gold, backgroundColor: pressed ? C.panel2 : C.panel, gap: 2 })}>
            <Label>{t('continueReview').toUpperCase()}</Label>
            <H size={22}>{pending.name}</H>
            <T size={12} color={C.muted}>{[pending.sort, pending.producer].filter(Boolean).join(' · ')}</T>
          </TapRow>
        ) : null}
        {/* natpis + ~40 točaka sa svake strane, na sredini */}
        <Btn label={t('addWine')} celebrate liquidBoost={1.2} style={{ alignSelf: 'center', paddingHorizontal: 40 }} onPress={() => router.push({ pathname: '/novo-vino', params: { name: q } })} />
        <WineList wines={wines} reviews={allReviews(myReviews)} q={q} onQ={setQ} onPick={(x) => open(x.id)} />
        <View style={{ height: 8 }} />
        {catalogState === 'loading' ? <T size={12} color={C.muted} center>{t('catalogLoading')}</T> : catalogState === 'error' ? <T size={12} color={C.danger} center>{t('catalogError')}</T> : null}
        <T size={11} color={C.dim} center>{t('offCredit')}</T>
      </ScrollView>
    );
  }

  return (
    // svako otvaranje vina je nova stranica (od samog vrha), ne nastavlja se gdje se zadnje bilo
    <ScrollView key={`${wine.id}:${openSeq}`} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: insets.top, paddingBottom: 24 }}>
      <ReviewEditor
        key={wine.id}
        wine={wine}
        draft={draft}
        onChange={setDraft}
        mode="new"
        width={width}
        onSave={(pub) => {
          setDraft({ public: pub });
          const r = saveDraft();
          if (r.ok) {
            router.push({ pathname: '/vino/[id]', params: { id: r.wineId, saved: '1' } });
            return null;
          }
          return r.missing;
        }}
      />
    </ScrollView>
  );
}
