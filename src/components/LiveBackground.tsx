// Žive pozadine kartica (web), crtane na platnu iza sadržaja:
//  · Analiza – tamna, zrnata vinska etiketa: u kutovima izraste zlatna loza, a zlatni sjaj klizi s nagibom mobitela;
//  · Podrum – kameni svod s nizovima bačava koje se pomiču s nagibom, svijeća koja treperi i prašina u njezinu svjetlu.
// Kad kartica nije odabrana ili je preglednik u pozadini, crtanje stane; uz „smanji pokrete” slika miruje.
import { useIsFocused } from 'expo-router';
import React, { useEffect, useRef } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { askTilt, readTilt, startTilt, stopTilt, tiltNeedsPermission } from '../logic/tilt';
import { useApp } from '../store';

export type BgKind = 'etiketa' | 'podrum';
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

/** Vinska etiketa: boja prati vino koje se ocjenjuje. */
function etiketa(w: number, h: number, dpr: number, colour: { current: RGB }): Scene {
  const r = rnd(11);
  const [grain, gg] = layer(w, h, dpr);
  for (let k = 0; k < w * h * 0.08; k++) {
    gg.fillStyle = `rgba(255,255,255,${r() * 0.035})`;
    gg.fillRect(r() * w, r() * h, 1, 1);
  }
  const vinePath = new Path2D('M0 0 C40 10 60 40 90 50 S150 60 170 100 S190 160 230 170');
  let age = 0;
  return {
    draw(g, _w, _h, t, tilt, dt) {
      age += dt;
      const c = colour.current;
      const bg = g.createLinearGradient(0, 0, w, h);
      bg.addColorStop(0, rgba(c, 1, 0.42));
      bg.addColorStop(1, rgba(c, 1, 0.22));
      g.fillStyle = bg;
      g.fillRect(0, 0, w, h);
      g.drawImage(grain, 0, 0, w, h);
      g.strokeStyle = 'rgba(240,194,123,.35)';
      g.lineWidth = 1;
      g.strokeRect(10, 10, w - 20, h - 20);
      g.strokeRect(14, 14, w - 28, h - 28);
      // loza izraste jednom (oko 6 s), poslije se samo lagano njiše
      const grow = Math.min(1, age / 6);
      const vine = (x0: number, y0: number, dir: number, sc: number) => {
        g.save();
        g.translate(x0, y0);
        g.scale(dir * sc, sc);
        g.rotate(Math.sin(t * 0.7) * 0.04);
        g.strokeStyle = 'rgba(240,194,123,.75)';
        g.lineWidth = 1.6;
        g.lineCap = 'round';
        g.setLineDash([400]);
        g.lineDashOffset = 400 * (1 - grow);
        g.stroke(vinePath);
        g.setLineDash([]);
        const leaf = (x: number, y: number, rr: number, a: number, k: number) => {
          if (grow < k) return;
          const s2 = Math.min(1, (grow - k) * 4);
          g.save();
          g.translate(x, y);
          g.rotate(a);
          g.scale(s2, s2);
          g.beginPath();
          g.moveTo(0, 0);
          g.bezierCurveTo(rr * 0.3, -rr * 0.9, rr * 1.2, -rr * 0.6, rr * 1.1, 0);
          g.bezierCurveTo(rr * 1.2, rr * 0.6, rr * 0.3, rr * 0.9, 0, 0);
          g.fillStyle = 'rgba(240,194,123,.16)';
          g.fill();
          g.stroke();
          g.beginPath();
          g.moveTo(0, 0);
          g.lineTo(rr * 1.05, 0);
          g.stroke();
          g.restore();
        };
        leaf(60, 38, 16, -0.6, 0.2);
        leaf(120, 58, 20, 0.5, 0.4);
        leaf(168, 96, 18, -0.3, 0.6);
        leaf(205, 160, 16, 0.9, 0.8);
        if (grow > 0.5) {
          g.beginPath();
          for (let k = 0; k < 30; k++) {
            const a = k * 0.45;
            const rr = 2 + k * 0.5;
            const x = 110 + Math.cos(a) * rr;
            const y = 70 + Math.sin(a) * rr;
            if (k) g.lineTo(x, y);
            else g.moveTo(x, y);
          }
          g.stroke();
        }
        g.restore();
      };
      vine(18, 18, 1, 0.9);
      vine(w - 18, h - 60, -1, 0.8);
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

/** Pozadina iza sadržaja kartice; `colour` je boja vina (za etiketu). */
export function LiveBackground({ kind, colour = [139, 35, 67] }: { kind: BgKind; colour?: RGB }) {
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
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      scene = kind === 'etiketa' ? etiketa(w, h, dpr, col) : podrum(w, h, dpr);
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
      // ~30 sličica u sekundi je dovoljno za mirnu pozadinu i štedi bateriju
      if (!scene || !live.current || document.hidden || now - drawn < 32) return;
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
  }, [kind]);

  return <View ref={host} pointerEvents="none" style={StyleSheet.absoluteFill} />;
}
