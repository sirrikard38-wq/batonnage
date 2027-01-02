// Mala ikona uz naziv podkategorije u primjerima (nije za main): isto mjesto i veličina kao ikona u aplikaciji.
import React, { useEffect, useLayoutEffect, useRef } from 'react';
import { View, type ViewInstance } from 'react-native';
import { clamp, meko, type G } from './crtez';
import { crtajMalu, type MalaId, PUKNE } from './mala';
import { stanje } from './stanje';

// platno je veće od ikone (čep izleti iznad nje i preko naziva)
const LIJEVO = 62;
const DESNO = 34;
const GORE = 62;
const DOLJE = 8;
const SIR = 30;
const VIS = 31;
const K = VIS / 34;
const dalje = (v: number, cilj: number, dt: number, traje: number) => (v < cilj ? Math.min(cilj, v + dt / traje) : Math.max(cilj, v - dt / traje));

/** Na elementu ikone: `pukni` je poziva dok stranica putuje pored nje. */
export type Pukne = HTMLElement & { __pukni?: () => void };

export function MalaIkona({ id, stage, ink, vino }: { id: MalaId; stage: number; ink: string; vino: string }) {
  const box = useRef<ViewInstance>(null);
  const zadnje = useRef({ id, stage, ink, vino });
  const api = useRef<{ promjena: (od: number, na: number) => void; budi: () => void } | null>(null);
  useLayoutEffect(() => {
    const prije = zadnje.current;
    zadnje.current = { id, stage, ink, vino };
    if (prije.stage !== stage) api.current?.promjena(prije.stage, stage);
    api.current?.budi();
  }, [id, stage, ink, vino]);
  useEffect(() => {
    const dom = box.current as unknown as Pukne | null;
    if (!dom) return;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    const cv = document.createElement('canvas');
    const W = LIJEVO + SIR + DESNO;
    const H = GORE + VIS + DOLJE;
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
    Object.assign(cv.style, { position: 'absolute', left: `${-LIJEVO}px`, top: `${-GORE}px`, width: `${W}px`, height: `${H}px`, pointerEvents: 'none' });
    dom.appendChild(cv);
    const g = cv.getContext('2d') as G;
    const s = { t: -1, toci: 0, pun: 0, prev: 0, cep: 1, prolaz: false, sad: 0 };
    const poc = zadnje.current.stage;
    // (otvoren opis pri slaganju: stanje kakvo bi bilo nakon animacije)
    if (poc === 1) Object.assign(s, { t: 9, toci: 1, pun: 1, cep: 0 });
    if (poc === 2) s.pun = 1;
    if (poc === 3) s.prev = 1;
    let raf = 0;
    let prije = 0;
    const korak = (now: number) => {
      raf = 0;
      const z = zadnje.current;
      const dt = prije ? Math.min(0.05, Math.max(0, (now - prije) / 1000)) : 0;
      prije = now;
      s.sad += dt;
      const tp = PUKNE[z.id];
      if (s.t >= 0) {
        const bilo = s.t;
        s.t += dt;
        if (bilo < tp && s.t >= tp) s.cep = 0;
      }
      const otvoreno = z.stage === 1 && s.t > tp + (z.id === 'vodoskok' ? 0.05 : 0.3);
      s.toci = dalje(s.toci, otvoreno ? 1 : 0, dt, 0.6);
      s.pun = dalje(s.pun, (otvoreno && s.toci > 0.3) || z.stage === 2 ? 1 : 0, dt, 1.3);
      s.prev = dalje(s.prev, z.stage === 3 ? 1 : 0, dt, 0.7);
      // čep se vrati u grlo kad se opis zatvori; kad je boca pukla u prolazu, tek kad je se više ne vidi
      const natrag = s.prolaz ? s.t > 2.4 : z.stage !== 1 && s.t > tp + 0.5 && s.toci < 0.25;
      if (natrag) s.cep = dalje(s.cep, 1, dt, 0.42);
      if (s.cep >= 1 && s.t > tp) {
        s.t = -1;
        s.prolaz = false;
      }
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, W, H);
      g.translate(LIJEVO + (SIR - 30 * K) / 2 + 3 * K, GORE + 10.5 * K);
      g.scale(K, K);
      crtajMalu(g, z.id, { ...s, toci: meko(s.toci), prev: meko(s.prev), pun: clamp(s.pun), ink: z.ink, vino: z.vino });
      const miruje = s.t < 0 && s.toci <= 0 && (s.pun <= 0 || s.pun >= 1) && (s.prev <= 0 || s.prev >= 1);
      if (!miruje && cv.isConnected) raf = requestAnimationFrame(korak);
      else prije = 0;
    };
    const budi = () => {
      if (!raf) raf = requestAnimationFrame(korak);
    };
    const pucaj = (prolaz: boolean) => {
      Object.assign(s, { t: 0, cep: 1, prolaz });
      budi();
    };
    api.current = {
      promjena: (_od, na) => {
        if (na !== 1) return;
        if (stanje().kada === 'let') {
          // (puca samo u prolazu: na dodir se boca odmah nagne, kao sada)
          s.t = PUKNE[zadnje.current.id] + 0.6;
          s.cep = 0;
        } else pucaj(false);
      },
      budi,
    };
    dom.__pukni = () => {
      if (s.t < 0 && zadnje.current.stage !== 1) pucaj(true);
    };
    budi();
    return () => {
      cancelAnimationFrame(raf);
      cv.remove();
      cv.width = cv.height = 0;
      delete dom.__pukni;
      api.current = null;
    };
  }, []);
  return <View ref={box} {...({ dataSet: { mala: id } } as object)} style={{ width: SIR, height: VIS }} />;
}
