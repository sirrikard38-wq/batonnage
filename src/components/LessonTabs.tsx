import React, { useEffect, useMemo, useRef, useState } from 'react';
import { NativeScrollEvent, NativeSyntheticEvent, Pressable, ScrollView, ScrollViewInstance, View } from 'react-native';
import { Text } from './Txt';
import Svg, { Circle, Path } from 'react-native-svg';
import { body, C } from '../theme';
import type { PosChannel } from './parts';
import { blob, useLiquidClock } from './liquid';
import { EdgeBlur, edgeLevel } from './EdgeScroll';
import { useLines, usePal } from './ui';

const H = 34;
const GAP = 6;
// prostor iznad i ispod naziva da kapljice imaju kamo iskočiti
const PT = 12;
const PB = 10;
const TOTAL = PT + H + PB;
const DROP_LIFE = 0.7;

type Drop = { x: number; y: number; vx: number; vy: number; r: number; age: number };
type Frame = { L: number; R: number; t: number; v: number; tw: number; drops: Drop[] };

/** Sama kapljica: lagano se njiše po zajedničkom satu tekućina (osvježava se samo ona, ne cijela traka naziva). */
const TabsBlob = React.memo(function TabsBlob({ L, R, top, bot, amp, lead, fill }: { L: number; R: number; top: number; bot: number; amp: number; lead: number; fill: string }) {
  const t = useLiquidClock(true);
  return <Path d={blob(L, R, top, bot, t, amp, lead)} fill={fill} />;
});

/**
 * Kapljica pod nazivima (zasebno): dva ruba na oprugama i kapljice; u svakoj sličici osvježava se samo ona, ne cijela
 * traka naziva (21. 12.: Akademija je zapinjala jer se pri listanju cijela traka slagala iznova po nekoliko puta u
 * sličici). Metu čita iz `getTgt`, a `setKick` daje roditelju funkciju koja petlju pokrene kad se meta pomakne.
 */
