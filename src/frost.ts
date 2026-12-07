// Frost ferns on a window pane.
//
// Growth is done by tips. A tip moves forward a step at a time, draws the line it leaves, and marks the cells it
// passes in a grid. A tip that is about to run into a marked cell stops. That one rule gives the packing of real
// window frost: fronds stop where they meet, and the gaps between crystals stay clear.
//
// A spine (order 0) sends out barbs (order 1) to both sides. Barbs send out short sub-barbs (order 2).
// Two canvases are kept: "ice" has the fine white lines, "mask" has wide soft strokes that say where the glass is
// frosted, so the view behind can be blurred there.
import { type Ctx, clamp } from './util';

const CELL = 2; // px per grid cell
const STEP = 1.5; // px a tip moves at a time
const TAU = Math.PI * 2;

interface Fern {
  barbAngle: number;
  barbMax: number;
  barbGap: number;
  subAngle: number;
  subMax: number;
  subGap: number;
}

interface Tip {
  x: number;
  y: number;
  a: number; // heading
  k: number; // how much it curves, radians per px
  left: number; // length still to grow
  total: number;
  order: number;
  id: number; // what it writes into the grid
  parent: number; // the id it grew out of, which it may touch
  next: number; // distance to the next side branch
  side: number; // which side that branch goes, 1 or -1
  speed: number; // px per second
  owed: number; // distance it has earned and not yet moved
  fern: Fern;
}

interface Wet {
  x: number;
  y: number;
  r: number;
  until: number; // when it starts to freeze again
}

const rand = (lo: number, hi: number): number => lo + Math.random() * (hi - lo);

export class Frost {
  readonly ice: HTMLCanvasElement;
  readonly mask: HTMLCanvasElement;
  private readonly iceCtx: Ctx;
  private readonly maskCtx: Ctx;
  private readonly cols: number;
  private readonly rows: number;
  private grid: Int32Array;
  private tips: Tip[] = [];
  private wet: Wet[] = [];
  private segments: number[][] = [[], [], []];
  private ids = 1;
  private sinceSeed = 0;
  private misses = 0;
  private started = 0;
  /** Called when a new crystal starts, with where it is across the pane, 0 to 1. */
  onSeed: (across: number) => void = () => {};
  /** True when there is no room left to grow. */
  full = false;

  constructor(
    readonly w: number,
    readonly h: number,
    readonly scale: number,
    private readonly pad: number, // the window frame: nothing grows under it
  ) {
    this.ice = document.createElement('canvas');
    this.ice.width = Math.ceil(w * scale);
    this.ice.height = Math.ceil(h * scale);
    this.iceCtx = this.ice.getContext('2d') as Ctx;
    this.iceCtx.scale(scale, scale);
    this.iceCtx.lineCap = 'round';
    this.mask = document.createElement('canvas');
    this.mask.width = Math.ceil((w * scale) / 2);
    this.mask.height = Math.ceil((h * scale) / 2);
    this.maskCtx = this.mask.getContext('2d') as Ctx;
    this.maskCtx.scale(scale / 2, scale / 2);
    this.maskCtx.lineCap = 'round';
    this.cols = Math.ceil(w / CELL);
    this.rows = Math.ceil(h / CELL);
    this.grid = new Int32Array(this.cols * this.rows);
  }

  private at(x: number, y: number): number {
    const cx = Math.floor(x / CELL);
    const cy = Math.floor(y / CELL);
    if (cx < 0 || cy < 0 || cx >= this.cols || cy >= this.rows) return -1;
    return this.grid[cy * this.cols + cx] as number;
  }

  private inside(x: number, y: number): boolean {
    return x > this.pad && y > this.pad && x < this.w - this.pad && y < this.h - this.pad;
  }

  private isWet(x: number, y: number): boolean {
    for (const z of this.wet) if ((x - z.x) ** 2 + (y - z.y) ** 2 < z.r * z.r) return true;
    return false;
  }

