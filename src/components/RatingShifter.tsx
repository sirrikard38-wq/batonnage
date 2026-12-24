import React, { useEffect, useRef, useState } from 'react';
import { GestureResponderEvent, View } from 'react-native';
import { Text } from './Txt';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';
import type { GlassShape } from '../data/glasses';
import { body, C, head, mix } from '../theme';
import { MiniGlass } from './Glass';
import { useFills } from './ui';

// Ocjena 0–5 s dvije decimale, kao mjenjač: bâtonnage štap stoji u lijevom utoru (cijeli broj, povlačenje gore-dolje
// skače po 0…5); povlačenjem udesno „prebaci” se u desni utor gdje gore-dolje bira decimale (,00 – ,99).
// Dok je u lijevom utoru, tanka isprekidana crta udesno pokazuje da se može dalje. Čaša se puni kako ocjena raste.

const GW = 170; // širina mjenjača
const GH = 210; // visina mjenjača
const SLOT_T = 22; // vrh utora
const SLOT_B = 168; // dno utora
const LX = 52; // lijevi utor (cijeli broj)
const RX = 128; // desni utor (decimale)
const PIVOT = { x: 90, y: 206 }; // oslonac štapa (dolje, između utora)
const STEP = (SLOT_B - SLOT_T) / 5;

/** Ocjena kako se prikazuje: uvijek dvije decimale (npr. 3,58). */
export const fmtRating = (v: number) => v.toFixed(2).replace('.', ',');
/** Ocjena zaokružena na dvije decimale. */
export const roundRating = (v: number) => Math.round(v * 100) / 100;

type Props = {
  shape: GlassShape;
  colour: string;
  ink: string;
  accent: string;
  /** null = još nije ocijenjeno */
  value: number | null;
  onChange: (v: number) => void;
};

