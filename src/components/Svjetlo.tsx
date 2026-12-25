// Svjetlo i rečenica koje dijele savjeti (Savjeti.tsx) i vodič kroz aplikaciju (Vodic.tsx): nepravilan sjaj koji obgrli
// dio zaslona i kratka rečenica na nepravilnoj podlozi odmah ispod ili iznad njega – nikad preko osvijetljenog, uvijek
// cijela na zaslonu i iznad donje trake. Samo web.
import React, { forwardRef, useImperativeHandle, useRef, useState } from 'react';
import { View } from 'react-native';
import { Box, linesNear, seen } from '../logic/gdje';
import { C, MAX_W, readable } from '../theme';
import { useK } from '../textScale';
import { T, textWidth, useFills, useFontsTick, useGold } from './ui';

const TAU = Math.PI * 2;
const n1 = (v: number) => Math.round(v * 10) / 10;

/** Glatka zatvorena crta kroz točke. */
function smooth(pts: [number, number][]): string {
  const n = pts.length;
  const mid = (i: number) => {
    const p = pts[i % n];
    const q = pts[(i + 1) % n];
    return `${n1((p[0] + q[0]) / 2)} ${n1((p[1] + q[1]) / 2)}`;
  };
  let d = `M${mid(0)}`;
  for (let i = 1; i <= n; i++) d += `Q${n1(pts[i % n][0])} ${n1(pts[i % n][1])} ${mid(i)}`;
  return d + 'Z';
}

/**
 * Nepravilan zaobljen obris oko okvira `b`: `m` px od njega, s valovima visine `amp` (uvijek prema van), oblik `k`.
 * Niski dijelovi (naslov s gumbima) imaju manje zaobljene kutove, da obris u kutu ne dotakne gumb ni slovo.
 */
export function blob(b: Box, m: number, amp: number, k: number, radius = Math.min(30, 14 + Math.min(b.w, b.h) * 0.07)): string {
  const x = b.x - m;
  const y = b.y - m;
  const w = Math.max(1, b.w + 2 * m);
  const h = Math.max(1, b.h + 2 * m);
  const r = Math.min(w / 2, h / 2, radius);
  const arc = (TAU * r) / 4;
  const sides = [w - 2 * r, h - 2 * r];
  const len = 2 * (sides[0] + sides[1]) + 4 * arc;
  const n = Math.max(24, Math.min(110, Math.round(len / 11)));
  const long = Math.max(2, Math.round(len / 190));
  const short = Math.max(3, Math.round(len / 105));
  const pts: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const u = i / n;
    let s = u * len;
    // četiri para „ravni dio + kut”, od gornjeg lijevog kuta udesno
    let q = 0;
    while (q < 3 && s > sides[q % 2] + arc) s -= sides[q++ % 2] + arc;
    const straight = Math.min(s, sides[q % 2]);
    const a = (Math.max(0, s - straight) / Math.max(1e-6, r)) - Math.PI / 2 + (q * Math.PI) / 2;
    const cx = q === 0 ? x + r + straight : q === 1 ? x + w - r : q === 2 ? x + w - r - straight : x + r;
    const cy = q === 0 ? y + r : q === 1 ? y + r + straight : q === 2 ? y + h - r : y + h - r - straight;
    const wave = amp * (0.5 + 0.3 * Math.sin(TAU * long * u + k) + 0.2 * Math.sin(TAU * short * u + 1.7 * k));
    pts.push([cx + (r + wave) * Math.cos(a), cy + (r + wave) * Math.sin(a)]);
  }
  return smooth(pts);
}

/** Koliko je sjaj oko osvijetljenog dijela udaljen od njega i koliko se najviše valja prema van. */
export const HALO = 6;
export const WAVE = 4;
/** Razmak rečenice od osvijetljenog dijela. */
const GAP = HALO + WAVE + 9;

/** Boja svjetla: boja teme, po potrebi svjetlija, da se jasno vidi na tamnoj pozadini. */
export const useLightColour = () => readable(useGold(), C.bg, 9);

