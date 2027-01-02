// Primjeri „Na vrh analize”: put stranice do vrha i let čepa s mlazom vina. Bez ekrana: samo brojke i crtež, pa se
// isto može provjeriti izvan aplikacije.
import { clamp, cep, type G, kap, kosarica, konobarski, krilati, lerp, type Mlaz, meko, mlaz, type OblikBoce, pjena, rucka, sum } from './crtez';

/* ———————————————————————— put stranice ———————————————————————— */

/** Put od `D` px u `T` sekundi: mekano krene, većinu puta ide jednakom brzinom (`V`), mekano stane. */
export type Put = { D: number; T: number; a: number; b: number; V: number };
const dio = (u: number) => u * u * u - (u * u * u * u) / 2;
export function napraviPut(D: number, T: number): Put {
  const a = clamp(T * 0.28, 0.3, 0.9);
  const b = clamp(T * 0.34, 0.4, 1.1);
  return { D, T, a, b, V: D / (T - (a + b) / 2) };
}
/** Koliko je stranica prošla do trenutka `t` (px). */
export function prijedeno(p: Put, t: number): number {
  if (t <= 0) return 0;
  if (t >= p.T) return p.D;
  if (t < p.a) return p.V * p.a * dio(t / p.a);
  if (t <= p.T - p.b) return p.V * (t - p.a / 2);
  return p.D - p.V * p.b * dio((p.T - t) / p.b);
}
export const brzina = (p: Put, t: number) => (t <= 0 || t >= p.T ? 0 : p.V * Math.min(meko(t / p.a), meko((p.T - t) / p.b)));

/* ———————————————————————— deset boca ———————————————————————— */

export type Otvarac = 'konobarski' | 'krilati' | 'rucka' | 'kosarica';
export type Vrsta = {
  id: string;
  ime: string;
  opis: string;
  stil: 'ikona' | 'obris' | 'pjenusac';
  v: number;
  oblik?: OblikBoce;
  otvarac?: Otvarac;
  mlaz: Mlaz;
};
export const BOCE: Vrsta[] = [
  { id: 'ikona', ime: 'Kao ikona', opis: 'Ista boca kao uz podkategoriju, šest puta veća. Čep i ravan mlaz.', stil: 'ikona', v: 0, mlaz: { hw: 3.6 } },
  { id: 'konobarski', ime: 'Konobarski', opis: 'Vitkija boca; u čepu je konobarski vadičep i odleti s njim.', stil: 'ikona', v: 1, otvarac: 'konobarski', mlaz: { hw: 3.6 } },
  { id: 'krilati', ime: 'Krilati', opis: 'Krilati vadičep izvuče čep i u letu maše krilima.', stil: 'ikona', v: 1, otvarac: 'krilati', mlaz: { hw: 3.6 } },
  { id: 'rucka', ime: 'Drvena ručka', opis: 'Vadičep s drvenom ručkom vrti se dok leti.', stil: 'ikona', v: 1, otvarac: 'rucka', mlaz: { hw: 3.4, val: [1.6, 150, 4] } },
  { id: 'pjenusac', ime: 'Pjenušac', opis: 'Zlatna folija i žičana košarica; iz grla ide pjena, a mlaz je pun mjehurića.', stil: 'pjenusac', v: 1, otvarac: 'kosarica', mlaz: { hw: 4.2, pjena: true } },
  { id: 'nit', ime: 'Tanka nit', opis: 'Visoka rajnska boca i najtanji mlaz: samo nit vina od boce do čepa.', stil: 'ikona', v: 1.7, oblik: 'rajnska', mlaz: { hw: 1.3 } },
  { id: 'pletenica', ime: 'Pletenica', opis: 'Burgundska boca; dva tanka mlaza ovijaju se jedan oko drugoga.', stil: 'ikona', v: 1, oblik: 'burgund', mlaz: { hw: 3.5, pramenovi: true } },
  { id: 'vrpca', ime: 'Vrpca', opis: 'Plosnata boca; mlaz u letu lagano vijuga kao vrpca.', stil: 'ikona', v: 0.5, oblik: 'plosnata', mlaz: { hw: 3.3, val: [6, 150, 4.6] } },
  { id: 'kapi', ime: 'Niz kapi', opis: 'Boca u pletenoj košari; umjesto mlaza leti niz duguljastih kapi.', stil: 'ikona', v: 0.8, oblik: 'pletena', mlaz: { hw: 4, kapi: true } },
  { id: 'obris', ime: 'Zlatni obris', opis: 'Prozirna boca sa zlatnim obrubom, kao čaše u aplikaciji.', stil: 'obris', v: 1, mlaz: { hw: 3.6, obris: '' } },
];

/* ———————————————————————— let ———————————————————————— */

/** Čep je 10 % brži od stranice. */
export const BRZE = 1.1;
/** Najviše ovoliko tekućine leti ispred čepa. */
export const ISPRED = 0.15;
/** Koliko se hitac rastegne do kraja puta. */
const RASTE = 0.12;
/** Brzina kojom hitac odleti kad stranica stane (px/s). */
const ODLET = 620;

