import React, { useContext, useEffect, useRef, useState } from 'react';
import { NativeScrollEvent, NativeSyntheticEvent, Platform, Pressable, ScrollView, ScrollViewInstance, View, ViewInstance } from 'react-native';
import { Text } from './Txt';
import Svg, { Circle, Path } from 'react-native-svg';
import { kaoSada, kutoviStil, oblik, platnoBoja, platnoFont } from '../studio';
import { body, C } from '../theme';
import { useK } from '../textScale';
import type { PosChannel } from './parts';
import { onFrames, SLOW } from './frameClock';
import { blob, LiquidPause, useLiquidClock } from './liquid';
import { EdgeBlur, edgeLevel, paintEdge } from './EdgeScroll';
import { useFills, useFontsTick, useLines, usePal } from './ui';

const WEB = Platform.OS === 'web';
const H = 34;
const GAP = 6;
// prostor iznad i ispod naziva da kapljice imaju kamo iskočiti
const PT = 12;
const PB = 10;
const TOTAL = PT + H + PB;
const DROP_LIFE = 0.7;
const FS = 12.5;

type Tgt = { x: number; w: number };
type Drop = { x: number; y: number; vx: number; vy: number; r: number; age: number };
/** Kapljica u jednoj sličici: lijevi i desni rub, brzina, širina naziva na koji ide i kapljice koje su iskočile. */
type Frame = { L: number; R: number; v: number; tw: number; drops: Drop[] };

/**
 * Gibanje kapljice: dva ruba na oprugama (prednji brži, stražnji kasni pa se kapljica rastegne) i poneka iskočila
 * kapljica. Opruge se računaju sitnim jednakim koracima bez obzira na to koliko je sličica trajala – kad mobitel koju
 * preskoči, kapljica stane točno tamo gdje bi i bila, bez trzaja (jedan dugi korak znao joj je okrenuti smjer).
 */
