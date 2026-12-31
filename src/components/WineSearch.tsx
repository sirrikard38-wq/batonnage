import React, { useCallback, useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Keyboard, Platform, Pressable, ScrollView, useWindowDimensions, View, ViewInstance } from 'react-native';
import Svg, { Circle, G, Path } from 'react-native-svg';
import { WINE_TYPES } from '../data/form';
import { mark } from '../data/savjeti';
import { Key, translate, useT } from '../i18n';
import { convert, currency } from '../logic/money';
import type { Review, Wine } from '../logic/types';
import { FieldKey, hasFields, isWineType, norm, WineFields } from '../logic/wineFilter';
import { glideIntoView } from '../logic/glide';
import { whenIdle } from '../logic/idle';
import { GRAPES } from '../logic/labelText';
import { NO_SUGGEST, searchIndex, suggest } from '../logic/wineSuggest';
import { useApp } from '../store';
import { C, MAX_W } from '../theme';
import { ROOM } from './EdgeScroll';
import { HItem, HWheel } from './HWheel';
import { play } from './play';
import { boxed, Chip, FieldChip, Hint, Label, NARROW, PickChip, textWidth, useFontsTick, useLines, usePal, useFills, usePlain, valueRoom } from './ui';

// Tražilica vina: osam polja.
//  · Naziv, Vinarija – upisuju se; dok se piše, polje nudi nastavak, a ispod su prijedlozi (i približni, kad se
//    pogriješi u pisanju);
//  · Vrsta, Sorta – dodir otvara popis mogućnosti ispod retka (u sredini);
//  · Berba, Alkohol, Ocjena, Cijena – biraju se kotačićem (kao berba, alkohol i cijena u analizi): kotačić koji
//    stane odabere vrijednost u sredini, a dodir na nju je potvrdi i zatvori kotačić.
// Raspored: polja nepoznate duljine (Naziv, Vinarija, Sorta) šira su, a polja čija je najdulja vrijednost poznata
// (Vrsta, Berba, Alkohol, Ocjena, Cijena) uska – široka koliko treba najduljem natpisu i vrijednosti u oba jezika –,
// pa ih u retku stane po tri, a gdje ima mjesta i više. Redovi se slažu prema stvarnoj širini; ništa se ne reže
// (Sorta je uvijek dovoljno široka da i najdulji naziv sorte stane, po potrebi sitnije ili u dva retka).
// Polja izgledaju kao odgovori u analizi – polje s vrijednošću zasvijetli – a traži se samo po ispunjenima.
// Iznad polja: povećalo i gumb koji poništi cijelu tražilicu.

/** Povećalo (isti crtež kao ikona kartice Traži, veće). */
export function SearchIcon({ size = 28, color = C.gold }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx={11} cy={11} r={7} stroke={color} strokeWidth={1.6} fill="none" />
      <Path d="M20 20l-3.5-3.5" stroke={color} strokeWidth={1.6} strokeLinecap="round" fill="none" />
    </Svg>
  );
}

/** Poništavanje tražilice: čaša vina, a oko nje kružna strelica unatrag (izbor vlasnika, 31. 12.). `idle`: nema se što poništiti, sve je sivo. */
export function ResetIcon({ size = 26, color = C.text, idle }: { size?: number; color?: string; idle?: boolean }) {
  const ink = idle ? C.muted : color;
  const line = { stroke: ink, strokeLinecap: 'round', strokeLinejoin: 'round', fill: 'none', ...RESET_FADE } as const;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M2.65 13.18 A9.4 9.4 0 1 0 5.01 5.91 L3.17 7.75 M3.17 3.95 V7.75 H6.97" strokeWidth={1.6} {...line} />
      <G transform="translate(12 12.7) scale(0.6) translate(-12 -12)">
        <Path d="M7.5 7.4 H16.5 C15.9 10.6 14.3 12.4 12 12.4 C9.7 12.4 8.1 10.6 7.5 7.4Z" fill={idle ? C.muted : RESET_WINE} {...RESET_FADE} />
        <Path d="M7 3.5 H17 C17 9.6 15 12.4 12 12.4 C9 12.4 7 9.6 7 3.5Z M12 12.4 V19.4 M8.6 20.4 H15.4" strokeWidth={2.5} {...line} />
      </G>
    </Svg>
  );
}
const RESET_WINE = '#C4506E';
// (boja se pretopi zajedno s prozirnošću gumba, kad se u tražilicu nešto upiše ili se poništi)
const RESET_FADE = (Platform.OS === 'web' ? { style: { transition: 'stroke .22s ease, fill .22s ease' } } : null) as object;
const RESET_BUTTON = (Platform.OS === 'web' ? { transitionProperty: 'opacity', transitionDuration: '0.22s' } : null) as object;

