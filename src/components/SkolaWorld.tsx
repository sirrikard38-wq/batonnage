import React, { useState } from 'react';
import { View } from 'react-native';
import { tr, type Lang } from '../data/form';
import { COUNTRIES, GRAPE_BY_ID, GRAPES } from '../data/svijet';
import { C } from '../theme';
import { nextStage, PourStage, PourTitle, stageOpen } from './Spill';
import { Chip, H, Row, T, useFills, usePal } from './ui';

// Škola vina: vinske države (područja, sorte, stil) i sorte (podrijetlo, gdje rastu, stil) – svaka stavka se
// otvara istom ikonom boce i čaše kao u analizi.

const txt = (lang: Lang) => ({
  countries: lang === 'hr' ? 'Vinske države' : 'Wine countries',
  countriesIntro: lang === 'hr' ? 'Šesnaest vinskih zemalja: njihova glavna područja, sorte i kakva se vina ondje rade. Dodirni zemlju za detalje.' : 'Sixteen wine countries: their main regions, grapes and what their wines are like. Tap a country for details.',
  grapes: lang === 'hr' ? 'Sorte grožđa' : 'Grape varieties',
  grapesIntro: lang === 'hr' ? 'Najvažnije svjetske i hrvatske sorte: odakle su, gdje rastu i kakvo vino daju.' : 'The most important international and Croatian grapes: where they come from, where they grow and what wine they make.',
  regions: lang === 'hr' ? 'Glavna područja' : 'Main regions',
  mainGrapes: lang === 'hr' ? 'Sorte' : 'Grapes',
  fact: lang === 'hr' ? 'Zanimljivost' : 'Did you know',
  white: lang === 'hr' ? 'Bijela' : 'White',
  red: lang === 'hr' ? 'Crna' : 'Red',
  all: lang === 'hr' ? 'Sve' : 'All',
  origin: lang === 'hr' ? 'Podrijetlo' : 'Origin',
  where: lang === 'hr' ? 'Gdje raste' : 'Where it grows',
  style: lang === 'hr' ? 'Kakvo vino daje' : 'The wine it makes',
  also: lang === 'hr' ? 'Druga imena' : 'Other names'
});

function Fact({ title, children }: { title: string; children: string }) {
  const fills = useFills();
  return (
    <View style={{ flexDirection: 'row', gap: 8, padding: 10, borderRadius: 12, backgroundColor: fills.solid(C.panel2) }}>
      <T size={13} color={C.gold} w={700}>{title}</T>
      <T size={13} color={C.text2} style={{ flex: 1 }}>{children}</T>
    </View>
  );
}

function Card({ children }: { children: React.ReactNode }) {
  return <View style={{ gap: 8, paddingVertical: 12, borderTopWidth: 1, borderColor: C.line }}>{children}</View>;
}

export function CountriesPage({ lang, onGrape }: { lang: Lang; onGrape?: (id: string) => void }) {
  const pal = usePal();
  const s = txt(lang);
  const [st, setSt] = useState<Record<string, PourStage>>({});
  return (
    <View style={{ gap: 6 }}>
      <H size={34}>{s.countries}</H>
      <T size={15} color={C.text2}>{s.countriesIntro}</T>
      {COUNTRIES.map((c) => {
        const stage = st[c.id] || 0;
        return (
          <Card key={c.id}>
            <View style={{ alignItems: 'center' }}>
              <PourTitle label={tr(c.name, lang)} stage={stage} ink={pal.text} wine={pal.sel} size={22} onPress={() => setSt((x) => ({ ...x, [c.id]: nextStage(stage) }))} />
            </View>
            <T size={13} color={C.muted} center>{tr(c.styles, lang)}</T>
            {stageOpen(stage) ? (
              <View style={{ gap: 10, paddingTop: 4 }}>
                <T size={14} color={C.text2} style={{ lineHeight: 21 }}>{tr(c.intro, lang)}</T>
                <T size={11} w={700} color={C.muted} style={{ letterSpacing: 1.2 }}>{s.regions.toUpperCase()}</T>
                {c.regions.map((r) => (
                  <View key={r.n} style={{ gap: 2 }}>
                    <T size={15} w={700}>{r.n}</T>
                    <T size={13} color={C.text2} style={{ lineHeight: 19 }}>{tr(r.p, lang)}</T>
                  </View>
                ))}
                {c.grapes.length ? (
                  <>
                    <T size={11} w={700} color={C.muted} style={{ letterSpacing: 1.2 }}>{s.mainGrapes.toUpperCase()}</T>
                    <Row wrap gap={6} style={{ rowGap: 6 }}>
                      {c.grapes.map((g) => (GRAPE_BY_ID[g] ? <Chip key={g} small label={GRAPE_BY_ID[g].name} onPress={onGrape ? () => onGrape(g) : undefined} /> : null))}
                    </Row>
                  </>
                ) : null}
                <Fact title={s.fact}>{tr(c.fact, lang)}</Fact>
              </View>
            ) : null}
          </Card>
        );
      })}
    </View>
  );
}

