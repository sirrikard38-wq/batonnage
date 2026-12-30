// SAMO ZA PRIMJER „Podloga riječi u novoj analizi”: deset podloga za odgovore i gumbe, nijedna u boji vina.
import React, { createContext, useContext, useEffect, useState, useSyncExternalStore } from 'react';

type Crtez = (w: number, h: number, seed: number, polje?: boolean) => React.ReactNode;
export type Izgled = {
  id: number;
  ime: string;
  opis: string;
  /** boja slova: neodabrano, odabrano */
  tx: string;
  ink: string;
  /** mali znak s brojem uz razinu: podloga i broj */
  znak: [string, string];
  /** pomak riječi (px): lijevo i desno manje ili više od jednakog */
  pomak?: number;
  off: Crtez;
  on: Crtez;
};

/** Mjesto u kojem vrijede primjeri (samo nova analiza). */
export const UAnalizi = createContext(false);

// ——— koja je podloga sada odabrana ———
let sada = 1;
const slusa = new Set<() => void>();
export const staviIzgled = (id: number) => {
  sada = id;
  slusa.forEach((f) => f());
};
const prati = (f: () => void) => {
  slusa.add(f);
  return () => slusa.delete(f);
};
/** Odabrana podloga; null = kako je sada u aplikaciji (ili izvan nove analize). */
export function useIzgled(): Izgled | null {
  const tu = useContext(UAnalizi);
  const id = useSyncExternalStore(prati, () => sada, () => sada);
  return tu && id ? IZGLEDI[id - 1] : null;
}

