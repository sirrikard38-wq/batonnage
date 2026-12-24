// Gravirano prvo slovo kao u starim ilustriranim Andersenovim bajkama (drvorez/bakrorez): slovo je
// ispunjeno vodoravnim crtama, ima šrafiranu sjenu, a oko njega je ukras (loza, ruža, akant, hrast ili
// bršljan) – bez okvira. Crta se kao SVG (web) i iscrta se crtu po crtu; zlatni odsjaj prati nagib.

export type AndersenId = 'loza' | 'ruza' | 'akantus' | 'hrast' | 'brsljan';
export type AndersenStyle = { id: AndersenId; cap: string; cw: number; script: string; ss: number };
type Pt = [number, number];
export type Anim = { delay: number; dur: number; prep?: () => void; apply: (k: number, end?: boolean) => void };
export type Engraved = { svg: SVGSVGElement; W: number; H: number; anims: Anim[]; tilt: (t: number) => void };
/** Izgled „prazne čaše”: slovo i ukrasi samo kao crte, bez punjenja; `v` je jedna od deset vrsta obrisa. */
export type OutlineLook = { v: number; white?: boolean };
/** Deset vrsta obrisa: naziv, opis, debljina crte slova (udio veličine) i debljina crta ukrasa (puta osnovna). */
export const OUTLINES: { name: string; about: string; sw: number; orn: number }[] = [
  { name: 'Tanka crta', about: 'Jedna tanka crta, kao rub tankostijene čaše.', sw: 0.012, orn: 1 },
  { name: 'Debela crta', about: 'Jedna puna, debela crta – jasno i mirno, kao rub čaše za degustaciju.', sw: 0.034, orn: 2.2 },
  { name: 'Dvostruka crta', about: 'Dvije usporedne crte s prazninom između, kao debelo staklo dna boce.', sw: 0.05, orn: 1.4 },
  { name: 'Staklo s odsjajem', about: 'Obris i kratak odsjaj s unutarnje strane, kao svjetlo na praznoj čaši.', sw: 0.018, orn: 1.3 },
  { name: 'Suze vina', about: 'Obris i nekoliko tankih „suza” koje se slijevaju niz unutarnju stijenku.', sw: 0.016, orn: 1.2 },
  { name: 'Točkice', about: 'Obris od gustih točkica, kao punktirana gravura.', sw: 0.03, orn: 1.2 },
  { name: 'Gravirana sjena', about: 'Obris, a uz jedan rub iznutra kose crte – sjena bez ijedne pune plohe.', sw: 0.015, orn: 1.3 },
  { name: 'Dvostruki obris s pomakom', about: 'Obris i blijeđi drugi obris malo pomaknut, kao debljina stakla.', sw: 0.018, orn: 1.3 },
  { name: 'Blagi sjaj', about: 'Obris s mekim sjajem oko crte, kao svjetlo kroz staklo.', sw: 0.02, orn: 1.5 },
  { name: 'Koncentrične crte', about: 'Tri crte koje prate oblik slova prema unutra, kao drvorez – sredina ostaje prazna.', sw: 0.012, orn: 1.6 },
];

const NS = 'http://www.w3.org/2000/svg';
const DARK = '#2b0a12';
const f2 = (v: number) => (+v).toFixed(2);
function el(tag: string, attrs: Record<string, string | number> | null, parent?: Element): SVGElement {
  const e = document.createElementNS(NS, tag);
  if (attrs) for (const k in attrs) e.setAttribute(k, String(attrs[k]));
  if (parent) parent.appendChild(e);
  return e as SVGElement;
}

