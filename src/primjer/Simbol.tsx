// Primjer „Simbol akademije” (nije za main): veliki simbol s brojem sekundi u Podrumu (umjesto gumba „Vinska akademija”) i
// mali, bez broja, uz opis podkategorije (umjesto „Više →”).
import { useIsFocused } from 'expo-router';
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Pressable, useWindowDimensions, View, type ViewInstance, type ViewStyle } from 'react-native';
import { fadeIn, still } from '../components/PenCross';
import { useFontsTick, useGold } from '../components/ui';
import { mark } from '../data/savjeti';
import { openPage } from '../logic/nav';
import { useApp } from '../store';
import { useK } from '../textScale';
import { C, MAX_W } from '../theme';
import { SIMBOLI, V, type Boje, type G } from './simboli';
import { useStanje } from './stanje';

const VINO = '#7E2036';
/** Piksela po jedinici crteža (simbol je visok 108 px). */
const PX = 1.08;
const RUB = 5;
const nadji = (id: string) => SIMBOLI.find((s) => s.id === id) || SIMBOLI[0];
const znamenaka = (v: number) => String(Math.round(v)).length;
const meko = (x: number) => x * x * (3 - 2 * x);

function useBoje(): Boje {
  const zlato = useGold();
  return useMemo(() => ({ zlato, vino: VINO, tlo: C.bg, slova: C.text }), [zlato]);
}

/** Kad se odabere drugi simbol, stari se ugasi dok se novi pali. */
function Preljev({ id, w, h, left, children }: { id: string; w: number; h: number; left: number; children: (id: string) => React.ReactNode }) {
  const [slojevi, setSlojevi] = useState([{ id, van: false }]);
  if (slojevi[slojevi.length - 1].id !== id) setSlojevi([...slojevi.filter((x) => x.id !== id).map((x) => ({ ...x, van: true })), { id, van: false }]);
  useEffect(() => {
    if (!slojevi.some((x) => x.van)) return;
    const t = setTimeout(() => setSlojevi((q) => q.filter((x) => !x.van)), 340);
    return () => clearTimeout(t);
  }, [slojevi]);
  return slojevi.map((x) => (
    <View key={x.id} ref={slojevi.length > 1 && !x.van ? fadeIn : null} pointerEvents="none" style={[{ position: 'absolute', left, top: 0, width: w, height: h, opacity: x.van ? 0 : 1 }, { transitionProperty: 'opacity', transitionDuration: '0.3s' } as ViewStyle]}>
      {children(x.id)}
    </View>
  ));
}

/** Platno velikog simbola: broj glatko dobroji do nove vrijednosti, a simbol se putem širi (ili skupi). */
function Platno({ id, sekunde, b, k, w }: { id: string; sekunde: number; b: Boje; k: number; w: number }) {
  const box = useRef<ViewInstance>(null);
  const fonts = useFontsTick();
  const zadnje = useRef({ id, sekunde, b, k, w });
  const api = useRef<{ kreni: () => void; crtaj: () => void } | null>(null);
  useLayoutEffect(() => {
    const novo = zadnje.current.sekunde !== sekunde;
    zadnje.current = { id, sekunde, b, k, w };
    if (novo) api.current?.kreni();
    else api.current?.crtaj();
  }, [id, sekunde, b, k, w, fonts]);
  useEffect(() => {
    const dom = box.current as unknown as HTMLElement | null;
    if (!dom) return;
    const cv = document.createElement('canvas');
    Object.assign(cv.style, { position: 'absolute', left: `${-RUB}px`, top: `${-RUB}px`, pointerEvents: 'none' });
    dom.appendChild(cv);
    const g = cv.getContext('2d') as G;
    // v = broj koji se vidi, n = za koliko je znamenki simbol širok
    const s = { v: zadnje.current.sekunde, od: 0, do: 0, t: 1, T: 1, n: znamenaka(zadnje.current.sekunde), prije: 0, raf: 0 };
    const crtaj = () => {
      const z = zadnje.current;
      const dpr = Math.min(3, window.devicePixelRatio || 1);
      const W = z.w + 2 * RUB, H = V * z.k + 2 * RUB;
      if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) {
        cv.width = Math.round(W * dpr);
        cv.height = Math.round(H * dpr);
        Object.assign(cv.style, { width: `${W}px`, height: `${H}px` });
      }
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, W, H);
      g.translate(W / 2, RUB);
      g.scale(z.k, z.k);
      // (dok se skuplja, znamenka koje više nema još je jedinica: 100 → 99)
      const n = Math.floor(s.n) + meko(s.n - Math.floor(s.n));
      nadji(z.id).crtaj({ g, n, cifre: String(Math.round(s.v)).padStart(Math.ceil(n - 0.001), '1'), b: z.b });
    };
    const korak = (now: number) => {
      s.raf = 0;
      const dt = s.prije ? Math.min(0.05, Math.max(0, (now - s.prije) / 1000)) : 0;
      s.prije = now;
      s.t = Math.min(1, s.t + dt / s.T);
      const q = meko(s.t);
      s.v = s.t >= 1 ? s.do : Math.exp(Math.log(s.od + 1) * (1 - q) + Math.log(s.do + 1) * q) - 1;
      const cilj = znamenaka(s.v);
      s.n = s.n < cilj ? Math.min(cilj, s.n + dt / 0.42) : Math.max(cilj, s.n - dt / 0.42);
      crtaj();
      if ((s.t < 1 || s.n !== cilj) && cv.isConnected) s.raf = requestAnimationFrame(korak);
      else s.prije = 0;
    };
    const kreni = () => {
      const cilj = zadnje.current.sekunde;
      Object.assign(s, { od: s.v, do: cilj, t: still() ? 1 : 0, T: Math.min(2.6, 0.9 + 0.4 * Math.abs(znamenaka(cilj) - znamenaka(s.v))) });
      if (still()) s.n = znamenaka(cilj);
      if (!s.raf) s.raf = requestAnimationFrame(korak);
    };
    api.current = { kreni, crtaj };
    crtaj();
    return () => {
      cancelAnimationFrame(s.raf);
      api.current = null;
      cv.remove();
    };
  }, []);
  return <View ref={box} style={{ width: w, height: V * k }} />;
}

