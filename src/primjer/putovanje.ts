// Put od dna kategorije do vrha analize i ono što pritom leti preko zaslona (na svom platnu, iza slova ili ispred njih).
import type { G } from './crtez';
import { napraviPut, prijedeno, type Let } from './let';

/** Zadano 1. 1. 2027.: 0,8 s po podkategoriji, a za svaki dodatni redak izbora još 0,35 s. */
export const PO_PODKATEGORIJI = 0.8;
export const PO_RETKU = 0.35;

/** Koliko podkategorija i redaka izbora ima stranica kategorije i koliko po tome traje put (s, brzina 1). */
export function mjeri(stranica: HTMLElement): { n: number; redaka: number; T: number } {
  const stavke = [...stranica.querySelectorAll<HTMLElement>('[data-item]')];
  let redaka = 0;
  for (const it of stavke) {
    const izbori = [...it.querySelectorAll<HTMLElement>('button')].filter((b) => !b.closest('[data-savjet="naziv"]'));
    redaka += new Set(izbori.map((b) => Math.round(b.getBoundingClientRect().top / 8))).size;
  }
  const n = stavke.length;
  return { n, redaka, T: PO_PODKATEGORIJI * n + PO_RETKU * Math.max(0, redaka - n) };
}

/** Najbliži dio koji se lista okomito. */
export function listac(el: HTMLElement): HTMLElement | null {
  for (let p = el.parentElement; p; p = p.parentElement) if (/auto|scroll/.test(getComputedStyle(p).overflowY)) return p;
  return null;
}

/** Prima li preglednik položaj između dva piksela (Safari ga zaokruži, pa se ostatak doda pomakom sadržaja). */
let razlomci: boolean | null = null;
function postavi(sc: HTMLElement, S: number) {
  const sadrzaj = sc.firstElementChild as HTMLElement | null;
  if (razlomci === null) {
    const prije = sc.scrollTop;
    sc.scrollTop = Math.max(0, Math.floor(S) - 0.5);
    razlomci = sc.scrollTop % 1 !== 0;
    if (S < 1) sc.scrollTop = prije;
  }
  if (razlomci || !sadrzaj) {
    sc.scrollTop = S;
    return;
  }
  const c = Math.ceil(S - 0.001);
  sc.scrollTop = c;
  sadrzaj.style.transform = `translate3d(0,${(c - S).toFixed(3)}px,0)`;
}
function pusti(sc: HTMLElement) {
  const sadrzaj = sc.firstElementChild as HTMLElement | null;
  if (sadrzaj) sadrzaj.style.transform = '';
}

/** Putovanje bez ičega što leti (strelica): samo stranica. */
export function samoPut(S0: number, T: number): Let {
  const put = napraviPut(S0, T);
  let stoji = false;
  const L: Let = {
    t: 0,
    S: S0,
    boca: { trese: 0, izvucen: 0, cep: true, puna: 1, pjena: 0 },
    prekini(S) {
      stoji = true;
      L.S = S;
    },
    putuje: () => !stoji && L.t < put.T,
    korak(dt) {
      L.t += dt;
      if (!stoji) L.S = S0 - prijedeno(put, L.t);
      return L.putuje();
    },
    crtaj() {},
  };
  return L;
}

/** Dodir koji zaustavi stranicu samo je zaustavi: ne odabere odgovor koji se zatekao pod prstom. */
function progutaj(el: HTMLElement) {
  const KRAJ = ['touchend', 'touchcancel', 'mouseup'] as const;
  const klik = (e: Event) => {
    e.stopPropagation();
    e.preventDefault();
  };
  const gotovo = () => {
    KRAJ.forEach((d) => window.removeEventListener(d, gotovo, true));
    setTimeout(() => el.removeEventListener('click', klik, true), 380);
  };
  el.addEventListener('click', klik, true);
  KRAJ.forEach((d) => window.addEventListener(d, gotovo, true));
}

