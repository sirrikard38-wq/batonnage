// Vodič kroz aplikaciju (vlasnik, 24. 12.): zaslon se zatamni, a otvor u tami pokaže jedan dio i kratka rečenica kaže što
// s njim. Korisnik to sam napravi (dodirne, povuče) ili ide na „Dalje”; aplikacija ispod je prava, ne slika. Koraci su u
// data/savjeti.ts (TOUR), a pokreće se u Vinskoj akademiji, kategorija „Vodič” (components/VodicLekcija.tsx). Samo web.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Platform, Pressable, useWindowDimensions, View, ViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { tr } from '../data/form';
import type { Place, Step } from '../data/savjeti';
import { useT } from '../i18n';
import { Box, boxOf, busyScreen, find, onTop, usePlace } from '../logic/gdje';
import { CALM, glideBy, scrollParentOf } from '../logic/glide';
import { useTabHides } from '../logic/tabAway';
import { beforeTrial, dropTrial, endTour, markTrial, restoreSearch, useTour } from '../logic/vodic';
import { useApp } from '../store';
import { getK } from '../textScale';
import { C, MAX_W } from '../theme';
import { bgState } from './bgState';
import { besideOf, blob, Bubble, clampBox, COVER, ensureLightCss, fitBox, frameOf, Frame, Glow, GlowHandle, HALO, HIDE_MS, MAX_BUBBLE, PAD, roomFor, Sentence, softly, useLightColour, WAVE } from './Svjetlo';
import { setGuided } from './swipe';
import { T } from './ui';

/** Otvor se s jednog dijela premjesti na drugi, odnosno zatvori. */
const MORPH = 480;
const CLOSE = 300;
/** Toliko se čeka da se dio zaslona pojavi; nakon toga se korak preskače. */
const LOST = 2500;
/** Nakon dodira: vrijeme da se vidi što se dogodilo (vino dotoči, otvori se objašnjenje, popis se suzi). */
const LOOK: Record<string, number> = { odgovori: 1700, naziv: 1900, predlosci: 1100, vrh: 800 };
const SHAPE = 1.9;

const ease = (k: number) => (1 - Math.cos(Math.PI * k)) / 2;
const mix = (a: Box, b: Box, k: number): Box => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, w: a.w + (b.w - a.w) * k, h: a.h + (b.h - a.h) * k });
const far = (a: Box, b: Box) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y) + Math.abs(a.w - b.w) + Math.abs(a.h - b.h);
const seed = (b: Box): Box => ({ x: b.x + b.w / 2 - 1, y: b.y + b.h / 2 - 1, w: 2, h: 2 });
const still = () => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const isButton = (el: Element) => el.matches('[role="button"], [role="tab"]');
/** Koja je kategorija na vrhu analize sada odabrana. */
const chosen = (el: HTMLElement) => [...el.querySelectorAll('[role="button"]')].findIndex((x) => x.getAttribute('aria-pressed') === 'true');

/** Za koliko treba odlistati stranicu da se dio vidi zajedno s rečenicom visine `h`. */
function scrollFor(el: HTMLElement, b: Box, f: Frame, h: number, at: string): { sc: HTMLElement; d: number } | null {
  const sc = at.startsWith('kartic') ? null : scrollParentOf(el);
  if (!sc) return null;
  const m = HALO + WAVE + 4;
  // (iznad grozda je naziv njegove kategorije: i on se vidi cijeli)
  const top = f.top + m + (at === 'grozd' ? 34 * getK() : 0);
  if (b.y >= top - 1 && b.y + b.h <= f.bottom - m && besideOf(clampBox(b, f, at), 10, h, f, false)) return null;
  const low = f.bottom - roomFor(h);
  let d = b.y + b.h > low ? b.y + b.h - low : 0;
  if (b.y - d < top) d = b.y - top;
  const to = Math.max(0, Math.min(sc.scrollHeight - sc.clientHeight, sc.scrollTop + d));
  return Math.abs(to - sc.scrollTop) > 2 ? { sc, d: to - sc.scrollTop } : null;
}

