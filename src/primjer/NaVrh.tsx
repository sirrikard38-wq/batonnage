// Redak na dnu kategorije u analizi (primjer, nije za main): kad je zadnja podkategorija odgovorena, zdesna se pojavi strelica,
// boca ili druga ideja. Dodir vraća na vrh analize.
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Pressable, View, type ViewInstance } from 'react-native';
import { glideBy } from '../logic/glide';
import { mix } from '../theme';
import { boca, bocaH, boji, clamp, type G, meko, sum } from './crtez';
import { OS, strelica, STRELICA_H } from './grana';
import { type IdejaId, letIdeje, mirna } from './ideje';
import { BOCE, cepSOtvaracem, type Let, letBoce, type Ulaz } from './let';
import { type MalaId, PUKNE } from './mala';
import type { Pukne } from './MalaIkona';
import { listac, mjeri, type Put, putuj, samoPut } from './putovanje';
import { stanje, useStanje } from './stanje';

/** Ulazak zdesna (vlasnik: „animacija od 5s”). */
const ULAZAK = 5;
const MIRNO_MS = 50;

const zlatoOd = (c: string) => (a: number) => boji(c, a);

/** Visina retka (px) za ono što u njemu stoji. */
function visina(dolje: string, boc: string, ideja: string, m: number): number {
  if (dolje === 'strelica') return Math.round((STRELICA_H + 6) * (m > 1 ? 1 + (m - 1) * 0.6 : 1));
  if (dolje === 'boca') {
    const v = BOCE.find((b) => b.id === boc) || BOCE[0];
    const gore = v.otvarac === 'krilati' ? 62 : v.otvarac === 'rucka' ? 50 : v.otvarac === 'konobarski' ? 44 : 18;
    return Math.round((bocaH(v.v) * 6 + gore) * m + 8);
  }
  return Math.round(({ kap: 112, mjehuric: 106, stap: 140, loza: 106, baloni: 112 } as Record<string, number>)[ideja] * m + 8);
}

