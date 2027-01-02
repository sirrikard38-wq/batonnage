// Žive pozadine kartica (web), crtane na platnu iza sadržaja:
//  · Analiza – tamna vinska etiketa sa živom zlatnom lozom koja se izmiče slovima (bg/etiketa.ts);
//  · Traži – velika čaša s vinom koje se preljeva s nagibom; oblik, vino i dodatak nasumično (bg/trazi.ts);
//  · Podrum – dugačak podrum s bačvama kroz koji se putuje naginjanjem lijevo-desno (bg/podrum.ts);
//  · otvoreno vino (stranica vina, analiza) – čaša baš tog vina kako ga opisuje analiza (bg/vino.ts).
// Slova na pozadini dobiju tamni mekani obrub, pa se dobro čitaju, a pozadina ostaje jasna.
// Kad kartica nije odabrana ili je preglednik u pozadini, crtanje stane; uz „smanji kretanje” slika miruje i
// iscrta se samo kad se promijeni ono što prati (vino: listanje, kategorija, izgled vina; loza: ono iza čega ne smije proći).
import { useIsFocused } from 'expo-router';
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { readRoll, readTilt, startTilt } from '../logic/tilt';
import { useApp } from '../store';
import { traziScene } from './bg/trazi';
import { bgState } from './bgState';
import { animIn, clearAnim, nativeBackAnim, setTop } from './pageAnim';
import { pushBackLayer } from './edgeBack';
import { appBack } from '../logic/nav';
import { FAST, onFrames, SLOW } from './frameClock';
import { RGB, Scene, setBgAccent, TextBox } from './bg/common';
import { accentColour } from '../theme';
import { etiketa, Room } from './bg/etiketa';
import { podrum } from './bg/podrum';
import { glassKindOf, vinoScene } from './bg/vino';
import type { Stage } from '../logic/stage';
import type { WineLook } from '../logic/wineLook';
import { lookFromAnswers } from '../logic/wineLook';

export type BgKind = 'etiketa' | 'podrum' | 'case' | 'vino';