/** Simbol akademije u Podrumu: dodir otvara akademiju, a broj kaže koliko je sekundi u njoj provedeno. */
export function VelikiSimbol({ naziv }: { naziv: string }) {
  const { simbol } = useStanje();
  const b = useBoje();
  const K = useK();
  const prostor = Math.min(useWindowDimensions().width, MAX_W) - 32;
  const sad = useApp((s) => Math.floor(s.studySeconds || 0));
  // dok se Podrum ne vidi, broj stoji; kad se korisnik vrati, dobroji do novog
  const vidi = useIsFocused();
  const [sekunde, setSekunde] = useState(sad);
  useEffect(() => {
    if (!vidi || sad === sekunde) return;
    const t = setTimeout(() => setSekunde(sad), 320);
    return () => clearTimeout(t);
  }, [vidi, sad, sekunde]);
  const n = znamenaka(sekunde);
  const k = Math.min(PX * K, prostor / nadji(simbol).sirina(Math.max(n, 6)));
  const w = Math.ceil(nadji(simbol).sirina(n) * k);
  const [dolje, setDolje] = useState(false);
  return (
    <View style={{ height: V * PX * K, justifyContent: 'center' }}>
      <Pressable
        onPress={() => openPage('/skola')}
        onPressIn={() => setDolje(true)}
        onPressOut={() => setDolje(false)}
        accessibilityRole="button"
        accessibilityLabel={`${naziv}: ${sad} s`}
        {...mark('akademija', { dataSet: { simbol: 'veliki' } })}
        style={[{ alignSelf: 'center', width: w, height: V * k, transform: [{ scale: dolje ? 0.965 : 1 }] }, { transitionProperty: 'transform', transitionDuration: '0.14s', transitionTimingFunction: 'ease' } as ViewStyle]}
      >
        <Preljev id={simbol} w={prostor} h={V * k} left={(w - prostor) / 2}>
          {(id) => <Platno id={id} sekunde={sekunde} b={b} k={Math.min(PX * K, prostor / nadji(id).sirina(Math.max(n, 6)))} w={prostor} />}
        </Preljev>
      </Pressable>
    </View>
  );
}

function MaloPlatno({ id, b, v }: { id: string; b: Boje; v: number }) {
  const box = useRef<ViewInstance>(null);
  useLayoutEffect(() => {
    const dom = box.current as unknown as HTMLElement | null;
    if (!dom) return;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    const S = v + 4;
    const cv = document.createElement('canvas');
    cv.width = cv.height = Math.round(S * dpr);
    Object.assign(cv.style, { position: 'absolute', left: '-2px', top: '-2px', width: `${S}px`, height: `${S}px`, pointerEvents: 'none' });
    const g = cv.getContext('2d') as G;
    g.scale(dpr, dpr);
    g.translate(S / 2, S / 2);
    g.scale(v / 32, v / 32);
    nadji(id).mali(g, b);
    dom.appendChild(cv);
    return () => cv.remove();
  }, [id, b, v]);
  return <View ref={box} style={{ width: v, height: v }} />;
}

/** Isti simbol, malen i bez broja: uz opis podkategorije vodi na njezin odlomak u akademiji. */
export function MaliSimbol() {
  const { simbol } = useStanje();
  const b = useBoje();
  const v = Math.round(34 * Math.min(1.2, useK()));
  return (
    <View {...({ dataSet: { simbol: 'mali' } } as object)} style={{ width: v, height: v }}>
      <Preljev id={simbol} w={v} h={v} left={0}>
        {(id) => <MaloPlatno id={id} b={b} v={v} />}
      </Preljev>
    </View>
  );
}