export function NaVrh({ on, colour, gold }: { on: boolean; colour: string; gold: string }) {
  const st = useStanje();
  const H = visina(st.dolje, st.boca, st.ideja, st.velicina);
  const red = useRef<ViewInstance>(null);
  const platno = useRef<ViewInstance>(null);
  const [ima, setIma] = useState(on);
  if (on && !ima) setIma(true);
  // (ono što je bilo odgovoreno već pri dolasku, odmah je tu; inače ulazi zdesna)
  const [odmah] = useState(on);
  const podaci = useRef({ colour, gold, H, on });
  const pokreni = useRef<() => void>(() => {});
  const ponovi = useRef<(k: number) => void>(() => {});
  useLayoutEffect(() => {
    podaci.current = { colour, gold, H, on };
  });

  useEffect(() => {
    const dom = platno.current as unknown as HTMLElement | null;
    const redak = red.current as unknown as HTMLElement | null;
    if (!ima || !dom || !redak) return;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    const W = 172;
    const cv = document.createElement('canvas');
    Object.assign(cv.style, { position: 'absolute', right: '0px', bottom: '0px', width: `${W}px`, pointerEvents: 'none' });
    dom.appendChild(cv);
    const g = cv.getContext('2d') as G;
    let h = 0;
    const s = { k: odmah ? 1 : 0, brzina: 1, t: 0, prije: 0, odlazi: 0, vjetar: 0, gotovo: false };
    let let_: (Let & { od?: number }) | null = null;
    let put: Put | null = null;
    let sad: Let | null = null;
    let raf = 0;
    let vidi = false;
    let zadnja = 0;
    const pokret = !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const crtaj = () => {
      const q = stanje();
      const { colour: vino, gold: z, H: vis } = podaci.current;
      const zl = zlatoOd(z);
      const m = q.velicina;
      const nh = Math.round(vis + 26);
      if (nh !== h) {
        h = nh;
        cv.width = Math.round(W * dpr);
        cv.height = Math.round(h * dpr);
        cv.style.height = `${h}px`;
      }
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, W, h);
      const dno = h - 4;
      const e = 1 - (1 - s.k) ** 3;
      if (q.dolje === 'strelica') {
        g.save();
        g.translate(W, dno);
        const mm = m > 1 ? 1 + (m - 1) * 0.6 : 1;
        g.scale(mm, mm);
        if (s.odlazi) g.globalAlpha = 1 - s.odlazi;
        strelica(g, q.strelica, s.k, s.t, zl, vino, s.vjetar);
        g.restore();
        return;
      }
      const u = 6 * m;
      const x = W - osOd(m);
      g.save();
      g.translate((1 - e) * (osOd(m) + 60) + s.odlazi * s.odlazi * 150, 0);
      if (q.dolje === 'boca') {
        const v = BOCE.find((b) => b.id === q.boca) || BOCE[0];
        const b = let_ ? let_.boca : { trese: 0, izvucen: 0, cep: !s.gotovo, puna: s.gotovo ? 0.38 : 1, pjena: 0 };
        const t = s.t;
        // (pri ulasku se lagano zaljulja)
        const ljulja = Math.sin(t * 3.1) * 0.05 * (1 - e) + (let_ ? 0 : 0);
        g.translate(x + b.trese * sum(t * 52, 2) * 1.5, dno);
        g.rotate(ljulja + b.trese * sum(t * 44, 1) * 0.045);
        if (b.cep) {
          const H0 = bocaH(v.v) * u;
          g.save();
          g.beginPath();
          g.rect(-90 * m, -H0 - 90 * m, 180 * m, 90 * m + 2);
          g.clip();
          g.translate(sum(t * 60, 5) * b.trese * 0.8, -H0 + 6.3 * u * (0.64 - 0.3 * b.izvucen));
          cepSOtvaracem(g, v, u, vino, t, { okret: 0, krila: 1, zlato: zl });
          g.restore();
        }
        boca(g, { u, vino, puna: b.puna, stil: v.stil, v: v.v, oblik: v.oblik, naglasak: z });
      } else mirna(g, q.ideja, { x, dno, W, u, vino, zlato: zl, t: s.t, let: let_ });
      g.restore();
    };

    const korak = (now: number) => {
      raf = 0;
      if (!cv.isConnected) return;
      const ide = s.k < 1 || s.odlazi > 0 || !!let_;
      // (u mirovanju se samo lagano njiše, pa su dovoljne rjeđe sličice)
      if (ide || now - zadnja >= MIRNO_MS) {
        const dt = s.prije ? Math.min(0.08, Math.max(0, (now - s.prije) / 1000)) : 0;
        s.prije = now;
        zadnja = now;
        s.t += dt;
        if (s.odlazi > 0) {
          s.odlazi = Math.min(1, s.odlazi + dt / 0.6);
          if (s.odlazi >= 1) Object.assign(s, { odlazi: 0, k: 0, brzina: 2, gotovo: false });
        } else if (s.k < 1) s.k = Math.min(1, s.k + (dt * s.brzina) / ULAZAK);
        s.vjetar *= Math.exp(-dt * 3);
        if (!let_) crtaj();
      }
      if (vidi || ide) raf = requestAnimationFrame(korak);
      else s.prije = 0;
    };
    const budi = () => {
      if (!raf) raf = requestAnimationFrame(korak);
    };
    const io = new IntersectionObserver((l) => {
      vidi = l[l.length - 1].isIntersecting;
      // boca koja je odletjela je opet puna čim je se više ne vidi
      if (!vidi && !let_ && s.gotovo) {
        s.gotovo = false;
        s.k = 1;
        crtaj();
      }
      if (vidi) budi();
    });
    io.observe(cv);

    ponovi.current = (k) => {
      put?.stani();
      Object.assign(s, { k, brzina: 1, odlazi: 0, gotovo: false });
      crtaj();
      budi();
    };
    pokreni.current = () => {
      // (dok stranica putuje, dodir ne znači ništa; kad je stala ili stigla, kreće novi put)
      if (put && sad?.putuje()) return;
      put?.stani(true);
      const sc = listac(redak);
      const prsten = redak.closest<HTMLElement>('[data-ring]');
      const stranica = redak.parentElement;
      if (!sc || !prsten || !stranica || sc.scrollTop < 4) return;
      if (!pokret) {
        sc.scrollTop = 0;
        return;
      }
      const q = stanje();
      const S0 = sc.scrollTop;
      const okvir = sc.getBoundingClientRect();
      const uSadrzaju = (y: number) => y - okvir.top + S0;
      const mj = mjeri(stranica);
      const T = Math.max(0.9, mj.T / q.brzina);
      const u = 6 * q.velicina;
      const W2 = sc.clientWidth;
      const dno = uSadrzaju(cv.getBoundingClientRect().bottom) - 4;
      const v = BOCE.find((b) => b.id === q.boca) || BOCE[0];
      const ulaz: Ulaz & { dno: number } = {
        S0,
        T,
        usta: dno - bocaH(v.v) * u,
        crta: uSadrzaju(prsten.getBoundingClientRect().top),
        x: W2 - osOd(q.velicina),
        H: sc.clientHeight,
        W: W2,
        u,
        vino: podaci.current.colour,
        zlato: zlatoOd(podaci.current.gold),
        casa: gornjaCasa(sc, S0),
        dno,
      };
      const male = q.mala === 'sada' || q.kada === 'dodir' ? [] : maleIkone(stranica, uSadrzaju);
      // (dok ispražnjena boca odlazi i dolazi puna, putuje samo stranica)
      const samo = q.dolje === 'strelica' || s.gotovo || s.odlazi > 0 || s.k < 0.35;
      const L: Let & { od?: number } = samo ? samoPut(S0, T) : q.dolje === 'boca' ? letBoce(v, ulaz) : letIdeje(q.ideja as IdejaId, ulaz);
      sad = L;
      if (!samo) {
        let_ = L;
        s.k = 1;
      } else if (q.dolje === 'strelica') s.vjetar = 1;
      window.dispatchEvent(new CustomEvent('bt-navrh', { detail: { ...mj, T, S0 } }));
      // (zatrese se dovoljno prije da čep izleti kad je boca malo iznad sredine zaslona)
      const prag = sc.clientHeight * 0.42 - (S0 / T) * PUKNE[q.mala as MalaId];
      const popuni = (l: Let) => {
        for (const x of male) if (!x.puklo && l.S + prag < x.y) x.puklo = (x.el.__pukni?.(), true);
      };
      put = putuj({
        sc,
        let: L,
        pojas: samo ? -1 : q.dolje === 'ideja' && (q.ideja === 'kap' || q.ideja === 'baloni') ? 0 : W,
        sprijeda: q.sprijeda,
        slicica: (l, now) => {
          // male boce: zatresu se malo prije nego što stranica (i čep) prođe pored njih
          popuni(l);
          if (samo) return;
          const dt = s.prije ? Math.min(0.08, Math.max(0, (now - s.prije) / 1000)) : 0;
          s.prije = now;
          s.t += dt;
          s.vjetar *= Math.exp(-dt * 1.6);
          if (l.S + sc.clientHeight > dno - 260) crtaj();
        },
        kraj: () => {
          put = null;
          let_ = null;
          s.prije = 0;
          if (!samo) {
            s.gotovo = true;
            // (ako se boca i dalje vidi, prazna ode udesno, a dođe puna)
            if (vidi) s.odlazi = 0.001;
            else s.gotovo = false;
          }
          crtaj();
          budi();
        },
      });
    };
    crtaj();
    budi();
    return () => {
      put?.stani();
      cancelAnimationFrame(raf);
      io.disconnect();
      cv.remove();
      cv.width = cv.height = 0;
      pokreni.current = () => {};
      ponovi.current = () => {};
    };
  }, [ima, odmah]);

  // tek odgovorena zadnja podkategorija: redak naraste, a stranica mu se lagano primakne
  const bilo = useRef(on);
  useEffect(() => {
    if (bilo.current === on) return;
    bilo.current = on;
    if (!on) return;
    ponovi.current(0);
    const redak = red.current as unknown as HTMLElement | null;
    const sc = redak && listac(redak);
    if (!redak || !sc) return;
    const id = setTimeout(() => {
      const d = redak.getBoundingClientRect().top + podaci.current.H + 18 - sc.getBoundingClientRect().bottom;
      if (d > 2) glideBy(sc, d);
    }, 360);
    return () => clearTimeout(id);
  }, [on]);
  // drugi primjer ili ponovljen ulazak
  const seq = useRef(st.ulazak);
  useEffect(() => {
    if (seq.current === st.ulazak) return;
    seq.current = st.ulazak;
    if (podaci.current.on) ponovi.current(0);
  }, [st.ulazak]);

  return (
    <View
      ref={red}
      {...({ dataSet: { navrh: on ? '1' : '0' } } as object)}
      style={[
        { alignSelf: 'stretch', marginHorizontal: -14, height: on ? H : 0, marginTop: on ? 0 : -22, opacity: on ? 1 : 0, zIndex: 3 },
        { transitionProperty: 'height, margin-top, opacity', transitionDuration: '620ms', transitionTimingFunction: 'cubic-bezier(.35,0,.2,1)' } as object,
      ]}
      pointerEvents={on ? 'box-none' : 'none'}
    >
      <View ref={platno} pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 0 }} />
      <Pressable
        onPress={() => pokreni.current()}
        disabled={!on}
        accessibilityRole="button"
        accessibilityLabel="Na vrh"
        {...({ dataSet: { navrhgumb: '' } } as object)}
        style={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: 124 }}
      />
    </View>
  );
}

