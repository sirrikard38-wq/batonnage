import React, { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, ScrollViewInstance, useWindowDimensions, View, ViewInstance, ViewStyle } from 'react-native';
import { Text } from '../components/Txt';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BatonScroll, GLIDE_MS } from '../components/BatonScroll';
import { Karta } from '../components/Karta';
import { PageBackground } from '../components/LiveBackground';
import { makePosChannel, Pager, type PosChannel } from '../components/parts';
import { still } from '../components/PenCross';
import { play } from '../components/play';
import { Rub } from '../components/rub';
import { H, Label, Row, T, Tone, useFills, useFontsTick, useLines } from '../components/ui';
import { useSwipeBack } from '../components/useSwipeBack';
import { tr } from '../data/form';
import { mark } from '../data/savjeti';
import { useT } from '../i18n';
import { glideBy, scrollParentOf } from '../logic/glide';
import { hasMap } from '../logic/karta';
import { pageBack } from '../logic/nav';
import { answeredCount, dailyQuiz, today, weekPoints, type Answer, type QuizQ } from '../logic/quiz';
import { useStudyClock } from '../logic/study';
import { useApp } from '../store';
import { useK } from '../textScale';
import { ACCENTS, body, C, MAX_W, mix } from '../theme';

const WEB = Platform.OS === 'web';
// Svako od pet pitanja ima svoju boju – boje vrsta vina (kao u „Boji teme”), poredane tako da su susjedne različite.
// Točno i netočno uvijek nose i znak (✓ / ✗), da se crvenkasta boja pitanja ne zamijeni s crvenom za pogrešan odgovor.
const Q_COLOURS = [ACCENTS.bijelo, ACCENTS.rose, '#EFE2A4' /* pjenušavo */, ACCENTS.crno, ACCENTS.desertno];
const qColour = (k: number) => Q_COLOURS[k % Q_COLOURS.length];

const SIDE = 20;
const GAP = 16;
/** Razmak između pitanja, odgovora i karte. */
const INNER = 14;
/** Visina točkica na vrhu; ona pitanja koje se gleda je dulja. */
const DOT = 13;
const DOT_ON = 24;
/** Najmanja i najveća visina karte; između toga je onoliko visoka da sve stane na zaslon i kad se otvori objašnjenje. */
const MAP_MIN = 215;
const MAP_MAX = 280;
/** Oko objašnjenja ima mjesta za tamnu sjenu slova (okvir koji raste inače bi je odrezao). */
const AIR = 12;
const EASE = 'cubic-bezier(.35,0,.2,1)';
/** Promjena nakon odgovora: boje, znak i prozirnost prijeđu glatko. */
const soft = (what: string, ms = GLIDE_MS) => (WEB ? { transitionProperty: what, transitionDuration: `${ms}ms`, transitionTimingFunction: EASE } : {}) as ViewStyle;
const NO_ANSWERS: Answer[] = [];
const dom = (x: unknown) => (WEB ? (x as HTMLElement | null) : null);

/**
 * Dnevni kviz: pet pitanja iz Vinske akademije, koja se listaju prstom lijevo-desno (vlasnik, 1. 1. 2027.). Kad se odgovori,
 * zasvijetli točan odgovor – i na karti ispod njih, ako je pitanje o mjestu – a objašnjenje se otvori u njemu. Kad je sve
 * odgovoreno, iza zadnjeg pitanja je rezultat.
 */
