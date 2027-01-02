import React, { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, useWindowDimensions, View } from 'react-native';
import { Text } from './Txt';
import { mark } from '../data/savjeti';
import { scrollParentOf, topIn } from '../logic/glide';
import type { Stage } from '../logic/stage';
import { SEL, WORD } from '../logic/stage';
import { head, MAX_W } from '../theme';
import type { PosChannel } from './parts';
import { ProgressGrapes } from './ProgressGrapes';
import { lineFitSize, useFontsTick, usePalAt } from './ui';

// „Suton” – vrh otvorenog vina (stranica vina, analiza): umjesto kotača s čašom, središte je velika čaša na platnu
// u samom vrhu (crta je bg/vino.ts, isto vino kao u pozadini): putuje sa stranicom, a kad vrh ode sa zaslona, čaša
// se tiho prebaci u pozadinu. Četiri kategorije su u kutovima: Vidno gore lijevo, Mirisno gore
// desno, Okusno dolje desno, Zaključno dolje lijevo (u krug, kao nekad na kotaču). Dodir na riječ odabire
// kategoriju; odabrana je bijela i malo veća, a iz njezina kuta dolazi svjetlo u boji vina. Vino u čaši vrti se samo na
// pokret mobitela (kad ga aplikacija ne prati, samo svakih 11–25 s – vidi bg/vino.ts); dodir ga ne vrti.
// Vodoravno povlačenje po vrhu lista kategorije u krug, kao i po stranicama ispod njega (to vodi Ring – `grab`); riječi
// pritom stoje, a svjetlo i istaknuta riječ prate prst.
// U analizi uz svaku riječ stoji grozd (ProgressGrapes): bobica za svaku podkategoriju, ispunjene u boji vina.

/** Visina vrha: u njega stane cijela čaša (rub, posuda, stalak i stopa). */
export const STAGE_H = 280;
// koliko platno s čašom viri iznad i ispod vrha (za mekani sjaj oko posude)
const GLOW = 40;
const WEB = Platform.OS === 'web';
const SPOT = [
  { top: 0, left: 0 },
  { top: 0, right: 0 },
  { bottom: 0, right: 0 },
  { bottom: 0, left: 0 },
] as const;
const LEFT = [true, false, false, true];
// na koju stranu ide grozd: prema rubu zaslona, dalje od čaše
const SIDE = [-1, 1, 1, -1] as const;
const EASE = WEB ? ({ transitionProperty: 'color, transform', transitionDuration: '500ms', transitionTimingFunction: 'ease' } as object) : null;

type Props = {
  stage: Stage;
  labels: string[];
  active: number;
  onPick: (i: number) => void;
  /** Položaj listanja kategorija: dok prst lista, istaknuta je kategorija kojoj je bliže. */
  pos?: PosChannel;
  /** Točka uz kategoriju (npr. u njoj je uključen kriterij tražilice). */
  dots?: boolean[];
  /** Ispunjenost svake kategorije (analiza): grozd uz riječ, bobica za svaku podkategoriju. */
  progress?: { done: number; n: number }[];
};

