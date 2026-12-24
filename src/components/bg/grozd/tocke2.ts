// Drugih deset blesavih točaka grozda (24. 12. 2026.) i popis svih trideset. Pravila su ista kao u tocke.ts: svaka točka
// traje 10 s, mijenja položaj lika i vraća što se crta uokolo; ulaz i izlaz radi predstava.ts.
import { clamp, during, FIST, FLOOR, frame, G, handA, handB, HORNS, INK, lerp, line, OPEN, POINT, pop, rnd, seg, TAU } from './lik';
import { Act, cos, FIRST, land, PI, sin, still, thumbs } from './tocke';
import { at, ball, big, bottle, box, burst, confetti, cork, dizzy, drop, fling, glass, GOLD, oval, rays, shape, star, WINE } from './stvari';

/** Prozirnost samo za ovaj dio crteža. */
const alpha = (g: G, k: number, draw: () => void) => {
  if (k <= 0.01) return;
  g.save();
  g.globalAlpha *= clamp(k);
  draw();
  g.restore();
};
const note = (g: G, x: number, y: number, r: number, s: number, c = GOLD) => at(g, x, y, r, s, () => {
  oval(g, 0, 0, 6, 4.6, c, 1.4, INK, -0.4);
  g.beginPath();
  g.moveTo(5, -1);
  g.lineTo(5, -22);
  g.quadraticCurveTo(12, -18, 13, -11);
  line(g, 2.6, c);
});
const puff = (g: G, x: number, y: number, k: number, r = 46, c = '#EFE4DC', flat = 0.42) => {
  if (k <= 0 || k >= 1) return;
  alpha(g, (1 - k) * 1.4, () => {
    for (let i = 0; i < 18; i++) {
      const a = i * 2.4;
      const d = r * (0.3 + 0.75 * Math.sqrt(k)) * Math.sqrt((i + 0.5) / 18);
      const q = Math.min(1, r / 40) * seg(k, 0, 0.16);
      oval(g, x + cos(a) * d, y + (sin(a) * d - r * 0.3) * flat - k * 14, (13 + k * 12) * q, (12 + k * 10) * q, c);
    }
  });
};

const titanik: Act = {
  id: 'titanik', hr: 'Kralj svijeta', en: 'King of the world',
  run(p, t) {
    still(p, t);
    const hit = t - 5.6;
    const sink = seg(t, 6.3, 8.7);
    const quake = hit > 0 ? sin(hit * 40) * Math.exp(-hit * 4) : 0;
    const tilt = sin(t * 1.5) * 0.035 + quake * 0.05 - 0.3 * seg(t, 5.8, 8);
    const sx = 146;
    const sy = 214 + sin(t * 1.5 + 1) * 4 + sink * 150;
    const panic = seg(t, 5.5, 5.8);
    p.sc = 0.82; p.gr = 0; p.lx = -14; p.rx = 14;
    p.x = sx + 34 * cos(tilt) + 88 * p.sc * sin(tilt); p.y = sy + 34 * sin(tilt) - 88 * p.sc * cos(tilt); p.r = tilt;
    const w = sin(t * 5) * 4;
    p.ax = lerp(-80, -34, panic); p.ay = lerp(-20 + w, -26, panic); p.ar = lerp(-1.3, 0.5, panic); p.bx = lerp(80, 34, panic); p.by = lerp(-20 - w, -26, panic); p.br = lerp(1.3, -0.5, panic); handA(p, OPEN); handB(p, OPEN);
    p.la = p.lb = 0.95 * during(t, 1, 3.6, 0.4); p.sm = lerp(1, -0.9, panic); p.mo = lerp(0.3, 0.8, panic); p.mw = 1.1; p.eye = 1 + 0.45 * panic; p.brow = -panic; p.ex = 2.6 * during(t, 4.4, 6.4, 0.4);
    // tone, ali palac ostaje gore
    const up = seg(t, 6.9, 7.6);
    thumbs(p, false, up > 0.4); p.bx = lerp(p.bx, 30, up); p.by = lerp(p.by, -112, up); p.br = lerp(p.br, PI / 2 - tilt, up); p.bs = 1 + up * 0.6;
    const sea = (g: G, k: number, c: string) => {
      g.beginPath();
      g.moveTo(-10, 330);
      for (let x = -10; x <= 310; x += 8) g.lineTo(x, 236 + k * 13 + sin(x * 0.035 + t * (1.8 + k)) * 5 + (hit > 0 ? sin(x * 0.09 - t * 12) * 7 * Math.exp(-hit * 1.6) : 0));
      g.lineTo(310, 330);
      g.fillStyle = c;
      g.fill();
    };
    const ice = t < 5.6 ? lerp(380, 300, seg(t, 3.6, 5.6)) : 300 + hit * 12;
    return {
      back: (g) => {
        const f = g.createLinearGradient(0, 0, 0, 240);
        f.addColorStop(0, 'rgba(90,40,90,.75)');
        f.addColorStop(0.65, 'rgba(240,130,90,.7)');
        f.addColorStop(1, 'rgba(255,205,120,.75)');
        g.fillStyle = f;
        g.fillRect(-10, -10, 320, 260);
        oval(g, 66, 226, 34, 34, '#FFE2A0');
        for (let i = 0; i < 3; i++) {
          const x = 330 - ((t * (22 + i * 6) + i * 130) % 400);
          const y = 46 + i * 22 + sin(t * 2 + i) * 5;
          const f2 = sin(t * 8 + i) * 6;
          shape(g, [[x - 15, y - f2], [x - 8, y - 8, x - 2, y], [x + 2, y - 8, x + 15, y - f2]], undefined, 2.6, '#FFF3E0', false);
        }
        sea(g, 0, '#7A0F33');
        // brod je boca, a led je kocka iz kante
        at(g, sx, sy, tilt, 1, () => {
          at(g, -128, 30, PI / 2, 2.05, () => bottle(g, 0, 0, 0, 1, '#2B4F39'));
          for (let i = 0; i < 3; i++) oval(g, -104 + i * 20, 12, 6, 6, '#FFE6A8', 2);
          for (let i = 0; i < 2; i++) box(g, -96 + i * 34, -48, 18, 46, 3, '#D2333B', 2.2);
          for (let i = 0; i < 6; i++) {
            const k = (t * 0.5 + i / 6) % 1;
            alpha(g, (1 - k) * 0.6 * (1 - sink), () => oval(g, -87 + (i % 2) * 34 - k * 40, -52 - k * 60, 6 + k * 13, 6 + k * 11, '#EFE4DC'));
          }
        });
      },
      front: (g) => {
        at(g, ice, 232 + sin(t * 1.4) * 4, -0.1 + quake * 0.1, 1, () => {
          box(g, -44, -58, 92, 96, 12, 'rgba(206,234,246,.94)', 2.6);
          box(g, -32, -46, 68, 72, 8, 'rgba(255,255,255,.35)');
          shape(g, [[-30, -34], [-24, -44, -8, -46]], undefined, 4, '#fff', false);
        });
        burst(g, 252, 214, hit, 70, '#FFE08A', 16);
        sea(g, 1, 'rgba(142,20,64,.97)');
        sea(g, 2.4, '#5E0E2C');
        for (let i = 0; i < 10; i++) {
          const k = (t * 1.1 + rnd(i)) % 1;
          alpha(g, during(t, 6.6, 9.8, 0.6) * sin(k * PI), () => oval(g, p.x - 40 + rnd(i + 6) * 80, 262 - k * 34, 3 + rnd(i) * 5, 3 + rnd(i) * 5, 'rgba(255,220,228,.3)', 1.5, '#FFD5DE'));
        }
      },
    };
  },
};

