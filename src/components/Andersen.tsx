// Andersenovo prvo slovo u analizi: pet stilova (gravirano slovo + ukras + pisani font naziva vina),
// pri svakom otvaranju analize nasumično jedan (ne isti kao prošli put).
import React, { useEffect, useRef, useState } from 'react';
import { Platform, Text, View } from 'react-native';
import { currentTilt } from '../logic/tilt';
import { Anim, AndersenStyle, engrave, Engraved, OutlineLook } from './andersen/engrave';

// odabrani izgled: „prazna čaša” – slovo i ukrasi kao dvostruka zlatna crta, bez punjenja
const LOOK: OutlineLook = { v: 3 };

export type { AndersenStyle };

export const ANDERSEN: AndersenStyle[] = [
  { id: 'loza', cap: "'Abril Fatface', serif", cw: 400, script: "'Pinyon Script', cursive", ss: 1.15 },
  { id: 'ruza', cap: "'Playfair Display', serif", cw: 900, script: "'Petit Formal Script', cursive", ss: 0.95 },
  { id: 'akantus', cap: "'Old Standard TT', serif", cw: 700, script: "'Great Vibes', cursive", ss: 1.35 },
  { id: 'hrast', cap: "'Bodoni Moda', serif", cw: 900, script: "'Italianno', cursive", ss: 1.55 },
  { id: 'brsljan', cap: "'DM Serif Display', serif", cw: 400, script: "'Parisienne', cursive", ss: 1.15 },
];

let lastPick = -1;
/** Nasumičan stil, ali ne isti kao zadnji put. */
export function pickAndersen(): AndersenStyle {
  let i = Math.floor(Math.random() * ANDERSEN.length);
  if (i === lastPick) i = (i + 1 + Math.floor(Math.random() * (ANDERSEN.length - 1))) % ANDERSEN.length;
  lastPick = i;
  return ANDERSEN[i];
}

// jedna petlja za sve inicijale: iscrtavanje crtu po crtu i zlatni odsjaj koji prati nagib
const RUN: { a: Anim; t0: number }[] = [];
const TILTERS = new Set<(t: number) => void>();
let loop = 0;
let lastTilt = 9;
let lastTiltAt = 0;
function tick(now: number) {
  for (let i = RUN.length - 1; i >= 0; i--) {
    const { a, t0 } = RUN[i];
    const k = (now - t0 - a.delay) / a.dur;
    if (k < 0) continue;
    if (k >= 1) {
      a.apply(1, true);
      RUN.splice(i, 1);
      continue;
    }
    a.apply(k);
  }
  if (now - lastTiltAt > 50) {
    lastTiltAt = now;
    const t = Math.max(-1, Math.min(1, currentTilt() / 30));
    if (Math.abs(t - lastTilt) > 0.01) {
      lastTilt = t;
      TILTERS.forEach((f) => f(t));
    }
  }
  loop = RUN.length || TILTERS.size ? requestAnimationFrame(tick) : 0;
}
function play(e: Engraved) {
  const now = performance.now();
  e.anims.forEach((a) => {
    a.prep?.();
    a.apply(0);
    RUN.push({ a, t0: now });
  });
  if (!loop) loop = requestAnimationFrame(tick);
}

/**
 * Gravirano slovo. `big` = naziv vina (bogat ukras), inače mali ukras za naslov kategorije.
 * `replay` – svaka promjena ponovo iscrta slovo (npr. kad kategorija dođe na red).
 */
export function AndersenInitial({ letter, st, size, big, replay, color, onHeight }: { letter: string; st: AndersenStyle; size: number; big?: boolean; replay?: number; color?: string; onHeight?: (h: number) => void }) {
  const host = useRef<React.ComponentRef<typeof View>>(null);
  const eng = useRef<Engraved | null>(null);
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  // visina slova (bez ukrasa), da se ostatak naziva može postaviti na njegovo dno
  const hRef = useRef(onHeight);
  useEffect(() => {
    hRef.current = onHeight;
  });
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    let gone = false;
    const font = `${st.cw} ${size}px ${st.cap}`;
    const build = () => {
      const el = host.current as unknown as HTMLElement | null;
      if (gone || !el) return;
      const e = engrave(letter, st, size, !!big, LOOK);
      el.innerHTML = '';
      el.appendChild(e.svg);
      eng.current = e;
      TILTERS.add(e.tilt);
      e.tilt(lastTilt === 9 ? 0 : lastTilt);
      setBox({ w: e.W, h: e.H });
      hRef.current?.(e.H);
      play(e);
    };
    // slovo se mjeri tek kad se font učita (inače bi mjere bile od zamjenskog fonta)
    Promise.race([document.fonts.load(font, letter), new Promise((r) => setTimeout(r, 2500))])
      .catch(() => undefined)
      .then(build);
    return () => {
      gone = true;
      if (eng.current) TILTERS.delete(eng.current.tilt);
      eng.current = null;
    };
  }, [letter, st, size, big]);
  useEffect(() => {
    if (replay !== undefined && replay >= 0 && eng.current) play(eng.current);
  }, [replay]);
  if (Platform.OS !== 'web') return <Text style={{ fontFamily: st.cap, fontSize: size * 0.8, color }}>{letter}</Text>;
  // dok se font učitava, mjesto je otprilike veličine slova
  return <View ref={host} pointerEvents="none" style={{ width: box ? box.w : size * 0.7, height: box ? box.h : size * 0.7 }} />;
}
