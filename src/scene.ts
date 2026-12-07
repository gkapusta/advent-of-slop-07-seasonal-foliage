// What is on the other side of the glass: a December night in Warszawa, the building across the street, and in
// its windows a few things from the first six days of this advent. Nothing here is labelled. It is there to be
// found through a patch of melted frost.
import { drawPelican } from './riders';
import { type Ctx, clamp, ellipse, hash, lerp, rounded } from './util';

type Kind = 'dark' | 'lit' | 'tv' | 'tree' | 'babcia' | 'cat' | 'tank' | 'sweater' | 'globe';
const GUESTS: readonly Kind[] = ['babcia', 'tank', 'cat', 'sweater', 'globe'];
const INK = '#0d0b14';

// Each of these draws into a window 70 wide and about 100 tall.
function babcia(c: Ctx, t: number, tall: number): void {
  const nod = Math.sin(t * 1.3) * 1.2;
  c.fillStyle = '#7a4f8f';
  ellipse(c, 30, tall + 4, 24, 30);
  c.fill();
  c.fillStyle = '#f0c9a8';
  c.beginPath();
  c.arc(30, tall - 38 + nod, 11, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#d23c3c';
  c.beginPath();
  c.moveTo(18, tall - 36 + nod);
  c.quadraticCurveTo(17, tall - 53 + nod, 31, tall - 51 + nod);
  c.quadraticCurveTo(44, tall - 50 + nod, 42, tall - 40 + nod);
  c.quadraticCurveTo(30, tall - 47 + nod, 23, tall - 30 + nod);
  c.lineTo(18, tall - 24 + nod);
  c.closePath();
  c.fill();
  c.fillStyle = '#ffffff';
  for (const [x, y] of [
    [24, -46],
    [32, -48],
    [21, -38],
  ] as const) c.fillRect(x, tall + y + nod, 1.6, 1.6);
  c.fillStyle = INK;
  c.fillRect(31, tall - 40 + nod, 2, 2);
  c.fillRect(37, tall - 40 + nod, 2, 2);
  // The kanapka, held up.
  const lift = Math.sin(t * 0.8) * 2;
  c.strokeStyle = '#7a4f8f';
  c.lineWidth = 6;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(40, tall - 18);
  c.lineTo(50, tall - 30 + lift);
  c.stroke();
  c.fillStyle = '#c98f4e';
  rounded(c, 44, tall - 42 + lift, 14, 11, 3);
  c.fill();
  c.fillStyle = '#ffd23f';
  c.fillRect(43, tall - 38 + lift, 16, 4);
  c.fillStyle = '#e0452e';
  c.beginPath();
  c.arc(52, tall - 37 + lift, 2.6, 0, Math.PI * 2);
  c.fill();
  // Her fern. The only real foliage on the street.
  c.fillStyle = '#b5533c';
  c.fillRect(4, tall - 10, 12, 10);
  c.strokeStyle = '#3f9a55';
  c.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    const a = -Math.PI / 2 + (i - 2.5) * 0.42;
    c.beginPath();
    c.moveTo(10, tall - 10);
    c.quadraticCurveTo(10 + Math.cos(a) * 10, tall - 24, 10 + Math.cos(a) * 17, tall - 14 + Math.sin(a) * 12 + 8);
    c.stroke();
  }
}

