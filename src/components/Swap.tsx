// Sadržaj koji se mijenja na svojem mjestu: stari se ugasi, mjesto se glatko rastegne ili skupi na novu visinu i novi se
// upali – ništa ispod ne skoči. (`children` dobije vrijednost koja se upravo vidi: dok se stari gasi, još je stara.)
import React, { useEffect, useState } from 'react';
import { Platform, View, ViewStyle } from 'react-native';

const OUT = 180;
const web = (s: object) => (Platform.OS === 'web' ? s : {}) as ViewStyle;

export function Swap<T>({ value, children }: { value: T; children: (shown: T) => React.ReactNode }) {
  const [shown, setShown] = useState(value);
  const [h, setH] = useState<number | undefined>(undefined);
  const now = value === shown;
  useEffect(() => {
    if (now) return;
    const id = setTimeout(() => setShown(value), OUT);
    return () => clearTimeout(id);
  }, [now, value]);
  return (
    <View style={[{ alignSelf: 'stretch', height: h }, web({ transitionProperty: 'height', transitionDuration: '0.45s', transitionTimingFunction: 'ease' })]}>
      <View
        onLayout={(e) => setH(Math.ceil(e.nativeEvent.layout.height))}
        style={[{ opacity: now ? 1 : 0 }, web({ transitionProperty: 'opacity', transitionDuration: now ? '0.4s' : `${OUT}ms`, transitionTimingFunction: 'ease' })]}
      >
        {children(shown)}
      </View>
    </View>
  );
}
