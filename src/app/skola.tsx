import { useLocalSearchParams } from 'expo-router';
import React, { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollViewInstance, useWindowDimensions, View, ViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LessonTabs } from '../components/LessonTabs';
import { CountriesPage, GrapesPage } from '../components/SkolaWorld';
import { GuidePage } from '../components/VodicLekcija';
import { makePosChannel, Pager } from '../components/parts';
import { Seceri, Razvoj, Vaga } from '../components/SkolaWidgets';
import { Rub } from '../components/rub';
import { Chip, H, Label, Row, T, useFills, useLines } from '../components/ui';
import { tr } from '../data/form';
import { mark } from '../data/savjeti';
import { Lesson, LESSONS } from '../data/skola';
import { BatonScroll } from '../components/BatonScroll';
import { PageBackground } from '../components/LiveBackground';
import { scrollParentOf } from '../logic/glide';
import { pageBack } from '../logic/nav';
import { useSwipeBack } from '../components/useSwipeBack';
import { translate, useT } from '../i18n';
import { studyText, useStudyClock } from '../logic/study';
import { useApp } from '../store';
import { C, MAX_W } from '../theme';

/** Odlomak na koji vodi poveznica iz analize: koji je, gdje je na stranici i koliko praznine treba ispod sadržaja da mu naslov dođe na vrh. */
type Target = { key: string; ref: React.RefObject<ViewInstance | null>; room: number };

/** Jedna lekcija. Složi se jednom i više se ne iscrtava iznova kad se promijeni odabrana kategorija. */
const LessonPage = memo(function LessonPage({ lesson, k, onNext, target }: { lesson: Lesson; k: number; onNext: (i: number) => void; target?: Target }) {
  const { t, lang, zn } = useT();
  const fills = useFills();
  return (
    <View style={{ paddingHorizontal: 20, paddingTop: 6, gap: 16 }}>
      {/* (stavka koja je cijela lekcija, npr. Mane vina: na vrh dolazi naslov lekcije) */}
      <View ref={target && lesson.id === target.key ? target.ref : undefined} {...({ dataSet: { odlomak: lesson.id } } as object)} style={{ marginTop: -6, paddingTop: 6 }}>
        <H size={34}>{tr(lesson.title, lang)}</H>
      </View>
      <T size={15} color={C.text2}>{tr(lesson.intro, lang)}</T>
      {lesson.sections.map((s, i) => (
        <View key={i} ref={target && s.key === target.key ? target.ref : undefined} {...({ dataSet: { odlomak: s.key || '' } } as object)} style={{ gap: 8, paddingTop: 14, borderTopWidth: 1, borderColor: C.line }}>
          <H size={22}>{tr(s.h, lang)}</H>
          <T size={14} color={C.text2} style={{ lineHeight: 21 }}>{tr(s.p, lang)}</T>
          {s.tip ? (
            <View style={{ flexDirection: 'row', gap: 8, padding: 10, borderRadius: 12, backgroundColor: fills.solid(C.panel2) }}>
              <T size={13} color={C.gold} w={700}>{t('schoolTip')}</T>
              <T size={13} color={C.text2} style={{ flex: 1 }}>{tr(s.tip, lang)}</T>
            </View>
          ) : null}
          {s.widget === 'vaga' ? <Vaga lang={lang} /> : s.widget === 'razvoj' ? <Razvoj lang={lang} /> : s.widget === 'seceri' ? <Seceri lang={lang} /> : null}
        </View>
      ))}
      {LESSONS[k + 1] ? <Chip label={zn ? `${tr(LESSONS[k + 1].title, lang)} ${t('schoolNext')}` : `${t('schoolNext')}: ${tr(LESSONS[k + 1].title, lang)} →`} onPress={() => onNext(FIRST + k + 1)} /> : <Chip label={zn ? `${t('countriesTab')} ${t('schoolNext')}` : `${t('schoolNext')}: ${t('countriesTab')} →`} onPress={() => onNext(FIRST + k + 1)} />}
      <View style={{ height: 8 + (target?.room || 0) }} />
    </View>
  );
});

// ispred lekcija je vodič kroz aplikaciju, a iza njih vinske države i sorte
const FIRST = 1;
const IDS = ['vodic', ...LESSONS.map((x) => x.id), 'drzave', 'sorte'];

