import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BatonScroll } from '../../components/BatonScroll';
import { PageBackground } from '../../components/LiveBackground';
import { pageBack } from '../../logic/nav';
import { lookFromAnswers } from '../../logic/wineLook';
import { makeStage } from '../../logic/stage';
import { ReviewEditor } from '../../components/ReviewEditor';
import { Rub } from '../../components/rub';
import { Btn, T, useFills, useLines } from '../../components/ui';
import { useT } from '../../i18n';
import { draftWine, useApp } from '../../store';
import { MAX_W } from '../../theme';

/**
 * Nova analiza otvorena s nekog drugog mjesta (stranica vina, Traži, Skeniraj): zaseban ekran iznad tog mjesta,
 * pa natrag (gumb, povlačenje s ruba) vraća točno odakle se došlo. Upisano ostaje kao nacrt.
 */
export default function NewAnalysis() {
  const { t } = useT();
  const insets = useSafeAreaInsets();
  const lines = useLines();
  const fills = useFills();
  const width = Math.min(useWindowDimensions().width, MAX_W);
  const draft = useApp((s) => s.draft);
  const setDraft = useApp((s) => s.setDraft);
  const saveDraft = useApp((s) => s.saveDraft);
  const myWines = useApp((s) => s.myWines);
  const catalog = useApp((s) => s.catalog);
  const openSeq = useApp((s) => s.openSeq);
  const wine = draftWine(draft, myWines, catalog);
  // čaša u pozadini gradi se s analizom: boja, bistroća, suze… kako se odgovara; vino raste s brojem odgovora
  const look = useMemo(() => lookFromAnswers(wine?.type || draft.type, draft.values, draft.level, draft.glass), [wine?.type, draft.type, draft.values, draft.level, draft.glass]);
  // vrh analize: čaša u pozadini stoji iza njega („Suton”)
  const [stage] = useState(makeStage);
  const back = pageBack;
  if (!wine) {
    return (
      <View style={{ flex: 1, paddingTop: insets.top + 40, alignItems: 'center', gap: 16 }}>
        <T>{t('wineNotFound')}</T>
        <Btn label={t('back')} onPress={back} />
      </View>
    );
  }
  return (
    // ista pozadina kao Traži (odakle se dolazi), puno tamnija
    <PageBackground kind="vino" look={look} stage={stage}>
    <BatonScroll key={`nova:${openSeq}`} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: insets.top, paddingBottom: insets.bottom + 24 }}>
      <Pressable onPress={back} accessibilityRole="button" accessibilityLabel={t('back')} style={{ marginLeft: 20, marginTop: 12, width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: lines.chip, backgroundColor: fills.button(), alignItems: 'center', justifyContent: 'center' }}>
        <T size={18}>←</T>
        <Rub line={lines.chip} />
      </Pressable>
      <ReviewEditor
        key={openSeq}
        wine={wine}
        draft={draft}
        onChange={setDraft}
        mode="new"
        width={width}
        stage={stage}
        onExit={back}
        onSave={(pub, rating) => {
          setDraft({ public: pub, rating });
          const r = saveDraft();
          if (r.ok) {
            // spremljeno: na stranicu vina (ako se došlo s nje, vrati se na nju – ne otvara se još jedna)
            router.dismissTo({ pathname: '/vino/[id]', params: { id: r.wineId, saved: '1' } });
            return null;
          }
          return r.missing;
        }}
      />
    </BatonScroll>
    </PageBackground>
  );
}
