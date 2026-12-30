import React, { useLayoutEffect, useRef, useState } from 'react';
import { Animated, NativeScrollEvent, NativeSyntheticEvent, LayoutChangeEvent, Platform, ScrollView, ScrollViewInstance, ScrollViewProps, View, ViewInstance } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { useStay } from '../logic/stay';
import { useGold } from './ui';

// Okomito pomicanje s „bâtonnage štapom” umjesto obične trake: štap (okrugla glava gore, lopatica za miješanje
// dolje) stoji uz desni rub cijelo vrijeme i klizi kako se stranica pomiče; duljina mu pokazuje koliki je dio vidljiv.

const WEB = Platform.OS === 'web';
const W = 10;
const OPACITY = 0.55;

const paddleOf = (h: number) => Math.min(16, Math.max(9, h * 0.18));
const paddlePath = (top: number, h: number) => `M${W / 2 - 1.1} ${top} L1 ${top + 4} Q0.6 ${h - 1} ${W / 2} ${h - 0.4} Q${W - 0.6} ${h - 1} ${W - 1} ${top + 4} L${W / 2 + 1.1} ${top} Z`;
/** Iz visine zaslona i sadržaja: ima li se što listati, duljina štapa i put po kojem klizi. */
function geo(vh: number, ch: number) {
  const on = vh > 0 && ch > vh + 1;
  const len = on ? Math.max(44, Math.min(vh - 16, (vh * vh) / ch)) : 0;
  return { on, len, track: Math.max(0, vh - 16 - len) };
}

function Stick({ h, colour }: { h: number; colour: string }) {
  const paddle = paddleOf(h);
  return (
    <Svg width={W} height={h} viewBox={`0 0 ${W} ${h}`}>
      {/* glava */}
      <Circle cx={W / 2} cy={3.2} r={3} fill={colour} />
      {/* drška */}
      <Rect x={W / 2 - 1.1} y={5} width={2.2} height={h - paddle - 5} rx={1.1} fill={colour} />
      {/* lopatica kojom se miješa talog */}
      <Path d={paddlePath(h - paddle, h)} fill={colour} />
    </Svg>
  );
}

type Paint = (y: number, vh: number, ch: number) => void;
/** Što štapu javljaju listanje, visine i dijelovi stranice koji klize na novo mjesto. */
type Follow = { scroll: (y: number) => void; size: (vh?: number, ch?: number) => void; glide: (y: number, ch: number) => void; stop: () => void };
/** Događaj na elementu koji se lista: nešto se otvorilo ili zatvorilo, pa sadržaj (i štap) klizi na novo mjesto ovoliko dugo. */
export const GLIDES = 'bt-klizi';
export const GLIDE_MS = 420;
const HANDLE = 100;
/**
 * Štap na webu: glava, drška i lopatica su tri gotova dijela koja se samo pomiču i rastežu (transform), izravno na
 * elementima. Listanje stranice i promjena njezine visine (npr. između dviju kategorija) tako ne slažu ništa iznova.
 */
const WebStick = React.memo(function WebStick({ colour, setPaint, follow }: { colour: string; setPaint: (f: Paint) => void; follow: Follow }) {
  const box = useRef<ViewInstance>(null);
  const bar = useRef<ViewInstance>(null);
  const tip = useRef<ViewInstance>(null);
  useLayoutEffect(() => {
    const [b, h, t] = [box, bar, tip].map((r) => r.current as unknown as HTMLElement | null);
    if (!b || !h || !t) return;
    let first = true;
    setPaint((y, vh, ch) => {
      if (!vh || !ch) return;
      const { on, len, track } = geo(vh, ch);
      if (on) {
        const paddle = paddleOf(len);
        b.style.transform = `translateY(${(track * Math.max(0, Math.min(1, y / (ch - vh)))).toFixed(2)}px)`;
        // (drška malo ulazi u lopaticu, da se na spoju ne vidi crta)
        h.style.transform = `scaleY(${((len - paddle - 3.5) / HANDLE).toFixed(4)})`;
        t.style.transform = `translateY(${(len - paddle).toFixed(2)}px) scaleY(${(paddle / 16).toFixed(4)})`;
      }
      b.style.opacity = on ? String(OPACITY) : '0';
      // na dolasku je odmah tu; poslije se pojavljuje i nestaje postupno
      if (first) {
        first = false;
        requestAnimationFrame(() => {
          b.style.transition = 'opacity .3s ease-out';
        });
      }
    });
    // Visine zaslona i sadržaja izravno od preglednika, još prije crtanja iste sličice. (React Native ih javi tek poslije,
    // pa je štap kasnio kad visina klizi – npr. između dviju kategorija.)
    const view = b.parentElement?.firstElementChild as HTMLElement | null | undefined;
    const inner = view?.firstElementChild as HTMLElement | null | undefined;
    const ro = view && inner && typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => follow.size(view.clientHeight, inner.offsetHeight)) : null;
    if (view && inner) [view, inner].forEach((el) => ro?.observe(el));
    const glide = () => follow.glide(view!.scrollTop, inner!.offsetHeight);
    if (view && inner) view.addEventListener(GLIDES, glide);
    return () => {
      ro?.disconnect();
      view?.removeEventListener(GLIDES, glide);
      follow.stop();
      setPaint(() => {});
    };
  }, [setPaint, follow]);
  return (
    <View ref={box} pointerEvents="none" style={[{ position: 'absolute', right: 3, top: 8, width: W, height: 0, opacity: 0 }, { willChange: 'transform' } as object]}>
      <View ref={bar} style={[{ position: 'absolute', left: W / 2 - 1.1, top: 5, width: 2.2, height: HANDLE, backgroundColor: colour }, { transformOrigin: 'top' } as object]} />
      <View style={{ position: 'absolute', left: 0, top: 0 }}>
        <Svg width={W} height={7} viewBox={`0 0 ${W} 7`}>
          <Circle cx={W / 2} cy={3.2} r={3} fill={colour} />
        </Svg>
      </View>
      <View ref={tip} style={[{ position: 'absolute', left: 0, top: 0 }, { transformOrigin: 'top' } as object]}>
        <Svg width={W} height={16} viewBox={`0 0 ${W} 16`}>
          <Path d={paddlePath(0, 16)} fill={colour} />
        </Svg>
      </View>
    </View>
  );
});

