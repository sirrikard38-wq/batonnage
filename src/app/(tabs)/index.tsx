import { router } from 'expo-router';
import React, { useState } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ReviewEditor } from '../../components/ReviewEditor';
import { Btn, H, Label, T } from '../../components/ui';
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
  const myReviews = useApp((s) => s.myReviews);
  const [q, setQ] = useState('');
  const wines = allWines(myWines);
  const wine = wines.find((w) => w.id === draft.wineId);

  if (!wine) {
    return (
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: insets.top + 18, paddingHorizontal: 20, paddingBottom: 32, gap: 16 }}>
        <Label>{t('newReview').toUpperCase()}</Label>
        <H size={32}>{t('chooseWine')}</H>
        <Btn label={t('addWine')} onPress={() => router.push({ pathname: '/novo-vino', params: { name: q } })} />
        <WineList wines={wines} reviews={allReviews(myReviews)} q={q} onQ={setQ} onPick={(w) => startReview(w.id)} />
        <View style={{ height: 8 }} />
        <T size={12} color={C.muted}>{t('demoNote')}</T>
      </ScrollView>
    );
  }

  return (
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: insets.top, paddingBottom: 24 }}>
      <ReviewEditor
        key={wine.id}
        wine={wine}
        draft={draft}
        onChange={setDraft}
        mode="new"
        width={width}
        onChangeWine={() => setDraft({ wineId: null })}
        onSave={() => {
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