/* ---------- geometrija ---------- */
function bez(p0: Pt, p1: Pt, p2: Pt, p3: Pt, n = 40): Pt[] {
  const o: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const u = 1 - t;
    o.push([u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0], u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]]);
  }
  return o;
}
function join(...s: Pt[][]): Pt[] {
  const o: Pt[] = [];
  s.forEach((a, j) => a.forEach((p, i) => {
    if (j && !i) return;
    o.push(p);
  }));
  return o;
}
function curl(pts: Pt[], r0: number, dir: number, turns: number, n = 56, shrink = 0.84): Pt[] {
  const a = pts[pts.length - 2];
  const e = pts[pts.length - 1];
  let dx = e[0] - a[0];
  let dy = e[1] - a[1];
  const m = Math.hypot(dx, dy) || 1;
  dx /= m;
  dy /= m;
  let cx: number;
  let cy: number;
  let a0: number;
  if (dir > 0) {
    cx = e[0] - dy * r0;
    cy = e[1] + dx * r0;
    a0 = Math.atan2(-dx, dy);
  } else {
    cx = e[0] + dy * r0;
    cy = e[1] - dx * r0;
    a0 = Math.atan2(dx, -dy);
  }
  const o = pts.slice();
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    const r = r0 * (1 - shrink * Math.pow(t, 0.9));
    const g = a0 + dir * t * turns * 2 * Math.PI;
    o.push([cx + r * Math.cos(g), cy + r * Math.sin(g)]);
  }
  return o;
}
const poly = (p: Pt[]) => 'M' + p.map((q) => f2(q[0]) + ' ' + f2(q[1])).join('L');
function at(pts: Pt[], t: number) {
  const i = Math.round(t * (pts.length - 1));
  const p = pts[Math.max(0, i - 1)];
  const q = pts[Math.min(pts.length - 1, i + 1)];
  return { x: pts[i][0], y: pts[i][1], a: Math.atan2(q[1] - p[1], q[0] - p[0]) };
}
function edgePath(len: number, half: (t: number) => number) {
  const R: Pt[] = [];
  const L: Pt[] = [];
  for (let i = 0; i <= 40; i++) {
    const t = i / 40;
    const w = half(t);
    R.push([w, -len * t]);
    L.push([-w, -len * t]);
  }
  return poly(R.concat(L.reverse())) + 'Z';
}
function vineLeafD(s: number) {
  const lobes: Pt[] = [[0, 1], [1.2, 0.78], [-1.2, 0.78], [2.3, 0.5], [-2.3, 0.5]];
  const cy = -0.47 * s;
  const p: Pt[] = [];
  for (let i = 0; i <= 150; i++) {
    const th = -Math.PI + (2 * Math.PI * i) / 150;
    let r = 0.44;
    lobes.forEach(([a, h]) => {
      const d = th - a;
      r += h * 0.5 * Math.exp(-(d * d) / (2 * 0.3 * 0.3));
    });
    r *= 1 - 0.8 * Math.exp(-Math.pow((Math.abs(th) - Math.PI) / 0.3, 2));
    r *= 1 + 0.045 * Math.sin(th * 21);
    r *= s * 0.56;
    p.push([Math.sin(th) * r, cy - Math.cos(th) * r]);
  }
  return poly(p) + 'Z';
}
const roseLeafD = (s: number) => edgePath(s, (t) => s * 0.3 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.05)), 0.75) * (1 + 0.12 * Math.abs(Math.sin(t * Math.PI * 8))));
const oakLeafD = (s: number) => edgePath(s, (t) => s * (0.1 + 0.15 * Math.pow(Math.abs(Math.sin(t * Math.PI * 3.6 + 0.3)), 0.7)) * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.02)), 0.45));
const acanD = (s: number) => edgePath(s, (t) => s * 0.24 * Math.pow(Math.sin(Math.PI * t), 0.9) * (1 + 0.35 * Math.abs(Math.sin(t * Math.PI * 3))));
const ivyD = (s: number) =>
  `M0 0C${f2(-0.25 * s)} ${f2(0.05 * s)} ${f2(-0.64 * s)} ${f2(-0.05 * s)} ${f2(-0.56 * s)} ${f2(-0.46 * s)}C${f2(-0.5 * s)} ${f2(-0.76 * s)} ${f2(-0.16 * s)} ${f2(-0.8 * s)} 0 ${f2(-s)}C${f2(0.16 * s)} ${f2(-0.8 * s)} ${f2(0.5 * s)} ${f2(-0.76 * s)} ${f2(0.56 * s)} ${f2(-0.46 * s)}C${f2(0.64 * s)} ${f2(-0.05 * s)} ${f2(0.25 * s)} ${f2(0.05 * s)} 0 0Z`;
const bellD = (s: number) =>
  `M0 0C${f2(-0.14 * s)} ${f2(0.04 * s)} ${f2(-0.3 * s)} ${f2(0.3 * s)} ${f2(-0.31 * s)} ${f2(0.7 * s)}L${f2(-0.4 * s)} ${f2(0.96 * s)}L${f2(-0.2 * s)} ${f2(0.86 * s)}L${f2(-0.1 * s)} ${f2(s)}L0 ${f2(0.87 * s)}L${f2(0.1 * s)} ${f2(s)}L${f2(0.2 * s)} ${f2(0.86 * s)}L${f2(0.4 * s)} ${f2(0.96 * s)}L${f2(0.31 * s)} ${f2(0.7 * s)}C${f2(0.3 * s)} ${f2(0.3 * s)} ${f2(0.14 * s)} ${f2(0.04 * s)} 0 0Z`;

export const easeInOut = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const backOut = (k: number) => 1 + 2.5 * Math.pow(k - 1, 3) + 1.5 * Math.pow(k - 1, 2);

const cv = typeof document !== 'undefined' ? document.createElement('canvas').getContext('2d') : null;
function measure(letter: string, font: string, weight: number, size: number) {
  if (!cv) return { l: 0, r: size * 0.7, asc: size * 0.7, desc: 0 };
  cv.font = `${weight} ${size}px ${font}`;
  const m = cv.measureText(letter);
  return { l: m.actualBoundingBoxLeft, r: m.actualBoundingBoxRight, asc: m.actualBoundingBoxAscent, desc: m.actualBoundingBoxDescent };
}

