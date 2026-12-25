import React, { useState } from 'react';
import { ActivityIndicator, Image, Modal, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C } from '../theme';
import { Rub } from './rub';
import { FitLine, T, useGold, useLines } from './ui';

/** Puna kvaliteta slike butelje iz baze (Open Food Facts nudi i izvornu veličinu: .full.jpg). */
export const fullImage = (img?: string) => (img ? img.replace(/\.(400|200)\.jpg$/, '.full.jpg') : undefined);

/** Slika butelje preko cijelog zaslona; dodir bilo gdje (ili ×) zatvara. Slika počinje ispod gumba ×, pa ga ne prekriva. */
export function PhotoViewer({ uri, fallback, caption, onClose }: { uri: string | null; fallback?: string; caption?: string; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const lines = useLines();
  const gold = useGold();
  const [loaded, setLoaded] = useState<string | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  // ako puna veličina ne postoji, pokaže se manja
  const src = uri && failed === uri && fallback ? fallback : uri;
  return (
    <Modal visible={!!uri} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="×" style={{ flex: 1, backgroundColor: 'rgba(8,4,8,0.94)', alignItems: 'center', justifyContent: 'center', padding: 16, paddingTop: insets.top + 14 + 44 + 8, gap: 10 }}>
        {src ? (
          <View style={{ width: '100%', flex: 1, maxHeight: '86%', alignItems: 'center', justifyContent: 'center' }}>
            <Image
              source={{ uri: src }}
              style={{ width: '100%', height: '100%' }}
              resizeMode="contain"
              onLoad={() => setLoaded(src)}
              onError={() => setFailed(uri)}
              accessibilityIgnoresInvertColors
            />
            {loaded !== src ? <ActivityIndicator color={gold} style={{ position: 'absolute' }} /> : null}
          </View>
        ) : null}
        {caption ? <FitLine text={caption} size={10.5} color={C.muted} /> : null}
        <View style={{ position: 'absolute', top: insets.top + 14, right: 18, width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: lines.chip, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(20,11,20,0.8)' }}>
          <T size={20}>×</T>
          <Rub line={lines.chip} />
        </View>
      </Pressable>
    </Modal>
  );
}