const WEB = Platform.OS === 'web';
// redoslijed polja; prva tri su nepoznate duljine (šira), ostala uska
const ORDER: FieldKey[] = ['name', 'producer', 'sort', 'type', 'year', 'alc', 'rating', 'price'];
const TYPED: FieldKey[] = ['name', 'producer'];
const WHEELS: FieldKey[] = ['year', 'alc', 'rating', 'price'];
const LABEL: Record<FieldKey, Key> = { name: 'fName', sort: 'fSort', type: 'fType', producer: 'fProducer', year: 'fYear', alc: 'fAlc', rating: 'fRating', price: 'fPrice' };
const CAPTION: Partial<Record<FieldKey, Key>> = { rating: 'fRatingFrom', price: 'fPriceTo' };
const MAX: Partial<Record<FieldKey, number>> = { name: 60, producer: 40 };
// polja za upis: najmanja širina i ona u kojoj uobičajen naziv (npr. „Graševina”) stane cijeli (Sorti se obje
// računaju iz popisa sorti)
const WIDE_MIN = 120;
const WIDE_COMFY = 136;
const GAP = 8;
// berbe za mjerenje širine (stvarne se znaju tek kad se tražilica prvi put dotakne)
const YEARS = Array.from({ length: 140 }, (_, k) => String(1900 + k));
const grouped = (s: string) => s.replace(/\B(?=(\d{3})+(?!\d))/g, '.');

// kotačići: alkohol 5–20 % u koracima od 0,5 %, ocjena 1,0–5,0 u koracima od 0,1, cijena u okruglim iznosima
const dec1 = (n: number) => n.toFixed(1).replace('.', ',');
const ALC_VALUES = Array.from({ length: 31 }, (_, k) => dec1(5 + k * 0.5));
const RATING_VALUES = Array.from({ length: 41 }, (_, k) => dec1(1 + k * 0.1));
const PRICE_EUR = [5, 10, 15, 20, 25, 30, 35, 40, 50, 60, 80, 100, 150];
// gdje kotačić stoji dok ništa nije odabrano (tada ništa ne svijetli)
const START: Partial<Record<FieldKey, string>> = { alc: '13,0', rating: '3,5' };

/** Iznos cijene kako se vidi u polju („25 €”, „¥24.000”). */
function priceText(v: string): string {
  const c = currency();
  return c.pre ? c.sym + grouped(v) : `${grouped(v)} ${c.sym}`;
}

type Slot = { k: FieldKey; min: number; comfy: number; wide: boolean };
export type FieldRow = { k: FieldKey; w: number; style: object }[];

/**
 * Širine u retku: svako polje dobije svoj minimum; ostatak najprije šira polja (do udobne širine), zatim uska –
 * da budu jednako široka –, a što preostane, svi jednako. Vraća širine istim redom.
 */
