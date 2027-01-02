// Karta ispod odgovora u dnevnom kvizu (vlasnik, 1. 1. 2027.): mjesta koja se nude, svako sa svojim nazivom, a kad se
// odgovori, na karti zasvijetli ono pravo. Što je na njoj i gdje točno stoji računa `logic/karta.ts`; ovdje su samo boje i
// svjetlo. Karta nema okvira: prema rubovima se mekano gubi.
import React, { memo, useMemo } from 'react';
import { Platform, View, ViewStyle } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { tr } from '../data/form';
import { useT } from '../i18n';
import { planMap, type Cell, type Name } from '../logic/karta';
import type { QuizQ } from '../logic/quiz';
import { useK } from '../textScale';
import { body } from '../theme';
import { Text } from './Txt';
import { textWidth, useFontsTick } from './ui';

const WEB = Platform.OS === 'web';
const LAND = '#FFF0DC';
const LIGHT = '#FFF6E6';
const DARK = '#0c0609';
/** Veličina slova naziva (raste s postavkom „Veličina slova”). */
const SIZE = 12;
/** Koliko traje paljenje pravog mjesta. */
const GLOW_MS = 850;

const LAYER: ViewStyle = { position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 };
/** Kopno se prema rubu gubi; manja karta kraće. */
const vignette = (from: number) => (WEB ? { maskImage: `radial-gradient(ellipse 50% 50%, #000 ${from}%, transparent 100%)`, WebkitMaskImage: `radial-gradient(ellipse 50% 50%, #000 ${from}%, transparent 100%)` } : {}) as ViewStyle;
const glow = (on: boolean) => [LAYER, { opacity: on ? 1 : 0 }, (WEB ? { transitionProperty: 'opacity', transitionDuration: `${GLOW_MS}ms`, transitionTimingFunction: 'ease' } : {}) as ViewStyle];
/** Tamni rub slova: naziv se čita i preko obrisa i preko osvijetljenog mjesta, a crte oko njega ostaju vidljive. */
const INK = (WEB ? { whiteSpace: 'pre', textShadow: '0 0 2px rgba(10,5,8,.95), 0 0 3px rgba(10,5,8,.9), 0 1px 4px rgba(10,5,8,.85)' } : {}) as object;

// (obrisi su u desetinkama piksela, pa su takve i debljine crta)
function Draw({ c, children }: { c: Cell; children: React.ReactNode }) {
  return (
    <Svg width={c.w} height={c.h} viewBox={`0 0 ${c.w * 10} ${c.h * 10}`} style={{ position: 'absolute', left: 0, top: 0 }}>
      {children}
    </Svg>
  );
}

function Label({ n, kk, colour }: { n: Name; kk: number; colour: string }) {
  return (
    <Text style={[body(600), { position: 'absolute', left: n.x, top: n.y, width: n.w, textAlign: 'center', fontSize: SIZE, lineHeight: n.h / n.lines.length / kk, color: colour }, INK]}>
      {n.lines.join('\n')}
    </Text>
  );
}

/** Svjetlo oko obrisa ili točke. */
const HALO = [
  [130, 0.1],
  [80, 0.13],
  [40, 0.2],
];

