import { router, useLocalSearchParams } from 'expo-router';
import React, { useRef, useState } from 'react';
import { Pressable, ScrollView, ScrollViewInstance, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Seceri, Razvoj, Vaga } from '../components/SkolaWidgets';
import { Chip, H, Label, Row, T } from '../components/ui';
import { tr } from '../data/form';
import { LESSONS } from '../data/skola';
import { useT } from '../i18n';
import { C } from '../theme';

/** Škola vina: kratke lekcije s interaktivnim primjerima (ulaz iz Podruma i iz „?” u obrascu). */
export default function Skola() {
  const { t, lang } = useT();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ t?: string }>();
  const [id, setId] = useState(LESSONS.some((x) => x.id === params.t) ? (params.t as string) : 'uvod');
  const lesson = LESSONS.find((x) => x.id === id) || LESSONS[0];
  const ref = useRef<ScrollViewInstance>(null);
  const go = (n: string) => {
    setId(n);
    ref.current?.scrollTo({ y: 0, animated: false });
  };
  return (
    <ScrollView ref={ref} contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: insets.bottom + 32, paddingHorizontal: 20, gap: 16 }}>
      <Row gap={10}>
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/podrum'))} accessibilityRole="button" accessibilityLabel={t('back')} style={{ width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: C.chipLine, alignItems: 'center', justifyContent: 'center' }}>
          <T size={18}>←</T>
        </Pressable>
        <Label>{t('schoolTitle').toUpperCase()}</Label>
      </Row>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
        {LESSONS.map((x) => <Chip key={x.id} small label={tr(x.title, lang)} on={x.id === id} onPress={() => go(x.id)} />)}
      </ScrollView>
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
      {(() => {
        const k = LESSONS.findIndex((x) => x.id === id);
        const next = LESSONS[k + 1];
        return next ? <Chip label={`${t('schoolNext')}: ${tr(next.title, lang)} →`} onPress={() => go(next.id)} /> : null;
      })()}
    </ScrollView>
  );
}