function spread(slots: { min: number; comfy: number; wide: boolean }[], W: number): number[] {
  const w = slots.map((s) => s.min);
  let free = W - GAP * (slots.length - 1) - w.reduce((a, b) => a + b, 0);
  // podigni odabrana polja prema cilju (najprije najuža), koliko dopušta slobodno mjesto
  const raise = (idx: number[], goal: (i: number) => number) => {
    for (let guard = 0; guard < 20 && free > 0.01; guard++) {
      const below = idx.filter((i) => w[i] < goal(i) - 0.01);
      if (!below.length) return;
      const low = Math.min(...below.map((i) => w[i]));
      const lows = below.filter((i) => w[i] < low + 0.01);
      const next = Math.min(...below.filter((i) => w[i] >= low + 0.01).map((i) => w[i]), ...lows.map((i) => goal(i)));
      const step = Math.min(next - low, free / lows.length);
      lows.forEach((i) => (w[i] += step));
      free -= step * lows.length;
    }
  };
  const all = slots.map((_, i) => i);
  raise(all.filter((i) => slots[i].wide), (i) => slots[i].comfy);
  const narrow = all.filter((i) => !slots[i].wide);
  const top = Math.max(0, ...narrow.map((i) => w[i]));
  raise(narrow, () => top);
  if (free > 0) all.forEach((i) => (w[i] += free / all.length));
  return w;
}

/**
 * Redovi polja za širinu W (polja ostaju istim redom). Ništa ne smije biti uže od svog minimuma; zatim: što manje
 * redova, uska polja po tri u retku (a više kad stanu), polje samo u retku tek kad drukčije ne ide (i onda na kraju),
 * šira polja što bliže udobnoj širini. Redovi s jednakim brojem polja imaju poravnate stupce, a polje samo u
 * zadnjem retku široko je kao stupac iznad njega.
 */
function arrange(slots: Slot[], W: number): FieldRow[] {
  const n = slots.length;
  let best: Slot[][] = [slots];
  let bestScore = Infinity;
  for (let mask = 0; mask < 1 << (n - 1); mask++) {
    const rows: Slot[][] = [[slots[0]]];
    for (let i = 1; i < n; i++) {
      if (mask & (1 << (i - 1))) rows.push([slots[i]]);
      else rows[rows.length - 1].push(slots[i]);
    }
    let score = rows.length * 1000;
    rows.forEach((row, r) => {
      const need = row.reduce((a, s) => a + s.min, 0) + GAP * (row.length - 1);
      if (need > W) score += 1e6 + (need - W) * 100;
      if (row.length === 1) score += r === rows.length - 1 ? 2000 : 2500;
      // (uska polja: po tri u retku)
      if (row.every((s) => !s.wide) && row.length < 3) score += 1500 * row.length;
      const ws = spread(row, W);
      row.forEach((s, j) => {
        if (s.wide && ws[j] < s.comfy) score += (s.comfy - ws[j]) * 40;
      });
    });
    if (score < bestScore) {
      bestScore = score;
      best = rows;
    }
  }
  // redovi s jednakim brojem polja (osim prvog) dobiju iste stupce, ako stanu
  const widths = best.map((row) => spread(row, W));
  const done = new Set<number>();
  for (let a = 1; a < best.length; a++) {
    if (done.has(a) || best[a].length < 2) continue;
    // (red samo od uskih polja – Alkohol, Ocjena, Cijena… – ne poravnava se s redom u kojem je široko polje)
    const narrowRow = (i: number) => best[i].every((s) => !s.wide);
    const group = best.map((_, i) => i).filter((i) => i >= a && best[i].length === best[a].length && narrowRow(i) === narrowRow(a));
    group.forEach((i) => done.add(i));
    if (group.length < 2) continue;
    const cols = best[a].map((_, j) => ({
      min: Math.max(...group.map((i) => best[i][j].min)),
      comfy: Math.max(...group.map((i) => best[i][j].comfy)),
      wide: group.some((i) => best[i][j].wide)
    }));
    if (cols.reduce((x, c) => x + c.min, 0) + GAP * (cols.length - 1) > W) continue;
    const cw = spread(cols, W);
    group.forEach((i) => (widths[i] = cw));
  }
  // red samo od uskih polja (npr. Alkohol, Ocjena od, Cijena do): sva jednako široka, ako stanu
  best.forEach((row, i) => {
    if (row.length < 2 || row.some((s) => s.wide)) return;
    const each = (W - GAP * (row.length - 1)) / row.length;
    if (row.every((s) => s.min <= each)) widths[i] = row.map(() => each);
  });
  return best.map((row, i) => {
    // usko polje samo u zadnjem retku: široko kao prvi stupac iznad njega (ne razvučeno preko cijelog retka)
    const last = i === best.length - 1 && i > 0 && row.length === 1 && !row[0].wide && best[i - 1].length > 1;
    if (last) {
      const w = Math.max(row[0].min, widths[i - 1][0]);
      return [{ k: row[0].k, w, style: { width: w } }];
    }
    return row.map((s, j) => ({ k: s.k, w: widths[i][j], style: { flexGrow: widths[i][j], flexShrink: 1, flexBasis: 0, minWidth: 0 } }));
  });
}