// Tamni mekani obrub svih slova na pozadini, osim na punim zlatnim gumbima i odabranim odgovorima: tanka sjena tik uz
// slovo i jedna meka oko njega. (Prije su bile tri; najšira je sama utrostručavala crtanje teksta pri skrolanju, a
// na zatamnjenim pozadinama gotovo se nije vidjela.)
let haloCss = false;
function ensureHalo() {
  if (haloCss || typeof document === 'undefined') return;
  haloCss = true;
  const st = document.createElement('style');
  st.textContent =
    '[data-halo] [dir="auto"]:not([data-solid] *){text-shadow:0 1px 2px rgba(6,1,4,.95),0 0 12px rgba(6,1,4,.9)}';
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
  // Dok se lista, položaji se NE mjere (mjerenje usred listanja tjera preglednik da sve preračuna i listanje
  // trza): izmjereni pravokutnici samo se pomaknu za odmak od mjerenja. Mjeri se kad listanje stane.
  let measuredAt = 0;
  let lastScrollAt = -1e9;
  let shifted: TextBox[] = [];
  let shiftedBy = 0;
  const onScroll = (e: Event) => {
    dirty = true;
    const t = e.target as HTMLElement | null;
    if (t && typeof t.scrollTop === 'number' && t.clientHeight > base0() * 0.5 && t.scrollHeight > t.clientHeight + 20) {
      scrolled = t.scrollTop;
      lastScrollAt = performance.now();
    }
  };
  const base0 = () => host.clientHeight || 1;
  root.addEventListener('scroll', onScroll, { capture: true, passive: true });
  // Ono iza čega loza ne smije proći (`data-smeta`: čaše, naslov „Nastavi analizu” i započete analize; vrijednost je
  // dio širine koji je stvarno zauzet, u sredini): mjesto u rasporedu, bez plutanja, klizanja i skrolanja. Popis je novi samo kad
  // se nešto stvarno pomaknulo.
  let held: TextBox[] = [];
  const hold = () => {
    const out = [...root.querySelectorAll<HTMLElement>('[data-smeta]')].filter((el) => el.offsetWidth > 0).map((el) => {
      let l = 0;
      let t = 0;
      for (let p: HTMLElement | null = el; p && p !== root; p = p.offsetParent as HTMLElement | null) {
        l += p.offsetLeft;
        t += p.offsetTop;
      }
      const side = (el.offsetWidth * (1 - Number(el.dataset.smeta))) / 2;
      return { l: l + side, t, r: l + el.offsetWidth - side, b: t + el.offsetHeight };
    });
    if (out.length !== held.length || out.some((b, i) => Math.abs(b.l - held[i].l) + Math.abs(b.t - held[i].t) + Math.abs(b.r - held[i].r) + Math.abs(b.b - held[i].b) > 3)) held = out;
  };
  const range = document.createRange();
  const read = () => {
    const now = performance.now();
    if (now - lastScrollAt < 220 || now - at < (dirty ? 140 : 2500)) {
      const dy = scrolled - measuredAt;
      if (!dy) return boxes;
      if (dy !== shiftedBy) {
        shiftedBy = dy;
        shifted = boxes.map((b) => ({ l: b.l, r: b.r, t: b.t - dy, b: b.b - dy }));
      }
      return shifted;
    }
    at = now;
    dirty = false;
    hold();
    measuredAt = scrolled;
    shiftedBy = 0;
    const base = host.getBoundingClientRect();
    const out: TextBox[] = [];
    // dijelovi stranice izvan zaslona (npr. ostatak dugog popisa) preskaču se cijeli
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
      acceptNode(n) {
        if (n.nodeType === 3) return n.nodeValue && n.nodeValue.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP;
        const el = n as Element;
        if (el.tagName === 'CANVAS' || el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') return NodeFilter.FILTER_REJECT;
        // skriveni dijelovi (npr. proziran popis vina dok je otvorena analiza) nisu na ekranu; ukrasni natpisi koje
        // čitač zaslona preskače (stakleni naslov, ostatak naslova uz gravirano slovo) se vide – loza se i njima izmiče
        if (el.getAttribute('aria-hidden') === 'true') {
          const cs = getComputedStyle(el);
          if (cs.visibility === 'hidden' || cs.display === 'none' || parseFloat(cs.opacity) < 0.05) return NodeFilter.FILTER_REJECT;
        }
        const q = el.getBoundingClientRect();
        if (q.bottom < base.top || q.top > base.bottom || q.right < base.left || q.left > base.right) return NodeFilter.FILTER_REJECT;
        // crtež koji je natpis (gravirano prvo slovo): cijeli njegov okvir
        if (el.getAttribute('data-textbox')) {
          out.push({ l: q.left - base.left, t: q.top - base.top, r: q.right - base.left, b: q.bottom - base.top });
          return NodeFilter.FILTER_REJECT;
        }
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
  const solids = (fresh = false) => {
    if (fresh) hold();
    return held;
  };
  return { read, solids, scroll: () => scrolled, stop: () => root.removeEventListener('scroll', onScroll, { capture: true }) };
}

/** Pozadina iza sadržaja kartice; `colour` je boja vina (za etiketu), `top` visina statusne trake (za stalak s čašama). */
/** Koliko se koja pozadina zatamni, da se tekst preko nje čita (0 = nimalo). */
// (Traži: 21. 12. 20 % pa još 15 %, a 30. 12. još 30 % tamnije – vidi se 0,68 × 0,8 × 0,85 × 0,7 ≈ 0,32 pozadine)
const DIM: Record<BgKind, number> = { etiketa: 0.24, podrum: 0.26, case: 0.678, vino: 0.12 };
const NO_LOOK: WineLook = lookFromAnswers('crno', {});

export type BgHandle = { restart: () => void };
type BgProps = {
  kind: BgKind;
  colour?: RGB;
  top?: number;
  /** jače zatamnjenje (npr. ispod otvorene stranice) */
  dim?: number;
  /** izgled vina za pozadinu „vino” */
  look?: WineLook;
  /** vrh otvorenog vina: čaša stoji iza njega („Suton”) */
  stage?: Stage;
  /** potpuno prekrivena drugom pozadinom: ne crta se */
  idle?: boolean;
  /** etiketa: prazno mjesto ispod čaša (`top` px od vrha) koje popune dodatne grane; null = nema ga */
  roomTop?: number | null;
  /** za pokretanje ispočetka (loza ponovno raste) */
  handleRef?: React.RefObject<BgHandle | null>;
};
export function LiveBackground({ kind, colour = [139, 35, 67], top = 0, dim, look, stage, idle = false, roomTop = null, handleRef }: BgProps) {
  const host = useRef<React.ComponentRef<typeof View>>(null);
  const focused = useIsFocused();
  const col = useRef<RGB>(colour);
  const lookRef = useRef<WineLook>(look || NO_LOOK);
  const stageRef = useRef<Stage | undefined>(stage);
  const live = useRef(focused && !idle);
  const roomRef: Room = useRef<{ top: number } | null>(roomTop === null ? null : { top: roomTop });
  // (layout efekt: prije nego što se scena prvi put složi)
  useLayoutEffect(() => {
    col.current = colour;
    if (look) lookRef.current = look;
    stageRef.current = stage;
    live.current = focused && !idle;
    roomRef.current = roomTop === null ? null : { top: roomTop };
  });
  // vrsta vina (i odabrana čaša) određuje oblik čaše: novi oblik = nova scena
  const vinoType = look ? glassKindOf(look) : undefined;

  // nagib prati postavku „Pristup pokretu”: dok je uključena, senzori se slušaju (iPhoneovo dopuštenje traži se
  // u prozoru nakon naslova); dok je isključena, pozadine ne prate mobitel
  const motionOn = useApp((s) => s.tiltPref !== false);
  // boja teme: zlatni detalji pozadina (okvir etikete, crta čaše) crtaju se u njoj; pri promjeni se pozadina složi iznova
  // (podrum u njoj nema ništa, pa se zbog nje ne slaže iznova – boja se bira baš u njemu, i slika ne smije skočiti)
  const accent = useApp((s) => (kind === 'podrum' ? '' : accentColour(s.accent, s.accentHue)));
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    if (motionOn) startTilt();
  }, [motionOn]);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const el = host.current as unknown as HTMLElement | null;
    if (!el) return;
    if (accent) setBgAccent(accent);
    // tamni obrub slova samo na karticama (na zatamnjenim stranicama nije potreban i slova bi bila mutna)
    const halo = dim === undefined;
    if (halo) {
      ensureHalo();
      el.parentElement?.setAttribute('data-halo', '');
    }
    const cv = document.createElement('canvas');
    cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block';
    cv.setAttribute('aria-hidden', 'true');
    el.appendChild(cv);
    const g = cv.getContext('2d');
    if (!g) return;
    const probe = kind === 'etiketa' ? textProbe(el) : null;
    const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const shade = `rgba(8,4,6,${dim ?? DIM[kind]})`;
    let scene: Scene | null = null;
    let drawn = 0;
    /** Jedna sličica: scena, pa zatamnjenje preko nje. */
    const paint = (now: number, tilt: number, step: number) => {
      if (!scene) return;
      scene.draw(g, w, h, now / 1000, tilt, step);
      g.fillStyle = shade;
      g.fillRect(0, 0, w, h);
      scene.post?.(g);
      // za mjerenje glatkoće (samo kad ga test uključi)
      const stats = (window as unknown as { __bgStats?: Record<string, number> }).__bgStats;
      if (stats) stats[kind] = (stats[kind] || 0) + 1;
    };
    let w = 0;
    let h = 0;
    const size = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width < 2 || rect.height < 2) return;
      if (Math.abs(rect.width - w) < 1 && Math.abs(rect.height - h) < 1 && scene) return;
      w = rect.width;
      h = rect.height;
      // pozadine su mekane: dovoljna je manja razlučivost (čaše malo oštrije zbog tankih rubova)
      const dpr = Math.min(kind === 'case' || kind === 'vino' ? 1.5 : 1, window.devicePixelRatio || 1);
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      scene = kind === 'etiketa' ? etiketa(w, h, dpr, col, () => (probe ? probe.read() : []), () => (probe ? probe.scroll() : 0), roomRef, (fresh) => (probe ? probe.solids(fresh) : [])) : kind === 'case' ? traziScene(w, h, dpr, dim !== undefined) : kind === 'vino' ? vinoScene(w, h, lookRef, stageRef, rect.top, dim ?? DIM[kind], still) : podrum(w, h);
      // odmah prva sličica: pozadina je spremna i prije nego što se kartica prvi put pokaže
      // (korak 0 = priprema: scena se pokaže, a ništa se ne pokreće – npr. čaša nacrtana crtom čeka dolazak)
      if (still) paint(6000, 0, 6);
      else {
        const now = performance.now();
        paint(now, kind === 'podrum' ? readRoll() : readTilt(), 0);
        drawn = now;
      }
    };
    const ro = new ResizeObserver(size);
    ro.observe(el);
    size();
    if (handleRef)
      handleRef.current = {
        restart: () => {
          scene?.restart?.();
          if (still) paint(6000, 0, 6);
        },
      };
    const stop = () => {
      if (handleRef) handleRef.current = null;
      ro.disconnect();
      probe?.stop();
      cv.remove();
      if (halo) el.parentElement?.removeAttribute('data-halo');
    };
    if (still) {
      const off = onFrames(FAST, () => {
        if (!scene?.moved || !live.current || document.hidden || !scene.moved()) return;
        // (vino, korak 0: sve je odmah na svojem mjestu, bez prijelaza; loza: koja više ne stane nestane, pa nova odmah naraste)
        if (kind === 'vino') paint(6000, 0, 0);
        else for (let i = 0; i < 2; i++) paint(6000, 0, 6);
      });
      return () => {
        off();
        stop();
      };
    }
    // crta se u zajedničkom ritmu s ostalim živim dijelovima (~30 puta u sekundi, uvijek isti razmak);
    // zatamnjena pozadina otvorene stranice upola rjeđe – tamo je glavno čitanje i skrolanje
    // „zavirivanje ispod” (povratak sa stranice iznad): crta i pozadina zaslona koji još nije odabran – ako se vidi
    let peekKnown = false;
    let peekOn = false;
    let skip = false;
    // (vino u čaši teče: uvijek ~30 puta u sekundi, i kao pozadina otvorene stranice)
    const off = onFrames(dim !== undefined && kind !== 'vino' ? SLOW : FAST, (now) => {
      // Podrum se vozi okretanjem mobitela kao volana; ostale pozadine prate nagib lijevo-desno
      const tilt = kind === 'podrum' ? readRoll() : readTilt();
      // dok kartice klize, pozadine miruju (svaka je već nacrtana) – klizanje dobije cijelu sličicu
      if (!scene || bgState.moving || document.hidden) return;
      if (!live.current) {
        if (!bgState.peek) {
          peekKnown = false;
          // skrivena scena čija se slika promijenila (npr. nova bačva u podrumu) iscrta se jednom, nevidljivo
          if (scene.stale?.()) paint(now, tilt, 0);
          return;
        }
        if (!peekKnown) {
          peekKnown = true;
          peekOn = seen(el);
        }
        if (!peekOn) return;
      }
      // mirna scena (bez vjetra i rasta) crta se upola rjeđe – manje posla dok se ništa jače ne miče
      if (scene.busy && !scene.busy() && (skip = !skip)) return;
      const step = drawn ? Math.min(0.08, (now - drawn) / 1000) : 0.016;
      drawn = now;
      paint(now, tilt, step);
    });
    return () => {
      off();
      stop();
    };
  }, [kind, top, dim, accent, vinoType, handleRef, roomRef]);

  return <View ref={host} pointerEvents="none" style={StyleSheet.absoluteFill} />;
}