const opera: Act = {
  id: 'opera', hr: 'Operna diva', en: 'Opera diva',
  run(p, t) {
    still(p, t);
    const n1 = during(t, 1.1, 2.2, 0.3);
    const n2 = during(t, 2.5, 3.8, 0.3);
    const high = during(t, 4.2, 7.1, 0.5);
    const sing = Math.max(n1, n2, high);
    const oops = seg(t, 7.2, 7.6);
    const shiver = sin(t * 52) * high;
    p.y = 176 - high * 8 + n1 * 4; p.x = 150 + shiver * 1.2; p.sy = 1 + high * 0.1 - n1 * 0.04; p.sx = 1 + n1 * 0.05 - high * 0.04; p.r = -0.1 * n1 + 0.1 * n2;
    p.mo = 0.1 + n1 * 0.55 + n2 * 0.7 + high * 1.05; p.mw = 1 - n1 * 0.35 + high * 0.15; p.sm = 0.5 - sing * 0.4; p.la = p.lb = 0.95 * Math.max(n1, n2) + high * 0.6; p.brow = -0.9 * sing;
    p.ax = lerp(-54, -26, Math.max(n1, high)); p.ay = lerp(20, 34, sing); p.ar = lerp(-2, 0.8, sing); p.bx = 58 + n2 * 18 + high * 18; p.by = 18 - n2 * 40 - high * 62 + shiver * 2; p.br = 0.6 + high * 0.3; handA(p, OPEN); handB(p, OPEN);
    // staklo puca, a na kraju i zaslon
    p.ax = lerp(p.ax, -13, oops); p.ay = lerp(p.ay, 20, oops); p.ar = lerp(p.ar, 0.9, oops); p.bx = lerp(p.bx, 13, oops); p.by = lerp(p.by, 20, oops); p.br = lerp(p.br, -0.9, oops);
    p.eye = 1 + oops * 0.45; p.sm = lerp(p.sm, -0.3, oops); p.mo = lerp(p.mo, 0.05, oops); p.ex = sin(t * 5) * 2.4 * oops; p.red = 0.7 + oops * 0.5;
    const glasses: [number, number, number][] = [[34, 1.25, 5.1], [262, 1.35, 5.6], [66, 1, 6], [234, 1, 6.3]];
    const crack = seg(t, 6.75, 7.05);
    return {
      back: (g) => {
        alpha(g, 0.85, () => {
          shape(g, [[-10, -10], [70, -10], [60, 60, 34, 130, 20, 210], [16, 250, 14, 270, 14, 280], [-10, 280]], '#7A1226', 2);
          shape(g, [[310, -10], [230, -10], [240, 60, 266, 130, 280, 210], [284, 250, 286, 270, 286, 280], [310, 280]], '#7A1226', 2);
          g.beginPath();
          for (const [a, b] of [[8, 4], [32, 14], [292, 296], [268, 286]]) {
            g.moveTo(a, -10);
            g.quadraticCurveTo(a, 130, b, 270);
          }
          line(g, 2, 'rgba(40,4,14,.5)');
        });
        glasses.forEach(([x, s, a], i) => {
          const k = t - a;
          if (k < 0) glass(g, x + sin(t * 60 + i) * 2.4 * high, FLOOR - 16 * s, sin(t * 44 + i) * 0.07 * high, s, 0.6);
          else if (k < 1.4) {
            burst(g, x, FLOOR - 46 * s, k, 44, '#fff', 12);
            for (let j = 0; j < 9; j++) {
              const [a1, b1] = fling(x, FLOOR - 40 * s, (rnd(i * 9 + j) - 0.5) * 260, -120 - rnd(j + i) * 190, k);
              if (b1 > FLOOR + 14) continue;
              if (j % 3 === 0) drop(g, a1, b1, 3.4, WINE);
              else at(g, a1, b1, k * 9 + j, 1, () => shape(g, [[-5, 4], [0, -7], [6, 3]], 'rgba(255,255,255,.75)', 1, '#fff'));
            }
          }
        });
      },
      behind: (g) => alpha(g, seg(t, 0.4, 0.9), () => {
        for (const s of [-1, 1]) for (let i = 0; i < 4; i++) oval(g, s * (47 + i * 2 + sin(t * 3 + i) * 2), -14 + i * 17, 10 - i, 11 - i, '#EFC468', 2);
      }),
      body: (g) => at(g, 0, land(t, 0.45), shiver * 0.02, 1, () => {
        for (const s of [-1, 1]) shape(g, [[s * 28, -54], [s * 44, -58, s * 54, -72, s * 50, -92], [s * 66, -74, s * 60, -46, s * 32, -40]], '#FFF3E0', 2.2);
        shape(g, [[-36, -34], [-36, -80, 36, -80, 36, -34], [14, -43, -14, -43, -36, -34]], '#B9BECB', 2.4);
        shape(g, [[-37, -32], [-16, -44, 16, -44, 37, -32], [36, -41], [16, -53, -16, -53, -36, -41]], GOLD, 1.8);
      }),
      front: (g) => {
        for (let i = 0; i < 7; i++) {
          const k = (t * 0.8 + i / 7) % 1;
          alpha(g, sin(k * PI) * sing, () => note(g, p.x + 30 + k * 96, p.y - 6 - k * (50 + high * 70) + sin(k * 8 + i) * 10, sin(k * 7) * 0.4, 0.9 + high * 0.5, i % 2 ? '#FFD75E' : '#F7B7CB'));
        }
        if (high > 0.05) for (let i = 0; i < 3; i++) {
          const k = (t * 1.6 + i / 3) % 1;
          alpha(g, (1 - k) * high * 0.7, () => oval(g, p.x, p.y + 20, 26 + k * 130, 22 + k * 110, undefined, 3, '#FFE9A8'));
        }
        if (crack > 0) alpha(g, 1 - seg(t, 8.8, 9.6), () => {
          g.lineCap = g.lineJoin = 'round';
          g.beginPath();
          for (let i = 0; i < 11; i++) {
            const a = (i * TAU) / 11 + rnd(i) * 0.4;
            const r = (90 + rnd(i + 3) * 130) * crack;
            g.moveTo(196, 88);
            g.lineTo(196 + cos(a + 0.1) * r * 0.45, 88 + sin(a + 0.1) * r * 0.45);
            g.lineTo(196 + cos(a - 0.06) * r, 88 + sin(a - 0.06) * r);
          }
          for (const r of [26, 58]) for (let i = 0; i <= 11; i++) {
            const a = (i * TAU) / 11;
            const q = r * (0.85 + rnd(i % 11) * 0.3) * crack;
            if (i) g.lineTo(196 + cos(a) * q, 88 + sin(a) * q);
            else g.moveTo(196 + cos(a) * q, 88 + sin(a) * q);
          }
          line(g, 3.6, 'rgba(20,8,14,.55)');
          line(g, 1.8, '#fff');
        });
      },
    };
  },
};

