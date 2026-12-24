import { platnoFont } from '../studio';
import React, { memo, useCallback, useMemo } from 'react';
import { Platform, Pressable, View } from 'react-native';
import { Item, Lang, tr } from '../data/form';
import { WINE_COLOURS } from '../data/glasses';
import { valueLabel } from '../logic/criteria';
import type { ItemStat } from '../logic/stats';
import { C, HEAD_FAMILY } from '../theme';
import { PourStage, PourTitle, stageOpen } from './Spill';
import { T, useFontsTick, usePal } from './ui';
import { GrapeBar, ICON_W, NAME_IN, Vine, vineSide, VineSlot } from './Vine';
import { useK } from '../textScale';

const unitFor = (lang: Lang) => (n: number) => {
  if (lang === 'en') return n === 1 ? 'analysis' : 'analyses';
  const a = n % 10;
  const b = n % 100;
  return a >= 2 && a <= 4 && !(b >= 12 && b <= 14) ? 'analize' : 'analiza';
};

// mjerilo širine naziva stavke (DM Serif Display), zapamćeno po fontu, veličini i tekstu
let meter: CanvasRenderingContext2D | null | undefined;
const widths = new Map<string, number>();
function titleWidth(text: string, size: number, fontsTick: number): number {
  if (Platform.OS !== 'web' || typeof document === 'undefined' || !text) return 0;
  // (kad se učita font, mjeri se iznova: zamjenski font ima drugačiju širinu)
  const key = `${fontsTick}|${size}|${text}`;
  const hit = widths.get(key);
  if (hit !== undefined) return hit;
  if (meter === undefined) meter = document.createElement('canvas').getContext('2d');
  if (!meter) return 0;
  meter.font = `400 ${size}px ${platnoFont(HEAD_FAMILY)}`;
  const w = meter.measureText(text).width;
  if (widths.size > 300) widths.clear();
  widths.set(key, w);
  return w;
}

/** Grozdovi za lozu: ljestvica pokazuje sve stupnjeve, ostalo samo dane odgovore. */
function slotsFor(item: Item, stat: ItemStat, lang: Lang): VineSlot[] {
  if (!stat.n) return [];
  const own = (id: string) => (item.key === 'boja' ? WINE_COLOURS[id] : undefined);
  if (stat.isMulti) {
    return stat.shares.slice(0, 5).map((s, i) => ({ id: s.id, label: valueLabel(item.key, s.id, lang), n: stat.counts.find((c) => c.id === s.id)?.n ?? 0, pct: s.pct, on: i === 0, colour: own(s.id) }));
  }
  let list = item.ordinal ? stat.counts : stat.counts.filter((c) => c.n > 0);
  if (list.length > 6) {
    const keep = [...list].sort((a, b) => b.n - a.n).slice(0, 6).map((c) => c.id);
    list = list.filter((c) => keep.includes(c.id));
  }
  return list.map((c) => ({ id: c.id, label: valueLabel(item.key, c.id, lang), n: c.n, pct: Math.round((c.n / stat.n) * 100), on: c.id === stat.top, colour: own(c.id) }));
}

/**
 * Jedna stavka na stranici vina: naziv s medijanom svih recenzija i njezin dio loze-puzavice s grozdovima odgovora.
 * Stavke naizmjence počinju slijeva i zdesna: naziv je uz rub s kojeg loza dolazi, a njegov dio loze (kordonac)
 * izlazi ispod njega – na prvi pogled se vidi koji grozdovi pripadaju kojoj stavci.
 * Crta se iznova samo kad se promijeni nešto njezino (odgovori, faza ikone, boja, mjesto na stranici) – listanje
 * kategorija je ne dira.
 */
