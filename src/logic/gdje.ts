// Gdje je korisnik (koji zaslon) i gdje je na zaslonu dio označen s `mark` (data/savjeti.ts) – za savjete i vodič.
import { usePathname } from 'expo-router';
import type { Place } from '../data/savjeti';
import { useApp } from '../store';

/** Zaslon koji korisnik gleda (null = nepoznat, npr. usred učitavanja). */
export function usePlace(): Place | null {
  const path = usePathname();
  const open = useApp((s) => s.reviewOpen && !!s.draft.wineId);
  if (path === '/') return open ? 'nova' : 'analiza';
  if (path === '/trazi' || path === '/podrum' || path === '/skola' || path === '/kviz') return path.slice(1) as Place;
  if (/^\/vino\//.test(path)) return 'vino';
  if (/^\/analiza\//.test(path)) return 'nova';
  return null;
}

/** Okvir na zaslonu (px). */
export type Box = { x: number; y: number; w: number; h: number };

/** Savjet i vodič sami leže preko aplikacije – ono što je njihovo ne računa se kao da nešto prekriva. */
const OURS = '[data-zastor]';
function under(x: number, y: number): Element | null {
  return document.elementsFromPoint(x, y).find((e) => !e.closest(OURS)) || null;
}

export const boxOf = (el: Element): Box => {
  const r = el.getBoundingClientRect();
  return { x: r.left, y: r.top, w: r.width, h: r.height };
};

/** Leži li ovaj dio na vrhu (ništa ga ne prekriva) na zadanom mjestu. */
export function onTop(el: HTMLElement, x: number, y: number): boolean {
  const hit = under(x, y);
  if (!hit) return false;
  if (el.contains(hit)) return true;
  // (sličica koja ne prima dodir: dovoljno je da se dodir ispod nje javi nečemu što je sadrži)
  return hit.contains(el) && (getComputedStyle(el).pointerEvents === 'none' || !!hit.closest('[role="button"], [role="tab"]'));
}

/** Označeni dijelovi na zaslonu koji se gleda (druge kartice i kategorije stoje sa strane, izvan njega). */
function marked(at: string): HTMLElement[] {
  // (od četiri grozda gleda se onaj odabrane kategorije)
  const q = at === 'grozd' ? '[aria-pressed="true"] [data-savjet="grozd"]' : `[data-savjet="${at}"]`;
  return [...document.querySelectorAll<HTMLElement>(q)].filter((el) => {
    if (el.closest('[inert]')) return false;
    const b = boxOf(el);
    const mid = b.x + b.w / 2;
    return b.w > 4 && b.h > 4 && mid > 0 && mid < window.innerWidth && getComputedStyle(el).visibility !== 'hidden';
  });
}

/** Vidi li se dio zaslona stvarno: barem 90 % visine je između `top` i `bottom`, a preko njega ne leži ništa. */
export function plain(el: HTMLElement, top: number, bottom: number): boolean {
  const b = boxOf(el);
  const y0 = Math.max(top, b.y);
  const y1 = Math.min(bottom, b.y + b.h);
  if (y1 - y0 < 0.9 * b.h) return false;
  return [0.5, 0.2, 0.8].every((k) => onTop(el, b.x + b.w * k, (y0 + y1) / 2));
}

/** Prvi označeni dio koji se sada cijeli vidi. */
export const seen = (at: string, top: number, bottom: number): HTMLElement | null => marked(at).find((el) => plain(el, top, bottom)) || null;
/** Prvi označeni dio na ovom zaslonu, i kad ga treba dolistati. */
export const find = (at: string): HTMLElement | null => marked(at)[0] || null;

/** Tekstovi i gumbi na zaslonu u pojasu od `y0` do `y1` (da rečenica koja stane preko njih nijedan ne prereže). */
export function linesNear(y0: number, y1: number): { b: Box; button: boolean }[] {
  const out: { b: Box; button: boolean }[] = [];
  document.querySelectorAll<HTMLElement>('[dir="auto"], [role="button"], [role="heading"], h1, h2, h3').forEach((el) => {
    const b = boxOf(el);
    if (b.w < 2 || b.h < 2 || b.y > y1 || b.y + b.h < y0 || b.x + b.w < 0 || b.x > window.innerWidth) return;
    const button = el.getAttribute('role') === 'button';
    if ((button && b.h > 60) || el.closest('[data-zastor], [inert]') || el.checkVisibility?.({ opacityProperty: true }) === false) return;
    // (ukrasno prvo slovo naslova malo izlazi iznad svojeg retka)
    const up = /^H\d$/.test(el.tagName) || el.getAttribute('role') === 'heading' ? 5 : 0;
    out.push({ b: { ...b, y: b.y - up, h: b.h + up }, button });
  });
  return out;
}

/** Je li preko zaslona prozor, poruka ili tipkovnica – tada savjet ne smeta. */
export function busyScreen(): boolean {
  const a = document.activeElement;
  if (a && /^(INPUT|TEXTAREA)$/.test(a.tagName)) return true;
  return [...document.querySelectorAll('[aria-modal="true"], [role="dialog"], [role="alert"]')].some((e) => !e.closest(OURS) && !e.closest('[inert]') && e.getBoundingClientRect().height > 0);
}