  /** True if nothing is frozen within r of the point. */
  private clear(x: number, y: number, r: number): boolean {
    if (!this.inside(x, y) || this.at(x, y) !== 0) return false;
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU;
      for (const d of [r, r * 0.5]) if (this.at(x + Math.cos(a) * d, y + Math.sin(a) * d) !== 0) return false;
    }
    return true;
  }

  /** True if something is frozen within r of the point. */
  frozenNear(x: number, y: number, r: number): boolean {
    if (this.at(x, y) > 0) return true;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      if (this.at(x + Math.cos(a) * r, y + Math.sin(a) * r) > 0) return true;
    }
    return false;
  }

  private fern(size: number): Fern {
    return {
      barbAngle: rand(0.8, 1.12),
      barbMax: rand(0.55, 1.25) * size,
      barbGap: rand(8, 11),
      subAngle: rand(0.85, 1.15),
      subMax: rand(9, 20),
      subGap: rand(4.6, 6),
    };
  }

  private spine(x: number, y: number, a: number, length: number, k: number, fern: Fern): void {
    const id = this.ids++;
    this.tips.push({ x, y, a, k, left: length, total: length, order: 0, id, parent: id, next: 4, side: Math.random() < 0.5 ? 1 : -1, speed: rand(40, 58), owed: 0, fern });
  }

  // A frond from the frame, a pair of plumes curling apart, or a small star. Returns false if there was no room.
  private seed(): boolean {
    const reach = Math.min(this.w, this.h);
    const kind = Math.random();
    if (kind < 0.5) {
      // From the frame. Frost starts low and at the sides, where the glass is coldest.
      const edge = Math.random();
      const p = this.pad + 2;
      let x: number;
      let y: number;
      let a: number;
      if (edge < 0.45) [x, y, a] = [rand(p, this.w - p), this.h - p, -Math.PI / 2];
      else if (edge < 0.68) [x, y, a] = [p, rand(this.h * 0.2, this.h - p), 0];
      else if (edge < 0.91) [x, y, a] = [this.w - p, rand(this.h * 0.2, this.h - p), Math.PI];
      else [x, y, a] = [rand(p, this.w - p), p, Math.PI / 2];
      if (!this.clear(x + Math.cos(a) * 8, y + Math.sin(a) * 8, 6)) return false;
      this.spine(x, y, a + rand(-0.7, 0.7), rand(0.35, 0.95) * reach, rand(-0.004, 0.004), this.fern(rand(70, 150)));
      this.onSeed(x / this.w);
      return true;
    }
    // Somewhere in the open. Late on, only small gaps are left, and smaller crystals fit them.
    const room = this.misses > 7 ? 7 : this.misses > 3 ? 10 : 16;
    const x = rand(this.pad, this.w - this.pad);
    const y = rand(this.pad, this.h - this.pad);
    if (!this.clear(x, y, room) || this.isWet(x, y)) return false;
    const small = room < 16;
    if (kind < 0.92) {
      const a = rand(0, TAU);
      const spread = rand(0.5, 1.3);
      const k = rand(0.004, 0.011);
      const fern = this.fern(small ? rand(30, 60) : rand(60, 130));
      const length = (small ? rand(0.1, 0.25) : rand(0.3, 0.7)) * reach;
      this.spine(x, y, a - spread / 2, length, -k, fern);
      this.spine(x, y, a + spread / 2, length, k, fern);
    } else {
      const arms = 6;
      const a = rand(0, TAU);
      const fern = { ...this.fern(rand(24, 52)), barbAngle: Math.PI / 3 };
      const length = small ? rand(30, 70) : rand(70, 170);
      for (let i = 0; i < arms; i++) this.spine(x, y, a + (i / arms) * TAU, length * rand(0.85, 1.1), 0, fern);
    }
    this.onSeed(x / this.w);
    return true;
  }

  private branch(tip: Tip): void {
    const order = tip.order + 1;
    const f = tip.fern;
    const a = tip.a + tip.side * (order === 1 ? f.barbAngle : f.subAngle) + rand(-0.04, 0.04);
    const share = tip.left / tip.total; // 1 at the base, 0 at the end: branches get shorter towards the end
    const length = order === 1 ? f.barbMax * (0.18 + 0.82 * share ** 0.8) * rand(0.85, 1.15) : 3 + f.subMax * share * rand(0.7, 1.2);
    this.tips.push({
      x: tip.x + Math.cos(a) * CELL * 1.3,
      y: tip.y + Math.sin(a) * CELL * 1.3,
      a,
      k: order === 1 ? -tip.side * rand(0, 0.004) : 0,
      left: length,
      total: length,
      order,
      id: this.ids++,
      parent: tip.id,
      next: order === 1 ? rand(3, 6) : Infinity,
      side: Math.random() < 0.5 ? 1 : -1,
      speed: tip.speed * (order === 1 ? 0.62 : 0.75),
      owed: 0,
      fern: f,
    });
  }

  // One step forward. Returns false when the tip is done.
  private advance(tip: Tip): boolean {
    tip.a += tip.k * STEP + rand(-0.012, 0.012) * (tip.order === 0 ? 1 : 0.5);
    const dx = Math.cos(tip.a);
    const dy = Math.sin(tip.a);
    const nx = tip.x + dx * STEP;
    const ny = tip.y + dy * STEP;
    if (!this.inside(nx, ny)) return false;
    const ahead = this.at(tip.x + dx * CELL * 1.9, tip.y + dy * CELL * 1.9);
    if (ahead !== 0 && ahead !== tip.id && ahead !== tip.parent) return false;
    if (this.wet.length > 0 && this.isWet(nx, ny)) return false;
    (this.segments[tip.order] as number[]).push(tip.x, tip.y, nx, ny);
    const cell = Math.floor(ny / CELL) * this.cols + Math.floor(nx / CELL);
    if (this.grid[cell] === 0) this.grid[cell] = tip.id;
    tip.x = nx;
    tip.y = ny;
    tip.left -= STEP;
    if (tip.order < 2) {
      tip.next -= STEP;
      if (tip.next <= 0) {
        this.branch(tip);
        tip.next = (tip.order === 0 ? tip.fern.barbGap : tip.fern.subGap) * 0.5 * rand(0.85, 1.15);
        tip.side = -tip.side;
      }
    }
    return tip.left > 0;
  }

  private stroke(c: Ctx, points: readonly number[], width: number, style: string): void {
    if (points.length === 0) return;
    c.strokeStyle = style;
    c.lineWidth = width;
    c.beginPath();
    for (let i = 0; i < points.length; i += 4) {
      c.moveTo(points[i] as number, points[i + 1] as number);
      c.lineTo(points[i + 2] as number, points[i + 3] as number);
    }
    c.stroke();
  }

  private paint(): void {
    const [spines, barbs, subs] = this.segments as [number[], number[], number[]];
    this.stroke(this.maskCtx, spines, 16, 'rgba(255,255,255,0.8)');
    this.stroke(this.maskCtx, barbs, 12, 'rgba(255,255,255,0.6)');
    this.stroke(this.maskCtx, subs, 7, 'rgba(255,255,255,0.4)');
    this.stroke(this.iceCtx, spines, 5, 'rgba(214,236,255,0.1)');
    this.stroke(this.iceCtx, spines, 1.7, 'rgba(246,251,255,0.95)');
    this.stroke(this.iceCtx, barbs, 1.15, 'rgba(240,248,255,0.78)');
    this.stroke(this.iceCtx, subs, 0.8, 'rgba(232,244,255,0.5)');
    spines.length = 0;
    barbs.length = 0;
    subs.length = 0;
  }

  /** dt in seconds, now in seconds. */
  update(dt: number, now: number): void {
    // Wet patches freeze again from their rim.
    for (let i = this.wet.length - 1; i >= 0; i--) {
      const z = this.wet[i] as Wet;
      if (now < z.until) continue;
      this.wet.splice(i, 1);
      this.refreeze(z);
    }
    for (let i = this.tips.length - 1; i >= 0; i--) {
      const tip = this.tips[i] as Tip;
      tip.owed += tip.speed * dt;
      let alive = true;
      while (alive && tip.owed >= STEP) {
        tip.owed -= STEP;
        alive = this.advance(tip);
      }
      if (!alive) {
        this.tips[i] = this.tips[this.tips.length - 1] as Tip;
        this.tips.pop();
      }
    }
    this.paint();

    // New crystals: quickly at first, then as often as the size of the pane asks for.
    if (this.full) return;
    this.sinceSeed += dt;
    const area = (this.w * this.h) / 1.2e6;
    const every = (this.started < 5 ? 0.25 : 1.15) / Math.max(0.5, area);
    let spines = 0;
    for (const t of this.tips) if (t.order === 0) spines++;
    if (this.sinceSeed < every && spines > 0) return;
    if (spines > 9 * Math.max(1, area)) return;
    this.sinceSeed = 0;
    let found = false;
    for (let attempt = 0; attempt < 14 && !found; attempt++) found = this.seed();
    if (found) {
      this.misses = 0;
      this.started++;
    } else if (++this.misses > 12 && this.tips.length === 0) this.full = true;
  }

  /** Warm breath on the glass at a point: the frost within r goes, a little more every call. */
  melt(x: number, y: number, r: number, now: number): void {
    for (const [c, strength] of [
      [this.iceCtx, 0.3],
      [this.maskCtx, 0.22],
    ] as const) {
      const g = c.createRadialGradient(x, y, r * 0.35, x, y, r);
      g.addColorStop(0, `rgba(0,0,0,${strength})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      c.globalCompositeOperation = 'destination-out';
      c.fillStyle = g;
      c.fillRect(x - r, y - r, r * 2, r * 2);
      c.globalCompositeOperation = 'source-over';
    }
    const inner = r * 0.8;
    const x0 = clamp(Math.floor((x - inner) / CELL), 0, this.cols - 1);
    const x1 = clamp(Math.ceil((x + inner) / CELL), 0, this.cols - 1);
    const y0 = clamp(Math.floor((y - inner) / CELL), 0, this.rows - 1);
    const y1 = clamp(Math.ceil((y + inner) / CELL), 0, this.rows - 1);
    for (let cy = y0; cy <= y1; cy++) {
      for (let cx = x0; cx <= x1; cx++) {
        if ((cx * CELL - x) ** 2 + (cy * CELL - y) ** 2 < inner * inner) this.grid[cy * this.cols + cx] = 0;
      }
    }
    // The patch stays wet for a moment after the last breath.
    const near = this.wet.find((z) => (z.x - x) ** 2 + (z.y - y) ** 2 < (r * 0.4) ** 2);
    if (near !== undefined) near.until = now + 1.6;
    else this.wet.push({ x, y, r, until: now + 1.6 });
    this.full = false;
    this.misses = 0;
  }

  private refreeze(z: Wet): void {
    let made = 0;
    for (let i = 0; i < 16 && made < 4; i++) {
      const a = rand(0, TAU);
      const ex = z.x + Math.cos(a) * z.r * 0.95;
      const ey = z.y + Math.sin(a) * z.r * 0.95;
      const sx = z.x + Math.cos(a) * z.r * 0.74;
      const sy = z.y + Math.sin(a) * z.r * 0.74;
      if (!this.frozenNear(ex, ey, 5) || !this.clear(sx, sy, 4) || this.isWet(sx, sy)) continue;
      this.spine(sx, sy, a + Math.PI + rand(-0.9, 0.9), z.r * rand(0.8, 1.7), rand(-0.008, 0.008), this.fern(z.r * rand(0.4, 0.8)));
      made++;
    }
    if (made > 0) this.onSeed(z.x / this.w);
  }

  /** A running drop clears a thin track. */
  erase(x: number, y: number, r: number): void {
    for (const c of [this.iceCtx, this.maskCtx]) {
      c.globalCompositeOperation = 'destination-out';
      c.fillStyle = 'rgba(0,0,0,0.9)';
      c.beginPath();
      c.arc(x, y, r, 0, TAU);
      c.fill();
      c.globalCompositeOperation = 'source-over';
    }
    for (let dy = -r; dy <= r; dy += CELL) {
      for (let dx = -r; dx <= r; dx += CELL) {
        const cx = Math.floor((x + dx) / CELL);
        const cy = Math.floor((y + dy) / CELL);
        if (cx >= 0 && cy >= 0 && cx < this.cols && cy < this.rows) this.grid[cy * this.cols + cx] = 0;
      }
    }
  }

  /** A drop that froze where it stood. */
  pearl(x: number, y: number, r: number): void {
    const c = this.iceCtx;
    c.fillStyle = 'rgba(240,248,255,0.8)';
    c.beginPath();
    c.arc(x, y, r * 0.8, 0, TAU);
    c.fill();
    const cx = Math.floor(x / CELL);
    const cy = Math.floor(y / CELL);
    if (cx >= 0 && cy >= 0 && cx < this.cols && cy < this.rows && this.grid[cy * this.cols + cx] === 0) this.grid[cy * this.cols + cx] = this.ids++;
  }

  /** A random frozen point, for a sparkle, or null if the try missed. */
  glint(): [number, number] | null {
    const x = rand(this.pad, this.w - this.pad);
    const y = rand(this.pad, this.h - this.pad);
    return this.at(x, y) > 0 ? [x, y] : null;
  }

  get growing(): number {
    return this.tips.length;
  }
}