export type Ulaz = {
  /** Koliko je stranica odlistana na početku i koliko put traje (s). */
  S0: number;
  T: number;
  /** Otvor boce i crta između čaša i kategorije: od vrha sadržaja stranice (px). */
  usta: number;
  crta: number;
  /** Os boce i visina platna na zaslonu. */
  x: number;
  H: number;
  W: number;
  /** Pikseli po jedinici ikone. */
  u: number;
  vino: string;
  zlato: (a: number) => string;
  /** Čaša na vrhu (od vrha sadržaja): sredina, rub, površina vina i pola širine ruba. */
  casa?: { x: number; rub: number; vino: number; hw: number } | null;
};
/** Ono što se vidi na boci u retku. */
export type Boce = { trese: number; izvucen: number; cep: boolean; puna: number; pjena: number };

export type Let = {
  t: number;
  /** Stranica: koliko je odlistana (px). */
  S: number;
  boca: Boce;
  /** Prst je zaustavio stranicu: ona stoji, a ono što leti odleti do kraja. */
  prekini: (S: number) => void;
  /** Pomakni za `dt` s; false = sve je gotovo. */
  korak: (dt: number) => boolean;
  crtaj: (g: G) => void;
  /** Od ovog trenutka crtež ide ispred stranice. */
  ispred?: boolean;
  /** Traje li još put stranice. */
  putuje: () => boolean;
};

/** Pogon za ono što leti samo (bez mlaza): kao čep 10 % brže od stranice, na crti je slobodno. */
export type Pogon = { t: number; S: number; /** Prijeđeno od početka (px) i brzina. */ X: number; V: number; /** s od polijetanja (manje od 0 = još stoji) */ od: number; /** Trenutak kad je prešlo crtu (0 = još nije). */ slobodan: number; stoji: boolean; stigla: boolean; put: Put };
export function pogon(o: Ulaz, tp: number, od0: number, nalet = 620) {
  const p: Pogon = { t: 0, S: o.S0, X: 0, V: 0, od: -tp, slobodan: 0, stoji: false, stigla: false, put: napraviPut(o.S0, o.T) };
  let pusteno = false;
  return {
    p,
    korak(dt: number) {
      p.t += dt;
      p.od = p.t - tp;
      if (!p.stoji) p.S = o.S0 - prijedeno(p.put, p.t);
      p.stigla = p.stoji || p.t >= p.put.T;
      if (p.od < 0) return;
      if (!pusteno) {
        pusteno = true;
        p.V = nalet;
      }
      const koci = p.stoji || p.t > p.put.T - p.put.b;
      const cilj = koci ? Math.max(BRZE * p.put.V, ODLET) : BRZE * brzina(p.put, p.t);
      p.V += (cilj - p.V) * (1 - Math.exp(-dt / (p.od < 0.5 ? 0.11 : 0.34)));
      p.X += p.V * dt;
      if (!p.slobodan && od0 - p.X <= o.crta) p.slobodan = p.t;
    },
  };
}

/** Crtež čepa s onim što je u njemu; (0, 0) je sredina donjeg kraja čepa. */
export function cepSOtvaracem(g: G, v: Vrsta, u: number, vino: string, t: number, o: { okret: number; krila: number; zlato: (a: number) => string }) {
  const hw = 1.5 * u;
  const len = 6.3 * u;
  cep(g, hw, len, vino, v.stil === 'obris' ? o.zlato(1) : undefined);
  if (!v.otvarac) return;
  g.save();
  g.translate(0, -len);
  const k = u / 6;
  if (v.otvarac === 'rucka') rucka(g, k, o.okret);
  else if (v.otvarac === 'konobarski') konobarski(g, k, 0.1 + 0.16 * sum(t * 5.2, 3));
  else if (v.otvarac === 'krilati') krilati(g, k * 0.92, o.krila);
  else kosarica(g, hw, len);
  g.restore();
}