function makeMotion() {
  const s = { L: NaN, R: NaN, vL: 0, vR: 0, drops: [] as Drop[] };
  // svaki prelazak (od mirovanja do mirovanja) jednom „baci novčić”: 50 % šanse za kapljice
  let moving = false;
  let lucky = false;
  let burst = true;
  let restSince = -1e9;
  const LEAD = [700, 36] as const;
  const TRAIL = [180, 20] as const;
  const REST = [300, 14] as const;
  const step = (tg: Tgt, dt: number, now: number): { f: Frame; busy: boolean } => {
    const tL = tg.x;
    const tR = tg.x + tg.w;
    if (Number.isNaN(s.L)) {
      s.L = tL;
      s.R = tR;
    }
    const n = Math.max(1, Math.ceil(dt / 0.004));
    const h = dt / n;
    let gap = 0;
    for (let i = 0; i < n; i++) {
      gap = (tL + tR) / 2 - (s.L + s.R) / 2;
      const dir = Math.abs(gap) < 0.5 ? 0 : Math.sign(gap);
      const pl = dir < 0 ? LEAD : dir > 0 ? TRAIL : REST;
      const pr = dir > 0 ? LEAD : dir < 0 ? TRAIL : REST;
      s.vL += (pl[0] * (tL - s.L) - pl[1] * s.vL) * h;
      s.L += s.vL * h;
      s.vR += (pr[0] * (tR - s.R) - pr[1] * s.vR) * h;
      s.R += s.vR * h;
    }
    if (s.R - s.L < 20) {
      const m = (s.L + s.R) / 2;
      s.L = m - 10;
      s.R = m + 10;
    }
    const v = (s.vL + s.vR) / 2;
    const going = Math.abs(v) > 40 || Math.abs(gap) > 2;
    // jedan „novčić” po prelasku lekcije (tek nakon pravog mirovanja – zastajkivanje tijekom povlačenja ne baca ponovno)
    if (going && !moving && now - restSince > 400) {
      lucky = Math.random() < 0.5;
      burst = false;
    }
    if (!going && moving) restSince = now;
    moving = going;
    // sretan prelazak: jedan mali nalet od 2–4 kapljice sa stražnjeg ruba, isti bez obzira na brzinu povlačenja
    if (lucky && !burst && Math.abs(v) > 60) {
      burst = true;
      const dir = Math.sign(v);
      const k = 2 + Math.floor(Math.random() * 3);
      for (let q = 0; q < k; q++) {
        s.drops.push({
          x: dir > 0 ? s.L + 8 : s.R - 8,
          y: PT + H / 2 + (Math.random() - 0.5) * H * 0.5,
          vx: -dir * (40 + Math.random() * 110),
          vy: -(90 + Math.random() * 150),
          r: 1.6 + Math.random() * 2.2,
          age: -q * 0.06,
        });
      }
    }
    for (const d of s.drops) {
      if (d.age >= 0) {
        d.vy += 700 * dt;
        d.x += d.vx * dt;
        d.y += d.vy * dt;
      }
      d.age += dt;
    }
    s.drops = s.drops.filter((d) => d.age < DROP_LIFE && d.y < TOTAL + 4);
    const busy = Math.abs(s.vL) + Math.abs(s.vR) > 2 || Math.abs(tL - s.L) + Math.abs(tR - s.R) > 0.3 || s.drops.length > 0;
    if (!busy) {
      // stala je: zadnja sličica točno na mjestu
      s.L = tL;
      s.R = tR;
      s.vL = s.vR = 0;
    }
    return { f: { L: s.L, R: s.R, v: busy ? v : 0, tw: tg.w, drops: s.drops }, busy };
  };
  /** Sljedeći korak stavlja kapljicu odmah na metu (nazivi su se tek složili ili promijenili širinu). */
  const snap = () => {
    s.L = s.R = NaN;
    s.vL = s.vR = 0;
  };
  return { step, snap };
}
type Motion = ReturnType<typeof makeMotion>;
// sličica koja je kasnila ne preskače put: kapljica ga nastavi istom brzinom (30 sličica u sekundi je još stvarno vrijeme)
const DT_MAX = 0.034;
/** Oblik kapljice u sličici: rastegnuta se malo stanji, brza se više valja, prednji rub se ispupči. */
function shapeOf(f: Frame) {
  const sq = Math.min(5, Math.max(0, f.R - f.L - f.tw) * 0.12);
  return { top: PT + sq / 2, bot: PT + H - sq / 2, amp: 1 + Math.min(2.5, Math.abs(f.v) / 200), lead: Math.max(-0.22, Math.min(0.22, f.v / 2500)) };
}

/** Naziv točno gdje ga je preglednik nacrtao (lijevi rub, širina i crta pisma), u koordinatama trake. */
type Name = { text: string; x: number; w: number; y: number; el: Element };
/** Koliko je naziv upravo otplutao (SAMO PRIMJER „STUDIO”: gibanje vodi plutanje.js izvan aplikacije). */
type Most = { pomak?: (el: Element) => [number, number] | null; naPomak?: ((now: number) => void) | null };
const most = () => (window as unknown as { __bat?: Most }).__bat;
const NULA: [number, number] = [0, 0];
const pomak = (el: Element | undefined) => (el && most()?.pomak?.(el)) || NULA;
type LiquidProps = { motion: Motion; /** pomakne red naziva za jedan korak; je li još u pokretu */ roll: (dt: number) => boolean; getTgt: () => Tgt | null; getNames: () => Name[]; /** pomak kapljice koja je na tom mjestu */ getOff: (x: number) => [number, number]; setKick: (f: () => void) => void; cw: number; fill: string; ink: string };

/**
 * Kapljica na webu: crta se izravno na platnu preko naziva, zajedno s tamnim slovima ispod kojih prolazi. U sličici se
 * ne slaže ništa kroz React ni raspored stranice (22. 12.: prije se sve to slagalo iznova pa je na iPhoneu zapinjalo).
 */