const ninja: Act = {
  id: 'ninja', hr: 'Ninja protiv čepova', en: 'Ninja vs corks',
  run(p, t) {
    still(p, t);
    const cuts = [1.9, 2.8, 3.6, 4.2, 4.6, 5, 5.35];
    // zamah: ruka preleti s jedne strane na drugu
    let side = 0;
    cuts.forEach((c, i) => (side = lerp(side, i % 2 ? 0 : 1, seg(t, c - 0.13, c + 0.07))));
    const guard = seg(t, 0.8, 1.3) * (1 - seg(t, 5.9, 6.3));
    const cool = seg(t, 6, 6.4) * (1 - seg(t, 7.5, 7.7));
    const see = seg(t, 7.6, 7.9);
    p.lx = -20 - guard * 12; p.rx = 20 + guard * 12; p.y += guard * 12; p.r = (side - 0.5) * 0.26 * guard; p.x = 140 + (side - 0.5) * 26 * guard;
    p.bx = lerp(58, lerp(76, 12, side), guard); p.by = lerp(24, lerp(-46, 40, side), guard); p.br = lerp(2.4, lerp(0.5, -0.4, side), guard); handB(p, FIST);
    p.ax = lerp(-58, -48, guard); p.ay = lerp(24, -10, guard); p.ar = lerp(-2.4, -0.2, guard); handA(p, guard > 0.5 ? [0, 1, 1, 0, 0] : OPEN);
    p.brow = guard * 0.9; p.la = p.lb = 0.4 * guard + 0.95 * cool; p.sm = 0.6; p.mo = 0.06 + 0.5 * during(t, 4, 5.6, 0.2); p.ex = (side - 0.5) * 4 * guard;
    // spremi mač i ne gleda što je iza njega
    p.bx = lerp(p.bx, 62, cool); p.by = lerp(p.by, 12, cool); p.ax = lerp(p.ax, -46, cool); p.ay = lerp(p.ay, 14, cool);
    p.ex = lerp(p.ex, 3, see); p.eye = 1 + 0.45 * during(t, 7.6, 9.4, 0.3); p.sm = lerp(p.sm, -0.8, see); p.mo = lerp(p.mo, 0.5, see); p.brow = lerp(p.brow, -1, see); p.ay = lerp(p.ay, -22, see); p.by = lerp(p.by, -22, see); p.ax = lerp(p.ax, -40, see); p.bx = lerp(p.bx, 40, see); if (t > 7.6) { handB(p, OPEN); handA(p, OPEN); p.ar = -0.2; p.br = lerp(p.br, 0.2, see); }
    const slide = seg(t, 7, 7.9);
    const fall = clamp((t - 7.9) / 0.6);
    const X = 254;
    return {
      back: (g) => {
        oval(g, 62, 62, 34, 34, 'rgba(255,238,200,.85)');
        // velika boca koju je usput prerezao
        const half = (top: boolean) => {
          g.save();
          g.beginPath();
          const s = top ? -300 : 300;
          g.moveTo(X - 80, 178);
          g.lineTo(X + 80, 142);
          g.lineTo(X + 80, 142 + s);
          g.lineTo(X - 80, 178 + s);
          g.clip();
          bottle(g, X, FLOOR + 6, 0, 1.6);
          g.restore();
        };
        half(false);
        const spout = seg(t, 7.8, 8.1) * (1 - seg(t, 9.2, 9.7));
        for (let i = 0; i < 26; i++) {
          const k = (t * 1.3 + rnd(i)) % 1;
          alpha(g, spout * clamp((1 - k) * 3), () => drop(g, X + (rnd(i + 3) - 0.5) * 100 * k, 158 - sin(k * PI * 0.9) * (70 + rnd(i + 8) * 50), 3 + rnd(i) * 3, WINE));
        }
        g.save();
        g.translate(slide * 40 + fall * 40, -slide * 9 + fall * fall * 190);
        g.translate(X, 150);
        g.rotate(fall * 1.1);
        g.translate(-X, -150);
        half(true);
        g.restore();
      },
      body: (g) => alpha(g, seg(t, 0.4, 0.8), () => {
        const f = sin(t * 7) * 5;
        shape(g, [[34, -32], [52, -38 + f, 62, -26 + f, 78, -32 - f], [74, -20, 58, -16, 36, -24]], '#D2333B', 2);
        shape(g, [[-38, -40], [-14, -49, 14, -49, 38, -40], [39, -28], [14, -37, -14, -37, -39, -28]], '#D2333B', 2);
        oval(g, 0, -42, 5.5, 5.5, '#FFF3E0', 1.4);
      }),
      held: (g) => alpha(g, seg(t, 0.7, 1.1) * (1 - seg(t, 7.5, 7.8)), () => at(g, p.bx, p.by, lerp(lerp(0.9, -1.5, side), 2.6, cool), 1, () => {
        shape(g, [[-3, -12], [-4, -50, 0, -84, 10, -98], [8, -80, 5, -46, 3, -12]], '#E8EDF6', 1.8);
        box(g, -9, -14, 18, 5, 2, GOLD, 1.4);
        box(g, -3.4, -10, 6.8, 26, 3, '#2A1A1E', 1.4);
      })),
      front: (g) => {
        cuts.forEach((c, i) => {
          const dir = i % 2 ? 1 : -1;
          const cx = p.x - dir * 58;
          const cy = 108 + rnd(i) * 50;
          const k = t - c;
          if (k < 0 && k > -0.8) {
            const q = 1 + k / 0.8;
            cork(g, lerp(150 - dir * 190, cx, q), lerp(40, cy, q) - sin(q * PI) * 30, t * 8, 1.25);
          } else if (k >= 0 && k < 1.2) {
            for (const h of [-1, 1]) {
              const [x, y] = fling(cx, cy, h * 90 - dir * 60, -160 - h * 40, k);
              if (y < 330) at(g, x, y, k * 7 * h, 1.25, () => {
                shape(g, h < 0 ? [[-9, -13], [9, -13], [9, -3], [-9, 4]] : [[-9, 6], [9, -1], [9, 13], [-9, 13]], '#C99A62', 1.8);
              });
            }
            alpha(g, 1 - k * 3.2, () => shape(g, [[cx - 62, cy + dir * 34], [cx - 10, cy - 14 * dir, cx + 62, cy - dir * 34], [cx + 8, cy + 8 * dir, cx - 62, cy + dir * 34]], '#fff'));
          }
        });
      },
    };
  },
};

const mag: Act = {
  id: 'mag', hr: 'Mađioničar', en: 'Magician',
  run(p, t) {
    still(p, t);
    const off = seg(t, 1, 1.6) * (1 - seg(t, 8.4, 9));
    const pull = during(t, 2.4, 5.2, 0.3);
    const yank = (t * 1.5) % 1;
    const y2 = yank < 0.7 ? seg(yank, 0, 0.7) : 1 - seg(yank, 0.7, 1);
    p.ax = lerp(-58, -56, off); p.ay = lerp(24, 26, off); p.ar = lerp(-2.4, -1.4, off); handA(p, off > 0.3 ? FIST : OPEN);
    const lift = during(t, 0.8, 1.7, 0.35) + during(t, 8.3, 9.2, 0.35);
    p.ax = lerp(p.ax, -34, lift); p.ay = lerp(p.ay, -58, lift);
    // štapić, pa beskrajni rupčići, pa krivi zamah
    const tap = during(t, 1.7, 2.4, 0.25);
    const cast = during(t, 5.4, 6.4, 0.3);
    p.bx = 58; p.by = 14; p.br = 0.7; handB(p, FIST);
    p.bx = lerp(p.bx, 4, tap); p.by = lerp(p.by, -6 + sin(t * 18) * 6 * tap, tap);
    p.bx = lerp(p.bx, lerp(-28, 62, y2), pull); p.by = lerp(p.by, lerp(0, -46, y2), pull);
    p.bx = lerp(p.bx, 34, cast); p.by = lerp(p.by, -70 + sin(t * 11) * 8, cast);
    p.r = 0.12 * pull * (y2 - 0.5) + 0.05 * sin(t * 11) * cast; p.sm = 0.9; p.mo = 0.25 + pull * 0.25; p.brow = 0.6 * cast; p.ex = -2 * Math.max(tap, pull * (1 - y2)); p.eye = 1 + pull * 0.15;
    // pogriješio je: sad je grožđica
    const small = seg(t, 6.25, 6.5) * (1 - seg(t, 8, 8.25));
    p.sc = lerp(1, 0.5, small); p.y = lerp(p.y, FLOOR - 45, small);
    p.eye = lerp(p.eye, 1.3, small); p.sm = lerp(p.sm, -0.8, small); p.mo = lerp(p.mo, 0.3, small); p.ex = lerp(p.ex, sin(t * 6) * 3, small); p.brow = lerp(p.brow, -1, small);
    if (t > 8.3) { p.mo = 0.5; p.by = lerp(p.by, -40, seg(t, 8.4, 8.9)); p.bx = lerp(p.bx, 64, seg(t, 8.4, 8.9)); }
    const len = Math.min(9, Math.max(0, (t - 2.5) * 3.6));
    const drift = seg(t, 5.2, 6.2);
    const hat = (g: G) => {
      shape(g, [[-25, 0], [-29, -46], [-10, -42, 10, -42, 29, -46], [25, 0]], '#17131A', 2.4, '#000');
      shape(g, [[-26, -5], [-10, -1, 10, -1, 26, -5], [27, -14], [10, -10, -10, -10, -27, -14]], '#D2333B', 1.2);
      oval(g, 0, 0, 42, 7, '#17131A', 2.2, '#000');
    };
    return {
      back: (g) => alpha(g, 0.7, () => rays(g, 150, 150, t * 0.2, 10, 'rgba(150,110,220,.2)')),
      behind: (g) => alpha(g, seg(t, 0.3, 0.8), () => {
        const f = sin(t * 4) * 5;
        shape(g, [[-26, -36], [-58, -4, -66 + f, 46, -60 + f, 78], [-30, 68, -12, 80, 0, 72], [12, 80, 30, 68, 60 + f, 78], [66 + f, 46, 58, -4, 26, -36]], '#3C2A78', 2.4);
      }),
      body: (g) => {
        if (small > 0.01) alpha(g, small, () => {
          // naborana grožđica preko bobica; lice proviruje
          shape(g, [[0, -50], [34, -56, 52, -28, 46, 0], [48, 34, 24, 62, 0, 60], [-26, 62, -48, 34, -46, 0], [-52, -28, -34, -56, 0, -50]], '#4A2A22', 3);
          g.beginPath();
          for (const [a, b, c, d, e, f] of [[-34, -34, -20, -44, -4, -38], [8, -42, 24, -44, 34, -32], [-38, 18, -28, 30, -32, 44], [36, 16, 26, 30, 32, 42], [-14, 40, 0, 48, 16, 40], [-10, 52, 2, 56, 12, 52]]) {
            g.moveTo(a, b);
            g.quadraticCurveTo(c, d, e, f);
          }
          line(g, 3, '#2A130E');
          for (const s of [-1, 1]) {
            oval(g, s * 13.5, -13, 14, 16, '#fff', 2.4);
            oval(g, s * 13.5 + p.ex * 1.6, -12, 5, 6, INK);
          }
          g.beginPath();
          g.moveTo(-13, 24);
          g.quadraticCurveTo(-4, 14, 0, 20);
          g.quadraticCurveTo(5, 25, 13, 18);
          line(g, 3.4, '#17080A');
        });
        if (off < 0.98 || lift > 0) alpha(g, 1 - small, () => {
          if (off < 0.5) at(g, lerp(0, p.ax, off * 2) * (off > 0 ? 1 : 0), lerp(-44 + land(t, 0.1), p.ay - 14, off * 2), off * 1.2, 1, () => hat(g));
        });
      },
      held: (g) => {
        // šešir naopako u ruci
        if (off >= 0.5) alpha(g, 1 - small, () => at(g, p.ax - 4, p.ay - 22, lerp(PI * 0.6, PI, clamp(off * 2 - 1)), 1, () => {
          hat(g);
          oval(g, 0, 0, 25, 4.4, '#000');
        }));
        if (pull < 0.5 && t < 8) alpha(g, seg(t, 1.2, 1.7) * (1 - small) * (1 - pull * 2), () => at(g, p.bx, p.by, lerp(0.5, -0.9, tap) - cast * 0.6, 1, () => {
          box(g, -2.6, -44, 5.2, 52, 2, '#17131A', 1.6, '#000');
          box(g, -2.8, -45, 5.6, 10, 2, '#fff', 1.4);
        }));
      },
      front: (g) => {
        // rupčići: niz iz šešira do ruke i dalje u luku
        if (len > 0 && drift < 1) alpha(g, 1 - drift, () => {
          const [hx, hy] = [p.x - 60, p.y + 4];
          const [rx, ry] = [p.x + p.bx, p.y + p.by];
          for (let i = 0; i < Math.floor(len) + 1; i++) {
            const u = i + (len % 1);
            const near = clamp(u / 2.4);
            const x = u < 2.4 ? lerp(hx, rx, near) : rx + (u - 2.4) * 15 + sin(t * 4 + u) * 4;
            const y = u < 2.4 ? lerp(hy, ry, near) - sin(near * PI) * 14 : Math.min(FLOOR - 4, ry + Math.pow(u - 2.4, 1.6) * 13 + sin(t * 5 + u) * 4);
            at(g, x, y, sin(t * 3 + i) * 0.4 + i, i ? 1 : clamp(len % 1 + (len > 1 ? 0.2 : 0)), () => shape(g, [[-13, -9], [0, -14, 12, -10], [15, 2, 12, 11], [0, 7, -12, 12], [-9, 0, -13, -9]], ['#FFD23F', '#F25F5C', '#70C1B3', '#C08CF0', '#FF9F6B'][(i + 50 - Math.floor(len)) % 5], 1.8));
          }
        });
        for (let i = 0; i < 9; i++) {
          const k = (t * 1.5 + i / 9) % 1;
          alpha(g, sin(k * PI) * Math.max(cast, during(t, 8.3, 9.7, 0.3)), () => star(g, p.x + 40 + cos(i * 2.4) * (16 + k * 60), p.y - 96 + sin(i * 2.4) * (14 + k * 50), 8 * (1 - k * 0.5), t * 3 + i, i % 2 ? '#FFD75E' : '#C9B2FF', 4, 0.3, 0.8));
        }
        puff(g, 150, 180, (t - 6.15) / 1.1, 62, '#D9CDF5', 1);
        puff(g, 150, 190, (t - 7.9) / 1.1, 62, '#D9CDF5', 1);
      },
    };
  },
};