let UID = 0;
/** Napravi gravirano slovo: `big` je za naziv vina (bogat ukras), inače mali ukras za naslov kategorije. */
export function engrave(letter: string, st: AndersenStyle, size: number, big: boolean, look?: OutlineLook, pace = 1): Engraved {
  const uid = 'ae' + ++UID;
  const mm = measure(letter, st.cap, st.cw, size);
  const W = Math.max(6, mm.l + mm.r);
  const H = Math.max(6, mm.asc + mm.desc);
  const w = W;
  const h = H;
  const svg = el('svg', { viewBox: `0 0 ${f2(W)} ${f2(H)}`, width: f2(W), height: f2(H), 'aria-hidden': 'true' }) as SVGSVGElement;
  svg.style.overflow = 'visible';
  svg.style.display = 'block';
  const defs = el('defs', null, svg);
  const anims: Anim[] = [];
  const S = Math.max(W, H) * 2.2;
  const cxm = W / 2;
  const cym = H / 2;
  const gold = el('linearGradient', { id: uid + 'g', gradientUnits: 'userSpaceOnUse', x1: f2(cxm - S), y1: f2(cym - S * 0.4), x2: f2(cxm + S), y2: f2(cym + S * 0.4) }, defs);
  const stops: [number, string][] = look?.white
    ? [[0, '#bdb4aa'], [0.36, '#e6ded4'], [0.47, '#f7f2ea'], [0.5, '#ffffff'], [0.53, '#f7f2ea'], [0.64, '#e6ded4'], [1, '#bdb4aa']]
    : [[0, 'var(--st-g0,#a77a3c)'], [0.36, 'var(--st-g1,#dcb06a)'], [0.47, 'var(--st-g2,#f6dfa8)'], [0.5, 'var(--st-g3,#fff6d6)'], [0.53, 'var(--st-g2,#f6dfa8)'], [0.64, 'var(--st-g1,#dcb06a)'], [1, 'var(--st-g0,#a77a3c)']];
  stops.forEach(([o, c]) => el('stop', { offset: o, 'stop-color': c }, gold));
  const G = `url(#${uid}g)`;
  const sp = Math.max(1.15, size * 0.021);
  const OL = look ? OUTLINES[Math.max(0, Math.min(OUTLINES.length - 1, look.v - 1))] : null;
  const lw = Math.max(0.45, size * 0.0075) * (OL ? OL.orn : 1);
  // u obrisu ukrasi nemaju punjenje ni šrafuru
  const FILL = OL ? 'none' : DARK;
  const font = { x: f2(mm.l), y: f2(mm.asc), 'font-size': size, 'font-family': st.cap.replace(/"/g, "'"), 'font-weight': st.cw };
  // (pace > 1: sporije iscrtavanje, npr. naslov „Nastavi analizu” – da se crtanje stvarno vidi)
  const D = (ms: number) => ms * (big ? 1 : 0.6) * pace;
  const T = (ms: number) => ms * (big ? 1 : 0.7) * pace;
  let ck = 0;
  const clip = (d: string) => {
    const id = uid + 'c' + ck++;
    const c = el('clipPath', { id }, defs);
    el('path', { d }, c);
    return `url(#${id})`;
  };
  const root = el('g', null, svg);
  const backG = el('g', null, root);
  const letterG = el('g', null, root);
  const frontG = el('g', null, root);
  // crta koja se „ureže” (iscrta) kad dođe na red
  const draw = (node: SVGElement, delay: number, dur: number) => {
    let len = 0;
    const geo = node as unknown as SVGGeometryElement;
    anims.push({
      delay: D(delay),
      dur: T(dur),
      prep() {
        len = geo.getTotalLength ? geo.getTotalLength() : W * 2;
        node.style.strokeDasharray = `${len} ${len}`;
      },
      apply(k, end) {
        node.style.strokeDashoffset = String(end ? 0 : len * (1 - easeInOut(k)));
      },
    });
  };
  const fade = (node: SVGElement, delay: number, dur: number, to = 1) => anims.push({ delay: D(delay), dur: T(dur), apply: (k, end) => void (node.style.opacity = String(end ? to : to * easeInOut(k))) });
  const pop = (node: SVGElement, delay: number, dur = 420) =>
    anims.push({
      delay: D(delay),
      dur: T(dur),
      apply(k, end) {
        node.setAttribute('transform', `scale(${f2(end ? 1 : Math.max(0, backOut(k)))})`);
        node.setAttribute('opacity', String(end ? 1 : Math.min(1, k * 2.5)));
      },
    });
  const line = (g: Element, x1: number, y1: number, x2: number, y2: number, wd: number, col = G) => el('line', { x1: f2(x1), y1: f2(y1), x2: f2(x2), y2: f2(y2), stroke: col, 'stroke-width': f2(wd), 'stroke-linecap': 'round' }, g);
  // šrafura: usporedne crte pod kutom, unutar zadanog isječka
  const hatch = (g: Element, clipUrl: string, x0: number, y0: number, x1: number, y1: number, ang: number, gap: number, wd: number, col = G) => {
    const hg = el('g', { 'clip-path': clipUrl }, g);
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);
    const cxh = (x0 + x1) / 2;
    const cyh = (y0 + y1) / 2;
    const R = Math.hypot(x1 - x0, y1 - y0) / 2 + 2;
    for (let k = -R; k <= R; k += gap) line(hg, cxh + ca * -R - sa * k, cyh + sa * -R + ca * k, cxh + ca * R - sa * k, cyh + sa * R + ca * k, wd, col);
    return hg;
  };

  // „prazna čaša”: slovo samo od crta, sredina ostaje prozirna
  function outlineLetter(v: number, swk: number) {
    const sw = Math.max(0.7, size * swk);
    const area = { maskUnits: 'userSpaceOnUse', x: f2(-W), y: f2(-H), width: f2(W * 3), height: f2(H * 3) };
    const txt = (parent: Element, attrs: Record<string, string | number>) => {
      const e = el('text', { ...font, ...attrs }, parent);
      e.textContent = letter;
      return e;
    };
    const DL = size * 7;
    const drawText = (node: SVGElement, delay = 0, dur = big ? 1100 : 750) =>
      anims.push({ delay: D(delay), dur: T(dur), prep: () => void (node.style.strokeDasharray = `${DL} ${DL}`), apply: (k, end) => void (node.style.strokeDashoffset = String(end ? 0 : DL * (1 - easeInOut(k)))) });
    const plain = (w: number, attrs: Record<string, string | number> = {}) => txt(letterG, { fill: 'none', stroke: G, 'stroke-width': f2(w), 'stroke-linejoin': 'round', ...attrs });
    const inside = () => {
      const lc = el('clipPath', { id: uid + 'L' }, defs);
      txt(lc, {});
      return el('g', { 'clip-path': `url(#${uid}L)` }, letterG);
    };
    if (v === 3 || v === 10) {
      // crte izrezane maskom: debela crta s izrezanom sredinom (dvostruka) ili više crta prema unutra
      const mk = el('mask', { id: uid + 'm', ...area }, defs);
      if (v === 10) {
        // unutarnje crte (samo unutar slova), od najdublje prema rubu, pa rub
        const lc = el('clipPath', { id: uid + 'L' }, defs);
        txt(lc, {});
        const gin = el('g', { 'clip-path': `url(#${uid}L)` }, mk);
        [[sw * 8.8, sw * 8.0], [sw * 4.6, sw * 3.8]].forEach(([wo, wi]) => {
          txt(gin, { fill: 'none', stroke: '#fff', 'stroke-width': f2(wo), 'stroke-linejoin': 'round' });
          txt(gin, { fill: 'none', stroke: '#000', 'stroke-width': f2(wi), 'stroke-linejoin': 'round' });
        });
        txt(mk, { fill: 'none', stroke: '#fff', 'stroke-width': f2(sw), 'stroke-linejoin': 'round' });
      } else {
        txt(mk, { fill: 'none', stroke: '#fff', 'stroke-width': f2(sw), 'stroke-linejoin': 'round' });
        txt(mk, { fill: 'none', stroke: '#000', 'stroke-width': f2(sw * 0.42), 'stroke-linejoin': 'round' });
      }
      const g = el('g', { mask: `url(#${uid}m)` }, letterG);
      el('rect', { x: f2(-W), y: f2(-H), width: f2(W * 3), height: f2(H * 3), fill: G }, g);
      fade(g, 0, big ? 1100 : 750);
      return;
    }
    if (v === 6) {
      const dots = plain(sw, { 'stroke-dasharray': `0 ${f2(sw * 1.9)}`, 'stroke-linecap': 'round' });
      fade(dots, 0, big ? 1000 : 700);
      return;
    }
    if (v === 9) {
      const fl = el('filter', { id: uid + 'b', x: '-50%', y: '-50%', width: '200%', height: '200%' }, defs);
      el('feGaussianBlur', { stdDeviation: f2(Math.max(1, size * 0.025)) }, fl);
      const glow = plain(sw * 2.2, { filter: `url(#${uid}b)`, opacity: 0.55 });
      fade(glow, big ? 700 : 400, 700, 0.55);
    }
    if (v === 8) {
      const d = size * 0.045;
      const back = plain(sw * 0.55, { transform: `translate(${f2(d)} ${f2(d)})`, opacity: 0.45 });
      drawText(back, 300);
    }
    const ol = plain(sw);
    drawText(ol);
    if (v === 4) {
      // odsjaj: kratka zaobljena crta uz lijevu unutarnju stranu i jedna točkica
      const g = inside();
      const x = W * 0.3;
      const p = el('path', { d: `M${f2(x)} ${f2(H * 0.18)}C${f2(x - W * 0.06)} ${f2(H * 0.32)} ${f2(x - W * 0.06)} ${f2(H * 0.46)} ${f2(x - W * 0.02)} ${f2(H * 0.58)}`, fill: 'none', stroke: G, 'stroke-width': f2(sw * 1.4), 'stroke-linecap': 'round', opacity: 0.8 }, g);
      draw(p, 900, 500);
      const q = el('circle', { cx: f2(x - W * 0.01), cy: f2(H * 0.7), r: f2(sw * 0.8), fill: G, opacity: 0.8 }, g);
      fade(q, 1300, 300, 0.8);
    }
    if (v === 5) {
      // suze: tanke crte niz unutarnju stijenku, svaka završi kapljicom (samo obris)
      const g = inside();
      for (let i = 0; i < 6; i++) {
        const x = W * (0.12 + i * 0.15);
        const len = H * (0.28 + ((i * 37) % 5) * 0.08);
        const y0 = H * 0.04;
        const p = el('path', { d: `M${f2(x)} ${f2(y0)}L${f2(x)} ${f2(y0 + len)}`, stroke: G, 'stroke-width': f2(sw * 0.45), 'stroke-linecap': 'round', fill: 'none', opacity: 0.75 }, g);
        draw(p, 900 + i * 120, 900);
        const c = el('circle', { cx: f2(x), cy: f2(y0 + len + sw * 1.2), r: f2(sw * 1.1), fill: 'none', stroke: G, 'stroke-width': f2(sw * 0.5), opacity: 0.75 }, g);
        fade(c, 1700 + i * 120, 300, 0.75);
      }
    }
    if (v === 7) {
      // sjena iznutra uz desni i donji rub: kose crte samo u tankom pojasu (slovo minus slovo pomaknuto gore-lijevo)
      const d = size * 0.07;
      const mk = el('mask', { id: uid + 'sm', ...area }, defs);
      txt(mk, { fill: '#fff' });
      txt(mk, { fill: '#000', transform: `translate(${f2(-d)} ${f2(-d)})` });
      const g = el('g', { mask: `url(#${uid}sm)` }, letterG);
      const h2 = hatch(g, '', -2, -2, W + 2, H + 2, Math.PI / 4, sp * 1.1, sp * 0.4);
      h2.removeAttribute('clip-path');
      fade(h2, 900, 600);
    }
  }
  if (OL && look) outlineLetter(look.v, OL.sw);
  else {
    // vinjeta iza velikog slova: vodoravne crte koje se mekano gube (kao drvorez), bez okvira
    if (big) {
      const rg = el('radialGradient', { id: uid + 'v', cx: 0.5, cy: 0.5, r: 0.5 }, defs);
      ([[0, 1], [0.55, 0.7], [1, 0]] as Pt[]).forEach(([o, a]) => el('stop', { offset: o, 'stop-color': '#fff', 'stop-opacity': a }, rg));
      const mk = el('mask', { id: uid + 'vm', maskUnits: 'userSpaceOnUse', x: f2(-W), y: f2(-H), width: f2(W * 3), height: f2(H * 3) }, defs);
      el('ellipse', { cx: f2(cxm + 0.1 * h), cy: f2(cym), rx: f2(W * 0.55 + 0.3 * h), ry: f2(h * 0.72), fill: `url(#${uid}v)` }, mk);
      const vg = el('g', { mask: `url(#${uid}vm)`, opacity: 0.42 }, backG);
      for (let y = -0.72 * h + cym; y < cym + 0.74 * h; y += sp * 1.55) line(vg, -0.1 * h, y, W * 1.5 + 0.4 * h, y, sp * 0.32);
      fade(vg, 0, 700, 0.42);
    }
    // sjena slova (pomaknuta, dijagonalna šrafura), tamna podloga slova, vodoravna šrafura i obris
    const d = size * 0.05;
    const sc = el('clipPath', { id: uid + 'S' }, defs);
    el('text', { ...font, transform: `translate(${f2(d)} ${f2(d)})` }, sc).textContent = letter;
    const sh = hatch(letterG, `url(#${uid}S)`, -2, -2, W + d + 2, H + d + 2, Math.PI / 4, sp * 0.8, sp * 0.36, '#b98a45');
    fade(sh, big ? 900 : 500, 500);
    el('text', { ...font, fill: DARK }, letterG).textContent = letter;
    const lc = el('clipPath', { id: uid + 'L' }, defs);
    el('text', font, lc).textContent = letter;
    const hg = el('g', { 'clip-path': `url(#${uid}L)` }, letterG);
    let n = 0;
    for (let y = sp * 0.5; y < H + 1; y += sp) {
      const ln = line(hg, -2, y, W + 2, y, sp * (0.2 + 0.5 * (y / H)));
      draw(ln, n * (big ? 22 : 14), big ? 260 : 180);
      n++;
    }
    const ol = el('text', { ...font, fill: 'none', stroke: G, 'stroke-width': f2(Math.max(0.6, size * 0.013)) }, letterG);
    ol.textContent = letter;
    const DL = size * 7;
    anims.push({ delay: 0, dur: T(big ? 1000 : 700), prep: () => void (ol.style.strokeDasharray = `${DL} ${DL}`), apply: (k, end) => void (ol.style.strokeDashoffset = String(end ? 0 : DL * (1 - easeInOut(k)))) });
  }

  /* --- gravirani dijelovi ukrasa --- */
  const stem = (g: Element, pts: Pt[], wd: number, delay: number, dur = 900) => {
    const p = el('path', { d: poly(pts), fill: 'none', stroke: G, 'stroke-width': f2(wd), 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g);
    draw(p, delay, dur);
    const o: Pt[] = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[Math.max(0, i - 1)];
      const b = pts[Math.min(pts.length - 1, i + 1)];
      const dx = b[0] - a[0];
      const dy = b[1] - a[1];
      const m = Math.hypot(dx, dy) || 1;
      o.push([pts[i][0] - (dy / m) * wd * 1.5, pts[i][1] + (dx / m) * wd * 1.5]);
    }
    const p2 = el('path', { d: poly(o.slice(0, Math.round(o.length * 0.85))), fill: 'none', stroke: G, 'stroke-width': f2(wd * 0.35), 'stroke-linecap': 'round', opacity: 0.75 }, g);
    draw(p2, delay + 150, dur);
  };
  const tendril = (g: Element, pts: Pt[], delay: number) => draw(el('path', { d: poly(pts), fill: 'none', stroke: G, 'stroke-width': f2(lw * 0.9), 'stroke-linecap': 'round' }, g), delay, 600);
  const leaf = (g: Element, shape: (s: number) => string, x: number, y: number, rot: number, s: number, delay: number, hAng = 0.9) => {
    const o = el('g', { transform: `translate(${f2(x)} ${f2(y)}) rotate(${f2(rot)})` }, g);
    const i = el('g', null, o);
    const dd = shape(s);
    el('path', { d: dd, fill: FILL, stroke: G, 'stroke-width': f2(lw), 'stroke-linejoin': 'round' }, i);
    const half = el('g', { 'clip-path': clip(dd) }, i);
    if (!OL) hatch(half, clip(`M0 ${f2(s * 0.2)}L${f2(s)} ${f2(s * 0.2)}L${f2(s)} ${f2(-s * 1.2)}L0 ${f2(-s * 1.2)}Z`), -s, -s * 1.1, s, s * 0.2, hAng, Math.max(1, s * 0.07), lw * 0.7);
    line(i, 0, 0, 0, -s * 0.9, lw * 0.9);
    [0.3, 0.5, 0.7].forEach((t) => line(i, 0, -s * t, -s * 0.2, -s * (t + 0.14), lw * 0.6));
    pop(i, delay, 480);
  };
  const grape = (g: Element, x: number, y: number, r: number, delay: number) => {
    const o = el('g', { transform: `translate(${f2(x)} ${f2(y)})` }, g);
    const i = el('g', null, o);
    el('circle', { r: f2(r), fill: FILL, stroke: G, 'stroke-width': f2(lw) }, i);
    if (!OL) hatch(el('g', { 'clip-path': clip(`M${f2(-r)} 0A${f2(r)} ${f2(r)} 0 1 0 ${f2(r)} 0A${f2(r)} ${f2(r)} 0 1 0 ${f2(-r)} 0Z`) }, i), clip(`M${f2(-r * 0.2)} ${f2(r * 1.2)}L${f2(r * 1.2)} ${f2(-r * 0.2)}L${f2(r * 1.2)} ${f2(r * 1.2)}Z`), -r, -r, r, r, -Math.PI / 4, Math.max(0.9, r * 0.28), lw * 0.6);
    if (!OL) el('circle', { cx: f2(-r * 0.38), cy: f2(-r * 0.38), r: f2(r * 0.18), fill: '#fff3d0' }, i);
    pop(i, delay, 360);
  };
  const cluster = (g: Element, x: number, y: number, r: number, rows: number[], delay: number) => {
    let yy = y;
    let k = 0;
    rows.forEach((c, ri) => {
      const span = (c - 1) * r * 1.9;
      for (let i = 0; i < c; i++) grape(g, x - span / 2 + i * r * 1.9 + Math.sin(ri * 5 + i) * r * 0.15, yy, r, delay + k++ * 60);
      yy += r * 1.65;
    });
  };
  const rose = (g: Element, x: number, y: number, s: number, delay: number, bud = false) => {
    const o = el('g', { transform: `translate(${f2(x)} ${f2(y)})` }, g);
    const i = el('g', null, o);
    const pet = bud ? 3 : 5;
    for (let k = 0; k < pet; k++) {
      const a = (k * 2 * Math.PI) / pet - Math.PI / 2;
      const px = Math.cos(a) * s * 0.42;
      const py = Math.sin(a) * s * 0.42;
      const pd = `M0 0C${f2(px * 0.2 - py * 0.9)} ${f2(py * 0.2 + px * 0.9)} ${f2(px * 1.6 - py * 0.5)} ${f2(py * 1.6 + px * 0.5)} ${f2(px * 1.5)} ${f2(py * 1.5)}C${f2(px * 1.6 + py * 0.5)} ${f2(py * 1.6 - px * 0.5)} ${f2(px * 0.2 + py * 0.9)} ${f2(py * 0.2 - px * 0.9)} 0 0Z`;
      el('path', { d: pd, fill: FILL, stroke: G, 'stroke-width': f2(lw) }, i);
      line(i, px * 0.35, py * 0.35, px * 0.9, py * 0.9, lw * 0.5);
    }
    const sp2: Pt[] = [];
    for (let k = 0; k <= 40; k++) {
      const a = k * 0.42;
      const r = s * 0.04 + k * s * 0.0075;
      sp2.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
    el('path', { d: poly(sp2), fill: 'none', stroke: G, 'stroke-width': f2(lw * 0.9) }, i);
    pop(i, delay, 520);
  };
  const acorn = (g: Element, x: number, y: number, rot: number, s: number, delay: number) => {
    const o = el('g', { transform: `translate(${f2(x)} ${f2(y)}) rotate(${f2(rot)})` }, g);
    const i = el('g', null, o);
    line(i, 0, 0, 0, s * 0.22, lw);
    const nut = `M${f2(-s * 0.3)} ${f2(s * 0.45)}C${f2(-s * 0.32)} ${f2(s * 0.95)} ${f2(-s * 0.05)} ${f2(s * 1.12)} 0 ${f2(s * 1.16)}C${f2(s * 0.05)} ${f2(s * 1.12)} ${f2(s * 0.32)} ${f2(s * 0.95)} ${f2(s * 0.3)} ${f2(s * 0.45)}Z`;
    el('path', { d: nut, fill: FILL, stroke: G, 'stroke-width': f2(lw) }, i);
    if (!OL) hatch(el('g', { 'clip-path': clip(nut) }, i), clip(`M0 0L${f2(s)} 0L${f2(s)} ${f2(s * 1.3)}L0 ${f2(s * 1.3)}Z`), -s * 0.4, s * 0.4, s * 0.4, s * 1.2, Math.PI / 2, Math.max(0.9, s * 0.07), lw * 0.6);
    const cup = `M${f2(-s * 0.36)} ${f2(s * 0.5)}C${f2(-s * 0.4)} ${f2(s * 0.2)} ${f2(-s * 0.2)} ${f2(s * 0.18)} 0 ${f2(s * 0.18)}C${f2(s * 0.2)} ${f2(s * 0.18)} ${f2(s * 0.4)} ${f2(s * 0.2)} ${f2(s * 0.36)} ${f2(s * 0.5)}Z`;
    el('path', { d: cup, fill: FILL, stroke: G, 'stroke-width': f2(lw) }, i);
    const cc = clip(cup);
    if (!OL) {
      hatch(el('g', null, i), cc, -s * 0.4, s * 0.15, s * 0.4, s * 0.55, Math.PI / 4, Math.max(1, s * 0.09), lw * 0.55);
      hatch(el('g', null, i), cc, -s * 0.4, s * 0.15, s * 0.4, s * 0.55, -Math.PI / 4, Math.max(1, s * 0.09), lw * 0.55);
    }
    pop(i, delay, 460);
  };
  const bell = (g: Element, x: number, y: number, rot: number, s: number, delay: number) => {
    const o = el('g', { transform: `translate(${f2(x)} ${f2(y)}) rotate(${f2(rot)})` }, g);
    const i = el('g', null, o);
    const bd = bellD(s);
    el('path', { d: bd, fill: FILL, stroke: G, 'stroke-width': f2(lw) }, i);
    if (!OL) hatch(el('g', { 'clip-path': clip(bd) }, i), clip(`M0 0L${f2(s)} 0L${f2(s)} ${f2(s * 1.1)}L0 ${f2(s * 1.1)}Z`), -s * 0.5, 0, s * 0.5, s * 1.05, Math.PI / 2, Math.max(0.9, s * 0.08), lw * 0.6);
    pop(i, delay, 460);
  };
  const thorns = (g: Element, pts: Pt[], every: number, s: number) => {
    for (let t = 0.12; t < 0.95; t += every) {
      const p = at(pts, t);
      const a = p.a + ((Math.round(t * 20) % 2 ? 1 : -1) * Math.PI) / 2.4;
      el('path', { d: `M${f2(p.x + Math.cos(p.a) * s * 0.4)} ${f2(p.y + Math.sin(p.a) * s * 0.4)}L${f2(p.x + Math.cos(a) * s)} ${f2(p.y + Math.sin(a) * s)}L${f2(p.x - Math.cos(p.a) * s * 0.4)} ${f2(p.y - Math.sin(p.a) * s * 0.4)}Z`, fill: OL ? 'none' : G, stroke: OL ? G : 'none', 'stroke-width': f2(lw * 0.8), 'stroke-linejoin': 'round' }, g);
    }
  };

  // veliki ukras ide iznad naziva (prazno mjesto uz „Spremi analizu”) i visi ispod slova (lijevo je fotografija etikete)
  const arch = (x0: number, y0: number, end: number, lift: number) =>
    join(bez([x0, y0], [x0 + 0.02 * h, -0.22 * h], [0.45 * w, -0.3 * h], [0.8 * w, -0.42 * h]), bez([0.8 * w, -0.42 * h], [w + 0.1 * h, -lift * h], [w + end * 0.55 * h, -lift * h], [w + end * h, -(lift - 0.28) * h]));
  const M = st.id;
  if (M === 'loza') {
    if (big) {
      stem(backG, curl(join(bez([0.08 * w, 0.95 * h], [-0.08 * h, 0.75 * h], [-0.1 * h, 0.3 * h], [-0.06 * h, 0.05 * h]), arch(-0.06 * h, 0.05 * h, 1.9, 0.62)), 0.06 * h, 1, 1.4), Math.max(1, 0.03 * h), 500, 1500);
      tendril(backG, curl(bez([w + 0.4 * h, -0.62 * h], [w + 0.38 * h, -0.78 * h], [w + 0.5 * h, -0.86 * h], [w + 0.58 * h, -0.8 * h]), 0.04 * h, 1, 1.6), 1300);
      tendril(backG, curl(bez([w + h, -0.56 * h], [w + 1.05 * h, -0.72 * h], [w + 1.2 * h, -0.76 * h], [w + 1.26 * h, -0.68 * h]), 0.04 * h, 1, 1.5), 1450);
      leaf(frontG, vineLeafD, w + 0.08 * h, -0.56 * h, -20, 0.32 * h, 1300);
      leaf(frontG, vineLeafD, w + 0.78 * h, -0.66 * h, 8, 0.3 * h, 1500);
      leaf(frontG, vineLeafD, w + 1.45 * h, -0.42 * h, 52, 0.24 * h, 1700);
      line(frontG, 0.45 * w, 0.98 * h, 0.45 * w, 1.12 * h, lw);
      cluster(frontG, 0.45 * w, 1.18 * h, 0.056 * h, [3, 3, 2, 2, 1], 1600);
      leaf(frontG, vineLeafD, 0.05 * w, h, -150, 0.26 * h, 1500);
    } else {
      stem(backG, curl(bez([0.1 * w, 0.9 * h], [-0.1 * h, 0.95 * h], [-0.3 * h, 0.8 * h], [-0.32 * h, 0.5 * h]), 0.07 * h, 1, 1.2), Math.max(0.7, 0.03 * h), 300, 600);
      leaf(frontG, vineLeafD, -0.3 * h, 0.62 * h, -105, 0.4 * h, 600);
    }
  }
  if (M === 'ruza') {
    if (big) {
      const S1 = join(bez([0.1 * w, 1.5 * h], [-0.12 * h, 1.2 * h], [-0.1 * h, 0.5 * h], [-0.06 * h, 0.1 * h]), arch(-0.06 * h, 0.1 * h, 1.75, 0.58));
      stem(backG, S1, Math.max(1, 0.026 * h), 500, 1500);
      thorns(backG, S1, 0.07, 0.045 * h);
      stem(frontG, bez([-0.08 * h, 0.86 * h], [0.12 * w, 0.8 * h], [0.3 * w, 0.92 * h], [0.5 * w, 1.02 * h], 20), Math.max(1, 0.026 * h), 900, 500);
      rose(frontG, w + 0.12 * h, -0.58 * h, 0.32 * h, 1500);
      rose(frontG, w + 1.72 * h, -0.3 * h, 0.15 * h, 1800, true);
      leaf(frontG, roseLeafD, w + 0.62 * h, -0.66 * h, -60, 0.24 * h, 1400);
      leaf(frontG, roseLeafD, w + 0.9 * h, -0.6 * h, 50, 0.22 * h, 1500);
      leaf(frontG, roseLeafD, w + 1.3 * h, -0.5 * h, -40, 0.2 * h, 1650);
      leaf(frontG, roseLeafD, 0.3 * w, 1.2 * h, 150, 0.26 * h, 1600);
      leaf(frontG, roseLeafD, 0.6 * w, 1.08 * h, 120, 0.22 * h, 1700);
    } else {
      stem(backG, bez([0.05 * w, 0.6 * h], [-0.1 * h, 0.5 * h], [-0.2 * h, 0.3 * h], [-0.22 * h, 0.08 * h]), Math.max(0.7, 0.03 * h), 300, 500);
      rose(frontG, -0.24 * h, 0.06 * h, 0.26 * h, 700, true);
      leaf(frontG, roseLeafD, -0.2 * h, 0.5 * h, -120, 0.34 * h, 600);
    }
  }
  if (M === 'akantus') {
    if (big) {
      const L = curl(bez([0.5 * w, 1.04 * h], [0.3 * w, 1.12 * h], [0.02 * w, 1.2 * h], [-0.02 * h, 1.42 * h]), 0.1 * h, 1, 0.85);
      stem(backG, L, Math.max(1.1, 0.03 * h), 500, 1200);
      for (let t = 0.1, k = 0; t < 0.75; t += 0.13, k++) {
        const p = at(L, t);
        leaf(frontG, acanD, p.x, p.y, (Math.atan2(-Math.cos(p.a), Math.sin(p.a)) * 180) / Math.PI + 90 - 20, (k % 2 ? 0.17 : 0.22) * h, 1200 + k * 90, 1.2);
      }
      const R = curl(bez([0.5 * w, 1.04 * h], [0.68 * w, 1.12 * h], [0.86 * w, 1.2 * h], [0.88 * w, 1.4 * h]), 0.09 * h, -1, 0.85);
      stem(backG, R, Math.max(1.1, 0.03 * h), 600, 1200);
      for (let t = 0.1, k = 0; t < 0.75; t += 0.13, k++) {
        const p = at(R, t);
        leaf(frontG, acanD, p.x, p.y, (Math.atan2(Math.cos(p.a), -Math.sin(p.a)) * 180) / Math.PI + 90 + 20, (k % 2 ? 0.13 : 0.17) * h, 1300 + k * 90, 1.2);
      }
      [-38, -12, 12, 38].forEach((r, i) => leaf(frontG, acanD, 0.5 * w, -0.02 * h, r, (i % 3 ? 0.36 : 0.28) * h, 1300 + i * 80, 1.1));
      const C = curl(bez([0.72 * w, -0.34 * h], [w, -0.56 * h], [w + 0.9 * h, -0.56 * h], [w + 1.7 * h, -0.34 * h]), 0.07 * h, 1, 1.2);
      stem(backG, C, Math.max(0.8, 0.018 * h), 900, 1000);
      for (let t = 0.2, k = 0; t < 0.8; t += 0.2, k++) {
        const p = at(C, t);
        leaf(frontG, acanD, p.x, p.y, (p.a * 180) / Math.PI + (k % 2 ? -50 : -130), 0.16 * h, 1500 + k * 90, 1.2);
      }
      ([[0.5 * w - 0.08 * h, 1.5 * h], [0.5 * w + 0.08 * h, 1.5 * h], [0.5 * w, 1.6 * h]] as Pt[]).forEach(([x, y], i) => grape(frontG, x, y, 0.04 * h, 1900 + i * 70));
    } else {
      stem(backG, curl(bez([0.3 * w, h], [0, 1.05 * h], [-0.3 * h, 1.02 * h], [-0.3 * h, 0.78 * h]), 0.1 * h, 1, 0.8), Math.max(0.7, 0.03 * h), 300, 600);
      leaf(frontG, acanD, -0.28 * h, 0.98 * h, -150, 0.32 * h, 600, 1.2);
    }
  }
  if (M === 'hrast') {
    if (big) {
      stem(backG, join(bez([0.3 * w, 0.1 * h], [0.35 * w, -0.15 * h], [0.6 * w, -0.4 * h], [0.9 * w, -0.5 * h]), bez([0.9 * w, -0.5 * h], [w + 0.6 * h, -0.6 * h], [w + 1.3 * h, -0.48 * h], [w + 1.85 * h, -0.25 * h])), Math.max(1.1, 0.03 * h), 500, 1300);
      leaf(frontG, oakLeafD, 0.62 * w, -0.4 * h, -24, 0.36 * h, 1300);
      leaf(frontG, oakLeafD, w + 0.55 * h, -0.55 * h, 14, 0.38 * h, 1450);
      leaf(frontG, oakLeafD, w + 1.35 * h, -0.42 * h, 58, 0.3 * h, 1650);
      acorn(frontG, w + h, -0.5 * h, -10, 0.2 * h, 1800);
      stem(backG, bez([0.4 * w, 0.98 * h], [0.38 * w, 1.06 * h], [0.3 * w, 1.1 * h], [0.26 * w, 1.14 * h], 12), Math.max(0.8, 0.02 * h), 900, 300);
      acorn(frontG, 0.26 * w, 1.12 * h, 10, 0.26 * h, 1600);
      acorn(frontG, 0.66 * w, 1.08 * h, -14, 0.22 * h, 1750);
      leaf(frontG, oakLeafD, 0.02 * w, 1.02 * h, -150, 0.3 * h, 1500);
    } else {
      stem(backG, bez([0.05 * w, 0.85 * h], [-0.15 * h, 0.75 * h], [-0.25 * h, 0.5 * h], [-0.28 * h, 0.25 * h]), Math.max(0.7, 0.03 * h), 300, 500);
      leaf(frontG, oakLeafD, -0.28 * h, 0.5 * h, -95, 0.4 * h, 600);
      acorn(frontG, -0.1 * h, 0.82 * h, 10, 0.24 * h, 800);
    }
  }
  if (M === 'brsljan') {
    if (big) {
      const S1 = join(bez([0.55 * w, 1.45 * h], [0.1 * w, 1.4 * h], [-0.1 * h, 1.1 * h], [-0.08 * h, 0.7 * h]), bez([-0.08 * h, 0.7 * h], [-0.08 * h, 0.4 * h], [-0.1 * h, 0.15 * h], [-0.04 * h, -0.02 * h]), arch(-0.04 * h, -0.02 * h, 1.7, 0.5));
      stem(backG, S1, Math.max(1, 0.024 * h), 500, 1600);
      for (let t = 0.04, k = 0; t < 0.97; t += 0.07, k++) {
        const p = at(S1, t);
        const a = p.a + (k % 2 ? 1 : -1) * 1.1;
        leaf(frontG, ivyD, p.x + Math.cos(a) * 0.02 * h, p.y + Math.sin(a) * 0.02 * h, (a * 180) / Math.PI + 90, (k % 3 ? 0.14 : 0.18) * h, 1100 + k * 70, 1);
      }
      tendril(backG, bez([0.25 * w, 1.42 * h], [0.24 * w, 1.5 * h], [0.24 * w, 1.56 * h], [0.25 * w, 1.62 * h], 10), 1500);
      tendril(backG, bez([0.8 * w, 1.36 * h], [0.8 * w, 1.45 * h], [0.79 * w, 1.5 * h], [0.8 * w, 1.56 * h], 10), 1600);
      bell(frontG, 0.25 * w, 1.6 * h, 4, 0.2 * h, 1800);
      bell(frontG, 0.8 * w, 1.54 * h, -6, 0.18 * h, 1900);
    } else {
      stem(backG, bez([0.1 * w, 0.95 * h], [-0.12 * h, 0.9 * h], [-0.25 * h, 0.6 * h], [-0.2 * h, 0.3 * h]), Math.max(0.7, 0.025 * h), 300, 600);
      leaf(frontG, ivyD, -0.22 * h, 0.62 * h, -120, 0.3 * h, 600, 1);
      leaf(frontG, ivyD, -0.2 * h, 0.3 * h, -40, 0.24 * h, 750, 1);
    }
  }
  // nagib: odsjaj zlata klizi, ukras se malo pomakne u odnosu na slovo
  const sz = size / 96;
  const tilt = (t: number) => {
    gold.setAttribute('gradientTransform', `translate(${f2(t * S * 0.85)} 0)`);
    backG.setAttribute('transform', `translate(${f2(t * 1.2 * sz)} 0)`);
    frontG.setAttribute('transform', `translate(${f2(t * 0.8 * sz)} 0)`);
  };
  tilt(0);
  return { svg, W, H, anims, tilt };
}