export default function Kviz() {
  const kk = useK();
  // povlačenje udesno s prvog pitanja: natrag
  useSwipeBack();
  // i kviz je dio akademije: vrijeme u njemu se zbraja u vrijeme učenja
  useStudyClock();
  const lines = useLines();
  const fills = useFills();
  const { t } = useT();
  const insets = useSafeAreaInsets();
  const win = useWindowDimensions();
  const width = Math.min(win.width, MAX_W);
  // (dan se odredi pri otvaranju: kviz započet prije podneva ne zamijeni se novim usred rješavanja)
  const [day] = useState(() => today());
  const qs = useMemo(() => dailyQuiz(day), [day]);
  const quiz = useApp((s) => s.quiz);
  const answerQuiz = useApp((s) => s.answerQuiz);
  const answers: Answer[] = quiz.day === day ? quiz.answers : NO_ANSWERS;
  const done = answeredCount(answers) >= qs.length;
  // otvara se na prvom pitanju bez odgovora, a kad je sve riješeno, na rezultatu
  const [index, setIndex] = useState(() => (done ? qs.length : qs.findIndex((_, k) => answers[k] == null)));
  const [pos] = useState(makePosChannel);
  const scroll = useRef<ScrollViewInstance>(null);
  const head = useRef<ViewInstance>(null);

  // Svako pitanje počinje od vrha: dok se lista, zaslon se razmjerno vrati gore (na malom mobitelu do karte se mora odlistati).
  useEffect(() => {
    let from: { page: number; y: number } | null = null;
    return pos.sub((p) => {
      const sc = scrollParentOf(dom(head.current));
      if (p === null || !sc) {
        from = null;
        return;
      }
      from ??= { page: Math.round(p), y: sc.scrollTop };
      if (from.y) sc.scrollTop = from.y * (1 - Math.min(1, Math.abs(p - from.page)));
    });
  }, [pos]);
  const go = useCallback(
    (k: number) => {
      pos.go(k);
      setIndex(k);
      scroll.current?.scrollTo({ y: 0, animated: true });
    },
    [pos],
  );
  const pick = useCallback((i: number, k: number) => answerQuiz(day, i, k, k === qs[i].answer, qs.length), [answerQuiz, day, qs]);

  const top = insets.top + 12 + 44 + GAP + DOT * kk + GAP;
  const bottom = insets.bottom + 24;
  const room = win.height - top - bottom;
  const pages = qs.map((q, i) => <Question key={i} q={q} i={i} of={qs.length} chosen={answers[i]} width={width} room={room} below={insets.bottom} above={insets.top} onPick={pick} />);
  if (done) pages.push(<Result key="rezultat" qs={qs} answers={answers} onOpen={go} />);

  return (
    // Vinska akademija i kviz: tema Podruma, puno tamnija
    <PageBackground kind="podrum">
      <BatonScroll ref={scroll} contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: bottom, gap: GAP }}>
        <View ref={head} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: SIDE }}>
          <Pressable onPress={pageBack} accessibilityRole="button" accessibilityLabel={t('back')} style={{ width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: lines.chip, backgroundColor: fills.button(), alignItems: 'center', justifyContent: 'center' }}>
            <T size={18}>←</T>
            <Rub line={lines.chip} />
          </Pressable>
          <Label>{t('quizTitle').toUpperCase()}</Label>
        </View>
        <Dots qs={qs} answers={answers} index={index} pos={pos} onPick={go} />
        <Pager width={width} index={index} onIndex={setIndex} pages={pages} pos={pos} loop={false} light grab="page" />
      </BatonScroll>
    </PageBackground>
  );
}

/**
 * Napredak: pet točaka, svaka u boji svog pitanja – prazna dok nije odgovoreno, puna kad je točno, a kad nije: prazna s
 * crvenim obrubom i „×” (oblikom, ne samo bojom – crvenkaste boje pitanja inače bi se miješale s crvenom). Točka pitanja koje
 * se gleda je dulja; dok prst lista, duljina prelazi s jedne na drugu točno koliko je i pitanje prešlo.
 */
function Dots({ qs, answers, index, pos, onPick }: { qs: QuizQ[]; answers: Answer[]; index: number; pos: PosChannel; onPick: (k: number) => void }) {
  const kk = useK();
  const fills = useFills();
  const { t } = useT();
  const els = useRef<(ViewInstance | null)[]>([]);
  useEffect(
    () =>
      pos.sub((p) =>
        els.current.forEach((x, k) => {
          const el = dom(x);
          if (!el) return;
          el.style.transitionDuration = `${p === null ? GLIDE_MS : 0}ms`;
          if (p !== null) el.style.width = `${(DOT + (DOT_ON - DOT) * Math.max(0, 1 - Math.abs(p - k))) * kk}px`;
        }),
      ),
    [pos, kk],
  );
  return (
    <Row gap={0} center>
      {qs.map((x, k) => {
        const a = answers[k];
        const wrong = a != null && a !== x.answer;
        const qc = qColour(k);
        return (
          <Pressable key={k} onPress={() => onPick(k)} accessibilityRole="button" accessibilityLabel={t('quizOf', { i: k + 1, m: qs.length })} style={{ paddingHorizontal: 4, paddingVertical: GAP, marginVertical: -GAP }}>
            <View
              ref={(el) => {
                els.current[k] = el;
              }}
              style={[{ width: (k === index ? DOT_ON : DOT) * kk, height: DOT * kk, borderRadius: 7, backgroundColor: a != null && !wrong ? qc : fills.button(), borderWidth: 1.5, borderColor: wrong ? C.danger : qc, alignItems: 'center', justifyContent: 'center' }, soft('width, background-color, border-color')]}
            >
              <Text style={[body(700), { fontSize: 10, lineHeight: 11, color: C.danger, opacity: wrong ? 1 : 0 }, soft('opacity')]}>×</Text>
            </View>
          </Pressable>
        );
      })}
    </Row>
  );
}

