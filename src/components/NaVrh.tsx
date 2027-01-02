// Sitna strelica uz zadnju podkategoriju u analizi (vlasnik, 2. 1. 2027.: „sitna, nonšalantna”). Pretopi se na svojem mjestu čim se
// ondje nešto odabere, a dodir stranicu jednoliko odlista do vrha; pritom iz malih boca pored kojih prolazi izleti čep.
// Mjesto ne zauzima, pa je stranica jednako duga kao i bez nje: stoji uz desni rub, pored zadnjeg retka odgovora koji ondje ima
// praznine, inače pored naziva, inače odmah ispod zadnjeg retka.
import React, { useLayoutEffect, useRef } from 'react';
import { Platform, Pressable, View, type ViewInstance } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useT } from '../i18n';
import { glideBy, scrollParentOf, steady, topIn } from '../logic/glide';
import { bottlesIn } from './Bocica';
import { still } from './PenCross';
import { play } from './play';
import { useFontsTick, useGold } from './ui';

// Koliko traje put do vrha (vlasnik, 1. 1. 2027.): 0,8 s po podkategoriji i još 0,35 s za svaki daljnji redak odgovora, tako da
// je svaka stranica jednako brza. Brzina se mijenja samo ovdje: 2 je dvostruko brže.
const SPEED = 1;
const PER_ITEM = 0.8;
const PER_ROW = 0.35;

const W = 14;
const H = 24;
/** Koliko je stranica sa svake strane šira od podkategorije, koliko je strelica udaljena od ruba zaslona (ondje je štap) i koliko
 *  najmanje od odgovora. */
const SIDE = 14;
const EDGE = 18;
const GAP = 8;
/** Mjesto za prst. */
const HIT = 44;
/** Koliko se pojavljuje i koliko nestaje (ms). */
const IN = 900;
const OUT = 450;

const CHIPS = '[data-savjet="odgovori"] button, button[aria-pressed]';
const leftIn = (el: HTMLElement, root: HTMLElement) => {
  let x = 0;
  for (let n: HTMLElement | null = el; n && n !== root; n = n.offsetParent as HTMLElement | null) x += n.offsetLeft;
  return x;
};
type Line = { y: number; right: number };
/** Retci odgovora u tom dijelu stranice, odozgo prema dolje: sredina i desni kraj (px od njegova vrha i lijevog ruba). */
function linesIn(part: HTMLElement): Line[] {
  const lines: Line[] = [];
  part.querySelectorAll<HTMLElement>(CHIPS).forEach((chip) => {
    const y = topIn(chip, part) + chip.offsetHeight / 2;
    const right = leftIn(chip, part) + chip.offsetWidth;
    const last = lines[lines.length - 1];
    if (last && Math.abs(last.y - y) < 8) last.right = Math.max(last.right, right);
    else lines.push({ y, right });
  });
  return lines;
}

/** Mjesto strelice u podkategoriji: uz što stoji (`by`, redak prema prvom retku), gdje počinje i koliko je široko i visoko (px). */
type Spot = { by: string; top: number; wide: number; high: number };
function spotIn(block: HTMLElement): Spot {
  const end = block.offsetWidth + SIDE;
  const free = (right: number) => end - right - GAP >= EDGE + W;
  const beside = (by: string, y: number, right: number): Spot => ({ by, top: y - HIT / 2, wide: Math.min(HIT + EDGE, end - right - GAP / 2), high: HIT });
  const lines = linesIn(block);
  const first = lines[0]?.y ?? 0;
  const line = [...lines].reverse().find((l) => free(l.right));
  if (line) return beside(`redak ${Math.round(line.y - first)}`, line.y, line.right);
  const title = block.querySelector<HTMLElement>('[data-savjet="naziv"]');
  const icon = block.querySelector<HTMLElement>('[data-bocica]');
  if (title && icon) {
    const right = leftIn(icon, block) + icon.offsetWidth;
    if (free(right)) return beside('naziv', topIn(title, block) + title.offsetHeight / 2, right);
  }
  // (stranica ispod zadnjeg retka ima 28 px)
  return { by: `ispod ${Math.round(block.offsetHeight - first)}`, top: block.offsetHeight + 4, wide: HIT + EDGE, high: H };
}

