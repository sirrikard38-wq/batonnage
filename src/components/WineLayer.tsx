import React, { useContext, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { findSpot, PhotoSpot, spotNow } from '../logic/labelSpot';
import { Platform, StyleProp, View, ViewInstance, ViewStyle } from 'react-native';
import Svg, { ClipPath, Defs, G, Image as SvgImage, Path, Rect } from 'react-native-svg';
import type { GlassShape } from '../data/glasses';
import { dateLabel } from '../logic/date';
import type { Lang } from '../data/form';
import { useK } from '../textScale';
import { C, MAX_W, mix } from '../theme';
import { liquidNow, LiquidPause, onLiquid } from './liquid';
import { boxed, DemoTag, RatingTag, T, TitleRow, usePlain } from './ui';

// Izgled vina u popisu (Traži i Moj podrum jednako), izbor vlasnika 23. 12.: „Površina i obris” – slojevi vina jedan na
// drugom, gotovo prozirni, vidi se samo površina svakog vina (uvijek jedna crta – dvostruku na ponekom sloju vlasnik je maknuo).
// Lijevo je fotografija boce (gornji rub prati površinu vina), a bez fotografije čaša; ispod je ocjena, desno tekst.
//
// Sloj ne mora znati svoju visinu (ovisi o tekstu i veličini slova): granicu dvaju slojeva crta `LayerSeam` na vrhu
// donjega – iznad vala je boja gornjeg vina, ispod vala boja donjega – a ostatak sloja je ravna ploha.

const WEB = Platform.OS === 'web';
/** Polovica visine pojasa u kojem se crta granica (val je unutar ±6 px). */
const HALF = 14;
/** Lijevi rub teksta i širina fotografije. */
const TEXT_X = 98;
const PIC_W = 90;
const PIC_H = 84;
/** Koliko različitih valova postoji (val pripada vinu, ne mjestu u popisu – pri sortiranju se ne mijenja). */
const WAVES = 12;

/**
 * Površina vina u trenutku t (s). Giba se kao tekućina, jako sporo: veliki val se njiše lijevo-desno (tamo i natrag za
 * 17–21 s), a sitni polako putuje preko njega – površina se u jednoj točki pomakne oko 2 px u sekundi.
 */
const SPEED = 1.21; // (vlasnik, 23. 12.: dvaput po 10 % brže od prve inačice)
const wave = (k: number, x: number, t: number) =>
  Math.sin((x / 350) * 6.28 * (1.05 + (k % 3) * 0.3) + k * 2.1 + 1.1 * Math.sin((t * 6.28) / (17 + (k % 4) * 1.4) + k * 1.7)) * 4.5 + Math.sin((x / 350) * 15 + k - (t * 6.28) / 24) * 1.4;
const n1 = (v: number) => Math.round(v * 10) / 10;
const curve = (f: (x: number) => number, to: number, step: number) => {
  let d = '';
  for (let x = 0; x <= to; x += step) d += `${x ? 'L' : 'M'}${x} ${n1(f(x))}`;
  return d;
};

type WavePaths = { line: string; above: string; below: string; pic: string };
const PATHS: { t: number; p: WavePaths }[] = [];
/** Obrisi vala u trenutku t (retci s istim valom dijele isti račun). */
function pathsAt(k: number, t: number): WavePaths {
  if (PATHS[k]?.t !== t) {
    const line = curve((x) => HALF + wave(k, x, t), MAX_W, 10);
    const p = {
      line,
      above: `${line}V0H0Z`,
      below: `${line}V${2 * HALF}H0Z`,
      // fotografija: gore po površini vina, desno i dolje mekan val
      pic: `${curve((x) => HALF + wave(k, x, t), 80, 10)}C74 ${HALF + 28} 90 ${HALF + 52} 76 ${HALF + 78}C58 ${HALF + 84} 26 ${HALF + 72} 0 ${HALF + 82}Z`
    };
    PATHS[k] = { t, p };
  }
  return PATHS[k].p;
}
// (React uvijek slaže početni oblik; odmah zatim, prije crtanja, `useWaves` upiše oblik ovog trenutka)
const START: WavePaths[] = Array.from({ length: WAVES }, (_, k) => pathsAt(k, 0));
const pathsFor = (k: number) => START[k];
/** Oznaka po kojoj `useWaves` nađe obris. */
const as = (role: keyof WavePaths) => ({ 'data-w': role }) as object;

/** Giba površine svih slojeva u popisu, izravno na elementima: samo one na zaslonu i samo dok se kartica gleda. */
function useWaves(root: React.RefObject<ViewInstance | null>, ids: string) {
  const paused = useContext(LiquidPause);
  // Svaki popis ima svoje vrijeme: dok se ne gleda stoji, pa na povratku nastavi točno odakle je stao (zajednički sat
  // u međuvremenu teče drugom popisu – crte bi na dolasku skočile).
  const time = useRef(0);
  // nakon svakog slaganja (novi redak, drugi redoslijed) sve je odmah u obliku ovog trenutka
  useLayoutEffect(() => {
    const el = root.current as unknown as HTMLElement | null;
    if (WEB) el?.querySelectorAll<HTMLElement>('[data-wave]').forEach((h) => paint(h, time.current));
  });
  useEffect(() => {
    const el = root.current as unknown as HTMLElement | null;
    if (!WEB || paused || !el || typeof IntersectionObserver === 'undefined') return;
    const near = new Set<HTMLElement>();
    const io = new IntersectionObserver(
      (es) =>
        es.forEach((e) => {
          const h = e.target as HTMLElement;
          if (!e.isIntersecting) near.delete(h);
          else {
            near.add(h);
            paint(h, time.current);
          }
        }),
      { rootMargin: '80px 0px' },
    );
    el.querySelectorAll<HTMLElement>('[data-wave]').forEach((h) => io.observe(h));
    let last = liquidNow();
    const off = onLiquid((t) => {
      time.current += (t - last) * SPEED;
      last = t;
      near.forEach((h) => paint(h, time.current));
    });
    return () => {
      io.disconnect();
      off();
    };
  }, [root, paused, ids]);
}
function paint(h: HTMLElement, t: number) {
  const p = pathsAt(Number(h.dataset.wave), t);
  h.querySelectorAll('[data-w]').forEach((e) => e.setAttribute('d', p[(e as SVGElement).dataset.w as keyof WavePaths]));
}

/** Val vina: stalan za isto vino ili analizu. */
export function waveOf(id: string): number {
  let h = 7;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return h % WAVES;
}

/** Boja sloja: u prozirnoj temi samo dašak boje vina, u punoj ista boja na ploči. */
const tint = (colour: string, plain: boolean) => {
  const a = strength(colour);
  return plain ? { fill: colour, o: a } : { fill: mix(C.panel, colour, a), o: 0.92 };
};
const lum = (c: string) => [1, 3, 5].reduce((s, i, j) => s + parseInt(c.slice(i, i + 2), 16) * [0.3, 0.59, 0.11][j], 0);
const dark = (c: string) => lum(c) < 110;
const strength = (c: string) => (dark(c) ? 0.14 : 0.08);
const surface = (c: string) => mix(c, '#FFFFFF', dark(c) ? 0.28 : 0.12);

/** Granica dvaju slojeva: `prev` = boja vina iznad (na vrhu popisa je nema), `colour` = boja vina ispod (na dnu je nema). */
export const LayerSeam = React.memo(function LayerSeam({ k, colour, prev }: { k: number; colour?: string; prev?: string }) {
  const plain = usePlain();
  const p = pathsFor(k);
  const up = prev ? tint(prev, plain) : null;
  const down = colour ? tint(colour, plain) : null;
  return (
    <View pointerEvents="none" {...({ dataSet: { wave: k } } as object)} style={{ position: 'absolute', left: 0, right: 0, top: -HALF, height: 2 * HALF, overflow: 'hidden' }}>
      <Svg width={MAX_W} height={2 * HALF} aria-hidden>
        {up ? <Path {...as('above')} d={p.above} fill={up.fill} fillOpacity={up.o} /> : null}
        {down ? <Path {...as('below')} d={p.below} fill={down.fill} fillOpacity={down.o} /> : null}
        {colour ? <Path {...as('line')} d={p.line} fill="none" stroke={surface(colour)} strokeWidth={1.8} /> : null}
      </Svg>
    </View>
  );
});

/** Popis slojeva: granice, ravne plohe i retci. `render` crta sadržaj retka (memoiziran – pri sortiranju se ne crta iznova). */
export function WineLayers<I>({ items, idOf, colourOf, render }: { items: I[]; idOf: (x: I) => string; colourOf: (x: I) => string; render: (x: I) => React.ReactNode }) {
  const plain = usePlain();
  const last = items[items.length - 1];
  const root = useRef<ViewInstance>(null);
  useWaves(root, items.map(idOf).join());
  return (
    <View ref={root} style={{ paddingVertical: HALF - 6 }}>
      {items.map((x, i) => {
        const c = colourOf(x);
        const id = idOf(x);
        const f = tint(c, plain);
        return (
          // (gornji sloj je iznad donjega: granica donjega ne prekriva ocjenu ni tekst gornjega)
          <View key={id} style={{ zIndex: items.length - i }}>
            <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: HALF, bottom: HALF, backgroundColor: f.fill, opacity: f.o }} />
            <LayerSeam k={waveOf(id)} colour={c} prev={i ? colourOf(items[i - 1]) : undefined} />
            {render(x)}
          </View>
        );
      })}
      {last ? (
        <View>
          <LayerSeam k={5} prev={colourOf(last)} />
        </View>
      ) : null}
    </View>
  );
}

