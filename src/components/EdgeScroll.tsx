import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Platform, ScrollView, ScrollViewInstance, ScrollViewProps, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';

// Vodoravni niz koji se lista (predlošci, sortiranje, fotografije, nazivi kategorija): na rubu iza kojeg ima
// još elemenata zamućenje naznači da se može dalje – desno dok ih ima desno, lijevo čim se niz odskrola.
// Zamućenje se ne pali i ne gasi: jača postupno kako se niz odmiče od ruba i stišava se kako mu prilazi. Kad se kartica
// ili stranica pojavi, ono je već tu – ne isključuje se ni dok kartice klize (22. 12.: prije se gasilo za vrijeme
// klizanja pa je na dolasku iskočilo).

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
  // (prozirnost dolazi iz stila elementa – ovdje je samo njezin mekani prijelaz; „instant” = bez prijelaza)
  st.textContent =
    '[data-edgeblur]{-webkit-backdrop-filter:blur(5px);backdrop-filter:blur(5px);transition:opacity .45s ease-out,visibility 0s}' +
    // rub iza kojeg nema ničega preglednik uopće ne računa (skrije se tek kad do kraja izblijedi)
    '[data-edgeblur][data-off]{visibility:hidden;transition:opacity .45s ease-out,visibility 0s linear .45s}' +
    '[data-edgeblur][data-instant]{transition:none}' +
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

/** Jačina ruba izravno na elementu (web), bez ponovnog slaganja – za niz koji se pomiče u svakoj sličici. */
export function paintEdge(el: HTMLElement | null, level: number) {
  if (!el) return;
  el.style.opacity = String(level);
  if (level) el.removeAttribute('data-off');
  else el.setAttribute('data-off', '1');
}

/**
 * Val u obrubu gumba (rub.tsx) viri manje od piksela preko gumba, a niz ga ne smije odrezati: zato je niz sa svake strane
 * za ovoliko (px) veći od svojeg mjesta. Gumbi ostaju gdje jesu, a zamućeni rub mora pokriti i taj dio (`out`).
 */
export const ROOM = 2;

/**
 * Zamućeni rub (lijevi ili desni) preko niza, jačine `level` (0 = nema ga, 1 = pun; undefined = još nije izmjereno).
 * Prva poznata jačina stoji odmah, bez prijelaza (zamućenje je tu prije nego što se niz vidi). Dodire propušta.
 */
export function EdgeBlur({ side, level, width = 52, out = 0, outY = out, instant, elRef }: { side: 'l' | 'r' | 'b'; level: number | undefined; width?: number; /** koliko izlazi preko svojeg mjesta sa strane, i gore i dolje */ out?: number; outY?: number; /** promjena bez prijelaza */ instant?: boolean; /** element ruba (web), za izravnu promjenu jačine – `paintEdge` */ elRef?: (el: HTMLElement | null) => void }) {
  if (WEB) ensureCss();
  const known = level !== undefined;
  const [first, setFirst] = useState(true);
  useEffect(() => {
    if (!known || !first) return;
    const id = setTimeout(() => setFirst(false), 80);
    return () => clearTimeout(id);
  }, [known, first]);
  // 'b': donji rub okomitog popisa (ispod ima još sadržaja) – `width` je tada visina
  const box = side === 'b' ? { left: 0, right: 0, bottom: 0, height: width } : { top: -outY, bottom: -outY, width: width + out, [side === 'l' ? 'left' : 'right']: -out };
  return <View ref={elRef as never} pointerEvents="none" {...({ dataSet: { edgeblur: side, instant: instant || first ? '1' : undefined, off: level ? undefined : '1' } } as object)} style={{ position: 'absolute', ...box, zIndex: 3, opacity: level || 0 }} />;
}

const WIDER = { marginVertical: -ROOM, marginHorizontal: -ROOM };

/**
 * Vodoravni ScrollView sa zamućenim rubovima tamo gdje ima još sadržaja.
 * `home`: kad se promijeni, niz je odmah (bez animacije, i zamućenje bez prijelaza) na početku – npr. dok se
 * kartica ne vidi, da pri povratku sve već stoji na mjestu.
 */
export function EdgeScroll({ children, style, edge, home, onScroll, onContentSizeChange, contentContainerStyle, ...rest }: Omit<ScrollViewProps, 'horizontal' | 'style'> & { style?: StyleProp<ViewStyle>; /** širina zamućenog ruba */ edge?: number; home?: number }) {
  const ref = useRef<ScrollViewInstance>(null);
  // (undefined = širine još nisu poznate)
  const [more, setMore] = useState<{ l?: number; r?: number; instant: boolean }>({ instant: false });
  // (veličine i u stanju: pri vraćanju na početak zamućenje se namjesti već pri crtanju)
  const [size, setSize] = useState({ cw: 0, vw: 0 });
  const own = StyleSheet.flatten(contentContainerStyle);
  const m = useRef({ x: 0, cw: 0, vw: 0 });
  const [seenHome, setSeenHome] = useState(home);
  if (home !== seenHome) {
    setSeenHome(home);
    setMore({ l: 0, r: size.vw > 0 ? edgeLevel(size.cw - size.vw) : 0, instant: true });
  }
  useLayoutEffect(() => {
    if (home === undefined) return;
    m.current.x = 0;
    ref.current?.scrollTo({ x: 0, animated: false });
  }, [home]);
  const update = () => {
    const { x, cw, vw } = m.current;
    if (!(vw > 0 && cw > 0)) return;
    const l = edgeLevel(x);
    const r = edgeLevel(cw - vw - x);
    setMore((q) => (q.l === l && q.r === r ? q : { l, r, instant: false }));
    setSize((s) => (s.cw === cw && s.vw === vw ? s : { cw, vw }));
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
        ref={ref}
        horizontal
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={32}
        {...rest}
        style={WIDER}
        contentContainerStyle={[own, { paddingVertical: ROOM, paddingLeft: ROOM, paddingRight: ROOM + Number(own?.paddingRight ?? 0) }]}
        onScroll={(e) => {
          m.current.x = e.nativeEvent.contentOffset.x;
          update();
          onScroll?.(e);
        }}
        onContentSizeChange={(w, h) => {
          m.current.cw = w - 2 * ROOM;
          update();
          onContentSizeChange?.(w, h);
        }}
      >
        {children}
      </ScrollView>
      <EdgeBlur side="l" level={more.l} width={edge} out={ROOM} instant={more.instant} />
      <EdgeBlur side="r" level={more.r} width={edge} out={ROOM} instant={more.instant} />
    </View>
  );
}
