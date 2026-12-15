// Žive pozadine kartica (web), crtane na platnu iza sadržaja:
//  · Analiza – tamna, zrnata vinska etiketa: u kutovima izraste zlatna loza, a zlatni sjaj klizi s nagibom mobitela;
//  · Podrum – kameni svod s nizovima bačava koje se pomiču s nagibom, svijeća koja treperi i prašina u njezinu svjetlu;
//  · Traži – prazne čaše vise sa stalka iznad šanka i sporo, kao kroz gustu tekućinu, njišu se prema stvarnom „dolje”.
// Kad kartica nije odabrana ili je preglednik u pozadini, crtanje stane; uz „smanji pokrete” slika miruje.
import { useIsFocused } from 'expo-router';
import React, { useEffect, useRef } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { stepSway, SWAY_W } from '../logic/sway';
import { askTilt, readTilt, startTilt, stopTilt, tiltNeedsPermission } from '../logic/tilt';
import { useApp } from '../store';

export type BgKind = 'etiketa' | 'podrum' | 'case';
type RGB = [number, number, number];
type Scene = { draw: (g: CanvasRenderingContext2D, w: number, h: number, t: number, tilt: number, dt: number) => void };

const rgba = (c: RGB, a: number, m = 1) => `rgba(${Math.min(255, Math.round(c[0] * m))},${Math.min(255, Math.round(c[1] * m))},${Math.min(255, Math.round(c[2] * m))},${a})`;
const rnd = (seed: number) => {
  let x = seed;
  return () => (x = (x * 16807) % 2147483647) / 2147483647;
};
function layer(w: number, h: number, dpr: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w * dpr));
  c.height = Math.max(1, Math.round(h * dpr));
  const g = c.getContext('2d') as CanvasRenderingContext2D;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  return [c, g];
}

/** Vinska etiketa: boja prati vino koje se ocjenjuje. Podloga, zrno i okvir crtaju se jednom (po boji),
 *  loza dok raste, a poslije se crta samo kad se promijeni nagib (sjaj) – inače platno miruje. */
