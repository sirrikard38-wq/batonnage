// Pozadina otvorenog vina (stranica vina, analiza): velika čaša baš tog vina, kako je opisano u analizi – boja,
// obojenost, bistroća, rubna nijansa, suze, mjehurići i pjena (vidi logic/wineLook.ts). Kad se promijeni odgovor
// (ili prosjek analiza), čaša se glatko prelije u novi izgled; u analizi vino raste s brojem odgovora. Vino prati
// nagib i pokret mobitela (zavrti se kao čaša u ruci), a svakih desetak sekundi se samo lagano zavrti, da se vide
// suze kakve piše u analizi; dodir čaše je isto zavrti.
// „Suton”: dok je vrh stranice (logic/stage.ts, components/SutonStage.tsx) na zaslonu, čaša je u samom vrhu, na
// njegovu platnu – putuje sa stranicom kao i sve ostalo, cijela i svijetla: posuda iznutra bijela, oko nje mekan
// bijeli sjaj, a iz kuta odabrane kategorije dolazi svjetlo u boji vina (pri listanju kategorija klizi iz kuta u
// kut). Tek kad vrh potpuno ode sa zaslona, čaša se tiho „prebaci” u pozadinu (tamna, prozirna, u sredini zaslona,
// iza teksta), a kad se vrh vrati, obratno. Isto vino (isti pokret) u obje.
// Iza čaše je tamna podloga s blagim sjajem u boji vina.
import type { WineType } from '../../data/form';
import type { Stage } from '../../logic/stage';
import { readAccel, readFullRoll, readFullRollRaw, readRollRate } from '../../logic/tilt';
import type { WineLook } from '../../logic/wineLook';
import { accentRgba, RGB, Scene } from './common';
import { drawGlass, drawWine, GlassKind, glassShape, inWine, makeWine, pathOf, setLevel, setTears, stepWine } from './wine';

const KIND: Record<WineType, GlassKind> = { crno: 'bordeaux', bijelo: 'bijelo', rose: 'bijelo', pjenusavo: 'flute', desertno: 'desert' };
// čaša odabrana u analizi (data/glasses) → oblik pozadinske čaše; ostale (bez stalka, dekanter) prate vrstu vina
const BY_GLASS: Record<string, GlassKind> = { iso: 'bijelo', tulipan: 'bijelo', bordeaux: 'bordeaux', kristal: 'bordeaux', burgundija: 'burgundy', flauta: 'flute', coupe: 'coupe', desertna: 'desert' };
/** Oblik pozadinske čaše za ovo vino. */
export const glassKindOf = (look: WineLook): GlassKind => (look.glass && BY_GLASS[look.glass]) || KIND[look.type] || 'bordeaux';

// puna mjera vina: oko tri četvrtine posude (nikad do ruba)
const FULL = 0.72;
// bijeli sjaj oko posude (px) i razlučivost njegove slike
const AURA = 30;
const AURA_K = 2;

