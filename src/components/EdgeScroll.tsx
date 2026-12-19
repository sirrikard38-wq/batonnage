import React, { useRef, useState } from 'react';
import { Platform, ScrollView, ScrollViewProps, StyleProp, View, ViewStyle } from 'react-native';

// Vodoravni niz koji se lista (predlošci, sortiranje, fotografije, nazivi kategorija): na rubu iza kojeg ima
// još elemenata zamućenje naznači da se može dalje – desno dok ih ima desno, lijevo čim se niz odskrola.
// Zamućenje se ne pali i ne gasi: jača postupno kako se niz odmiče od ruba i stišava se kako mu prilazi.

const WEB = Platform.OS === 'web';
let css = false;
function ensureCss() {
  if (css || typeof document === 'undefined') return;
  css = true;
  const st = document.createElement('style');
  // zamućenje je najjače uz sam rub i prema sredini nestaje (maska); uz njega blago zatamnjenje
  const mask = (to: string) => `linear-gradient(${to},#000 0%,rgba(0,0,0,.7) 35%,rgba(0,0,0,.25) 70%,transparent 100%)`;
  const side = (id: string, to: string) =>
    `[data-edgeblur="${id}"]{-webkit-mask-image:${mask(to)};mask-image:${mask(to)};background:linear-gradient(${to},rgba(13,7,13,.55),rgba(13,7,13,0))}`;
  // (prozirnost dolazi iz stila elementa – ovdje je samo njezin mekani prijelaz)
  st.textContent =
    '[data-edgeblur]{-webkit-backdrop-filter:blur(5px);backdrop-filter:blur(5px);transition:opacity .45s ease-out}' +
    side('l', 'to right') +
    side('r', 'to left') +
    side('b', 'to top') +
    '@media (prefers-reduced-motion: reduce){[data-edgeblur]{transition:none}}';
  document.head.appendChild(st);
}

/** Nakon koliko piksela odmaka od ruba zamućenje dosegne punu jačinu. */
const RAMP = 64;
/** Jačina zamućenja (0–1) za `dist` piksela sadržaja skrivenog iza ruba – u koracima, da se ne računa za svaki piksel. */
export function edgeLevel(dist: number): number {
  const k = Math.max(0, Math.min(1, dist / RAMP));
  // (mekši početak i kraj nego ravna crta)
  return Math.round(k * k * (3 - 2 * k) * 20) / 20;
}

/** Zamućeni rub (lijevi ili desni) preko niza, jačine `level` (0 = nema ga, 1 = pun). Dodire propušta. */
export function EdgeBlur({ side, level, width = 52 }: { side: 'l' | 'r' | 'b'; level: number; width?: number }) {
  if (WEB) ensureCss();
  // 'b': donji rub okomitog popisa (ispod ima još sadržaja) – `width` je tada visina
  const box = side === 'b' ? { left: 0, right: 0, bottom: 0, height: width } : { top: 0, bottom: 0, width, [side === 'l' ? 'left' : 'right']: 0 };
  return <View pointerEvents="none" {...({ dataSet: { edgeblur: side } } as object)} style={{ position: 'absolute', ...box, zIndex: 3, opacity: level }} />;
}

/** Vodoravni ScrollView sa zamućenim rubovima tamo gdje ima još sadržaja. */
export function EdgeScroll({ children, style, edge, onScroll, onContentSizeChange, ...rest }: Omit<ScrollViewProps, 'horizontal' | 'style'> & { style?: StyleProp<ViewStyle>; /** širina zamućenog ruba */ edge?: number }) {
  const [more, setMore] = useState({ l: 0, r: 0 });
  const m = useRef({ x: 0, cw: 0, vw: 0 });
  const update = () => {
    const { x, cw, vw } = m.current;
    const l = edgeLevel(x);
    const r = vw > 0 ? edgeLevel(cw - vw - x) : 0;
    setMore((q) => (q.l === l && q.r === r ? q : { l, r }));
  };
  return (
    <View
      style={style}
      onLayout={(e) => {
        m.current.vw = e.nativeEvent.layout.width;
        update();
      }}
    >
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={32}
        {...rest}
        onScroll={(e) => {
          m.current.x = e.nativeEvent.contentOffset.x;
          update();
          onScroll?.(e);
        }}
        onContentSizeChange={(w, h) => {
          m.current.cw = w;
          update();
          onContentSizeChange?.(w, h);
        }}
      >
        {children}
      </ScrollView>
      <EdgeBlur side="l" level={more.l} width={edge} />
      <EdgeBlur side="r" level={more.r} width={edge} />
    </View>
  );
}
