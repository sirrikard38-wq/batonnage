// Pozadina otvorenog vina (stranica vina, analiza): velika čaša baš tog vina, kako je opisano u analizi (vidi
// logic/wineLook.ts). Svaki odgovor Vidnog se na čaši jasno vidi, a pri promjeni se vino glatko prelije u novi izgled
// (~0,5 s); u analizi vino raste s brojem odgovora:
//  · boja i obojenost: vino je tamnije u sredini (deblji sloj), a svjetlije uz stijenke (tanji sloj), kao kroz pravo
//    staklo (Beer–Lambert): slabo obojeno je svijetlo i prozirno, vrlo intenzivno ima tamnu, gustu jezgru;
//  · refleksije: tanak obrub uz stijenke i crta površine u toj nijansi, samo dok se vino giba;
//  · bistroća: maglićasto je mliječno, s lebdećim česticama i mekim rubom; što je bistrije, to je prozirnije – kroz
//    vino se vidi dno posude – a sjajno ima oštar svijetli rub, svjetlo u vinu i odsjaje;
//  · fluidnost: gusto vino se miče teže i sporije, s debljim rubom uz staklo; pri promjeni se čaša zavrti;
//  · pjenušac: mjehurići se dižu u nizovima (broj nizova, veličina, trajnost), a pjena na površini je kratkotrajna
//    (otočići koji nastaju i nestaju), ovratnik uz staklo ili obilna kapa.
// Vino prati nagib i pokret mobitela (zavrti se kao čaša u ruci), a svakih desetak sekundi se samo lagano zavrti, da
// se vide suze kakve piše u analizi; dodir čaše je isto zavrti.
// „Suton”: dok je vrh stranice (logic/stage.ts, components/SutonStage.tsx) na zaslonu, čaša je u samom vrhu, na
// njegovu platnu – putuje sa stranicom kao i sve ostalo, cijela i svijetla: posuda iznutra bijela, oko nje mekan
// bijeli sjaj, a iz kuta odabrane kategorije dolazi svjetlo u boji vina (pri listanju kategorija klizi iz kuta u
// kut). Kako bijela čaša listanjem odlazi preko vrha zaslona, tako se u pozadini (tamna, prozirna, u sredini zaslona, iza
// teksta) otkriva ista čaša – od dna prema gore, točno razmjerno: koliko bijele nema, toliko se pozadinske vidi. Pri
// povratku obrnuto: čim se pojavi dno bijele, pozadinska nestaje od vrha (vlasnik, 30. 12.; prije je granica bila crta
// ispod vrha stranice). Uz tamnu čašu crtaju se blijede riječi kategorija u njezinim kutovima (samo ukras), odabrana
// jasnija: donje dođu s dnom čaše, gornje s njezinim rubom. Isto vino (isti pokret, isti izgled) u obje.
// Iza čaše je tamna podloga s blagim sjajem u boji vina.
import type { WineType } from '../../data/form';
import type { Stage } from '../../logic/stage';
import { readAccel, readFullRoll, readFullRollRaw, readRollRate, tiltWorks } from '../../logic/tilt';
import type { WineLook } from '../../logic/wineLook';
import { HEAD_FAMILY } from '../../theme';
import { getK } from '../../textScale';
import { accentRgba, RGB, Scene } from './common';
import { GLASS_BY_ID } from '../../data/glasses';
import { SEL, WORD } from '../../logic/stage';
import { drawGlass, drawWine, GlassKind, glassShape, inWine, makeWine, pathOf, setLevel, setTears, stepWine, WineLayers } from './wine';

const KIND: Record<WineType, GlassKind> = { crno: 'bordeaux', bijelo: 'bijelo', rose: 'bijelo', pjenusavo: 'flute', desertno: 'desert' };
// (oblik odabrane čaše dolazi iz same čaše – `kind` u data/glasses.ts; svaka od 10 čaša crta se svojim oblikom)
/** Oblik pozadinske čaše za ovo vino. */
export const glassKindOf = (look: WineLook): GlassKind => (look.glass && GLASS_BY_ID[look.glass]?.kind) || KIND[look.type] || 'bordeaux';

// puna mjera vina: oko tri četvrtine posude (nikad do ruba)
const FULL = 0.72;
/** Debljina po kojoj se računa jedna boja vina, i koliko se od punih nijansi vidi dok se vino vrti. */
const BODY = 0.75;
const SHADE = 0.15;
// debljina obruba refleksije (60 % prvotnih 2,4, pa još 20 % tanje – vlasnik, 23. 12.)
const RIM_W = 1.15;
/** Riječi kategorija u kutovima pozadine: sve četiri jednako jasne, a pale se zajedno – razmjerno tome koliko je naslov
 *  kategorije otišao preko vrha zaslona; kad ga više nema, najjače (vlasnik, 1. 1. 2027.). */
const WORDS = 0.43;
/** Koliko brzo riječi prate listanje (kao LIGHT_W, ali brže: ~95 % puta za ~0,5 s; brzi zamah prstom ih ne smije samo stvoriti). */
const WORDS_W = 9;
/** Svjetlo iz kuta odabrane kategorije u pozadini (dođe s pozadinskom čašom, kad se lista dolje): jačina i doseg (polumjer
 *  kao dio veće strane zaslona). 22. 12.: 20 % slabije i 20 % uže (više prema kutu) nego prije (0,6 i 1,16). */
const BACK_DUSK = 0.6 * 0.8;
const BACK_DUSK_REACH = 1.16 * 0.8;
/** Svjetlo (suton u vrhu i u pozadini) ne prati listanje u svakoj sličici nego glatko, s oko sekundu duljim prijelazom
 *  (22. 12.: pri listanju dolje je „titralo”): kritično prigušena opruga, ~95 % puta za ~1 s. */
const LIGHT_W = 4.8;
/** Pozadinska čaša ne odsiječe se oštro ondje dokle je otkrivena: ovoliko CSS px (~0,5 cm na mobitelu) postupno nestaje,
 *  kao da ulazi u zamagljenje i izlazi iz njega (22. 12.). */
const FEATHER = 30;
/** Korak kritično prigušene opruge prema `to` (točno za svaki dt, bez prebačaja); vraća [položaj, brzina]. */
function follow(x: number, v: number, to: number, dt: number, w = LIGHT_W): [number, number] {
  if (!(dt > 0)) return [to, 0];
  const y0 = x - to;
  const c = v + w * y0;
  const e = Math.exp(-w * dt);
  return [to + (y0 + c * dt) * e, (v - w * c * dt) * e];
}
// bijeli sjaj oko posude (px) i razlučivost njegove slike
const AURA = 30;
const AURA_K = 2;
// pretapanje izgleda: vremenska konstanta (s) – nakon pola sekunde je novi izgled gotovo potpun (~92 %)
const BLEND = 0.2;
// svjetlo iza vina kad posuda nije bijela (0–255): vino je tada prigušenije, da se tekst preko njega čita
const BACK_DARK = 178;
// čestice u mutnom vinu, nizovi mjehurića, mjehurići pjene i najviše mjehurića odjednom
const SPECKS = 44;
const CHAINS = 9;
const FOAM_B = 96;
const MAX_BUBBLES = 280;