const joga: Act = {
  id: 'joga', hr: 'Joga i muha', en: 'Yoga and the fly',
  run(p, t) {
    still(p, t);
    const tree = seg(t, 0.8, 1.7) * (1 - seg(t, 6.9, 7.05)) + seg(t, 8.6, 9.1);
    const lev = seg(t, 2.4, 4) * (1 - Math.pow(clamp((t - 6.9) / 0.32), 2));
    const land2 = during(t, 4.9, 6.75, 0.3);
    const slap = during(t, 6.6, 6.95, 0.12);
    const down = seg(t, 7.0, 7.22) * (1 - seg(t, 8.1, 8.6));
    const breath = sin(t * 2.2);
    p.gr = 1 - clamp(lev * 6); p.y = 178 - lev * 62 + breath * 3 * lev + down * 52; p.x = 150;
    p.lx = -4; p.rx = lerp(20, 2, tree); p.lx = lerp(-20, -4, tree); p.rl = tree * 34; p.sy = 1 + breath * 0.025;
    p.ax = lerp(-58, -7, tree); p.ay = lerp(24, -88, tree); p.ar = lerp(-2.4, 0.16, tree); p.bx = lerp(58, 7, tree); p.by = lerp(24, -88, tree); p.br = lerp(2.4, -0.16, tree); handA(p, OPEN); handB(p, OPEN);
    p.la = p.lb = 0.95 * (1 - land2) * (1 - down) * seg(t, 0.8, 1.4); p.sm = lerp(0.6, -0.5, Math.max(land2, down)); p.mo = 0.04 + down * 0.5; p.mw = 0.8; p.eye = 1 + land2 * 0.3;
    p.lb = lerp(p.lb, 0.25, land2); p.brow = land2 * 0.9 * (1 - down); p.ey = 2.6 * land2; p.r = sin(t * 30) * 0.03 * seg(t, 5.8, 6.6) * (1 - seg(t, 6.6, 6.9));
    // pljesne muhu – po vlastitom nosu
    p.bx = lerp(p.bx, 2, slap); p.by = lerp(p.by, 2, slap);
    p.r += down * 1.3; p.ax = lerp(p.ax, -64, down); p.bx = lerp(p.bx, 64, down); p.ay = lerp(p.ay, -10, down); p.by = lerp(p.by, -10, down); p.gr *= 1 - down; p.ll = down * 20; p.rl = Math.max(p.rl, down * 20); p.diz = down;
    const a = t * 2.3;
    const seat = seg(t, 4.5, 5) * (1 - seg(t, 6.55, 6.65));
    const fx = lerp(150 + cos(a) * 96, p.x, seat);
    const fy = lerp(96 + sin(a * 1.7) * 44, p.y + 1, seat);
    return {
      back: (g) => {
        alpha(g, Math.max(lev, 0.35) * tree, () => {
          rays(g, p.x, p.y - 10, t * 0.15, 16, 'rgba(255,214,140,.16)');
          for (let i = 0; i < 3; i++) oval(g, p.x, p.y - 8, 82 + i * 20 + breath * 5, 82 + i * 20 + breath * 5, undefined, 2.4 - i * 0.6, 'rgba(255,226,160,.55)');
        });
        oval(g, 150, FLOOR + 8, 78, 10, '#5D7FA8', 2);
        for (const x of [36, 58, 242, 264]) {
          const h = x === 36 || x === 264 ? 40 : 26;
          box(g, x - 7, FLOOR + 8 - h, 14, h, 2, '#FFF3E0', 1.6);
          drop(g, x + sin(t * 9 + x) * 1.2, FLOOR + 2 - h, 5, '#F9A03F');
          drop(g, x + sin(t * 9 + x) * 1.2, FLOOR + 3 - h, 2.8, '#FFE9A8');
        }
      },
      body: (g) => alpha(g, seg(t, 0.4, 0.8), () => {
        shape(g, [[-39, -38], [-14, -48, 14, -48, 39, -38], [40, -28], [14, -38, -14, -38, -40, -28]], '#70C1B3', 2);
      }),
      front: (g) => {
        at(g, fx, fy, sin(t * 5) * 0.2 * (1 - seat), 1.25, () => {
          const f = Math.abs(sin(t * 60)) * (1 - seat * 0.8);
          oval(g, -4, -6, 3, 6 * f + 1.4, 'rgba(255,255,255,.85)', 0.8, INK, -0.6);
          oval(g, 4, -6, 3, 6 * f + 1.4, 'rgba(255,255,255,.85)', 0.8, INK, 0.6);
          oval(g, 0, 0, 6, 4.4, '#23202A', 1);
          oval(g, -5.6, -1, 2.3, 2.3, '#D2333B');
          oval(g, 5.6, -1, 2.3, 2.3, '#D2333B');
        });
        burst(g, p.x, 126, t - 6.72, 56, '#FFE08A');
        puff(g, 150, FLOOR - 4, (t - 7.18) / 0.9, 52);
        dizzy(g, p.x + 40 * down, p.y - 50 + down * 20, t, down);
      },
    };
  },
};