export function SutonStage({ stage, labels, active, onPick, pos, dots, progress }: Props) {
  const pal = usePalAt(0);
  const W = Math.min(useWindowDimensions().width, MAX_W);
  const box = useRef<React.ComponentRef<typeof View>>(null);
  // dok prst lista kategorije, istaknuta je ona kojoj je bliže
  const [dragAt, setDragAt] = useState<number | null>(null);
  useEffect(() => {
    stage.setCat(active);
  }, [stage, active]);
  // nazivi za dekoraciju u pozadinskoj sceni (kad se vidi tamna čaša)
  const labelKey = labels.join('|');
  useEffect(() => {
    stage.setLabels(labelKey.split('|'));
  }, [stage, labelKey]);
  const lastDrag = useRef<number | null>(null);
  useEffect(
    () =>
      pos
        ? pos.sub((p) => {
            // na kraju povlačenja svjetlo ostaje na kategoriji na kojoj je stalo (ne skoči na trenutak natrag na staru dok
            // se odabir ne upiše)
            if (p === null && lastDrag.current !== null) stage.setCat(((Math.round(lastDrag.current) % 4) + 4) % 4);
            lastDrag.current = p;
            stage.setDrag(p);
            setDragAt(p === null ? null : ((Math.round(p) % 4) + 4) % 4);
          })
        : undefined,
    [pos, stage],
  );
  // gdje je vrh na zaslonu i koliko je stranica odlistana: čaša u pozadini stoji točno iza vrha
  useEffect(() => {
    if (!WEB) return;
    const el = box.current as unknown as HTMLElement | null;
    if (!el) return;
    const sc = scrollParentOf(el);
    const measure = (glide: boolean) => {
      if (!el.isConnected) return;
      const s = stage.get();
      const at = s.top - s.scroll;
      const known = s.known;
      const y = sc ? sc.scrollTop : 0;
      const r = el.getBoundingClientRect();
      // (mjesto u rasporedu, ne ono na zaslonu: dok vrh klizi na novo mjesto, zna se kamo ide)
      if (r.height > 0) stage.setBox(sc ? sc.getBoundingClientRect().top + topIn(el, sc) : r.top, r.height);
      // naslov kategorije ispod vrha (na svim je stranicama na istoj visini): s njim se pale riječi u pozadini
      const title = sc?.querySelector<HTMLElement>('[data-naslov]');
      if (sc && title && title.offsetHeight > 0) {
        const at0 = topIn(title, sc) - topIn(el, sc);
        stage.setTitle(at0, at0 + title.offsetHeight);
      }
      stage.setScroll(y);
      if (glide && known) s.lead += at - (s.top - s.scroll);
    };
    const onResize = () => measure(false);
    const onScroll = () => stage.setScroll(sc ? sc.scrollTop : 0);
    measure(false);
    stage.setMeasure(measure);
    sc?.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    // platno u samom vrhu (iza riječi u kutovima): na njemu je bijela čaša – putuje sa stranicom kao i sve ostalo
    // na njoj (bez zaostajanja za listanjem); crta ga pozadina (bg/vino.ts) u svom ritmu
    const cv = document.createElement('canvas');
    cv.setAttribute('aria-hidden', 'true');
    // (malo viši od vrha – gore i dolje po GLOW px –, da mekani sjaj oko čaše nigdje ne bude ravno odrezan)
    cv.style.cssText = `position:absolute;left:0;top:${-GLOW}px;width:100%;height:calc(100% + ${2 * GLOW}px);pointer-events:none;display:block`;
    el.insertBefore(cv, el.firstChild);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const fit = () => {
      const r = el.getBoundingClientRect();
      const W2 = Math.round(r.width * dpr);
      const H2 = Math.round((r.height + 2 * GLOW) * dpr);
      if (W2 > 0 && H2 > 0 && (cv.width !== W2 || cv.height !== H2)) {
        cv.width = W2;
        cv.height = H2;
      }
    };
    fit();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(fit) : null;
    ro?.observe(el);
    stage.setCanvas(cv, dpr);
    return () => {
      sc?.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      ro?.disconnect();
      stage.setCanvas(null);
      cv.remove();
      stage.setMeasure(null);
    };
  }, [stage]);
  const shown = dragAt ?? active;
  // (stranice kreću odmah; prvo one, jer i odabrana kategorija smije biti cilj – npr. dok je prst upravo šalje drugamo)
  const pick = (i: number) => {
    pos?.go(i);
    onPick(i);
  };
  // riječi u kutovima smiju zauzeti po ~30 % širine (čaša je u sredini)
  // riječi su sa strane, ali ~20 % bliže sredini nego uz sam rub (korisnik: „mrvicu centriraj, recimo 20 %”)
  const inset = 18 + Math.round(W * 0.07);
  // (dulje riječi se malo smanje, da ni bliže sredini ne dodirnu čašu)
  // (čaša zauzima sredinu zaslona, od ~35 % do ~65 % širine: riječ stane između svog razmaka od ruba i čaše)
  const room = W * 0.35 - inset - 6;
  // (mjereno stvarnom širinom natpisa sa slovima kakva se vide – postavka „Veličina slova”: riječ nikad ne dodirne čašu.
  // Odabrana se poveća za SEL, ali prema rubu zaslona – zato smije narasti najviše koliko je mjesta do ruba; tek kad ni
  // sitnija slova ne stanu, ide najmanja veličina)
  const fonts = useFontsTick();
  const size = (s: string) => Math.min(WORD, lineFitSize(s, WORD, Math.min(room, (inset - 8) / (SEL - 1)), fonts, { family: String(head.fontFamily), min: 8 }));
  // sve četiri riječi iste veličine (one koja najteže stane); samo odabrana se poveća i vrati kad se promijeni
  const common = Math.min(...labels.map((l, i) => size(l + (dots && dots[i] ? ' •' : ''))));
  return (
    <View ref={box} {...mark('vrh')} style={{ height: STAGE_H }}>
      {labels.map((l, i) => {
        const on = shown === i;
        const text = l + (dots && dots[i] ? ' •' : '');
        const p = progress?.[i];
        return (
          <Pressable
            key={i}
            onPress={() => pick(i)}
            accessibilityRole="button"
            accessibilityLabel={l}
            aria-pressed={active === i}
            accessibilityState={{ selected: active === i }}
            style={{ position: 'absolute', ...SPOT[i], minHeight: 48, paddingHorizontal: inset, paddingVertical: 10, justifyContent: 'center', alignItems: LEFT[i] ? 'flex-start' : 'flex-end' }}
          >
            {/* (mjesto grozda ne mijenja mjesto riječi: gore visi ispod nje, a dolje stoji iznad, bliže rubu zaslona – ispod je rub vrha, a prema sredini široke čaše) */}
            <View style={{ alignItems: 'center', marginBottom: p ? 7 : 0 }}>
              <Text
                oneLine
                style={[head, { fontSize: common, color: on ? '#FFFFFF' : pal.muted, transform: [{ scale: on ? SEL : 1 }] }, WEB ? ({ transformOrigin: LEFT[i] ? 'right center' : 'left center' } as object) : null, EASE]}
              >
                {text}
              </Text>
              {p ? (
                <View style={[{ position: 'absolute' }, i < 2 ? { top: '100%', marginTop: 5 } : { bottom: '100%', marginBottom: 3, [LEFT[i] ? 'left' : 'right']: -6 }]}>
                  <ProgressGrapes n={p.n} done={p.done} color={pal.sel} seed={i + 1} side={SIDE[i]} up={i > 1} scale={0.504 * Math.min(1, W / 360)} />
                </View>
              ) : null}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}