function etiketa(w: number, h: number, dpr: number, colour: { current: RGB }): Scene {
  const r = rnd(11);
  const [grain, gg] = layer(w, h, dpr);
  for (let k = 0; k < w * h * 0.08; k++) {
    gg.fillStyle = `rgba(255,255,255,${r() * 0.035})`;
    gg.fillRect(r() * w, r() * h, 1, 1);
  }
  const [base, bg] = layer(w, h, dpr);
  let baseKey = '';
  const paintBase = (c: RGB) => {
    const grd = bg.createLinearGradient(0, 0, w, h);
    grd.addColorStop(0, rgba(c, 1, 0.42));
    grd.addColorStop(1, rgba(c, 1, 0.22));
    bg.fillStyle = grd;
    bg.fillRect(0, 0, w, h);
    bg.drawImage(grain, 0, 0, w, h);
    bg.strokeStyle = 'rgba(240,194,123,.35)';
    bg.lineWidth = 1;
    bg.strokeRect(10, 10, w - 20, h - 20);
    bg.strokeRect(14, 14, w - 28, h - 28);
  };
  const vinePath = new Path2D('M0 0 C40 10 60 40 90 50 S150 60 170 100 S190 160 230 170');
  const [vines, vg] = layer(w, h, dpr);
  const paintVines = (grow: number) => {
    vg.clearRect(0, 0, w, h);
    const vine = (x0: number, y0: number, dir: number, sc: number) => {
      vg.save();
      vg.translate(x0, y0);
      vg.scale(dir * sc, sc);
      vg.strokeStyle = 'rgba(240,194,123,.75)';
      vg.lineWidth = 1.6;
      vg.lineCap = 'round';
      vg.setLineDash([400]);
      vg.lineDashOffset = 400 * (1 - grow);
      vg.stroke(vinePath);
      vg.setLineDash([]);
      const leaf = (x: number, y: number, rr: number, a: number, k: number) => {
        if (grow < k) return;
        const s2 = Math.min(1, (grow - k) * 4);
        vg.save();
        vg.translate(x, y);
        vg.rotate(a);
        vg.scale(s2, s2);
        vg.beginPath();
        vg.moveTo(0, 0);
        vg.bezierCurveTo(rr * 0.3, -rr * 0.9, rr * 1.2, -rr * 0.6, rr * 1.1, 0);
        vg.bezierCurveTo(rr * 1.2, rr * 0.6, rr * 0.3, rr * 0.9, 0, 0);
        vg.fillStyle = 'rgba(240,194,123,.16)';
        vg.fill();
        vg.stroke();
        vg.beginPath();
        vg.moveTo(0, 0);
        vg.lineTo(rr * 1.05, 0);
        vg.stroke();
        vg.restore();
      };
      leaf(60, 38, 16, -0.6, 0.2);
      leaf(120, 58, 20, 0.5, 0.4);
      leaf(168, 96, 18, -0.3, 0.6);
      leaf(205, 160, 16, 0.9, 0.8);
      if (grow > 0.5) {
        vg.beginPath();
        for (let k = 0; k < 30; k++) {
          const a = k * 0.45;
          const rr = 2 + k * 0.5;
          const x = 110 + Math.cos(a) * rr;
          const y = 70 + Math.sin(a) * rr;
          if (k) vg.lineTo(x, y);
          else vg.moveTo(x, y);
        }
        vg.stroke();
      }
      vg.restore();
    };
    vine(18, 18, 1, 0.9);
    vine(w - 18, h - 60, -1, 0.8);
  };
  let age = 0;
  let grown = false;
  let lastTilt = 99;
  return {
    draw(g, _w, _h, _t, tilt, dt) {
      age += dt;
      let dirty = false;
      const key = colour.current.join(',');
      if (key !== baseKey) {
        baseKey = key;
        paintBase(colour.current);
        dirty = true;
      }
      // loza izraste jednom (oko 6 s), poslije miruje
      if (!grown) {
        const grow = Math.min(1, age / 6);
        paintVines(grow);
        grown = grow >= 1;
        dirty = true;
      }
      if (Math.abs(tilt - lastTilt) > 0.05) dirty = true;
      if (!dirty) return;
      lastTilt = tilt;
      g.drawImage(base, 0, 0, w, h);
      g.drawImage(vines, 0, 0, w, h);
      // zlatni sjaj koji klizi s nagibom
      const sx = w * (0.5 + tilt / 45);
      const sg = g.createLinearGradient(sx - 80, 0, sx + 80, h);
      sg.addColorStop(0, 'rgba(255,230,180,0)');
      sg.addColorStop(0.5, 'rgba(255,230,180,.08)');
      sg.addColorStop(1, 'rgba(255,230,180,0)');
      g.fillStyle = sg;
      g.fillRect(0, 0, w, h);
    },
  };
}