const kauboj: Act = {
  id: 'kauboj', hr: 'Rodeo na boci', en: 'Bottle rodeo',
  run(p, t) {
    still(p, t);
    const ride = seg(t, 0.7, 1.2);
    const wild = seg(t, 3.4, 4.8);
    const off = t - 6;
    const buck = t < 3.4 ? t * 7 : 23.8 + (t - 3.4) * 7 + (t - 3.4) ** 2 * 1.1;
    const s = sin(buck);
    const amp = lerp(9, 22, wild);
    const bx = 150 + sin(t * 1.3) * 20 + (off > 0 ? off * off * 150 + off * 60 : 0);
    const by = FLOOR - 34 - Math.max(0, s) * amp;
    const br = cos(buck) * lerp(0.12, 0.34, wild);
    const down = seg(t, 7.15, 7.35);
    p.sc = 0.78; p.gr = 1 - ride; p.lx = lerp(-20, -34, ride); p.rx = lerp(20, 34, ride); p.ll = p.rl = ride * 14;
    p.x = lerp(150, bx + br * 50, ride); p.y = lerp(FLOOR - 70, by - 60, ride); p.r = br * 0.8 * ride;
    if (off > 0) {
      const k = Math.min(off, 1.25);
      const x0 = 150 + sin(7.8) * 20;
      p.x = lerp(x0, 132, clamp(k / 1.25)); p.y = lerp(176, FLOOR - 50, clamp(k / 1.25)) - sin(clamp(k / 1.25) * PI) * 104; p.r = -TAU * seg(k, 0, 1.25); p.ll = p.rl = lerp(14, 40, down); p.lx = -36; p.rx = 36;
    }
    p.ax = lerp(-58, -16, ride); p.ay = lerp(24, 44, ride); p.ar = -2.6; handA(p, FIST);
    const la = t * 9;
    p.bx = lerp(58, 46 + cos(la) * 7, ride); p.by = lerp(24, -58 + sin(la) * 5, ride); p.br = 0.4; handB(p, FIST);
    p.mo = 0.4 + wild * 0.5; p.sm = lerp(1, 0.1, wild); p.eye = 1 + wild * 0.4; p.brow = -wild * 0.6;
    const sit = seg(t, 7.2, 7.6);
    p.ax = lerp(p.ax, -54, sit); p.ay = lerp(p.ay, 34, sit); p.bx = lerp(p.bx, 56, sit); p.by = lerp(p.by, 34, sit); p.diz = during(t, 7.2, 8.4, 0.2); p.eye = lerp(p.eye, 1, sit); p.sm = lerp(p.sm, 1, seg(t, 8.2, 8.5)); p.mo = lerp(p.mo, 0.3, sit); p.brow = lerp(p.brow, 0, sit); if (off > 0) handB(p, OPEN);
    const tip = seg(t, 8.6, 8.9);
    p.bx = lerp(p.bx, 40, tip); p.by = lerp(p.by, -42, tip); p.br = lerp(p.br, -0.6, tip); if (tip > 0.4) handB(p, POINT); p.lb = during(t, 9, 9.5, 0.12);
    // šešir ostane u zraku pa padne natrag na glavu
    const hatY = off < 0 ? land(t, 0.3) - Math.max(0, -s) * 7 * ride : 0;
    const brim = (g: G) => {
      shape(g, [[-25, -2], [-30, -40, -14, -46, 0, -36], [14, -46, 30, -40, 25, -2]], '#9A6B3C', 2.4);
      shape(g, [[-26, -4], [-10, 1, 10, 1, 26, -4], [26, -12], [10, -7, -10, -7, -26, -12]], '#D2333B', 1.2);
      shape(g, [[-52, -10], [-40, 2, -22, 5, 0, 5], [22, 5, 40, 2, 52, -10], [40, 14, 20, 14, 0, 14], [-20, 14, -40, 14, -52, -10]], '#9A6B3C', 2.4);
    };
    const back = clamp((t - 7.55) / 0.55);
    const flying = off > 0 && back < 1;
    return {
      back: (g) => {
        // pustinja, sunce i kaktus
        oval(g, 236, 70, 26, 26, '#FFC25E');
        g.fillStyle = 'rgba(214,150,86,.55)';
        g.fillRect(-10, FLOOR, 320, 50);
        at(g, 38, FLOOR + 4, 0, 1, () => {
          box(g, -9, -76, 18, 78, 9, '#5E8A3E', 2.2);
          shape(g, [[-9, -34], [-30, -34, -28, -40, -28, -56], [-20, -56], [-20, -44, -20, -42, -9, -44]], '#5E8A3E', 2.2);
          shape(g, [[9, -24], [30, -24, 28, -34, 28, -48], [20, -48], [20, -36, 20, -34, 9, -34]], '#5E8A3E', 2.2);
        });
        if (bx < 460) {
          at(g, bx, by, PI / 2 + br, 1, () => bottle(g, 0, 62, 0, 1.25, '#5A2E1E'));
          for (let i = 0; i < 6; i++) puff(g, bx - 60 - i * 8, FLOOR + 2, (t * 1.8 + i / 6) % 1, 8 + wild * 8, 'rgba(230,190,140,.5)');
        }
      },
      body: (g) => {
        alpha(g, ride, () => shape(g, [[-22, 24], [0, 34, 22, 24], [14, 40, 0, 50], [-14, 40, -22, 24]], '#D2333B', 2));
        if (!flying) at(g, 0, -46 + hatY + (back >= 1 ? -Math.abs(sin(clamp((t - 8.1) / 0.3) * PI)) * 6 - tip * 4 : 0), tip * -0.1, 1, () => brim(g));
      },
      front: (g) => {
        // laso
        alpha(g, ride * (1 - clamp(off * 3)), () => {
          const [hx, hy] = [p.x + p.bx * p.sc, p.y + p.by * p.sc];
          g.beginPath();
          g.moveTo(hx, hy);
          g.quadraticCurveTo(hx + cos(la) * 12, hy - 20, 150 + cos(la) * 48, 54 + sin(la) * 11);
          line(g, 3, '#E8CFA0');
          oval(g, 150, 54, 48, 11, undefined, 3, '#E8CFA0', sin(la) * 0.08);
        });
        if (flying) {
          const x = lerp(150, p.x, seg(t, 6, 8));
          const top = 34;
          const y0 = 100;
          const y = back > 0 ? lerp(top, p.y - 46 * p.sc, back * back) : lerp(y0, top, seg(t, 6, 6.6)) + sin(t * 4) * 3;
          at(g, x, y, sin(t * 5) * 0.4 * (1 - back), p.sc, () => brim(g));
        }
        puff(g, p.x, FLOOR, (t - 7.22) / 0.9, 48, 'rgba(236,204,160,.8)');
        dizzy(g, p.x, p.y - 56, t, p.diz * (1 - back));
      },
    };
  },
};

