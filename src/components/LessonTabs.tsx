import React, { useEffect, useRef, useState } from 'react';
import { NativeScrollEvent, NativeSyntheticEvent, Pressable, ScrollView, ScrollViewInstance, Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { body, C } from '../theme';
import type { PosChannel } from './parts';
import { usePal } from './ui';

const H = 34;
const GAP = 6;

/**
 * Nazivi kategorija s pozadinom koja klizi razmjerno povlačenju stranica.
 * Gdje pozadina prelazi preko slova, ona postaju tamna (drugi sloj teksta, odrezan na pozadinu).
 */
export function LessonTabs({ labels, index, pos, onPick }: { labels: string[]; index: number; pos: PosChannel; onPick: (i: number) => void }) {
  const pal = usePal();
  const [p, setP] = useState<number | null>(null);
  const [box, setBox] = useState<{ x: number; w: number }[]>([]);
  const ref = useRef<ScrollViewInstance>(null);
  // rubovi: koliko je odskrolano i koliko je sadržaja, da se zna ima li još naziva lijevo ili desno
  const [sx, setSx] = useState(0);
  const [cw, setCw] = useState(0);
  const [vw, setVw] = useState(0);
  useEffect(() => pos.sub(setP), [pos]);

  // drži odabranu kategoriju u vidnom polju
  useEffect(() => {
    const b = box[index];
    if (b) ref.current?.scrollTo({ x: Math.max(0, b.x - 24), animated: true });
  }, [index, box]);

  const at = Math.max(0, Math.min(labels.length - 1, p ?? index));
  const i0 = Math.floor(at);
  const f = at - i0;
  const a = box[i0];
  const b = box[Math.min(labels.length - 1, i0 + 1)] || a;
  const x = a ? a.x + (b.x - a.x) * f : 0;
  const w = a ? a.w + (b.w - a.w) * f : 0;

  const chip = (l: string, i: number, top: boolean) => (
    <Pressable
      key={i}
      onPress={top ? undefined : () => onPick(i)}
      accessibilityRole={top ? undefined : 'button'}
      accessibilityState={top ? undefined : { selected: i === index }}
      onLayout={
        top
          ? undefined
          : (e) => {
              const { x: cx, width: cw } = e.nativeEvent.layout;
              setBox((bs) => (bs[i] && bs[i].x === cx && bs[i].w === cw ? bs : Object.assign([...bs], { [i]: { x: cx, w: cw } })));
            }
      }
      style={{ height: H, paddingHorizontal: 12, borderRadius: H / 2, borderWidth: 1, borderColor: top ? 'transparent' : C.chipLine, alignItems: 'center', justifyContent: 'center' }}
    >
      <Text style={[body(600), { fontSize: 12.5, color: top ? pal.ink : pal.wine ? pal.text : C.text2 }]}>{l}</Text>
    </Pressable>
  );

  const moreLeft = sx > 2;
  const moreRight = sx + vw < cw - 2;
  const fade = (side: 'l' | 'r') => (
    <View pointerEvents="none" style={{ position: 'absolute', top: 0, bottom: 0, width: 44, [side === 'l' ? 'left' : 'right']: 0 }}>
      <Svg width={44} height={H} style={{ position: 'absolute', top: 0 }}>
        <Defs>
          <LinearGradient id={'tabfade' + side} x1={side === 'l' ? '0' : '1'} y1="0" x2={side === 'l' ? '1' : '0'} y2="0">
            <Stop offset="0" stopColor={C.bg} stopOpacity={1} />
            <Stop offset="0.45" stopColor={C.bg} stopOpacity={0.75} />
            <Stop offset="1" stopColor={C.bg} stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Rect x={0} y={0} width={44} height={H} fill={`url(#tabfade${side})`} />
      </Svg>
    </View>
  );
  return (
    <View onLayout={(e) => setVw(Math.round(e.nativeEvent.layout.width))}>
    <ScrollView
      ref={ref}
      horizontal
      showsHorizontalScrollIndicator={false}
      scrollEventThrottle={16}
      onScroll={(e: NativeSyntheticEvent<NativeScrollEvent>) => setSx(e.nativeEvent.contentOffset.x)}
      onContentSizeChange={(w) => setCw(Math.round(w))}
    >
      <View>
        <View style={{ flexDirection: 'row', gap: GAP }}>{labels.map((l, i) => chip(l, i, false))}</View>
        {a ? (
          <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: x, width: w, height: H, borderRadius: H / 2, backgroundColor: pal.sel, overflow: 'hidden' }}>
            <View style={{ position: 'absolute', top: 0, left: -x, flexDirection: 'row', gap: GAP }}>{labels.map((l, i) => chip(l, i, true))}</View>
          </View>
        ) : null}
      </View>
    </ScrollView>
    {moreLeft ? fade('l') : null}
    {moreRight ? fade('r') : null}
    </View>
  );
}