/** Podrum: svod i bačve su unaprijed nacrtani, a svaki se okvir pomiču bačve, svijeća i prašina. */
function podrum(w: number, h: number, dpr: number): Scene {
  const r = rnd(3);
  const [base, bg] = layer(w, h, dpr);
  bg.fillStyle = '#0f0a0b';
  bg.fillRect(0, 0, w, h);
  bg.strokeStyle = 'rgba(255,255,255,.04)';
  bg.lineWidth = 1;
  for (let y = 0; y < h * 0.5; y += 18) for (let x = ((y / 18) % 2) * 18; x < w; x += 36) bg.strokeRect(x, y, 36, 18);
  bg.beginPath();
  bg.ellipse(w / 2, h * 0.5, w * 0.75, h * 0.5, 0, Math.PI, 0);
  bg.strokeStyle = 'rgba(255,220,180,.06)';
  bg.lineWidth = 10;
  bg.stroke();
  const barrel = (rad: number) => {
    const [c, g] = layer(rad * 2 + 4, rad * 2 + 4, dpr);
    const cx = rad + 2;
    const cy = rad + 2;
    const grd = g.createRadialGradient(cx - rad * 0.3, cy - rad * 0.3, 2, cx, cy, rad);
    grd.addColorStop(0, '#4a2c1e');
    grd.addColorStop(1, '#24140e');
    g.beginPath();
    g.arc(cx, cy, rad, 0, Math.PI * 2);
    g.fillStyle = grd;
    g.fill();
    g.strokeStyle = 'rgba(30,20,16,.9)';
    g.lineWidth = rad * 0.09;
    g.stroke();
    g.strokeStyle = 'rgba(120,100,80,.5)';
    g.lineWidth = 1.5;
    [0.62, 0.86].forEach((k) => {
      g.beginPath();
      g.arc(cx, cy, rad * k, 0, Math.PI * 2);
      g.stroke();
    });
    g.strokeStyle = 'rgba(0,0,0,.35)';
    g.lineWidth = 1;
    for (let k = -3; k <= 3; k++) {
      const half = rad * Math.sqrt(1 - (k * 0.25) ** 2) * 0.95;
      g.beginPath();
      g.moveTo(cx + k * rad * 0.25, cy - half);
      g.lineTo(cx + k * rad * 0.25, cy + half);
      g.stroke();
    }
    g.beginPath();
    g.arc(cx, cy + rad * 0.35, rad * 0.08, 0, Math.PI * 2);
    g.fillStyle = '#120a08';
    g.fill();
    return { c, rad };
  };
  const rows = [barrel(38), barrel(44)];
  const dust = Array.from({ length: 50 }, () => ({ x: r() * w, y: r() * h, v: 2 + r() * 5, p: r() * 6 }));
  return {
    draw(g, _w, _h, t, tilt, dt) {
      g.drawImage(base, 0, 0, w, h);
      // bačve: zadnji red se pomiče manje, prednji više – kao da gledaš u dubinu
      const off = tilt * 1.5;
      rows.forEach(({ c, rad }, row) => {
        const y = h * (row ? 0.86 : 0.66);
        const step = rad * 2.1;
        for (let k = -1; k * step < w + step; k++) {
          const x = k * step + (row ? rad : 0) + off * (row ? 1.4 : 1);
          g.drawImage(c, x - rad - 2, y - rad - 2, rad * 2 + 4, rad * 2 + 4);
        }
      });
      // svijeća i njezino svjetlo
      const fl = 0.85 + Math.sin(t * 9) * 0.05 + Math.sin(t * 23) * 0.04;
      const lx = w * 0.82;
      const ly = h * 0.42;
      const lg = g.createRadialGradient(lx, ly, 2, lx, ly, Math.max(w, h) * 0.8);
      lg.addColorStop(0, `rgba(255,190,110,${0.45 * fl})`);
      lg.addColorStop(0.4, `rgba(255,150,80,${0.12 * fl})`);
      lg.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = lg;
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#e8dcc0';
      g.fillRect(lx - 3, ly, 6, 16);
      g.beginPath();
      g.ellipse(lx, ly - 5, 2.6 * fl, 6 * fl, 0, 0, Math.PI * 2);
      g.fillStyle = 'rgba(255,210,120,.95)';
      g.fill();
      dust.forEach((d) => {
        d.y -= d.v * dt;
        d.x += Math.sin(t + d.p) * 0.2 + tilt * 0.02;
        if (d.y < 0) {
          d.y = h;
          d.x = r() * w;
        }
        const near = Math.max(0, 1 - Math.hypot(d.x - lx, d.y - ly) / (w * 0.7));
        g.fillStyle = `rgba(255,220,170,${0.5 * near})`;
        g.fillRect(d.x, d.y, 1.3, 1.3);
      });
      const vg = g.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.2, w * 0.5, h * 0.5, Math.max(w, h));
      vg.addColorStop(0, 'rgba(0,0,0,0)');
      vg.addColorStop(1, 'rgba(0,0,0,.6)');
      g.fillStyle = vg;
      g.fillRect(0, 0, w, h);
    },
  };
}

