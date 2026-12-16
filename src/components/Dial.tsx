import React, { memo, useEffect, useId, useMemo, useRef, useState } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Defs, Path, RadialGradient, Stop, Text as SvgText, TextPath } from 'react-native-svg';
import type { GlassShape } from '../data/glasses';
import { C, HEAD_FAMILY, MAX_W, mix } from '../theme';
import { Glass } from './Glass';
import type { PosChannel } from './parts';
import { useLit, usePalAt } from './ui';
import { onFrames, SLOW } from './frameClock';

const SPANS: [number, number][] = [[-40, 40], [50, 130], [140, 220], [230, 310]];

const pt = (cx: number, cy: number, r: number, a: number) => {
  const rad = ((a - 90) * Math.PI) / 180;
  return `${(cx + r * Math.cos(rad)).toFixed(1)} ${(cy + r * Math.sin(rad)).toFixed(1)}`;
};
/** Luk u smjeru kazaljke (0° = vrh). */
const arcCW = (cx: number, cy: number, r: number, a0: number, a1: number) => `M${pt(cx, cy, r, a0)} A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${pt(cx, cy, r, a1)}`;
/** Luk suprotno od kazaljke – da natpis na dnu stoji uspravno. */
const arcCCW = (cx: number, cy: number, r: number, a0: number, a1: number) => `M${pt(cx, cy, r, a0)} A${r} ${r} 0 ${a0 - a1 > 180 ? 1 : 0} 0 ${pt(cx, cy, r, a1)}`;

type Props = {
  labels: string[];
  active: number;
  /** Ispunjenost svake kategorije 0–1 (svijetli dio luka). */
  progress: number[];
  /** Broj stavki po kategoriji – luk se dijeli na toliko dijelova. */
  counts?: number[];
  dots?: boolean[];
  onPick: (i: number) => void;
  glass: GlassShape;
  colour: string;
  /** Udio volumena čaše (0–1). */
  level: number;
  sparkling?: boolean;
  /** Položaj listanja kategorija – svjetlo ga prati dok se povlači. */
  pos?: PosChannel;
};

export const DIAL_H = 236;
const CY = DIAL_H / 2;
const R_OUT = 118;

/** Kriška (prsten između r0 i r1) od kuta a0 do a1. */
const wedge = (cx: number, cy: number, r0: number, r1: number, a0: number, a1: number) =>
  `M${pt(cx, cy, r0, a0)} A${r0} ${r0} 0 0 1 ${pt(cx, cy, r0, a1)} L${pt(cx, cy, r1, a1)} A${r1} ${r1} 0 0 0 ${pt(cx, cy, r1, a0)} Z`;

/** Dio luka kao kobasica: u sredini pun, prema spoju se lagano suzi (blagi zavoj prema unutra). */
function sausage(cx: number, cy: number, r: number, b0: number, b1: number, capStart: boolean, capEnd: boolean, W = 10, ripple?: { amp: number; ph: number }): string {
  const steps = 10;
  // ispunjeni dio ima i lagani val po dužini (nestaje prema krajevima, da spojevi ostanu čisti)
  const wave = (t: number) => (ripple ? 1 + ripple.amp * Math.sin(Math.PI * t) * Math.sin(t * 2 * Math.PI * 1.2 + ripple.ph) : 1);
  const w = (t: number) => W * (0.8 + 0.2 * Math.sin(Math.PI * t)) * wave(t);
  const outer: string[] = [];
  const inner: string[] = [];
  for (let k = 0; k <= steps; k++) {
    const t = k / steps;
    const a = b0 + (b1 - b0) * t;
    outer.push(pt(cx, cy, r + w(t) / 2, a));
    inner.unshift(pt(cx, cy, r - w(t) / 2, a));
  }
  const e = (w(0) / 2).toFixed(2);
  // na krajevima kategorije zaobljeno, između dijelova ravni spoj
  const endCap = capEnd ? ` A${e} ${e} 0 0 1 ${inner[0]}` : ` L${inner[0]}`;
  const startCap = capStart ? ` A${e} ${e} 0 0 1 ${outer[0]}` : ' Z';
  return 'M' + outer.join(' L') + endCap + ' L' + inner.join(' L') + (capStart ? startCap + ' Z' : startCap);
}

