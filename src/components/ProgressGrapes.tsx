import React, { useLayoutEffect, useRef } from 'react';
import { Platform, View } from 'react-native';
import Svg, { G, Path } from 'react-native-svg';
import { mark } from '../data/savjeti';
import { grapeCluster, outline, stemPath } from '../logic/grapes';
import { makeBunch, shapeOf } from './bunchMorph';

const WEB = Platform.OS === 'web';
const LEAF = 'M0 0C-3-1.5-7-2-8.5-6C-6.5-6.2-6.6-8.4-7.4-10.4C-4.6-9.6-3.4-11.4-2.2-13.6C-1-11.6 1-11.6 2.2-13.6C3.4-11.4 4.6-9.6 7.4-10.4C6.6-8.4 6.5-6.2 8.5-6C7-2 3-1.5 0 0Z';
const VEINS = 'M0 0V-10.5M0-4.6L-5-8M0-4.6L5-8';
const LINE = 'rgba(245,237,230,0.65)';
// prostor u kojem se grozd crta (u njegovim mjerama, od uporišta): stalan, da se pri pretvorbi ništa ne pomakne
const ROOM = { w: 130, h: 130, out: 12 };

type Props = { n: number; done: number; color: string; seed: number; side: -1 | 1; /** stoji na svom mjestu i raste uvis (inače visi) */ up?: boolean; scale?: number };
/**
 * Ispunjenost kategorije kao grozd: svaka bobica je jedna podkategorija, prazna je samo obris, ispunjena je puna boja
 * vina bez sjena i odsjaja, a kad se sve popuni, na vrhu izraste list (vlasnik, 23. 12.). Kad se broj podkategorija promijeni
 * (razina, vrsta vina), grozd se u 2 s pretvori u novi (`bunchMorph.ts`).
 */
export const ProgressGrapes = React.memo(function ProgressGrapes(props: Props) {
  const { n, done, color, seed, side, up, scale = 1 } = props;
  const c = n > 0 ? grapeCluster(n, seed, side) : null;
  return (
    <View pointerEvents="none" aria-hidden style={{ width: 0, height: 0, alignItems: !up ? 'center' : side < 0 ? 'flex-start' : 'flex-end' }}>
      {/* (mjesto i veličina grozda – za savjete; crta ga sloj ispod) */}
      <View {...mark('grozd')} style={[{ position: 'absolute', width: c ? c.w * scale : 0, height: c ? c.h * scale : 0 }, up ? { bottom: 0 } : { top: 0 }]}>
        {!WEB && c ? <Bunch n={n} done={done} color={color} seed={seed} side={side} scale={scale} /> : null}
      </View>
      {WEB ? <LiveBunch {...props} scale={scale} /> : null}
    </View>
  );
});

function LiveBunch({ n, done, color, seed, side, up, scale = 1 }: Props) {
  const root = useRef<SVGGElement>(null);
  const bunch = useRef<{ key: string; draw: ReturnType<typeof makeBunch> } | null>(null);
  useLayoutEffect(() => {
    if (!root.current) return;
    const key = `${n}|${seed}|${side}|${up}`;
    const b = (bunch.current ??= { key: '', draw: makeBunch(root.current, `rotate(${side * -68}) scale(0.86)`) });
    b.draw.show(shapeOf(n > 0 ? grapeCluster(n, seed, side) : null, side, up), done, b.key === key);
    b.key = key;
  }, [n, done, seed, side, up]);
  useLayoutEffect(() => () => bunch.current?.draw.stop(), []);
  const x = !up ? -ROOM.w / 2 : side < 0 ? -ROOM.out : ROOM.out - ROOM.w;
  const y = up ? ROOM.out - ROOM.h : -ROOM.out;
  return (
    <svg viewBox={`${x} ${y} ${ROOM.w} ${ROOM.h}`} style={{ position: 'absolute', left: x * scale, top: y * scale, width: ROOM.w * scale, height: ROOM.h * scale, overflow: 'visible', pointerEvents: 'none' }}>
      <g ref={root} fill={color} stroke={LINE} strokeWidth={1.3} style={{ transition: 'fill 500ms ease' }}>
        <path fill="none" strokeWidth={1.4} strokeLinecap="round" />
        <g stroke="none">
          <path d={LEAF} fill="#7B9A54" />
          <path d={VEINS} stroke="rgba(214,230,170,0.7)" strokeWidth={0.7} fill="none" />
        </g>
      </g>
    </svg>
  );
}

/** Izvan weba: isti grozd, bez pretvorbe. */
const Bunch = React.memo(function Bunch({ n, done, color, seed, side, scale }: { n: number; done: number; color: string; seed: number; side: -1 | 1; scale: number }) {
  const c = grapeCluster(n, seed, side);
  return (
    <Svg width={c.w * scale} height={c.h * scale} viewBox={`0 0 ${c.w} ${c.h}`} style={{ overflow: 'visible' }}>
      <Path d={stemPath(c.stem)} stroke={LINE} strokeWidth={1.4} strokeLinecap="round" fill="none" />
      <G opacity={done >= n ? 1 : 0}>
        <G transform={`translate(${c.leaf.x} ${c.leaf.y}) rotate(${side * -68}) scale(0.86)`}>
          <Path d={LEAF} fill="#7B9A54" />
          <Path d={VEINS} stroke="rgba(214,230,170,0.7)" strokeWidth={0.7} fill="none" />
        </G>
      </G>
      {c.berries.map((b, i) => (
        <Path key={i} d={outline(b)} fill={i < done ? color : 'none'} stroke={LINE} strokeWidth={1.3} />
      ))}
    </Svg>
  );
});