function Guide({ steps, on }: { steps: Step[]; on: boolean }) {
  ensureLightCss();
  const { t, lang } = useT();
  const insets = useSafeAreaInsets();
  const place = usePlace();
  const colour = useLightColour();
  const max = Math.min(MAX_BUBBLE, Math.min(useWindowDimensions().width, MAX_W) - 24);
  const [i, setI] = useState(0);
  const [skipped, setSkipped] = useState(0);
  const [open, setOpen] = useState(false);
  // tama se spusti polako, tek nakon prvog iscrtavanja
  const [up, setUp] = useState(false);
  useEffect(() => {
    let raf = requestAnimationFrame(() => {
      raf = requestAnimationFrame(() => setUp(true));
    });
    return () => cancelAnimationFrame(raf);
  }, []);
  // (dok se gleda što se dogodilo, tama je blaža)
  const [soft, setSoft] = useState(false);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const layer = useRef<ViewInstance>(null);
  const dim = useRef<SVGPathElement | null>(null);
  const lid = useRef<SVGPathElement | null>(null);
  const halo = useRef<ViewInstance>(null);
  const glow = useRef<GlowHandle>(null);
  const hole = useRef<Box | null>(null);
  const size = useRef<{ i: number; w: number; h: number } | null>(null);
  const target = useRef<{ el: HTMLElement; b: Box; place: Place | null } | null>(null);
  // otvor koji se upravo zatvara (novi se otvori tek kad je stari zatvoren)
  const shut = useRef<{ t: number; from: Box } | null>(null);
  const lost = useRef(0);
  const act = useRef<(() => void) | null>(null);
  const placeNow = useRef(place);
  useEffect(() => {
    placeNow.current = place;
  });

  // tama preko cijelog zaslona s otvorom oko `b`; `k` = koliko je otvor (i sjaj oko njega) otvoren
  const draw = useCallback((b: Box | null, k = 1) => {
    hole.current = b;
    const d = b ? blob(b, HALO * k, WAVE * k, SHAPE) : '';
    dim.current?.setAttribute('d', `M-9 -9H9999V9999H-9Z${d}`);
    lid.current?.setAttribute('d', d);
    glow.current?.place(b);
    const h = halo.current as unknown as HTMLElement | null;
    if (h) h.style.opacity = String(b ? k : 0);
  }, []);
  useEffect(() => draw(null), [draw]);

  // dok vodič traje, prst ne lista ni kartice ni stranicu (osim kategorija na vrhu analize kad je to korak)
  useEffect(() => {
    if (!on) return;
    const root = document.documentElement;
    const stop = (e: Event) => e.preventDefault();
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') endTour();
    };
    setGuided(true);
    root.dataset.vodic = '1';
    window.addEventListener('wheel', stop, { passive: false, capture: true });
    window.addEventListener('keydown', key);
    return () => {
      setGuided(false);
      delete root.dataset.vodic;
      window.removeEventListener('wheel', stop, { capture: true });
      window.removeEventListener('keydown', key);
    };
  }, [on]);

  // jedan korak: nađi dio zaslona, dolistaj ga, otvori otvor na njemu i pričekaj da korisnik napravi svoje
  useEffect(() => {
    if (!on) return;
    const step = steps[i];
    const began = performance.now();
    const quick = still();
    const patience = lost.current ? 700 : LOST;
    let phase: 'seek' | 'show' | 'done' | 'over' = 'seek';
    let raf = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let prev: Box | null = null;
    let restAt = began;
    let scrolled = false;
    let asked = false;
    let from: Box | null = null;
    let fresh = true;
    let shownAt = 0;
    let f: Frame | null = null;
    let frameAt = -1e9;
    let at: { x: number; y: number } | null = null;
    let first = -1;
    const insetsNow = { top: insets.top, bottom: insets.bottom };

    const next = (how: 'ok' | 'skip' | 'lost') => {
      if (phase === 'over') return;
      // (petlja radi dok je ne zamijeni sljedeći korak: otvor koji se zatvara ne smije stati ni jednu sličicu)
      phase = 'over';
      lost.current = how === 'lost' ? lost.current + 1 : how === 'ok' ? 0 : lost.current;
      if (how !== 'ok') setSkipped((n) => n + 1);
      // (aplikacija je otišla drugamo: vodič ne luta, nego se tiho makne)
      if (i + 1 >= steps.length || lost.current >= 3) return endTour();
      setPos(null);
      setSoft(false);
      setI(i + 1);
    };
    const finish = (pause = 0) => {
      if (phase !== 'show') return;
      phase = 'done';
      setOpen(false);
      setSoft(pause > 500);
      timer = setTimeout(() => next('ok'), Math.max(HIDE_MS + 30, pause));
    };

    // otvor prošlog koraka: ostaje dok je njegov dio na istom mjestu i zaslonu, inače se zatvori
    const linger = (now: number) => {
      const was = target.current;
      if (!hole.current || !was) return;
      if (!shut.current && (!was.el.isConnected || was.place !== placeNow.current || far(boxOf(was.el), was.b) > 10)) shut.current = { t: now, from: hole.current };
      const s = shut.current;
      if (!s) return;
      const k = Math.min(1, (now - s.t) / CLOSE);
      draw(k < 1 ? (quick ? s.from : mix(s.from, seed(s.from), ease(k))) : null, 1 - k);
      if (k === 1) shut.current = null;
    };

    const seek = (now: number) => {
      const here = placeNow.current;
      const late = now - began > patience;
      // (već smo na toj kartici, pa makar i u otvorenoj analizi)
      if (step.tab && (here === step.tab || (step.tab === 'analiza' && here === 'nova'))) return next('skip');
      if (step.place && here !== step.place) {
        // započeta analiza je otvorena: prvo natrag na popis (ostaje pod „Nastavi analizu”)
        if (step.place === 'analiza' && here === 'nova' && !asked) {
          asked = true;
          find('natrag')?.click();
        }
        return late ? next('lost') : undefined;
      }
      if (bgState.moving || busyScreen()) return;
      const el = find(step.at);
      if (!el) {
        // (predložak odabran u vodiču možda nema nijedno vino)
        if (step.search && !asked && now - began > 600) {
          asked = true;
          restoreSearch();
        }
        return late ? next('lost') : undefined;
      }
      if (step.at === 'postavke' && el.getAttribute('aria-expanded') === 'true') return next('skip');
      const b = boxOf(el);
      const moved = !prev || far(prev, b) > 1.6;
      prev = b;
      if (moved) restAt = now;
      if (now - restAt < 140 || size.current?.i !== i) return;
      f = frameOf(layer.current as unknown as HTMLElement, insetsNow);
      const { w, h } = size.current;
      if (!scrolled) {
        scrolled = true;
        const go = scrollFor(el, b, f, h, step.at);
        if (go) {
          // (kroz novu analizu ide isti mirni pokret kao nakon odgovora)
          restAt = now + glideBy(go.sc, go.d, here === 'nova' ? CALM : undefined);
          return;
        }
      }
      const box = fitBox(clampBox(b, f, step.at), h, f);
      if (shut.current || (!late && !onTop(el, box.x + box.w / 2, box.y + box.h / 2))) return;
      target.current = { el, b, place: here };
      fresh = !hole.current;
      from = fresh ? seed(box) : hole.current;
      shownAt = now;
      frameAt = now;
      at = besideOf(box, w, h, f, false);
      phase = 'show';
      if (step.place) useApp.getState().seeHint(step.place);
      setPos(at);
      requestAnimationFrame(() => requestAnimationFrame(() => phase === 'show' && setOpen(true)));
    };

    const show = (now: number) => {
      const me = target.current;
      const s = size.current;
      if (!me || !s || !me.el.isConnected) return finish();
      if (!f || now - frameAt > 600) {
        frameAt = now;
        f = frameOf(layer.current as unknown as HTMLElement, insetsNow);
      }
      const b = boxOf(me.el);
      const box = fitBox(clampBox(b, f, step.at), s.h, f);
      const k = Math.min(1, (now - shownAt) / MORPH);
      const goal = k < 1 && from && !quick ? mix(from, box, ease(k)) : box;
      if (!hole.current || far(hole.current, goal) > 0.3 || k < 1) draw(goal, fresh ? Math.min(1, k * 1.6) : 1);
      me.b = b;
      // rečenica prati dio koji se promijeni (npr. ispod boje se otvore nijanse)
      const p = besideOf(box, s.w, s.h, f, false);
      if (p && at && Math.abs(p.x - at.x) + Math.abs(p.y - at.y) > 5) {
        at = p;
        setPos(p);
      }
      if (step.act === 'povuci') {
        const c = chosen(me.el);
        if (first < 0) first = c;
        else if (c >= 0 && c !== first) finish(LOOK[step.at]);
      }
    };

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (phase === 'show') show(now);
      else {
        linger(now);
        if (phase === 'seek') seek(now);
      }
    };
    raf = requestAnimationFrame(loop);

    // korisnik je dodirnuo osvijetljeno: aplikacija napravi svoje, a vodič ide dalje
    const click = (e: MouseEvent) => {
      const me = target.current;
      const hit = e.target instanceof Element ? e.target : null;
      if (phase !== 'show' || step.act !== 'dodir' || !me || !hit || !me.el.contains(hit)) return;
      const button = hit.closest('[role="button"], [role="tab"]');
      if (!button || !(button === me.el || me.el.contains(button))) return;
      // (u redu vina i sličica je gumb – ona bi otvorila fotografiju, a korak pokazuje stranicu vina)
      if (button !== me.el && isButton(me.el)) {
        e.preventDefault();
        e.stopPropagation();
        return me.el.click();
      }
      if (step.at === 'nova-casa') {
        beforeTrial();
        setTimeout(markTrial, 0);
      }
      finish(LOOK[step.at]);
    };
    window.addEventListener('click', click, true);
    // „Dalje”: ono što je na korisniku napravi vodič
    act.current = () => {
      const me = target.current;
      if (phase !== 'show' || !me) return;
      if (step.act === 'gledaj' || step.act === 'slobodno') return finish();
      const all = [...me.el.querySelectorAll<HTMLElement>('[role="button"]')].filter((x) => x.getBoundingClientRect().width > 0);
      const it = step.act === 'povuci' ? all[(chosen(me.el) + 1) % all.length] : isButton(me.el) ? me.el : all.find((x) => x.getAttribute('aria-pressed') !== 'true');
      if (it) it.click();
      else finish();
    };
    return () => {
      phase = 'over';
      cancelAnimationFrame(raf);
      if (timer) clearTimeout(timer);
      window.removeEventListener('click', click, true);
    };
  }, [i, on, steps, draw, insets.top, insets.bottom]);

  const step = steps[i];
  const last = i === steps.length - 1;
  const touch = { minHeight: 44, minWidth: 64, justifyContent: 'center' } as const;
  return (
    <View ref={layer} {...({ dataSet: { zastor: 'vodic', korak: step.at } } as object)} pointerEvents="box-none" style={[{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, overflow: 'hidden' }, softly(on && up)]}>
      <svg data-noswipe="1" aria-hidden style={{ ...COVER, opacity: soft ? 0.3 : 1, transition: 'opacity 320ms ease' }}>
        <path ref={dim} fill="rgba(8,4,8,.66)" fillRule="evenodd" pointerEvents={on ? 'auto' : 'none'} />
        {/* što se samo gleda ne prima dodir: dodir na osvijetljeno je „Dalje” */}
        <path ref={lid} fill="transparent" pointerEvents={on && step.act === 'gledaj' ? 'all' : 'none'} onClick={() => act.current?.()} />
      </svg>
      <View ref={halo} pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }}>
        <Glow ref={glow} colour={colour} shape={SHAPE} swipe={open && step.act === 'povuci'} />
      </View>
      <View accessibilityLiveRegion="polite" pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }}>
        <Bubble
          key={i}
          touch
          glide={open}
          colour={colour}
          shape={i * 1.3}
          pos={pos}
          on={open && on}
          maxWidth={max}
          onSize={(w, h) => {
            size.current = { i, w, h };
          }}
        >
          <Sentence text={tr(step.text, lang)} center room={max - 2 * PAD} />
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minWidth: 210, marginTop: 4, marginBottom: -9 }}>
            {last ? <View style={touch} /> : (
              <Pressable onPress={endTour} accessibilityRole="button" accessibilityLabel={t('guideEnd')} style={({ pressed }) => ({ ...touch, opacity: pressed ? 0.6 : 1 })}>
                <T size={14} w={500} color={C.text2}>{t('guideEnd')}</T>
              </Pressable>
            )}
            <T size={12} color={C.muted}>{`${i + 1 - skipped} / ${steps.length - skipped}`}</T>
            <Pressable onPress={() => act.current?.()} accessibilityRole="button" accessibilityLabel={last ? t('quizFinish') : t('schoolNext')} style={({ pressed }) => ({ ...touch, alignItems: 'flex-end', opacity: pressed ? 0.6 : 1 })}>
              <T size={14} w={700} color={colour}>{last ? t('quizFinish') : t('schoolNext')}</T>
            </Pressable>
          </View>
        </Bubble>
      </View>
    </View>
  );
}

/** Ono što je vodič usput otvorio vrati se kad se ta kartica više ne vidi (nikad pred očima). */
function useTidy() {
  const place = usePlace();
  const away = { index: useTabHides('index'), trazi: useTabHides('trazi') };
  const seen = useRef(away);
  useEffect(() => {
    const was = seen.current;
    seen.current = { index: away.index, trazi: away.trazi };
    if (away.index !== was.index && (place === 'trazi' || place === 'podrum')) dropTrial();
    if (away.trazi !== was.trazi && (place === 'analiza' || place === 'nova' || place === 'podrum')) restoreSearch();
  }, [away.index, away.trazi, place]);
}

function Shown() {
  const tour = useTour((s) => s.tour);
  useTidy();
  // (završeni vodič ostaje dok glatko ne izblijedi)
  const [held, setHeld] = useState(tour);
  if (tour && tour !== held) setHeld(tour);
  useEffect(() => {
    if (tour || !held) return;
    const id = setTimeout(() => setHeld(null), HIDE_MS + 60);
    return () => clearTimeout(id);
  }, [tour, held]);
  return held ? <Guide key={held.id} steps={held.steps} on={!!tour} /> : null;
}

export function Vodic() {
  return Platform.OS === 'web' ? <Shown /> : null;
}