const FADE_IN = 420;
const FADE_OUT = 620;
/**
 * Pozadina otvorene analize, u sloju IZNAD pozadine popisa: pri otvaranju se pojavi, a pri povratku izblijedi i otkrije
 * pozadinu popisa, koja je cijelo vrijeme ispod (vlasnik, 24. 12.: pozadina u boji vina ostala bi pa naglo nestala).
 * Dok prst vuče analizu natrag s ruba, prozirnost ovog sloja prati prst (`box`, vidi edgeBack.ts).
 * Kad sloj potpuno pokrije pozadinu ispod, javi se `onCover(true)`, pa se ona ne mora crtati.
 */
export function WineBackdrop({ on, look, stage, box, onCover }: { on: boolean; look?: WineLook; stage?: Stage; box: React.RefObject<React.ComponentRef<typeof View> | null>; onCover: (covered: boolean) => void }) {
  const [alive, setAlive] = useState(on);
  // (dok blijedi, drži zadnji izgled vina: nacrt se u međuvremenu mogao spremiti ili isprazniti)
  const [last, setLast] = useState(look);
  if (on && !alive) setAlive(true);
  if (look && look !== last) setLast(look);
  const [web] = useState(() => Platform.OS === 'web');
  useEffect(() => {
    const el = box.current as unknown as HTMLElement | null;
    if (!alive || !el) return;
    if (!on) onCover(false);
    const end = () => {
      if (web) el.style.opacity = on ? '1' : '0';
      if (on) onCover(true);
      else setAlive(false);
    };
    const from = web ? parseFloat(getComputedStyle(el).opacity) : 0;
    const to = on ? 1 : 0;
    if (!web || typeof el.animate !== 'function' || Math.abs(from - to) < 0.02 || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      const id = setTimeout(end, 0);
      return () => clearTimeout(id);
    }
    const a = el.animate([{ opacity: from }, { opacity: to }], { duration: Math.max(160, (on ? FADE_IN : FADE_OUT) * Math.abs(to - from)), easing: on ? 'cubic-bezier(.3,.1,.3,1)' : 'cubic-bezier(.45,.05,.45,1)', fill: 'forwards' });
    a.onfinish = () => {
      end();
      a.cancel();
    };
    return () => {
      // (okrenulo se usred prijelaza: nastavi odande gdje je stalo)
      a.onfinish = null;
      el.style.opacity = getComputedStyle(el).opacity;
      a.cancel();
    };
  }, [on, alive, box, onCover, web]);
  if (!alive) return null;
  return (
    <View ref={box} pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: web ? 0 : 1 }]}>
      <LiveBackground kind="vino" look={last} stage={stage} />
    </View>
  );
}