let css = false;
export function ensureLightCss() {
  if (css || typeof document === 'undefined') return;
  css = true;
  const st = document.createElement('style');
  st.textContent =
    '@keyframes bt-sv-dah{0%,100%{opacity:.62}50%{opacity:1}}' +
    // kapljica pokaže smjer: klizne ulijevo i nestane
    '@keyframes bt-sv-klizi{0%,12%{transform:translateX(38px);opacity:0}26%{opacity:1}62%{opacity:1}80%,100%{transform:translateX(-38px);opacity:0}}' +
    '@keyframes bt-sv-nagib{0%,100%{transform:rotate(-15deg)}50%{transform:rotate(15deg)}}' +
    // vino u čaši na nacrtanom mobitelu ostaje vodoravno
    '@keyframes bt-sv-ravno{0%,100%{transform:rotate(15deg)}50%{transform:rotate(-15deg)}}' +
    '[data-svjetlo="sjaj"]{animation:bt-sv-dah 2.6s ease-in-out infinite;will-change:opacity}' +
    '[data-svjetlo="kap"]{animation:bt-sv-klizi 2.4s cubic-bezier(.45,.05,.35,1) infinite}' +
    '[data-svjetlo="mob"]{animation:bt-sv-nagib 2.8s ease-in-out infinite;transform-origin:50% 55%}' +
    '[data-svjetlo="vino"]{animation:bt-sv-ravno 2.8s ease-in-out infinite;transform-origin:20px 17px}' +
    // dok traje vodič, prst ne pomiče stranicu ispod njega
    'html[data-vodic] *{touch-action:none!important}' +
    '@media (prefers-reduced-motion:reduce){[data-svjetlo]{animation:none!important}[data-svjetlo="kap"]{opacity:0}}';
  document.head.appendChild(st);
}