/** Fotografije koje su već bile učitane pokažu se odmah; nova se pojavi meko. */
const seen = new Set<string>();

/** Mjesto cijele fotografije u sličici 88 × 88 tako da se vidi isječak s etiketom (ostalo odreže val). */
function cut(s: PhotoSpot) {
  const k = 88 / (s.s * Math.min(s.w, s.h));
  return { x: n1(-1 - s.x * s.w * k), y: n1(HALF - 4 - s.y * s.h * k), width: n1(s.w * k), height: n1(s.h * k), preserveAspectRatio: 'none' };
}

/** Fotografija boce u obliku vala; bez nje (ili kad se ne može učitati) čaša tog vina. `uri` '' = vlastita se još čita iz uređaja. */
const LayerPicture = React.memo(function LayerPicture({ k, uri, shape, colour }: { k: number; uri?: string | null; shape: GlassShape; colour: string }) {
  const id = 'v' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const [bad, setBad] = useState<string | null>(null);
  const [ready, setReady] = useState<string | null>(uri && seen.has(uri) ? uri : null);
  const p = pathsFor(k);
  const photo = uri && bad !== uri ? uri : null;
  // isječak s etiketom (naziv, a ne vrh boce): slika se pokaže tek kad se zna gdje je, pa se poslije ne pomiče
  const [found, setFound] = useState<string | null>(null);
  const spot = !WEB ? null : photo ? spotNow(photo) : undefined;
  useEffect(() => {
    if (!WEB || !photo || spotNow(photo) !== undefined) return;
    let on = true;
    void findSpot(photo).then(() => on && setFound(photo));
    return () => {
      on = false;
    };
  }, [photo, found]);
  const place = spot ? cut(spot) : { x: 0, y: HALF - 4, width: 86, height: 88, preserveAspectRatio: 'xMidYMid slice' };
  // dok se vlastita fotografija čita, mjesto je prazno (da čaša ne bljesne prije nje); ako je u uređaju više nema, čaša
  const [gone, setGone] = useState(false);
  useEffect(() => {
    if (uri !== '') return;
    const h = setTimeout(() => setGone(true), 1500);
    return () => clearTimeout(h);
  }, [uri]);
  return (
    <View pointerEvents="none" {...({ dataSet: { wave: k } } as object)} style={{ position: 'absolute', left: 0, top: -HALF }}>
      <Svg width={PIC_W} height={PIC_H + HALF} aria-hidden>
        <Path {...as('pic')} d={p.pic} fill="#000000" fillOpacity={0.15} />
        {photo ? (
          <>
            <Defs>
              <ClipPath id={id}>
                <Path {...as('pic')} d={p.pic} />
              </ClipPath>
            </Defs>
            {spot === undefined ? null : <SvgImage
              {...place}
              href={photo}
              clipPath={`url(#${id})`}
              {...({
                onLoad: () => {
                  seen.add(photo);
                  setReady(photo);
                },
                onError: () => setBad(photo)
              } as object)}
              {...(WEB ? ({ style: { opacity: ready === photo ? 1 : 0, transition: 'opacity .35s ease-out' } } as object) : null)}
            />}
          </>
        ) : uri !== '' || gone ? (
          <LayerGlass shape={shape} colour={colour} />
        ) : null}
      </Svg>
    </View>
  );
});