function cat(c: Ctx, t: number, tall: number): void {
  const sway = Math.sin(t * 1.7) * 5;
  c.strokeStyle = '#d9822e';
  c.lineWidth = 4.5;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(46, tall - 6);
  c.bezierCurveTo(60, tall - 4, 62 + sway, tall - 20, 56 + sway, tall - 30);
  c.stroke();
  c.fillStyle = '#e8923a';
  ellipse(c, 35, tall - 16, 15, 17);
  c.fill();
  for (const x of [26, 44]) {
    c.beginPath();
    c.moveTo(x - 5, tall - 42);
    c.lineTo(x, tall - 53);
    c.lineTo(x + 5, tall - 42);
    c.fill();
  }
  c.beginPath();
  c.arc(35, tall - 38, 11, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#f6e2c4';
  ellipse(c, 35, tall - 12, 7, 9);
  c.fill();
  const blink = Math.sin(t * 0.9) > 0.97;
  c.fillStyle = blink ? '#b86a1e' : '#c8f08a';
  c.fillRect(29, tall - 41, 4, blink ? 1 : 4);
  c.fillRect(38, tall - 41, 4, blink ? 1 : 4);
  if (!blink) {
    c.fillStyle = INK;
    c.fillRect(30.5, tall - 41, 1.4, 4);
    c.fillRect(39.5, tall - 41, 1.4, 4);
  }
}

function tank(c: Ctx, t: number, tall: number): void {
  // The lights in there keep changing colour. Nobody has asked the fish about it.
  const hue = (t * 70) % 360;
  c.fillStyle = `hsla(${hue}, 90%, 60%, 0.35)`;
  c.fillRect(0, 0, 70, tall);
  c.fillStyle = `hsla(${(hue + 150) % 360}, 80%, 55%, 0.9)`;
  c.fillRect(8, tall - 46, 54, 40);
  c.fillStyle = 'rgba(255,255,255,0.25)';
  c.fillRect(8, tall - 46, 54, 5);
  for (let i = 0; i < 3; i++) {
    const dir = i % 2 === 0 ? 1 : -1;
    const x = 35 + Math.sin(t * (0.9 + i * 0.3) + i * 2) * 19;
    const y = tall - 34 + i * 9 + Math.sin(t * 6 + i) * 1.5;
    const heading = Math.cos(t * (0.9 + i * 0.3) + i * 2) * dir > 0 ? 1 : -1;
    c.fillStyle = ['#ff8a2a', '#ffe14a', '#ff5a7a'][i] as string;
    ellipse(c, x, y, 5, 3);
    c.fill();
    c.beginPath();
    c.moveTo(x - heading * dir * 4, y);
    c.lineTo(x - heading * dir * 9, y - 3.5);
    c.lineTo(x - heading * dir * 9, y + 3.5);
    c.fill();
  }
  c.fillStyle = '#2a2233';
  c.fillRect(6, tall - 6, 58, 6);
}

function sweater(c: Ctx, t: number, tall: number): void {
  c.save();
  c.translate(35, 14);
  c.rotate(Math.sin(t * 1.1) * 0.05);
  c.strokeStyle = '#3a3340';
  c.lineWidth = 1.5;
  c.beginPath();
  c.moveTo(0, -14);
  c.lineTo(0, -4);
  c.moveTo(-14, 4);
  c.lineTo(0, -4);
  c.lineTo(14, 4);
  c.stroke();
  c.fillStyle = '#c8202f';
  c.beginPath();
  c.moveTo(-10, 2);
  c.lineTo(10, 2);
  c.lineTo(28, 22);
  c.lineTo(22, 30);
  c.lineTo(15, 22);
  c.lineTo(15, tall * 0.48);
  c.lineTo(-15, tall * 0.48);
  c.lineTo(-15, 22);
  c.lineTo(-22, 30);
  c.lineTo(-28, 22);
  c.closePath();
  c.fill();
  c.strokeStyle = '#2f9a4e';
  c.lineWidth = 3;
  c.beginPath();
  for (let i = 0; i <= 6; i++) c.lineTo(-15 + i * 5, 22 + (i % 2) * 6);
  c.stroke();
  c.fillStyle = '#ffffff';
  for (let i = 0; i < 5; i++) c.fillRect(-12 + i * 6, 34, 2, 2);
  c.fillStyle = '#ffd23f';
  c.fillRect(-15, tall * 0.48 - 5, 30, 3);
  c.restore();
}

function globe(c: Ctx, t: number, tall: number): void {
  c.fillStyle = '#6b4127';
  rounded(c, 20, tall - 9, 30, 9, 2);
  c.fill();
  c.fillStyle = 'rgba(160,205,240,0.75)';
  c.beginPath();
  c.arc(35, tall - 26, 19, 0, Math.PI * 2);
  c.fill();
  c.save();
  c.beginPath();
  c.arc(35, tall - 26, 18, 0, Math.PI * 2);
  c.clip();
  c.fillStyle = '#ffffff';
  c.fillRect(14, tall - 14, 42, 8);
  c.fillStyle = '#4a4470';
  c.fillRect(30, tall - 28, 10, 16);
  c.fillRect(32.5, tall - 34, 5, 6);
  c.beginPath();
  c.moveTo(33, tall - 34);
  c.lineTo(35, tall - 44);
  c.lineTo(37, tall - 34);
  c.fill();
  c.fillStyle = '#ffffff';
  for (let i = 0; i < 12; i++) c.fillRect(17 + hash(i) * 36, tall - 45 + ((t * (7 + hash(i + 9) * 8) + hash(i + 20) * 40) % 36), 1.6, 1.6);
  c.restore();
  c.fillStyle = 'rgba(255,255,255,0.5)';
  ellipse(c, 28, tall - 34, 4, 7, 0.5);
  c.fill();
}

function pane(c: Ctx, x: number, y: number, ww: number, wh: number, kind: Kind, t: number, seed: number): void {
  const k = ww / 70;
  const tall = wh / k;
  c.fillStyle = INK;
  c.fillRect(x - 4, y - 4, ww + 8, wh + 8);
  c.save();
  c.beginPath();
  c.rect(x, y, ww, wh);
  c.clip();
  c.translate(x, y);
  c.scale(k, k);
  if (kind === 'dark') {
    c.fillStyle = '#0c1022';
    c.fillRect(0, 0, 70, tall);
    c.fillStyle = 'rgba(120,150,220,0.08)';
    c.beginPath();
    c.moveTo(0, tall);
    c.lineTo(40, 0);
    c.lineTo(58, 0);
    c.lineTo(18, tall);
    c.fill();
  } else if (kind === 'tv') {
    c.fillStyle = '#0e1226';
    c.fillRect(0, 0, 70, tall);
    const flicker = 0.25 + 0.2 * Math.abs(Math.sin(t * 5 + seed) * Math.sin(t * 1.7 + seed));
    c.fillStyle = `rgba(120,170,255,${flicker})`;
    c.fillRect(0, 0, 70, tall);
  } else {
    const warm = c.createLinearGradient(0, 0, 0, tall);
    warm.addColorStop(0, kind === 'globe' || kind === 'tree' ? '#7a5a34' : '#ffd98a');
    warm.addColorStop(1, kind === 'globe' || kind === 'tree' ? '#5a3f26' : '#f2ae5a');
    c.fillStyle = warm;
    c.fillRect(0, 0, 70, tall);
    if (kind === 'lit') {
      c.fillStyle = 'rgba(190,96,40,0.55)';
      for (const side of [0, 1]) {
        c.beginPath();
        c.moveTo(side * 70, 0);
        c.lineTo(side * 70 + (side === 0 ? 24 : -24), 0);
        c.quadraticCurveTo(side * 70 + (side === 0 ? 14 : -14), tall * 0.6, side * 70 + (side === 0 ? 6 : -6), tall);
        c.lineTo(side * 70, tall);
        c.fill();
      }
    } else if (kind === 'tree') {
      c.fillStyle = '#1f5a36';
      c.beginPath();
      c.moveTo(35, tall * 0.2);
      c.lineTo(58, tall);
      c.lineTo(12, tall);
      c.fill();
      for (let i = 0; i < 9; i++) {
        if (Math.sin(t * 2.4 + i * 1.9 + seed) < -0.2) continue;
        c.fillStyle = ['#ffd34a', '#ff5a5a', '#5ac8ff', '#ff8ad0'][i % 4] as string;
        const up = 0.3 + hash(i + seed) * 0.65;
        c.beginPath();
        c.arc(35 + (hash(i * 3 + seed) - 0.5) * 40 * up, tall * up, 2, 0, Math.PI * 2);
        c.fill();
      }
    } else if (kind === 'babcia') babcia(c, t, tall);
    else if (kind === 'cat') cat(c, t, tall);
    else if (kind === 'tank') tank(c, t, tall);
    else if (kind === 'sweater') sweater(c, t, tall);
    else globe(c, t, tall);
  }
  c.restore();
  // Glazing bars and snow on the sill.
  c.fillStyle = INK;
  c.fillRect(x + ww / 2 - 1.5, y, 3, wh);
  c.fillRect(x, y + wh * 0.3 - 1.5, ww, 3);
  c.fillStyle = '#e8eef8';
  rounded(c, x - 7, y + wh + 3, ww + 14, 5, 2.5);
  c.fill();
}

function palace(c: Ctx, x: number, base: number, s: number): void {
  c.save();
  c.translate(x, base);
  c.scale(s, s);
  const g = c.createLinearGradient(0, -420, 0, 0);
  g.addColorStop(0, '#b0508f');
  g.addColorStop(0.5, '#6a4fb0');
  g.addColorStop(1, '#3a4a90');
  c.fillStyle = g;
  const block = (bw: number, y: number, bh: number): void => c.fillRect(-bw / 2, -y - bh, bw, bh);
  block(300, 0, 62);
  for (const side of [-1, 1]) c.fillRect(side * 150 - 28, -92, 56, 92);
  block(124, 0, 196);
  for (const side of [-1, 1]) c.fillRect(side * 62 - 12, -226, 24, 226);
  block(84, 196, 58);
  block(58, 254, 44);
  block(38, 298, 30);
  c.beginPath();
  c.moveTo(-17, -328);
  c.lineTo(-2, -374);
  c.lineTo(0, -420);
  c.lineTo(2, -374);
  c.lineTo(17, -328);
  c.fill();
  c.fillStyle = '#ffe9a8';
  c.beginPath();
  c.arc(0, -313, 8, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = 'rgba(255,226,160,0.8)';
  for (let row = 0; row < 14; row++) for (let col = 0; col < 9; col++) if (hash(row * 31 + col) < 0.5) c.fillRect(-49 + col * 11.4, -186 + row * 12, 5, 7);
  c.restore();
}

export function drawScene(c: Ctx, w: number, h: number, t: number): void {
  const s = clamp(h / 800, 0.55, 1.5);
  const ground = h * 0.8;
  // Sky.
  const sky = c.createLinearGradient(0, 0, 0, ground);
  sky.addColorStop(0, '#070c22');
  sky.addColorStop(1, '#26315f');
  c.fillStyle = sky;
  c.fillRect(0, 0, w, h);
  c.fillStyle = '#ffffff';
  for (let i = 0; i < 60; i++) {
    c.globalAlpha = 0.3 + 0.5 * Math.abs(Math.sin(t * (0.4 + hash(i) * 1.5) + i));
    c.fillRect(hash(i * 3 + 1) * w, hash(i * 3 + 2) * ground * 0.7, 1.5, 1.5);
  }
  c.globalAlpha = 1;

  const portrait = w < h * 0.85;
  const left = -20;
  const right = w * (portrait ? 0.74 : 0.64);
  // Far off: the Palace, and roofs.
  c.fillStyle = '#141a3c';
  for (let i = 0; i < 9; i++) c.fillRect(right - 30 + i * 70 * s, ground - (70 + hash(i + 5) * 110) * s, 62 * s, 300 * s);
  palace(c, right + (w - right) * 0.6, ground, ((ground - h * 0.1) / 420) * 0.92);
  c.fillStyle = 'rgba(255,224,150,0.6)';
  for (let i = 0; i < 40; i++) c.fillRect(right + hash(i + 300) * (w - right), ground - 10 - hash(i + 340) * 150 * s, 2.5 * s, 3.5 * s);
  // Moon.
  const mx = right + (w - right) * 0.22;
  const my = h * 0.16;
  const halo = c.createRadialGradient(mx, my, 6, mx, my, 90 * s);
  halo.addColorStop(0, 'rgba(230,236,255,0.35)');
  halo.addColorStop(1, 'rgba(230,236,255,0)');
  c.fillStyle = halo;
  c.fillRect(mx - 100 * s, my - 100 * s, 200 * s, 200 * s);
  c.fillStyle = '#f4f1dc';
  c.beginPath();
  c.arc(mx, my, 17 * s, 0, Math.PI * 2);
  c.fill();

  // The building across the street.
  const top = h * 0.06;
  const shop = 118 * s;
  const floors = clamp(Math.round((ground - shop - top) / (150 * s)), 2, 5);
  const fh = (ground - shop - top - 14 * s) / floors;
  const cols = Math.max(2, Math.round((right - left) / (128 * s)));
  const cw = (right - left) / cols;
  c.fillStyle = '#2d2836';
  c.fillRect(left, top, right - left, ground - top);
  c.fillStyle = '#383242';
  c.fillRect(left, top, right - left, 12 * s);
  c.fillStyle = '#e8eef8';
  rounded(c, left, top - 6 * s, right - left + 6 * s, 8 * s, 4 * s);
  c.fill();
  c.fillStyle = '#211d29';
  c.fillRect(right - 5 * s, top, 5 * s, ground - top);
  const total = floors * cols;
  for (let row = 0; row < floors; row++) {
    const y = top + 14 * s + row * fh;
    // The ledge under each floor, with snow on it.
    c.fillStyle = '#383242';
    c.fillRect(left, y + fh - 7 * s, right - left, 6 * s);
    c.fillStyle = '#dfe6f2';
    c.fillRect(left, y + fh - 9 * s, right - left, 2.5 * s);
    for (let col = 0; col < cols; col++) {
      const i = row * cols + col;
      let kind: Kind = 'dark';
      const r = hash(i * 7 + 11);
      if (r > 0.52) kind = r > 0.9 ? 'tree' : r > 0.8 ? 'tv' : 'lit';
      // The guests take windows spread evenly over the front, away from its edges.
      GUESTS.forEach((guest, g) => {
        const want = Math.floor(((g + 0.5) * total) / GUESTS.length);
        const wantCol = clamp(want % cols, cols > 3 ? 1 : 0, cols - 1);
        if (Math.floor(want / cols) === row && wantCol === col) kind = guest;
      });
      const ww = Math.min(cw * 0.56, 86 * s);
      const wh = Math.min(fh * 0.64, ww * 1.5);
      pane(c, left + col * cw + (cw - ww) / 2, y + (fh - wh) * 0.42, ww, wh, kind, t, i);
    }
  }
  // A marble rolls along the first ledge now and then. It got out of a factory.
  const roll = (t % 47) / 9;
  if (roll < 1 && floors > 1) {
    c.fillStyle = '#d8342c';
    c.beginPath();
    c.arc(lerp(left, right, roll), top + 14 * s + fh - 13 * s, 4.5 * s, 0, Math.PI * 2);
    c.fill();
  }
  // Ground floor: the shop that never closes, and the florist that has.
  const gy = ground - shop;
  c.fillStyle = '#211d29';
  c.fillRect(left, gy, right - left, shop);
  const zx = Math.max(14, left + cw * 0.3);
  const zw = Math.min(cw * 1.5, 230 * s);
  c.fillStyle = '#ffe2a0';
  c.fillRect(zx, gy + 34 * s, zw, shop - 34 * s);
  c.fillStyle = 'rgba(60,80,60,0.5)';
  for (let i = 0; i < 3; i++) c.fillRect(zx + 8 * s, gy + (50 + i * 20) * s, zw * 0.55, 4 * s);
  c.fillStyle = '#3a2f24';
  c.fillRect(zx + zw * 0.68, gy + 44 * s, zw * 0.24, shop - 44 * s);
  c.fillStyle = '#1f8a45';
  c.fillRect(zx - 4 * s, gy + 6 * s, zw + 8 * s, 26 * s);
  c.fillStyle = '#ffffff';
  c.font = `bold ${Math.round(18 * s)}px system-ui, sans-serif`;
  c.textAlign = 'center';
  c.fillText('Żabka', zx + zw / 2, gy + 25 * s);
  const fx = zx + zw + 46 * s;
  const fw = Math.min(right - fx - 30 * s, 210 * s);
  if (fw > 90 * s) {
    c.fillStyle = '#151a2e';
    c.fillRect(fx, gy + 34 * s, fw, shop - 34 * s);
    c.strokeStyle = 'rgba(255,255,255,0.08)';
    c.lineWidth = 1;
    c.beginPath();
    for (let y = gy + 40 * s; y < ground; y += 7 * s) {
      c.moveTo(fx, y);
      c.lineTo(fx + fw, y);
    }
    c.stroke();
    const glow = 0.75 + 0.25 * Math.sin(t * 3) * (Math.sin(t * 0.37) > 0.9 ? 0.2 : 1);
    c.fillStyle = `rgba(255,110,170,${glow})`;
    c.font = `bold ${Math.round(13 * s)}px system-ui, sans-serif`;
    c.fillText('KWIACIARNIA', fx + fw / 2, gy + 24 * s);
  }

  // Street: pavement, then the road.
  c.fillStyle = '#8492b4';
  c.fillRect(0, ground, w, h - ground);
  c.fillStyle = '#2c3148';
  c.fillRect(0, ground + (h - ground) * 0.42, w, h);
  c.fillStyle = 'rgba(170,184,214,0.4)';
  for (let i = 0; i < 16; i++) ellipse(c, hash(i + 80) * w, ground + (h - ground) * (0.5 + hash(i + 90) * 0.45), (30 + hash(i) * 60) * s, 4 * s), c.fill();
  c.fillStyle = '#aab8d6';
  for (let i = 0; i < 9; i++) ellipse(c, hash(i + 60) * w, ground + (h - ground) * 0.42, (40 + hash(i + 70) * 50) * s, 9 * s), c.fill();

  // A bare tree with lights on it, and a street lamp.
  const tx = right + (w - right) * 0.78;
  c.strokeStyle = '#17131c';
  c.lineCap = 'round';
  const twig = (x: number, y: number, a: number, len: number, depth: number): void => {
    const ex = x + Math.cos(a) * len;
    const ey = y + Math.sin(a) * len;
    c.lineWidth = Math.max(1, depth * 1.6 * s);
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(ex, ey);
    c.stroke();
    if (depth <= 1) {
      if (Math.sin(t * 2 + ex * 0.3) > -0.4) {
        c.fillStyle = '#ffd98a';
        c.beginPath();
        c.arc(ex, ey, 2 * s, 0, Math.PI * 2);
        c.fill();
      }
      return;
    }
    twig(ex, ey, a - 0.45, len * 0.72, depth - 1);
    twig(ex, ey, a + 0.38, len * 0.74, depth - 1);
  };
  twig(tx, ground + 8 * s, -Math.PI / 2, 70 * s, 5);
  const lx = right + (w - right) * 0.32;
  c.fillStyle = '#17131c';
  c.fillRect(lx - 2.5 * s, ground - 190 * s, 5 * s, 200 * s);
  c.fillRect(lx - 2.5 * s, ground - 192 * s, 30 * s, 4 * s);
  const lamp = c.createRadialGradient(lx + 26 * s, ground - 184 * s, 2, lx + 26 * s, ground - 184 * s, 150 * s);
  lamp.addColorStop(0, 'rgba(255,226,160,0.6)');
  lamp.addColorStop(1, 'rgba(255,226,160,0)');
  c.fillStyle = lamp;
  c.fillRect(lx - 130 * s, ground - 340 * s, 320 * s, 320 * s);
  c.fillStyle = '#fff0c4';
  c.beginPath();
  c.arc(lx + 26 * s, ground - 184 * s, 6 * s, 0, Math.PI * 2);
  c.fill();

  // Somebody cycles past now and then. The wheels are round by now.
  const ride = (t % 41) / 13;
  if (ride < 1) {
    const px = lerp(-80, w + 80, ride);
    c.save();
    c.translate(px, ground + (h - ground) * 0.74);
    c.scale(0.5 * s, 0.5 * s);
    drawPelican(c, 1, { wheel: px / 10, wings: false, flapping: false, t, full: 0 });
    c.restore();
  }

  // Snow.
  c.fillStyle = 'rgba(255,255,255,0.8)';
  for (let i = 0; i < 90; i++) {
    const fy = (hash(i + 500) * h + t * (22 + hash(i + 520) * 34)) % h;
    const fx2 = (hash(i + 540) * w + Math.sin(t * 0.7 + i) * 14 + t * 6) % w;
    c.beginPath();
    c.arc(fx2, fy, (1 + hash(i + 560) * 1.6) * s, 0, Math.PI * 2);
    c.fill();
  }
}