/** Jedna karta; `right` = redni broj točnog odgovora (ako je na njoj), `lit` = odgovoreno je. */
const Part = memo(function Part({ c, colour, kk, right, offered, lit, four }: { c: Cell; colour: string; kk: number; right: number; offered: boolean; lit: boolean; four: boolean }) {
  const place = offered ? c.places.find((p) => p.k === right) : undefined;
  const s = c.spot;
  const shape = place?.d || (offered ? undefined : s?.d);
  const dots = place?.dot ? [place.dot] : offered ? [] : s?.dots || [];
  return (
    <View style={{ position: 'absolute', left: c.x, top: c.y, width: c.w, height: c.h }}>
      <View style={[LAYER, vignette(four ? 45 : 60)]}>
        <Draw c={c}>
          <Path d={c.land} fill={LAND} fillOpacity={0.055} stroke={LAND} strokeOpacity={0.2} strokeWidth={7} strokeLinejoin="round" fillRule="evenodd" />
        </Draw>
      </View>
      <Draw c={c}>
        {c.home ? <Path d={c.home} fill="none" stroke={LAND} strokeOpacity={0.42} strokeWidth={8} strokeLinejoin="round" /> : null}
        {s?.around ? <Path d={s.around} fill={colour} fillOpacity={0.12} stroke={colour} strokeOpacity={0.6} strokeWidth={8} strokeLinejoin="round" fillRule="evenodd" /> : null}
        {c.places.map((p) => (p.d ? <Path key={p.k} d={p.d} fill={DARK} fillOpacity={0.4} fillRule="evenodd" stroke={colour} strokeOpacity={0.85} strokeWidth={11} strokeLinejoin="round" /> : null))}
        {c.places.map((p) => (p.dot ? <Circle key={p.k} cx={p.dot[0] * 10} cy={p.dot[1] * 10} r={34} fill={DARK} fillOpacity={0.6} stroke={colour} strokeWidth={13} /> : null))}
        {/* područje iz pitanja je na karti od početka; kad se pita gdje je, pokaže se tek uz odgovor */}
        {!offered && s?.d ? <Path d={s.d} fill={colour} fillOpacity={0.3} stroke={colour} strokeOpacity={0.95} strokeWidth={11} strokeLinejoin="round" fillRule="evenodd" /> : null}
        {!offered ? s?.dots.map(([x, y], i) => <Circle key={i} cx={x * 10} cy={y * 10} r={34} fill={colour} stroke={DARK} strokeWidth={12} />) : null}
      </Draw>
      <View style={glow(lit)}>
        <Draw c={c}>
          {shape ? HALO.map(([w, o]) => <Path key={w} d={shape} fill="none" stroke={colour} strokeOpacity={o} strokeWidth={w} strokeLinejoin="round" />) : null}
          {shape ? <Path d={shape} fill={colour} fillOpacity={0.62} stroke={LIGHT} strokeWidth={12} strokeLinejoin="round" fillRule="evenodd" /> : null}
          {dots.map(([x, y], i) => (
            <React.Fragment key={i}>
              <Circle cx={x * 10} cy={y * 10} r={110} fill={colour} fillOpacity={0.2} />
              <Circle cx={x * 10} cy={y * 10} r={70} fill={colour} fillOpacity={0.35} />
              <Circle cx={x * 10} cy={y * 10} r={36} fill={LIGHT} stroke={DARK} strokeWidth={10} />
            </React.Fragment>
          ))}
          {offered && s?.d ? <Path d={s.d} fill={LIGHT} fillOpacity={0.5} stroke={LIGHT} strokeWidth={10} strokeLinejoin="round" fillRule="evenodd" /> : null}
          {offered
            ? s?.dots.map(([x, y], i) => (
                <React.Fragment key={i}>
                  <Circle cx={x * 10} cy={y * 10} r={62} fill={LIGHT} fillOpacity={0.25} />
                  <Circle cx={x * 10} cy={y * 10} r={32} fill={LIGHT} stroke={DARK} strokeWidth={10} />
                </React.Fragment>
              ))
            : null}
        </Draw>
        {offered && s?.name ? <Label n={s.name} kk={kk} colour={LIGHT} /> : null}
      </View>
      {c.places.map((p) => (
        <Label key={p.k} n={p.name} kk={kk} colour="#FFFFFF" />
      ))}
      {!offered && s?.name ? <Label n={s.name} kk={kk} colour={LIGHT} /> : null}
    </View>
  );
});

/** Karta jednog pitanja, široka `width` i visoka najviše `max` px. */
export const Karta = memo(function Karta({ q, width, max, colour, lit }: { q: QuizQ; width: number; max: number; colour: string; lit: boolean }) {
  const kk = useK();
  const { t, lang } = useT();
  const fonts = useFontsTick();
  const plan = useMemo(
    () => planMap(q, { lang, w: width, max, size: SIZE * kk, measure: (text, size) => textWidth(text, size / kk, 600, fonts) }),
    [q, lang, width, max, kk, fonts],
  );
  if (!plan) return null;
  const offered = q.options.every((o) => o.at);
  const names = offered ? q.options.map((o) => tr(o, lang)) : q.spot ? [tr(q.spot.name, lang)] : [];
  return (
    <View accessibilityRole="image" accessibilityLabel={`${t('map')}: ${names.join(', ')}`} {...({ dataSet: { karta: '' } } as object)} style={{ width: plan.w, height: plan.h }} pointerEvents="none">
      {plan.cells.map((c, i) => (
        <Part key={i} c={c} colour={colour} kk={kk} right={q.answer} offered={offered} lit={lit} four={plan.cells.length > 1} />
      ))}
    </View>
  );
});