const TabsLiquid = React.memo(function TabsLiquid({ getTgt, setKick, cw, fill, topRow }: { getTgt: () => { x: number; w: number } | null; setKick: (f: () => void) => void; cw: number; fill: string; topRow: React.ReactNode }) {
  const [fr, setFr] = useState<Frame | null>(null);
  // tekućina: dva ruba na oprugama (prednji brži, stražnji kasni pa se kapljica rastegne)
  useEffect(() => {
    let raf = 0;
    let last = 0;
    const s = { L: NaN, R: NaN, vL: 0, vR: 0, drops: [] as Drop[] };
    // svaki prelazak (od mirovanja do mirovanja) jednom „baci novčić”: 50 % šanse za kapljice
    let moving = false;
    let lucky = false;
    let burst = true;
    let restSince = -1e9;
    const spring = (x0: number, v: number, to: number, k: number, c: number, dt: number): [number, number] => {
      const nv = v + (k * (to - x0) - c * v) * dt;
      return [x0 + nv * dt, nv];
    };
    const LEAD = [700, 36] as const;
    const TRAIL = [180, 20] as const;
    const REST = [300, 14] as const;
    let running = false;
    const step = (now: number) => {
      const tg = getTgt();
      if (!tg) {
        running = false;
        return;
      }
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
      // jedan „novčić” po prelasku lekcije (tek nakon pravog mirovanja – zastajkivanje tijekom povlačenja ne baca ponovno)
      if (going && !moving && now - restSince > 400) {
        lucky = Math.random() < 0.5;
        burst = false;
      }
      if (!going && moving) restSince = now;
      moving = going;
      // sretan prelazak: jedan mali nalet od 2–4 kapljice sa stražnjeg ruba, isti bez obzira na brzinu povlačenja
      if (lucky && !burst && Math.abs(vC) > 60) {
        burst = true;
        const dir = Math.sign(vC);
        const n = 2 + Math.floor(Math.random() * 3);
        for (let q = 0; q < n; q++) {
          s.drops.push({
            x: dir > 0 ? s.L + 8 : s.R - 8,
            y: PT + H / 2 + (Math.random() - 0.5) * H * 0.5,
            vx: -dir * (40 + Math.random() * 110),
            vy: -(90 + Math.random() * 150),
            r: 1.6 + Math.random() * 2.2,
            age: -q * 0.06
          });
        }
      }
      for (const d of s.drops) {
        if (d.age < 0) {
          d.age += dt;
          continue;
        }
        d.vy += 700 * dt;
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        d.age += dt;
      }
      s.drops = s.drops.filter((d) => d.age < DROP_LIFE && d.y < TOTAL + 4);
      const busy = Math.abs(s.vL) + Math.abs(s.vR) > 2 || Math.abs(tL - s.L) + Math.abs(tR - s.R) > 0.3 || s.drops.length > 0;
      if (busy) {
        setFr({ L: s.L, R: s.R, t: now / 1000, v: vC, tw: tg.w, drops: s.drops.map((d) => ({ ...d })) });
        raf = requestAnimationFrame(step);
      } else {
        // stala je: zadnja sličica točno na mjestu, pa petlja miruje (lagano njihanje crta sama kapljica)
        s.L = tL;
        s.R = tR;
        s.vL = s.vR = 0;
        running = false;
        last = 0;
        setFr({ L: tL, R: tR, t: now / 1000, v: 0, tw: tg.w, drops: [] });
      }
    };
    const kick = () => {
      if (running) return;
      running = true;
      last = 0;
      raf = requestAnimationFrame(step);
    };
    setKick(kick);
    kick();
    return () => {
      cancelAnimationFrame(raf);
      setKick(() => {});
    };
  }, [getTgt, setKick]);

  // oblik kapljice u ovoj sličici
  if (!fr || !cw) return null;
  const stretch = Math.max(0, fr.R - fr.L - fr.tw);
  const sq = Math.min(5, stretch * 0.12); // kad se rastegne, malo se stanji
  const amp = 1 + Math.min(2.5, Math.abs(fr.v) / 200);
  const lead = Math.max(-0.22, Math.min(0.22, fr.v / 2500));
  return (
    <>
      <Svg pointerEvents="none" width={cw} height={TOTAL} style={{ position: 'absolute', top: 0, left: 0 }}>
        <TabsBlob L={fr.L} R={fr.R} top={PT + sq / 2} bot={PT + H - sq / 2} amp={amp} lead={lead} fill={fill} />
        {fr.drops.filter((d) => d.age >= 0).map((d, k) => (
          <Circle key={k} cx={d.x} cy={d.y} r={d.r * (1 - (d.age / DROP_LIFE) * 0.5)} fill={fill} fillOpacity={Math.max(0, 1 - d.age / DROP_LIFE)} />
        ))}
      </Svg>
      <View pointerEvents="none" style={{ position: 'absolute', top: PT, left: fr.L, width: Math.max(0, fr.R - fr.L), height: H, borderRadius: H / 2, overflow: 'hidden' }}>
        <View style={{ position: 'absolute', top: 0, left: -fr.L, flexDirection: 'row', gap: GAP }}>{topRow}</View>
      </View>
    </>
  );
});

/**
 * Nazivi kategorija s pozadinom od „tekućine” koja klizi razmjerno povlačenju stranica:
 * rastegne se za kretanjem, lagano se njiše, a pri brzom povlačenju iz nje iskoči par kapljica.
 * Gdje pozadina prelazi preko slova, ona postaju tamna (drugi sloj teksta, odrezan na pozadinu).
 * Položaj stranica (svaki pomak prsta) ne slaže traku iznova: meta kapljice i pomak retka naziva računaju se izravno.
 */