// ——— oblici ———
const nas = (seed: number) => {
  let a = (seed + 1) * 0x9e3779b1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
type P = [number, number];
const f1 = (x: number) => x.toFixed(1);
/** Zaobljena krivulja kroz točke. */
function glatko(p: P[], zatvori = true): string {
  const n = p.length;
  const at = (i: number) => (zatvori ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))]);
  let d = `M${f1(p[0][0])} ${f1(p[0][1])}`;
  for (let i = 0; i < (zatvori ? n : n - 1); i++) {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    d += `C${f1(b[0] + (c[0] - a[0]) / 6)} ${f1(b[1] + (c[1] - a[1]) / 6)} ${f1(c[0] - (e[0] - b[0]) / 6)} ${f1(c[1] - (e[1] - b[1]) / 6)} ${f1(c[0])} ${f1(c[1])}`;
  }
  return zatvori ? d + 'Z' : d;
}
/** Zaobljeni pravokutnik s malo nemirnim rubom. */
function nemiran(w: number, h: number, r: number, amp: number, seed: number, u = 0): string {
  const q = nas(seed);
  const R = Math.min(r, h / 2 - u, w / 2 - u);
  const p: P[] = [];
  const rub = (x: number, y: number, nx: number, ny: number) => {
    const o = (q() - 0.5) * 2 * amp;
    p.push([x + nx * o, y + ny * o]);
  };
  const L = Math.max(2, Math.round((w - 2 * R) / 26));
  const V = Math.max(0, Math.round((h - 2 * R - 2 * u) / 26));
  const kut = (cx: number, cy: number, a0: number) => {
    for (let i = 0; i <= 3; i++) {
      const a = a0 + (i / 3) * (Math.PI / 2);
      rub(cx + Math.cos(a) * R, cy + Math.sin(a) * R, Math.cos(a), Math.sin(a));
    }
  };
  for (let i = 1; i < L; i++) rub(u + R + ((w - 2 * u - 2 * R) * i) / L, u, 0, -1);
  kut(w - u - R, u + R, -Math.PI / 2);
  for (let i = 1; i < V; i++) rub(w - u, u + R + ((h - 2 * u - 2 * R) * i) / V, 1, 0);
  kut(w - u - R, h - u - R, 0);
  for (let i = 1; i < L; i++) rub(w - u - R - ((w - 2 * u - 2 * R) * i) / L, h - u, 0, 1);
  kut(u + R, h - u - R, Math.PI / 2);
  for (let i = 1; i < V; i++) rub(u, h - u - R - ((h - 2 * u - 2 * R) * i) / V, -1, 0);
  kut(u + R, u + R, Math.PI);
  return glatko(p);
}
/** Ručno trgan ili klesan rub: kratke ravne crte s malim odstupanjem; `z` = zasječeni kutovi (kao na etiketi). */
function klesan(w: number, h: number, amp: number, korak: number, seed: number, z = 0): string {
  const q = nas(seed);
  const o = () => (q() - 0.5) * 2 * amp;
  const p: P[] = [];
  const niz = (a: P, b: P) => {
    const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / korak));
    for (let i = 0; i < n; i++) p.push([a[0] + ((b[0] - a[0]) * i) / n + (i ? o() : 0), a[1] + ((b[1] - a[1]) * i) / n + (i ? o() : 0)]);
  };
  const u = amp;
  // zasjek u kutu: četvrtina kruga prema unutra
  const kut = (cx: number, cy: number, a0: number) => {
    if (!z) return p.push([cx, cy]);
    for (let i = 0; i <= 3; i++) {
      const a = a0 - (i / 3) * (Math.PI / 2);
      p.push([cx + Math.cos(a) * z, cy + Math.sin(a) * z]);
    }
  };
  const [x0, y0, x1, y1] = [u, u, w - u, h - u];
  niz([x0 + z, y0], [x1 - z, y0]);
  kut(x1, y0, Math.PI);
  niz([x1, y0 + z], [x1, y1 - z]);
  kut(x1, y1, -Math.PI / 2);
  niz([x1 - z, y1], [x0 + z, y1]);
  kut(x0, y1, 0);
  niz([x0, y1 - z], [x0, y0 + z]);
  kut(x0, y0, Math.PI / 2);
  return 'M' + p.map((x) => `${f1(x[0])} ${f1(x[1])}`).join('L') + 'Z';
}
const zaobljen = (x: number, y: number, w: number, h: number, r: number) => {
  const q = Math.max(0, Math.min(r, w / 2, h / 2));
  return `M${f1(x + q)} ${f1(y)}H${f1(x + w - q)}A${f1(q)} ${f1(q)} 0 0 1 ${f1(x + w)} ${f1(y + q)}V${f1(y + h - q)}A${f1(q)} ${f1(q)} 0 0 1 ${f1(x + w - q)} ${f1(y + h)}H${f1(x + q)}A${f1(q)} ${f1(q)} 0 0 1 ${f1(x)} ${f1(y + h - q)}V${f1(y + q)}A${f1(q)} ${f1(q)} 0 0 1 ${f1(x + q)} ${f1(y)}Z`;
};
/** Čep sa strane: blago bačvast, desno mu se vidi okrugli kraj. */
const cep = (w: number, h: number) => `M4 1.2Q${f1(w / 2)} -0.6 ${f1(w - 6)} 1.2Q${f1(w - 0.4)} ${f1(h * 0.18)} ${f1(w - 0.4)} ${f1(h / 2)}Q${f1(w - 0.4)} ${f1(h * 0.82)} ${f1(w - 6)} ${f1(h - 1.2)}Q${f1(w / 2)} ${f1(h + 0.6)} 4 ${f1(h - 1.2)}Q0.8 ${f1(h * 0.82)} 0.8 ${f1(h / 2)}Q0.8 ${f1(h * 0.18)} 4 1.2Z`;
/** Položena boca: dno lijevo, grlo desno; trup je ravan do `VRAT` px od kraja (dotle ide i etiketa). */
const VRAT = 18;
const boca = (w: number, h: number) => {
  const g = Math.min(6, h * 0.17);
  const m = h / 2;
  return `M8 0.8H${f1(w - VRAT)}C${f1(w - 12)} 0.8 ${f1(w - 14)} ${f1(m - g)} ${f1(w - 9)} ${f1(m - g)}H${f1(w - 4)}V${f1(m - g - 1.4)}H${f1(w - 0.8)}V${f1(m + g + 1.4)}H${f1(w - 4)}V${f1(m + g)}H${f1(w - 9)}C${f1(w - 14)} ${f1(m + g)} ${f1(w - 12)} ${f1(h - 0.8)} ${f1(w - VRAT)} ${f1(h - 0.8)}H8C2.6 ${f1(h - 0.8)} 0.8 ${f1(h - 4)} 0.8 ${f1(h - 9)}Q3 ${f1(m)} 0.8 9C0.8 4 2.6 0.8 8 0.8Z`;
};

