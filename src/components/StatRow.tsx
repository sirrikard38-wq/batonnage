import React, { memo, useCallback, useMemo } from 'react';
import { Pressable, View } from 'react-native';
import { Item, Lang, tr } from '../data/form';
import { WINE_COLOURS } from '../data/glasses';
import { valueLabel } from '../logic/criteria';
import type { ItemStat } from '../logic/stats';
import { C } from '../theme';
import { PourStage, PourTitle, stageOpen } from './Spill';
import { T, usePal } from './ui';
import { GrapeBar, Vine, VineSlot } from './Vine';

const unitFor = (lang: Lang) => (n: number) => {
  if (lang === 'en') return n === 1 ? 'analysis' : 'analyses';
  const a = n % 10;
  const b = n % 100;
  return a >= 2 && a <= 4 && !(b >= 12 && b <= 14) ? 'analize' : 'analiza';
};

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
 * Jedna stavka na stranici vina: medijan svih recenzija i loza s grozdovima odgovora.
 * Crta se iznova samo kad se promijeni nešto njezino (odgovori, faza ikone, boja) – listanje kategorija je ne dira.
 */
export const StatRow = memo(function StatRow({ item, stat, filtered, stage, onToggle, lang, noData, colour, vineW }: { item: Item; stat: ItemStat; filtered: boolean; /** faza ikone boce i čaše (0–3); detalji su otvoreni u fazama 1 i 3 */ stage: PourStage; /** dodir na naziv: sljedeća faza te stavke */ onToggle: (key: string) => void; lang: Lang; noData: string; colour: string; /** širina loze (poznata unaprijed, pa se ne mjeri) */ vineW?: number }) {
  const toggle = useCallback(() => onToggle(item.key), [onToggle, item.key]);
  const slots = useMemo(() => slotsFor(item, stat, lang), [item, stat, lang]);
  const unit = useMemo(() => unitFor(lang), [lang]);
  const open = stageOpen(stage);
  const pal = usePal();
  const n = stat.n;
  const median = stat.isMulti ? stat.shares.slice(0, 5).map((s) => valueLabel(item.key, s.id, lang)).join(' · ') : stat.top ? valueLabel(item.key, stat.top, lang) : '';
  return (
    <View style={{ width: '100%', paddingBottom: 12 }}>
      <Pressable onPress={toggle} accessibilityRole="button" accessibilityState={{ expanded: open }} style={{ alignItems: 'center', gap: 6, paddingTop: 4, paddingBottom: 12 }}>
        {/* naziv s bocom i čašom – ista ikona u četiri koraka kao u analizi */}
        <PourTitle label={tr(item.label, lang)} stage={stage} ink={pal.text} wine={pal.sel} size={20} onPress={toggle} icon={n > 0} />
        <T size={stat.isMulti ? 14 : 15} w={700} color={filtered ? pal.selText : pal.text} center>{n ? median : noData}</T>
      </Pressable>
      <Vine slots={slots} colour={colour} sel={pal.sel} selText={pal.selText} muted={pal.muted} total={n} unit={unit} width={vineW} />
      {open && n ? (
        <View style={{ gap: 8, paddingTop: 12 }}>
          {(stat.isMulti
            ? stat.shares.map((s, i) => ({ id: s.id, pct: s.pct, label: s.pct + ' %', on: i < 3 }))
            : stat.counts.map((c) => ({ id: c.id, pct: Math.round((c.n / n) * 100), label: `${c.n} · ${Math.round((c.n / n) * 100)} %`, on: c.id === stat.top }))
          )
            // najčešći odgovor na vrhu
            .map((x, i) => ({ ...x, i }))
            .sort((a, b) => b.pct - a.pct || a.i - b.i)
            .map((x) => (
            <View key={x.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <T size={12} color={x.on ? pal.text : pal.muted} style={{ width: 120 }}>{valueLabel(item.key, x.id, lang)}</T>
              <GrapeBar pct={x.pct} colour={(item.key === 'boja' && WINE_COLOURS[x.id]) || colour} on={x.on} sel={pal.sel} />
              <T size={12} color={C.muted} style={{ width: 64, textAlign: 'right' }}>{x.label}</T>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
});