export function LessonTabs({ labels, index, pos, onPick }: { labels: string[]; index: number; pos: PosChannel; onPick: (i: number) => void }) {
  const pal = usePal();
  const lines = useLines();
  const [box, setBox] = useState<{ x: number; w: number }[]>([]);
  const ref = useRef<ScrollViewInstance>(null);
  // rubovi: koliko je odskrolano i koliko je sadržaja, da se zna ima li još naziva lijevo ili desno
  // (sx se osvježi samo kad se promijeni jačina zamućenja ruba)
  const [sx, setSx] = useState(0);
  const [cw, setCw] = useState(0);
  const [vw, setVw] = useState(0);
  const tgt = useRef<{ x: number; w: number } | null>(null);
  const kick = useRef<() => void>(() => {});
  const live = useRef({ p: null as number | null, index, box: [] as { x: number; w: number }[], vw: 0, cw: 0, n: labels.length, sx: 0 });
  const [getTgt] = useState(() => () => tgt.current);
  const [setKick] = useState(() => (f: () => void) => {
    kick.current = f;
  });
  // meta kapljice iz položaja stranica (ili odabrane) i pomak retka naziva (odabrani u sredini, koliko rubovi dopuštaju)
  const [retarget] = useState(() => (force: boolean) => {
    const s = live.current;
    const at = Math.max(0, Math.min(s.n - 1, s.p ?? s.index));
    const i0 = Math.floor(at);
    const f = at - i0;
    const a = s.box[i0];
    if (!a) {
      tgt.current = null;
      return;
    }
    const b = s.box[Math.min(s.n - 1, i0 + 1)] || a;
    const x = a.x + (b.x - a.x) * f;
    const w = a.w + (b.w - a.w) * f;
    const prev = tgt.current;
    const moved = !prev || Math.abs(prev.x - x) > 0.01 || Math.abs(prev.w - w) > 0.01;
    if (moved) {
      tgt.current = { x, w };
      kick.current();
    }
    if ((moved || force) && s.vw && s.cw) {
      const want = Math.max(0, Math.min(s.cw - s.vw, x + w / 2 - s.vw / 2));
      if (Math.abs(want - s.sx) > 0.5) {
        s.sx = want;
        ref.current?.scrollTo({ x: want, animated: false });
      }
    }
  });
  useEffect(
    () =>
      pos.sub((v) => {
        live.current.p = v;
        retarget(false);
      }),
    [pos, retarget],
  );
  useEffect(() => {
    Object.assign(live.current, { index, box, vw, cw, n: labels.length });
    retarget(true);
  }, [index, box, vw, cw, labels.length, retarget]);

  // Dva retka naziva (donji s rubovima i dodirom, gornji tamnim slovima preko kapljice) slože se jednom:
  // dok kapljica klizi, po sličici se mijenjaju samo njezin oblik i izrez gornjeg retka.
  const ink = pal.ink;
  const offText = pal.wine ? pal.text : C.text2;
  const chipLine = lines.chip;
  const baseRow = useMemo(
    () => (
      <View style={{ flexDirection: 'row', gap: GAP }}>
        {labels.map((l, i) => (
          <Pressable
            key={i}
            onPress={() => onPick(i)}
            accessibilityRole="button"
            accessibilityState={{ selected: i === index }}
            onLayout={(e) => {
              const { x: cx, width: cw } = e.nativeEvent.layout;
              setBox((bs) => (bs[i] && bs[i].x === cx && bs[i].w === cw ? bs : Object.assign([...bs], { [i]: { x: cx, w: cw } })));
            }}
            style={{ height: H, paddingHorizontal: 12, borderRadius: H / 2, borderWidth: 1, borderColor: chipLine, alignItems: 'center', justifyContent: 'center' }}
          >
            <Text style={[body(600), { fontSize: 12.5, color: offText }]}>{l}</Text>
          </Pressable>
        ))}
      </View>
    ),
    [labels, index, onPick, chipLine, offText],
  );
  const topRow = useMemo(
    () =>
      labels.map((l, i) => (
        <View key={i} style={{ height: H, paddingHorizontal: 12, borderRadius: H / 2, borderWidth: 1, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center' }}>
          <Text style={[body(600), { fontSize: 12.5, color: ink }]}>{l}</Text>
        </View>
      )),
    [labels, ink],
  );

  return (
    <View onLayout={(e) => setVw(Math.round(e.nativeEvent.layout.width))}>
      <ScrollView
        ref={ref}
        horizontal
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={(e: NativeSyntheticEvent<NativeScrollEvent>) => {
          const x = e.nativeEvent.contentOffset.x;
          live.current.sx = x;
          if (edgeLevel(x) !== edgeLevel(sx) || (vw && cw && edgeLevel(cw - vw - x) !== edgeLevel(cw - vw - sx))) setSx(x);
        }}
        onContentSizeChange={(cwNew) => setCw(Math.round(cwNew))}
      >
        <View style={{ paddingTop: PT, paddingBottom: PB }}>
          {baseRow}
          <TabsLiquid getTgt={getTgt} setKick={setKick} cw={cw} fill={pal.sel} topRow={topRow} />
        </View>
      </ScrollView>
      {/* na rubu iza kojeg ima još naziva: zamućenje (isto kao u ostalim nizovima koji se listaju) */}
      <EdgeBlur side="l" level={vw && cw ? edgeLevel(sx) : undefined} />
      <EdgeBlur side="r" level={vw && cw ? edgeLevel(cw - vw - sx) : undefined} />
    </View>
  );
}
