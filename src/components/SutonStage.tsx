import React, { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, Text, useWindowDimensions, View } from 'react-native';
import { useT } from '../i18n';
import { scrollParentOf } from '../logic/glide';
import type { Stage } from '../logic/stage';
import { C, head, MAX_W } from '../theme';
import type { PosChannel } from './parts';
import { usePalAt } from './ui';

// „Suton” – vrh otvorenog vina (stranica vina, analiza): umjesto kotača s čašom, središte je velika čaša na platnu
// u samom vrhu (crta je bg/vino.ts, isto vino kao u pozadini): putuje sa stranicom, a kad vrh ode sa zaslona, čaša
// se tiho prebaci u pozadinu. Četiri kategorije su u kutovima: Vidno gore lijevo, Mirisno gore
// desno, Okusno dolje desno, Zaključno dolje lijevo (u krug, kao nekad na kotaču). Dodir na riječ odabire
// kategoriju; odabrana je bijela i malo veća, a iz njezina kuta dolazi svjetlo u boji vina. Dodir čaše je zavrti.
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
  useEffect(
    () =>
      pos
        ? pos.sub((p) => {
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
    return () => {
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
  const inset = 18 + Math.round(W * 0.075);
  // (dulje riječi se malo smanje, da ni bliže sredini ne dodirnu čašu)
  const room = W * 0.3 - 10 - (inset - 18) * 0.5;
  const size = (s: string) => Math.max(13, Math.min(21, room / (Array.from(s).length * 0.55)));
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
              style={[head, { fontSize: size(text), color: on ? '#FFFFFF' : pal.muted, transform: [{ scale: on ? 1.12 : 1 }] }, WEB ? ({ transformOrigin: LEFT[i] ? 'left center' : 'right center' } as object) : null, EASE]}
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