type Asked = { q: QuizQ; i: number; of: number; chosen: Answer; width: number; /** visina od vrha pitanja do dna zaslona */ room: number; above: number; below: number; onPick: (i: number, k: number) => void };

const Question = memo(function Question({ q, i, of, chosen, width, room, above, below, onPick }: Asked) {
  const kk = useK();
  const fonts = useFontsTick();
  const lines = useLines();
  const fills = useFills();
  const { t, lang } = useT();
  const answered = chosen != null;
  const colour = qColour(i);
  const map = hasMap(q);
  const page = useRef<ViewInstance>(null);
  const text = useRef<ViewInstance>(null);
  const right = useRef<ViewInstance>(null);
  const why = useRef<ViewInstance>(null);

  // Karta dobije visinu koja ostane kad se otvori i objašnjenje (ono je u točnom odgovoru od početka, samo bez visine), pa se
  // nakon odgovora u pravilu ne mora ništa listati.
  const [max, setMax] = useState(WEB ? 0 : 240);
  useLayoutEffect(() => {
    const el = dom(text.current);
    const w = dom(why.current);
    if (!map || !el || !w) return;
    const more = w.offsetHeight ? 0 : w.scrollHeight - AIR;
    setMax(Math.round(Math.max(MAP_MIN, Math.min(MAP_MAX, room - el.offsetHeight - more - INNER))));
  }, [map, room, width, kk, lang, fonts]);

  // Odgovoreno: objašnjenje glatko naraste, a ako dno pritom ode sa zaslona (mali mobitel), zaslon se mekano podigne – ali
  // točan odgovor uvijek ostane na vidiku.
  const was = useRef(answered);
  useLayoutEffect(() => {
    if (was.current === answered) return;
    was.current = answered;
    const el = dom(page.current);
    const w = dom(why.current);
    const r = dom(right.current);
    const sc = scrollParentOf(el);
    if (!answered || !el || !w || !r || !sc) return;
    const box = sc.getBoundingClientRect();
    const down = el.getBoundingClientRect().bottom - (box.bottom - below - 8);
    const up = r.getBoundingClientRect().top - (box.top + above + 12);
    glideBy(sc, Math.max(0, Math.min(down, up)));
    if (!still()) play(w, [{ height: '0px', marginBottom: '0px', opacity: 0 }, { opacity: 0, offset: 0.3 }, { height: `${w.offsetHeight}px`, marginBottom: `${-AIR}px`, opacity: 1 }], { duration: GLIDE_MS, easing: EASE });
  }, [answered, above, below]);

  return (
    <Tone wine={colour} d={0.5}>
      <View ref={page} style={{ paddingHorizontal: SIDE, gap: INNER }}>
        <View ref={text} style={{ gap: INNER }}>
          <T size={12} w={700} color={colour} style={{ letterSpacing: 0.6 }}>{t('quizOf', { i: i + 1, m: of })}</T>
          <H size={24}>{tr(q.q, lang)}</H>
          <View style={{ gap: 10 }}>
            {q.options.map((o, k) => {
              const isRight = k === q.answer;
              const isChosen = chosen === k;
              const shown = answered && (isRight || isChosen);
              const border = !answered ? colour + '70' : isRight ? colour : isChosen ? C.danger : lines.box;
              const bg = answered && isRight ? (fills.full ? mix(C.panel, colour, 0.3) : colour + '26') : answered && isChosen ? (fills.full ? mix(C.panel, C.danger, 0.3) : C.danger + '22') : fills.button(C.panel);
              return (
                <Pressable
                  key={k}
                  ref={isRight ? right : undefined}
                  disabled={answered}
                  onPress={() => onPick(i, k)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isChosen, disabled: answered }}
                  {...(isRight && answered && i < of - 1 ? mark('tocan') : {})}
                  style={({ pressed }) => [{ minHeight: 50, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 16, borderWidth: 1.5, borderColor: border, backgroundColor: pressed ? fills.solid(C.panel2) : bg, justifyContent: 'center', opacity: answered && !shown ? 0.55 : 1 }, soft('background-color, border-color, opacity')]}
                >
                  <Option text={tr(o, lang)} sign={shown ? (isRight ? '✓' : '✗') : null} colour={answered && isRight ? colour : C.text} />
                  {isRight ? (
                    <View ref={why} style={[{ overflow: 'hidden', marginHorizontal: -AIR }, answered ? { marginBottom: -AIR } : ({ height: 0, visibility: 'hidden' } as ViewStyle)]}>
                      <T size={14} color={C.text2} style={{ lineHeight: 21, paddingTop: 8, paddingHorizontal: AIR, paddingBottom: AIR }}>{tr(q.why, lang)}</T>
                    </View>
                  ) : null}
                  <Rub line={colour + '70'} on={!answered} />
                </Pressable>
              );
            })}
          </View>
        </View>
        {map && max ? <Karta q={q} width={width - 2 * SIDE} max={max} colour={colour} lit={answered} /> : null}
      </View>
    </Tone>
  );
});