/** Isti štap izvan weba. */
function NativeStick({ y, vh, ch, colour }: { y: Animated.Value; vh: number; ch: number; colour: string }) {
  const { on, len, track } = geo(vh, ch);
  if (!on) return null;
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        right: 3,
        top: 8,
        opacity: OPACITY,
        transform: [{ translateY: y.interpolate({ inputRange: [0, Math.max(1, ch - vh)], outputRange: [0, track], extrapolate: 'clamp' }) }]
      }}
    >
      <Stick h={len} colour={colour} />
    </Animated.View>
  );
}

/** `stay`: kad dodir skrati sadržaj (prekidač, sortiranje, filter), ekran ostaje gdje jest. */
export function BatonScroll({ ref, children, onScroll, onLayout, onContentSizeChange, scrollEventThrottle, style, stay = false, ...rest }: ScrollViewProps & { ref?: React.Ref<ScrollViewInstance>; children?: React.ReactNode; stay?: boolean }) {
  const box = useRef<ViewInstance>(null);
  useStay(box, stay);
  const [y] = useState(() => new Animated.Value(0));
  const gold = useGold();
  const m = useRef({ y: 0, vh: 0, ch: 0 });
  const [size, setSize] = useState({ vh: 0, ch: 0 });
  const paint = useRef<Paint>(() => {});
  const [setPaint] = useState(() => (f: Paint) => {
    paint.current = f;
    f(m.current.y, m.current.vh, m.current.ch);
  });
  // Štap na webu prati listanje i visinu sadržaja točno, u svakoj sličici (i dok visina klizi između dviju kategorija). Samo
  // kad se na stranici nešto otvori ili zatvori, a sadržaj na novo mjesto klizi, i štap onamo dođe klizeći.
  const [follow] = useState((): Follow => {
    const aim = { y: 0, ch: 0 };
    let raf = 0;
    const show = () => paint.current(m.current.y, m.current.vh, m.current.ch);
    const direct = () => {
      Object.assign(m.current, aim);
      show();
    };
    return {
      scroll: (at) => {
        aim.y = at;
        if (!raf) direct();
      },
      size: (vh = m.current.vh, ch = aim.ch) => {
        aim.ch = ch;
        m.current.vh = vh;
        if (!raf) direct();
      },
      glide: (at, ch) => {
        const from = { y: m.current.y, ch: m.current.ch };
        const t0 = performance.now();
        Object.assign(aim, { y: at, ch });
        cancelAnimationFrame(raf);
        const step = (now: number) => {
          const k = Math.min(1, Math.max(0, (now - t0) / GLIDE_MS));
          const e = 1 - (1 - k) ** 3;
          Object.assign(m.current, { y: from.y + (aim.y - from.y) * e, ch: from.ch + (aim.ch - from.ch) * e });
          show();
          raf = k < 1 ? requestAnimationFrame(step) : 0;
        };
        raf = requestAnimationFrame(step);
      },
      stop: () => {
        cancelAnimationFrame(raf);
        raf = 0;
      },
    };
  });
  const update = (d: Partial<{ y: number; vh: number; ch: number }>) => {
    if (WEB) {
      if (d.y !== undefined) follow.scroll(d.y);
      else follow.size(d.vh, d.ch);
      return;
    }
    Object.assign(m.current, d);
    if (d.y !== undefined) y.setValue(d.y);
    else setSize({ vh: m.current.vh, ch: m.current.ch });
  };
  return (
    <View ref={box} style={[{ flex: 1 }, style]}>
      <ScrollView
        ref={ref}
        {...rest}
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={scrollEventThrottle ?? 16}
        onScroll={(e: NativeSyntheticEvent<NativeScrollEvent>) => {
          update({ y: e.nativeEvent.contentOffset.y });
          onScroll?.(e);
        }}
        onLayout={(e: LayoutChangeEvent) => {
          update({ vh: e.nativeEvent.layout.height });
          onLayout?.(e);
        }}
        onContentSizeChange={(w: number, h: number) => {
          update({ ch: h });
          onContentSizeChange?.(w, h);
        }}
      >
        {children}
      </ScrollView>
      {WEB ? <WebStick colour={gold} setPaint={setPaint} follow={follow} /> : <NativeStick y={y} vh={size.vh} ch={size.ch} colour={gold} />}
    </View>
  );
}
