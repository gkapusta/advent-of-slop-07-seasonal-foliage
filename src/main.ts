// Frost ferns: a window at night, frost growing over it, and breath that melts it.
// Every frame: draw the street, blur it where the glass is frosted, then draw the ice on top.
import './style.css';
import * as audio from './audio';
import { Frost } from './frost';
import { drawScene } from './scene';
import { type Ctx, clamp } from './util';

const el = <T extends HTMLElement>(id: string): T => {
  const found = document.getElementById(id);
  if (found === null) throw new Error(`Missing #${id} in index.html`);
  return found as T;
};
const params = new URLSearchParams(location.search);
const FAST = clamp(Number(params.get('fast') ?? 1) || 1, 0.1, 40); // growth speed, for testing
const NO_FROST = params.has('clear'); // the street only, for checking it

const canvas = el<HTMLCanvasElement>('pane');
const ctx = canvas.getContext('2d') as Ctx;
const small = document.createElement('canvas'); // the street at a twelfth of the size: a cheap blur
const smallCtx = small.getContext('2d') as Ctx;
const frosted = document.createElement('canvas'); // the blurred street, cut to where the frost is
const frostedCtx = frosted.getContext('2d') as Ctx;
const frame = document.createElement('canvas'); // the window frame, painted once

let w = 0;
let h = 0;
let scale = 1;
let pad = 14;
let frost: Frost;

interface Drop {
  x: number;
  y: number;
  r: number;
  slideAt: number;
  freezeAt: number;
  speed: number;
}
interface Glint {
  x: number;
  y: number;
  born: number;
  life: number;
}
let drops: Drop[] = [];
let glints: Glint[] = [];

// Breath: the pointer held down, or the window breathing on itself when nobody has for a while.
const hold = { on: false, x: 0, y: 0, since: 0, own: false, until: 0 };
let lastTouch = -100;
let nextDrop = 0;
let now = 0;

function paintFrame(): void {
  frame.width = canvas.width;
  frame.height = canvas.height;
  const c = frame.getContext('2d') as Ctx;
  c.scale(scale, scale);
  // The room is dark, the edges of the view darker.
  const v = c.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.hypot(w, h) * 0.62);
  v.addColorStop(0, 'rgba(4,6,16,0)');
  v.addColorStop(1, 'rgba(4,6,16,0.55)');
  c.fillStyle = v;
  c.fillRect(0, 0, w, h);
  c.fillStyle = '#1b130f';
  c.fillRect(0, 0, w, pad);
  c.fillRect(0, h - pad, w, pad);
  c.fillRect(0, 0, pad, h);
  c.fillRect(w - pad, 0, pad, h);
  c.strokeStyle = 'rgba(255,225,190,0.16)';
  c.lineWidth = 1;
  c.strokeRect(pad - 3.5, pad - 3.5, w - pad * 2 + 7, h - pad * 2 + 7);
  c.strokeStyle = 'rgba(0,0,0,0.6)';
  c.lineWidth = 2;
  c.strokeRect(pad + 1, pad + 1, w - pad * 2 - 2, h - pad * 2 - 2);
}

function start(): void {
  w = window.innerWidth;
  h = window.innerHeight;
  // Sharp on ordinary screens, capped on very large ones so every frame stays cheap.
  scale = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(3.4e6 / (w * h)));
  pad = clamp(Math.min(w, h) * 0.022, 10, 20);
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  small.width = Math.ceil(w / 12);
  small.height = Math.ceil(h / 12);
  frosted.width = Math.ceil(canvas.width / 2);
  frosted.height = Math.ceil(canvas.height / 2);
  frost = new Frost(w, h, scale, pad);
  frost.onSeed = audio.chime;
  drops = [];
  glints = [];
  hold.on = false;
  paintFrame();
}

function breatheAt(x: number, y: number, dt: number): void {
  const r = clamp(Math.min(w, h) * 0.1, 44, 100) * (0.7 + 0.3 * Math.min(1, (now - hold.since) / 1.2));
  frost.melt(x, y, r, now);
  nextDrop -= dt;
  if (nextDrop <= 0) {
    nextDrop = 0.12 + Math.random() * 0.18;
    const a = Math.random() * Math.PI * 2;
    const d = Math.sqrt(Math.random()) * r * 0.68;
    const size = 1.2 + Math.random() ** 2 * 3.4;
    drops.push({ x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, r: size, slideAt: now + 0.8 + Math.random() * 3, freezeAt: now + 4 + Math.random() * 5, speed: 30 + Math.random() * 60 });
    if (drops.length > 260) drops.shift();
  }
}

function update(dt: number): void {
  now += dt;
  // With nobody at the window, it breathes on itself now and then, so the frost never stops for good.
  if (!hold.on && frost.full && now - lastTouch > 9 && now > hold.until + 7) {
    hold.on = true;
    hold.own = true;
    hold.since = now;
    hold.until = now + 1.4 + Math.random() * 1.4;
    hold.x = pad + 60 + Math.random() * (w - pad * 2 - 120);
    hold.y = pad + 60 + Math.random() * (h - pad * 2 - 120);
  }
  if (hold.on && hold.own && now > hold.until) hold.on = false;
  if (hold.on) breatheAt(hold.x, hold.y, dt);
  audio.breath(hold.on && !hold.own ? 1 : 0);
  if (!NO_FROST) frost.update(dt * FAST, now);

  for (let i = drops.length - 1; i >= 0; i--) {
    const d = drops[i] as Drop;
    if (now > d.freezeAt) {
      frost.pearl(d.x, d.y, d.r);
      drops.splice(i, 1);
      continue;
    }
    // Only the heavy drops run, in fits and starts, eating a track through the frost below them.
    if (d.r > 2.7 && now > d.slideAt) {
      const stick = 0.25 + 0.75 * Math.max(0, Math.sin(now * 3 + d.x));
      d.y += d.speed * stick * dt;
      d.x += Math.sin(now * 2 + d.y * 0.05) * 6 * dt;
      d.r -= dt * 0.35;
      frost.erase(d.x, d.y, d.r * 0.9);
      if (d.r < 1.3 || d.y > h - pad - 4) drops.splice(i, 1);
    }
  }

  if (glints.length < 46 && Math.random() < dt * 14) {
    const p = frost.glint();
    if (p !== null) glints.push({ x: p[0], y: p[1], born: now, life: 0.9 + Math.random() * 1.6 });
  }
  glints = glints.filter((g) => now - g.born < g.life);
}

