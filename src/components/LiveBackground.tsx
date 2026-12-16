// Žive pozadine kartica (web), crtane na platnu iza sadržaja:
//  · Analiza – tamna vinska etiketa sa živom zlatnom lozom koja se izmiče slovima (bg/etiketa.ts);
//  · Traži – pri svakom otvaranju jedna od 13 tema s čašama i vinom, nasumično (bg/trazi.ts);
//  · Podrum – dugačak podrum s bačvama kroz koji se putuje naginjanjem lijevo-desno (bg/podrum.ts).
// Slova na pozadini dobiju tamni mekani obrub, pa se dobro čitaju, a pozadina ostaje jasna.
// Kad kartica nije odabrana ili je preglednik u pozadini, crtanje stane; uz „smanji pokrete” slika miruje.
import { useIsFocused } from 'expo-router';
import React, { useEffect, useRef } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { armTiltPrompt, readRoll, readTilt, startTilt, tiltNeedsPermission } from '../logic/tilt';
import { useApp } from '../store';
import { traziScene } from './bg/trazi';
import { RGB, Scene, TextBox } from './bg/common';
import { etiketa } from './bg/etiketa';
import { podrum } from './bg/podrum';

export type BgKind = 'etiketa' | 'podrum' | 'case';

// tamni mekani obrub (i blaga tamna sjena oko) svih slova na pozadini, osim na punim zlatnim gumbima i odabranim odgovorima
let haloCss = false;
function ensureHalo() {
  if (haloCss || typeof document === 'undefined') return;
  haloCss = true;
  const st = document.createElement('style');
  st.textContent =
    '[data-halo] [dir="auto"]:not([data-solid] *){text-shadow:0 1px 2px rgba(6,1,4,.95),0 0 8px rgba(6,1,4,.85),0 0 18px rgba(6,1,4,.6)}';
  document.head.appendChild(st);
}

/** Gdje je tekst na zaslonu (pravokutnici redaka), osvježeno najviše ~12 puta u sekundi i pri pomicanju. */
function textProbe(host: HTMLElement) {
  const root = host.parentElement || host;
  let boxes: TextBox[] = [];
  let at = -1e9;
  let dirty = true;
  // koliko je sadržaj odskrolan (najveći pomični dio kartice) – loza na to lagano reagira
  let scrolled = 0;
  const onScroll = (e: Event) => {
    dirty = true;
    const t = e.target as HTMLElement | null;
    if (t && typeof t.scrollTop === 'number' && t.clientHeight > base0() * 0.5 && t.scrollHeight > t.clientHeight + 20) scrolled = t.scrollTop;
  };
  const base0 = () => host.clientHeight || 1;
  root.addEventListener('scroll', onScroll, { capture: true, passive: true });
  const range = document.createRange();
  const read = () => {
    const now = performance.now();
    if (now - at < (dirty ? 90 : 600)) return boxes;
    at = now;
    dirty = false;
    const base = host.getBoundingClientRect();
    const out: TextBox[] = [];
    // dijelovi stranice izvan zaslona (npr. ostatak dugog popisa) preskaču se cijeli
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
      acceptNode(n) {
        if (n.nodeType === 3) return n.nodeValue && n.nodeValue.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP;
        const el = n as Element;
        // skriveni dijelovi (npr. popis vina dok je otvorena analiza) nisu na ekranu
        if (el.tagName === 'CANVAS' || el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.getAttribute('aria-hidden') === 'true') return NodeFilter.FILTER_REJECT;
        const q = el.getBoundingClientRect();
        if (q.bottom < base.top || q.top > base.bottom || q.right < base.left || q.left > base.right) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_SKIP;
      },
    });
    for (let n = walker.nextNode(); n && out.length < 500; n = walker.nextNode()) {
      range.selectNodeContents(n);
      const rs = range.getClientRects();
      for (let i = 0; i < rs.length; i++) {
        const q = rs[i];
        if (q.width < 1 || q.bottom < base.top || q.top > base.bottom) continue;
        out.push({ l: q.left - base.left, t: q.top - base.top, r: q.right - base.left, b: q.bottom - base.top });
      }
    }
    boxes = out;
    return boxes;
  };
  return { read, scroll: () => scrolled, stop: () => root.removeEventListener('scroll', onScroll, { capture: true }) };
}

/** Pozadina iza sadržaja kartice; `colour` je boja vina (za etiketu), `top` visina statusne trake (za stalak s čašama). */
export function LiveBackground({ kind, colour = [139, 35, 67], top = 0 }: { kind: BgKind; colour?: RGB; top?: number }) {
  const host = useRef<React.ComponentRef<typeof View>>(null);
  const focused = useIsFocused();
  const setTiltPref = useApp((s) => s.setTiltPref);
  const col = useRef<RGB>(colour);
  const live = useRef(focused);
  useEffect(() => {
    col.current = colour;
    live.current = focused;
  });

  // nagib je uvijek uključen: bez pitanja gdje se smije; iPhone pita na prvi dodir, a dopuštenje se pamti
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    if (!tiltNeedsPermission()) startTilt();
    else armTiltPrompt((ok) => setTiltPref(ok));
  }, [setTiltPref]);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const el = host.current as unknown as HTMLElement | null;
    if (!el) return;
    ensureHalo();
    el.parentElement?.setAttribute('data-halo', '');
    const cv = document.createElement('canvas');
    cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block';
    cv.setAttribute('aria-hidden', 'true');
    el.appendChild(cv);
    const g = cv.getContext('2d');
    if (!g) return;
    const probe = kind === 'etiketa' ? textProbe(el) : null;
    const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let scene: Scene | null = null;
    let w = 0;
    let h = 0;
    const size = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width < 2 || rect.height < 2) return;
      if (Math.abs(rect.width - w) < 1 && Math.abs(rect.height - h) < 1 && scene) return;
      w = rect.width;
      h = rect.height;
      // pozadine su mekane: dovoljna je manja razlučivost (čaše malo oštrije zbog tankih rubova)
      const dpr = Math.min(kind === 'case' ? 1.5 : 1, window.devicePixelRatio || 1);
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      scene = kind === 'etiketa' ? etiketa(w, h, dpr, col, () => (probe ? probe.read() : []), () => (probe ? probe.scroll() : 0)) : kind === 'case' ? traziScene(w, h, dpr, top) : podrum(w, h);
      if (still) scene.draw(g, w, h, 6, 0, 6);
    };
    const ro = new ResizeObserver(size);
    ro.observe(el);
    size();
    const stop = () => {
      ro.disconnect();
      probe?.stop();
      cv.remove();
      el.parentElement?.removeAttribute('data-halo');
    };
    if (still) return stop;
    let id = 0;
    let drawn = 0;
    const frame = (now: number) => {
      id = requestAnimationFrame(frame);
      // Podrum se vozi okretanjem mobitela kao volana; ostale pozadine prate nagib lijevo-desno
      const tilt = kind === 'podrum' ? readRoll() : readTilt();
      // ~25 sličica u sekundi (etiketa ~20) je dovoljno za mirnu pozadinu i štedi bateriju
      if (!scene || !live.current || document.hidden || now - drawn < (kind === 'etiketa' ? 49 : 39)) return;
      const step = drawn ? Math.min(0.1, (now - drawn) / 1000) : 0.016;
      drawn = now;
      scene.draw(g, w, h, now / 1000, tilt, step);
    };
    id = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(id);
      stop();
    };
  }, [kind, top]);

  return <View ref={host} pointerEvents="none" style={StyleSheet.absoluteFill} />;
}
