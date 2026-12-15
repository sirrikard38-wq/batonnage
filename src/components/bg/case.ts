// Traži: prazne čaše vise sa stalka iznad šanka i njišu se upola nagiba mobitela, glatko,
// kao kroz gustu tekućinu; iza njih su mutna topla svjetla lokala.
import { stepSway } from '../../logic/sway';
import { layer, rnd, Scene } from './common';

// odziv njihanja (rad/s): čaše prate nagib otprilike upola njegove brzine
const GLASS_W = 3.4;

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
export function glasses(w: number, h: number, dpr: number, top: number): Scene {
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
  for (let i = 0; i < nb; i++) gl.push({ x: (w * (i + 0.5)) / nb, y: top + 26, sp: back, s: { a: 0, v: 0 }, w: GLASS_W * (0.9 + r() * 0.2), ph: r() * 6, row: 0 });
  const nf = Math.max(4, Math.round(w / 74));
  for (let i = 0; i < nf; i++) gl.push({ x: (w * (i + 0.5)) / nf + (i % 2 ? 8 : -8), y: top + 40, sp: front, s: { a: 0, v: 0 }, w: GLASS_W * (0.9 + r() * 0.2), ph: r() * 6, row: 1 });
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
    bd.globalAlpha = 0.035 + r() * 0.07;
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
  const [veil, vd] = layer(w, h * 0.6, dpr);
  const vgr = vd.createLinearGradient(0, 0, 0, h * 0.6);
  vgr.addColorStop(0, 'rgba(10,5,6,.15)');
  vgr.addColorStop(0.25, 'rgba(10,5,6,.45)');
  vgr.addColorStop(0.75, 'rgba(10,5,6,.35)');
  vgr.addColorStop(1, 'rgba(10,5,6,0)');
  vd.fillStyle = vgr;
  vd.fillRect(0, 0, w, h * 0.6);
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
      const down = (-0.5 * tilt * Math.PI) / 180;
      const row = (rw: number) => {
        for (const q of gl) {
          if (q.row !== rw) continue;
          stepSway(q.s, down + 0.012 * Math.sin(t * 0.6 + q.ph), dt, q.w, 0.72);
          g.save();
          g.translate(q.x, q.y);
          g.rotate(q.s.a);
          // prigušeno, da slova preko čaša ostanu čitljiva
          g.globalAlpha = rw ? 0.42 : 0.24;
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
      // tamna koprena preko gornjeg dijela, gdje su naslov, tražilica i predlošci – čaše se vide, slova se čitaju
      g.drawImage(veil, 0, 0, w, h * 0.6);
    },
  };
}
