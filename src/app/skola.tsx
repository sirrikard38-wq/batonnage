import { router, useLocalSearchParams } from 'expo-router';
import React, { useRef, useState } from 'react';
import { Pressable, ScrollViewInstance, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LessonTabs } from '../components/LessonTabs';
import { makePosChannel, Pager } from '../components/parts';
import { Seceri, Razvoj, Vaga } from '../components/SkolaWidgets';
import { Chip, H, Label, Row, T } from '../components/ui';
import { tr } from '../data/form';
import { Lesson, LESSONS } from '../data/skola';
import { BatonScroll } from '../components/BatonScroll';
import { useT } from '../i18n';
import { C, MAX_W } from '../theme';

/** Škola vina: kratke lekcije s interaktivnim primjerima; lekcije se listaju povlačenjem lijevo-desno. */
export default function Skola() {
  const { t, lang } = useT();
  const insets = useSafeAreaInsets();
  const width = Math.min(useWindowDimensions().width, MAX_W);
  const params = useLocalSearchParams<{ t?: string }>();
  const start = Math.max(0, LESSONS.findIndex((x) => x.id === params.t));
  const [idx, setIdx] = useState(start);
  const [pos] = useState(makePosChannel);
  const ref = useRef<ScrollViewInstance>(null);
  const go = (i: number) => {
    setIdx(i);
    ref.current?.scrollTo({ y: 0, animated: true });
  };

  const page = (lesson: Lesson, k: number) => (
    <View key={lesson.id} style={{ paddingHorizontal: 20, paddingTop: 6, gap: 16 }}>
      <H size={34}>{tr(lesson.title, lang)}</H>
      <T size={15} color={C.text2}>{tr(lesson.intro, lang)}</T>
      {lesson.sections.map((s, i) => (
        <View key={i} style={{ gap: 8, paddingTop: 14, borderTopWidth: 1, borderColor: C.line }}>
          <H size={22}>{tr(s.h, lang)}</H>
          <T size={14} color={C.text2} style={{ lineHeight: 21 }}>{tr(s.p, lang)}</T>
          {s.tip ? (
            <View style={{ flexDirection: 'row', gap: 8, padding: 10, borderRadius: 12, backgroundColor: C.panel2 }}>
              <T size={13} color={C.gold} w={700}>{t('schoolTip')}</T>
              <T size={13} color={C.text2} style={{ flex: 1 }}>{tr(s.tip, lang)}</T>
            </View>
          ) : null}
          {s.widget === 'vaga' ? <Vaga lang={lang} /> : s.widget === 'razvoj' ? <Razvoj lang={lang} /> : s.widget === 'seceri' ? <Seceri lang={lang} /> : null}
        </View>
      ))}
      {LESSONS[k + 1] ? <Chip label={`${t('schoolNext')}: ${tr(LESSONS[k + 1].title, lang)} →`} onPress={() => go(k + 1)} /> : null}
      <View style={{ height: 8 }} />
    </View>
  );

  return (
    <BatonScroll ref={ref} stickyHeaderIndices={[1]} contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: insets.bottom + 32 }}>
      <Row gap={10} style={{ paddingHorizontal: 20, paddingBottom: 12 }}>
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/podrum'))} accessibilityRole="button" accessibilityLabel={t('back')} style={{ width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: C.chipLine, alignItems: 'center', justifyContent: 'center' }}>
          <T size={18}>←</T>
        </Pressable>
        <Label>{t('schoolTitle').toUpperCase()}</Label>
      </Row>
      <View style={{ paddingHorizontal: 20, backgroundColor: C.bg }}>
        <LessonTabs labels={LESSONS.map((x) => tr(x.title, lang))} index={idx} pos={pos} onPick={go} />
      </View>
      <Pager width={width} index={idx} onIndex={setIdx} pages={LESSONS.map(page)} pos={pos} loop={false} />
    </BatonScroll>
  );
}
