import React from 'react';
import { Pressable, View } from 'react-native';
import { Item, Lang, tr } from '../data/form';
import { valueLabel } from '../logic/criteria';
import type { ItemStat } from '../logic/stats';
import { C } from '../theme';
import { H, Row, T } from './ui';

/** Jedna stavka na stranici vina: medijan svih recenzija i raspodjela odgovora. */
export function StatRow({ item, stat, filtered, open, onToggle, lang, noData, filterTag }: { item: Item; stat: ItemStat; filtered: boolean; open: boolean; onToggle: () => void; lang: Lang; noData: string; filterTag: string }) {
  const n = stat.n;
  const median = stat.isMulti ? stat.shares.slice(0, 2).map((s) => valueLabel(item.key, s.id, lang)).join(', ') : stat.top ? valueLabel(item.key, stat.top, lang) : '';
  return (
    <View style={{ borderBottomWidth: 1, borderColor: C.line, paddingBottom: 10, width: '100%' }}>
      <Pressable onPress={onToggle} accessibilityRole="button" accessibilityState={{ expanded: open }} style={{ alignItems: 'center', gap: 6, paddingVertical: 4 }}>
        <Row gap={8} center>
          <H size={20}>{tr(item.label, lang)}</H>
          {filtered ? (
            <View style={{ borderWidth: 1, borderColor: C.gold, borderRadius: 999, paddingHorizontal: 7, paddingVertical: 1 }}>
              <T size={10} color={C.gold} w={700} style={{ letterSpacing: 1.2 }}>{filterTag}</T>
            </View>
          ) : null}
        </Row>
        <T size={15} w={700} color={filtered ? C.gold : C.text}>{n ? median : noData}</T>
        {n && !stat.isMulti ? (
          <View style={{ flexDirection: 'row', width: '72%', height: 6, gap: 3 }}>
            {stat.counts.filter((c) => c.n > 0).map((c) => (
              <View key={c.id} style={{ flexGrow: c.n, flexBasis: 0, borderRadius: 3, backgroundColor: c.id === stat.top ? C.gold : C.line2 }} />
            ))}
          </View>
        ) : null}
        {n && stat.isMulti ? <T size={12} color={C.muted} center>{stat.shares.slice(0, 3).map((s) => `${valueLabel(item.key, s.id, lang)} ${s.pct} %`).join(' · ')}</T> : null}
      </Pressable>
      {open && n ? (
        <View style={{ gap: 6, paddingTop: 6 }}>
          {(stat.isMulti ? stat.shares.map((s) => ({ id: s.id, pct: s.pct, label: s.pct + ' %', on: stat.shares.indexOf(s) < 3 })) : stat.counts.map((c) => ({ id: c.id, pct: Math.round((c.n / n) * 100), label: `${c.n} · ${Math.round((c.n / n) * 100)} %`, on: c.id === stat.top }))).map((x) => (
            <View key={x.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <T size={12} color={x.on ? C.text : C.muted} style={{ width: 120 }}>{valueLabel(item.key, x.id, lang)}</T>
              <View style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: C.line }}>
                <View style={{ width: `${x.pct}%`, height: 6, borderRadius: 3, backgroundColor: x.on ? C.gold : '#6E5468' }} />
              </View>
              <T size={12} color={C.muted} style={{ width: 64, textAlign: 'right' }}>{x.label}</T>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}