// ——— materijali (nacrtani jednom) ———
type Mat = 'papir' | 'pluto' | 'skriljevac' | 'kreda' | 'hrast' | 'svijetliHrast' | 'koza' | 'srebro' | 'zlato' | 'crno';
const slike: Partial<Record<Mat, string>> = {};
// (šire od najšireg gumba, da se spoj ponavljanja nikad ne vidi)
const TW = 460;
const TH = 180;
function mat(ime: Mat): string {
  const ima = slike[ime];
  if (ima) return ima;
  const c = document.createElement('canvas');
  c.width = TW * 2;
  c.height = TH * 2;
  const g = c.getContext('2d') as CanvasRenderingContext2D;
  g.scale(2, 2);
  const q = nas(ime.length * 37 + ime.charCodeAt(0));
  const boja = (b: string, a: number) => {
    g.globalAlpha = a;
    g.fillStyle = b;
    g.strokeStyle = b;
  };
  const elipsa = (x: number, y: number, a: number, b: number, k: number) => {
    g.beginPath();
    g.ellipse(x, y, a, b, k, 0, 7);
    g.fill();
  };
  const puna = (b: string) => {
    boja(b, 1);
    g.fillRect(0, 0, TW, TH);
  };
  const zrno = (snaga: number) => {
    const im = g.getImageData(0, 0, c.width, c.height);
    for (let i = 0; i < im.data.length; i += 4) {
      const v = (q() - 0.5) * snaga;
      im.data[i] += v;
      im.data[i + 1] += v;
      im.data[i + 2] += v;
    }
    g.putImageData(im, 0, 0);
  };
  const godovi = (n: number, boje: string[], a: number) => {
    g.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const y = (TH * i) / n + (q() - 0.5) * 5;
      const [A, L, F] = [0.6 + q() * 2.4, 60 + q() * 90, q() * 7];
      boja(boje[Math.floor(q() * boje.length)], a * (0.35 + 0.65 * q()));
      g.lineWidth = 0.5 + q() * 1.7;
      g.beginPath();
      for (let x = -4; x <= TW + 4; x += 8) g.lineTo(x, y + Math.sin(x / L * 6.28 + F) * A);
      g.stroke();
    }
  };
  const cetkano = (svijetlo: string, tamno: string) => {
    for (let i = 0; i < 1090; i++) {
      boja(q() < 0.55 ? svijetlo : tamno, 0.05 + q() * 0.16);
      g.fillRect(q() * TW - 60, q() * TH, 40 + q() * 190, 0.5 + q() * 0.6);
    }
  };
  if (ime === 'papir') {
    puna('#F2E9D6');
    for (let i = 0; i < 106; i++) { boja('#A98858', 0.02 + q() * 0.03); elipsa(q() * TW, q() * TH, 14 + q() * 34, 10 + q() * 22, q() * 3); }
    for (let i = 0; i < 743; i++) { boja(q() < 0.6 ? '#9C8258' : '#FFFFFF', 0.1 + q() * 0.16); g.lineWidth = 0.4; const [x, y, a] = [q() * TW, q() * TH, q() * 6.3]; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * 4, y + Math.sin(a) * 4 + 1.5, x + Math.cos(a) * 9, y + Math.sin(a) * 9); g.stroke(); }
    zrno(9);
  } else if (ime === 'crno') {
    puna('#17110F');
    for (let i = 0; i < 460; i++) { boja('#6A5648', 0.08 + q() * 0.12); g.lineWidth = 0.4; const [x, y, a] = [q() * TW, q() * TH, q() * 6.3]; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 8, y + Math.sin(a) * 8); g.stroke(); }
    zrno(8);
  } else if (ime === 'pluto') {
    puna('#CFA374');
    const b = ['#B98653', '#DDB688', '#E8C89D', '#AE7C48', '#C6975F'];
    for (let i = 0; i < 4069; i++) { boja(b[Math.floor(q() * b.length)], 0.25 + q() * 0.4); elipsa(q() * TW, q() * TH, 0.6 + q() * 2.6, 0.5 + q() * 1.7, q() * 3); }
    for (let i = 0; i < 159; i++) { const [x, y, a] = [q() * TW, q() * TH, 1 + q() * 2.8]; boja('#5B371B', 0.3 + q() * 0.3); elipsa(x, y, a, 0.5 + q() * 0.9, (q() - 0.5) * 0.7); boja('#F1D7B0', 0.4); elipsa(x, y + 1.1, a * 0.8, 0.4, 0); }
  } else if (ime === 'skriljevac') {
    puna('#23282B');
    for (let i = 0; i < 81; i++) { boja('#DDE6E8', 0.012 + q() * 0.024); g.lineWidth = 8 + q() * 30; g.beginPath(); const y = q() * TH; g.moveTo(-10, y); g.bezierCurveTo(TW * 0.3, y - 30 + q() * 60, TW * 0.7, y - 30 + q() * 60, TW + 10, y - 20 + q() * 40); g.stroke(); }
    for (let i = 0; i < 124; i++) { boja(q() < 0.5 ? '#0F1315' : '#8FA0A6', 0.12 + q() * 0.16); g.lineWidth = 0.4; const [x, y] = [q() * TW, q() * TH]; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 8 + q() * 26, y + (q() - 0.5) * 8); g.stroke(); }
    zrno(10);
  } else if (ime === 'kreda') {
    puna('#EDEBE2');
    for (let i = 0; i < 265; i++) { boja('#3A4245', 0.03 + q() * 0.06); g.lineWidth = 0.7 + q() * 2; const [x, y] = [q() * (TW + 60) - 30, q() * (TH + 60) - 30]; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 30 + q() * 46, y - 20 - q() * 26); g.stroke(); }
    for (let i = 0; i < 743; i++) { boja('#2A3033', 0.07 + q() * 0.13); elipsa(q() * TW, q() * TH, 0.3 + q() * 0.6, 0.3 + q() * 0.5, 0); }
  } else if (ime === 'hrast') {
    puna('#553620');
    godovi(64, ['#34200F', '#7A5231', '#42280F', '#6B4527'], 0.62);
    for (let i = 0; i < 425; i++) { boja('#24140A', 0.18 + q() * 0.25); g.fillRect(q() * TW, q() * TH, 3 + q() * 9, 0.5); }
  } else if (ime === 'svijetliHrast') {
    puna('#E6C897');
    godovi(64, ['#C79C62', '#F3E0BC', '#D3AC75', '#B98C52'], 0.6);
    for (let i = 0; i < 354; i++) { boja('#8E6634', 0.16 + q() * 0.22); g.fillRect(q() * TW, q() * TH, 3 + q() * 9, 0.5); }
  } else if (ime === 'koza') {
    puna('#3C2418');
    for (let i = 0; i < 2654; i++) { const [x, y, r] = [q() * TW, q() * TH, 1 + q() * 1.9]; boja('#1D0F08', 0.32); elipsa(x + 0.5, y + 0.6, r, r * 0.8, q() * 3); boja('#7A5138', 0.2 + q() * 0.16); elipsa(x, y, r * 0.8, r * 0.6, q() * 3); }
  } else if (ime === 'srebro') {
    puna('#CBD0D3');
    cetkano('#FFFFFF', '#6E777C');
  } else {
    puna('#DDB45C');
    cetkano('#FFF1BE', '#8A6320');
  }
  g.globalAlpha = 1;
  return (slike[ime] = c.toDataURL('image/jpeg', 0.9));
}

