import React, { useEffect, useId, useRef, useState } from 'react';
import Svg, { Circle, ClipPath, Defs, G, Path } from 'react-native-svg';
import type { GlassShape } from '../data/glasses';
import { C } from '../theme';

/** Vrijeme (s) i razina tekućine koja se glatko približava cilju; ~30 osvježavanja u sekundi. */
function useGlassMotion(level: number, active: boolean): { t: number; lv: number } {
  const target = useRef(level);
  const [m, setM] = useState({ t: 0, lv: level });
  useEffect(() => {
    target.current = level;
  }, [level]);
  useEffect(() => {
    if (!active) return;
    let raf = 0;
    let last = 0;
    const loop = (ts: number) => {
      if (ts - last > 33) {
        last = ts;
        setM((p) => {
          let lv = p.lv + (target.current - p.lv) * 0.14;
          if (Math.abs(target.current - lv) < 0.002) lv = target.current;
          return { t: ts / 1000, lv };
        });
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [active]);
  return active ? m : { t: 0, lv: level };
}

function wavePath(yTop: number, yBot: number): string {
  let d = 'M-60 ' + yTop;
  for (let s = 0; s < 8; s++) d += s === 0 ? ' q15 -3.5 30 0' : ' t30 0';
  return d + ' V' + (yBot + 8) + ' H-60 Z';
}

type Props = {
  shape: GlassShape;
  colour: string;
  /** Ispunjenost 0–1 (razina tekućine). */
  level: number;
  width: number;
  height: number;
  /** Boja linija čaše (tamna na bijeloj podlozi). */
  ink?: string;
  animate?: boolean;
};

/** Čaša koja se puni i u kojoj se vino lagano ljulja. */
export function Glass({ shape, colour, level, width, height, ink = C.glassInk, animate = true }: Props) {
  const motion = useGlassMotion(level, animate);
  const t = motion.t;
  const lv = Math.max(0, Math.min(1, motion.lv));
  const span = shape.yBot - shape.yTop + 6;
  const off = (1 - lv) * span;
  const dx = -((t * 21) % 60);
  const tilt = Math.sin(t * 1.8) * 1.6;
  const cid = 'g' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const bubbles = shape.bubbles && lv > 0.05 ? [0, 1, 2, 3].map((i) => {
    const p = ((t * (0.35 + i * 0.07) + i * 0.27) % 1);
    return { cx: 54 + i * 3.5, cy: shape.yBot - 3 - p * (shape.yBot - shape.yTop - 4), o: 0.8 * (1 - p) };
  }) : [];
  return (
    <Svg width={width} height={height} viewBox="0 0 120 200">
      <Defs>
        <ClipPath id={cid}>
          <Path d={shape.inner} />
        </ClipPath>
      </Defs>
      <Path d={shape.inner} fill={ink} fillOpacity={0.03} />
      <G clipPath={`url(#${cid})`}>
        <G transform={`translate(0 ${off.toFixed(1)}) rotate(${tilt.toFixed(2)} 60 ${shape.yTop})`}>
          <G transform={`translate(${dx.toFixed(1)} 0)`}>
            <Path d={wavePath(shape.yTop, shape.yBot)} fill={colour} />
            <Path d={wavePath(shape.yTop, shape.yBot).split(' V')[0]} fill="none" stroke="#FFFFFF" strokeOpacity={0.35} strokeWidth={1.6} />
          </G>
          {bubbles.map((b, i) => <Circle key={i} cx={b.cx} cy={b.cy} r={1.4} fill="#FFFFFF" fillOpacity={b.o} />)}
        </G>
      </G>
      <Path d={shape.outline} fill="none" stroke={ink} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" strokeOpacity={0.9} />
      {shape.stem ? <Path d={shape.stem} fill="none" stroke={ink} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" strokeOpacity={0.9} /> : null}
      {shape.extra ? <Path d={shape.extra} fill="none" stroke={ink} strokeWidth={1.4} strokeOpacity={0.35} /> : null}
      {shape.hi ? <Path d={shape.hi} fill="none" stroke={ink} strokeWidth={2} strokeLinecap="round" strokeOpacity={0.1} /> : null}
    </Svg>
  );
}

/** Mala, nepomična čaša (popisi, odabir čaše). */
export function MiniGlass({ shape, colour, level = 0, width, height, ink = C.muted }: { shape: GlassShape; colour?: string; level?: number; width: number; height: number; ink?: string }) {
  const cid = 'm' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const off = (1 - level) * (shape.yBot - shape.yTop + 6);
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
            <Path d={`M0 ${shape.yTop + off} H120 V200 H0 Z`} fill={colour} />
          </G>
        </>
      ) : null}
      <Path d={shape.outline} fill="none" stroke={ink} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" />
      {shape.stem ? <Path d={shape.stem} fill="none" stroke={ink} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" /> : null}
    </Svg>
  );
}
