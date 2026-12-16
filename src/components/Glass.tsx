import React, { memo, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import Svg, { Circle, ClipPath, Defs, G, Path } from 'react-native-svg';
import { GlassShape, halfWidthAt, heightForVolume } from '../data/glasses';
import { C } from '../theme';
import { FAST, onFrames } from './frameClock';

/** Vrijeme (s) i razina tekućine koja se glatko približava cilju; ~30 osvježavanja u sekundi. */
function useGlassMotion(level: number, active: boolean): { t: number; lv: number } {
  const target = useRef(level);
  const [m, setM] = useState({ t: 0, lv: level });
  useEffect(() => {
    target.current = level;
  }, [level]);
  useEffect(() => {
    if (!active) return;
    // u zajedničkom ritmu s pozadinom (iste sličice)
    return onFrames(FAST, (ts) =>
      setM((p) => {
        let lv = p.lv + (target.current - p.lv) * 0.14;
        if (Math.abs(target.current - lv) < 0.002) lv = target.current;
        return { t: ts / 1000, lv };
      }),
    );
  }, [active]);
  return active ? m : { t: 0, lv: level };
}

function waveTop(yTop: number): string {
  let d = 'M-60 ' + yTop;
  for (let s = 0; s < 8; s++) d += s === 0 ? ' q15 -3.5 30 0' : ' t30 0';
  return d;
}

// Mjehurići: položaj u širini (-1..1), brzina, veličina i pomak u vremenu.
const BUBBLES = [
  [-0.55, 0.34, 1.6, 0.0], [0.15, 0.42, 1.2, 0.31], [0.5, 0.3, 1.9, 0.62], [-0.2, 0.47, 1.0, 0.12],
  [0.35, 0.38, 1.4, 0.83], [-0.4, 0.29, 1.2, 0.47], [0.0, 0.5, 1.7, 0.71], [0.6, 0.44, 1.0, 0.22],
  [-0.65, 0.4, 1.3, 0.9], [0.25, 0.33, 1.1, 0.55]
];

type Props = {
  shape: GlassShape;
  colour: string;
  /** Udio volumena čaše ispunjen vinom (0–1). */
  level: number;
  width: number;
  height: number;
  /** Boja linija čaše (tamna na bijeloj podlozi). */
  ink?: string;
  animate?: boolean;
  /** Pjenušavo vino: mjehurići se dižu prema površini. */
  sparkling?: boolean;
};

/** Čaša koja se puni po volumenu i u kojoj se vino lagano ljulja. (Zapamćena: crta se iznova samo kad se promijeni nešto njezino.) */
export const Glass = memo(function Glass({ shape, colour, level, width, height, ink = C.glassInk, animate = true, sparkling }: Props) {
  const web = Platform.OS === 'web' && typeof document !== 'undefined';
  // Na webu se ljuljanje, razina i mjehurići pomiču izravno na crtežu (bez ponovnog slaganja komponente
  // 30 puta u sekundi – to je kočilo skrolanje i listanje). Drugdje se vodi stanjem, kao prije.
  const { t, lv } = useGlassMotion(level, animate && !web);
  const span = shape.yBot - shape.yTop;
  const cid = 'g' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const top = waveTop(shape.yTop);
  const live = useRef({ lv: level, target: level });
  useLayoutEffect(() => {
    if (!web) return;
    live.current.target = level;
    const gO = document.getElementById(cid + 'o');
    const gW = document.getElementById(cid + 'w');
    const dots = BUBBLES.map((_, i) => document.getElementById(cid + 'b' + i));
    if (!gO || !gW) return;
    const st = live.current;
    if (!animate) st.lv = st.target;
    let fizzing = true;
    const apply = (ts: number, slow = true) => {
      // dok se razina ne mijenja, dovoljan je sporiji ritam (lagano ljuljanje, u istim sličicama kao ostale tekućine)
      if (!slow && st.lv === st.target) return;
      const tt = animate ? ts / 1000 : 0;
      let v = st.lv + (st.target - st.lv) * 0.14;
      if (Math.abs(st.target - v) < 0.002) v = st.target;
      st.lv = v;
      const h = heightForVolume(shape, Math.max(0, Math.min(1, v)));
      const off = h <= 0 ? span + 6 : (1 - h) * span;
      gO.setAttribute('transform', `translate(0 ${off.toFixed(1)}) rotate(${(Math.sin(tt * 1.8) * 1.6).toFixed(2)} 60 ${shape.yTop})`);
      gW.setAttribute('transform', `translate(${(-((tt * 21) % 60)).toFixed(1)} 0)`);
      const fizz = !!sparkling && h > 0.04;
      if (!fizz) {
        // bez mjehurića: sakriju se jednom (i rub), pa se više ne diraju
        if (fizzing) {
          fizzing = false;
          for (const el of dots) {
            el?.setAttribute('fill-opacity', '0');
            el?.setAttribute('stroke-opacity', '0');
          }
        }
        return;
      }
      fizzing = true;
      const surfaceY = shape.yBot - h * span;
      BUBBLES.forEach(([px, speed, , phase], i) => {
        const el = dots[i];
        if (!el) return;
        const q = (tt * speed + phase) % 1;
        const y = shape.yBot - 2 - q * (shape.yBot - 2 - surfaceY);
        const hh = (shape.yBot - y) / span;
        el.setAttribute('cx', (60 + px * halfWidthAt(shape, hh) * 0.8 + Math.sin(tt * 3 + phase * 9) * 0.8).toFixed(1));
        el.setAttribute('cy', y.toFixed(1));
        el.setAttribute('fill-opacity', (0.85 * (1 - q * 0.6)).toFixed(2));
        el.setAttribute('stroke-opacity', '0.4');
      });
    };
    apply(performance.now());
    if (!animate) return;
    return onFrames(FAST, apply);
  }, [web, cid, shape, span, animate, sparkling, level]);

  // izvan weba: sve iz stanja (kao prije)
  const h = heightForVolume(shape, Math.max(0, Math.min(1, lv)));
  const off = h <= 0 ? span + 6 : (1 - h) * span;
  const dx = -((t * 21) % 60);
  const tilt = Math.sin(t * 1.8) * 1.6;
  const surfaceY = shape.yBot - h * span;
  const bubbles = !web && sparkling && h > 0.04
    ? BUBBLES.map(([px, speed, r, phase]) => {
        const q = (t * speed + phase) % 1;
        const y = shape.yBot - 2 - q * (shape.yBot - 2 - surfaceY);
        const hh = (shape.yBot - y) / span;
        const x = 60 + px * halfWidthAt(shape, hh) * 0.8 + Math.sin(t * 3 + phase * 9) * 0.8;
        return { x, y, r, o: 0.85 * (1 - q * 0.6) };
      })
    : [];
  return (
    // (vlastiti sloj: čaša se osvježava 30 puta u sekundi, a da se pritom ne crta iznova stranica oko nje)
    <Svg width={width} height={height} viewBox="0 0 120 200" style={web && animate ? ({ willChange: 'transform' } as object) : undefined}>
      <Defs>
        <ClipPath id={cid}>
          <Path d={shape.inner} />
        </ClipPath>
      </Defs>
      <Path d={shape.inner} fill={ink} fillOpacity={0.03} />
      <G clipPath={`url(#${cid})`}>
        {/* na webu pomake postavlja petlja iznad (React ih ne dira); drugdje dolaze iz stanja */}
        <G id={cid + 'o'} {...(web ? null : { transform: `translate(0 ${off.toFixed(1)}) rotate(${tilt.toFixed(2)} 60 ${shape.yTop})` })}>
          <G id={cid + 'w'} {...(web ? null : { transform: `translate(${dx.toFixed(1)} 0)` })}>
            <Path d={top + ' V' + (shape.yBot + 8) + ' H-60 Z'} fill={colour} />
            <Path d={top} fill="none" stroke="#FFFFFF" strokeOpacity={0.35} strokeWidth={1.6} />
          </G>
        </G>
        {web
          ? BUBBLES.map(([, , r], i) => <Circle key={i} id={cid + 'b' + i} cx={60} cy={shape.yBot} r={r} fill="#FFFFFF" fillOpacity={0} stroke="#FFFFFF" strokeOpacity={0} strokeWidth={0.4} />)
          : bubbles.map((b, i) => <Circle key={i} cx={b.x} cy={b.y} r={b.r} fill="#FFFFFF" fillOpacity={b.o} stroke="#FFFFFF" strokeOpacity={0.4} strokeWidth={0.4} />)}
      </G>
      <Path d={shape.outline} fill="none" stroke={ink} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" strokeOpacity={0.9} />
      {shape.stem ? <Path d={shape.stem} fill="none" stroke={ink} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" strokeOpacity={0.9} /> : null}
      {shape.extra ? <Path d={shape.extra} fill="none" stroke={ink} strokeWidth={1.4} strokeOpacity={0.35} /> : null}
      {shape.hi ? <Path d={shape.hi} fill="none" stroke={ink} strokeWidth={2} strokeLinecap="round" strokeOpacity={0.1} /> : null}
    </Svg>
  );
});

/** Mala, nepomična čaša (popisi, odabir čaše). */
export function MiniGlass({ shape, colour, level = 0, width, height, ink = C.muted }: { shape: GlassShape; colour?: string; level?: number; width: number; height: number; ink?: string }) {
  const cid = 'm' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const h = heightForVolume(shape, level);
  const y = shape.yBot - h * (shape.yBot - shape.yTop);
  return (
    <Svg width={width} height={height} viewBox="0 0 120 200">
      {colour && level > 0 ? (
        <>
          <Defs>
            <ClipPath id={cid}>
              <Path d={shape.inner} />
            </ClipPath>
          </Defs>
          <G clipPath={`url(#${cid})`}>
            <Path d={`M0 ${y.toFixed(1)} H120 V200 H0 Z`} fill={colour} />
          </G>
        </>
      ) : null}
      <Path d={shape.outline} fill="none" stroke={ink} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" />
      {shape.stem ? <Path d={shape.stem} fill="none" stroke={ink} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" /> : null}
    </Svg>
  );
}