const LiquidCanvas = React.memo(function LiquidCanvas({ motion, roll, getTgt, getNames, getOff, setKick, cw, fill, ink }: LiquidProps) {
  const host = useRef<ViewInstance>(null);
  const shown = useRef<Frame | null>(null);
  const kk = useK();
  const fonts = useFontsTick();
  const paused = useContext(LiquidPause);
  useEffect(() => {
    const box = host.current as unknown as HTMLElement | null;
    if (!box || !cw) return;
    const dpr = Math.min(3, window.devicePixelRatio || 1, 8000 / cw);
    const cv = document.createElement('canvas');
    cv.width = Math.round(cw * dpr);
    cv.height = Math.round(TOTAL * dpr);
    cv.style.cssText = `position:absolute;left:0;top:0;width:${cw}px;height:${TOTAL}px`;
    const g = cv.getContext('2d');
    if (!g) return;
    g.scale(dpr, dpr);
    g.font = `600 ${FS * kk}px ${platnoFont(String(body(600).fontFamily))}`;
    // dio platna koji je zauzela prošla sličica – samo se on briše
    let a = 0;
    let b = cw;
    const paint = (now: number) => {
      g.clearRect(a, 0, b - a, TOTAL);
      const f = shown.current;
      if (!f) return;
      const q = shapeOf(f);
      let path: Path2D;
      if (kaoSada()) path = new Path2D(blob(f.L, f.R, q.top, q.bot, now / 1000, q.amp, q.lead));
      else {
        path = new Path2D();
        path.addPath(new Path2D(oblik(Math.max(1, f.R - f.L), q.bot - q.top, H / 2, 0, now / 1000, 0.5)), new DOMMatrix().translate(f.L, q.top));
      }
      a = f.L - 28;
      b = f.R + 28;
      const [ox, oy] = getOff((f.L + f.R) / 2);
      g.save();
      g.translate(ox, oy);
      g.fillStyle = platnoBoja(fill);
      g.fill(path);
      for (const d of f.drops) {
        if (d.age < 0) continue;
        const k = d.age / DROP_LIFE;
        g.globalAlpha = Math.max(0, 1 - k);
        g.beginPath();
        g.arc(d.x, d.y, d.r * (1 - k * 0.5), 0, 6.3);
        g.fill();
        a = Math.min(a, d.x - 18);
        b = Math.max(b, d.x + 18);
      }
      g.globalAlpha = 1;
      g.clip(path);
      g.translate(-ox, -oy);
      g.fillStyle = platnoBoja(ink);
      for (const n of getNames()) {
        if (n.x > f.R + 24 || n.x + n.w < f.L - 24) continue;
        const [nx, ny] = pomak(n.el);
        g.fillText(n.text, n.x + nx, n.y + ny);
      }
      g.restore();
    };
    let raf = 0;
    let last = 0;
    let running = false;
    const step = (now: number) => {
      const dt = last ? Math.min(DT_MAX, (now - last) / 1000) : 1 / 60;
      last = now;
      const rolling = roll(dt);
      const tg = getTgt();
      if (!tg) {
        running = false;
        return;
      }
      const r = motion.step(tg, dt, now);
      shown.current = r.f;
      paint(now);
      if (r.busy || rolling) raf = requestAnimationFrame(step);
      else running = false;
    };
    const kick = () => {
      if (running) return;
      running = true;
      last = 0;
      raf = requestAnimationFrame(step);
    };
    paint(performance.now());
    box.appendChild(cv);
    setKick(kick);
    kick();
    // dok miruje, samo se lagano njiše – u sporom zajedničkom ritmu
    const stop = paused ? null : onFrames(SLOW, (now) => {
      if (!running) paint(now);
    });
    // nazivi plutaju: kapljica se crta u istoj sličici
    const m = most();
    const naPomak = (now: number) => {
      if (!running) paint(now);
    };
    if (m) m.naPomak = naPomak;
    return () => {
      if (m && m.naPomak === naPomak) m.naPomak = null;
      cancelAnimationFrame(raf);
      stop?.();
      setKick(() => {});
      cv.remove();
    };
  }, [motion, roll, getTgt, getNames, getOff, setKick, cw, fill, ink, kk, fonts, paused]);
  return <View ref={host} aria-hidden pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, width: cw, height: TOTAL }} />;
});