/** Jedna prazna čaša koja visi naopako (ishodište = sredina stope u utoru stalka). */
function drawGlass(g: CanvasRenderingContext2D) {
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.beginPath();
  g.ellipse(0, 0, 26, 4.5, 0, 0, Math.PI * 2);
  g.fillStyle = 'rgba(255,255,255,.05)';
  g.fill();
  g.strokeStyle = 'rgba(255,246,236,.5)';
  g.lineWidth = 1;
  g.stroke();
  const sg = g.createLinearGradient(-2, 0, 2, 0);
  sg.addColorStop(0, 'rgba(255,250,240,.55)');
  sg.addColorStop(0.5, 'rgba(255,250,240,.12)');
  sg.addColorStop(1, 'rgba(255,250,240,.35)');
  g.fillStyle = sg;
  g.fillRect(-1.8, 4, 3.6, 60);
  const bowl = new Path2D('M-3 64C-14 66 -38 84 -38 112C-38 136 -33 152 -31 160L31 160C33 152 38 136 38 112C38 84 14 66 3 64Z');
  const fg = g.createLinearGradient(-38, 0, 38, 0);
  fg.addColorStop(0, 'rgba(255,255,255,.1)');
  fg.addColorStop(0.35, 'rgba(255,255,255,.02)');
  fg.addColorStop(0.75, 'rgba(255,255,255,.015)');
  fg.addColorStop(1, 'rgba(255,255,255,.06)');
  g.fillStyle = fg;
  g.fill(bowl);
  g.strokeStyle = 'rgba(255,244,232,.22)';
  g.stroke(bowl);
  g.strokeStyle = 'rgba(255,246,236,.68)';
  g.lineWidth = 1.4;
  g.beginPath();
  g.moveTo(-3, 64);
  g.bezierCurveTo(-14, 66, -38, 84, -38, 112);
  g.bezierCurveTo(-38, 136, -33, 152, -31, 160);
  g.stroke();
  const streak = (a: string, wd: number, pts: number[]) => {
    g.strokeStyle = a;
    g.lineWidth = wd;
    g.beginPath();
    g.moveTo(pts[0], pts[1]);
    g.bezierCurveTo(pts[2], pts[3], pts[4], pts[5], pts[6], pts[7]);
    g.stroke();
  };
  streak('rgba(255,255,255,.5)', 2.4, [-30, 98, -32, 114, -30, 134, -26, 148]);
  streak('rgba(255,255,255,.28)', 1.4, [-22, 82, -25, 88, -26, 94, -26, 100]);
  streak('rgba(255,255,255,.18)', 1.4, [31, 104, 33, 118, 32, 132, 29, 144]);
  g.beginPath();
  g.ellipse(0, 160, 31, 4.6, 0, 0, Math.PI * 2);
  g.strokeStyle = 'rgba(255,248,238,.62)';
  g.lineWidth = 1.1;
  g.stroke();
}