const hex = (s: string): RGB => {
  const m = /^#?([0-9a-f]{6})$/i.exec(s.trim());
  if (!m) return [122, 31, 43];
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const css = (c: RGB, a: number) => `rgba(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])},${Math.max(0, Math.min(1, a)).toFixed(3)})`;
const mixc = (a: RGB, b: RGB, k: number): RGB => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const scale = (a: RGB, k: number): RGB => [a[0] * k, a[1] * k, a[2] * k];
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
/** Trokutasta težina: 1 u `m`, 0 u `a` i `b` (za pretapanje među vrstama pjene). */
const hat = (x: number, a: number, m: number, b: number) => (x <= a || x >= b ? 0 : x < m ? (x - a) / (m - a) : (b - x) / (b - m));
/** Malo živahnija nijansa (refleksije moraju biti jasno vidljive). */
const vivid = (c: RGB, k = 1.3): RGB => {
  const l = (c[0] + c[1] + c[2]) / 3;
  return [Math.max(0, Math.min(255, l + (c[0] - l) * k)), Math.max(0, Math.min(255, l + (c[1] - l) * k)), Math.max(0, Math.min(255, l + (c[2] - l) * k))];
};
const LIGHT: RGB = [244, 230, 206];
const PENCIL: RGB = [43, 26, 38];
const MILK: RGB = [236, 231, 224];

/**
 * `stage` je vrh stranice (ako ga ima), `oy` gdje je pozadina na zaslonu (px od vrha prozora), `dim` koliko je
 * pozadina zatamnjena (čaša se crta preko zatamnjenja, pa ga – kad nije bijela – oponaša sama).
 */
export function vinoScene(w: number, h: number, look: { current: WineLook }, stage?: { current: Stage | undefined }, oy = 0, dim = 0, calm = false): Scene {
  void dim;
  const sh = glassShape(glassKindOf(look.current));
  const bowl = pathOf(sh);
  // poluširina posude na visini y (jedinice čaše; svaka jedinica visine)
  const Y0 = Math.floor(sh.rimY);
  const HW = new Float32Array(Math.ceil(sh.bowlY) - Y0 + 1);
  for (let j = 0; j < HW.length; j++) {
    const y = Y0 + j;
    let m = 0;
    for (let i = 0; i < sh.bowl.length; i++) {
      const a = sh.bowl[i];
      const b = sh.bowl[(i + 1) % sh.bowl.length];
      if (a[1] !== b[1] && (a[1] - y) * (b[1] - y) <= 0) m = Math.max(m, Math.abs(a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1])));
    }
    HW[j] = m;
  }
  const hw = (y: number) => HW[Math.max(0, Math.min(HW.length - 1, Math.round(y - Y0)))];
  // pozadinska čaša: u sredini zaslona (30 % manja nego prije – oko polovice visine zaslona)
  const tall = sh.sl + sh.bh + 8;
  const S0 = 0.7 * Math.min((w * 0.8) / (2 * sh.mw), (h * 0.66) / tall);
  const fx0 = w / 2;
  const fy0 = h / 2 + (tall * S0) / 2;
  // čaša u vrhu: cijela (rub, posuda, stalak i stopa), po sredini vrha; sa strane mjesto za kategorije u kutovima
  const FOOT = 4.5;
  // najviša i najniža točka nacrtane čaše (elipsa ruba, dno stope ili posude bez stalka)
  const TOP = sh.rimY - Math.max(2, sh.rw * 0.12);
  const BOT = sh.noStem ? sh.bowlY : FOOT;
  const inStage = (W: number, H: number) => {
    const S = Math.min((H * 0.9) / (sh.sl + sh.bh + FOOT), (W * (sh.noStem ? 0.36 : 0.4)) / (2 * sh.mw)); // (bez stalka je najšira pri dnu, gdje sa strane stoje grozdovi)
    return { S, fx: W / 2, fy: H / 2 - (S * (sh.rimY + FOOT)) / 2 };
  };
  let level = FULL * look.current.fill;
  const wine = makeWine(sh, level);
  setTears(wine, look.current.tears);
  // izgled koji se glatko približava traženom (vidi wineLook.ts)
  const L0 = look.current;
  let col = hex(L0.colour);
  let rim = L0.rim ? hex(L0.rim) : col;
  let rimOn = L0.rim ? 1 : 0;
  let depth = L0.depth;
  let clarity = L0.clarity;
  let thick = L0.thick;
  let foam = L0.foam;
  let fizz = L0.bubbles ? 1 : 0;
  let bCount = L0.bubbles?.count ?? 0.45;
  let bSize = L0.bubbles?.size ?? 0.45;
  let bKeep = L0.bubbles?.persist ?? 0.45;
  // mjehurići (pjenušac): nizovi na dnu posude, svaki niz pušta mjehuriće dok je „upaljen”
  const chains = Array.from({ length: CHAINS }, (_, i) => ({ fx: (((i * 0.618) % 1) * 2 - 1) * 0.72, fy: Math.random(), acc: Math.random(), ph: Math.random(), rate: 0.85 + Math.random() * 0.3 }));
  const bubbles: { x: number; y: number; age: number; life: number; r0: number; r: number; ph: number }[] = [];
  // čestice u mutnom vinu (lebde i polako se spuštaju)
  const specks = Array.from({ length: SPECKS }, () => ({ x: 0, y: 0, ph: Math.random() * 6.28, r: 0.7 + Math.random() * 0.9, live: false }));
  // mjehurići pjene: mjesto preko površine (0–1), visina u pjeni (0–1), veličina
  const foamB = Array.from({ length: FOAM_B }, () => ({ u: Math.random(), v: Math.random(), r: 0.7 + Math.random() * 1.5 }));
  // kratkotrajna pjena: otočići koji nastaju i nestaju
  const isles = Array.from({ length: 6 }, (_, i) => ({ c: 0.08 + 0.168 * i + (Math.random() - 0.5) * 0.06, per: 2.6 + Math.random() * 2, ph: i / 6 + Math.random() * 0.1, w: 0.1 + Math.random() * 0.06 }));
  // vrtnja: vino se vrti samo od pokreta mobitela. Sama vrtnja (~2,4 s) postoji jedino kad aplikacija pokret ne prati
  // (isključen, nije dopušten ili senzora nema) – od jedne do druge prođe nasumičnih 11–25 s
  const pause = () => 11 + Math.random() * 14;
  let nextSwirl = pause();
  let swirlT = -1;
  // vrh: čaša se pokaže tek kad se zna gdje je vrh (glatko), pa nikad ne skoči s krivog mjesta
  let appear = stage?.current ? 0 : 1;
  // koliki dio čaše u vrhu (od ruba do stope) je otišao preko vrha zaslona (0–1) = koliko je pozadinske otkriveno od dna
  let gone = stage?.current ? 0 : 1;
  // svjetlo koje glatko prati `gone` (−1 = još nije postavljeno: prva sličica ga postavi bez prijelaza)
  let lightK = -1;
  let lightKV = 0;
  // isto za riječi kategorija: koliko je naslova kategorije otišlo preko vrha zaslona (0–1)
  let wordK = -1;
  let wordKV = 0;
  // pojas na kojem pozadinska čaša mekano nestaje: podloga kakva je prije nje, s prozirnošću koja prema dolje raste;
  // iscrta se preko čaše
  let band: HTMLCanvasElement | null = null;
  /** Koliko redaka platna ima jedan CSS px. */
  const rowsPerPx = (g: CanvasRenderingContext2D) => g.canvas.height / Math.max(1, h);
  /** Snimi podlogu pojasa [y0, y0 + FEATHER] (u pikselima platna) i pripremi je za mekani prijelaz; vraća redak platna. */
  const snapBand = (g: CanvasRenderingContext2D, y0: number): number => {
    const cvs = g.canvas as HTMLCanvasElement | undefined;
    if (!cvs || typeof document === 'undefined') return -1;
    const ky = rowsPerPx(g);
    const row = Math.round(y0 * ky);
    const ph = Math.min(Math.round(FEATHER * ky), cvs.height - row);
    if (ph < 2) return -1;
    if (!band) band = document.createElement('canvas');
    if (band.width !== cvs.width || band.height !== ph) {
      band.width = cvs.width;
      band.height = ph;
    }
    const b2 = band.getContext('2d');
    if (!b2) return -1;
    b2.globalCompositeOperation = 'copy';
    b2.drawImage(cvs, 0, row, cvs.width, ph, 0, 0, cvs.width, ph);
    // prozirnost: uz crtu puna podloga, na dnu pojasa nimalo (meka krivulja)
    b2.globalCompositeOperation = 'destination-in';
    const gr = b2.createLinearGradient(0, 0, 0, ph);
    gr.addColorStop(0, 'rgba(0,0,0,1)');
    gr.addColorStop(0.25, 'rgba(0,0,0,0.84)');
    gr.addColorStop(0.5, 'rgba(0,0,0,0.5)');
    gr.addColorStop(0.75, 'rgba(0,0,0,0.16)');
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    b2.fillStyle = gr;
    b2.fillRect(0, 0, cvs.width, ph);
    b2.globalCompositeOperation = 'source-over';
    return row;
  };
  let catShown = 0;
  let catKnown = false;
  let measureIn = 0;
  let time = 0;
  // uz „smanji kretanje” (`calm`): što je zadnje nacrtano i koliko pitanja ima do idućeg mjerenja vrha
  let was: unknown[] = [];
  let askIn = 0;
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
   *  `top` je vrh pozornice na zaslonu (putuje sa stranicom); `reach` = polumjer svjetla kao dio veće strane. */
  const dusk = (g: CanvasRenderingContext2D, top: number, height: number, k: number, reach = 1.16) => {
    const bot = top + height;
    const C4: [number, number][] = [[0, top], [w, top], [w, bot], [0, bot]];
    const f = ((catShown % 4) + 4) % 4;
    const i0 = Math.floor(f) % 4;
    const u = f - Math.floor(f);
    const p0 = C4[i0];
    const p1 = C4[(i0 + 1) % 4];
    const cx = p0[0] + (p1[0] - p0[0]) * u;
    const cy = p0[1] + (p1[1] - p0[1]) * u;
    const R = Math.max(w, height) * reach;
    const gr = g.createRadialGradient(cx, cy, 0, cx, cy, R);
    gr.addColorStop(0, css(col, 0.736 * k));
    gr.addColorStop(0.55, css(col, 0.24 * k));
    gr.addColorStop(1, css(col, 0));
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
  };

  // ---- izgled vina u jednoj sličici (računa se u paintGlass, koristi u slojevima) ----
  // upijanje svjetla po kanalu (iz boje vina), koliko je vino obojeno i svjetlo iza njega
  const absorb: RGB = [0, 0, 0];
  let kDepth = 1;
  let light = 255;
  let milk = 0;
  let shine = 0;
  let see = 0;
  let surfY = 0;
  // Vino je jednobojno i dok se puni i dok miruje; nijanse (dubina, odsjaji) pojave se samo dok se vrti – blago i kratko.
  let turn = 0;
  // Refleksije (rubna nijansa) vide se samo dok se vino giba ili vrti, kao tanak obrub (vlasnik, 23. 12.): 0 miruje – 1 giba se;
  // `refl` je to puta odabrani odgovor.
  let stir = 0;
  let refl = 0;
  // čaša koja se upravo crta: koliko je posuda bijela (1 = vrh, 0 = pozadina) i mjerilo
  let wt = 0;
  let pS = 1;
  /** Boja vina debljine d (0 tanko uz stijenku – 1 jezgra): svjetlo iza vina kroz obojeno vino, pa mliječnost. */
  const tint = (d: number): RGB => {
    const e = kDepth * d;
    const c: RGB = [light * Math.exp(-absorb[0] * e), light * Math.exp(-absorb[1] * e), light * Math.exp(-absorb[2] * e)];
    if (milk <= 0) return c;
    // mutno: svjetlo se rasprši – vino je mliječno, bljeđe i neprozirno (više u debljem dijelu)
    const mk = mixc(tint0(0.35), scale(MILK, light / 255), 0.55);
    return mixc(c, mk, milk * (0.5 + 0.38 * d));
  };
  const tint0 = (d: number): RGB => {
    const e = kDepth * d;
    return [light * Math.exp(-absorb[0] * e), light * Math.exp(-absorb[1] * e), light * Math.exp(-absorb[2] * e)];
  };

  /** Koliko čestica lebdi u vinu: samo kad je mutnije od „prilično bistro” i „bistro” (najviše u maglićastom). */
  const specksN = () => Math.round(SPECKS * Math.pow(clamp01((0.375 - clarity) / 0.375), 1.3));

  /** Slojevi vina (wine.ts zove preko ispune, ispod crte površine): g je na površini i odrezan posudom. */
  const layers: WineLayers = (g, x0, x1, n, yAt) => {
    const X = (i: number) => x0 + (i / (n - 1)) * (x1 - x0);
    const ySurf = (x: number) => {
      const f = Math.max(0, Math.min(n - 1, ((x - x0) / (x1 - x0)) * (n - 1)));
      const i = Math.min(n - 2, Math.floor(f));
      return yAt(i) + (yAt(i + 1) - yAt(i)) * (f - i);
    };
    // ---- unutar vina (odrezano površinom), u jedinicama čaše ----
    g.save();
    g.beginPath();
    g.moveTo(x0, 4000);
    for (let i = 0; i < n; i++) g.lineTo(X(i), yAt(i));
    g.lineTo(x1, 4000);
    g.closePath();
    g.clip();
    g.rotate(wine.ea);
    g.translate(-wine.gx * wine.c, -wine.gy * wine.c);
    const ys = surfY;
    const H = Math.max(4, sh.bowlY - ys);
    // tijelo vina: jedna boja; samo dok se vrti blago tamnije u sredini i svjetlije uz stijenke
    const yc = ys + H * 0.42;
    const rx = Math.max(6, hw(ys + H * 0.25) * 0.94);
    const ry = H * 0.8;
    g.save();
    g.translate(0, yc);
    g.scale(rx, ry);
    const flat = tint(BODY);
    if (turn > 0.01) {
      const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1);
      for (const [at, d] of [[0, 1], [0.45, 0.88], [0.7, 0.7], [0.88, 0.46], [1, 0.24]] as const) gr.addColorStop(at, css(mixc(flat, tint(d), SHADE * turn), 1));
      g.fillStyle = gr;
    } else g.fillStyle = css(flat, 1);
    g.fillRect(-3, -3, 6, 6);
    g.restore();
    // refleksije: tanak obrub uz stijenke u rubnoj nijansi (bez odgovora samo jedva svjetliji rub vina), samo dok se vino giba
    const edgeC = tint(0.3);
    const rimC = mixc(edgeC, scale(vivid(rim), light / 255), 0.82 * refl);
    const ra = (0.3 + 0.45 * refl) * (1 - 0.6 * milk) * SHADE * turn;
    g.lineJoin = 'round';
    if (ra > 0.004) {
      g.strokeStyle = css(rimC, ra * 0.55);
      g.lineWidth = 7.2;
      g.stroke(bowl);
      g.strokeStyle = css(rimC, ra * 0.75);
      g.lineWidth = 3.6;
      g.stroke(bowl);
      g.strokeStyle = css(rimC, ra);
      g.lineWidth = 1.5;
      g.stroke(bowl);
    }
    if (refl > 0.004) {
      // (polovicu crte odreže posuda, a nešto pokrije crta stakla)
      g.strokeStyle = css(rimC, 0.8 * refl * (1 - 0.6 * milk));
      g.lineWidth = 2 * RIM_W + 1.5 / pS;
      g.stroke(bowl);
    }
    // kroz bistro vino se vidi staklo: dno posude i odsjaj na stražnjoj stijenci (bez šiljka stalka u vinu – vlasnik)
    if (see > 0.02) {
      const by = sh.bowlY;
      const line = mixc(LIGHT, PENCIL, wt);
      const ey = by - 5;
      const erx = hw(ey) * 0.9;
      g.beginPath();
      g.ellipse(0, ey, erx, Math.max(1.5, erx * 0.2), 0, 0, Math.PI * 2);
      g.lineWidth = 1.1;
      g.strokeStyle = css(line, 0.5 * see);
      g.stroke();
      // stražnja stijenka: svijetla pruga s desne strane
      const sy0 = ys + 3;
      const sy1 = by - H * 0.22;
      const sx0 = hw(sy0) * 0.6;
      const sx1 = hw(sy1) * 0.5;
      g.beginPath();
      g.moveTo(sx0, sy0);
      g.quadraticCurveTo(hw((sy0 + sy1) / 2) * 0.68, (sy0 + sy1) / 2, sx1, sy1);
      g.lineCap = 'round';
      g.strokeStyle = `rgba(255,255,255,${(0.3 * see * SHADE * turn).toFixed(3)})`;
      g.lineWidth = 4.2;
      g.stroke();
      g.strokeStyle = `rgba(255,255,255,${(0.55 * see * SHADE * turn).toFixed(3)})`;
      g.lineWidth = 1.2;
      g.stroke();
    }
    // sjajno vino: svjetlo koje prolazi kroz vino skupi se u svijetlu jezgru pri dnu
    if (shine * turn > 0.02) {
      const cy = sh.bowlY - H * 0.3;
      const cr = Math.max(5, hw(cy) * 1.05);
      const cg = g.createRadialGradient(0, cy, 0, 0, cy, cr);
      cg.addColorStop(0, `rgba(255,248,228,${(0.5 * shine * SHADE * turn).toFixed(3)})`);
      cg.addColorStop(0.55, `rgba(255,248,228,${(0.2 * shine * SHADE * turn).toFixed(3)})`);
      cg.addColorStop(1, 'rgba(255,248,228,0)');
      g.fillStyle = cg;
      g.fillRect(-cr, cy - cr, 2 * cr, 2 * cr);
    }
    // mutno vino: sitne čestice lebde u vinu (na svjetlu tamnije točkice, na tamnom svijetle)
    const ns = specksN();
    if (ns > 0) {
      g.beginPath();
      let any = false;
      for (let i = 0; i < ns; i++) {
        const p = specks[i];
        if (!p.live) continue;
        g.moveTo(p.x + p.r, p.y);
        g.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        any = true;
      }
      if (any) {
        g.fillStyle = css(mixc([236, 226, 210], scale(tint(1), 0.55), wt), 0.7);
        g.fill();
      }
    }
    // mjehurići (pjenušac): obrub (na svjetlu tamniji od vina, na tamnom svijetao) i svijetla točka
    if (fizz > 0.01 && bubbles.length) {
      g.beginPath();
      const hl = new Path2D();
      for (const b of bubbles) {
        g.moveTo(b.x + b.r, b.y);
        g.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        if (b.r * pS > 1.1) {
          hl.moveTo(b.x - b.r * 0.3 + b.r * 0.32, b.y - b.r * 0.3);
          hl.arc(b.x - b.r * 0.3, b.y - b.r * 0.3, b.r * 0.32, 0, Math.PI * 2);
        }
      }
      g.lineWidth = Math.max(0.4, 0.7 / pS);
      g.strokeStyle = css(mixc([255, 246, 225], scale(tint(1), 0.7), wt), (0.8 - 0.15 * wt) * fizz);
      g.stroke();
      g.fillStyle = `rgba(255,255,255,${(0.9 * fizz).toFixed(3)})`;
      g.fill(hl);
    }
    // odsjaji u sjajnom vinu: svijetle točkice koje lagano trepere
    if (shine > 0.25 && turn > 0.01) {
      const pts: [number, number][] = [
        [-hw(ys + H * 0.3) * 0.62, ys + H * 0.3],
        [-hw(ys + H * 0.58) * 0.45, ys + H * 0.58],
        [hw(ys + 4) * 0.3, ys + 4],
      ];
      g.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        const a = clamp01((shine - 0.25) / 0.75) * (0.55 + 0.45 * Math.sin(time * 2.1 + i * 2.3)) * SHADE * turn;
        if (a < 0.03) continue;
        const [px, py] = pts[i];
        const sz = i === 2 ? 3.4 : 4.6;
        g.strokeStyle = `rgba(255,255,255,${(0.9 * a).toFixed(3)})`;
        g.lineWidth = 0.9;
        g.beginPath();
        g.moveTo(px - sz, py);
        g.lineTo(px + sz, py);
        g.moveTo(px, py - sz);
        g.lineTo(px, py + sz);
        g.stroke();
        g.fillStyle = `rgba(255,255,255,${a.toFixed(3)})`;
        g.beginPath();
        g.arc(px, py, 1.25, 0, Math.PI * 2);
        g.fill();
      }
    }
    g.restore();
    // ---- površina (g je na površini) ----
    const surface = (dy: number) => {
      g.beginPath();
      for (let i = 0; i < n; i++) {
        if (i) g.lineTo(X(i), yAt(i) + dy);
        else g.moveTo(X(i), yAt(i) + dy);
      }
    };
    g.lineCap = 'round';
    g.lineJoin = 'round';
    if (milk > 0.02) {
      // mutno: mekan, razliven rub
      surface(0);
      g.strokeStyle = css(tint(0.4), 0.2 * milk);
      g.lineWidth = 9;
      g.stroke();
      g.strokeStyle = css(tint(0.4), 0.3 * milk);
      g.lineWidth = 4.5;
      g.stroke();
    }
    if (shine > 0.02) {
      // bistro i sjajno: oštra svijetla crta odsjaja tik ispod površine
      surface(1.7);
      g.strokeStyle = `rgba(255,255,255,${(0.75 * shine).toFixed(3)})`;
      g.lineWidth = 1.05;
      g.stroke();
    }
    // gdje površina dodiruje staklo (lijevo i desno)
    const ex = Math.cos(wine.ea);
    const ey = -Math.sin(wine.ea);
    let xl = Infinity;
    let xr = -Infinity;
    for (let i = 0; i < sh.bowl.length; i++) {
      const a = sh.bowl[i];
      const b = sh.bowl[(i + 1) % sh.bowl.length];
      const da = a[0] * wine.gx + a[1] * wine.gy - wine.c;
      const db = b[0] * wine.gx + b[1] * wine.gy - wine.c;
      if (da >= 0 === db >= 0) continue;
      const t = da / (da - db);
      const u = (a[0] + (b[0] - a[0]) * t) * ex + (a[1] + (b[1] - a[1]) * t) * ey;
      if (u < xl) xl = u;
      if (u > xr) xr = u;
    }
    if (!(xr > xl)) return;
    // vino se uz staklo malo podigne (meniskus), gusto jače (oblik seže preko stijenke, posuda ga odreže uz staklo)
    const mh = 0.6 + 5.4 * thick;
    g.fillStyle = css(mixc(tint(0.35), rimC, refl), 0.9);
    for (const [xw, sgn] of [[xl, 1], [xr, -1]] as const) {
      const y0 = ySurf(xw + sgn * mh * 1.8);
      g.beginPath();
      g.moveTo(xw - sgn * 4, y0 - mh);
      g.quadraticCurveTo(xw + sgn * mh * 0.3, y0 - 0.3, xw + sgn * mh * 1.8, y0 + 0.3);
      g.lineTo(xw - sgn * 4, y0 + 1.8);
      g.closePath();
      g.fill();
    }
    // pjena: kratkotrajna (otočići koji nastaju i nestaju), ovratnik uz staklo ili obilna kapa
    if (fizz > 0.01 && foam > 0.02) {
      const wS = hat(foam, 0, 1 / 3, 2 / 3);
      const wC = hat(foam, 1 / 3, 2 / 3, 1.0001);
      const wF = clamp01((foam - 2 / 3) * 3);
      const H0 = (u: number) => {
        let s = 0;
        if (wS > 0) {
          for (const is of isles) {
            // (otočić je tu ~60 % vremena, da se kratkotrajna pjena uvijek vidi)
            const a = Math.max(0, 0.3 + 0.7 * Math.sin(2 * Math.PI * (time / is.per + is.ph)));
            const d = (u - is.c) / is.w;
            if (d > -1 && d < 1) s += 7 * a * (1 - d * d);
          }
          s *= wS;
        }
        if (wC > 0) s += wC * (7.5 * (Math.exp(-u / 0.13) + Math.exp(-(1 - u) / 0.13)) + 0.8);
        if (wF > 0) s += wF * (11 + 1.3 * Math.sin(u * 19 + 0.7) + 2.4 * (Math.exp(-u / 0.1) + Math.exp(-(1 - u) / 0.1)));
        return s * fizz;
      };
      const M = 26;
      const span = xr - xl;
      const top: number[] = [];
      g.beginPath();
      for (let j = 0; j <= M; j++) {
        const x = xl + (span * j) / M;
        const hh = H0(j / M);
        top.push(hh);
        const yy = ySurf(x) - hh;
        if (j) g.lineTo(x, yy);
        else g.moveTo(x, yy);
      }
      for (let j = M; j >= 0; j--) {
        const x = xl + (span * j) / M;
        g.lineTo(x, ySurf(x) + 0.8);
      }
      g.closePath();
      // (na bijeloj posudi krem, da se odvoji od bjeline, a ne sivo)
      const fc = mixc(mixc([252, 248, 238], col, 0.12), [234, 224, 200], wt * 0.8);
      g.fillStyle = css(fc, 0.94);
      g.fill();
      // obris vrha pjene i mjehurići u njoj
      g.beginPath();
      for (let j = 0; j <= M; j++) {
        const x = xl + (span * j) / M;
        const yy = ySurf(x) - top[j];
        if (top[j] < 0.6) {
          g.moveTo(x, yy);
          continue;
        }
        g.lineTo(x, yy);
      }
      const oc = mixc([255, 255, 255], [112, 96, 78], wt);
      g.strokeStyle = css(oc, 0.5);
      g.lineWidth = 0.8;
      g.stroke();
      g.beginPath();
      for (const fb of foamB) {
        const hh = H0(fb.u);
        if (hh < 1.4) continue;
        const r = Math.min(fb.r, hh * 0.42);
        const x = xl + fb.u * span;
        const yy = ySurf(x) - (0.2 + 0.7 * fb.v) * hh;
        g.moveTo(x + r, yy);
        g.arc(x, yy, r, 0, Math.PI * 2);
      }
      g.strokeStyle = css(oc, lerp(0.42, 0.3, wt));
      g.lineWidth = 0.6;
      g.stroke();
    }
  };

  /** Čaša s vinom na mjestu (fx, fy) u mjerilu S; `white` = bijela posuda (vrh), inače tamna, prozirna (pozadina). */
  const paintGlass = (g: CanvasRenderingContext2D, fx: number, fy: number, S: number, white: boolean, t: number) => {
    g.save();
    if (white) {
      if (!aura || Math.abs(auraS - S) > 0.01) {
        aura = makeAura(S);
        auraS = S;
      }
      if (aura) g.drawImage(aura, fx - sh.mw * S - AURA, fy + sh.rimY * S - AURA, aura.width / AURA_K, aura.height / AURA_K);
    }
    // izgled ove čaše: upijanje po kanalu iz boje, koliko je vino obojeno, svjetlo iza (bijela posuda je svjetlija),
    // mliječnost i sjaj iz bistroće, koliko se kroz vino vidi
    wt = white ? 1 : 0;
    pS = S;
    for (let c = 0; c < 3; c++) absorb[c] = -Math.log(Math.max(6, col[c]) / 255);
    kDepth = 0.45 + 2 * Math.pow(depth, 1.3);
    light = white ? 255 : BACK_DARK;
    milk = clamp01((0.45 - clarity) / 0.45);
    shine = clamp01((clarity - 0.4) / 0.6);
    const meanA = (absorb[0] + absorb[1] + absorb[2]) / 3;
    const through = Math.exp(-meanA * (0.25 + 2.6 * Math.pow(depth, 1.6)) * 0.6);
    see = through * Math.pow(1 - milk, 2) * (0.25 + 0.75 * shine);
    // sloj na stijenci i suze: boja tankog sloja vina
    const film = css(tint(0.45), white ? 0.92 : 0.6);
    // crta površine: dok se vino giba u rubnoj nijansi, inače u boji vina; oštra u bistrom, mekana u mutnom; pod pjenom boje pjene
    const rimLine = mixc(tint(0.2), scale(vivid(rim), light / 255), 0.85 * refl);
    const edge = css(mixc(rimLine, [250, 244, 230], clamp01(foam * 3) * fizz), lerp(0.95, 0.3, milk));
    g.translate(fx, fy);
    g.scale(S, S);
    drawWine(g, wine, film, edge, t, lerp(0.7, 0.3, thick), S, lerp(lerp(1.5, 0.8, milk), RIM_W, refl), white ? 1 : 0, layers);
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
      if (!sh.noStem) {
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
    }
    g.restore();
  };

  // za mjerenje u probnoj gradnji: gdje su čaše i kakvo je vino (čita se samo na upit; javlja se scena koja je
  // zadnja crtala – ispod otvorene stranice može biti još jedna)
  let stageBox: { S: number; fx: number; fy: number } | null = null;
  const probe = () => ({ kind: sh.kind, cat: catShown, want: look.current, surfY, stage: stageBox, back: { S: S0, fx: fx0, fy: fy0, top: fy0 + S0 * TOP, bottom: fy0 + S0 * BOT, stem: fy0 + (S0 * sh.bowlY) / 2, alpha: gone }, light: { back: lightK, k: lightK, backK: gone }, words: wordK, depth, clarity, thick, foam, fizz, bubbles: bubbles.length, bubbleR: bubbles.length ? bubbles.reduce((a, b) => a + b.r, 0) / bubbles.length : 0, specks: specksN(), see, shine, milk, ea: wine.ea, spin: wine.spin, turn, stir, refl, swx: wine.sw.x, swz: wine.sw.z, level });

  return {
    moved() {
      const sg = stage?.current;
      // (kao i inače: vrh se iznova izmjeri svakih pola sekunde)
      if (sg && --askIn < 0) {
        askIn = 15;
        sg.measure(false);
      }
      const s = sg?.get();
      const now = [look.current, s?.known, s?.cat, s?.drag, s?.top, s?.height, s?.scroll, s?.title?.[0], s?.title?.[1], s?.labels, s?.canvas, s?.canvas?.width, s?.canvas?.height];
      const same = now.length === was.length && now.every((v, i) => v === was[i]);
      was = now;
      return !same;
    },
    draw(g, _w, _h, t, _tilt, dt) {
      if (process.env.EXPO_PUBLIC_STRESS === '1') (window as unknown as Record<string, unknown>).__vino = probe;
      time = t;
      const L = look.current;
      // izgled se prelije u novi (~pola sekunde), vino dolijeva ili odlijeva (~1 s)
      const k = dt > 0 ? 1 - Math.exp(-dt / BLEND) : 1;
      col = mixc(col, hex(L.colour), k);
      rim = mixc(rim, L.rim ? hex(L.rim) : rim, k);
      rimOn += ((L.rim ? 1 : 0) - rimOn) * k;
      depth += (L.depth - depth) * k;
      clarity += (L.clarity - clarity) * k;
      thick += (L.thick - thick) * k;
      foam += (L.foam - foam) * k;
      fizz += ((L.bubbles ? 1 : 0) - fizz) * k;
      if (L.bubbles) {
        bCount += (L.bubbles.count - bCount) * k;
        bSize += (L.bubbles.size - bSize) * k;
        bKeep += (L.bubbles.persist - bKeep) * k;
      }
      const want = FULL * L.fill;
      if (Math.abs(want - level) > 0.001) {
        level += (want - level) * (dt > 0 ? 1 - Math.exp(-dt / 0.9) : 1);
        setLevel(wine, level);
      }
      setTears(wine, L.tears);
      // (nijanse dođu i odu meko, zajedno s vrtnjom)
      turn += (clamp01(wine.spin * 1.5) - turn) * (dt > 0 ? 1 - Math.exp(-dt / 0.25) : 1);
      // koliko se vino giba (njihanje, naginjanje čaše ili vrtnja): refleksije se pojave brzo, a ugase polako
      const go = clamp01(Math.max(wine.spin * 1.5, (Math.hypot(wine.sw.vx, wine.sw.vz) - 0.12) * 1.6, (Math.abs(wine.ang.v) - 0.05) * 2.5));
      stir += (go - stir) * (dt > 0 ? 1 - Math.exp(-dt / (go > stir ? 0.25 : 0.7)) : 1);
      if (stir < 0.004 && go === 0) stir = 0;
      refl = rimOn * stir;
      // vrh stranice: gdje je (ponovno se izmjeri svakih pola sekunde – nešto iznad njega se možda učitalo),
      // koja je kategorija i koliko je stranica odlistana
      const sg = stage?.current;
      if (sg && (measureIn -= dt) <= 0) {
        measureIn = 0.5;
        sg.measure(false);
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
        // (dok vrh stranice klizi na novo mjesto, i svjetlo ide s njim)
        st.lead = Math.abs(st.lead) < 0.3 || !(dt > 0) ? 0 : st.lead * Math.exp(-dt / 0.13);
        stageTop = st.top + st.lead - oy - st.scroll;
        const box = inStage(w, st.height);
        const gTop = stageTop + box.fy + sh.rimY * box.S - AURA;
        const gBot = stageTop + box.fy + FOOT * box.S;
        stageOn = gBot > 0 && gTop < h;
      } else if (!sg) appear = 1;
      // pozadinska čaša (s riječima kategorija) otkriva se od dna točno onoliko koliko je čaše u vrhu otišlo preko vrha
      // zaslona; vezano uz prst, bez zaglađivanja
      gone = sg ? 0 : 1;
      if (st && st.known) {
        const bx = inStage(w, st.height);
        gone = clamp01(-(stageTop + bx.fy + TOP * bx.S) / ((BOT - TOP) * bx.S));
      }
      if (lightK < 0) lightK = gone;
      else [lightK, lightKV] = follow(lightK, lightKV, gone, dt);
      const lK = clamp01(lightK);
      // (naslov se još nije izmjerio: kad nestane cijela čaša)
      const tl = st && st.known ? st.title : null;
      const passed = tl ? clamp01(-(stageTop + tl[0]) / Math.max(1, tl[1] - tl[0])) : gone < 1 ? 0 : 1;
      if (wordK < 0) wordK = passed;
      else [wordK, wordKV] = follow(wordK, wordKV, passed, dt, WORDS_W);
      const wK = clamp01(wordK);
      // sjaj podloge iza čaše koja se vidi
      const sgx = w / 2;
      const sgy = st && st.known ? stageTop + st.height / 2 : fy0 + (S0 * (sh.rimY + sh.bowlY)) / 2;
      const bgy = fy0 + (S0 * (sh.rimY + sh.bowlY)) / 2;
      base(g, sgx, sgy + (bgy - sgy) * gone);
      if (st && st.known) dusk(g, stageTop, st.height, appear * (0.45 + 0.55 * (1 - lK)));
      // i u pozadini zasvijetli četvrtina na strani odabrane kategorije (tamnije nego u vrhu), zajedno s pozadinskom čašom
      if (st && lK > 0.002) dusk(g, 0, h, BACK_DUSK * lK, BACK_DUSK_REACH);
      // pokret: nagib i ubrzanje mobitela; bez njih povremena sama vrtnja (gusto vino se zavrti malo teže)
      const acc = readAccel();
      let ax = calm ? 0 : acc.x;
      let az = calm ? 0 : acc.z;
      if (calm || tiltWorks()) {
        // (odbrojavanje ne teče: kad se pokret isključi, do prve vrtnje opet prođe cijela stanka)
        if (nextSwirl < 11) nextSwirl = pause();
      } else if ((nextSwirl -= dt) <= 0) {
        swirlT = 0;
        nextSwirl = pause();
        // (testna verzija: provjera čita kad se vino samo zavrtjelo)
        if (process.env.EXPO_PUBLIC_STRESS === '1') (window as unknown as { __vrtnje?: number[] }).__vrtnje?.push(performance.now());
      }
      if (swirlT >= 0) {
        swirlT += dt;
        const env = Math.sin(Math.min(1, swirlT / 2.4) * Math.PI);
        const om = 2 * Math.PI * lerp(1.35, 0.95, thick);
        const amp = lerp(3, 2, thick);
        ax += amp * env * Math.cos(om * swirlT);
        az += amp * env * Math.sin(om * swirlT);
        if (swirlT > 2.4) swirlT = -1;
      }
      const roll = calm ? 0 : (readFullRoll() * Math.PI) / 180;
      const raw = calm ? 0 : (readFullRollRaw() * Math.PI) / 180;
      const rate = calm ? 0 : (readRollRate() * Math.PI) / 180;
      const sub = Math.max(1, Math.ceil(dt / 0.017));
      // tanko vino se živahnije talasa, gusto teže i mirnije
      const wave = lerp(1.7, 0.5, thick);
      // (dodatno prigušenje njihanja: sila suprotna brzini njihanja, 7 = vlastita frekvencija njihanja u wine.ts)
      const visc = lerp(0, 0.5, thick);
      const calmW = Math.exp(-(dt / sub) * 5 * thick);
      for (let q = 0; q < sub; q++) {
        stepWine(wine, roll, dt / sub, wave, 0, rate, raw, ax + (9.81 * 2 * visc * wine.sw.vx) / 7, az + (9.81 * 2 * visc * wine.sw.vz) / 7);
        if (thick > 0.02) for (let i = 0; i < wine.wv.length; i++) wine.wv[i] *= calmW;
      }
      // površina vina (jedinice čaše, po sredini)
      surfY = wine.c / Math.max(0.5, wine.gy);
      const H = Math.max(4, sh.bowlY - surfY);
      // mjehurići (pjenušac): nizovi s dna; broj nizova, veličina i trajnost iz analize
      if (L.bubbles || bubbles.length) {
        const on = L.bubbles ? Math.round(lerp(1, CHAINS, Math.pow(bCount, 1.2))) : 0;
        // trajnost: koliko dugo je niz upaljen i koliko se mjehurić digne prije nego nestane
        const per = lerp(2.6, 8, bKeep);
        const duty = lerp(0.3, 1.01, Math.pow(bKeep, 0.7));
        const life = lerp(0.6, 4.5, Math.pow(bKeep, 1.3));
        const rr = lerp(2, 0.5, bSize);
        const speed = lerp(1.2, 0.85, bSize);
        if (dt > 0)
          for (let i = 0; i < on; i++) {
            const c = chains[i];
            if ((t / per + c.ph) % 1 > duty) continue;
            c.acc += dt * lerp(4, 7.5, bCount) * c.rate;
            while (c.acc >= 1 && bubbles.length < MAX_BUBBLES) {
              c.acc -= 1;
              const y = sh.bowlY - 2 - c.fy * Math.min(9, H * 0.2);
              bubbles.push({ x: c.fx * hw(y), y, age: 0, life: life * (0.8 + Math.random() * 0.4), r0: 0.85 + Math.random() * 0.3, r: 0, ph: Math.random() * 6 });
            }
            if (c.acc > 1) c.acc = 1;
          }
        for (let i = bubbles.length - 1; i >= 0; i--) {
          const b = bubbles[i];
          b.age += dt;
          const v = (12 + 32 * Math.min(1, b.age / 1.6)) * speed;
          b.x += (-wine.gx * v + Math.sin(t * 9 + b.ph) * 0.6) * dt;
          b.y += -wine.gy * v * dt;
          // rastu dok se dižu; iščezavajući se pred kraj smanje i nestanu
          const fade = b.age > b.life * 0.7 ? 1 - (b.age - b.life * 0.7) / (b.life * 0.3) : 1;
          b.r = Math.max(0, rr * b.r0 * (1 + 0.25 * Math.min(1, b.age / 3)) * fade);
          if (b.age > b.life || !inWine(wine, b.x, b.y)) bubbles.splice(i, 1);
        }
      }
      // čestice u mutnom vinu: polako lebde; koja izađe iz vina, pojavi se negdje drugdje u vinu
      if (clarity < 0.375) {
        const ns = specksN();
        for (let i = 0; i < ns; i++) {
          const p = specks[i];
          if (p.live) {
            p.x += (1.8 * Math.sin(t * 0.37 + p.ph) + 0.6 * Math.sin(t * 1.3 + p.ph * 2)) * dt;
            p.y += (1.3 * Math.cos(t * 0.29 + p.ph * 1.7) + 0.35) * dt;
          }
          if (!p.live || !inWine(wine, p.x, p.y) || p.y > sh.bowlY - 1.5) {
            p.live = false;
            for (let q = 0; q < 6 && !p.live; q++) {
              const y = surfY + 2 + Math.random() * (H - 4);
              const x = (Math.random() * 2 - 1) * hw(y) * 0.85;
              if (inWine(wine, x, y)) {
                p.x = x;
                p.y = y;
                p.live = true;
              }
            }
          }
        }
      }
      // pozadinska čaša (tamna, prigušena kao ostatak pozadine)
      if (gone > 0) {
        // otkrivena je od dna do `cut` i ondje mekano nestaje (kad bijele više nema, vidi se cijela, i s rubom); na vrlo
        // niskom zaslonu ne zađe iza vrha stranice dok je on još tu
        const low = fy0 + S0 * BOT + 2;
        const cut = gone < 1 ? Math.max(st ? stageTop + st.height : 0, low + (fy0 + S0 * TOP - 2 - FEATHER - low) * gone) : 0;
        const row = cut > 0 ? snapBand(g, cut) : -1;
        g.save();
        if (cut > 0) {
          g.beginPath();
          g.rect(0, row < 0 ? cut : row / rowsPerPx(g), w, h);
          g.clip();
        }
        paintGlass(g, fx0, fy0, S0, false, t);
        g.restore();
        if (row >= 0 && band) {
          g.save();
          g.setTransform(1, 0, 0, 1, 0, 0);
          g.drawImage(band, 0, row);
          g.restore();
        }
      }
      if (wK > 0.002) {
        g.save();
        // blijede riječi kategorija u kutovima čaše (samo ukras, u svjetlu vina; sve jednako jasne, odabrana je veća)
        const lb = st ? st.labels : null;
        if (lb && lb.length === 4) {
          const inset = 18 + Math.round(w * 0.07);
          const kk = getK();
          // gornje (Vidno, Mirisno) oko 2 cm iznad ruba čaše, ali uvijek na zaslonu (unutar okvira); donje (Zaključno,
          // Okusno) uvijek na dnu. Riječ nikad ne ulazi u čašu: smije samo do čaše u svojoj visini (uz razmak).
          const yT = Math.max(38 + 12 * kk, fy0 + S0 * sh.rimY - 76);
          // donje jednako daleko ispod dna čaše (stope) kao gornje iznad ruba – ali uvijek na zaslonu
          const yB = Math.min(h - 30 - 10 * kk, fy0 + S0 * FOOT + 76);
          // koliko čaša zauzima (poluširina, px) u pojasu visine y ± a
          const occ = (y: number, a: number) => {
            const u1 = (y - a - fy0) / S0;
            const u2 = (y + a - fy0) / S0;
            let m = 0;
            const lo = Math.max(u1, sh.rimY);
            const hi = Math.min(u2, sh.bowlY);
            for (let u = lo; u <= hi; u += 1) m = Math.max(m, hw(u));
            if (hi >= lo) m = Math.max(m, hw(hi));
            if (!sh.noStem) {
              if (u2 > sh.bowlY && u1 < -6) m = Math.max(m, 3);
              if (u2 > -6 && u1 < FOOT) m = Math.max(m, sh.fw);
            }
            return m * S0;
          };
          const lit = css(mixc(col, [255, 255, 255], 0.5), 1);
          g.textBaseline = 'middle';
          // sve četiri riječi iste veličine – one koja najteže stane uz čašu; samo odabrana se poveća (12 %)
          // (kao u SutonStage: riječ do čaše ne smije, a odabrana raste prema rubu zaslona – najviše koliko ima mjesta do njega)
          let common = WORD * kk;
          for (let i = 0; i < 4; i++) {
            g.font = `400 ${WORD * kk}px ${HEAD_FAMILY}`;
            const nat0 = g.measureText(lb[i]).width;
            const room0 = Math.max(10, Math.min(w * 0.35 - inset - 6, w / 2 - occ(i < 2 ? yT : yB, 14 * kk) - 12 - inset, (inset - 8) / (SEL - 1)));
            common = Math.min(common, Math.max(8 * kk, (WORD * kk * room0) / Math.max(1, nat0)));
          }
          for (let i = 0; i < 4; i++) {
            // koliko je ova riječ odabrana (0–1, glatko dok svjetlo klizi u krug)
            const wgt = Math.max(0, 1 - Math.abs((((i - catShown + 2) % 4) + 4) % 4 - 2));
            const left = i === 0 || i === 3;
            const yy = i < 2 ? yT : yB;
            const fs = common * (1 + (SEL - 1) * wgt);
            // unutarnji rub riječi (prema čaši) stoji, a riječ raste prema rubu zaslona
            g.font = `400 ${common}px ${HEAD_FAMILY}`;
            const wBase = g.measureText(lb[i]).width;
            const xIn = left ? inset + wBase : w - inset - wBase;
            g.font = `400 ${fs}px ${HEAD_FAMILY}`;
            g.textAlign = left ? 'right' : 'left';
            g.fillStyle = lit;
            g.globalAlpha = wK * WORDS;
            g.fillText(lb[i], xIn, yy);
          }
        }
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
            stageBox = { S: box.S, fx: box.fx, fy: pad + box.fy };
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