// ——— dijelovi ———
const sve: React.CSSProperties = { position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 };
/** Ploha zadana putanjom, ispunjena bojom ili materijalom (`prije`: prijelaz preko materijala). */
function Ploha({ d, m, prije, boja, seed = 0 }: { d: string; m?: Mat; prije?: string; boja?: string; seed?: number }) {
  const slika = [prije, m ? `url(${mat(m)})` : null].filter(Boolean).join(',');
  const n = prije ? prije.split('-gradient(').length - 1 : 0;
  const redom = (iznad: string, dolje: string) => [...Array(n).fill(iznad), ...(m ? [dolje] : [])].join(',');
  return <div style={{ ...sve, clipPath: `path("${d}")`, WebkitClipPath: `path("${d}")`, backgroundColor: boja, backgroundImage: slika || undefined, backgroundSize: redom('100% 100%', `${TW}px ${TH}px`), backgroundPosition: redom('0 0', `${-((seed * 53) % 170)}px ${-((seed * 31) % 110)}px`) } as React.CSSProperties} />;
}
function Crte({ w, h, children }: { w: number; h: number; children: React.ReactNode }) {
  return <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{ ...sve, overflow: 'visible' }} fill="none" strokeLinecap="round" strokeLinejoin="round">{children}</svg>;
}
const sjena = (d: string, a = 0.45, y = 2) => <path d={d} fill={`rgba(0,0,0,${a})`} transform={`translate(0 ${y})`} />;
const zakovica = (x: number, y: number, r = 2) => <g key={`${x},${y}`}><circle cx={x} cy={y} r={r} fill="#20140C" /><circle cx={x - r * 0.25} cy={y - r * 0.3} r={r * 0.55} fill="#8B8279" /></g>;

/** Slobodna crta oko riječi, kao zaokružena olovkom (kraj prijeđe početak). */
function zaokruzeno(w: number, h: number, seed: number): string {
  const q = nas(seed);
  const p: P[] = [];
  const poc = -2.3 + (q() - 0.5) * 0.5;
  for (let i = 0; i <= 15; i++) {
    const a = poc + (i / 13) * Math.PI * 2;
    const r = 1 + (i > 12 ? 0.07 * (i - 12) : 0) + (q() - 0.5) * 0.05;
    p.push([w / 2 + Math.cos(a) * (w / 2 - 1) * Math.min(r, 1.06) * (1 - 0.06 * Math.abs(Math.sin(a * 2))), h / 2 + Math.sin(a) * (h / 2 - 2.5) * r]);
  }
  return glatko(p, false);
}