/** Sama kapljica izvan weba: lagano se njiše po zajedničkom satu tekućina. */
const TabsBlob = React.memo(function TabsBlob({ L, R, top, bot, amp, lead, fill }: { L: number; R: number; top: number; bot: number; amp: number; lead: number; fill: string }) {
  const t = useLiquidClock(true);
  return <Path d={blob(L, R, top, bot, t, amp, lead)} fill={fill} />;
});
/** Kapljica izvan weba (nema platna): isti pokret, crtan kao SVG, a tamna slova su drugi redak odrezan na kapljicu. */
const LiquidSvg = React.memo(function LiquidSvg({ motion, roll, getTgt, setKick, cw, fill, ink, labels }: LiquidProps & { labels: string[] }) {
  const [f, setF] = useState<Frame | null>(null);
  useEffect(() => {
    let raf = 0;
    let last = 0;
    let running = false;
    const step = (now: number) => {
      const dt = last ? Math.min(DT_MAX, (now - last) / 1000) : 1 / 60;
      last = now;
      const rolling = roll(dt);
      const tg = getTgt();
      if (!tg) {
        running = false;
        return;
      }
      const r = motion.step(tg, dt, now);
      setF({ ...r.f, drops: r.f.drops.map((d) => ({ ...d })) });
      if (r.busy || rolling) raf = requestAnimationFrame(step);
      else running = false;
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
  }, [motion, roll, getTgt, setKick]);
  if (!f || !cw) return null;
  const q = shapeOf(f);
  return (
    <>
      <Svg pointerEvents="none" width={cw} height={TOTAL} style={{ position: 'absolute', top: 0, left: 0 }}>
        <TabsBlob L={f.L} R={f.R} {...q} fill={fill} />
        {f.drops.filter((d) => d.age >= 0).map((d, k) => (
          <Circle key={k} cx={d.x} cy={d.y} r={d.r * (1 - (d.age / DROP_LIFE) * 0.5)} fill={fill} fillOpacity={Math.max(0, 1 - d.age / DROP_LIFE)} />
        ))}
      </Svg>
      <View pointerEvents="none" style={{ position: 'absolute', top: PT, left: f.L, width: Math.max(0, f.R - f.L), height: H, borderRadius: H / 2, overflow: 'hidden' }}>
        <View style={{ position: 'absolute', top: 0, left: -f.L, flexDirection: 'row', gap: GAP }}>
          {labels.map((l, i) => (
            <View key={i} style={{ height: H, paddingHorizontal: 12, borderRadius: H / 2, borderWidth: 1, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center' }}>
              <Text style={[body(600), { fontSize: FS, color: ink }]}>{l}</Text>
            </View>
          ))}
        </View>
      </View>
    </>
  );
});

/** Jedan naziv lekcije (zapamćen: pri promjeni lekcije osvježe se samo stari i novi odabrani, ne svi). */
const TabName = React.memo(function TabName({ i, label, on, line, fill, color, onPick, onBox }: { i: number; label: string; on: boolean; line: string; fill: string; color: string; onPick: (i: number) => void; onBox: (i: number, x: number, w: number) => void }) {
  const k = useK();
  return (
    <Pressable
      onPress={() => onPick(i)}
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      onLayout={(e) => onBox(i, e.nativeEvent.layout.x, e.nativeEvent.layout.width)}
      {...({ dataSet: { f: 'x' } } as object)}
      style={{ ...kutoviStil(0, H / 2), height: H, paddingHorizontal: 12, borderRadius: H / 2, borderWidth: 1, borderColor: line, backgroundColor: fill, alignItems: 'center', justifyContent: 'center' }}
    >
      {/* redak je visok kao gumb: crta pisma tada pada na cijeli piksel, pa se slova na kapljici poklapaju u svakom pregledniku */}
      <Text style={[body(600), { fontSize: FS, lineHeight: (H - 2) / k, color }]}>{label}</Text>
    </Pressable>
  );
});

// opruga reda naziva: bez zaleta preko cilja, smiri se za ~0,3 s
const ROW_K = 256;
const ROW_C = 32;

/**
 * Nazivi kategorija s pozadinom od „tekućine” koja klizi razmjerno povlačenju stranica:
 * rastegne se za kretanjem, lagano se njiše, a pri brzom povlačenju iz nje iskoči par kapljica.
 * Gdje pozadina prelazi preko slova, ona postaju tamna.
 *
 * Kapljica i red naziva uvijek idu ravno prema cilju, nikad natrag pa opet naprijed (provjera: scripts/provjere/traka.js):
 * - prst vuče stranice → cilj je njihov točan položaj;
 * - stranice stanu → cilj ostaje stranica na kojoj su stale (novi odabir iz Reacta stigne sličicu-dvije kasnije, a dotle
 *   se ne smije vratiti na stari);
 * - dodir na naziv → cilj je odmah taj naziv, bez obzira na to dokle je stranica stigla (dok je prst ne odvede drugamo).
 * Red naziva prema cilju klizi na opruzi, u istoj sličici kao kapljica – nikad ne skoči.
 */
export function LessonTabs({ labels, index, pos, onPick }: { labels: string[]; index: number; pos: PosChannel; onPick: (i: number) => void }) {
  const pal = usePal();
  const fills = useFills();
  const lines = useLines();
  const [box, setBox] = useState<Tgt[]>([]);
  const ref = useRef<ScrollViewInstance>(null);
  const inner = useRef<ViewInstance>(null);
  // rubovi: koliko je odskrolano i koliko je sadržaja, da se zna ima li još naziva lijevo ili desno
  // (na webu se jačina mijenja izravno na elementu, a stanje se uskladi kad se traka smiri)
  const [sx, setSx] = useState(0);
  const [cw, setCw] = useState(0);
  const [vw, setVw] = useState(0);
  const tgt = useRef<Tgt | null>(null);
  const kick = useRef<() => void>(() => {});
  const names = useRef<Name[] | null>(null);
  const edge = useRef<{ l: HTMLElement | null; r: HTMLElement | null }>({ l: null, r: null });
  const calm = useRef<ReturnType<typeof setTimeout> | null>(null);
  const live = useRef({
    index,
    box: [] as Tgt[],
    vw: 0,
    cw: 0,
    n: labels.length,
    // položaj stranica dok se miču; naziv na koji se dodirnulo
    p: null as number | null,
    aim: null as number | null,
    // red naziva: gdje je, kojom brzinom ide i kamo (null: miruje, pa ga prst smije slobodno listati)
    x: 0,
    v: 0,
    goal: null as number | null,
    placed: false,
  });
  const [motion] = useState(makeMotion);
  const [getTgt] = useState(() => () => tgt.current);
  const [getNames] = useState(() => (): Name[] => {
    if (names.current) return names.current;
    const el = inner.current as unknown as HTMLElement | null;
    const row = el?.firstElementChild;
    if (!el || !row) return [];
    const o = el.getBoundingClientRect();
    const range = document.createRange();
    // crta pisma: točka bez veličine u istom retku stoji točno na njoj (svi nazivi su u istoj visini)
    const dot = document.createElement('span');
    dot.style.cssText = 'display:inline-block;width:0;height:0';
    let y: number | null = null;
    names.current = [...row.children].flatMap((c) => {
      let t: Node = c;
      while (t.firstChild) t = t.firstChild;
      if (!t.textContent || !t.parentNode) return [];
      range.selectNodeContents(t);
      const r = range.getBoundingClientRect();
      const [nx, ny] = pomak(c);
      if (y === null) {
        t.parentNode.insertBefore(dot, t);
        y = dot.getBoundingClientRect().bottom - o.top - ny;
        dot.remove();
      }
      return [{ text: t.textContent, x: r.left - o.left - nx, w: r.width, y, el: c }];
    });
    return names.current;
  });
  // pomak na mjestu kapljice: između dva naziva prelazi s jednoga na drugi (na nazivu je točno njegov)
  const [getOff] = useState(() => (x: number): [number, number] => {
    const row = (inner.current as unknown as HTMLElement | null)?.firstElementChild;
    const bs = live.current.box;
    if (!row || !bs.length) return NULA;
    let i = 0;
    while (i < bs.length - 1 && bs[i + 1] && bs[i + 1].x + bs[i + 1].w / 2 <= x) i++;
    const m = bs[i].x + bs[i].w / 2;
    const p = pomak(row.children[i]);
    const nx = bs[i + 1];
    if (x <= m || !nx) return p;
    const t = (x - m) / (nx.x + nx.w / 2 - m);
    const q = pomak(row.children[i + 1]);
    return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  });
  const [setKick] = useState(() => (f: () => void) => {
    kick.current = f;
  });
  const [onBox] = useState(() => (i: number, x: number, w: number) => setBox((bs) => (bs[i] && bs[i].x === x && bs[i].w === w ? bs : Object.assign([...bs], { [i]: { x, w } }))));
  const [edgeL] = useState(() => (el: HTMLElement | null) => {
    edge.current.l = el;
  });
  const [edgeR] = useState(() => (el: HTMLElement | null) => {
    edge.current.r = el;
  });
  // red naziva na položaj x; preglednik lista samo na cijele piksele, pa ostatak nosi pomak sadržaja (inače na kraju
  // klizanja slova idu u koracima)
  const [setRow] = useState(() => (x: number) => {
    const node = WEB ? (ref.current as unknown as { getScrollableNode?: () => HTMLElement | null } | null)?.getScrollableNode?.() : null;
    if (!node) {
      ref.current?.scrollTo({ x, animated: false });
      return;
    }
    const dpr = window.devicePixelRatio || 1;
    const at = Math.round(x * dpr) / dpr;
    const whole = Math.floor(at);
    node.scrollLeft = whole;
    const el = inner.current as unknown as HTMLElement | null;
    if (el) el.style.transform = at === whole ? '' : `translateX(${(whole - at).toFixed(3)}px)`;
  });
  const [roll] = useState(() => (dt: number): boolean => {
    const s = live.current;
    if (s.goal === null) return false;
    const n = Math.max(1, Math.ceil(dt / 0.008));
    const h = dt / n;
    for (let i = 0; i < n; i++) {
      s.v += (ROW_K * (s.goal - s.x) - ROW_C * s.v) * h;
      s.x += s.v * h;
    }
    const there = Math.abs(s.goal - s.x) < 0.15 && Math.abs(s.v) < 6;
    if (there) {
      s.x = s.goal;
      s.v = 0;
      s.goal = null;
    }
    setRow(s.x);
    return !there;
  });
  // prst na samoj traci: od tada je lista on
  const [grab] = useState(() => () => {
    const s = live.current;
    if (s.goal === null) return;
    s.goal = null;
    s.v = 0;
    s.x = Math.round(s.x);
    setRow(s.x);
  });
  // meta kapljice i reda naziva (odabrani u sredini, koliko rubovi dopuštaju); `now`: odmah, bez klizanja
  const [retarget] = useState(() => (now: boolean) => {
    const s = live.current;
    const at = Math.max(0, Math.min(s.n - 1, s.aim ?? s.p ?? s.index));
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
    if (!now && prev && Math.abs(prev.x - x) < 0.01 && Math.abs(prev.w - w) < 0.01) return;
    tgt.current = { x, w };
    if (s.vw && s.cw) {
      const want = Math.round(Math.max(0, Math.min(s.cw - s.vw, x + w / 2 - s.vw / 2)));
      if (now || !s.placed) {
        s.placed = true;
        s.goal = null;
        s.v = 0;
        s.x = want;
        setRow(want);
      } else if (want !== (s.goal ?? Math.round(s.x))) s.goal = want;
    }
    kick.current();
  });
  useEffect(
    () =>
      pos.sub((v, auto) => {
        const s = live.current;
        if (v === null) {
          if (s.p !== null) s.index = Math.max(0, Math.min(s.n - 1, Math.round(s.p)));
          s.p = s.aim = null;
        } else {
          s.p = v;
          // (dok stranica klizi zbog dodira, cilj je dodirnuti naziv; čim je povuče prst, cilj je njezin položaj)
          if (!auto) s.aim = null;
        }
        retarget(false);
      }),
    [pos, retarget],
  );
  useEffect(() => {
    const s = live.current;
    const relaid = s.box !== box || s.vw !== vw || s.cw !== cw || s.n !== labels.length;
    if (s.index !== index) {
      // (povlačenje je svoj novi odabir već upisalo, vidi gore – ovo je dodir)
      s.aim = index;
    }
    Object.assign(s, { index, box, vw, cw, n: labels.length });
    // novo složeni nazivi (otvaranje stranice, učitan font): sve je odmah na svom mjestu
    const still = s.aim === null && (s.p === null || Math.abs(s.p - Math.round(s.p)) < 0.01);
    if (relaid) names.current = null;
    if (relaid && still) motion.snap();
    retarget(relaid && still);
  }, [index, box, vw, cw, labels, retarget, motion]);
  useEffect(
    () => () => {
      if (calm.current) clearTimeout(calm.current);
    },
    [],
  );

  const offText = pal.wine ? pal.text : C.text2;
  const liquid = { motion, roll, getTgt, getNames, getOff, setKick, cw, fill: pal.sel, ink: pal.ink };
  return (
    <View onLayout={(e) => setVw(Math.round(e.nativeEvent.layout.width))}>
      <ScrollView
        ref={ref}
        horizontal
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={16}
        onTouchStart={grab}
        onScroll={(e: NativeSyntheticEvent<NativeScrollEvent>) => {
          const x = e.nativeEvent.contentOffset.x;
          if (live.current.goal === null) live.current.x = x;
          if (!vw || !cw) return;
          if (!WEB) {
            if (edgeLevel(x) !== edgeLevel(sx) || edgeLevel(cw - vw - x) !== edgeLevel(cw - vw - sx)) setSx(x);
            return;
          }
          paintEdge(edge.current.l, edgeLevel(x));
          paintEdge(edge.current.r, edgeLevel(cw - vw - x));
          if (calm.current) clearTimeout(calm.current);
          calm.current = setTimeout(() => setSx(x), 220);
        }}
        onContentSizeChange={(cwNew) => setCw(Math.round(cwNew))}
      >
        <View ref={inner} style={[{ '--st-raz': '1', paddingTop: PT, paddingBottom: PB } as object, WEB ? ({ willChange: 'transform' } as object) : null]}>
          <View style={{ flexDirection: 'row', gap: GAP }}>
            {labels.map((l, i) => (
              <TabName key={i} i={i} label={l} on={i === index} line={lines.chip} fill={fills.button()} color={offText} onPick={onPick} onBox={onBox} />
            ))}
          </View>
          {WEB ? <LiquidCanvas {...liquid} /> : <LiquidSvg {...liquid} labels={labels} />}
        </View>
      </ScrollView>
      {/* na rubu iza kojeg ima još naziva: zamućenje (isto kao u ostalim nizovima koji se listaju) */}
      <EdgeBlur side="l" level={vw && cw ? edgeLevel(sx) : undefined} elRef={edgeL} />
      <EdgeBlur side="r" level={vw && cw ? edgeLevel(cw - vw - sx) : undefined} elRef={edgeR} />
    </View>
  );
}