const astronaut: Act = {
  id: 'astronaut', hr: 'Prvi grozd na Mjesecu', en: 'First grape on the Moon',
  run(p, t) {
    still(p, t);
    const hop = (a: number, d = 1.3) => sin(clamp((t - a) / d) * PI);
    const h = Math.max(hop(0.8), hop(2.1));
    const plant = seg(t, 3.5, 4.1);
    const sneeze = during(t, 5.55, 5.85, 0.1);
    const pre = during(t, 4.8, 5.6, 0.25);
    p.sc = 0.86; p.x = 90 + 34 * seg(t, 0.8, 2.1) + 26 * seg(t, 2.1, 3.4); p.y = FLOOR - 78 - h * 74; p.r = sin(t * 2) * 0.1 * h; p.gr = 1 - clamp(h * 4);
    p.ax = -56 - h * 8; p.ay = 16 - h * 40; p.ar = -0.8; p.bx = 56 + h * 8; p.by = 16 - h * 40; p.br = 0.8; handA(p, OPEN); handB(p, OPEN);
    p.bx = lerp(p.bx, 60, plant); p.by = lerp(p.by, 8 - during(t, 3.5, 4.2, 0.3) * 30, plant); if (t > 3.2) handB(p, FIST);
    p.mo = 0.3 + h * 0.3 + pre * 0.6 + sneeze * 0.2; p.la = p.lb = Math.max(pre * 0.6, sneeze * 0.98); p.brow = -pre; p.r += -0.14 * pre + 0.3 * sneeze; p.sm = 1 - pre * 0.8;
    // kihnuo je u kacigu; spašava ga brisač
    const goo = seg(t, 5.6, 5.72);
    const wipe = seg(t, 6.7, 8.1);
    const w = clamp((t - 6.7) / 1.4);
    const ang = -1.25 * cos(w * PI * 3);
    const clean = seg(t, 6.75, 8);
    p.sm = lerp(p.sm, 1, wipe); p.mw = 1 + 0.1 * wipe;
    thumbs(p, t > 8, false); p.ay = lerp(p.ay, -14, seg(t, 8.1, 8.5)); p.as = 1 + 0.6 * pop(t, 8.1, 0.5); p.lb = Math.max(p.lb, during(t, 8.7, 9.3, 0.12));
    const R = 58;
    const hx = p.x + 62 * p.sc;
    return {
      back: (g) => {
        g.fillStyle = 'rgba(10,8,30,.85)';
        g.fillRect(-10, -10, 320, 320);
        for (let i = 0; i < 34; i++) alpha(g, 0.4 + 0.6 * Math.abs(sin(t * (1 + rnd(i)) + i)), () => oval(g, rnd(i) * 300, rnd(i + 40) * 210, 1 + rnd(i + 9) * 1.2, 1 + rnd(i + 9) * 1.2, '#fff'));
        // na nebu, umjesto Zemlje, visi čaša vina
        at(g, 238, 78, 0.35 + sin(t * 0.7) * 0.1, 1.15, () => glass(g, 0, 14, 0, 1, 0.65));
        shape(g, [[-10, 330], [-10, FLOOR - 2], [70, FLOOR - 16, 230, FLOOR - 16, 310, FLOOR - 2], [310, 330]], '#B8B2C4', 2);
        for (const [x, y, r] of [[40, 282, 20], [250, 286, 26], [150, 292, 14], [200, 272, 8]]) oval(g, x, y, r, r * 0.34, '#958FA6', 1.6, '#7C768F');
      },
      behind: (g) => box(g, -44, -20, 88, 66, 14, '#E6E8F0', 2.4),
      body: (g) => {
        box(g, -14, 34, 28, 14, 3, '#C7CBD6', 1.8);
        oval(g, -7, 41, 2.8, 2.8, '#D2333B', 1);
        oval(g, 1, 41, 2.8, 2.8, '#7BE0AD', 1);
        oval(g, 0, -12, R, R, 'rgba(170,215,240,.16)');
        if (goo > 0.01 && clean < 0.999) {
          g.save();
          oval(g, 0, -12, R - 2, R - 2);
          g.clip();
          alpha(g, goo, () => {
            // očišćeni dio: klin kuda je brisač već prošao
            g.beginPath();
            g.rect(-80, -90, 160, 160);
            if (w > 0) {
              const far = -1.25 + clamp(w * 3) * 2.5;
              const a0 = -PI / 2 - 1.25;
              const a1 = -PI / 2 + Math.max(-1.25, Math.min(1.25, far));
              g.moveTo(0, 44);
              g.arc(0, 44, 118, a1, a0, true);
              g.closePath();
            }
            g.save();
            g.clip('evenodd');
            alpha(g, 1 - seg(t, 7.5, 8), () => {
              for (let i = 0; i < 30; i++) {
                const a = i * 2.4;
                const d = Math.sqrt(i / 30) * 60 * goo;
                oval(g, cos(a) * d, -12 + sin(a) * d, 12 + rnd(i) * 9, 12 + rnd(i + 3) * 9, i % 3 ? '#8E1440' : '#A3123F');
              }
              for (let i = 0; i < 4; i++) drop(g, -30 + i * 20, 10 + seg(t, 5.8, 7) * (12 + rnd(i) * 26), 5, '#6E0F33');
            });
            g.restore();
          });
          g.restore();
        }
        oval(g, 0, -12, R, R, undefined, 6, INK);
        oval(g, 0, -12, R, R, undefined, 3.6, '#EEF0F6');
        g.beginPath();
        g.arc(0, -12, R - 10, -2.5, -1.7);
        line(g, 4, 'rgba(255,255,255,.75)');
        alpha(g, seg(t, 6.2, 6.6) * (1 - seg(t, 8.2, 8.7)), () => at(g, 0, 42, ang, 1, () => {
          g.beginPath();
          g.moveTo(0, 0);
          g.lineTo(0, -92);
          g.lineCap = 'round';
          line(g, 6, INK);
          line(g, 3, '#555C70');
        }));
      },
      front: (g) => {
        const k = seg(t, 3.2, 3.6);
        alpha(g, k, () => {
          const y = lerp(FLOOR - 24, FLOOR + 2, plant);
          g.beginPath();
          g.moveTo(hx, y);
          g.lineTo(hx, y - 118);
          g.lineCap = 'round';
          line(g, 5.4, INK);
          line(g, 3.2, '#D8DCE6');
          const f = (i: number) => sin(t * 3 + i) * 3;
          shape(g, [[hx + 2, y - 117], [hx + 20, y - 122 + f(0), hx + 36, y - 112 + f(1), hx + 58, y - 117 + f(2)], [hx + 58, y - 82 + f(2)], [hx + 36, y - 77 + f(1), hx + 20, y - 87 + f(0), hx + 2, y - 82]], '#FFF3E0', 2);
          at(g, hx + 30, y - 101 + f(1), 0, 0.66, () => {
            for (const [a, b] of [[-8, -6], [8, -6], [0, -6], [-4, 4], [4, 4], [0, 13]]) oval(g, a, b, 6, 6, '#8A2F5C', 1);
          });
        });
        if (sneeze > 0) big(g, 'APĆIHA!', 96, 60, 30 * sneeze + 0.5, -0.12);
        for (const a of [2.1, 3.4]) puff(g, a === 2.1 ? 124 : 150, FLOOR, (t - a) / 1.2, 34, 'rgba(210,204,222,.8)');
      },
    };
  },
};

const boks: Act = {
  id: 'boks', hr: 'Boksač i vreća', en: 'The punching cork',
  run(p, t) {
    still(p, t);
    const jab = during(t, 1.2, 4.4, 0.3);
    const q = t * PI * 2.6;
    const wind = during(t, 4.4, 5.25, 0.3);
    const smash = during(t, 5.15, 5.7, 0.12);
    const back = 6.5;
    const ko = seg(t, back, back + 0.3);
    const lie = seg(t, back + 0.05, back + 0.45) * (1 - seg(t, 8.5, 9));
    p.sc = 0.86; p.x = 104 + sin(t * 4) * 4 * (1 - ko); p.y = FLOOR - 77 - Math.abs(sin(q * 0.5)) * 7 * jab;
    p.ax = lerp(-46, -20, jab) + Math.max(0, sin(q)) * 70 * jab; p.ay = lerp(16, 0, jab) - Math.max(0, sin(q)) * 14 * jab; p.bx = lerp(50, 34, jab) + Math.max(0, -sin(q)) * 34 * jab; p.by = lerp(10, 4, jab) - Math.max(0, -sin(q)) * 14 * jab; handA(p, FIST); handB(p, FIST); p.ar = 1.2; p.br = 1.2;
    p.brow = Math.max(jab, wind) * 0.9; p.sm = 0.5; p.mo = 0.2 + smash * 0.8; p.ex = 2.4 * (1 - ko);
    p.r = -0.22 * wind + 0.3 * smash; p.bx = lerp(lerp(p.bx, -30, wind), 86, smash); p.by = lerp(lerp(p.by, 6, wind), -10, smash); p.bs = 1 + wind * 0.5 + smash * 0.6;
    // slavi, a vreća se vraća
    const joy = during(t, 5.7, 6.55, 0.2);
    p.ax = lerp(p.ax, -50, joy); p.ay = lerp(p.ay, -62, joy); p.bx = lerp(p.bx, 50, joy); p.by = lerp(p.by, -62, joy); p.la = p.lb = 0.95 * joy; p.sm = lerp(p.sm, 1, joy); p.mo = lerp(p.mo, 0.6, joy); p.ex *= 1 - joy;
    p.r += lie * -1.45; p.x -= lie * 22; p.y += lie * 42 - sin(clamp((t - back) / 0.45) * PI) * 40; p.gr = 1 - clamp(lie * 5); p.diz = during(t, back, 8.7, 0.3);
    p.ax = lerp(p.ax, -60, lie); p.ay = lerp(p.ay, -20, lie); p.bx = lerp(p.bx, 60, lie); p.by = lerp(p.by, -10, lie); p.sm = lerp(p.sm, -0.3, lie); p.mo = lerp(p.mo, 0.5, lie); p.ll = lie * 8; p.rl = lie * (12 + sin(t * 6) * 5);
    // vreća: njihalo s vrha
    const hits = jab * (0.09 + 0.07 * sin(q * 2));
    let a = -hits;
    if (t > 5.2) a = t < back + 0.02 ? -1.15 * sin(clamp((t - 5.2) / (back - 5.2)) * PI) + 0.28 * seg(t, 6.2, back) : 0.28 * Math.exp(-(t - back) * 1.1) * cos((t - back) * 4.4);
    const n = Math.min(10, 1 + Math.floor((t - 7) * 6));
    return {
      back: (g) => {
        // ring
        g.fillStyle = 'rgba(70,96,150,.5)';
        g.fillRect(-10, FLOOR, 320, 50);
        for (const [y, c] of [[150, '#D2333B'], [184, '#F7F1E3'], [218, '#4C7BD0']] as [number, string][]) {
          g.beginPath();
          g.moveTo(-10, y);
          g.quadraticCurveTo(150, y + 6 + sin(t * 9) * 1.5, 310, y);
          line(g, 4.4, c);
        }
        for (const x of [18, 282]) box(g, x - 7, 130, 14, 140, 4, '#8A8FA0', 2);
      },
      front: (g) => {
        at(g, 206, -30, a, 1, () => {
          g.beginPath();
          g.moveTo(0, 0);
          g.lineTo(0, 128);
          line(g, 5, INK);
          line(g, 2.8, '#C7CBD6');
          cork(g, 0, 190, 0, 4.7);
        });
        // rukavice preko šaka
        g.save();
        frame(g, p);
        for (const [x, y, s] of [[p.ax, p.ay, p.as], [p.bx, p.by, p.bs]]) {
          oval(g, x, y, 15 * s, 14 * s, '#D2333B', 2.2);
          oval(g, x - 5 * s, y + 7 * s, 6 * s, 5 * s, '#B3222B', 1.6);
          oval(g, x + 4 * s, y - 6 * s, 4 * s, 2.4 * s, 'rgba(255,255,255,.5)');
        }
        g.restore();
        if (jab > 0.5) burst(g, 176, 164, ((q / PI) % 1) * 0.6, 22, '#FFE08A', 8);
        burst(g, 190, 160, t - 5.22, 76, '#FFE08A', 16);
        burst(g, 146, 150, t - back, 86, '#FFD23F', 16);
        dizzy(g, p.x - 40 * lie, p.y - 52 + lie * 26, t, p.diz);
        if (t > 7) alpha(g, during(t, 7, 9.4, 0.25), () => big(g, n < 10 ? String(n) : 'K.O.', 206, 70, n < 10 ? 46 : 1 + 49 * pop(t, 8.5, 0.35), -0.08 + sin(t * 9) * 0.03));
      },
    };
  },
};