type Props = {
  fields: WineFields;
  onChange: (f: WineFields) => void;
  onReset: () => void;
  /** Ima li se što poništiti (zadano: je li ijedno polje ispunjeno). */
  canReset?: boolean;
  /** Vina i njihove analize: iz njih se slažu prijedlozi pri upisu i mogućnosti u popisima. */
  wines: Wine[];
  byWine: Map<string, Review[]>;
  /** Kad se promijeni, otvoreno polje se zatvori bez ikakvog prijelaza (npr. dok se kartica ne vidi). */
  closeKey?: number;
};

/** Okvir ispod retka: popis mogućnosti, prijedlozi ili kotačić otvorenog polja. */
function Panel({ children, reveal }: { children: React.ReactNode; reveal?: boolean }) {
  const plain = usePlain();
  const fills = useFills();
  const lines = useLines();
  return (
    <View
      ref={(el) => {
        const node = el as unknown as HTMLElement | null;
        if (!WEB || !node || !node.animate || node.dataset.shown) return;
        node.dataset.shown = '1';
        play(node, [{ opacity: 0, transform: 'translateY(-6px)' }, { opacity: 1, transform: 'none' }], { duration: 170, easing: 'ease-out' });
        // popis ili kotačić ne smije ostati ispod ruba zaslona: stranica se do njega mekano i polako pomakne
        if (reveal) requestAnimationFrame(() => glideIntoView(node));
      }}
      testID="search-panel"
      {...boxed(plain)}
      style={{ borderRadius: 18, borderWidth: 1, borderColor: lines.box, backgroundColor: fills.box(), paddingVertical: 10, paddingHorizontal: 10, gap: 8 }}
    >
      {children}
    </View>
  );
}