function draw(): void {
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  drawScene(ctx, w, h, now);

  // The same view, blurred and milky, wherever the mask says there is frost.
  smallCtx.drawImage(canvas, 0, 0, small.width, small.height);
  frostedCtx.globalCompositeOperation = 'source-over';
  frostedCtx.imageSmoothingQuality = 'high';
  frostedCtx.drawImage(small, 0, 0, frosted.width, frosted.height);
  frostedCtx.fillStyle = 'rgba(176,204,236,0.3)';
  frostedCtx.fillRect(0, 0, frosted.width, frosted.height);
  frostedCtx.globalCompositeOperation = 'destination-in';
  frostedCtx.drawImage(frost.mask, 0, 0, frosted.width, frosted.height);
  ctx.drawImage(frosted, 0, 0, w, h);
  ctx.drawImage(frost.ice, 0, 0, w, h);

  // Breath fogs the glass for as long as it lasts.
  if (hold.on) {
    const r = clamp(Math.min(w, h) * 0.1, 44, 100) * 1.25;
    const fog = ctx.createRadialGradient(hold.x, hold.y, r * 0.2, hold.x, hold.y, r);
    fog.addColorStop(0, 'rgba(220,232,246,0.13)');
    fog.addColorStop(1, 'rgba(220,232,246,0)');
    ctx.fillStyle = fog;
    ctx.fillRect(hold.x - r, hold.y - r, r * 2, r * 2);
  }
  for (const d of drops) {
    ctx.fillStyle = 'rgba(190,215,245,0.16)';
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(10,16,40,0.45)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.r, Math.PI * 1.05, Math.PI * 1.95);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.arc(d.x + d.r * 0.3, d.y + d.r * 0.35, Math.max(0.5, d.r * 0.28), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 0.8;
  for (const g of glints) {
    const k = Math.sin(((now - g.born) / g.life) * Math.PI);
    ctx.globalAlpha = k * 0.9;
    const s = 1.5 + k * 3;
    ctx.beginPath();
    ctx.moveTo(g.x - s, g.y);
    ctx.lineTo(g.x + s, g.y);
    ctx.moveTo(g.x, g.y - s);
    ctx.lineTo(g.x, g.y + s);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.drawImage(frame, 0, 0, w, h);
}

// ---- Input.
function touched(): void {
  lastTouch = now;
  el('hint').classList.add('gone');
  el('note').classList.add('quiet');
}
canvas.addEventListener('pointerdown', (e) => {
  canvas.setPointerCapture(e.pointerId);
  Object.assign(hold, { on: true, own: false, x: e.clientX, y: e.clientY, since: now });
  touched();
});
canvas.addEventListener('pointermove', (e) => {
  if (!hold.on || hold.own) return;
  hold.x = e.clientX;
  hold.y = e.clientY;
  lastTouch = now;
});
const letGo = (): void => {
  if (!hold.own) hold.on = false;
};
canvas.addEventListener('pointerup', letGo);
canvas.addEventListener('pointercancel', letGo);
window.addEventListener('blur', letGo);
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
// From the keyboard: a breath in the middle of the pane, moved with the arrow keys.
canvas.tabIndex = 0;
canvas.addEventListener('keydown', (e) => {
  const move: Record<string, [number, number]> = { ArrowLeft: [-40, 0], ArrowRight: [40, 0], ArrowUp: [0, -40], ArrowDown: [0, 40] };
  const by = move[e.key];
  if (e.key !== ' ' && e.key !== 'Enter' && by === undefined) return;
  e.preventDefault();
  if (!hold.on || hold.own) Object.assign(hold, { on: true, own: false, x: w / 2, y: h / 2, since: now });
  if (by !== undefined) {
    hold.x = clamp(hold.x + by[0], pad, w - pad);
    hold.y = clamp(hold.y + by[1], pad, h - pad);
  }
  touched();
});
canvas.addEventListener('keyup', (e) => {
  if (e.key === ' ' || e.key === 'Enter') letGo();
});

const soundButton = el<HTMLButtonElement>('sound');
soundButton.addEventListener('click', () => {
  const on = soundButton.getAttribute('aria-pressed') !== 'true';
  soundButton.setAttribute('aria-pressed', String(on));
  soundButton.textContent = `Sound: ${on ? 'on' : 'off'}`;
  audio.setOn(on);
});
el('again').addEventListener('click', start);
let resizing = 0;
window.addEventListener('resize', () => {
  window.clearTimeout(resizing);
  resizing = window.setTimeout(() => {
    if (window.innerWidth !== w || Math.abs(window.innerHeight - h) > 120) start();
  }, 250);
});

// ---- Go.
start();
let last = performance.now();
function tick(time: number): void {
  const dt = Math.min(0.05, (time - last) / 1000);
  last = time;
  update(dt);
  draw();
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);

// For the scripted test.
Object.assign(window, { __pane: { state: () => ({ growing: frost.growing, full: frost.full, drops: drops.length, now: Number(now.toFixed(1)) }) } });
