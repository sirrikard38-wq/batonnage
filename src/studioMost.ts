// SAMO ZA PRIMJER „STUDIO”: ono što traka s klizačem (alat.js, izvan aplikacije) smije mijenjati.
import { setBgAccent } from './components/bg/common';
import { holdLiquids } from './components/liquid';
import { bumpFonts } from './components/ui';
import { BOJE, javiPromjenu, ST } from './studio';
import { useApp } from './store';
import { bojaIzbora, contrast, luminance, mix, podlogeZa, readable } from './theme';

if (typeof window !== 'undefined') {
  const w = window as unknown as { __bat?: Record<string, unknown> };
  w.__bat = { ...(w.__bat || {}), ST, BOJE, javiPromjenu, setBgAccent, bumpFonts, holdLiquids, useApp, boje: { bojaIzbora, contrast, luminance, mix, podlogeZa, readable } };
}

type Most = { put?: string; naPut?: (p: string) => void; uvodGotov?: boolean; naUvod?: () => void };
const most = () => (window as unknown as { __bat: Most }).__bat;
/** Koja je stranica otvorena (na stranici vina i analize vrijedi boja vina, ne boja teme). */
export const javiPut = (p: string) => {
  most().put = p;
  most().naPut?.(p);
};
export const javiUvod = () => {
  most().uvodGotov = true;
  most().naUvod?.();
};
