import React, { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, useWindowDimensions, View } from 'react-native';
import { Text } from './Txt';
import { useT } from '../i18n';
import { scrollParentOf } from '../logic/glide';
import type { Stage } from '../logic/stage';
import { SEL, WORD } from '../logic/stage';
import { C, head, MAX_W } from '../theme';
import { EDGE } from './swipe';
import type { PosChannel } from './parts';
import { lineFitSize, useFontsTick, usePalAt } from './ui';

// „Suton” – vrh otvorenog vina (stranica vina, analiza): umjesto kotača s čašom, središte je velika čaša na platnu
// u samom vrhu (crta je bg/vino.ts, isto vino kao u pozadini): putuje sa stranicom, a kad vrh ode sa zaslona, čaša
// se tiho prebaci u pozadinu. Četiri kategorije su u kutovima: Vidno gore lijevo, Mirisno gore
// desno, Okusno dolje desno, Zaključno dolje lijevo (u krug, kao nekad na kotaču). Dodir na riječ odabire
// kategoriju; odabrana je bijela i malo veća, a iz njezina kuta dolazi svjetlo u boji vina. Dodir čaše je zavrti.
// Vodoravno povlačenje po vrhu (≥ 40 px, jasno vodoravno) prelazi na sljedeću kategoriju u krug (zdesna ulijevo) ili
// prethodnu (slijeva udesno), kao dodir na riječ; riječi pritom stoje. Dodiri uz rubove (30 px) ostaju gesti natrag.
// U analizi ispod svake riječi tanka crta pokazuje koliko je te kategorije ispunjeno.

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
  /** Ispunjenost svake kategorije 0–1 (analiza): tanka crta ispod riječi. */
  progress?: number[];
};

export function SutonStage({ stage, labels, active, onPick, pos, dots, progress }: Props) {
  const { t } = useT();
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
  const cur = useRef({ active, onPick });
  const lastDrag = useRef<number | null>(null);
  useEffect(() => {
    cur.current = { active, onPick };
  });
  useEffect(
    () =>
      pos
        ? pos.sub((p) => {
            // kad prst pusti, svjetlo ostaje na kategoriji na kojoj je stalo (ne skoči na trenutak natrag na staru dok
            // se odabir ne upiše) – vidi Pager: prvo javi kategoriju, pa tek onda kraj povlačenja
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
    const measure = () => {
      if (!el.isConnected) return;
      const y = sc ? sc.scrollTop : 0;
      const r = el.getBoundingClientRect();
      if (r.height > 0) stage.setBox(r.top + y, r.height);
      stage.setScroll(y);
    };
    const onScroll = () => stage.setScroll(sc ? sc.scrollTop : 0);
    measure();
    stage.setMeasure(measure);
    sc?.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', measure);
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
    // povlačenje po vrhu: u krug kroz kategorije (odlučuje se pri puštanju prsta; okomito listanje ostaje stranici)
    let t0: { x: number; y: number } | null = null;
    const down = (e: TouchEvent) => {
      t0 = null;
      el.removeAttribute('data-noswipe');
      if (e.touches.length !== 1) return;
      const p = e.touches[0];
      if (p.clientX < EDGE || p.clientX > window.innerWidth - EDGE) return;
      t0 = { x: p.clientX, y: p.clientY };
      // (ostala povlačenja – natrag, kartice – ovaj dodir ne računaju)
      el.setAttribute('data-noswipe', '');
    };
    const up = (e: TouchEvent) => {
      const s0 = t0;
      t0 = null;
      el.removeAttribute('data-noswipe');
      if (!s0) return;
      const p = e.changedTouches[0];
      const dx = p.clientX - s0.x;
      const dy = p.clientY - s0.y;
      if (Math.abs(dx) < 40 || Math.abs(dx) <= 1.5 * Math.abs(dy)) return;
      cur.current.onPick((((cur.current.active + (dx < 0 ? 1 : -1)) % 4) + 4) % 4);
    };
    const cancel = () => {
      t0 = null;
      el.removeAttribute('data-noswipe');
    };
    el.addEventListener('touchstart', down, { passive: true });
    el.addEventListener('touchend', up, { passive: true });
    el.addEventListener('touchcancel', cancel, { passive: true });
    return () => {
      el.removeEventListener('touchstart', down);
      el.removeEventListener('touchend', up);
      el.removeEventListener('touchcancel', cancel);
      sc?.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', measure);
      ro?.disconnect();
      stage.setCanvas(null);
      cv.remove();
      stage.setMeasure(null);
    };
  }, [stage]);
  const shown = dragAt ?? active;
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
    <View ref={box} style={{ height: STAGE_H }}>
      {/* dodir čaše (sredina vrha) je zavrti */}
      <Pressable onPress={() => stage.swirl()} accessibilityRole="button" accessibilityLabel={t('swirlGlass')} style={{ position: 'absolute', left: '34%', right: '34%', top: 24, bottom: 24 }} />
      {labels.map((l, i) => {
        const on = shown === i;
        const text = l + (dots && dots[i] ? ' •' : '');
        const p = progress ? Math.max(0, Math.min(1, progress[i] || 0)) : null;
        return (
          <Pressable
            key={i}
            onPress={() => onPick(i)}
            accessibilityRole="button"
            accessibilityLabel={l}
            accessibilityState={{ selected: active === i }}
            style={{ position: 'absolute', ...SPOT[i], minHeight: 48, paddingHorizontal: inset, paddingVertical: 10, justifyContent: 'center', alignItems: LEFT[i] ? 'flex-start' : 'flex-end' }}
          >
            <Text
              numberOfLines={1}
              style={[head, { fontSize: common, color: on ? '#FFFFFF' : pal.muted, transform: [{ scale: on ? SEL : 1 }] }, WEB ? ({ transformOrigin: LEFT[i] ? 'right center' : 'left center' } as object) : null, EASE]}
            >
              {text}
            </Text>
            {p !== null ? (
              <View style={{ alignSelf: 'stretch', height: 2, borderRadius: 1, marginTop: 5, backgroundColor: C.line2, overflow: 'hidden' }}>
                <View style={{ height: 2, width: `${Math.round(p * 100)}%`, backgroundColor: pal.sel }} />
              </View>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}