/** Kut koji se glatko pomakne do novog (najkraćim putem); dok se povlači prstom, postavlja se izravno. */
function useAngle(target: number) {
  const [a, setA] = useState(target);
  // nakon povlačenja prijelaz se ponovno pokreće prema cilju (ako je prst stao negdje između)
  const [rel, setRel] = useState(0);
  const cur = useRef(a);
  const dragging = useRef(false);
  useEffect(() => {
    cur.current = a;
  });
  useEffect(() => {
    const from = cur.current;
    const d = ((((target - from) % 360) + 540) % 360) - 180;
    if (Math.abs(d) < 0.01) return;
    const to = from + d;
    let raf = 0;
    let start = 0;
    const step = (now: number) => {
      if (dragging.current) return; // prst je preuzeo svjetlo; kad ga pusti, prijelaz kreće ispočetka
      if (!start) start = now;
      const t = Math.min(1, (now - start) / 380);
      const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      setA(from + (to - from) * e);
      if (t < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, rel]);
  return { a, setA, dragging, release: () => setRel((r) => r + 1) };
}

/** Sporo vrijeme (u sekundama) za lagano kretanje ispunjenih dijelova; staje kad ništa nije ispunjeno. */
function useTick(on: boolean): number {
  const [t, setT] = useState(0);
  useEffect(() => {
    if (!on) return;
    // u zajedničkom ritmu s ostalim živim dijelovima
    return onFrames(SLOW, (now) => setT(now / 1000));
  }, [on]);
  return t;
}

const sameNums = (a: number[] | undefined, b: number[] | undefined) => a === b || (!!a && !!b && a.length === b.length && a.every((x, i) => x === b[i]));

/**
 * Lukovi kategorija (podijeljeni na stavke; ispunjeni svijetle i lagano „žive”). Zaseban dio koji se pamti:
 * klizanje svjetla i podebljavanje natpisa ne računaju ga iznova, a sat za življenje ispunjenih dijelova
 * osvježava samo njega.
 */
const DialArcs = memo(
  function DialArcs({ cx, counts, progress, sel }: { cx: number; counts?: number[]; progress: number[]; sel: string }) {
    const anyLit = progress.some((p) => (p || 0) > 0);
    const tick = useTick(anyLit);
    // sivi (neispunjeni) dijelovi se ne mijenjaju: oblik im se izračuna jednom
    const countsKey = (counts || []).join(',');
    const base = useMemo(() => {
      const cs = countsKey ? countsKey.split(',').map(Number) : [];
      return SPANS.map(([a0, a1], i) => {
        const n = Math.max(1, cs[i] || 1);
        return Array.from({ length: n }, (_, k) => sausage(cx, CY, 80, a0 + ((a1 - a0) * k) / n, a0 + ((a1 - a0) * (k + 1)) / n, k === 0, k === n - 1));
      });
    }, [cx, countsKey]);
    return (
      <>
        {SPANS.map(([a0, a1], i) => {
          // luk je podijeljen na onoliko dijelova koliko kategorija ima stavki; ispunjeni svijetle
          const n = Math.max(1, (counts && counts[i]) || 1);
          const lit = Math.round(Math.max(0, Math.min(1, progress[i] || 0)) * n);
          const grey = '#2E1D2A'; // sve sivo; svijetli samo ispunjeno
          return Array.from({ length: n }, (_, k) => {
            if (k >= lit) return <Path key={`s${i}-${k}`} d={base[i]?.[k] ?? ''} fill={grey} />;
            const b0 = a0 + ((a1 - a0) * k) / n;
            const b1 = a0 + ((a1 - a0) * (k + 1)) / n;
            // ispunjeno „živi” kao tekućina: val svjetline, valoviti rub i polagano disanje (širi se i skuplja)
            const ph = (((b0 + b1) / 2) * Math.PI) / 180;
            const breath = Math.sin(tick * ((2 * Math.PI) / 4.2)); // jedan udah ≈ 4 s
            const glow = 0.78 + 0.16 * (0.5 + 0.5 * Math.sin(tick * 2.1 - ph * 3)) + 0.06 * (0.5 + 0.5 * breath);
            const w = 10 * (1 + 0.058 * Math.sin(tick * 1.6 - ph * 4) + 0.06 * breath);
            const ripple = { amp: 0.07, ph: tick * 2.4 - ph * 5 };
            return <Path key={`s${i}-${k}`} d={sausage(cx, CY, 80, b0, b1, k === 0, k === n - 1, w, ripple)} fill={sel} fillOpacity={glow} />;
          });
        })}
      </>
    );
  },
  (a, b) => a.cx === b.cx && a.sel === b.sel && sameNums(a.counts, b.counts) && sameNums(a.progress, b.progress),
);

/** Četiri područja za dodir oko čaše (pamte se: ne crtaju se iznova dok svjetlo klizi). */
const DialHits = memo(function DialHits({ labels, active, cx, w, onPick }: { labels: string[]; active: number; cx: number; w: number; onPick: (i: number) => void }) {
  const hit = [
    { top: 0, left: cx - 60, width: 120, height: 40 },
    { top: CY - 40, left: cx + 70, width: w - cx - 70, height: 80 },
    { top: DIAL_H - 40, left: cx - 60, width: 120, height: 40 },
    { top: CY - 40, left: 0, width: cx - 70, height: 80 }
  ];
  return (
    <>
      {hit.map((r, i) => (
        <Pressable key={i} onPress={() => onPick(i)} accessibilityRole="button" accessibilityLabel={labels[i]} accessibilityState={{ selected: active === i }} style={{ position: 'absolute', ...r }} />
      ))}
    </>
  );
});

/** Kotač: četiri kategorije oko čaše na bijeloj podlozi; odabrana svijetli kao kriška. */
export function Dial({ labels, active, progress, counts, dots, onPick, glass, colour, level, sparkling, pos }: Props) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  // natpisi su uz kotač (najslabija nijansa), odabrano je u boji odabranih elemenata
  const pal = usePalAt(0);
  const W = Math.min(useWindowDimensions().width, MAX_W);
  const CX = W / 2;
  const text = (i: number) => labels[i].toUpperCase() + (dots && dots[i] ? ' •' : '');
  const sideAvail = CX - 94 - 12;
  const sideSize = (i: number) => Math.max(9, Math.min(12.5, (sideAvail / text(i).length - 1.4) / 0.72));
  // svjetlo odabrane kategorije glatko klizi do nove (najkraćim putem oko kruga)
  const { a: mid, setA, dragging, release } = useAngle(active * 90);
  const [isDrag, setIsDrag] = useState(false);
  // dok se kategorije povlače prstom, svjetlo je točno na istom mjestu; kad se pusti, ostaje tamo
  useEffect(
    () =>
      pos
        ? pos.sub((p) => {
            dragging.current = p !== null;
            setIsDrag(p !== null);
            if (p !== null) setA(p * 90);
            else release();
          })
        : undefined,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [pos, setA, dragging]
  );
  // dodir ima prednost pred povlačenjem koje se još smiruje
  const latest = useRef(onPick);
  useEffect(() => {
    latest.current = onPick;
  });
  const [pick] = useState(() => (i: number) => {
    dragging.current = false;
    setIsDrag(false);
    latest.current(i);
  });
  const s0 = mid - 40;
  const s1 = mid + 40;
  // istaknuti natpis: pri dodiru odmah, a dok se povlači prstom čim svjetlo prijeđe pola puta do nove kategorije
  const shownActive = isDrag ? ((Math.round(mid / 90) % 4) + 4) % 4 : active;
  // odabrana kategorija je ~20 % podebljanija (obrub slova iste boje), prijelaz je brz i gladak
  const b0 = useLit(shownActive === 0, 500);
  const b1 = useLit(shownActive === 1, 500);
  const b2 = useLit(shownActive === 2, 500);
  const b3 = useLit(shownActive === 3, 500);
  const bold = (i: number) => ({ stroke: labelFill(i), strokeWidth: 0.36 * [b0, b1, b2, b3][i], strokeLinejoin: 'round' as const });
  // boja natpisa se glatko „upali” (0,5 s) čim se kategorija odabere
  const labelFill = (i: number) => mix(pal.wine ? pal.text : C.muted, pal.selText, [b0, b1, b2, b3][i]);
  // Dijelovi koji se ne mijenjaju dok svjetlo klizi (prijelazi boja, sjaj, podloga, točkice): isti elementi
  // iz zapamćenog, pa ih klizanje (60 puta u sekundi) ne slaže iznova.
  const defs = useMemo(
    () => (
      <Defs>
        <RadialGradient id={'glow' + uid} cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor={colour} stopOpacity={0.55} />
          <Stop offset="1" stopColor={colour} stopOpacity={0} />
        </RadialGradient>
        <RadialGradient id={'slice' + uid} cx={CX} cy={CY} r={R_OUT} gradientUnits="userSpaceOnUse">
          <Stop offset="0.6" stopColor={pal.sel} stopOpacity={0.23} />
          <Stop offset="0.84" stopColor={pal.sel} stopOpacity={0.1} />
          <Stop offset="1" stopColor={pal.sel} stopOpacity={0} />
        </RadialGradient>
        {/* gore i dolje natpis ide po luku, lijevo i desno vodoravno (da se lako čita) */}
        {[arcCW(CX, CY, 95, -70, 70), arcCCW(CX, CY, 104, 250, 110)].map((d, i) => <Path key={i} id={`lp${i}${uid}`} d={d} />)}
      </Defs>
    ),
    [uid, colour, CX, pal.sel],
  );
  const glow = useMemo(() => <Circle cx={CX} cy={CY} r={116} fill={`url(#glow${uid})`} />, [CX, uid]);
  const plate = useMemo(() => <Circle cx={CX} cy={CY} r={74} fill="#FFFFFF" />, [CX]);
  const marks = useMemo(
    () =>
      [45, 135, 225, 315].map((a) => {
        const [x, y] = pt(CX, CY, 95, a).split(' ').map(Number);
        return <Circle key={a} cx={x} cy={y} r={1.6} fill={C.dim} />;
      }),
    [CX],
  );
  return (
    <View style={{ height: DIAL_H, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ width: W, height: DIAL_H, alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={W} height={DIAL_H} viewBox={`0 0 ${W} ${DIAL_H}`} style={{ position: 'absolute' }} pointerEvents="none">
          {defs}
          {glow}
          {/* odabrana kategorija zasvijetli kao kriška sa zrakama iz kruga */}
          <Path d={wedge(CX, CY, 66, R_OUT, s0 - 8, s1 + 8)} fill={`url(#slice${uid})`} />
          {plate}
          <DialArcs cx={CX} counts={counts} progress={progress} sel={pal.sel} />
          {marks}
          {[0, 2].map((i, k) => (
            <SvgText key={i} fill={labelFill(i)} {...bold(i)} fontSize={shownActive === i ? 14 : 12.5} letterSpacing={2.6} fontFamily={HEAD_FAMILY} textAnchor="middle">
              <TextPath href={`#lp${k}${uid}`} startOffset="50%">
                {text(i)}
              </TextPath>
            </SvgText>
          ))}
          <SvgText x={CX + 94} y={CY + 4} fill={labelFill(1)} {...bold(1)} fontSize={sideSize(1) + (shownActive === 1 ? 1 : 0)} letterSpacing={1.4} fontFamily={HEAD_FAMILY} textAnchor="start">{text(1)}</SvgText>
          <SvgText x={CX - 94} y={CY + 4} fill={labelFill(3)} {...bold(3)} fontSize={sideSize(3) + (shownActive === 3 ? 1 : 0)} letterSpacing={1.4} fontFamily={HEAD_FAMILY} textAnchor="end">{text(3)}</SvgText>
        </Svg>
        <View style={{ position: 'absolute' }} pointerEvents="none">
          <Glass shape={glass} colour={colour} level={level} width={90} height={150} sparkling={sparkling} />
        </View>
        <DialHits labels={labels} active={active} cx={CX} w={W} onPick={pick} />
      </View>
    </View>
  );
}