/** Vinska akademija: kratke lekcije s interaktivnim primjerima; lekcije se listaju povlačenjem lijevo-desno. */
export default function Skola() {
  // povlačenje udesno (ili s prve stranice dalje): natrag
  useSwipeBack();
  // vrijeme provedeno u akademiji zbraja se dok je ova stranica otvorena (kako god se do nje došlo)
  useStudyClock();
  // (samo cijele minute – prikaz je u minutama, a sat dodaje sekunde svakih 5 s)
  const studiedMin = useApp((s) => Math.floor((s.studySeconds || 0) / 60));
  const lines = useLines();
  const fills = useFills();
  const { t, lang } = useT();
  const insets = useSafeAreaInsets();
  const width = Math.min(useWindowDimensions().width, MAX_W);
  const params = useLocalSearchParams<{ t?: string; s?: string }>();
  // (akademija se otvara na prvoj lekciji, a samo prvi put na vodiču)
  const [start] = useState(() => (params.t && IDS.includes(params.t) ? IDS.indexOf(params.t) : useApp.getState().guideSeen ? FIRST : 0));
  useEffect(() => useApp.getState().seeGuide(), []);
  const [grapeFocus, setGrapeFocus] = useState<string | null>(null);
  const [idx, setIdx] = useState(start);
  const [pos] = useState(makePosChannel);
  const ref = useRef<ScrollViewInstance>(null);
  // Iz stavke analize: naslov baš tog odlomka odmah stoji na vrhu, ispod trake s lekcijama (namješteno prije prvog
  // crtanja, pa zaslon ulazi već na pravom mjestu). Zadnji odlomci ispod sebe dobiju prazninu, inače ne bi mogli do vrha.
  const [focus] = useState(params.s);
  const focusRef = useRef<ViewInstance>(null);
  const barRef = useRef<ViewInstance>(null);
  const [room, setRoom] = useState(0);
  useLayoutEffect(() => {
    const el = focusRef.current as unknown as HTMLElement | null;
    const bar = barRef.current as unknown as HTMLElement | null;
    const sc = el?.getBoundingClientRect ? scrollParentOf(el) : null;
    if (!el || !bar || !sc) return;
    const y = el.getBoundingClientRect().top - sc.getBoundingClientRect().top + sc.scrollTop - bar.offsetHeight;
    const less = Math.ceil(y + sc.clientHeight - sc.scrollHeight);
    if (less > 0 && !room) setRoom(less);
    else sc.scrollTop = y;
  }, [room]);
  const go = useCallback(
    (i: number) => {
      // (kreće odmah – i kad je prst stranicu upravo poslao drugamo)
      pos.go(i);
      setIdx(i);
      ref.current?.scrollTo({ y: 0, animated: true });
    },
    [pos],
  );
  const onGrape = useCallback(
    (g: string) => {
      setGrapeFocus(g);
      go(IDS.indexOf('sorte'));
    },
    [go],
  );
  // Stranice i nazivi kategorija slože se jednom: promjena odabrane kategorije ih ne iscrtava iznova
  // (prijelaz je tada samo klizanje već gotovih stranica).
  const pages = useMemo(
    () => [
      <GuidePage key="vodic" next={tr(LESSONS[0].title, lang)} onNext={() => go(FIRST)} />,
      ...LESSONS.map((lesson, k) => <LessonPage key={lesson.id} lesson={lesson} k={k} onNext={go} target={focus && FIRST + k === start ? { key: focus, ref: focusRef, room } : undefined} />),
      <View key="drzave" style={{ paddingHorizontal: 20, paddingTop: 6, paddingBottom: 16 }}>
        <CountriesPage lang={lang} onGrape={onGrape} />
      </View>,
      <View key="sorte" style={{ paddingHorizontal: 20, paddingTop: 6, paddingBottom: 16 }}>
        <GrapesPage lang={lang} focus={grapeFocus} />
      </View>,
    ],
    [lang, grapeFocus, go, onGrape, focus, start, room],
  );
  const labels = useMemo(() => [translate(lang, 'guide'), ...LESSONS.map((x) => tr(x.title, lang)), translate(lang, 'countriesTab'), translate(lang, 'grapesTab')], [lang]);

  return (
    // Vinska akademija: tema Podruma, puno tamnija
    <PageBackground kind="podrum">
    <BatonScroll ref={ref} stickyHeaderIndices={[1]} contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: insets.bottom + 32 }}>
      <View style={{ gap: 12, paddingBottom: 12 }}>
      <Row gap={10} style={{ paddingHorizontal: 20 }}>
        <Pressable onPress={() => pageBack()} accessibilityRole="button" accessibilityLabel={t('back')} style={{ width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: lines.chip, backgroundColor: fills.button(), alignItems: 'center', justifyContent: 'center' }}>
          <T size={18}>←</T>
          <Rub line={lines.chip} />
        </Pressable>
        <View style={{ flex: 1, gap: 2 }}>
          <Label>{t('schoolTitle').toUpperCase()}</Label>
          <T size={12} color={C.muted}>{t('studyTime', { v: studyText(studiedMin * 60, lang) })}</T>
        </View>
      </Row>
      </View>
      {/* zalijepljena traka s lekcijama: malo prozirna, da se pozadina naslućuje, a sadržaj ispod nje ne smeta */}
      <View ref={barRef} {...mark('lekcije')} style={{ paddingHorizontal: 20, backgroundColor: fills.solid('rgba(20,11,20,.9)') }}>
        <LessonTabs labels={labels} index={idx} pos={pos} onPick={go} />
      </View>
      {/* stranice su lagane (tekst): sve se slože ubrzo nakon otvaranja, pa je svaka spremna prije nego što se do nje dođe */}
      <Pager width={width} index={idx} onIndex={setIdx} pages={pages} pos={pos} loop={false} light grab="page" />
    </BatonScroll>
    </PageBackground>
  );
}
