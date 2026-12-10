import React, { useEffect, useRef, useState } from 'react';
import { NativeScrollEvent, NativeSyntheticEvent, Pressable, ScrollView, ScrollViewInstance, Text, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { body, C } from '../theme';
import type { PosChannel } from './parts';
import { usePal } from './ui';

const H = 34;
const GAP = 6;
// prostor iznad i ispod naziva da kapljice imaju kamo iskočiti
const PT = 12;
const PB = 10;
const TOTAL = PT + H + PB;
const DROP_LIFE = 0.7;

type Drop = { x: number; y: number; vx: number; vy: number; r: number; age: number };
type Frame = { L: number; R: number; t: number; v: number; tw: number; drops: Drop[] };

/** Obris kapljice: zaobljeni krajevi, valoviti gornji i donji rub koji se lagano miču. */
function blob(L: number, R: number, top: number, bot: number, t: number, amp: number, lead: number): string {
  const h = bot - top;
  const r = Math.min(h / 2, (R - L) / 2);
  const x0 = L + r;
  const x1 = R - r;
  const N = 10;
  const yT = (u: number) => top + amp * Math.sin(Math.PI * u) * Math.sin(u * 7 + t * 3.2);
  const yB = (u: number) => bot + amp * Math.sin(Math.PI * u) * Math.sin(u * 6.3 - t * 2.7 + 1.3);
  const pts = (fn: (u: number) => number, rev: boolean) => {
    const out: [number, number][] = [];
    for (let k = 0; k <= N; k++) {
      const u = rev ? 1 - k / N : k / N;
      out.push([x0 + (x1 - x0) * u, fn(u)]);
    }
    return out;
  };
  const n2 = (v: number) => v.toFixed(2);
  // glatko kroz točke (kvadratne krivulje kroz polovišta)
  const smooth = (q: [number, number][]) => {
    let s = '';
    for (let k = 1; k < q.length - 1; k++) {
      s += ` Q${n2(q[k][0])} ${n2(q[k][1])} ${n2((q[k][0] + q[k + 1][0]) / 2)} ${n2((q[k][1] + q[k + 1][1]) / 2)}`;
    }
    const e = q[q.length - 1];
    return s + ` L${n2(e[0])} ${n2(e[1])}`;
  };
  // krajevi lagano „dišu”, a prednji se pri kretanju malo ispupči
  const capR = r * 1.33 * (1 + 0.07 * Math.sin(t * 2.1) + Math.max(0, lead));
  const capL = r * 1.33 * (1 + 0.07 * Math.sin(t * 2.1 + 1.7) + Math.max(0, -lead));
  const tp = pts(yT, false);
  const bp = pts(yB, true);
  return (
    `M${n2(tp[0][0])} ${n2(tp[0][1])}` +
    smooth(tp) +
    ` C${n2(x1 + capR)} ${n2(tp[N][1])} ${n2(x1 + capR)} ${n2(bp[0][1])} ${n2(bp[0][0])} ${n2(bp[0][1])}` +
    smooth(bp) +
    ` C${n2(x0 - capL)} ${n2(bp[N][1])} ${n2(x0 - capL)} ${n2(tp[0][1])} ${n2(tp[0][0])} ${n2(tp[0][1])} Z`
  );
}

/**
 * Nazivi kategorija s pozadinom od „tekućine” koja klizi razmjerno povlačenju stranica:
 * rastegne se za kretanjem, lagano se njiše, a pri brzom povlačenju iz nje iskoči par kapljica.
 * Gdje pozadina prelazi preko slova, ona postaju tamna (drugi sloj teksta, odrezan na pozadinu).
 */
export function LessonTabs({ labels, index, pos, onPick }: { labels: string[]; index: number; pos: PosChannel; onPick: (i: number) => void }) {
  const pal = usePal();
  const [p, setP] = useState<number | null>(null);
  const [box, setBox] = useState<{ x: number; w: number }[]>([]);
  const ref = useRef<ScrollViewInstance>(null);
  // rubovi: koliko je odskrolano i koliko je sadržaja, da se zna ima li još naziva lijevo ili desno
  const [sx, setSx] = useState(0);
  const [cw, setCw] = useState(0);
  const [vw, setVw] = useState(0);
  const [fr, setFr] = useState<Frame | null>(null);
  const tgt = useRef<{ x: number; w: number } | null>(null);
  useEffect(() => pos.sub(setP), [pos]);

  const at = Math.max(0, Math.min(labels.length - 1, p ?? index));
  const i0 = Math.floor(at);
  const f = at - i0;
  const a = box[i0];
  const b = box[Math.min(labels.length - 1, i0 + 1)] || a;
  const x = a ? a.x + (b.x - a.x) * f : 0;
  const w = a ? a.w + (b.w - a.w) * f : 0;
  const ready = !!a;

  useEffect(() => {
    tgt.current = ready ? { x, w } : null;
  }, [ready, x, w]);

  // redak naziva klizi istovremeno s pozadinom (odabrani naziv u sredini, koliko rubovi dopuštaju)
  useEffect(() => {
    if (!ready || !vw || !cw) return;
    const want = Math.max(0, Math.min(cw - vw, x + w / 2 - vw / 2));
    ref.current?.scrollTo({ x: want, animated: false });
  }, [ready, x, w, vw, cw]);

  // tekućina: dva ruba na oprugama (prednji brži, stražnji kasni pa se kapljica rastegne)
  useEffect(() => {
    let raf = 0;
    let last = 0;
    let lastDrop = 0;
    let lastDraw = 0;
    const s = { L: NaN, R: NaN, vL: 0, vR: 0, drops: [] as Drop[] };
    // svaki prelazak (od mirovanja do mirovanja) jednom „baci novčić”: 50 % šanse za kapljice
    let moving = false;
    let lucky = false;
    const spring = (x0: number, v: number, to: number, k: number, c: number, dt: number): [number, number] => {
      const nv = v + (k * (to - x0) - c * v) * dt;
      return [x0 + nv * dt, nv];
    };
    const LEAD = [700, 36] as const;
    const TRAIL = [180, 20] as const;
    const REST = [300, 14] as const;
    const step = (now: number) => {
      raf = requestAnimationFrame(step);
      const tg = tgt.current;
      if (!tg) return;
      const dt = last ? Math.min(0.04, (now - last) / 1000) : 0.016;
      last = now;
      const tL = tg.x;
      const tR = tg.x + tg.w;
      if (Number.isNaN(s.L)) {
        s.L = tL;
        s.R = tR;
      }
      const gap = (tL + tR) / 2 - (s.L + s.R) / 2;
      const dir = Math.abs(gap) < 0.5 ? 0 : Math.sign(gap);
      const pl = dir < 0 ? LEAD : dir > 0 ? TRAIL : REST;
      const pr = dir > 0 ? LEAD : dir < 0 ? TRAIL : REST;
      [s.L, s.vL] = spring(s.L, s.vL, tL, pl[0], pl[1], dt);
      [s.R, s.vR] = spring(s.R, s.vR, tR, pr[0], pr[1], dt);
      if (s.R - s.L < 20) {
        const m = (s.L + s.R) / 2;
        s.L = m - 10;
        s.R = m + 10;
      }
      const vC = (s.vL + s.vR) / 2;
      const going = Math.abs(vC) > 40 || Math.abs(gap) > 2;
      if (going && !moving) lucky = Math.random() < 0.5;
      moving = going;
      // kretanje: sa stražnjeg ruba odskoči kapljica (ako je ovaj prelazak „sretan”)
      if (lucky && Math.abs(vC) > 150 && now - lastDrop > 70 && s.drops.length < 10) {
        lastDrop = now;
        s.drops.push({
          x: vC > 0 ? s.L + 8 : s.R - 8,
          y: PT + H / 2 + (Math.random() - 0.5) * H * 0.5,
          vx: -Math.sign(vC) * (40 + Math.random() * 110),
          vy: -(90 + Math.random() * 150),
          r: 1.6 + Math.random() * 2.2,
          age: 0
        });
      }
      for (const d of s.drops) {
        d.vy += 700 * dt;
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        d.age += dt;
      }
      s.drops = s.drops.filter((d) => d.age < DROP_LIFE && d.y < TOTAL + 4);
      const busy = Math.abs(s.vL) + Math.abs(s.vR) > 2 || Math.abs(tL - s.L) + Math.abs(tR - s.R) > 0.3 || s.drops.length > 0;
      // u mirovanju dovoljno ~20 sličica u sekundi za lagano njihanje
      if (busy || now - lastDraw > 50) {
        lastDraw = now;
        setFr({ L: s.L, R: s.R, t: now / 1000, v: vC, tw: tg.w, drops: s.drops.map((d) => ({ ...d })) });
      }
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, []);

  const chip = (l: string, i: number, top: boolean) => (
    <Pressable
      key={i}
      onPress={top ? undefined : () => onPick(i)}
      accessibilityRole={top ? undefined : 'button'}
      accessibilityState={top ? undefined : { selected: i === index }}
      onLayout={
        top
          ? undefined
          : (e) => {
              const { x: cx, width: cw } = e.nativeEvent.layout;
              setBox((bs) => (bs[i] && bs[i].x === cx && bs[i].w === cw ? bs : Object.assign([...bs], { [i]: { x: cx, w: cw } })));
            }
      }
      style={{ height: H, paddingHorizontal: 12, borderRadius: H / 2, borderWidth: 1, borderColor: top ? 'transparent' : C.chipLine, alignItems: 'center', justifyContent: 'center' }}
    >
      <Text style={[body(600), { fontSize: 12.5, color: top ? pal.ink : pal.wine ? pal.text : C.text2 }]}>{l}</Text>
    </Pressable>
  );

  const moreLeft = sx > 2;
  const moreRight = sx + vw < cw - 2;
  const fade = (side: 'l' | 'r') => (
    <View pointerEvents="none" style={{ position: 'absolute', top: 0, bottom: 0, width: 44, [side === 'l' ? 'left' : 'right']: 0 }}>
      <Svg width={44} height={TOTAL} style={{ position: 'absolute', top: 0 }}>
        <Defs>
          <LinearGradient id={'tabfade' + side} x1={side === 'l' ? '0' : '1'} y1="0" x2={side === 'l' ? '1' : '0'} y2="0">
            <Stop offset="0" stopColor={C.bg} stopOpacity={1} />
            <Stop offset="0.45" stopColor={C.bg} stopOpacity={0.75} />
            <Stop offset="1" stopColor={C.bg} stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Rect x={0} y={0} width={44} height={TOTAL} fill={`url(#tabfade${side})`} />
      </Svg>
    </View>
  );

  // oblik kapljice u ovoj sličici
  let liquid: React.ReactNode = null;
  if (ready && fr && cw) {
    const stretch = Math.max(0, fr.R - fr.L - fr.tw);
    const sq = Math.min(5, stretch * 0.12); // kad se rastegne, malo se stanji
    const amp = 1 + Math.min(2.5, Math.abs(fr.v) / 200);
    const lead = Math.max(-0.22, Math.min(0.22, fr.v / 2500));
    liquid = (
      <>
        <Svg pointerEvents="none" width={cw} height={TOTAL} style={{ position: 'absolute', top: 0, left: 0 }}>
          <Path d={blob(fr.L, fr.R, PT + sq / 2, PT + H - sq / 2, fr.t, amp, lead)} fill={pal.sel} />
          {fr.drops.map((d, k) => (
            <Circle key={k} cx={d.x} cy={d.y} r={d.r * (1 - (d.age / DROP_LIFE) * 0.5)} fill={pal.sel} fillOpacity={Math.max(0, 1 - d.age / DROP_LIFE)} />
          ))}
        </Svg>
        <View pointerEvents="none" style={{ position: 'absolute', top: PT, left: fr.L, width: Math.max(0, fr.R - fr.L), height: H, borderRadius: H / 2, overflow: 'hidden' }}>
          <View style={{ position: 'absolute', top: 0, left: -fr.L, flexDirection: 'row', gap: GAP }}>{labels.map((l, i) => chip(l, i, true))}</View>
        </View>
      </>
    );
  }

  return (
    <View onLayout={(e) => setVw(Math.round(e.nativeEvent.layout.width))}>
      <ScrollView
        ref={ref}
        horizontal
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={(e: NativeSyntheticEvent<NativeScrollEvent>) => setSx(e.nativeEvent.contentOffset.x)}
        onContentSizeChange={(cwNew) => setCw(Math.round(cwNew))}
      >
        <View style={{ paddingTop: PT, paddingBottom: PB }}>
          <View style={{ flexDirection: 'row', gap: GAP }}>{labels.map((l, i) => chip(l, i, false))}</View>
          {liquid}
        </View>
      </ScrollView>
      {moreLeft ? fade('l') : null}
      {moreRight ? fade('r') : null}
    </View>
  );
}
