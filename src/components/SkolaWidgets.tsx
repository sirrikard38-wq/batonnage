import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { SText, Text } from './Txt';
import Svg, { G, Line, Path, Rect } from 'react-native-svg';
import type { Lang } from '../data/form';
import { body, C } from '../theme';
import { blob, useLiquidClock } from './liquid';
import { Chip, LiquidView, Row, T, useLines, usePal } from './ui';
import { useK } from '../textScale';

const tx = (lang: Lang, hr: string, en: string) => (lang === 'hr' ? hr : en);

/** Vaga mekoće i tvrdoće: dodaješ sastojke i vidiš kamo se vaga nagne. */
/** Mala okrugla „kapljica” (tekući krug) za crteže. */
const drop = (cx: number, cy: number, r: number, tt: number) => blob(cx - r, cx + r, cy - r, cy + r, tt, 0.3, 0, 0.08);

/** Kapljica koja se sama lagano njiše (osvježava se samo ona, ne cijeli crtež oko nje). */
const Drop = React.memo(function Drop({ cx, cy, r, phase = 0, fill }: { cx: number; cy: number; r: number; phase?: number; fill: string }) {
  const tick = useLiquidClock(true);
  return <Path d={drop(cx, cy, r, tick + phase)} fill={fill} />;
});

export function Vaga({ lang }: { lang: Lang }) {
  const pal = usePal();
  const lines = useLines();
  const soft = [tx(lang, 'Šećeri', 'Sugar'), tx(lang, 'Alkohol', 'Alcohol'), tx(lang, 'Viši alkoholi', 'Glycerol')];
  const hard = [tx(lang, 'Kiselost', 'Acidity'), tx(lang, 'Tanini', 'Tannin'), tx(lang, 'Mineralnost', 'Minerality')];
  const [v, setV] = useState([1, 2, 1, 2, 1, 1]);
  const m = v[0] + v[1] + v[2];
  const t = v[3] + v[4] + v[5];
  const tilt = Math.max(-14, Math.min(14, (t - m) * 3.5)); // pozitivno = desna (tvrdoća) strana dolje
  const verdict = Math.abs(t - m) <= 1 ? tx(lang, 'Uravnoteženo', 'Balanced') : m > t ? tx(lang, 'Prevladava mekoća – vino je mekano, može biti „teško”', 'Softness dominates – soft, possibly heavy') : tx(lang, 'Prevladava tvrdoća – vino je oštro, trpko', 'Hardness dominates – sharp, astringent');
  const set = (i: number, d: number) => setV(v.map((x, k) => (k === i ? Math.max(0, Math.min(3, x + d)) : x)));
  const rad = (tilt * Math.PI) / 180;
  const lx = 150 - 100 * Math.cos(rad);
  const ly = 50 - 100 * Math.sin(rad);
  const rx = 150 + 100 * Math.cos(rad);
  const ry = 50 + 100 * Math.sin(rad);
  const row = (label: string, i: number) => (
    <Row key={i} gap={6} style={{ justifyContent: 'space-between' }}>
      <T size={13} style={{ flex: 1 }}>{label}</T>
      <Pressable onPress={() => set(i, -1)} accessibilityRole="button" accessibilityLabel={`${label} −`} style={{ width: 32, height: 32, borderRadius: 16, borderWidth: 1, borderColor: lines.chip, alignItems: 'center', justifyContent: 'center' }}>
        <T size={16}>−</T>
      </Pressable>
      <View style={{ flexDirection: 'row', gap: 3 }}>
        {[0, 1, 2].map((k) => <LiquidView key={k} fill={k < v[i] ? pal.sel : null} style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: k < v[i] ? 'transparent' : C.line2 }} />)}
      </View>
      <Pressable onPress={() => set(i, 1)} accessibilityRole="button" accessibilityLabel={`${label} +`} style={{ width: 32, height: 32, borderRadius: 16, borderWidth: 1, borderColor: lines.chip, alignItems: 'center', justifyContent: 'center' }}>
        <T size={16}>+</T>
      </Pressable>
    </Row>
  );
  return (
    <View style={{ gap: 10, padding: 12, borderRadius: 16, backgroundColor: C.panel, borderWidth: 1, borderColor: lines.box }}>
      <View style={{ alignItems: 'center' }}>
        <Svg width={300} height={150} viewBox="0 0 300 150">
          <Path d="M150 50 L150 135 M118 140 H182" stroke={C.muted} strokeWidth={3} strokeLinecap="round" />
          <Path d="M140 50 L150 36 L160 50 Z" fill={C.muted} />
          <Line x1={lx} y1={ly} x2={rx} y2={ry} stroke={pal.sel} strokeWidth={4} strokeLinecap="round" />
          {[{ x: lx, y: ly, n: m, label: tx(lang, 'MEKOĆA', 'SOFT') }, { x: rx, y: ry, n: t, label: tx(lang, 'TVRDOĆA', 'HARD') }].map((pan, k) => (
            <G key={k}>
              <Path d={`M${pan.x} ${pan.y} L${pan.x - 26} ${pan.y + 38} M${pan.x} ${pan.y} L${pan.x + 26} ${pan.y + 38}`} stroke={C.dim} strokeWidth={1.2} />
              <Path d={`M${pan.x - 32} ${pan.y + 38} Q${pan.x} ${pan.y + 56} ${pan.x + 32} ${pan.y + 38} Z`} fill={C.line2} stroke={pal.sel} strokeWidth={1.5} />
              {Array.from({ length: pan.n }).map((_, j) => (
                <Drop key={j} cx={pan.x - 20 + (j % 5) * 10} cy={pan.y + 33 - Math.floor(j / 5) * 9} r={4} phase={j * 1.3 + k * 5} fill={k === 0 ? '#E8CF6A' : '#9B1B30'} />
              ))}
              <SText x={pan.x} y={pan.y + 66} fill={C.muted} fontSize={10} fontWeight="700" textAnchor="middle" fontFamily={body(700).fontFamily as string}>{pan.label}</SText>
            </G>
          ))}
        </Svg>
      </View>
      <T size={14} w={700} center color={pal.selText}>{verdict}</T>
      <View style={{ gap: 6 }}>
        <T size={11} w={700} color={C.muted} style={{ letterSpacing: 1.4 }}>{tx(lang, 'MEKOĆA', 'SOFTNESS')}</T>
        {soft.map((s, i) => row(s, i))}
        <T size={11} w={700} color={C.muted} style={{ letterSpacing: 1.4, marginTop: 6 }}>{tx(lang, 'TVRDOĆA', 'HARDNESS')}</T>
        {hard.map((s, i) => row(s, i + 3))}
      </View>
    </View>
  );
}

