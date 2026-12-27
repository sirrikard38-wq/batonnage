import { useLocalSearchParams } from 'expo-router';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ReviewEditor } from '../../components/ReviewEditor';
import { Rub } from '../../components/rub';
import { Btn, T, useFills, useLines } from '../../components/ui';
import { BatonScroll } from '../../components/BatonScroll';
import { PageBackground } from '../../components/LiveBackground';
import { pageBack } from '../../logic/nav';
import { lookFromAnswers } from '../../logic/wineLook';
import { makeStage } from '../../logic/stage';
import { useT } from '../../i18n';
import type { Draft } from '../../logic/types';
import { allWines, draftFromReview, useApp } from '../../store';
import { MAX_W } from '../../theme';

export default function EditReview() {
  const { t } = useT();
  const insets = useSafeAreaInsets();
  const lines = useLines();
  const fills = useFills();
  const width = Math.min(useWindowDimensions().width, MAX_W);
  const { id } = useLocalSearchParams<{ id: string }>();
  const found = useApp((s) => s.myReviews.find((r) => r.id === id));
  // obrisana analiza ostaje na zaslonu dok se stranica ne zatvori (inače dok odlazi piše „Vino nije pronađeno”)
  const [opened] = useState(found);
  const review = found || (opened?.id === id ? opened : undefined);
  const myWines = useApp((s) => s.myWines);
  const catalog = useApp((s) => s.catalog);
  const saveReview = useApp((s) => s.saveReview);
  const deleteReview = useApp((s) => s.deleteReview);
  const wine = review ? allWines(myWines, catalog).find((w) => w.id === review.wineId) : undefined;
  const [draft, setDraft] = useState<Draft | null>(review && wine ? draftFromReview(review, wine.type) : null);
  // u pozadini čaša tog vina kako ga opisuje ova analiza (mijenja se dok se analiza uređuje)
  const look = useMemo(() => (draft ? lookFromAnswers(wine?.type || draft.type, draft.values, draft.level, draft.glass) : undefined), [draft, wine?.type]);
  // vrh analize: čaša u pozadini stoji iza njega („Suton”)
  const [stage] = useState(makeStage);

  // „Obriši” se dovrši tek kad se križić povuče: ako se dotad već izašlo, analiza se obriše bez još jednog koraka natrag
  const left = useRef(false);
  useEffect(() => {
    left.current = false;
    return () => {
      left.current = true;
    };
  }, []);
  const back = () => {
    if (!pageBack()) return false;
    left.current = true;
    return true;
  };
  if (!review || !wine || !draft) {
    return (
      <View style={{ flex: 1, paddingTop: insets.top + 40, alignItems: 'center', gap: 16 }}>
        <T>{t('wineNotFound')}</T>
        <Btn label={t('back')} onPress={back} />
      </View>
    );
  }
  return (
    // vlastita analiza: u pozadini čaša tog vina kako ga ova analiza opisuje
    <PageBackground kind="vino" look={look} stage={stage}>
    <BatonScroll key={id} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: insets.top, paddingBottom: insets.bottom + 24 }}>
      <Pressable onPress={back} accessibilityRole="button" accessibilityLabel={t('back')} style={{ marginLeft: 20, marginTop: 12, width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: lines.chip, backgroundColor: fills.button(), alignItems: 'center', justifyContent: 'center' }}>
        <T size={18}>←</T>
        <Rub line={lines.chip} />
      </Pressable>
      <ReviewEditor
        wine={wine}
        draft={draft}
        onChange={(p) => setDraft({ ...draft, ...p })}
        mode="edit"
        width={width}
        stage={stage}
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
          if (left.current || back()) deleteReview(review.id);
        }}
      />
    </BatonScroll>
    </PageBackground>
  );
}
