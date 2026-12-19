import React from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import { useApp } from '../store';
import { body, C, head } from '../theme';

// Kad se dio aplikacije sruši, umjesto praznog (crnog) zaslona ostaje kratka poruka s tekstom greške
// (da se zna što javiti) i dva gumba: ponovni pokušaj i ponovno učitavanje cijele aplikacije.

const TXT = {
  hr: { title: 'Nešto je pošlo po zlu', note: 'Tvoji podaci su spremljeni.', retry: 'Pokušaj ponovno', reload: 'Učitaj ponovno' },
  en: { title: 'Something went wrong', note: 'Your data is saved.', retry: 'Try again', reload: 'Reload' }
};

/** Potpuno ponovno učitavanje: nova adresa zaobilazi spremljenu staru stranicu. */
export function hardReload() {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return;
  try {
    for (const k of Object.keys(window.sessionStorage)) if (k.startsWith('bt-update-') || k === 'bt-heal') window.sessionStorage.removeItem(k);
  } catch {
    /* ništa */
  }
  const u = new URL(window.location.href);
  u.searchParams.set('r', String(Date.now()));
  window.location.replace(u.toString());
}

type State = { error: Error | null };

export class CrashGuard extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    if (typeof window !== 'undefined') {
      (window as unknown as { __BT_CRASH__?: string }).__BT_CRASH__ = `${String(error?.message || error)}\n${(info.componentStack || '').slice(0, 800)}`;
    }
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    let lang: 'hr' | 'en' = 'hr';
    try {
      lang = useApp.getState().lang === 'en' ? 'en' : 'hr';
    } catch {
      /* zadano hrvatski */
    }
    const s = TXT[lang];
    const btn = (strong: boolean) => ({
      minHeight: 44,
      paddingHorizontal: 18,
      justifyContent: 'center' as const,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: strong ? C.gold : C.chipLine,
      backgroundColor: strong ? C.gold : 'transparent'
    });
    return (
      <View
        accessibilityRole="alert"
        style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 100, backgroundColor: C.page, alignItems: 'center', justifyContent: 'center', padding: 28, gap: 12 }}
      >
        <Text style={[head, { color: C.text, fontSize: 26, textAlign: 'center' }]}>{s.title}</Text>
        <Text style={[body(500), { color: C.muted, fontSize: 15, textAlign: 'center' }]}>{s.note}</Text>
        <Text selectable style={[body(400), { color: C.dim, fontSize: 12, lineHeight: 17, textAlign: 'center', maxWidth: 360 }]}>
          {String(error?.message || error).slice(0, 400)}
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10, marginTop: 8 }}>
          <Pressable accessibilityRole="button" onPress={() => this.setState({ error: null })} style={btn(false)}>
            <Text style={[body(700), { color: C.text2, fontSize: 15 }]}>{s.retry}</Text>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={hardReload} style={btn(true)}>
            <Text style={[body(700), { color: C.goldInk, fontSize: 15 }]}>{s.reload}</Text>
          </Pressable>
        </View>
      </View>
    );
  }
}