/** Gumb godine u krivulji razvoja: uzak, svih deset stane u jedan red. */
function YearChip({ n, on, onPress }: { n: number; on: boolean; onPress: () => void }) {
  const pal = usePal();
  const lines = useLines();
  const kk = useK();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: on }} aria-selected={on} accessibilityLabel={String(n)} hitSlop={{ top: 6, bottom: 6 }} style={{ flex: 1, minWidth: 0, height: 34 * kk, borderRadius: 17 * kk, alignItems: 'center', justifyContent: 'center' }}>
      <LiquidView bubbly fill={on ? pal.sel : null} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, borderRadius: 17 * kk, borderWidth: on ? 0 : 1, borderColor: lines.chip, backgroundColor: 'transparent' }} />
      <Text style={[body(on ? 700 : 500), { fontSize: 12, color: on ? pal.ink : C.text2 }]}>{n}</Text>
    </Pressable>
  );
}

/** Krivulja razvoja vina: dodirni godinu i vidi u kojem je stupnju. */
export function Razvoj({ lang }: { lang: Lang }) {
  const pal = usePal();
  const lines = useLines();
  const [year, setYear] = useState(5);
  // crtež je širok najviše 300 px, a na uskom zaslonu koliko ima mjesta u okviru (ne ulazi u njegov rub)
  const [boxW, setBoxW] = useState(0);
  const W = boxW ? Math.min(300, boxW) : 300;
  const H = 162;
  // natpis „zrelost” stoji iznad crteža, u svom pojasu: krivulja i kapljica (i na vrhuncu) ostaju ispod njega
  const TOP = 34;
  const q = (x: number) => 1 - Math.pow((x - 5) / 6.2, 2) * (x > 5 ? 1.25 : 1); // kakvoća kroz godine (vrhunac oko 5. godine)
  const px = (x: number) => 20 + (x / 10) * (W - 40);
  const py = (y: number) => H - 22 - Math.max(0, y) * (H - 22 - TOP);
  let d = '';
  for (let x = 0.5; x <= 10.001; x += 0.25) d += (d ? ' L' : 'M') + px(x).toFixed(1) + ' ' + py(q(x)).toFixed(1);
  const stage = year <= 2 ? tx(lang, 'Mlado – osnovne osobine su tu, može se još razvijati', 'Young – the basics are there, still developing') : year <= 3 ? tx(lang, 'Spremno – ima sve osobine i može se piti', 'Ready – has all its qualities and can be enjoyed') : year <= 6 ? tx(lang, 'Zrelo – na vrhuncu, osobine se drže', 'Mature – at its peak, holding its qualities') : tx(lang, 'Staro – gubi osobine, treba ga što prije popiti', 'Old – losing its qualities, drink it soon');
  return (
    <View style={{ gap: 10, padding: 12, borderRadius: 16, backgroundColor: C.panel, borderWidth: 1, borderColor: lines.box }}>
      <View onLayout={(e) => setBoxW(Math.floor(e.nativeEvent.layout.width))} style={{ alignItems: 'center' }}>
        <Svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
          <Rect x={px(4)} y={4} width={px(6) - px(4)} height={H - 26} fill={pal.sel} opacity={0.1} />
          <SText x={(px(4) + px(6)) / 2} y={17} fill={C.text2} fontSize={11} textAnchor="middle" fontFamily={body(700).fontFamily as string}>{tx(lang, 'zrelost', 'peak')}</SText>
          <Path d={`M20 ${H - 22} H${W - 10}`} stroke={C.dim} strokeWidth={1} />
          <Path d={d} fill="none" stroke={pal.sel} strokeWidth={2.5} strokeLinecap="round" />
          {Array.from({ length: 10 }, (_, k) => k + 1).map((x) => (
            <SText key={x} x={px(x)} y={H - 8} fill={x === year ? pal.selText : C.dim} fontSize={10} textAnchor="middle" fontFamily={body(700).fontFamily as string}>{x}</SText>
          ))}
          <Line x1={px(year)} y1={py(q(year))} x2={px(year)} y2={H - 22} stroke={pal.sel} strokeWidth={1} strokeDasharray="3 3" />
          <Drop cx={px(year)} cy={py(q(year))} r={6} fill={pal.sel} />
        </Svg>
      </View>
      {/* godine 1–10 u jednom redu: deset jednakih gumba koji dijele širinu (uski zaslon ih samo suzi) */}
      <View style={{ flexDirection: 'row', gap: 3, alignSelf: 'stretch' }}>
        {Array.from({ length: 10 }, (_, k) => k + 1).map((x) => (
          <YearChip key={x} n={x} on={x === year} onPress={() => setYear(x)} />
        ))}
      </View>
      <T size={12} color={C.muted} center>{tx(lang, 'godina nakon berbe – primjer vina kojem je vrhunac 4.–6. godine', 'years after vintage – example of a wine peaking in years 4–6')}</T>
      <T size={14} w={700} center color={pal.selText}>{stage}</T>
    </View>
  );
}