export function RatingShifter({ shape, colour, ink, accent, value, onChange }: Props) {
  const fills = useFills();
  // (starije ocjene imaju tri decimale: mjenjač ih uzima zaokružene na dvije)
  const v = roundRating(value ?? 0);
  const int = Math.floor(v + 1e-9);
  const dec = Math.round((v - int) * 100);
  const [gear, setGear] = useState<'int' | 'dec'>('int');
  const st = useRef({ int, dec, gear, switched: false, dy0: 0, x0: 0, y0: 0 });
  const cur = useRef({ int, dec, gear, rated: value !== null });
  useEffect(() => {
    cur.current = { int, dec, gear, rated: value !== null };
  });
  const change = useRef(onChange);
  useEffect(() => {
    change.current = onChange;
  });
  const set = (i: number, d: number) => {
    const ii = Math.max(0, Math.min(5, i));
    const dd = ii === 5 ? 0 : Math.max(0, Math.min(99, d));
    change.current(roundRating(ii + dd / 100));
  };
  // povlačenje (dodir ili miš): gore-dolje mijenja vrijednost u utoru, jasan pomak udesno/ulijevo prebacuje utor
  // (touchAction none: povlačenje po mjenjaču ne lista prozor u kojem je)
  const responder = {
    onStartShouldSetResponder: () => true,
    onMoveShouldSetResponder: () => true,
    onResponderTerminationRequest: () => false,
    onResponderGrant: (e: GestureResponderEvent) => {
      st.current = { int: cur.current.int, dec: cur.current.dec, gear: cur.current.gear, switched: false, dy0: 0, x0: e.nativeEvent.pageX, y0: e.nativeEvent.pageY };
      if (!cur.current.rated) change.current(0);
    },
    onResponderMove: (e: GestureResponderEvent) => {
      const s = st.current;
      const dx = e.nativeEvent.pageX - s.x0;
      const gy = e.nativeEvent.pageY - s.y0;
      if (!s.switched && s.gear === 'int' && dx > 34 && s.int < 5) {
        s.gear = 'dec';
        s.switched = true;
        s.dy0 = gy;
        setGear('dec');
        return;
      }
      if (!s.switched && s.gear === 'dec' && dx < -34) {
        s.gear = 'int';
        s.switched = true;
        s.dy0 = gy;
        setGear('int');
        return;
      }
      const dy = gy - s.dy0;
      if (s.gear === 'int') set(s.int + Math.round(-dy / STEP), s.dec);
      else set(s.int, s.dec + Math.round(-dy * 0.25)); // decimale: 4 px ≈ jedna stotinka (lako se pogodi točna; za veći skok više poteza)
    }
  };

  // položaj glave štapa
  const ky = gear === 'int' ? SLOT_B - int * STEP : SLOT_B - (dec / 99) * (SLOT_B - SLOT_T);
  const kx = gear === 'int' ? LX : RX;
  const rated = value !== null;
  const line = mix(C.line2, ink, 0.25);
  return (
    <View style={{ alignItems: 'center', gap: 6 }}>
      <Text style={[head, { fontSize: 40, lineHeight: 46, color: ink }]}>
        <Text style={{ opacity: gear === 'int' ? 1 : 0.55 }}>{rated ? int : '–'}</Text>
        <Text style={{ opacity: gear === 'dec' ? 1 : 0.55 }}>{rated ? ',' + String(dec).padStart(2, '0') : ''}</Text>
      </Text>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 14 }}>
        <MiniGlass shape={shape} colour={colour} level={rated ? 0.08 + (0.84 * v) / 5 : 0} width={84} height={140} ink={ink} />
        <View {...responder} {...({ dataSet: { noswipe: '1' } } as object)} accessibilityRole="adjustable" accessibilityLabel={rated ? fmtRating(v) : '–'} style={{ width: GW, height: GH, cursor: 'grab', touchAction: 'none' } as object}>
          <Svg width={GW} height={GH}>
            {/* utori */}
            <Rect x={LX - 7} y={SLOT_T - 7} width={14} height={SLOT_B - SLOT_T + 14} rx={7} fill={fills.solid(C.panel2)} stroke={gear === 'int' ? accent : line} strokeWidth={1.2} />
            <Rect x={RX - 7} y={SLOT_T - 7} width={14} height={SLOT_B - SLOT_T + 14} rx={7} fill={fills.solid(C.panel2)} stroke={gear === 'dec' ? accent : line} strokeWidth={1.2} />
            {/* oznake 0…5 uz lijevi utor */}
            {[0, 1, 2, 3, 4, 5].map((n) => (
              <Line key={n} x1={LX - 14} x2={LX - 9} y1={SLOT_B - n * STEP} y2={SLOT_B - n * STEP} stroke={n === int && rated ? accent : line} strokeWidth={1.4} />
            ))}
            {/* obris crte udesno: odavde se može u decimale */}
            {gear === 'int' && int < 5 ? <Line x1={LX + 9} x2={RX - 9} y1={ky} y2={ky} stroke={accent} strokeOpacity={0.55} strokeWidth={1.4} strokeDasharray="4 4" /> : null}
            {gear === 'dec' ? <Line x1={LX + 9} x2={RX - 9} y1={SLOT_B - int * STEP} y2={SLOT_B - int * STEP} stroke={accent} strokeOpacity={0.35} strokeWidth={1.4} /> : null}
            {/* bâtonnage štap: lopatica uz oslonac, drška do glave u utoru */}
            <Line x1={PIVOT.x} y1={PIVOT.y - 10} x2={kx} y2={ky} stroke={ink} strokeWidth={3.2} strokeLinecap="round" />
            <Path d={`M${PIVOT.x - 3} ${PIVOT.y - 12} L${PIVOT.x - 9} ${PIVOT.y - 3} Q${PIVOT.x} ${PIVOT.y + 3} ${PIVOT.x + 9} ${PIVOT.y - 3} L${PIVOT.x + 3} ${PIVOT.y - 12} Z`} fill={ink} />
            <Circle cx={kx} cy={ky} r={10} fill={accent} stroke={ink} strokeWidth={1.5} />
            <Circle cx={kx - 3} cy={ky - 3} r={2.6} fill="#FFFFFF" fillOpacity={0.55} />
          </Svg>
          <Text style={[body(600), { position: 'absolute', left: LX - 30, top: SLOT_B - 8, fontSize: 10, color: C.muted }]}>0</Text>
          <Text style={[body(600), { position: 'absolute', left: LX - 30, top: SLOT_T - 8, fontSize: 10, color: C.muted }]}>5</Text>
          <Text style={[body(600), { position: 'absolute', left: RX + 12, top: SLOT_B - 8, fontSize: 10, color: C.muted }]}>,00</Text>
          <Text style={[body(600), { position: 'absolute', left: RX + 12, top: SLOT_T - 8, fontSize: 10, color: C.muted }]}>,99</Text>
        </View>
      </View>
    </View>
  );
}