const dj: Act = {
  id: 'dj', hr: 'DJ Grozd', en: 'DJ Grape',
  run(p, t) {
    still(p, t);
    const b = sin(t * PI * 4);
    const calm = during(t, 4, 6, 0.4);
    const boom = seg(t, 5.95, 6.1);
    const party = boom * (1 - seg(t, 9.2, 9.6));
    const jump = Math.abs(sin(t * PI * 2));
    p.sc = 0.9; p.y = 150 + b * 3 * (1 - calm) - party * jump * 26; p.r = b * 0.05 * (1 - calm) + sin(t * PI * 2) * 0.1 * party; p.gr = 0;
    const scr = sin(t * PI * 4) * 11 * (1 - calm);
    p.ax = -44 + scr; p.ay = 40; p.ar = -0.6; handA(p, OPEN);
    // jedna ruka na slušalici, zatim kažiprst: čekaj… čekaj…
    p.bx = lerp(46, 46, calm); p.by = lerp(-14, -72, seg(calm, 0, 1)); p.br = lerp(-0.5, 0.05, calm); handB(p, calm > 0.4 ? POINT : OPEN);
    p.ex = -1.5 * (1 - calm); p.ey = 1.4 * (1 - calm); p.la = p.lb = 0.45 * (1 - calm) * (1 - boom); p.sm = lerp(1, 0.2, calm); p.mo = 0.15 + party * 0.75; p.brow = calm * 0.6; p.eye = 1 + party * 0.25;
    p.ax = lerp(p.ax, -58, party); p.ay = lerp(p.ay, -58 + sin(t * PI * 4) * 12, party); p.bx = lerp(p.bx, 58, party); p.by = lerp(p.by, -58 - sin(t * PI * 4) * 12, party); p.br = lerp(p.br, 0.25, party); p.ar = lerp(p.ar, -0.25, party); if (boom > 0.4) { handA(p, HORNS); handB(p, HORNS); }
    const k = t - 6;
    const vol = (1 - calm * 0.85) * (1 + party * 0.5);
    return {
      back: (g) => {
        alpha(g, party, () => {
          g.fillStyle = `hsl(${(t * 80) % 360} 60% 20%)`;
          g.fillRect(-10, -10, 320, 320);
          rays(g, 150, 150, t * 1.1, 12, 'rgba(255,214,90,.28)');
        });
        for (let i = 0; i < 15; i++) {
          const h = (18 + 74 * Math.abs(sin(t * (5 + rnd(i) * 6) + i * 1.7))) * vol;
          box(g, 6 + i * 19.6, 196 - h, 14, h + 20, 3, `hsla(${(i * 24 + t * 40) % 360},75%,62%,.55)`);
        }
        for (let i = 0; i < 4; i++) {
          const a = PI / 2 + sin(t * 1.7 + i * 1.6) * 0.9;
          alpha(g, 0.2 * vol, () => shape(g, [[40 + i * 74, -10], [40 + i * 74 + cos(a - 0.09) * 330, sin(a - 0.09) * 330], [40 + i * 74 + cos(a + 0.09) * 330, sin(a + 0.09) * 330]], ['#FF6FA3', '#6FD6FF', '#FFE16F', '#9BFF9B'][i]));
        }
      },
      body: (g) => at(g, 0, land(t, 0.4), 0, 1, () => {
        g.beginPath();
        g.arc(0, -16, 46, PI + 0.12, TAU - 0.12);
        line(g, 9, INK);
        line(g, 6, '#3B3F52');
        for (const s of [-1, 1]) {
          box(g, s * 47 - 9, -24, 18, 30, 8, '#F25F5C', 2.2);
          box(g, s * 41 - 4, -21, 8, 24, 4, '#23202A', 1.6);
        }
      }),
      front: (g) => {
        // pult: dvije bačve s pločama
        box(g, 34, 218, 232, 62, 8, '#2B2230', 2.6);
        box(g, 40, 224, 220, 50, 5, '#3A2F42');
        for (const [x, d] of [[88, 1], [212, -1]]) {
          at(g, x, 214, 0, 1, () => {
            oval(g, 0, 0, 46, 13, '#17131A', 2.4, '#000');
            oval(g, 0, 0, 34, 9.4, undefined, 1, '#4A4552');
            oval(g, 0, 0, 15, 4.4, '#8A2F5C', 1.2);
            const a = d === 1 ? t * 5 + scr * 0.12 : t * 5;
            g.beginPath();
            g.moveTo(cos(a) * 17, sin(a) * 4.8);
            g.lineTo(cos(a) * 42, sin(a) * 11.6);
            line(g, 2.4, 'rgba(255,255,255,.6)');
          });
        }
        for (let i = 0; i < 6; i++) oval(g, 130 + i * 8, 240, 2.6, 2.6, Math.floor(t * 8 + i) % 3 ? '#5B5364' : ['#7BE0AD', '#FFD23F', '#F25F5C'][i % 3]);
        for (let i = 0; i < 5; i++) box(g, 122 + i * 12, 250 + sin(t * 3 + i * 2) * 5, 8, 7, 2, '#C7CBD6', 1.2);
        // publika bobica
        for (let i = 0; i < 9; i++) {
          const y = 296 + (i % 2) * 6 - Math.abs(sin(t * PI * 2 + i)) * (6 + party * 20) * (1 - calm * 0.8);
          const x = 10 + i * 35;
          for (const s of [-1, 1]) {
            g.beginPath();
            g.moveTo(x + s * 10, y);
            g.lineTo(x + s * 15, y - 8 - party * 18 - Math.abs(sin(t * 9 + i)) * 6);
            g.lineCap = 'round';
            line(g, 5, INK);
            line(g, 3, '#7A9150');
          }
          oval(g, x, y, 14, 14, ['#96366A', '#A9B94F', '#6B2148'][i % 3], 1.8);
        }
        for (let i = 0; i < 3; i++) alpha(g, during(t, 4.3 + i * 0.5, 4.8 + i * 0.5, 0.12), () => big(g, String(3 - i), 236, 74, 54, 0.1));
        alpha(g, party, () => {
          confetti(g, 40, 180, k, 36, 1.4);
          confetti(g, 260, 180, k - 0.4, 36, 1.4);
          confetti(g, 150, 90, k - 1.6, 36, 1.2);
        });
        alpha(g, during(t, 5.94, 6.4, 0.16) * 0.25, () => {
          g.fillStyle = '#fff';
          g.fillRect(-10, -10, 320, 320);
        });
      },
    };
  },
};