/** Odgovor; znak (✓ / ✗) se upali ispred njega, a tekst mu se glatko izmakne (mjesto za znak ima od početka, pa se ne prelama). */
function Option({ text, sign, colour }: { text: string; sign: '✓' | '✗' | null; colour: string }) {
  const kk = useK();
  const room = 24 * kk;
  // (znak ostaje i dok se gasi)
  const [last, setLast] = useState(sign);
  if (sign && sign !== last) setLast(sign);
  return (
    <View style={{ paddingRight: room }}>
      <Text style={[body(700), { position: 'absolute', left: 0, top: 0, fontSize: 16, color: colour, opacity: sign ? 1 : 0 }, soft('opacity')]}>{last}</Text>
      <Text style={[body(600), { fontSize: 16, color: colour, transform: [{ translateX: sign ? room : 0 }] }, soft('transform, color')]}>{text}</Text>
    </View>
  );
}

/** Rezultat: koliko je točnih, niz dana, bodovi tjedna i pregled današnjih pitanja. */
function Result({ qs, answers, onOpen }: { qs: QuizQ[]; answers: Answer[]; onOpen: (k: number) => void }) {
  const fills = useFills();
  const { t, lang } = useT();
  const quiz = useApp((s) => s.quiz);
  return (
    <View style={{ gap: 12, alignItems: 'center', paddingTop: 12, paddingHorizontal: SIDE }}>
      <H size={30} center>{t('quizResult', { n: quiz.score, m: qs.length })}</H>
      <T size={14} color={C.gold} center>{t('quizStreak', { s: quiz.streak, b: quiz.best })}</T>
      <T size={13} color={C.text2} center>{t('weekPoints')}: {weekPoints(quiz)}</T>
      <T size={13} color={C.muted} center>{t('quizComeBack')}</T>
      {/* pregled današnjih pitanja */}
      <View style={{ alignSelf: 'stretch', gap: 10, paddingTop: 8 }}>
        {qs.map((x, k) => (
          <Pressable key={k} onPress={() => onOpen(k)} accessibilityRole="button" style={{ padding: 12, borderRadius: 14, borderWidth: 1.5, borderColor: qColour(k), backgroundColor: fills.button(C.panel), gap: 4 }}>
            <T size={14} w={600}>{answers[k] === x.answer ? '✓  ' : '✗  '}{tr(x.q, lang)}</T>
            <T size={13} color={qColour(k)}>{tr(x.options[x.answer], lang)}</T>
            <Rub line={qColour(k)} />
          </Pressable>
        ))}
      </View>
    </View>
  );
}