/** Vidi li se element (nije u skrivenom zaslonu ni u kartici koja nije odabrana). */
function seen(el: HTMLElement): boolean {
  const c = el as HTMLElement & { checkVisibility?: (o?: object) => boolean };
  if (c.checkVisibility) return c.checkVisibility({ visibilityProperty: true });
  return el.offsetParent !== null && getComputedStyle(el).visibility !== 'hidden';
}

// Zaslon ispod otvorene stranice ostaje složen i iscrtan (samo je prekriven), umjesto da ga se sakrije:
// pri povratku se ništa ne mora slagati ni crtati iznova, pa je odmah tu – i živ čim se krene natrag.
let underCss = false;
function ensureUnderCss() {
  if (underCss || typeof document === 'undefined') return;
  underCss = true;
  const st = document.createElement('style');
  st.textContent = '[data-under]{display:flex !important}';
  document.head.appendChild(st);
}
/** Zaslon (spremnik u stogu zaslona) u kojem je element i zaslon neposredno ispod njega. */
function screensOf(el: HTMLElement | null): { top: HTMLElement; under: HTMLElement | null } | null {
  for (let n = el; n && n.parentElement && n !== document.body; n = n.parentElement) {
    // zasloni su braća kojima usmjerivač sam piše `display` (odabrani flex, ostali none)
    if (n.style.display !== 'flex' && n.style.display !== 'none') continue;
    const prev = n.previousElementSibling as HTMLElement | null;
    return { top: n, under: prev && (prev.style.display === 'none' || prev.style.display === 'flex') ? prev : null };
  }
  return null;
}

