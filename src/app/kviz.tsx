import React, { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BatonScroll } from '../components/BatonScroll';
import { PageBackground } from '../components/LiveBackground';
import { pageBack } from '../logic/nav';
import { useSwipeBack } from '../components/useSwipeBack';
import { Btn, H, Label, Row, T, useLines } from '../components/ui';
import { tr } from '../data/form';
import { useT } from '../i18n';
import { dailyQuiz, today, weekPoints } from '../logic/quiz';
import { useStudyClock } from '../logic/study';
import { useApp } from '../store';
import { body, C, RIGHT } from '../theme';

/** Dnevni kviz: 5 pitanja iz Škole vina; nakon odgovora točan odgovor i razlog. */
export default function Kviz() {
  // povlačenje udesno: natrag
  useSwipeBack();
  // i kviz je dio akademije: vrijeme u njemu se zbraja u vrijeme učenja
  useStudyClock();
  const lines = useLines();
  const { t, lang } = useT();
  const insets = useSafeAreaInsets();
  const day = today();
  const qs = useMemo(() => dailyQuiz(day), [day]);
  const quiz = useApp((s) => s.quiz);
  const answerQuiz = useApp((s) => s.answerQuiz);
  const answers = quiz.day === day ? quiz.answers : [];
  const firstOpen = answers.filter((x) => x !== undefined && x !== null).length;
  // trenutno pitanje: prvo neodgovoreno (ili zadnje pogledano nakon odgovora)
  const [i, setI] = useState(Math.min(firstOpen, qs.length));
  const done = answers.filter((x) => x !== undefined && x !== null).length >= qs.length;
  const back = pageBack;
  const q = qs[i];
  const chosen = q ? answers[i] : undefined;
  const answered = chosen !== undefined && chosen !== null;

  return (
    // Škola vina i kviz: tema Podruma, puno tamnija
    <PageBackground kind="podrum">
    <BatonScroll contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: insets.bottom + 32, paddingHorizontal: 20, gap: 16 }}>
      <Row gap={10}>
        <Pressable onPress={back} accessibilityRole="button" accessibilityLabel={t('back')} style={{ width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: lines.chip, alignItems: 'center', justifyContent: 'center' }}>
          <T size={18}>←</T>
        </Pressable>
        <Label>{t('quizTitle').toUpperCase()}</Label>
      </Row>
      {/* napredak: pet točaka (zlatna = točno, crvena = netočno) */}
      <Row gap={8} center>
        {qs.map((x, k) => {
          const a = answers[k];
          const has = a !== undefined && a !== null;
          const col = !has ? C.line2 : a === x.answer ? RIGHT : C.danger;
          return <View key={k} style={{ width: k === i ? 22 : 12, height: 12, borderRadius: 6, backgroundColor: col, borderWidth: k === i ? 1 : 0, borderColor: C.text2 }} />;
        })}
      </Row>
      {q && !(done && i >= qs.length) ? (
        <View style={{ gap: 14 }}>
          <T size={12} color={C.muted}>{t('quizOf', { i: i + 1, m: qs.length })}</T>
          <H size={24}>{tr(q.q, lang)}</H>
          <View style={{ gap: 10 }}>
            {q.options.map((o, k) => {
              const isRight = k === q.answer;
              const isChosen = answered && chosen === k;
              const border = !answered ? lines.chip : isRight ? RIGHT : isChosen ? C.danger : lines.box;
              const bg = answered && isRight ? RIGHT + '22' : answered && isChosen ? C.danger + '22' : C.panel;
              return (
                <Pressable
                  key={k}
                  disabled={answered}
                  onPress={() => answerQuiz(day, i, k, k === q.answer, qs.length)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isChosen, disabled: answered }}
                  style={({ pressed }) => ({ minHeight: 50, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 16, borderWidth: 1.5, borderColor: border, backgroundColor: pressed ? C.panel2 : bg, justifyContent: 'center', opacity: answered && !isRight && !isChosen ? 0.55 : 1 })}
                >
                  <Text style={[body(answered && isRight ? 700 : 600), { fontSize: 16, color: answered && isRight ? RIGHT : C.text }]}>{tr(o, lang)}</Text>
                </Pressable>
              );
            })}
          </View>
          {answered ? (
            <View style={{ gap: 8, padding: 14, borderRadius: 14, backgroundColor: C.panel2 }}>
              <T size={15} w={700} color={chosen === q.answer ? RIGHT : C.danger}>{chosen === q.answer ? t('quizCorrect') : t('quizWrong', { a: tr(q.options[q.answer], lang) })}</T>
              <T size={14} color={C.text2} style={{ lineHeight: 21 }}>{tr(q.why, lang)}</T>
            </View>
          ) : null}
          {answered ? <Btn label={i < qs.length - 1 ? t('quizNext') : t('quizFinish')} onPress={() => setI(i + 1)} /> : null}
        </View>
      ) : (
        <View style={{ gap: 12, alignItems: 'center', paddingTop: 12 }}>
          <H size={30} center>{t('quizResult', { n: quiz.score, m: qs.length })}</H>
          <T size={14} color={C.gold} center>{t('quizStreak', { s: quiz.streak, b: quiz.best })}</T>
          <T size={13} color={C.text2} center>{t('weekPoints')}: {weekPoints(quiz)}</T>
          <T size={13} color={C.muted} center>{t('quizComeBack')}</T>
          {/* pregled današnjih pitanja */}
          <View style={{ alignSelf: 'stretch', gap: 10, paddingTop: 8 }}>
            {qs.map((x, k) => (
              <Pressable key={k} onPress={() => setI(k)} accessibilityRole="button" style={{ padding: 12, borderRadius: 14, borderWidth: 1, borderColor: answers[k] === x.answer ? RIGHT : C.danger, backgroundColor: C.panel, gap: 4 }}>
                <T size={14} w={600}>{tr(x.q, lang)}</T>
                <T size={13} color={RIGHT}>{tr(x.options[x.answer], lang)}</T>
              </Pressable>
            ))}
          </View>
        </View>
      )}
    </BatonScroll>
    </PageBackground>
  );
}