/** Tablica šećera za mirna vina i pjenušce. */
export function Seceri({ lang }: { lang: Lang }) {
  const pal = usePal();
  const lines = useLines();
  const [sp, setSp] = useState(false);
  const [sel, setSel] = useState<number | null>(null);
  const still: [string, string][] = [[tx(lang, 'Suho', 'Dry'), 'do 4 g/l'], [tx(lang, 'Polusuho', 'Off-dry'), '4–12 g/l'], [tx(lang, 'Poluslatko', 'Medium sweet'), '12–50 g/l'], [tx(lang, 'Slatko', 'Sweet'), '> 50 g/l']];
  const spark: [string, string][] = [['Pas dosé', '< 3 g/l'], ['Extra brut', '< 6 g/l'], ['Brut', '< 12 g/l'], ['Extra dry', '12–17 g/l'], ['Sec', '17–32 g/l'], ['Demi sec', '33–50 g/l'], [tx(lang, 'Slatko', 'Sweet'), '> 50 g/l']];
  const rows = sp ? spark : still;
  return (
    <View style={{ gap: 10, padding: 12, borderRadius: 16, backgroundColor: C.panel, borderWidth: 1, borderColor: lines.box }}>
      <Row center gap={8}>
        <Chip small label={tx(lang, 'Mirna vina', 'Still wine')} on={!sp} onPress={() => { setSp(false); setSel(null); }} />
        <Chip small label={tx(lang, 'Pjenušci', 'Sparkling')} on={sp} onPress={() => { setSp(true); setSel(null); }} />
      </Row>
      {rows.map(([n, g], i) => {
        const on = sel === i;
        const w = ((i + 1) / rows.length) * 100;
        return (
          <Pressable key={n + i} onPress={() => setSel(on ? null : i)} accessibilityRole="button" accessibilityLabel={`${n} ${g}`} style={{ gap: 3 }}>
            <Row gap={8} style={{ justifyContent: 'space-between' }}>
              <T size={13} w={on ? 700 : 500} color={on ? pal.selText : C.text}>{n}</T>
              <T size={12} color={C.muted}>{g}</T>
            </Row>
            <View style={{ height: 6, borderRadius: 3, backgroundColor: C.line }}>
              <LiquidView bubbly fill={on ? pal.sel : null} style={{ width: `${w}%`, height: 6, borderRadius: 3, backgroundColor: on ? 'transparent' : C.line2 }} />
            </View>
          </Pressable>
        );
      })}
      <T size={12} color={C.muted} center>{tx(lang, 'neprevreli šećer u gramima po litri', 'residual sugar in grams per litre')}</T>
    </View>
  );
}