export const WineSearch = React.memo(function WineSearch({ fields, onChange, onReset, canReset, wines, byWine, closeKey }: Props) {
  const { t, lang } = useT();
  const pal = usePal();
  // (cijena se bira u odabranoj valuti: natpisi prate promjenu valute)
  const money0 = useApp((s) => s.currency);
  const fonts = useFontsTick();
  const cur = useRef(fields);
  const change = useRef(onChange);
  useEffect(() => {
    cur.current = fields;
    change.current = onChange;
  });
  // promjena bez prijelaza: dok se polja zatvaraju nevidljivo (kartica skrivena), ništa se ne smije pretapati
  const [still, setStill] = useState(false);
  const set = useCallback((k: FieldKey, v: string) => {
    setStill(false);
    change.current({ ...cur.current, [k]: v });
  }, []);

  // otvoreno polje: u njega se piše ili je ispod njega popis / kotačić
  const [open, setOpen] = useState<FieldKey | null>(null);
  const openNow = useRef<FieldKey | null>(null);
  useEffect(() => {
    openNow.current = open;
  });
  // kartica je skrivena: otvoreno polje se zatvori (pri povratku je već zatvoreno)
  const [seenClose, setSeenClose] = useState(closeKey);
  if (closeKey !== seenClose) {
    setSeenClose(closeKey);
    setOpen(null);
    setStill(true);
  }
  const root = useRef<ViewInstance>(null);
  useLayoutEffect(() => {
    // (i tipkovnica: polje u koje se pisalo više nije u fokusu)
    const el = root.current as unknown as HTMLElement | null;
    const a = WEB && typeof document !== 'undefined' ? (document.activeElement as HTMLElement | null) : null;
    if (el && a && a !== document.body && el.contains?.(a)) a.blur();
  }, [closeKey]);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stopTimer = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };
  useEffect(() => stopTimer, []);
  // popisi za prijedloge slažu se kad se tražilica prvi put dotakne ili kad aplikacija miruje
  const [armed, setArmed] = useState(false);
  // (nakon što stigne cijela baza vina, popisi se slože unaprijed kad aplikacija miruje – prvi dodir tada ne čeka
  // ~60 ms slaganja 10 000 vina, a na slabijem uređaju i do pola sekunde)
  const catalogReady = useApp((s) => s.catalogState === 'ready');
  useEffect(() => {
    if (armed || !catalogReady) return;
    return whenIdle(() => setArmed(true), 4000, 20000);
  }, [armed, catalogReady]);
  const index = useMemo(() => (armed ? searchIndex(wines, byWine) : null), [armed, wines, byWine]);
  // širina tražilice: prije mjerenja procjena iz širine prozora (kartica ima 20 px ruba)
  const [measured, setWidth] = useState(0);
  const win = useWindowDimensions().width;
  const width = measured || Math.max(0, Math.min(win, MAX_W) - 40);

  const toggle = useCallback((k: FieldKey) => {
    stopTimer();
    setArmed(true);
    setStill(false);
    Keyboard.dismiss();
    setOpen((o) => (o === k ? null : k));
  }, []);
  const focusChange = useCallback((k: FieldKey, on: boolean) => {
    stopTimer();
    if (on) {
      setArmed(true);
      setStill(false);
      setOpen(k);
      return;
    }
    // (dodir na prijedlog prvo makne fokus s polja – prijedlozi zato ostanu još trenutak)
    timer.current = setTimeout(() => {
      if (openNow.current === k) setOpen(null);
    }, 240);
  }, []);
  const pick = useCallback(
    (k: FieldKey, v: string) => {
      stopTimer();
      set(k, v);
      Keyboard.dismiss();
      setOpen(null);
    },
    [set],
  );
  // stalne funkcije po polju: upis u jedno polje ne crta iznova ostalih sedam
  const fns = useMemo(() => {
    const out = {} as Record<FieldKey, { set: (v: string) => void; clear: () => void; toggle: () => void; focus: (on: boolean) => void }>;
    ORDER.forEach((k) => {
      out[k] = { set: (v) => set(k, v), clear: () => set(k, ''), toggle: () => toggle(k), focus: (on) => focusChange(k, on) };
    });
    return out;
  }, [set, toggle, focusChange]);

  // prijedlozi za polje u koje se piše (s malom odgodom: slovo se u polju vidi odmah)
  const typing = open === 'name' || open === 'producer' ? open : null;
  const typed = typing ? fields[typing] : '';
  const late = useDeferredValue(typed);
  const sug = useMemo(() => (index && typing ? suggest(typing === 'name' ? index.names : index.producers, late) : NO_SUGGEST), [index, typing, late]);
  // ponuđeni nastavak vrijedi samo za točno ono što je sada napisano
  const ghost = late === typed ? sug.ghost : '';
  const best = late === typed ? sug.best : null;
  // prihvaćanje ponuđenog (dodir na nastavak ili tipka Traži): u polje ide cijeli naziv
  const accept = useCallback(() => {
    if (typing && best) pick(typing, best);
  }, [typing, best, pick]);

  const priceItems = useMemo(() => {
    const seen = new Set<string>();
    const out: HItem[] = [];
    for (const eur of PRICE_EUR) {
      const value = String(convert(eur));
      if (seen.has(value)) continue;
      seen.add(value);
      out.push({ value, big: priceText(value), small: t('orLess'), spoken: priceText(value) });
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [money0, lang]);
  // berbe: samo godine koje se među vinima stvarno pojavljuju (najnovije prve)
  const yearItems = useMemo(() => (index?.years || []).map((v) => ({ value: v, big: v, small: '', spoken: v })), [index]);
  const wheelItems = (k: FieldKey): HItem[] => (k === 'year' ? yearItems : k === 'alc' ? ALC_VALUES.map((v) => ({ value: v, big: v, small: '%', spoken: v + ' %' })) : k === 'rating' ? RATING_VALUES.map((v) => ({ value: v, big: v, small: t('andUp'), spoken: v })) : priceItems);

  // kako se odabrana vrijednost vidi u polju
  const shown = (k: FieldKey): string => {
    const v = fields[k];
    if (!v) return '';
    if (k === 'type') return isWineType(v) ? WINE_TYPES.find((x) => x.id === v)?.[lang] || v : v;
    if (k === 'alc') return v + ' %';
    if (k === 'price') return priceText(v);
    return v;
  };
  const caption = (k: FieldKey) => (CAPTION[k] ? t(CAPTION[k]) : undefined);

  // najmanje širine polja: najdulji natpis (oba jezika), natpis iznad vrijednosti i najdulja vrijednost
  const slots = useMemo((): Slot[] => {
    const both = (key: Key) => [translate('hr', key), translate('en', key)];
    const { value: v, label: l, caption: c } = NARROW;
    // širina polja u kojoj tekst širine `tw` stane uz križić (obrub 2 px, pola piksela zaokruživanja)
    const forValue = (tw: number) => Math.ceil(tw + v.side + v.reserve + 3.5);
    const narrow = (k: FieldKey, values: string[]) => {
      // natpis praznog polja (lijevo razmak, desno znak popisa), natpis iznad vrijednosti i vrijednost (desno križić)
      const lw = Math.max(...both(LABEL[k]).map((x) => textWidth(x, 14, 500, fonts)));
      const cw = Math.max(...both(CAPTION[k] || LABEL[k]).map((x) => textWidth(x.toUpperCase(), 9.5, 700, fonts, c.spacing)));
      const vw = Math.max(...values.map((x) => textWidth(x, 16, 700, fonts)));
      return Math.max(Math.ceil(lw + l.side + l.reserve + 2.5), Math.ceil(cw + 2 * c.side + 2.5), forValue(vw));
    };
    const values: Partial<Record<FieldKey, string[]>> = {
      type: WINE_TYPES.flatMap((x) => [x.hr, x.en]),
      year: YEARS,
      alc: ALC_VALUES.map((x) => x + ' %'),
      rating: RATING_VALUES,
      price: PRICE_EUR.map((eur) => priceText(String(convert(eur))))
    };
    // Sorta: najdulji naziv sorte mora stati cijeli (najmanje VALUE_MIN px, po potrebi u dva retka), a udobno je
    // kad stane u jednom retku punom veličinom
    const sortMin = Math.max(...GRAPES.map((g) => valueRoom(g, fonts)));
    const sortComfy = Math.max(...GRAPES.map((g) => textWidth(g, 16, 700, fonts)));
    return ORDER.map((k) => {
      const list = values[k];
      if (list) return { k, min: narrow(k, list), comfy: 0, wide: false };
      if (k === 'sort') return { k, min: Math.max(narrow(k, []), forValue(sortMin)), comfy: forValue(sortComfy), wide: true };
      return { k, min: WIDE_MIN, comfy: WIDE_COMFY, wide: true };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fonts, money0]);
  const rows = useMemo(() => arrange(slots, width), [slots, width]);

  const dirty = canReset ?? hasFields(fields);
  const reset = () => {
    stopTimer();
    setStill(false);
    Keyboard.dismiss();
    setOpen(null);
    onReset();
  };

  // sadržaj ispod retka u kojem je otvoreno polje
  const panelFor = (k: FieldKey) => {
    if (TYPED.includes(k)) {
      if (!sug.list.length) return null;
      return (
        <Panel>
          {sug.fuzzy ? <Hint size={12}>{t('didYouMean')}</Hint> : null}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6 }}>
            {sug.list.map((s) => <Chip key={s} small wrap label={s} onPress={() => pick(k, s)} />)}
          </View>
        </Panel>
      );
    }
    if (WHEELS.includes(k)) {
      const items = wheelItems(k);
      if (!items.length) return null;
      // stane li kotačić, vrijednost u sredini je odabrana; dodir na nju je potvrdi i zatvori kotačić
      return (
        <Panel reveal>
          <HWheel key={k} items={items} value={fields[k]} start={START[k] || items[Math.min(3, items.length - 1)].value} onPick={(v) => set(k, v)} onConfirm={(v) => pick(k, v)} width={Math.max(200, Math.min(340, width - 22))} itemWidth={k === 'price' ? 96 : 80} fontSize={k === 'price' ? 17 : 20} color={C.text} accent={pal.selText} label={t(LABEL[k])} />
        </Panel>
      );
    }
    const options: { value: string; label: string }[] = k === 'type' ? WINE_TYPES.map((x) => ({ value: x.id, label: x[lang] })) : (index?.sorts || []).map((v) => ({ value: v, label: v }));
    if (!options.length) return null;
    const value = fields[k];
    const same = (a: string, b: string) => a === b || norm(a) === norm(b);
    // (mogućnosti su poravnate po sredini, ne uz lijevi rub)
    const chips = (
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6 }}>
        {options.map((o) => {
          const on = !!value && same(value, o.value);
          return <Chip key={o.value} small wrap label={o.label} on={on} onPress={() => pick(k, on ? '' : o.value)} />;
        })}
      </View>
    );
    return (
      <Panel reveal>
        {options.length > 12 ? (
          <ScrollView style={{ maxHeight: 196, marginHorizontal: -ROOM }} nestedScrollEnabled keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: ROOM }}>
            {chips}
          </ScrollView>
        ) : (
          chips
        )}
      </Panel>
    );
  };

  return (
    <View ref={root} {...mark('polja')} style={{ gap: 6 }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <SearchIcon size={28} color={pal.selText} />
          <Label>{t('searchBy').toUpperCase()}</Label>
        </View>
        <Pressable
          onPress={reset}
          disabled={!dirty}
          accessibilityRole="button"
          accessibilityLabel={t('searchReset')}
          accessibilityState={{ disabled: !dirty }}
          style={({ pressed }) => ({ width: 44, height: 44, marginRight: -8, alignItems: 'center', justifyContent: 'center', opacity: !dirty ? 0.35 : pressed ? 0.6 : 1, ...RESET_BUTTON })}
        >
          <ResetIcon size={28} color={pal.selText} idle={!dirty} />
        </Pressable>
      </View>
      <View style={{ gap: GAP }}>
        {rows.map((row, ri) => {
          // okvir (kotačić, popis, prijedlozi) je odmah ispod retka u kojem je otvoreno polje
          const panel = open && row.some((c) => c.k === open) ? panelFor(open) : null;
          return (
            <React.Fragment key={ri}>
              <View style={{ flexDirection: 'row', gap: GAP }}>
                {row.map(({ k, style }) =>
                  TYPED.includes(k) ? (
                    <FieldChip key={k} label={t(LABEL[k])} value={fields[k]} onChangeText={fns[k].set} maxLength={MAX[k]} ghost={typing === k ? ghost : ''} onAccept={accept} onFocusChange={fns[k].focus} still={still} style={style} />
                  ) : (
                    <PickChip key={k} label={t(LABEL[k])} caption={caption(k)} value={shown(k)} open={open === k} onPress={fns[k].toggle} onClear={fns[k].clear} compact still={still} valueMax={k === 'type' ? 14.5 : 16} style={style} />
                  ),
                )}
              </View>
              {panel}
            </React.Fragment>
          );
        })}
      </View>
    </View>
  );
});