// mekan sjaj bez zamućenja (zamućenje bi na mobitelu koštalo): sve uži i jači potezi preko istog obrisa
const STROKES = [
  { w: 22, o: 0.07 },
  { w: 14, o: 0.11 },
  { w: 7.5, o: 0.2 },
  { w: 1.7, o: 0.95 },
];
const FULL = { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%', overflow: 'visible', pointerEvents: 'none' } as const;

export type GlowHandle = { place: (b: Box | null) => void };
/** Crtež preko cijelog sloja koji ne prima dodir. */
export const COVER = FULL;

/** Sjaj oko dijela zaslona; mjesto dobiva izravno (`place`), pa prati i element koji pluta. */
export const Glow = forwardRef<GlowHandle, { colour: string; shape: number; swipe?: boolean }>(function Glow({ colour, shape, swipe }, ref) {
  const paths = useRef<(SVGPathElement | null)[]>([]);
  const drop = useRef<SVGGElement | null>(null);
  useImperativeHandle(
    ref,
    () => ({
      place: (b) => {
        const d = b ? blob(b, HALO, WAVE, shape) : '';
        paths.current.forEach((p) => p?.setAttribute('d', d));
        if (b) drop.current?.setAttribute('transform', `translate(${n1(b.x + b.w / 2)} ${n1(b.y + b.h / 2)})`);
      },
    }),
    [shape],
  );
  const stroke = (s: { w: number; o: number }, i: number) => (
    <path
      key={i}
      ref={(el) => {
        paths.current[i] = el;
      }}
      fill={i ? 'none' : colour}
      fillOpacity={0.07}
      stroke={colour}
      strokeWidth={s.w}
      strokeOpacity={s.o}
      strokeLinejoin="round"
    />
  );
  return (
    <svg data-svjetlo="sjaj" aria-hidden style={FULL}>
      {STROKES.map(stroke)}
      {swipe ? (
        <g ref={drop}>
          <g data-svjetlo="kap">
            {/* kapljica s repom u smjeru iz kojeg dolazi */}
            <path d="M-9 0A9 9 0 0 1 2 -8.8C10 -7 18 -2.5 30 0C18 2.5 10 7 2 8.8A9 9 0 0 1 -9 0Z" fill={colour} fillOpacity={0.9} />
          </g>
        </g>
      ) : null}
    </svg>
  );
});

/** Mobitel koji se naginje, s vinom u čaši koje ostaje vodoravno – uz savjete o nagibu. */
export function TiltPhone({ colour }: { colour: string }) {
  return (
    <svg data-svjetlo="mob" aria-hidden width={40} height={46} viewBox="0 0 40 46" style={{ flexShrink: 0, overflow: 'visible' }}>
      <defs>
        <clipPath id="bt-sv-casa">
          <path d="M13 11C13 20 16 24 20 24C24 24 27 20 27 11Z" />
        </clipPath>
      </defs>
      <rect x={8} y={3} width={24} height={40} rx={5} fill="none" stroke={colour} strokeWidth={1.7} />
      <g clipPath="url(#bt-sv-casa)">
        <g data-svjetlo="vino">
          <rect x={2} y={17} width={36} height={16} fill={colour} fillOpacity={0.8} />
        </g>
      </g>
      <path d="M13 11C13 20 16 24 20 24C24 24 27 20 27 11M20 24V33M15.5 33.5H24.5" fill="none" stroke={colour} strokeWidth={1.4} strokeLinecap="round" />
    </svg>
  );
}

/** Stupac aplikacije na zaslonu: od gornjeg ruba do donje trake (kad je nema, do dna); `low` je samo dno zaslona. */
export type Frame = { left: number; right: number; top: number; bottom: number; low: number };
export function frameOf(layer: HTMLElement, insets: { top: number; bottom: number }): Frame {
  const r = layer.getBoundingClientRect();
  const w = Math.min(r.width, MAX_W);
  const left = r.left + (r.width - w) / 2;
  const bar = seen('kartice', 0, r.bottom);
  return { left, right: left + w, top: r.top + insets.top, bottom: bar ? bar.getBoundingClientRect().top : r.bottom - insets.bottom, low: r.bottom };
}
/** Je li dio u donjoj traci (tada seže do dna zaslona, a rečenica stoji iznad trake). */
const inBar = (at: string) => at.startsWith('kartic');

/** Najviša širina podloge rečenice i prazno sa svake strane teksta. */
export const MAX_BUBBLE = 330;
export const PAD = 20;

/**
 * Mjesto rečenice (w × h) uz osvijetljeni dio: ispod njega ako stane, inače iznad. Kad ne stane ni jedno, null (savjet se
 * tada ne pokaže, a vodič prvo smanji osvijetljeni dio). Bez osvijetljenog dijela stoji pri dnu. `tidy` je još malo
 * odmakne (do SHIFT) ako time ne prereže redak ispod sebe – ili ga prekrije cijelog ili ga ne dira.
 */
export function besideOf(b: Box | null, w: number, h: number, f: Frame, tidy = true): { x: number; y: number } | null {
  const mid = b ? b.x + b.w / 2 : (f.left + f.right) / 2;
  const x = Math.max(f.left + 10, Math.min(f.right - 10 - w, mid - w / 2));
  const low = f.bottom - 6 - h;
  const clean = (y: number, to: number) => ({ x, y: tidy ? leastCut(x, y, to, w, h) : y });
  if (!b) return clean(low - 6, Math.max(f.top + 6, low - 6 - SHIFT));
  const below = b.y + b.h + GAP;
  if (below <= low) return clean(below, Math.min(low, below + SHIFT));
  const above = b.y - GAP - h;
  if (above >= f.top + 6) return clean(above, Math.max(f.top + 6, above - SHIFT));
  return null;
}
const SHIFT = 34;
/** Visina između `from` i `to` (najbliža početnoj) na kojoj podloga rečenice prereže najmanje redaka ispod sebe. */
function leastCut(x: number, from: number, to: number, w: number, h: number): number {
  const lines = linesNear(Math.min(from, to) - 2, Math.max(from, to) + h + 2);
  let best = from;
  let least = Infinity;
  const step = Math.sign(to - from) || 1;
  for (let y = from; step > 0 ? y <= to : y >= to; y += 2 * step) {
    let cost = 0;
    for (const { b, button } of lines) {
      if (b.x > x + w - 6 || b.x + b.w < x + 6) continue;
      const over = Math.min(b.y + b.h, y + h) - Math.max(b.y, y);
      if (over < 3) continue;
      const whole = over > b.h - 3;
      const wide = b.x < x - 3 || b.x + b.w > x + w + 3;
      cost += (whole ? (wide ? 0.4 : 0) : 1) * (button ? 0.6 : 1);
    }
    if (cost < least - 0.01) {
      least = cost;
      best = y;
    }
  }
  return best;
}

/** Rečenica u bočici savjeta: u jednom retku ako stane, inače u redove podjednake duljine (bez zadnje riječi same u retku). */
export function Sentence({ text, room, center }: { text: string; room: number; center?: boolean }) {
  const fonts = useFontsTick();
  // (širina se mjeri slovima u odabranoj veličini; kad se ona promijeni, i redovi se slože iznova)
  useK();
  const width = (s: string) => Math.ceil(textWidth(s, 14, 600, fonts)) + 2;
  const words = text.split(' ');
  const lines = (max: number) => {
    let n = 1;
    let line = '';
    for (const w of words) {
      const next = line ? line + ' ' + w : w;
      if (line && width(next) > max) {
        n++;
        line = w;
      } else line = next;
    }
    return n;
  };
  const one = width(text);
  let w = Math.min(one, room);
  if (one > room) {
    const n = lines(room);
    let lo = Math.max(...words.map(width));
    let hi = room;
    while (hi - lo > 2) {
      const mid = (lo + hi) / 2;
      if (lines(mid) <= n) hi = mid;
      else lo = mid;
    }
    w = Math.ceil(hi) + 1;
  }
  return <T size={14} w={600} center={center} style={{ width: Math.min(w, room), flexShrink: 0, alignSelf: center ? 'center' : undefined }}>{text}</T>;
}
/** Koliko mjesta ispod osvijetljenog dijela treba rečenici visine h. */
export const roomFor = (h: number) => h + GAP + 8;
/** Osvijetljeni dio skraćen tako da rečenica visine h stane ispod ili iznad njega. */
export function fitBox(b: Box, h: number, f: Frame): Box {
  if (besideOf(b, 10, h, f, false)) return b;
  const room = f.bottom - roomFor(h) - b.y;
  if (room >= 48) return { ...b, h: room };
  const y = f.top + roomFor(h);
  return { ...b, y, h: Math.max(8, b.y + b.h - y) };
}

/** Osvijetljeni dio bez onoga što bi izašlo iz stupca aplikacije ili ispod trake (sjaj nikad nije odrezan). */
export function clampBox(b: Box, f: Frame, at: string): Box {
  const m = HALO + WAVE + 2;
  const x0 = Math.max(b.x, f.left + m);
  const x1 = Math.min(b.x + b.w, f.right - m);
  const y0 = Math.max(b.y, f.top + m);
  const y1 = Math.min(b.y + b.h, inBar(at) ? f.low - m : f.bottom - m);
  return { x: x0, y: y0, w: Math.max(8, x1 - x0), h: Math.max(8, y1 - y0) };
}
/** Dio o kojem rečenica govori, ako se sada cijeli vidi. */
export const seenIn = (at: string, f: Frame) => seen(at, f.top, inBar(at) ? f.low : f.bottom);

/** Glatko pojavljivanje i nestajanje; `glide` = i pomak s mjesta na mjesto. */
export const softly = (on: boolean, glide = false) =>
  ({
    opacity: on ? 1 : 0,
    transitionProperty: glide ? 'opacity, transform' : 'opacity',
    transitionDuration: on ? `${SHOW_MS}ms` : `${HIDE_MS}ms`,
    transitionTimingFunction: 'cubic-bezier(.3,0,.3,1)',
  }) as object;
export const SHOW_MS = 460;
export const HIDE_MS = 300;

/**
 * Rečenica na nepravilnoj neprozirnoj podlozi. Prvo se nevidljiva izmjeri (`onSize`), a kad dobije mjesto (`pos`), polako
 * se pojavi (`on`).
 */
export function Bubble({ colour, shape, pos, on, glide, touch, onSize, maxWidth, children }: { colour: string; shape: number; pos: { x: number; y: number } | null; on: boolean; glide?: boolean; /** prima dodir (ima gumbe) */ touch?: boolean; onSize: (w: number, h: number) => void; maxWidth: number; children: React.ReactNode }) {
  const fills = useFills();
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  return (
    <View
      {...({ dataSet: touch ? { solid: '1', noswipe: '1' } : { solid: '1' } } as object)}
      pointerEvents={touch && on ? 'auto' : 'none'}
      onLayout={(e) => {
        const w = Math.ceil(e.nativeEvent.layout.width);
        const h = Math.ceil(e.nativeEvent.layout.height);
        setSize({ w, h });
        onSize(w, h);
      }}
      style={[{ position: 'absolute', left: 0, top: 0, maxWidth, paddingHorizontal: PAD, paddingVertical: 13, transform: [{ translateX: pos ? pos.x : 0 }, { translateY: pos ? pos.y : 0 }] }, softly(on && !!pos, glide)]}
    >
      {size ? (
        <svg aria-hidden style={{ ...FULL, filter: 'drop-shadow(0 0 7px rgba(8,4,8,.95)) drop-shadow(0 2px 20px rgba(8,4,8,.9))' }}>
          <path d={blob({ x: 0, y: 0, w: size.w, h: size.h }, -1.5, 5, shape + 2, 24)} fill={fills.solid(C.panel2)} stroke={colour} strokeWidth={1.2} strokeOpacity={0.75} />
        </svg>
      ) : null}
      {children}
    </View>
  );
}