/** Cijela čaša u mjestu za sliku: bijel obris, u njoj vino. (Čaše sa stalkom imaju kraći stalak, da kupa bude veća.) */
const LayerGlass = React.memo(function LayerGlass({ shape, colour }: { shape: GlassShape; colour: string }) {
  const id = 'c' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const num = (shape.outline.match(/-?\d+(\.\d+)?/g) || []).map(Number);
  const xs = num.filter((_, i) => i % 2 === 0);
  const ys = num.filter((_, i) => i % 2 === 1);
  const top = Math.min(...ys);
  const end = Math.max(...ys);
  const half = 60 - Math.min(...xs);
  // (kristalni pehar ima svoj debeli stalak)
  const own = shape.id === 'kristal';
  const stem = shape.stem && shape.id !== 'dekanter';
  const bottom = !stem ? end : own ? 184 : end + 30;
  const s = Math.min(58 / (bottom - top), 36 / half);
  const y = HALF + 6 + (66 - (bottom - top) * s) / 2;
  const level = top + (end - top) * (shape.id === 'dekanter' ? 0.66 : 0.42);
  const ink = { fill: 'none', stroke: '#F5EDE6', strokeWidth: 1.5 / s, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
  return (
    <G transform={`translate(${n1(41 - 60 * s)} ${n1(y - top * s)}) scale(${s.toFixed(4)})`}>
      <Defs>
        <ClipPath id={id}>
          <Path d={shape.inner} />
        </ClipPath>
      </Defs>
      <Rect x={0} y={level} width={120} height={200} fill={colour} clipPath={`url(#${id})`} />
      <Path d={shape.outline} {...ink} />
      {stem ? <Path d={own ? shape.stem : `M60 ${end}V${end + 27}M36 ${end + 30}C46 ${end + 26.5} 74 ${end + 26.5} 84 ${end + 30}`} {...ink} /> : null}
    </G>
  );
});

/**
 * Sadržaj jednog sloja: slika i ocjena lijevo, desno naziv, pa država · sorta · područje, vinarija · berba i zadnji redak
 * (`children`: u Traži broj analiza i cijena, u Podrumu Javno / Privatno i datum).
 */
export function WineLayer({ id, colour, uri, shape, rating, name, info, maker, demo, over, children, style }: { id: string; colour: string; uri?: string | null; shape: GlassShape; rating?: number; name: string; info: (string | undefined)[]; maker: (string | number | undefined)[]; demo?: boolean; /** preko slike (npr. gumb koji je otvara) */ over?: React.ReactNode; children?: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const plain = usePlain();
  const kk = useK();
  const line = (xs: (string | number | undefined)[]) => [...new Set(xs.filter(Boolean))].join(' · ');
  const a = line(info);
  const b = line(maker);
  return (
    <View {...boxed(plain)} style={[{ minHeight: Math.round(PIC_H + 3 + 20 * kk + 5), paddingLeft: TEXT_X, paddingRight: 10, paddingVertical: 13, justifyContent: 'center', gap: 2 }, style]}>
      <LayerPicture k={waveOf(id)} uri={uri} shape={shape} colour={colour} />
      {over}
      <TitleRow text={name} size={name.length > 20 ? 17 : 19}>
        {demo ? <DemoTag /> : null}
      </TitleRow>
      {a ? <T size={12.5} color={C.muted}>{a}</T> : null}
      {b ? <T size={12.5} color={C.muted}>{b}</T> : null}
      {children}
      {/* (u redoslijedu čitanja iza naziva, na zaslonu ispod slike) */}
      <View style={{ position: 'absolute', left: 0, top: PIC_H + 2, width: 82, alignItems: 'center' }}>
        <RatingTag value={rating} size={14} empty />
      </View>
    </View>
  );
}

/** Datum u zadnjem retku sloja: uvijek u jednom retku. */
export function LayerDate({ at, lang }: { at: number; lang: Lang }) {
  return <T size={12.5} color={C.muted} numberOfLines={1} style={{ flexShrink: 0 }}>{dateLabel(at, lang)}</T>;
}