/** Os boce (ili druge ideje): koliko je udaljena od desnog ruba zaslona. */
function osOd(m: number): number {
  return Math.round(26 + 24 * m);
}
void OS;

/** Čaša na vrhu analize, u koordinatama stranice. */
function gornjaCasa(sc: HTMLElement, S0: number): Ulaz['casa'] {
  const v = (window as unknown as { __vino?: () => { surfY: number; rimY: number; rw: number; stage: { S: number; fx: number; fy: number } | null } }).__vino?.();
  const vrh = [...document.querySelectorAll<HTMLElement>('[data-savjet="vrh"]')].find((e) => sc.contains(e));
  if (!v?.stage || !vrh) return null;
  // (platno bijele čaše malo je više od vrha: položaj se računa od njega)
  const r = (vrh.querySelector('canvas') || vrh).getBoundingClientRect();
  const y0 = r.top - sc.getBoundingClientRect().top + S0;
  return { x: r.left - sc.getBoundingClientRect().left + v.stage.fx, rub: y0 + v.stage.fy + v.rimY * v.stage.S, vino: y0 + v.stage.fy + v.surfY * v.stage.S, hw: v.rw * v.stage.S };
}
/** Male boce uz nazive podkategorija na ovoj stranici, odozdo prema gore. */
function maleIkone(stranica: HTMLElement, y: (v: number) => number) {
  return [...stranica.querySelectorAll<Pukne>('[data-mala]')].map((el) => ({ el, y: y(el.getBoundingClientRect().top), puklo: false }));
}
export const prigusi = (c: string) => mix(c, '#12040A', 0.2);
void meko;
void clamp;
