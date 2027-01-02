import { createContext, useState } from 'react';
import { Platform, TextStyle } from 'react-native';
import { head } from '../theme';

// Kojim su fontom pisani nazivi podkategorija i podaci na vrhu analize (vlasnik, 2. 1. 2027.: „slova su odlicna neka svaki puta ima
// nasumicna slova”): pri svakom ulasku u analizu nasumično jedan od deset, nikad isti dvaput zaredom.
//  · Svi su svedeni na istu veličinu malih slova, a visina retka je ista za sve, pa stranica zbog fonta nije ni dulja ni kraća.
//  · Font sljedećeg ulaska preuzme se unaprijed, dok se radi u analizi; ako nije stigao (spora mreža), uzme se neki koji jest.
//  · Potezi pera za svaki od njih su u `data/pero.ts` (ispisivanje: `pero.ts`).

export type PenFont = {
  id: string;
  /** Vlastite obitelji fonta, pa cijeli popis (sa zamjenskima) za mjerenje teksta, i je li rez kosi. */
  own: string[];
  family: string;
  italic: boolean;
  /** Veličina prema prvome: koliko god da font ima niska ili visoka slova, na zaslonu su jednako velika. */
  k: number;
  /** Stil dijela retka i cijelog retka (redak fonta koji u njemu stoji visoko malo je spušten). */
  text: TextStyle;
  row: TextStyle;
};

const WEB = Platform.OS === 'web';
const pen = (id: string, own: string[], k: number, { italic = false, down = 0 } = {}): PenFont => {
  const family = `${own.map((f) => `'${f}'`).join(', ')}, 'DM Serif Display', Georgia, serif`;
  const text: TextStyle = WEB ? { fontFamily: family, fontStyle: italic ? 'italic' : 'normal', fontWeight: '400' } : head;
  return { id, own, family, italic, k: WEB ? k : 1, text, row: WEB ? { ...text, top: down } : head };
};
export const PENS: PenFont[] = [
  // (đ je u Playballu krivo, pa ga daje mali vlastiti font, vidi `pero.ts`)
  pen('playball', ['Batonnage Pero', 'Playball'], 1),
  pen('berkshire', ['Berkshire Swash'], 0.88),
  pen('norican', ['Norican'], 1.04),
  pen('dmserif', ['DM Serif Display'], 0.93, { italic: true }),
  pen('playfair', ['Playfair Display'], 0.92, { italic: true }),
  pen('courgette', ['Courgette'], 0.9),
  pen('damion', ['Damion'], 1.06),
  pen('stil', ['Style Script'], 1.06, { down: 2 }),
  pen('dancing', ['Dancing Script'], 1.06),
  pen('parisienne', ['Parisienne'], 1.06, { down: 1 }),
];

/** Font ove analize (daje ga `ReviewEditor`). */
export const PenCtx = createContext<PenFont>(PENS[0]);

/** Toliko (ms) nakon ulaska sve je ispisano, pa preuzimanje sljedećeg fonta ničemu ne smeta. */
const AFTER = 2500;
const any = (from: PenFont[]) => from[Math.floor(Math.random() * from.length)];
/** Fontovi koji su stigli, zadnji korišten i onaj za idući ulazak. */
const here = new Set<PenFont>();
let last: PenFont | null = null;
let next = any(PENS);

/** Je li ovo font koji se tek sprema za idući ulazak (na zaslonu ga još nema, pa se zbog njega ništa ne mjeri iznova). */
export const isAhead = (f: FontFace) => next.own.includes(f.family.replace(/["']/g, '')) && (f.style === 'italic') === next.italic;

/** Preuzmi font sljedećeg ulaska, i slova s kvačicama (ona su u zasebnoj datoteci). */
export function fetchPen() {
  const f = next;
  if (!WEB || here.has(f)) return;
  document.fonts?.load(`${f.italic ? 'italic ' : ''}20px ${f.own.map((x) => `'${x}'`).join(', ')}`, 'Ač').then(
    (got) => {
      if (got.length) here.add(f);
    },
    () => undefined,
  );
}

/** Font za ovaj ulazak; usput se odabere onaj za idući. */
function takePen(): PenFont {
  const other = [...here].filter((p) => p !== last);
  const now = here.has(next) || !other.length ? next : any(other);
  last = now;
  if (now === next) next = any(PENS.filter((p) => p !== now));
  if (WEB) setTimeout(fetchPen, AFTER);
  // (testna gradnja: provjere zadaju font)
  if (process.env.EXPO_PUBLIC_STRESS === '1' && WEB) return PENS.find((p) => p.id === (window as unknown as { __pera?: string }).__pera) ?? now;
  return now;
}

/**
 * Font pera za otvorenu analizu. Novi je pri svakom otvaranju, a i kad se na nju vrati s druge kartice: `hides` naraste kad
 * kartica nestane sa zaslona, pa se slova promijene dok se ne vide.
 */
export function usePenFont(hides: number): PenFont {
  const [font, setFont] = useState(takePen);
  const [seen, setSeen] = useState(hides);
  if (seen !== hides) {
    setSeen(hides);
    // (izlazak iz aplikacije nije izlazak iz analize)
    if (!WEB || !document.hidden) setFont(takePen());
  }
  return font;
}