/** Traži: čaše na stalku iznad šanka, iza njih mutna topla svjetla lokala. */
function glasses(w: number, h: number, dpr: number, top: number): Scene {
  const r = rnd(5);
  const sprite = (sc: number) => {
    const gw = 96 * sc;
    const gh = 176 * sc;
    const [c, g] = layer(gw, gh, dpr);
    g.translate(gw / 2, 7 * sc);
    g.scale(sc, sc);
    drawGlass(g);
    return { c, gw, gh, ox: gw / 2, oy: 7 * sc, sc };
  };
  const bokehSprite = (rgb: string) => {
    const [c, g] = layer(64, 64, dpr);
    const rg = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    rg.addColorStop(0, `rgba(${rgb},1)`);
    rg.addColorStop(0.72, `rgba(${rgb},.65)`);
    rg.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = rg;
    g.fillRect(0, 0, 64, 64);
    return c;
  };
  const warm = bokehSprite('255,186,110');
  const wine = bokehSprite('139,35,67');
  const back = sprite(0.5);
  const front = sprite(0.74);
  type Glass = { x: number; y: number; sp: ReturnType<typeof sprite>; s: { a: number; v: number }; w: number; ph: number; row: number };
  const gl: Glass[] = [];
  const nb = Math.max(5, Math.round(w / 48));
  for (let i = 0; i < nb; i++) gl.push({ x: (w * (i + 0.5)) / nb, y: top + 26, sp: back, s: { a: 0, v: 0 }, w: SWAY_W * (0.9 + r() * 0.2), ph: r() * 6, row: 0 });
  const nf = Math.max(4, Math.round(w / 74));
  for (let i = 0; i < nf; i++) gl.push({ x: (w * (i + 0.5)) / nf + (i % 2 ? 8 : -8), y: top + 40, sp: front, s: { a: 0, v: 0 }, w: SWAY_W * (0.9 + r() * 0.2), ph: r() * 6, row: 1 });
  // pozadina s mutnim svjetlima lokala: nacrtana jednom, malo šira da se s nagibom može pomaknuti
  const PAD = 24;
  const [backdrop, bd] = layer(w + PAD * 2, h, dpr);
  const bgr = bd.createLinearGradient(0, 0, 0, h);
  bgr.addColorStop(0, '#0c0705');
  bgr.addColorStop(0.6, '#150b08');
  bgr.addColorStop(1, '#1e100b');
  bd.fillStyle = bgr;
  bd.fillRect(0, 0, w + PAD * 2, h);
  bd.globalCompositeOperation = 'lighter';
  for (let i = 0; i < Math.round((w * h) / 12000) + 10; i++) {
    const rad = 9 + r() * 34;
    bd.globalAlpha = 0.05 + r() * 0.1;
    bd.drawImage(r() < 0.62 ? warm : wine, r() * (w + PAD * 2) - rad, h * 0.22 + r() * h * 0.78 - rad, rad * 2, rad * 2);
  }
  bd.globalAlpha = 1;
  bd.globalCompositeOperation = 'source-over';
  const rail = (top0: number, hh: number, dark: boolean) => {
    const [c, g] = layer(w, top0 + hh, dpr);
    const y = top0;
    if (dark) {
      g.fillStyle = '#0a0604';
      g.fillRect(0, 0, w, top0 + 3);
    }
    const rg = g.createLinearGradient(0, y, 0, y + hh);
    rg.addColorStop(0, dark ? '#1d1009' : '#3e2615');
    rg.addColorStop(0.6, dark ? '#130a06' : '#2b190e');
    rg.addColorStop(1, '#0b0604');
    g.fillStyle = rg;
    g.fillRect(0, y, w, hh);
    g.strokeStyle = 'rgba(255,210,160,.06)';
    g.lineWidth = 1;
    for (let k = 0; k < 3; k++) {
      g.beginPath();
      g.moveTo(0, y + 3 + k * 4);
      g.bezierCurveTo(w * 0.3, y + 2 + k * 4, w * 0.7, y + 5 + k * 4, w, y + 3 + k * 4);
      g.stroke();
    }
    g.fillStyle = 'rgba(255,210,160,.14)';
    g.fillRect(0, y + hh - 1, w, 1);
    return c;
  };
  const railBack = rail(top + 13, 15, true);
  const railFront = rail(top + 26, 16, false);
  const [shade, sd] = layer(w, h * 0.28, dpr);
  const fl = sd.createLinearGradient(0, 0, 0, h * 0.28);
  fl.addColorStop(0, 'rgba(0,0,0,0)');
  fl.addColorStop(1, 'rgba(0,0,0,.55)');
  sd.fillStyle = fl;
  sd.fillRect(0, 0, w, h * 0.28);
  return {
    draw(g, _w, _h, t, tilt, dt) {
      // svjetla lokala se s nagibom malo pomaknu (dalji plan)
      g.drawImage(backdrop, -PAD - tilt * 0.6, 0, w + PAD * 2, h);
      // „dolje” u ravnini zaslona; čaše ga prate sporo (sway.ts), uz jedva primjetno lebdenje kad mobitel miruje
      const down = (-tilt * Math.PI) / 180;
      const row = (rw: number) => {
        for (const q of gl) {
          if (q.row !== rw) continue;
          stepSway(q.s, down + 0.012 * Math.sin(t * 0.6 + q.ph), dt, q.w);
          g.save();
          g.translate(q.x, q.y);
          g.rotate(q.s.a);
          g.globalAlpha = rw ? 1 : 0.55;
          g.drawImage(q.sp.c, -q.sp.ox, -q.sp.oy, q.sp.gw, q.sp.gh);
          // dok čaša prolazi okomicu, rub joj blago zabljesne
          const glint = Math.exp(-Math.pow((q.s.a - down) / 0.05, 2)) * Math.min(1, Math.abs(q.s.v) * 6);
          if (glint > 0.03) {
            const sc = q.sp.sc;
            g.globalCompositeOperation = 'lighter';
            const rg = g.createRadialGradient(-24 * sc, 160 * sc, 0, -24 * sc, 160 * sc, 12 * sc);
            rg.addColorStop(0, `rgba(255,250,235,${0.9 * glint})`);
            rg.addColorStop(1, 'rgba(255,250,235,0)');
            g.fillStyle = rg;
            g.fillRect(-36 * sc, 148 * sc, 24 * sc, 24 * sc);
          }
          g.restore();
        }
      };
      row(0);
      g.drawImage(railBack, 0, 0, w, top + 28);
      row(1);
      g.drawImage(railFront, 0, 0, w, top + 42);
      g.drawImage(shade, 0, h * 0.72, w, h * 0.28);
    },
  };
}