const R = (h: number, polje?: boolean) => (polje ? Math.min(16, h / 2) : h / 2);

export const IZGLEDI: Izgled[] = [
  {
    id: 1, ime: 'Dimljeno staklo', opis: 'Tamno staklo, bijele riječi. Odabrano je bijelo s tamnim riječima.', tx: '#FBF7F3', ink: '#1A1116', znak: ['#FAF6F0', '#1A1116'],
    off: (w, h, s, p) => { const d = nemiran(w, h, R(h, p), 0.7, s, 1); return <><Ploha d={d} boja="rgba(13,8,13,0.78)" prije="linear-gradient(180deg,rgba(255,255,255,.17),rgba(255,255,255,.03) 46%,rgba(255,255,255,0) 60%)" /><Crte w={w} h={h}><path d={d} stroke="rgba(255,255,255,.42)" strokeWidth={1} /></Crte></>; },
    on: (w, h, s, p) => { const d = nemiran(w, h, R(h, p), 0.9, s, 0.6); return <><Crte w={w} h={h}><path d={d} stroke="rgba(255,255,255,.22)" strokeWidth={6} /></Crte><Ploha d={d} boja="#FAF6F0" prije="linear-gradient(180deg,#fff,rgba(255,255,255,0) 50%,rgba(120,100,110,.2))" /></>; }
  },
  {
    id: 2, ime: 'Mliječno staklo', opis: 'Svijetlo mutno staklo, tamne riječi. Odabrano je tamno, s bijelim rubom.', tx: '#21161D', ink: '#FFFFFF', znak: ['#FFFFFF', '#21161D'],
    off: (w, h, s, p) => { const d = nemiran(w, h, R(h, p), 0.6, s, 1); return <><Ploha d={d} boja="rgba(247,243,240,0.88)" prije="linear-gradient(180deg,rgba(255,255,255,.75),rgba(255,255,255,0) 55%)" /><Crte w={w} h={h}><path d={d} stroke="rgba(255,255,255,.9)" strokeWidth={1} /></Crte></>; },
    on: (w, h, s, p) => { const d = nemiran(w, h, R(h, p), 0.6, s, 1.2); return <><Ploha d={d} boja="#150D13" prije="linear-gradient(180deg,rgba(255,255,255,.16),rgba(255,255,255,0) 55%)" /><Crte w={w} h={h}><path d={d} stroke="#fff" strokeWidth={2.4} /></Crte></>; }
  },
  {
    id: 3, ime: 'Samo riječi', opis: 'Bez okvira, iza riječi samo meka sjena. Odabrano je zaokruženo olovkom.', tx: '#FFFFFF', ink: '#FFFFFF', znak: ['#FFFFFF', '#1A1116'],
    off: (w, h, _s, p) => <div style={{ ...sve, left: -10, right: -10, top: -5, bottom: -5, background: p ? undefined : 'radial-gradient(closest-side,rgba(6,2,6,.66),rgba(6,2,6,.5) 52%,rgba(6,2,6,0))', backgroundColor: p ? 'rgba(6,2,6,.5)' : undefined, borderRadius: p ? 22 : undefined, filter: p ? 'blur(3px)' : undefined }} />,
    on: (w, h, s) => { const d = zaokruzeno(w, h, s); return <><div style={{ ...sve, left: -10, right: -10, top: -5, bottom: -5, background: 'radial-gradient(closest-side,rgba(6,2,6,.7),rgba(6,2,6,.55) 52%,rgba(6,2,6,0))' }} /><Crte w={w} h={h}><path d={d} stroke="#fff" strokeWidth={2.1} pathLength={1} className="pod-crtaj" /></Crte></>; }
  },
  {
    id: 4, ime: 'Etiketa', opis: 'Male papirnate etikete. Odabrana je crna sa zlatnim slovima.', tx: '#2B1B14', ink: '#F7E2AE', znak: ['#F2E9D6', '#2B1B14'],
    off: (w, h, s) => { const d = klesan(w, h, 0.7, 6, s, 5); return <><Crte w={w} h={h}>{sjena(d)}</Crte><Ploha d={d} m="papir" seed={s} prije="linear-gradient(180deg,rgba(255,255,255,.3),rgba(120,90,50,.12))" /><Crte w={w} h={h}><path d={klesan(w - 7, h - 7, 0, 999, s, 4)} transform="translate(3.5 3.5)" stroke="rgba(110,78,44,.62)" strokeWidth={0.9} /></Crte></>; },
    on: (w, h, s) => { const d = klesan(w, h, 0.7, 6, s, 5); return <><Crte w={w} h={h}>{sjena(d, 0.6)}</Crte><Ploha d={d} m="crno" seed={s} /><Crte w={w} h={h}><path d={klesan(w - 6, h - 6, 0, 999, s, 4)} transform="translate(3 3)" stroke="#DDB45C" strokeWidth={1.5} /><path d={klesan(w - 11, h - 11, 0, 999, s, 3)} transform="translate(5.5 5.5)" stroke="rgba(221,180,92,.55)" strokeWidth={0.7} /></Crte></>; }
  },
  {
    id: 5, ime: 'Pluto', opis: 'Riječi utisnute u čep. Odabrani je čep zagorio, slova su svijetla.', tx: '#32190B', ink: '#FFF0D8', znak: ['#CFA374', '#32190B'], pomak: 3,
    off: (w, h, s, p) => { const d = p ? klesan(w, h, 0.5, 9, s, 0) : cep(w, h); return <><Crte w={w} h={h}>{sjena(d, 0.42)}</Crte><Ploha d={d} m="pluto" seed={s} prije="linear-gradient(90deg,rgba(214,171,124,0) 4%,rgba(214,171,124,.74) 17%,rgba(214,171,124,.74) 83%,rgba(214,171,124,0) 96%),linear-gradient(180deg,rgba(255,240,214,.42),rgba(255,240,214,0) 30%,rgba(70,36,12,0) 68%,rgba(70,36,12,.4))" />{p ? null : <Crte w={w} h={h}><path d={`M${f1(w - 6)} 1.4Q${f1(w - 10.5)} ${f1(h / 2)} ${f1(w - 6)} ${f1(h - 1.4)}`} stroke="rgba(80,44,18,.5)" strokeWidth={1} /></Crte>}</>; },
    on: (w, h, s, p) => { const d = p ? klesan(w, h, 0.5, 9, s, 0) : cep(w, h); return <><Crte w={w} h={h}>{sjena(d, 0.5)}</Crte><Ploha d={d} m="pluto" seed={s} prije="radial-gradient(120% 160% at 50% 50%,rgba(52,23,9,.93),rgba(60,27,10,.9) 60%,rgba(92,48,20,.72) 92%)" /><Crte w={w} h={h}>{p ? null : <path d={`M${f1(w - 6)} 1.4Q${f1(w - 10.5)} ${f1(h / 2)} ${f1(w - 6)} ${f1(h - 1.4)}`} stroke="rgba(255,226,186,.45)" strokeWidth={1} />}<path d={d} stroke="#F0CFA0" strokeWidth={1.3} /></Crte></>; }
  },
  {
    id: 6, ime: 'Kreda', opis: 'Pločice od škriljevca, riječi kredom. Odabrana je ispunjena kredom.', tx: '#F6F5EF', ink: '#15191B', znak: ['#EDEBE2', '#15191B'],
    off: (w, h, s) => { const d = klesan(w, h, 0.9, 11, s, 0); return <><Crte w={w} h={h}>{sjena(d, 0.4)}</Crte><Ploha d={d} m="skriljevac" seed={s} /><Crte w={w} h={h}><path d={d} stroke="rgba(214,226,230,.34)" strokeWidth={0.9} /></Crte></>; },
    on: (w, h, s) => { const d = klesan(w, h, 0.9, 11, s, 0); return <><Ploha d={d} m="skriljevac" seed={s} /><Ploha d={nemiran(w, h, 6, 1.1, s + 3, 2.4)} m="kreda" seed={s} /></>; }
  },
  {
    id: 7, ime: 'Hrastova daska', opis: 'Daščice od stare bačve. Odabrana je od svijetlog, svježeg hrasta.', tx: '#FFF4E2', ink: '#2A160A', znak: ['#E6C897', '#2A160A'],
    off: (w, h, s) => { const d = klesan(w, h, 0.8, 17, s, 0); return <><Crte w={w} h={h}>{sjena(d, 0.45)}</Crte><Ploha d={d} m="hrast" seed={s} prije="linear-gradient(180deg,rgba(255,220,170,.14),rgba(0,0,0,0) 30%,rgba(0,0,0,.28))" /><Crte w={w} h={h}>{[4.8, w - 4.8].map((x) => zakovica(x, h / 2))}</Crte></>; },
    on: (w, h, s) => { const d = klesan(w, h, 0.8, 17, s, 0); return <><Crte w={w} h={h}>{sjena(d, 0.5)}</Crte><Ploha d={d} m="svijetliHrast" seed={s} prije="linear-gradient(180deg,rgba(255,255,255,.35),rgba(255,255,255,0) 35%,rgba(110,70,20,.22))" /><Crte w={w} h={h}><path d={d} stroke="rgba(255,240,208,.8)" strokeWidth={1.1} />{[4.8, w - 4.8].map((x) => zakovica(x, h / 2))}</Crte></>; }
  },
  {
    id: 8, ime: 'Kožna karta vina', opis: 'Prošivena koža i zlatna slova. Odabrano dobije zlatnu pločicu.', tx: '#F9E6BE', ink: '#2A1507', znak: ['#DDB45C', '#2A1507'],
    off: (w, h, s) => <><Crte w={w} h={h}>{sjena(zaobljen(0.5, 0.5, w - 1, h - 1, 10), 0.45)}</Crte><Ploha d={zaobljen(0.5, 0.5, w - 1, h - 1, 10)} m="koza" seed={s} prije="linear-gradient(180deg,rgba(255,214,170,.12),rgba(0,0,0,0) 40%,rgba(0,0,0,.3))" /><Crte w={w} h={h}><path d={zaobljen(4, 4, w - 8, h - 8, 7)} stroke="#CFA360" strokeWidth={1.1} strokeDasharray="4 3.4" /></Crte></>,
    on: (w, h, s) => <><Crte w={w} h={h}>{sjena(zaobljen(0.5, 0.5, w - 1, h - 1, 10), 0.5)}</Crte><Ploha d={zaobljen(0.5, 0.5, w - 1, h - 1, 10)} m="koza" seed={s} /><Ploha d={zaobljen(3, 3, w - 6, h - 6, 7)} m="zlato" seed={s} prije="linear-gradient(180deg,rgba(255,250,220,.6),rgba(255,250,220,0) 42%,rgba(110,72,16,.3))" /><Crte w={w} h={h}><path d={zaobljen(3, 3, w - 6, h - 6, 7)} stroke="rgba(96,62,14,.75)" strokeWidth={0.9} /></Crte></>
  },
  {
    id: 9, ime: 'Položena boca', opis: 'Male položene boce. Na odabranu se zalijepi bijela etiketa.', tx: '#FFFFFF', ink: '#231710', znak: ['#F2E9D6', '#231710'], pomak: 7,
    off: (w, h, s, p) => { const d = p ? zaobljen(0.8, 0.8, w - 1.6, h - 1.6, 14) : boca(w, h); return <><Crte w={w} h={h}>{sjena(d, 0.4)}</Crte><Ploha d={d} boja="#1A3525" prije="linear-gradient(180deg,#4F7A57 0%,#264A33 13%,#183122 44%,#122718 74%,#2C5539 94%,#55805A 100%)" /><Crte w={w} h={h}><path d={p ? `M14 5H${f1(w - 22)}` : `M9 5.2H${f1(w - VRAT - 3)}`} stroke="rgba(235,255,238,.5)" strokeWidth={1.6} />{p ? null : <path d={`M${f1(w - 9)} ${f1(h / 2 - 3)}H${f1(w - 5.5)}`} stroke="rgba(235,255,238,.45)" strokeWidth={1.1} />}<path d={d} stroke="rgba(190,226,196,.42)" strokeWidth={0.8} /></Crte></>; },
    on: (w, h, s, p) => { const d = p ? zaobljen(0.8, 0.8, w - 1.6, h - 1.6, 14) : boca(w, h); const L = p ? w - 8 : w - VRAT; const e = zaobljen(3.6, 3.6, L - 3.6, h - 7.2, 2.5); return <><Crte w={w} h={h}>{sjena(d, 0.5)}</Crte><Ploha d={d} boja="#1A3525" prije="linear-gradient(180deg,#5B8963 0%,#2C5439 13%,#1B3827 44%,#142B1B 74%,#33603F 94%,#5F8C64 100%)" /><Ploha d={e} m="papir" seed={s} prije="linear-gradient(180deg,rgba(255,255,255,.35),rgba(255,255,255,0) 45%,rgba(90,70,40,.2))" /><Crte w={w} h={h}>{p ? null : <path d={`M${f1(w - 9)} ${f1(h / 2 - 3)}H${f1(w - 5.5)}`} stroke="rgba(235,255,238,.55)" strokeWidth={1.1} />}<path d={`M6.4 6.4H${f1(L - 2.8)}M6.4 ${f1(h - 6.4)}H${f1(L - 2.8)}`} stroke="#B98A2F" strokeWidth={1.1} strokeLinecap="butt" /></Crte></>; }
  },
  {
    id: 10, ime: 'Srebrni tastevin', opis: 'Kovano srebro s ugraviranim slovima. Odabrano je od zlata.', tx: '#14191C', ink: '#2A1705', znak: ['#CBD0D3', '#14191C'],
    off: (w, h, s, p) => { const d = zaobljen(0.6, 0.6, w - 1.2, h - 1.2, R(h, p)); return <><Crte w={w} h={h}>{sjena(d, 0.45)}</Crte><Ploha d={d} m="srebro" seed={s} prije="linear-gradient(180deg,rgba(255,255,255,.75),rgba(255,255,255,.1) 40%,rgba(40,52,58,.36))" /><Crte w={w} h={h}><path d={zaobljen(3.6, 3.6, w - 7.2, h - 7.2, R(h, p))} stroke="rgba(52,64,70,.62)" strokeWidth={2.6} strokeDasharray="0 5.4" /><path d={zaobljen(3.3, 3.2, w - 7.2, h - 7.2, R(h, p))} stroke="rgba(255,255,255,.9)" strokeWidth={1.3} strokeDasharray="0 5.4" /></Crte></>; },
    on: (w, h, s, p) => { const d = zaobljen(0.6, 0.6, w - 1.2, h - 1.2, R(h, p)); return <><Crte w={w} h={h}>{sjena(d, 0.5)}<path d={d} stroke="rgba(255,226,150,.35)" strokeWidth={5} /></Crte><Ploha d={d} m="zlato" seed={s} prije="linear-gradient(180deg,rgba(255,252,226,.75),rgba(255,248,214,.05) 42%,rgba(104,66,12,.36))" /><Crte w={w} h={h}><path d={zaobljen(3.6, 3.6, w - 7.2, h - 7.2, R(h, p))} stroke="rgba(96,60,10,.7)" strokeWidth={2.6} strokeDasharray="0 5.4" /><path d={zaobljen(3.3, 3.2, w - 7.2, h - 7.2, R(h, p))} stroke="rgba(255,250,220,.95)" strokeWidth={1.3} strokeDasharray="0 5.4" /></Crte></>; }
  }
];