export const StatRow = memo(function StatRow({ item, stat, filtered, stage, onToggle, lang, noData, colour, vineW, idx, count }: { item: Item; stat: ItemStat; filtered: boolean; /** faza ikone boce i čaše (0–3); detalji su otvoreni u fazama 1 i 3 */ stage: PourStage; /** dodir na naziv: sljedeća faza te stavke */ onToggle: (key: string) => void; lang: Lang; noData: string; colour: string; /** širina retka (poznata unaprijed, pa se ne mjeri) */ vineW: number; /** redni broj stavke na stranici i broj stavki (loza ide kroz sve) */ idx: number; count: number }) {
  const kk = useK();
  const toggle = useCallback(() => onToggle(item.key), [onToggle, item.key]);
  const slots = useMemo(() => slotsFor(item, stat, lang), [item, stat, lang]);
  const unit = useMemo(() => unitFor(lang), [lang]);
  const open = stageOpen(stage);
  const pal = usePal();
  const n = stat.n;
  const median = stat.isMulti ? stat.shares.slice(0, 5).map((s) => valueLabel(item.key, s.id, lang)).join(' · ') : stat.top ? valueLabel(item.key, stat.top, lang) : '';
  const left = vineSide(idx) === 'l';
  // Naziv je u jednom retku uz svoj dio loze: ako je dulji od mjesta (uzak zaslon, dug naziv), slova se smanje
  // koliko treba (najviše do 15 px). Naziv smije biti najviše 72 % svog okvira (PourTitle), a desno od njega su
  // boca i čaša – okvir je zato toliko širok da naziv stane do ruba retka (s ikonom).
  const label = tr(item.label, lang);
  const fonts = useFontsTick();
  const room = Math.max(100, vineW - NAME_IN - ICON_W - 8);
  const natural = titleWidth(label, 20, fonts);
  const size = natural > room ? Math.max(15, Math.floor(((20 * room) / natural) * 10) / 10) : 20;
  const titleBox = (room + 2) / 0.72;
  const header = (
    // naziv uz rub s kojeg loza dolazi (ona prolazi pokraj njega i ispod njega skreće u kordonac); boca i čaša desno
    <Pressable onPress={toggle} accessibilityRole="button" accessibilityState={{ expanded: open }} style={{ alignItems: left ? 'flex-start' : 'flex-end', gap: 2, paddingTop: 14 }}>
      <View style={{ width: titleBox, marginLeft: left ? NAME_IN : 0, marginRight: left ? 0 : NAME_IN + ICON_W, alignItems: left ? 'flex-start' : 'flex-end' }}>
        <PourTitle label={label} stage={stage} ink={pal.text} wine={pal.sel} size={size} onPress={toggle} icon={n > 0} align={left ? 'left' : 'right'} />
      </View>
      <T size={stat.isMulti ? 14 : 15} w={700} color={filtered ? pal.selText : pal.text} style={{ marginLeft: left ? NAME_IN : 12, marginRight: left ? 12 : NAME_IN + ICON_W, textAlign: left ? 'left' : 'right' }}>
        {n ? median : noData}
      </T>
    </Pressable>
  );
  return (
    <Vine slots={slots} colour={colour} sel={pal.sel} selText={pal.selText} muted={pal.muted} total={n} unit={unit} width={vineW} seed={item.key} idx={idx} count={count} header={header}>
      {open && n ? (
        // uvučeno od rubova: uz rub prolazi loza prema sljedećoj stavci
        <View style={{ gap: 8, paddingTop: 2, paddingBottom: 8, marginHorizontal: 16 }}>
          {(stat.isMulti
            ? stat.shares.map((s, i) => ({ id: s.id, pct: s.pct, label: s.pct + ' %', on: i < 3 }))
            : stat.counts.map((c) => ({ id: c.id, pct: Math.round((c.n / n) * 100), label: `${c.n} · ${Math.round((c.n / n) * 100)} %`, on: c.id === stat.top }))
          )
            // najčešći odgovor na vrhu
            .map((x, i) => ({ ...x, i }))
            .sort((a, b) => b.pct - a.pct || a.i - b.i)
            .map((x) => (
            <View key={x.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <T size={12} color={x.on ? pal.text : pal.muted} style={{ width: 120 * kk }}>{valueLabel(item.key, x.id, lang)}</T>
              <GrapeBar pct={x.pct} colour={(item.key === 'boja' && WINE_COLOURS[x.id]) || colour} on={x.on} sel={pal.sel} />
              <T size={12} color={C.muted} style={{ width: 64 * kk, textAlign: 'right' }}>{x.label}</T>
            </View>
          ))}
        </View>
      ) : null}
    </Vine>
  );
});