/** Pozadina iza sadržaja kartice; `colour` je boja vina (za etiketu), `top` visina statusne trake (za stalak s čašama). */
export function LiveBackground({ kind, colour = [139, 35, 67], top = 0 }: { kind: BgKind; colour?: RGB; top?: number }) {
  const host = useRef<React.ComponentRef<typeof View>>(null);
  const focused = useIsFocused();
  const tiltOn = useApp((s) => s.tiltBg);
  const col = useRef<RGB>(colour);
  const live = useRef(focused);
  useEffect(() => {
    col.current = colour;
    live.current = focused;
  });

  // nagib: bez pitanja gdje se smije; na iPhoneu tek kad je uključen u postavkama, i to na prvi dodir
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    if (tiltOn === false) {
      stopTilt();
      return;
    }
    if (!tiltNeedsPermission()) {
      startTilt();
      return;
    }
    if (tiltOn !== true) return;
    const once = () => {
      window.removeEventListener('touchend', once);
      void askTilt();
    };
    window.addEventListener('touchend', once);
    return () => window.removeEventListener('touchend', once);
  }, [tiltOn]);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const el = host.current as unknown as HTMLElement | null;
    if (!el) return;
    const cv = document.createElement('canvas');
    cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block';
    cv.setAttribute('aria-hidden', 'true');
    el.appendChild(cv);
    const g = cv.getContext('2d');
    if (!g) return;
    const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let scene: Scene | null = null;
    let w = 0;
    let h = 0;
    const size = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width < 2 || rect.height < 2) return;
      if (Math.abs(rect.width - w) < 1 && Math.abs(rect.height - h) < 1 && scene) return;
      w = rect.width;
      h = rect.height;
      // pozadine su mekane: dovoljna je manja razlučivost (čaše malo oštrije zbog tankih rubova)
      const dpr = Math.min(kind === 'case' ? 1.5 : 1, window.devicePixelRatio || 1);
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      scene = kind === 'etiketa' ? etiketa(w, h, dpr, col) : kind === 'case' ? glasses(w, h, dpr, top) : podrum(w, h, dpr);
      if (still) scene.draw(g, w, h, 6, 0, 6);
    };
    const ro = new ResizeObserver(size);
    ro.observe(el);
    size();
    if (still) return () => {
      ro.disconnect();
      cv.remove();
    };
    let id = 0;
    let last = 0;
    let drawn = 0;
    const frame = (now: number) => {
      id = requestAnimationFrame(frame);
      const dt = Math.min(0.1, last ? (now - last) / 1000 : 0.016);
      last = now;
      const tilt = readTilt(dt);
      // ~25 sličica u sekundi je dovoljno za mirnu pozadinu i štedi bateriju
      if (!scene || !live.current || document.hidden || now - drawn < 39) return;
      const step = drawn ? Math.min(0.1, (now - drawn) / 1000) : 0.016;
      drawn = now;
      scene.draw(g, w, h, now / 1000, tilt, step);
    };
    id = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(id);
      ro.disconnect();
      cv.remove();
    };
  }, [kind, top]);

  return <View ref={host} pointerEvents="none" style={StyleSheet.absoluteFill} />;
}
