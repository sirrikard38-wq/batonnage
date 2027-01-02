// Postavke, „Sigurnosna kopija”: Spremi složi cijeli podrum u jednu datoteku (na mobitelu se otvori izbornik za
// spremanje u Datoteke, na računalu se datoteka preuzme), a Vrati iz takve datoteke doda ono čega ovdje nema. Samo web.
import React, { useRef, useState } from 'react';
import { Platform, View } from 'react-native';
import { mark } from '../data/savjeti';
import { Key, useT } from '../i18n';
import { BackupCount, makeBackup, readBackup, restoreBackup } from '../store/backup';
import { C } from '../theme';
import { Swap } from './Swap';
import { Chip, H, Hint, Row } from './ui';
import { Z } from '../primjer/znakovi';

/** Obavijest da se radi tek ako potraje. */
const SLOW = 400;

/**
 * Predaj datoteku mobitelu ili računalu: `kasno` = mobitel traži novi dodir (kopija se dugo slagala), `ne` = korisnik je
 * odustao. Ako izbornik ne dopusti ni iz novog dodira (`again`), datoteka se preuzme.
 */
async function handOver(file: File, again: boolean): Promise<'da' | 'ne' | 'kasno'> {
  if (window.matchMedia?.('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return 'da';
    } catch (e) {
      const name = e instanceof Error || e instanceof DOMException ? e.name : '';
      if (name === 'AbortError') return 'ne';
      if (name === 'NotAllowedError' && !again) return 'kasno';
    }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file);
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  return 'da';
}

/** Izbor datoteke (otvara se u samom dodiru; ako korisnik odustane, ne dogodi se ništa). */
function pickFile(got: (f: File) => void) {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.json,application/json,text/plain,application/octet-stream';
  input.style.display = 'none';
  input.addEventListener('change', () => {
    input.remove();
    if (input.files?.[0]) got(input.files[0]);
  });
  input.addEventListener('cancel', () => input.remove());
  document.body.appendChild(input);
  input.click();
}

export function BackupRow() {
  const { t, zn } = useT();
  const [note, setNote] = useState('');
  // kopija koja čeka još jedan dodir
  const ready = useRef<{ file: File; done: string } | null>(null);
  const busy = useRef(false);
  if (Platform.OS !== 'web') return null;

  const list = (n: BackupCount) =>
    ([['backupWines', n.wines], ['backupReviews', n.reviews], ['backupDrafts', n.drafts], ['backupPlanned', n.planned], ['backupPhotos', n.photos], ['backupTemplates', n.templates]] as [Key, number][])
      .filter(([, k]) => k > 0)
      .map(([key, k]) => `${t(key)}\u00A0${k}`)
      .join(', ');
  /** Radnja koja se ne može pokrenuti dvaput odjednom. */
  const once = async (work: () => Promise<string>) => {
    if (busy.current) return;
    busy.current = true;
    const slow = setTimeout(() => setNote(t('backupWait')), SLOW);
    const text = await work().catch(() => t('backupFailed'));
    clearTimeout(slow);
    busy.current = false;
    setNote(text);
  };
  const save = () =>
    once(async () => {
      const again = !!ready.current;
      if (!ready.current) {
        const { file, count } = await makeBackup();
        ready.current = { file, done: [list(count) ? t('backupSaved', { v: list(count) }) : t('backupOnly'), count.lost ? t('backupMissing', { n: count.lost }) : ''].filter(Boolean).join(' ') };
      }
      const { file, done } = ready.current;
      const how = await handOver(file, again);
      if (how === 'kasno') return t('backupReady');
      ready.current = null;
      return how === 'da' ? done : '';
    });
  const restore = () => {
    if (busy.current) return;
    ready.current = null;
    pickFile((f) =>
      void once(async () => {
        const copy = await readBackup(f);
        if (!copy) return t('backupBad');
        const n = await restoreBackup(copy);
        const what = list(n);
        return [what ? t('backupBack', { v: what }) : t(n.settings ? 'backupBackOnly' : 'backupSame'), n.lost ? t('backupLost', { n: n.lost }) : ''].filter(Boolean).join(' ');
      })
    );
  };

  return (
    <View style={{ alignSelf: 'stretch', alignItems: 'center' }}>
      <View {...mark('p-kopija')} style={{ alignItems: 'center', gap: 8 }}>
        <H size={20}>{t('backup')}</H>
        <Row gap={8} wrap center>
          <Chip small label={zn ? Z.spremi : t('save')} accessibilityLabel={`${t('backup')}: ${t('save')}`} onPress={() => void save()} />
          <Chip small label={zn ? Z.izvadi : t('restore')} accessibilityLabel={`${t('backup')}: ${t('restore')}`} onPress={restore} />
        </Row>
      </View>
      <View accessibilityLiveRegion="polite" style={{ alignSelf: 'stretch' }}>
        <Swap value={note}>{(shown) => (shown ? <Hint size={13} color={C.text2} style={{ marginTop: 10 }}>{shown}</Hint> : null)}</Swap>
      </View>
    </View>
  );
}
