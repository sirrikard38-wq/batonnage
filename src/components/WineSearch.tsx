import React, { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { Keyboard, Platform, Pressable, ScrollView, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { WINE_TYPES } from '../data/form';
import { Key, useT } from '../i18n';
import { convert, currency, money } from '../logic/money';
import type { Review, Wine } from '../logic/types';
import { FieldKey, hasFields, isWineType, norm, WineFields } from '../logic/wineFilter';
import { NO_SUGGEST, searchIndex, suggest } from '../logic/wineSuggest';
import { useApp } from '../store';
import { C } from '../theme';
import { HItem, HWheel } from './HWheel';
import { boxed, Chip, FieldChip, Label, PickChip, T, useLines, usePal, usePlain } from './ui';

// Tražilica vina: osam polja, po dva u retku.
//  · Naziv, Vinarija – upisuju se; dok se piše, polje nudi nastavak, a ispod su prijedlozi (i približni, kad se
//    pogriješi u pisanju);
//  · Vrsta, Sorta – dodir otvara popis mogućnosti ispod retka (u sredini);
//  · Berba, Postotak alkohola, Ocjena, Cijena – biraju se kotačićem (kao berba, alkohol i cijena u analizi).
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

/** Poništavanje tražilice: kružna strelica unatrag. */
export function ResetIcon({ size = 26, color = C.text }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M4.24 13.22 A7.8 7.8 0 1 0 6.49 6.89 L4.23 9.15" stroke={color} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <Path d="M4.23 4.6 V9.15 H8.8" stroke={color} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </Svg>
  );
}

const WEB = Platform.OS === 'web';
const ROWS: [FieldKey, FieldKey][] = [['name', 'producer'], ['type', 'sort'], ['year', 'alc'], ['rating', 'price']];
const TYPED: FieldKey[] = ['name', 'producer'];
const WHEELS: FieldKey[] = ['year', 'alc', 'rating', 'price'];
const LABEL: Record<FieldKey, Key> = { name: 'fName', sort: 'fSort', type: 'fType', producer: 'fProducer', year: 'fYear', alc: 'fAlc', rating: 'fRating', price: 'fPrice' };
const MAX: Partial<Record<FieldKey, number>> = { name: 60, producer: 40 };

// kotačići: alkohol 5–20 % u koracima od 0,5 %, ocjena 1,0–5,0 u koracima od 0,1, cijena u okruglim iznosima
const dec1 = (n: number) => n.toFixed(1).replace('.', ',');
const ALC_VALUES = Array.from({ length: 31 }, (_, k) => dec1(5 + k * 0.5));
const RATING_VALUES = Array.from({ length: 41 }, (_, k) => dec1(1 + k * 0.1));
const PRICE_EUR = [5, 10, 15, 20, 25, 30, 35, 40, 50, 60, 80, 100, 150];
// gdje kotačić stoji dok ništa nije odabrano
const START: Partial<Record<FieldKey, string>> = { alc: '13,0', rating: '3,5' };
// kotačić se nakon odabira sam zatvori (kad se više ne vrti)
const WHEEL_REST_MS = 1500;

type Props = {
  fields: WineFields;
  onChange: (f: WineFields) => void;
  onReset: () => void;
  /** Ima li se što poništiti (zadano: je li ijedno polje ispunjeno). */
  canReset?: boolean;
  /** Vina i njihove analize: iz njih se slažu prijedlozi pri upisu i mogućnosti u popisima. */
  wines: Wine[];
  byWine: Map<string, Review[]>;
};

/** Okvir ispod retka: popis mogućnosti, prijedlozi ili kotačić otvorenog polja. */
function Panel({ children, reveal }: { children: React.ReactNode; reveal?: boolean }) {
  const plain = usePlain();
  const lines = useLines();
  return (
    <View
      ref={(el) => {
        const node = el as unknown as HTMLElement | null;
        if (!WEB || !node || !node.animate || node.dataset.shown) return;
        node.dataset.shown = '1';
        node.animate([{ opacity: 0, transform: 'translateY(-6px)' }, { opacity: 1, transform: 'none' }], { duration: 170, easing: 'ease-out' });
        // popis ili kotačić ne smije ostati ispod ruba zaslona
        if (reveal) requestAnimationFrame(() => node.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' }));
      }}
      testID="search-panel"
      {...boxed(plain)}
      style={{ borderRadius: 18, borderWidth: 1, borderColor: lines.box, backgroundColor: plain ? 'transparent' : C.panel, paddingVertical: 10, paddingHorizontal: 10, gap: 8 }}
    >
      {children}
    </View>
  );
}

export const WineSearch = React.memo(function WineSearch({ fields, onChange, onReset, canReset, wines, byWine }: Props) {
  const { t, lang } = useT();
  const pal = usePal();
  // (cijena se bira u odabranoj valuti: natpisi prate promjenu valute)
  const money0 = useApp((s) => s.currency);
  const cur = useRef(fields);
  const change = useRef(onChange);
  useEffect(() => {
    cur.current = fields;
    change.current = onChange;
  });
  const set = useCallback((k: FieldKey, v: string) => change.current({ ...cur.current, [k]: v }), []);

  // otvoreno polje: u njega se piše ili je ispod njega popis / kotačić
  const [open, setOpen] = useState<FieldKey | null>(null);
  const openNow = useRef<FieldKey | null>(null);
  useEffect(() => {
    openNow.current = open;
  });
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stopTimer = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };
  useEffect(() => stopTimer, []);
  // popisi za prijedloge slažu se tek kad se tražilica prvi put dotakne
  const [armed, setArmed] = useState(false);
  const index = useMemo(() => (armed ? searchIndex(wines, byWine) : null), [armed, wines, byWine]);
  const [width, setWidth] = useState(0);

  const toggle = useCallback((k: FieldKey) => {
    stopTimer();
    setArmed(true);
    Keyboard.dismiss();
    setOpen((o) => (o === k ? null : k));
  }, []);
  const focusChange = useCallback((k: FieldKey, on: boolean) => {
    stopTimer();
    if (on) {
      setArmed(true);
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
  const spin = useCallback(
    (k: FieldKey, v: string) => {
      stopTimer();
      set(k, v);
      timer.current = setTimeout(() => {
        if (openNow.current === k) setOpen(null);
      }, WHEEL_REST_MS);
    },
    [set],
  );
  // stalne funkcije po polju: upis u jedno polje ne crta iznova ostalih sedam
  const fns = useMemo(() => {
    const out = {} as Record<FieldKey, { set: (v: string) => void; clear: () => void; toggle: () => void; focus: (on: boolean) => void }>;
    ROWS.flat().forEach((k) => {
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
      out.push({ value, big: money(eur), small: t('orLess'), spoken: money(eur) });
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
    if (k === 'price') {
      const c = currency();
      return c.pre ? c.sym + v : `${v} ${c.sym}`;
    }
    return v;
  };
  const caption = (k: FieldKey) => (k === 'rating' ? t('fRatingFrom') : k === 'price' ? t('fPriceTo') : undefined);

  const dirty = canReset ?? hasFields(fields);
  const reset = () => {
    stopTimer();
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
          {sug.fuzzy ? <T size={12} color={C.muted} center>{t('didYouMean')}</T> : null}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6 }}>
            {sug.list.map((s) => <Chip key={s} small label={s} onPress={() => pick(k, s)} />)}
          </View>
        </Panel>
      );
    }
    if (WHEELS.includes(k)) {
      const items = wheelItems(k);
      if (!items.length) return null;
      const value = fields[k];
      const at = items.some((i) => i.value === value) ? value : START[k] || items[Math.min(3, items.length - 1)].value;
      return (
        <Panel reveal>
          <HWheel items={items} value={at} onPick={(v) => spin(k, v)} width={Math.max(200, Math.min(340, width - 22))} itemWidth={k === 'price' ? 96 : 80} fontSize={k === 'price' ? 17 : 20} color={C.text} accent={pal.selText} label={t(LABEL[k])} />
          {!value ? <T size={11} color={C.muted} center>{t('wheelPick')}</T> : null}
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
          return <Chip key={o.value} small label={o.label} on={on} onPress={() => pick(k, on ? '' : o.value)} />;
        })}
      </View>
    );
    return (
      <Panel reveal>
        {options.length > 12 ? (
          <ScrollView style={{ maxHeight: 196 }} nestedScrollEnabled keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingVertical: 2 }}>
            {chips}
          </ScrollView>
        ) : (
          chips
        )}
      </Panel>
    );
  };

  return (
    <View style={{ gap: 6 }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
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
          style={({ pressed }) => ({ width: 44, height: 44, marginRight: -8, alignItems: 'center', justifyContent: 'center', opacity: !dirty ? 0.35 : pressed ? 0.6 : 1 })}
        >
          <ResetIcon size={26} color={dirty ? pal.selText : C.muted} />
        </Pressable>
      </View>
      <View style={{ gap: 8 }}>
        {ROWS.map((row) => {
          const panel = open && row.includes(open) ? panelFor(open) : null;
          return (
            <React.Fragment key={row[0]}>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {row.map((k) =>
                  TYPED.includes(k) ? (
                    <FieldChip key={k} label={t(LABEL[k])} value={fields[k]} onChangeText={fns[k].set} maxLength={MAX[k]} ghost={typing === k ? ghost : ''} onAccept={accept} onFocusChange={fns[k].focus} style={HALF} />
                  ) : (
                    <PickChip key={k} label={t(LABEL[k])} caption={caption(k)} value={shown(k)} open={open === k} onPress={fns[k].toggle} onClear={fns[k].clear} style={HALF} />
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

// dva polja u retku, jednako široka
const HALF = { flex: 1, minWidth: 0 } as const;