/** Nacrtaj materijale unaprijed, jedan po jedan, da prvi dodir na primjer ne zapne. */
export function zagrij() {
  const svi: Mat[] = ['papir', 'crno', 'pluto', 'skriljevac', 'kreda', 'hrast', 'svijetliHrast', 'koza', 'zlato', 'srebro'];
  const dalje = () => {
    const m = svi.shift();
    if (!m) return;
    mat(m);
    setTimeout(dalje, 160);
  };
  dalje();
}

let css = false;
function stil() {
  if (css || typeof document === 'undefined') return;
  css = true;
  const e = document.createElement('style');
  e.textContent = '@keyframes pod-uđi{from{opacity:0}}@keyframes pod-izađi{to{opacity:0}}@keyframes pod-crtaj{from{stroke-dashoffset:1}}.pod-uđi{animation:pod-uđi .34s ease-out both}.pod-izađi{animation:pod-izađi .34s ease-in both}.pod-crtaj{stroke-dasharray:1;stroke-dashoffset:0;animation:pod-crtaj .5s cubic-bezier(.3,.6,.3,1) both}@media (prefers-reduced-motion:reduce){.pod-uđi,.pod-izađi,.pod-crtaj{animation-duration:.01s}}';
  document.head.appendChild(e);
}

/** Podloga jednog gumba ili polja. Kad se promijeni primjer, stara se ugasi dok se nova pali. */
export function Podloga({ s, k, w, h, seed: sjeme, polje, blijedo }: { s: Izgled; k: number; w: number; h: number; seed: number; polje?: boolean; blijedo?: boolean }) {
  stil();
  const seed = w > 250 ? 0 : sjeme;
  const [par, setPar] = useState<{ sad: Izgled; prije: Izgled | null }>({ sad: s, prije: null });
  if (par.sad !== s) setPar({ sad: s, prije: par.sad });
  useEffect(() => {
    if (!par.prije) return;
    const t = setTimeout(() => setPar((p) => ({ sad: p.sad, prije: null })), 380);
    return () => clearTimeout(t);
  }, [par]);
  const sloj = (x: Izgled, razred: string) => (
    <div key={x.id} className={razred} style={sve}>
      {k < 1 ? <div style={sve}>{x.off(w, h, seed, polje)}</div> : null}
      {k > 0 ? <div style={{ ...sve, opacity: k }}>{x.on(w, h, seed, polje)}</div> : null}
    </div>
  );
  return (
    <div aria-hidden style={{ position: 'absolute', zIndex: -1, left: 0, top: 0, width: w, height: h, pointerEvents: 'none', opacity: blijedo ? 0.72 : 1 }}>
      {par.prije ? sloj(par.prije, 'pod-izađi') : null}
      {sloj(par.sad, par.prije ? 'pod-uđi' : '')}
    </div>
  );
}
