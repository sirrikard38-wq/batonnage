// Redak vina, jednak u Traži i u „Planirano analizirati” (Podrum; vlasnik, 31. 12.: „neka izgledaju kao što izgledaju vina
// koja možeš odabrati u Traži”). Dodir na fotografiju otvara je u punoj kvaliteti, a ostatak otvara vino.
import React, { memo } from 'react';
import { Pressable } from 'react-native';
import { PRICES } from '../data/form';
import { defaultGlass, wineColour } from '../data/glasses';
import { mark } from '../data/savjeti';
import { reviewsLabel, useT } from '../i18n';
import { valueLabel } from '../logic/criteria';
import { openPage } from '../logic/nav';
import { profileOf } from '../logic/stats';
import type { Review, Wine } from '../logic/types';
import { usePhoto } from '../store/photos';
import { C } from '../theme';
import { PenCross } from './PenCross';
import { fullImage } from './PhotoViewer';
import { T, TapRow, useFills } from './ui';
import { WineLayer } from './WineLayer';

/** Fotografija koju otvara dodir na sličicu. */
export type Shot = { uri: string; fallback?: string; own?: boolean };
export const wineId = (w: Wine) => w.id;
const NONE: string[] = [];

type Props = {
  w: Wine;
  byWine: Map<string, Review[]>;
  rating?: number;
  /** uključeni kriteriji pretrage: njihovi odgovori pišu u zadnjem retku */
  active?: string[];
  onPhoto: (v: Shot) => void;
  /** križić dolje desno: makni vino (dobije svoj gumb) */
  onRemove?: (w: Wine, button: unknown) => void;
  /** oznaka za savjete i vodič */
  at?: string;
};

export const WineRow = memo(function WineRow({ w, byWine, rating, active = NONE, onPhoto, onRemove, at }: Props) {
  const { t, lang } = useT();
  const fills = useFills();
  const mine = byWine.get(w.id) || [];
  const p = profileOf(w, byWine);
  const price = PRICES.find((x) => x.id === (p.cijena || [])[0]);
  const line = active.filter((k) => p[k]).map((k) => p[k].slice(0, 2).map((v) => valueLabel(k, v, lang)).join(', ')).join(' · ');
  // fotografija iz baze, a ako je nema, vlastita iz analize tog vina
  const ownId = w.thumb ? null : mine.find((r) => r.photo)?.photo;
  const own = usePhoto(ownId);
  const shot: Shot | null = w.thumb ? { uri: fullImage(w.img) || w.thumb, fallback: w.img || w.thumb } : own ? { uri: own, own: true } : null;
  return (
    <TapRow {...(at ? mark(at) : null)} onPress={() => openPage({ pathname: '/vino/[id]', params: { id: w.id } })} accessibilityRole="button">
      <WineLayer
        id={w.id}
        colour={wineColour(w.type)}
        uri={w.thumb ? w.img || w.thumb : ownId ? own || '' : null}
        shape={defaultGlass(w.type)}
        rating={rating}
        name={w.name}
        demo={w.demo}
        info={[w.country, w.sort, w.region]}
        maker={[w.producer, w.year]}
        over={shot ? <Pressable onPress={() => onPhoto(shot)} accessibilityRole="button" accessibilityLabel={t('labelPhoto') + ': ' + w.name} style={{ position: 'absolute', left: 0, top: 4, width: 82, height: 78 }} /> : null}
      >
        {/* (raspon cijene sa znakom valute ostaje cijel u istom retku) */}
        <T size={12.5} color={C.muted} style={onRemove ? { paddingRight: 22 } : null}>{reviewsLabel(lang, mine.length)}{price ? ' · ' + price[lang].replace(/ /g, '\u00A0').replace('–', '\u2060–\u2060') : ''}</T>
        {line ? <T size={12.5} color={C.gold}>{line}</T> : null}
        {onRemove ? (
          <Pressable onPress={(e) => onRemove(w, e.currentTarget)} accessibilityRole="button" accessibilityLabel={t('planRemoveWine', { name: w.name })} style={{ position: 'absolute', right: -4, bottom: 1, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
            <PenCross size={18} color={fills.cross} />
          </Pressable>
        ) : null}
      </WineLayer>
    </TapRow>
  );
});