/** Drži strelicu na njezinu mjestu. Kad se ono promijeni (dodan vlastiti odgovor), izblijedi i pretopi se na novom. */
function seat(el: HTMLElement, block: HTMLElement) {
  let at: Spot | null = null;
  let lit = false;
  /** Do kada još blijedi nakon što je odgovor maknut. */
  let gone = 0;
  let leaving: Animation | null = null;
  const put = (s: Spot) => {
    at = s;
    Object.assign(el.style, { top: `${s.top}px`, width: `${s.wide}px`, height: `${s.high}px` });
  };
  const place = () => {
    // (dok blijedi, ostaje gdje je bila)
    if (!block.offsetWidth || leaving || (!lit && performance.now() < gone)) return;
    const s = spotIn(block);
    if (!at || s.by === at.by || !lit || still()) return put(s);
    leaving = play(el, [{ opacity: 1 }, { opacity: 0 }], { duration: 180, easing: 'ease', fill: 'forwards' });
    leaving.onfinish = () => {
      leaving?.cancel();
      leaving = null;
      put(spotIn(block));
      if (lit) play(el, [{ opacity: 0 }, { opacity: 1 }], { duration: 700, easing: 'ease' });
    };
  };
  const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(place);
  ro?.observe(block);
  return {
    place(on: boolean) {
      const now = performance.now();
      if (lit && !on) gone = now + OUT;
      // (odgovor vraćen dok je još blijedjela: i dalje se vidi, pa na drugo mjesto smije samo pretapanjem)
      lit = on && (lit || now < gone);
      place();
      lit = on;
    },
    stop() {
      ro?.disconnect();
      leaving?.cancel();
    },
  };
}

/** Do vrha analize; `end` javi da je stranica stigla ili da ju je netko zaustavio. */
function toTop(from: HTMLElement, end: () => void): boolean {
  const sc = scrollParentOf(from);
  const page = from.closest<HTMLElement>('[data-item]')?.parentElement;
  if (!sc || !page) return false;
  if (still()) {
    sc.scrollTop = 0;
    return false;
  }
  const y0 = sc.scrollTop;
  const time = ([...page.children] as HTMLElement[]).reduce((sum, part) => {
    const n = linesIn(part).length;
    return n ? sum + PER_ITEM + PER_ROW * (n - 1) : sum;
  }, 0);
  const s = Math.max(0.9, time / SPEED);
  const top = sc.getBoundingClientRect().top - y0;
  // (svaka boca krene toliko ranije da joj čep izleti kad je malo iznad sredine zaslona)
  const bottles = bottlesIn(page).map((b) => ({ pop: b.pop, when: b.el.getBoundingClientRect().top - top - sc.clientHeight * 0.42 + (y0 / s) * b.lead, done: false }));
  const step = (y: number) =>
    bottles.forEach((b) => {
      if (b.done || y >= b.when) return;
      b.done = true;
      b.pop();
    });
  return glideBy(sc, -y0, steady(s), { from, step, end }) > 0;
}

// Grančica s dva lista umjesto šiljka i jednim listićem sa strane, kao loza u pozadini Analize.
const STEM = 'M5.4 26 C10.2 21.4 6.2 13 9.2 2.2';
const LEAVES = 'M9.4 1 C6.4 2 2.6 4.8 1 10 C5.2 9.2 8.4 6.4 9.4 1Z M9.4 1 C11.6 2.8 14.6 6.6 14.8 11.6 C11.2 10 9.2 6.4 9.4 1Z';
const SPRIG = 'M8.2 17.2 C10 15.2 12 14.8 13.6 15.4 C12.6 17.2 10.4 18 8.2 17.2Z';

export function NaVrh({ on }: { on: boolean }) {
  const { t } = useT();
  const gold = useGold();
  const box = useRef<ViewInstance>(null);
  const keep = useRef<ReturnType<typeof seat> | null>(null);
  const moving = useRef(false);
  // (kad stigne font, odgovori promijene širinu)
  useFontsTick();
  useLayoutEffect(() => {
    const el = box.current as unknown as HTMLElement | null;
    const block = Platform.OS === 'web' ? el?.closest<HTMLElement>('[data-item]') : null;
    if (!el || !block) return;
    const it = (keep.current = seat(el, block));
    return () => {
      keep.current = null;
      it.stop();
    };
  }, []);
  useLayoutEffect(() => keep.current?.place(on));
  if (Platform.OS !== 'web') return null;
  const go = () => {
    const el = box.current as unknown as HTMLElement | null;
    if (!el || moving.current) return;
    moving.current = toTop(el, () => {
      moving.current = false;
    });
  };
  return (
    <Pressable
      ref={box}
      onPress={go}
      accessibilityRole="button"
      accessibilityLabel={t('toTop')}
      {...({ dataSet: { navrh: on ? '1' : '0' } } as object)}
      style={[
        { position: 'absolute', right: -SIDE, top: 0, width: HIT, height: HIT, justifyContent: 'center', alignItems: 'flex-end', paddingRight: EDGE, opacity: on ? 1 : 0 },
        { visibility: on ? 'visible' : 'hidden', transitionProperty: 'opacity, visibility', transitionDuration: `${on ? IN : OUT}ms, 0ms`, transitionDelay: on ? '0ms' : `0ms, ${OUT}ms`, transitionTimingFunction: 'ease' } as object,
      ]}
    >
      {({ pressed }) => (
        <View style={{ opacity: pressed ? 0.55 : 0.9 }}>
          <Svg width={W} height={H} viewBox="0 0 16 27">
            <Path d={STEM} fill="none" stroke={gold} strokeWidth={1.25} strokeLinecap="round" />
            <Path d={LEAVES} fill={gold} />
            <Path d={SPRIG} fill={gold} fillOpacity={0.8} />
          </Svg>
        </View>
      )}
    </Pressable>
  );
}