export function letBoce(v: Vrsta, o: Ulaz): Let {
  const put = napraviPut(o.S0, o.T);
  // čep izleti dok stranica još ubrzava, da se boca vidi i trese i puca
  const tp = Math.min(0.56, 0.16 + put.a * 0.42);
  const L0 = clamp(o.H * 0.6, 250, 470);
  const cepLen = 6.3 * o.u;
  const st = { Xc: 0, Vc: 0, Xj: 0, Vj: 0, pukao: false, slobodan: 0, kut: 0, vkut: 0, okret: 0, stoji: false };
  const boca: Boce = { trese: 0, izvucen: 0, cep: true, puna: 1, pjena: 0 };
  const mlazO: Mlaz = v.mlaz.obris === '' ? { ...v.mlaz, obris: o.zlato(0.95) } : v.mlaz;
  const duljina = (od: number) => L0 * (1 + RASTE * meko(od / Math.max(1.2, o.T)));
  const L: Let = {
    t: 0,
    S: o.S0,
    boca,
    prekini(S) {
      st.stoji = true;
      L.S = S;
    },
    putuje: () => !st.stoji && L.t < put.T,
    korak(dt) {
      L.t += dt;
      const t = L.t;
      if (!st.stoji) L.S = o.S0 - prijedeno(put, t);
      const od = t - tp;
      if (!st.pukao) {
        boca.trese = meko(t / tp) * 0.85 + 0.15;
        boca.izvucen = meko(t / tp) ** 2;
        if (od < 0) return true;
        st.pukao = true;
        boca.cep = false;
        st.Vc = st.Vj = 1000;
        st.vkut = 0.6;
      }
      // brzina stranice; kad ona stane (ili je prst zaustavi), hitac nastavi dalje svojom brzinom
      const vp = st.stoji ? 0 : brzina(put, t);
      const koci = st.stoji || t > put.T - put.b;
      const juri = Math.max(BRZE * put.V, ODLET);
      const cilj = koci ? juri : BRZE * vp;
      const mekano = 1 - Math.exp(-dt / (od < 0.45 ? 0.085 : 0.32));
      st.Vj += (cilj - st.Vj) * mekano;
      if (!st.slobodan && o.usta - st.Xc <= o.crta) st.slobodan = t;
      // na crti čep odleti: ubrza i prevrće se
      const mc = st.slobodan ? 1 - Math.exp(-dt / 0.3) : mekano;
      st.Vc += ((st.slobodan ? Math.max(1900, 3.2 * put.V) : cilj) - st.Vc) * mc;
      st.Xj += st.Vj * dt;
      st.Xc += st.Vc * dt;
      if (st.slobodan) st.vkut += (9 - st.vkut) * (1 - Math.exp(-dt / 0.5));
      st.kut = st.slobodan ? st.kut + st.vkut * dt : 0.1 * sum(t * 3.1, 2) * meko(od / 0.3);
      st.okret += dt * 9 * meko(od / 0.2);
      const izaslo = clamp(st.Xj / ((1 - ISPRED) * L0));
      boca.puna = 1 - 0.62 * izaslo;
      boca.trese = izaslo < 1 ? lerp(0.75, 0.3, clamp(od / 0.6)) : 0.3 * Math.exp(-(od - 0.6) * 3);
      boca.izvucen = 0;
      boca.pjena = v.stil === 'pjenusac' ? meko(od / 0.18) * (1 - 0.5 * meko((od - 1) / 2)) : 0;
      const Lj = duljina(od);
      const rep = o.usta - (st.Xj - (1 - ISPRED) * Lj) - L.S;
      return L.putuje() || rep > -60 || o.usta - st.Xc - L.S > -140;
    },
    crtaj(g) {
      if (!st.pukao) return;
      const od = L.t - tp;
      const Lj = duljina(od);
      const ispred = ISPRED * Lj * meko(od / 0.7);
      const yc = o.usta - st.Xc - L.S;
      const yj = o.usta - st.Xj - L.S;
      const celo = yj - ispred - cepLen * 0.5;
      const izGrla = st.Xj < (1 - ISPRED) * Lj;
      const rep = Math.min(o.usta, o.usta - (st.Xj - (1 - ISPRED) * Lj)) - L.S;
      const uz = clamp(1 - (yj - yc) / 60);
      mlaz(g, { x: o.x, celo, cep: yj, rep, cepHw: 1.5 * o.u * uz, cepLen: uz > 0.05 ? cepLen * uz : 0, izGrla, vino: o.vino, t: L.t, put: st.Xj, H: o.H }, mlazO);
      if (boca.pjena && izGrla) {
        g.save();
        g.translate(o.x, o.usta - L.S);
        pjena(g, 2 * o.u, boca.pjena, L.t, 4.5 * o.u);
        g.restore();
      }
      if (yc > -150) {
        const krila = od < 0.3 ? 1 - meko(od / 0.3) : 0.5 - 0.5 * Math.cos((od - 0.3) * 6.2);
        g.save();
        g.translate(o.x + Math.sin(L.t * 2.3) * 1.2, yc - cepLen / 2);
        g.rotate(st.kut);
        g.translate(0, cepLen / 2);
        cepSOtvaracem(g, v, o.u, o.vino, L.t, { okret: st.okret, krila, zlato: o.zlato });
        g.restore();
      }
      // kap-dvije koje na crti ostanu iza čepa
      if (st.slobodan) {
        const q = L.t - st.slobodan;
        if (q < 0.7)
          for (let i = 0; i < 6; i++) {
            const a = (i / 6) * Math.PI * 2;
            g.globalAlpha = 1 - q / 0.7;
            kap(g, o.x + Math.cos(a) * 26 * Math.sqrt(q), o.crta - L.S + Math.sin(a) * 20 * Math.sqrt(q) - 40 * q + 120 * q * q, 1.6 - q, 1.4, o.vino);
          }
        g.globalAlpha = 1;
      }
    },
  };
  return L;
}
