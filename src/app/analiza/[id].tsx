import { useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ReviewEditor } from '../../components/ReviewEditor';
import { Btn, T, useLines } from '../../components/ui';
import { BatonScroll } from '../../components/BatonScroll';
import { PageBackground } from '../../components/LiveBackground';
import { pageBack } from '../../logic/nav';
import { useT } from '../../i18n';
import type { Draft } from '../../logic/types';
import { allWines, draftFromReview, useApp } from '../../store';
import { MAX_W } from '../../theme';

export default function EditReview() {
  const { t } = useT();
  const insets = useSafeAreaInsets();
  const lines = useLines();
  const width = Math.min(useWindowDimensions().width, MAX_W);
  const { id } = useLocalSearchParams<{ id: string }>();
  const review = useApp((s) => s.myReviews.find((r) => r.id === id));
  const myWines = useApp((s) => s.myWines);
  const catalog = useApp((s) => s.catalog);
  const saveReview = useApp((s) => s.saveReview);
  const deleteReview = useApp((s) => s.deleteReview);
  const wine = review ? allWines(myWines, catalog).find((w) => w.id === review.wineId) : undefined;
  const [draft, setDraft] = useState<Draft | null>(review && wine ? draftFromReview(review, wine.type) : null);

  const back = pageBack;
  if (!review || !wine || !draft) {
    return (
      <View style={{ flex: 1, paddingTop: insets.top + 40, alignItems: 'center', gap: 16 }}>
        <T>{t('wineNotFound')}</T>
        <Btn label={t('back')} onPress={back} />
      </View>
    );
  }
  return (
    // vlastita analiza: tema Podruma, puno tamnija
    <PageBackground kind="podrum">
    <BatonScroll key={id} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: insets.top, paddingBottom: insets.bottom + 24 }}>
      <Pressable onPress={back} accessibilityRole="button" accessibilityLabel={t('back')} style={{ marginLeft: 20, marginTop: 12, width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: lines.chip, alignItems: 'center', justifyContent: 'center' }}>
        <T size={18}>←</T>
      </Pressable>
      <ReviewEditor
        wine={wine}
        draft={draft}
        onChange={(p) => setDraft({ ...draft, ...p })}
        mode="edit"
        width={width}
        onExit={back}
        keepPhoto={review.photo}
        onSave={(pub, rating) => {
          const r = saveReview(review.id, { ...draft, public: pub, rating });
          if (r.ok) {
            back();
            return null;
          }
          return r.missing;
        }}
        onDelete={() => {
          deleteReview(review.id);
          back();
        }}
      />
    </BatonScroll>
    </PageBackground>
  );
}