/** `stani(true)`: ono što još leti meko izblijedi (inače se makne odmah). */
export type Put = { stani: (meko?: boolean) => void };
export type Postavke = {
  sc: HTMLElement;
  let: Let;
  /** Širina platna uz desni rub (px); 0 = preko cijele širine, -1 = bez platna. */
  pojas: number;
  sprijeda: boolean;
  /** Svaka sličica: crtež u retku i male ikone prate let. */
  slicica: (L: Let, now: number) => void;
  kraj: () => void;
};
export function putuj(o: Postavke): Put {
  const { sc } = o;
  const L = o.let;
  const okvir = sc.parentElement!;
  const dom = okvir.parentElement!;
  const W = okvir.clientWidth;
  const H = okvir.clientHeight;
  const w = o.pojas > 0 ? Math.min(W, o.pojas) : W;
  const dpr = Math.min(o.pojas > 0 ? 3 : 2, window.devicePixelRatio || 1);
  let cv: HTMLCanvasElement | null = null;
  let g: G | null = null;
  if (o.pojas >= 0) {
    cv = document.createElement('canvas');
    cv.width = Math.round(w * dpr);
    cv.height = Math.round(H * dpr);
    cv.dataset.let = '';
    cv.setAttribute('aria-hidden', 'true');
    Object.assign(cv.style, { position: 'absolute', top: `${okvir.offsetTop}px`, left: `${okvir.offsetLeft + W - w}px`, width: `${w}px`, height: `${H}px`, pointerEvents: 'none', zIndex: '0' });
    dom.insertBefore(cv, o.sprijeda ? okvir.nextSibling : okvir);
    g = cv.getContext('2d');
  }
  let raf = 0;
  let prije = 0;
  let prekinuto = false;
  let stigla = false;
  let gotovo = false;
  let naprijed = o.sprijeda;
  const prekini = (e: Event) => {
    if (prekinuto || stigla) return;
    prekinuto = true;
    pusti(sc);
    if (e.type === 'touchstart' || e.type === 'mousedown') progutaj(sc);
  };
  const DOGADAJI = ['touchstart', 'wheel', 'mousedown', 'keydown'] as const;
  DOGADAJI.forEach((d) => sc.addEventListener(d, prekini, { passive: true }));
  const pocisti = (meko = false) => {
    if (gotovo) return;
    gotovo = true;
    cancelAnimationFrame(raf);
    DOGADAJI.forEach((d) => sc.removeEventListener(d, prekini));
    if (!stigla) pusti(sc);
    const c = cv;
    const makni = () => {
      c?.remove();
      if (c) c.width = c.height = 0;
    };
    if (meko && c) {
      Object.assign(c.style, { transition: 'opacity .24s linear', opacity: '0' });
      setTimeout(makni, 280);
    } else makni();
    o.kraj();
  };
  const korak = (now: number) => {
    // (skrivena kartica ili zatvorena analiza: sve stane)
    if (!sc.isConnected || sc.offsetParent === null) return pocisti();
    const dt = prije ? Math.min(0.06, Math.max(0, (now - prije) / 1000)) : 0;
    prije = now;
    if (prekinuto) L.prekini(sc.scrollTop);
    let ide = true;
    for (let d = dt; d > 0 && ide; d -= 1 / 120) ide = L.korak(Math.min(d, 1 / 120));
    if (prekinuto) L.prekini(sc.scrollTop);
    else if (L.putuje()) postavi(sc, L.S);
    else if (!stigla) {
      stigla = true;
      pusti(sc);
      sc.scrollTop = 0;
    }
    if (g && cv) {
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, cv.width, cv.height);
      g.setTransform(dpr, 0, 0, dpr, (w - W) * dpr, 0);
      // (kap na kraju padne u čašu: od tada se crta ispred nje)
      if (L.ispred && !naprijed) {
        naprijed = true;
        dom.insertBefore(cv, okvir.nextSibling);
      }
      L.crtaj(g);
    }
    o.slicica(L, now);
    if (!ide) return pocisti();
    raf = requestAnimationFrame(korak);
  };
  raf = requestAnimationFrame(korak);
  return { stani: (meko) => pocisti(meko) };
}