const nogomet: Act = {
  id: 'nogomet', hr: 'Nogometaš glumi', en: 'The great football dive',
  run(p, t) {
    still(p, t);
    const run = during(t, 0.5, 2.9, 0.3);
    const s = sin(t * 13);
    const f = t - 2.9;
    const air = clamp(f / 0.7);
    const roll = clamp((t - 3.6) / 2.3);
    const lay = seg(t, 2.95, 3.4) * (1 - seg(t, 7.2, 7.7));
    p.sc = 0.82;
    const run2 = lerp(150, 70, seg(t, 0.1, 0.8));
    p.x = f < 0 ? lerp(run2, 118, seg(t, 0.9, 2.9)) : lerp(118, 176, air) + 34 * sin(roll * PI) - 20 * seg(t, 7.2, 7.8) - 6 * seg(t, 7.2, 7.8);
    p.y = FLOOR - 74 - Math.abs(s) * 6 * run - (f > 0 ? sin(air * PI) * 96 : 0) + lay * 34; p.gr = 1 - clamp(lay * 5);
    p.ll = Math.max(0, s) * 22 * run; p.rl = Math.max(0, -s) * 22 * run; p.ax = -52 + s * 12 * run; p.bx = 52 + s * 12 * run; p.ay = p.by = 14; p.r = 0.1 * run;
    // „pogođen” sitnim čepom: let, kotrljanje i drama
    const turns = seg(t, 2.95, 3.6) * 0.25 + (roll * roll * (3 - 2 * roll)) * 2;
    p.r += t < 7.2 ? turns * TAU : lerp(0.25 * TAU, 0, seg(t, 7.2, 7.7));
    const pain = lay * (1 - seg(t, 5.9, 6.1));
    p.mo = 0.3 + pain * 0.8; p.mw = 1 + pain * 0.2; p.sm = lerp(0.9, -0.9, pain); p.la = p.lb = 0.95 * pain; p.brow = -pain; p.red = 0.7 + pain * 0.6;
    p.ax = lerp(p.ax, lerp(-60, 6, seg(t, 3.4, 3.7)), lay); p.ay = lerp(p.ay, lerp(-54, 58, seg(t, 3.4, 3.7)), lay); p.bx = lerp(p.bx, lerp(60, 26, seg(t, 3.4, 3.7)), lay); p.by = lerp(p.by, lerp(-54, 60, seg(t, 3.4, 3.7)), lay); p.rl = Math.max(p.rl, lay * 24); handA(p, OPEN); handB(p, OPEN);
    // proviri jednim okom: gleda li sudac?
    const peek = during(t, 5.9, 7.2, 0.2);
    p.la = Math.max(p.la, peek * 0.95); p.lb = Math.max(p.lb * (1 - peek), 0); p.ex = 2.8 * peek; p.ey = -2 * peek; p.sm = lerp(p.sm, 0.5, peek); p.mo = lerp(p.mo, 0.05, peek);
    const fine = seg(t, 7.7, 8);
    p.y -= Math.abs(sin((t - 7.7) * 8)) * 14 * fine * (1 - seg(t, 9, 9.3)); if (t > 7.7) { p.ax = lerp(p.ax, -54, fine); p.ay = lerp(p.ay, -54, fine); p.bx = lerp(p.bx, 56, fine); p.by = lerp(p.by, -12, fine); p.mo = 0.3 + fine * 0.3; p.bs = 1 + fine * 0.5; thumbs(p, false, true); }
    const ref = seg(t, 5.2, 5.8) * (1 - seg(t, 8.6, 9.3));
    const card = pop(t, 6.5, 0.5);
    const cx = t < 2.85 ? lerp(330, 146, seg(t, 1.5, 2.85)) : 146 + f * 26;
    return {
      back: (g) => {
        g.fillStyle = 'rgba(74,140,72,.6)';
        g.fillRect(-10, FLOOR - 4, 320, 60);
        for (let i = 0; i < 4; i++) {
          g.fillStyle = 'rgba(255,255,255,.07)';
          g.fillRect(-10 + i * 86, FLOOR - 4, 43, 60);
        }
        // gol u daljini
        alpha(g, 0.8, () => {
          g.beginPath();
          for (let i = 1; i < 9; i++) {
            g.moveTo(176 + i * 13, 128);
            g.lineTo(176 + i * 13, 216);
          }
          for (let i = 1; i < 6; i++) {
            g.moveTo(176, 128 + i * 15);
            g.lineTo(293, 128 + i * 15);
          }
          line(g, 1, 'rgba(255,255,255,.4)');
          shape(g, [[176, 218], [176, 128], [293, 128], [293, 218]], undefined, 4.4, '#fff', false);
        });
        // sudac je čep s kartonom
        at(g, 262, FLOOR + 150 * (1 - ref) - 4, sin(t * 4) * 0.04, 1, () => {
          for (const x of [-7, 7]) {
            g.beginPath();
            g.moveTo(x, -16);
            g.lineTo(x, 0);
            g.lineCap = 'round';
            line(g, 5, INK);
          }
          cork(g, 0, -44, 0, 2.4);
          box(g, -21, -36, 42, 20, 3, '#23202A', 1.6);
          for (const x of [-9, 9]) {
            oval(g, x, -58, 6, 7, '#fff', 1.4);
            oval(g, x - 2.4, -56, 2.6, 3, INK);
          }
          g.beginPath();
          g.moveTo(-15, -69);
          g.lineTo(-4, -66);
          g.moveTo(15, -69);
          g.lineTo(4, -66);
          line(g, 2.6, INK);
          g.beginPath();
          g.moveTo(20, -30);
          g.lineTo(26, -30 - 62 * card);
          line(g, 5.4, INK);
          line(g, 3, '#C99A62');
          if (card > 0.02) at(g, 26, -98 * card - 4, 0.1, card, () => box(g, -11, -15, 22, 30, 3, '#FFD23F', 2));
        });
      },
      body: (g) => alpha(g, seg(t, 0.3, 0.7), () => {
        // dres i traka u kosi
        shape(g, [[-27, 24], [-10, 29, 10, 29, 27, 24], [20, 44, 10, 55, 0, 57], [-10, 55, -20, 44, -27, 24]], '#F7F1E3', 2);
        g.font = '900 17px "Arial Black", Arial, sans-serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillStyle = '#C2182F';
        g.fillText('10', 0, 40);
        shape(g, [[-38, -39], [-14, -48, 14, -48, 38, -39], [38, -31], [14, -40, -14, -40, -38, -31]], '#4C7BD0', 1.8);
      }),
      front: (g) => {
        const bx = f < 0 ? p.x + 42 + sin(t * 6.5) * 9 * run : lerp(162, 380, clamp(f / 1.4));
        if (bx < 340) at(g, bx, FLOOR - 9, 0, 1, () => {
          ball(g, 0, 0, 11, bx / 11, '#F7F1E3');
        });
        // opaki prekršitelj: jedan mali čep
        if (t > 1.5) at(g, cx, FLOOR - 7, 0, 1, () => alpha(g, 1 - seg(t, 5, 5.5), () => cork(g, 0, 0, cx / 9, 0.6)));
        burst(g, 146, FLOOR - 10, f, 16, '#FFE08A', 8);
        alpha(g, during(t, 3.2, 5.8, 0.25), () => big(g, 'AAAAA!', 104, 66, 34 + sin(t * 30) * 2, -0.1 + sin(t * 22) * 0.03));
        for (let i = 0; i < 10; i++) {
          const k = (t * 1.7 + rnd(i)) % 1;
          alpha(g, pain * (1 - k), () => drop(g, p.x + (rnd(i + 2) - 0.5) * 150 * k, p.y - 30 - sin(k * PI) * 40, 3.4, '#A9DCF2'));
        }
      },
    };
  },
};

/** Svih trideset točaka; predstava.ts ih izvlači nasumično, svaku s jednakom šansom. */
export const ACTS: Act[] = [...FIRST, titanik, opera, ninja, mag, joga, kauboj, astronaut, boks, dj, nogomet];