const hex = (s: string): RGB => {
  const m = /^#?([0-9a-f]{6})$/i.exec(s.trim());
  if (!m) return [122, 31, 43];
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const css = (c: RGB, a: number) => `rgba(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])},${a.toFixed(3)})`;
const mixc = (a: RGB, b: RGB, k: number): RGB => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const HAZE: RGB = [214, 204, 196];

/**
 * `stage` je vrh stranice (ako ga ima), `oy` gdje je pozadina na zaslonu (px od vrha prozora), `dim` koliko je
 * pozadina zatamnjena.
 */
export function vinoScene(w: number, h: number, look: { current: WineLook }, stage?: { current: Stage | undefined }, oy = 0, dim = 0): Scene {
  void dim;
  const sh = glassShape(glassKindOf(look.current));
  const bowl = pathOf(sh);
  // pozadinska čaša: u sredini zaslona (30 % manja nego prije – oko polovice visine zaslona)
  const tall = sh.sl + sh.bh + 8;
  const S0 = 0.7 * Math.min((w * 0.8) / (2 * sh.mw), (h * 0.66) / tall);
  const fx0 = w / 2;
  const fy0 = h / 2 + (tall * S0) / 2;
  // čaša u vrhu: cijela (rub, posuda, stalak i stopa), po sredini vrha; sa strane mjesto za kategorije u kutovima
  const FOOT = 4.5;
  const inStage = (W: number, H: number) => {
    const S = Math.min((H * 0.9) / (sh.sl + sh.bh + FOOT), (W * 0.4) / (2 * sh.mw));
    return { S, fx: W / 2, fy: H / 2 - (S * (sh.rimY + FOOT)) / 2 };
  };
  let level = FULL * look.current.fill;
  const wine = makeWine(sh, level);
  setTears(wine, look.current.tears);
  // izgled koji se glatko približava traženom
  let col = hex(look.current.colour);
  let rim: RGB = look.current.rim ? hex(look.current.rim) : mixc(col, [255, 255, 255], 0.35);
  let depth = look.current.depth;
  let haze = look.current.haze;
  let foam = look.current.foam;
  const bubbles: { x: number; y: number; ph: number }[] = [];
  // sama vrtnja: svakih 11–16 s lagano zavrti čašu ~2,4 s (i na dodir čaše)
  let nextSwirl = 3 + Math.random() * 3;
  let swirlT = -1;
  let swirlsSeen = stage?.current?.get().swirls ?? 0;
  // čaša u vrhu se pokaže tek kad se zna gdje je vrh (glatko); pozadinska se vidi samo dok vrh nije na zaslonu
  let appear = stage?.current ? 0 : 1;
  let back = stage?.current ? 0 : 1;
  let catShown = 0;
  let catKnown = false;
  let measureIn = 0;
  // bijeli sjaj oko posude: slika se složi jednom za svako mjerilo (zamućenje je skupo, crtanje gotove slike nije)
  let aura: HTMLCanvasElement | null = null;
  let auraS = 0;
  const makeAura = (s: number): HTMLCanvasElement | null => {
    if (typeof document === 'undefined') return null;
    const bw = 2 * sh.mw * s;
    const bh = sh.bh * s;
    const cv = document.createElement('canvas');
    cv.width = Math.ceil((bw + 2 * AURA) * AURA_K);
    cv.height = Math.ceil((bh + 2 * AURA) * AURA_K);
    const a = cv.getContext('2d');
    if (!a) return null;
    a.scale(AURA_K, AURA_K);
    a.translate(AURA + bw / 2, AURA - sh.rimY * s);
    a.scale(s, s);
    a.fillStyle = '#FFFFFF';
    a.shadowColor = 'rgba(255,255,255,0.85)';
    a.shadowBlur = 24 * AURA_K;
    a.fill(bowl);
    a.shadowBlur = 9 * AURA_K;
    a.fill(bowl);
    return cv;
  };
  /** Čaša s vinom na mjestu (fx, fy) u mjerilu S; `white` = bijela posuda (vrh), inače tamna, prozirna (pozadina). */
  const paintGlass = (g: CanvasRenderingContext2D, fx: number, fy: number, S: number, white: boolean, t: number) => {
    const L = look.current;
    g.save();
    if (white) {
      if (!aura || Math.abs(auraS - S) > 0.01) {
        aura = makeAura(S);
        auraS = S;
      }
      if (aura) g.drawImage(aura, fx - sh.mw * S - AURA, fy + sh.rimY * S - AURA, aura.width / AURA_K, aura.height / AURA_K);
    }
    // vino: tamnije i punije što je obojenije, mliječnije što je mutnije (na bijeloj posudi punije, kao na svjetlu)
    const body = mixc(mixc(col, [0, 0, 0], 0.28 * depth), HAZE, haze * 0.75);
    const fill = css(body, white ? 0.86 + 0.12 * depth : 0.5 + 0.42 * depth);
    const edge = foam > 0.05 ? css([255, 250, 236], 0.55 + 0.35 * foam) : css(rim, 0.9);
    g.translate(fx, fy);
    g.scale(S, S);
    drawWine(g, wine, fill, edge, t, 0.5, S, 1.2 + 4.5 * foam, white ? 1 : 0);
    if (L.bubbles && bubbles.length) {
      g.strokeStyle = 'rgba(255,246,220,.75)';
      g.lineWidth = 0.9 / S;
      const r = L.bubbles.size * (1.4 / Math.max(0.6, S));
      for (const b of bubbles) {
        g.beginPath();
        g.arc(b.x, b.y, r, 0, Math.PI * 2);
        g.stroke();
      }
    }
    if (!white) drawGlass(g, sh, 0.62, S);
    else {
      // na bijeloj posudi tamna crta (kao olovkom na papiru); stalak i stopa svijetli
      g.lineCap = 'round';
      g.lineJoin = 'round';
      g.lineWidth = 1.5 / S;
      g.strokeStyle = 'rgba(43,26,38,0.55)';
      g.stroke(bowl);
      g.beginPath();
      g.ellipse(0, sh.rimY, sh.rw, Math.max(2, sh.rw * 0.12), 0, 0, Math.PI * 2);
      g.stroke();
      g.strokeStyle = 'rgba(244,230,206,0.62)';
      g.lineWidth = 1.4 / S;
      g.beginPath();
      g.moveTo(0, sh.bowlY);
      g.lineTo(0, 0);
      g.stroke();
      g.beginPath();
      g.ellipse(0, 0, sh.fw, 4.5, 0, 0, Math.PI * 2);
      g.stroke();
    }
    g.restore();
  };
  // podloga: tamna, s blagim sjajem u boji vina iza čaše
  const base = (g: CanvasRenderingContext2D, gx: number, gy: number) => {
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, css(mixc(col, [12, 6, 10], 0.86), 1));
    bg.addColorStop(1, css(mixc(col, [8, 4, 6], 0.92), 1));
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    const r = Math.max(w, h) * 0.55;
    const gl = g.createRadialGradient(gx, gy, 10, gx, gy, r);
    gl.addColorStop(0, css(col, 0.16 + 0.1 * depth));
    gl.addColorStop(0.55, css(col, 0.05));
    gl.addColorStop(1, css(col, 0));
    g.fillStyle = gl;
    g.fillRect(0, 0, w, h);
  };
  /** Suton: svjetlo u boji vina iz kuta odabrane kategorije (Vidno gore lijevo, pa u krug do Zaključno dolje lijevo);
   *  `top` je vrh pozornice na zaslonu (putuje sa stranicom). */
  const dusk = (g: CanvasRenderingContext2D, top: number, height: number, k: number) => {
    const bot = top + height;
    const C4: [number, number][] = [[0, top], [w, top], [w, bot], [0, bot]];
    const f = ((catShown % 4) + 4) % 4;
    const i0 = Math.floor(f) % 4;
    const u = f - Math.floor(f);
    const p0 = C4[i0];
    const p1 = C4[(i0 + 1) % 4];
    const cx = p0[0] + (p1[0] - p0[0]) * u;
    const cy = p0[1] + (p1[1] - p0[1]) * u;
    const R = Math.max(w, height) * 1.16;
    const gr = g.createRadialGradient(cx, cy, 0, cx, cy, R);
    gr.addColorStop(0, css(col, 0.736 * k));
    gr.addColorStop(0.55, css(col, 0.24 * k));
    gr.addColorStop(1, css(col, 0));
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
  };
  return {
    draw(g, _w, _h, t, _tilt, dt) {
      const L = look.current;
      // izgled se prelije u novi (pola sekunde), vino dolijeva ili odlijeva (~1 s)
      const k = dt > 0 ? 1 - Math.exp(-dt / 0.5) : 1;
      col = mixc(col, hex(L.colour), k);
      rim = mixc(rim, L.rim ? hex(L.rim) : mixc(hex(L.colour), [255, 255, 255], 0.35), k);
      depth += (L.depth - depth) * k;
      haze += (L.haze - haze) * k;
      foam += (L.foam - foam) * k;
      const want = FULL * L.fill;
      if (Math.abs(want - level) > 0.001) {
        level += (want - level) * (dt > 0 ? 1 - Math.exp(-dt / 0.9) : 1);
        setLevel(wine, level);
      }
      setTears(wine, L.tears);
      // vrh stranice: gdje je (ponovno se izmjeri svakih pola sekunde – nešto iznad njega se možda učitalo),
      // koja je kategorija i koliko je stranica odlistana
      const sg = stage?.current;
      if (sg && (measureIn -= dt) <= 0) {
        measureIn = 0.5;
        sg.measure();
      }
      const st = sg ? sg.get() : null;
      let stageTop = 0;
      let stageOn = false;
      if (st && st.known) {
        appear = dt > 0 ? Math.min(1, appear + dt / 0.35) : 1;
        // svjetlo klizi do odabrane kategorije najkraćim putem (dok prst lista, prati ga)
        const target = st.drag ?? st.cat;
        if (!catKnown) {
          catShown = target;
          catKnown = true;
        }
        const d = ((((target - catShown) % 4) + 6) % 4) - 2;
        catShown += d * (dt > 0 ? 1 - Math.exp(-dt / 0.16) : 1);
        // vrh na zaslonu sada (putuje sa stranicom); je li ijedan dio čaše u vrhu još na zaslonu
        stageTop = st.top - oy - st.scroll;
        const box = inStage(w, st.height);
        const gTop = stageTop + box.fy + sh.rimY * box.S - AURA;
        const gBot = stageTop + box.fy + FOOT * box.S;
        stageOn = gBot > 0 && gTop < h;
        if (st.swirls !== swirlsSeen) {
          swirlsSeen = st.swirls;
          if (swirlT < 0) swirlT = 0;
        }
      } else if (!sg) appear = 1;
      // pozadinska čaša: tiho se pojavi tek kad vrh ode sa zaslona, a nestane čim se vrh vrati (~0,25 s)
      const wantBack = sg ? (st && st.known && !stageOn ? 1 : 0) : 1;
      back += (wantBack - back) * (dt > 0 ? 1 - Math.exp(-dt / 0.25) : 1);
      if (back < 0.002) back = 0;
      // sjaj podloge iza čaše koja se vidi
      const sgx = w / 2;
      const sgy = st && st.known ? stageTop + st.height / 2 : fy0 + (S0 * (sh.rimY + sh.bowlY)) / 2;
      const bgy = fy0 + (S0 * (sh.rimY + sh.bowlY)) / 2;
      base(g, sgx, sgy + (bgy - sgy) * back);
      if (st && st.known) dusk(g, stageTop, st.height, appear * (0.45 + 0.55 * (1 - back)));
      // pokret: nagib, ubrzanje mobitela i povremena sama vrtnja
      const acc = readAccel();
      let ax = acc.x;
      let az = acc.z;
      nextSwirl -= dt;
      // (testna verzija: provjera smije isključiti samu vrtnju – da se vidi što ostane samo od nagiba ili mirovanja)
      if (process.env.EXPO_PUBLIC_STRESS === '1' && typeof window !== 'undefined' && (window as unknown as { __noSwirl?: boolean }).__noSwirl) nextSwirl = 5;
      if (nextSwirl <= 0 && swirlT < 0) swirlT = 0;
      if (swirlT >= 0) {
        swirlT += dt;
        const env = Math.sin(Math.min(1, swirlT / 2.4) * Math.PI);
        const om = 2 * Math.PI * 1.25;
        ax += 2.6 * env * Math.cos(om * swirlT);
        az += 2.6 * env * Math.sin(om * swirlT);
        if (swirlT > 2.4) {
          swirlT = -1;
          nextSwirl = 11 + Math.random() * 5;
        }
      }
      const roll = (readFullRoll() * Math.PI) / 180;
      const raw = (readFullRollRaw() * Math.PI) / 180;
      const rate = (readRollRate() * Math.PI) / 180;
      const sub = Math.max(1, Math.ceil(dt / 0.017));
      for (let q = 0; q < sub; q++) stepWine(wine, roll, dt / sub, 1.2, 0, rate, raw, ax, az);
      // mjehurići (pjenušac): nastaju i putuju ovdje, crtaju se s čašom
      if (L.bubbles) {
        if (dt > 0 && Math.random() < dt * L.bubbles.rate) bubbles.push({ x: (Math.random() - 0.5) * sh.mw * 0.5, y: sh.bowlY - 3, ph: Math.random() * 6 });
        for (let i = bubbles.length - 1; i >= 0; i--) {
          const b = bubbles[i];
          b.x += (-wine.gx * 42 + Math.sin(t * 6 + b.ph) * 2.4) * dt;
          b.y += -wine.gy * 42 * dt;
          if (!inWine(wine, b.x, b.y)) bubbles.splice(i, 1);
        }
      } else bubbles.length = 0;
      // pozadinska čaša (tamna, prigušena kao ostatak pozadine)
      if (back > 0) {
        g.save();
        g.globalAlpha = back;
        paintGlass(g, fx0, fy0, S0, false, t);
        g.restore();
      }
      // čaša u vrhu: na njegovu platnu (crta se samo dok je vrh na zaslonu)
      const cv = st && st.canvas;
      if (cv && st) {
        const c2 = cv.getContext('2d');
        if (c2) {
          const W = cv.width / st.dpr;
          const H = cv.height / st.dpr;
          c2.setTransform(st.dpr, 0, 0, st.dpr, 0, 0);
          c2.clearRect(0, 0, W, H);
          if (stageOn && appear > 0) {
            // (platno je malo više od vrha, da sjaj oko posude nigdje ne bude odrezan)
            const pad = (H - st.height) / 2;
            const box = inStage(W, st.height);
            c2.globalAlpha = appear;
            paintGlass(c2, box.fx, pad + box.fy, box.S, true, t);
            c2.globalAlpha = 1;
          }
        }
      }
      // tanka zlatna crta okvira, kao na ostalim pozadinama
      g.strokeStyle = accentRgba(0.16);
      g.lineWidth = 1;
      g.strokeRect(10, 10, w - 20, h - 20);
    },
  };
}