export function GrapesPage({ lang, focus }: { lang: Lang; focus?: string | null }) {
  const pal = usePal();
  const s = txt(lang);
  const [st, setSt] = useState<Record<string, PourStage>>({});
  const [col, setCol] = useState<'all' | 'b' | 'c'>('all');
  // sorta otvorena iz popisa države
  const [shownFocus, setShownFocus] = useState<string | null>(null);
  if (focus && focus !== shownFocus) {
    setShownFocus(focus);
    setSt((x) => ({ ...x, [focus]: 1 }));
    setCol('all');
  }
  const list = GRAPES.filter((g) => col === 'all' || g.colour === col);
  return (
    <View style={{ gap: 6 }}>
      <H size={34}>{s.grapes}</H>
      <T size={15} color={C.text2}>{s.grapesIntro}</T>
      <Row gap={6} style={{ paddingVertical: 6 }}>
        <Chip small label={s.all} on={col === 'all'} onPress={() => setCol('all')} />
        <Chip small label={s.white} on={col === 'b'} onPress={() => setCol('b')} />
        <Chip small label={s.red} on={col === 'c'} onPress={() => setCol('c')} />
      </Row>
      {list.map((g) => {
        const stage = st[g.id] || 0;
        return (
          <Card key={g.id}>
            <View style={{ alignItems: 'center' }}>
              <PourTitle label={g.name} stage={stage} ink={pal.text} wine={pal.sel} size={22} onPress={() => setSt((x) => ({ ...x, [g.id]: nextStage(stage) }))} />
            </View>
            <T size={13} color={C.muted} center>{(g.colour === 'b' ? s.white : s.red) + ' · ' + tr(g.origin, lang)}</T>
            {stageOpen(stage) ? (
              <View style={{ gap: 8, paddingTop: 4 }}>
                <T size={11} w={700} color={C.muted} style={{ letterSpacing: 1.2 }}>{s.style.toUpperCase()}</T>
                <T size={14} color={C.text2} style={{ lineHeight: 21 }}>{tr(g.style, lang)}</T>
                <T size={11} w={700} color={C.muted} style={{ letterSpacing: 1.2 }}>{s.where.toUpperCase()}</T>
                <T size={14} color={C.text2} style={{ lineHeight: 21 }}>{tr(g.where, lang)}</T>
                {g.also?.length ? (
                  <>
                    <T size={11} w={700} color={C.muted} style={{ letterSpacing: 1.2 }}>{s.also.toUpperCase()}</T>
                    <T size={14} color={C.text2}>{g.also.map((a) => `${a.n} (${tr(a.w, lang)})`).join(' · ')}</T>
                  </>
                ) : null}
                {g.fact ? <Fact title={s.fact}>{tr(g.fact, lang)}</Fact> : null}
              </View>
            ) : null}
          </Card>
        );
      })}
    </View>
  );
}
