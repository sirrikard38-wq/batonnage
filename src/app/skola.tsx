import { useLocalSearchParams } from 'expo-router';
import React, { memo, useCallback, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollViewInstance, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LessonTabs } from '../components/LessonTabs';
import { CountriesPage, GrapesPage } from '../components/SkolaWorld';
import { makePosChannel, Pager } from '../components/parts';
import { Seceri, Razvoj, Vaga } from '../components/SkolaWidgets';
import { Chip, H, Label, Row, T, useGold, useLines } from '../components/ui';
import { tr } from '../data/form';
import { Lesson, LESSONS } from '../data/skola';
import { BatonScroll } from '../components/BatonScroll';
import { PageBackground } from '../components/LiveBackground';
import { openPage, pageBack } from '../logic/nav';
import { useSwipeBack } from '../components/useSwipeBack';
import { translate, useT } from '../i18n';
import { today } from '../logic/quiz';
import { studyText, useStudyClock } from '../logic/study';
import { useApp } from '../store';
import { C, MAX_W } from '../theme';

/** Jedna lekcija. Složi se jednom i više se ne iscrtava iznova kad se promijeni odabrana kategorija. */
const LessonPage = memo(function LessonPage({ lesson, k, onNext }: { lesson: Lesson; k: number; onNext: (i: number) => void }) {
  const { t, lang } = useT();
  return (
    <View style={{ paddingHorizontal: 20, paddingTop: 6, gap: 16 }}>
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
      {LESSONS[k + 1] ? <Chip label={`${t('schoolNext')}: ${tr(LESSONS[k + 1].title, lang)} →`} onPress={() => onNext(k + 1)} /> : <Chip label={`${t('schoolNext')}: ${t('countriesTab')} →`} onPress={() => onNext(k + 1)} />}
      <View style={{ height: 8 }} />
    </View>
  );
});

// uz lekcije o kušanju: vinske države i sorte
const EXTRA = ['drzave', 'sorte'];
const IDS = [...LESSONS.map((x) => x.id), ...EXTRA];

/** Škola vina: kratke lekcije s interaktivnim primjerima; lekcije se listaju povlačenjem lijevo-desno. */
export default function Skola() {
  // povlačenje udesno (ili s prve stranice dalje): natrag
  useSwipeBack();
  // vrijeme provedeno u akademiji zbraja se dok je ova stranica otvorena (kako god se do nje došlo)
  useStudyClock();
  // (samo cijele minute – prikaz je u minutama, a sat dodaje sekunde svakih 5 s)
  const studiedMin = useApp((s) => Math.floor((s.studySeconds || 0) / 60));
  const lines = useLines();
  const gold = useGold();
  const { t, lang } = useT();
  const insets = useSafeAreaInsets();
  const width = Math.min(useWindowDimensions().width, MAX_W);
  const params = useLocalSearchParams<{ t?: string }>();
  const start = Math.max(0, IDS.indexOf(params.t || ''));
  const [grapeFocus, setGrapeFocus] = useState<string | null>(null);
  const quiz = useApp((s) => s.quiz);
  const quizDone = quiz.lastDone === today();
  const [idx, setIdx] = useState(start);
  const [pos] = useState(makePosChannel);
  const ref = useRef<ScrollViewInstance>(null);
  const go = useCallback((i: number) => {
    setIdx(i);
    ref.current?.scrollTo({ y: 0, animated: true });
  }, []);
  const onGrape = useCallback(
    (g: string) => {
      setGrapeFocus(g);
      go(LESSONS.length + 1);
    },
    [go],
  );
  // Stranice i nazivi kategorija slože se jednom: promjena odabrane kategorije ih ne iscrtava iznova
  // (prijelaz je tada samo klizanje već gotovih stranica).
  const pages = useMemo(
    () => [
      ...LESSONS.map((lesson, k) => <LessonPage key={lesson.id} lesson={lesson} k={k} onNext={go} />),
      <View key="drzave" style={{ paddingHorizontal: 20, paddingTop: 6, paddingBottom: 16 }}>
        <CountriesPage lang={lang} onGrape={onGrape} />
      </View>,
      <View key="sorte" style={{ paddingHorizontal: 20, paddingTop: 6, paddingBottom: 16 }}>
        <GrapesPage lang={lang} focus={grapeFocus} />
      </View>,
    ],
    [lang, grapeFocus, go, onGrape],
  );
  const labels = useMemo(() => [...LESSONS.map((x) => tr(x.title, lang)), translate(lang, 'countriesTab'), translate(lang, 'grapesTab')], [lang]);

  return (
    // Škola vina i kviz: tema Podruma, puno tamnija
    <PageBackground kind="podrum">
    <BatonScroll ref={ref} stickyHeaderIndices={[1]} contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: insets.bottom + 32 }}>
      <View style={{ gap: 12, paddingBottom: 12 }}>
      <Row gap={10} style={{ paddingHorizontal: 20 }}>
        <Pressable onPress={() => pageBack()} accessibilityRole="button" accessibilityLabel={t('back')} style={{ width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: lines.chip, alignItems: 'center', justifyContent: 'center' }}>
          <T size={18}>←</T>
        </Pressable>
        <View style={{ flex: 1, gap: 2 }}>
          <Label>{t('schoolTitle').toUpperCase()}</Label>
          <T size={12} color={C.muted}>{t('studyTime', { v: studyText(studiedMin * 60, lang) })}</T>
        </View>
      </Row>
      {/* dnevni kviz: 5 pitanja iz Škole */}
      <Pressable onPress={() => openPage('/kviz')} accessibilityRole="button" style={({ pressed }) => ({ marginHorizontal: 20, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 16, borderWidth: 1, borderColor: quizDone ? C.line : gold, backgroundColor: pressed ? C.panel2 : C.panel })}>
        <View style={{ flex: 1, gap: 2 }}>
          <H size={20}>{t('quizTitle')}</H>
          <T size={12} color={C.muted}>{quizDone ? t('quizDoneToday', { n: quiz.score, s: quiz.streak }) : t('quizSub')}</T>
        </View>
        <T size={18} color={C.gold}>→</T>
      </Pressable>
      </View>
      {/* zalijepljena traka s lekcijama: malo prozirna, da se pozadina naslućuje, a sadržaj ispod nje ne smeta */}
      <View style={{ paddingHorizontal: 20, backgroundColor: 'rgba(20,11,20,.9)' }}>
        <LessonTabs labels={labels} index={idx} pos={pos} onPick={go} />
      </View>
      {/* stranice su lagane (tekst): sve se slože ubrzo nakon otvaranja, pa je svaka spremna prije nego što se do nje dođe */}
      <Pager width={width} index={idx} onIndex={setIdx} pages={pages} pos={pos} loop={false} light />
    </BatonScroll>
    </PageBackground>
  );
}