/** Koliko su zatamnjene pozadine stranica otvorenih iznad kartica (tekst je tamo glavni). */
// (vino = nova analiza, otvorena analiza i stranica vina: 21. 12. 15 % tamnije – vidi se 0,74 × 0,85 ≈ 0,63)
const PAGE_DIM: Record<BgKind, number> = { etiketa: 0.5, podrum: 0.55, case: 0.6, vino: 0.37 };

/**
 * Stranica otvorena iznad kartica (vino, analiza, Škola, kviz): ista živa pozadina kao kartica iz koje
 * se dolazi, samo puno tamnija – da recenzija i tekst dođu do izražaja.
 */
export function PageBackground({ kind, children, look, stage }: { kind: BgKind; children: React.ReactNode; /** izgled vina za pozadinu „vino” */ look?: WineLook; /** vrh otvorenog vina („Suton”) */ stage?: Stage }) {
  const box = useRef<React.ComponentRef<typeof View>>(null);
  const focused = useIsFocused();
  const was = useRef<boolean | null>(null);
  // glatki ulazak: stranica doklizi zdesna kad se otvori, a slijeva kad se na nju vrati sa stranice iznad
  useLayoutEffect(() => {
    const el = box.current as unknown as HTMLElement | null;
    if (focused) {
      setTop(el);
      if (Platform.OS === 'web') {
        const sc = screensOf(el);
        if (sc?.under) {
          ensureUnderCss();
          sc.under.setAttribute('data-under', '');
          // (samo zaslon neposredno ispod; onaj još niže ne treba držati iscrtanim)
          sc.under.previousElementSibling?.removeAttribute('data-under');
        }
      }
      if (was.current === null) animIn(el, 'right');
      else if (was.current === false) {
        clearAnim(el);
        if (!nativeBackAnim()) animIn(el, 'left');
      }
    }
    was.current = focused;
  }, [focused]);
  // povlačenje s lijevog ruba (iPhone): cijeli zaslon stranice klizi za prstom, ispod je živi prethodni zaslon
  useEffect(() => {
    if (Platform.OS !== 'web' || !focused) return;
    return pushBackLayer({
      el: () => screensOf(box.current as unknown as HTMLElement | null)?.top ?? null,
      reveal: (on) => {
        const under = screensOf(box.current as unknown as HTMLElement | null)?.under;
        if (!under) return false;
        // ono ispod mora biti potpuno vidljivo: makni blijeđenje zadržano od otvaranja ove stranice
        if (on) (under as HTMLElement & { getAnimations?: (o?: object) => Animation[] }).getAnimations?.({ subtree: true }).forEach((a) => a.id === 'bt-page' && a.cancel());
        return true;
      },
      commit: appBack,
    });
  }, [focused]);
  return (
    <View ref={box} style={{ flex: 1 }}>
      <LiveBackground kind={kind} dim={PAGE_DIM[kind]} look={look} stage={stage} />
      {children}
    </View>
  );
}
