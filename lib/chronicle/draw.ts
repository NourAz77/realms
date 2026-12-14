/**
 * Canvas helpers for the style test. Everything draws at 1 canvas pixel per
 * art pixel; the canvas is scaled up with CSS (image-rendering: pixelated).
 */

import { PALETTES, type Palette, type Realm } from "./palette";
import {
  ARM,
  CORPSE,
  CORPSE_STUMP,
  ENTRAILS,
  HEAD,
  HERALD,
  HERALD_GORE,
  HERO_BOB_ROWS,
  HERO_DOWN,
  HERO_GORE,
  HERO_UP,
  SKULL,
  stamp,
  type Grid,
} from "./sprites";

export const TILE = 16;
export const ROOM_W = 16; // tiles
export const ROOM_H = 10;
const W = ROOM_W * TILE;
const H = ROOM_H * TILE;

export interface SceneOptions {
  hood: boolean;
}

type Ctx = CanvasRenderingContext2D;

/** Small deterministic RNG so tiles look the same every frame. */
export function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function px(ctx: Ctx, x: number, y: number, color: string, w = 1, h = 1) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
}

/** Draw a grid. Rows before `splitRow` are shifted by `dy` (idle breathing). */
export function sprite(ctx: Ctx, grid: Grid, pal: Palette, x: number, y: number, dy = 0, splitRow = Infinity) {
  grid.forEach((row, ry) => {
    for (let rx = 0; rx < row.length; rx++) {
      const role = row[rx];
      if (role === ".") continue;
      const color = pal[role];
      if (color) px(ctx, x + rx, y + ry + (ry < splitRow ? dy : 0), color);
    }
  });
}

export function shadow(ctx: Ctx, cx: number, y: number, w: number) {
  ctx.fillStyle = "rgba(0,0,0,0.22)";
  ctx.fillRect(Math.round(cx - w / 2 + 2), y, w - 4, 1);
  ctx.fillRect(Math.round(cx - w / 2), y + 1, w, 1);
  ctx.fillRect(Math.round(cx - w / 2 + 2), y + 2, w - 4, 1);
}

export function heroGrid(realm: Realm, hood: boolean): Grid {
  const base = hood ? HERO_UP : HERO_DOWN;
  return realm === "ashen" ? stamp(base, HERO_GORE) : base;
}

export function heraldGrid(realm: Realm): Grid {
  return realm === "ashen" ? stamp(HERALD, HERALD_GORE) : HERALD;
}

/* ------------------------------------------------------------------ */
/* Tiles                                                               */
/* ------------------------------------------------------------------ */

export function floorTile(ctx: Ctx, pal: Palette, tx: number, ty: number) {
  const r = rng(tx * 73 + ty * 131 + 7);
  const ox = tx * TILE;
  const oy = ty * TILE;
  px(ctx, ox, oy, pal.d, TILE, TILE);
  for (let i = 0; i < 18; i++) {
    const v = r();
    px(ctx, ox + Math.floor(r() * TILE), oy + Math.floor(r() * TILE), v < 0.55 ? pal.D : pal.l);
  }
  if (r() < 0.35) {
    const x = ox + 2 + Math.floor(r() * 11);
    const y = oy + 2 + Math.floor(r() * 11);
    px(ctx, x, y, pal.D, 2, 1);
    px(ctx, x, y + 1, pal.n, 2, 1);
  }
}

export function wallTile(ctx: Ctx, pal: Palette, tx: number, ty: number, base: boolean) {
  const r = rng(tx * 97 + ty * 59 + 3);
  const ox = tx * TILE;
  const oy = ty * TILE;
  px(ctx, ox, oy, pal.j, TILE, TILE);
  for (let row = 0; row < 2; row++) {
    const y = oy + row * 8;
    const offset = (ty * 2 + row) % 2 === 0 ? 0 : 4;
    for (let bx = -offset; bx < TILE; bx += 8) {
      const x0 = Math.max(ox + bx, ox);
      const x1 = Math.min(ox + bx + 7, ox + TILE);
      if (x1 <= x0) continue;
      px(ctx, x0, y, pal.g, x1 - x0, 7);
      px(ctx, x0, y + 6, pal.n, x1 - x0, 1);
      if (r() < 0.5) px(ctx, x0 + 1 + Math.floor(r() * Math.max(1, x1 - x0 - 2)), y + 2, pal.n);
    }
  }
  if (base) {
    px(ctx, ox, oy + 12, pal.n, TILE, 3);
    px(ctx, ox, oy + 15, pal.j, TILE, 1);
  }
}

/* ------------------------------------------------------------------ */
/* Props                                                               */
/* ------------------------------------------------------------------ */

export function banner(ctx: Ctx, pal: Palette, x: number, y: number, realm: Realm) {
  const r = rng(x * 13 + 5);
  const w = 12;
  const h = 28;
  px(ctx, x - 1, y, pal.t, w + 2, 2);
  for (let yy = 2; yy < h; yy++) {
    for (let xx = 0; xx < w; xx++) {
      const tail = yy >= h - 4 && Math.abs(xx - (w - 1) / 2) < (yy - (h - 4)) * 1.5;
      if (tail) continue;
      if (realm === "ashen" && (yy > h - 10 ? r() < 0.4 : r() < 0.07)) continue;
      const edge = xx === 0 || xx === w - 1;
      px(ctx, x + xx, y + yy, edge ? pal.t : xx > w - 4 ? pal.F : pal.f);
    }
  }
  const cx = x + w / 2 - 0.5;
  const cy = y + 11;
  for (let i = -3; i <= 3; i++) {
    const span = 3 - Math.abs(i);
    for (let j = -span; j <= span; j++) {
      const ring = Math.abs(j) === span;
      px(ctx, cx + j, cy + i, ring ? pal.t : realm === "gilded" ? pal.c : pal.z);
    }
  }
  if (realm === "ashen") {
    for (let i = 0; i < 11; i++) px(ctx, x + 3, y + 14 + i, i < 7 ? pal.R : pal.B);
    for (let i = 0; i < 7; i++) px(ctx, x + 8, y + 16 + i, pal.z);
  }
}

export function torch(ctx: Ctx, pal: Palette, x: number, y: number, t: number, realm: Realm) {
  px(ctx, x + 2, y + 6, pal.M, 3, 1);
  px(ctx, x + 3, y + 7, pal.M, 1, 5);
  px(ctx, x + 1, y + 5, pal.m, 5, 1);
  const f = Math.floor(t / 140) % 3;
  const tall = [5, 6, 4][f];
  for (let i = 0; i < tall; i++) {
    const half = Math.max(0, Math.floor((tall - i) / 2));
    const sway = i > 2 ? [0, 1, -1][f] : 0;
    for (let j = -half; j <= half; j++) {
      const c = Math.abs(j) === half && half > 0 ? pal.r : i < 2 ? pal.y : pal.Y;
      px(ctx, x + 3 + j + sway, y + 4 - i, c);
    }
  }
  const g = ctx.createRadialGradient(x + 3.5, y + 2, 0, x + 3.5, y + 2, 24);
  g.addColorStop(0, realm === "gilded" ? "rgba(255,226,150,0.28)" : "rgba(230,60,20,0.28)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(x - 24, y - 22, 52, 48);
}

/** Tournament bracket board on the wall: the arena's live bracket. */
export function bracketBoard(ctx: Ctx, pal: Palette, x: number, y: number, t: number, realm: Realm) {
  const w = 30;
  const h = 20;
  px(ctx, x - 1, y - 1, pal.o, w + 2, h + 2);
  px(ctx, x, y, pal.a, w, h);
  px(ctx, x, y, pal.t, w, 1);
  px(ctx, x, y + h - 1, pal.t, w, 1);
  const line = realm === "gilded" ? pal.f : pal.m;
  const rows = [3, 7, 11, 15];
  rows.forEach((ry) => px(ctx, x + 2, y + ry, line, 6, 1));
  [5, 13].forEach((ry, i) => {
    px(ctx, x + 8, y + rows[i * 2], line, 1, 5);
    px(ctx, x + 8, y + ry, line, 7, 1);
  });
  px(ctx, x + 15, y + 5, line, 1, 9);
  px(ctx, x + 15, y + 9, line, 7, 1);
  const on = Math.floor(t / 500) % 2 === 0;
  px(ctx, x + 23, y + 8, on ? (realm === "gilded" ? pal.c : pal.R) : pal.t, 4, 3);
  if (realm === "ashen") {
    // bloody handprint smeared across the bracket
    px(ctx, x + 3, y + 2, pal.R, 4, 3);
    px(ctx, x + 2, y + 1, pal.z, 1, 2);
    px(ctx, x + 4, y + 0, pal.z, 1, 2);
    px(ctx, x + 6, y + 1, pal.z, 1, 2);
    for (let i = 0; i < 12; i++) px(ctx, x + 4 + Math.floor(i / 4), y + 5 + i, i < 8 ? pal.z : pal.B);
    px(ctx, x + 20, y + 14, pal.B, 5, 2);
  }
}

export function bloodPool(ctx: Ctx, pal: Palette, cx: number, cy: number, rx: number, ry: number, seed: number) {
  const r = rng(seed);
  for (let y = -ry; y <= ry; y++) {
    for (let x = -rx; x <= rx; x++) {
      const d = (x * x) / (rx * rx) + (y * y) / (ry * ry);
      if (d > 1 + r() * 0.35) continue;
      px(ctx, cx + x, cy + y, d < 0.35 ? pal.R : d < 0.75 ? pal.z : pal.B);
    }
  }
  for (let i = 0; i < 12; i++) {
    const a = r() * Math.PI * 2;
    const dist = 1.2 + r() * 0.9;
    px(ctx, cx + Math.cos(a) * rx * dist, cy + Math.sin(a) * ry * dist, pal.z);
  }
}

/** Splatter on the wall with drips that keep running. */
export function wallSplatter(ctx: Ctx, pal: Palette, x: number, y: number, seed: number, t: number) {
  bloodPool(ctx, pal, x, y, 3, 3, seed);
  const r = rng(seed + 1);
  for (let i = 0; i < 4; i++) {
    const dx = x - 2 + Math.floor(r() * 5);
    const len = 4 + Math.floor(r() * 8);
    for (let j = 0; j < len; j++) px(ctx, dx, y + 2 + j, j < len - 2 ? pal.z : pal.B);
    // a fresh drop sliding down each run
    const drop = Math.floor((t / (110 + i * 30)) % (len + 6));
    if (drop < len) px(ctx, dx, y + 2 + drop, pal.R);
  }
}

/** A drag trail of blood: someone was pulled away. */
export function dragTrail(ctx: Ctx, pal: Palette, x0: number, y0: number, x1: number, y1: number) {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
  const r = rng(x0 * 7 + y0);
  let wobble = 0;
  for (let i = 0; i <= steps; i++) {
    const k = i / steps;
    wobble += (r() - 0.5) * 0.6;
    wobble = Math.max(-2, Math.min(2, wobble));
    const x = x0 + (x1 - x0) * k;
    const y = y0 + (y1 - y0) * k + wobble;
    // the smear thins out the further the body was dragged
    const w = Math.max(1, Math.round(4 * (1 - k) + r() * 1.5));
    for (let j = 0; j < w; j++) {
      if (r() < 0.12 + k * 0.4) continue;
      px(ctx, x, y + j - w / 2, j === 0 || j === w - 1 ? pal.B : r() < 0.3 ? pal.R : pal.z);
    }
  }
}

/** A severed head on a pike, still dripping. */
export function pike(ctx: Ctx, pal: Palette, x: number, y: number, t: number) {
  px(ctx, x + 4, y + 9, pal.M, 2, 30);
  px(ctx, x + 3, y + 38, pal.M, 4, 1);
  sprite(ctx, HEAD, pal, x, y);
  for (let i = 0; i < 9; i++) px(ctx, x + 4, y + 10 + i, i < 6 ? pal.R : pal.z);
  for (let i = 0; i < 5; i++) px(ctx, x + 5, y + 10 + i, pal.z);
  const drip = Math.floor(t / 80) % 22;
  px(ctx, x + 4 + (drip % 2), y + 19 + drip, pal.R);
  bloodPool(ctx, pal, x + 5, y + 39, 3, 1, x + y);
}

/** Arterial spurt from the corpse's neck, pulsing with a heartbeat. */
export function spurt(ctx: Ctx, pal: Palette, sx: number, sy: number, t: number) {
  const beat = 1100;
  const phase = t % beat;
  if (phase > 650) return;
  const r = rng(Math.floor(t / beat));
  for (let k = 0; k < 14; k++) {
    const life = phase / 650 - k * 0.04;
    if (life < 0 || life > 1) continue;
    const vx = 18 + r() * 10;
    const vy = 16 + r() * 10;
    const x = sx - vx * life;
    const y = sy - vy * life + 30 * life * life;
    px(ctx, x, y, k % 3 === 0 ? pal.z : pal.R);
  }
}

/* ------------------------------------------------------------------ */
/* Particles                                                           */
/* ------------------------------------------------------------------ */

export function particles(ctx: Ctx, pal: Palette, t: number, realm: Realm, W = ROOM_W * TILE, H = ROOM_H * TILE, ox = 0, oy = 0) {
  ctx.save();
  ctx.translate(ox, oy);
  const r = rng(42);
  for (let i = 0; i < 30 + Math.floor((W * H) / 2000); i++) {
    const sx = r() * W;
    const speed = 0.006 + r() * 0.01;
    const phase = r() * 1000;
    if (realm === "gilded") {
      const y = ((t * speed + phase) % (H + 10)) - 5;
      const x = (sx + Math.sin((t + phase) / 700) * 8 + W) % W;
      px(ctx, x, y, i % 3 === 0 ? pal.p : i % 2 ? "#a78bfa" : pal.c, i % 4 === 0 ? 2 : 1, 1);
    } else {
      const y = H - ((t * speed * 1.4 + phase) % (H + 10));
      const x = (sx + Math.sin((t + phase) / 400) * 4 + W) % W;
      px(ctx, x, y, i % 3 === 0 ? pal.Y : pal.r);
    }
  }
  if (realm === "ashen") {
    ctx.fillStyle = "rgba(170,20,20,0.4)";
    const rr = rng(9);
    for (let i = 0; i < 55; i++) {
      const x = rr() * W;
      const y = (t * 0.12 + rr() * H) % H;
      ctx.fillRect(Math.round(x), Math.round(y), 1, 3);
    }
  }
  ctx.restore();
}

/* ------------------------------------------------------------------ */
/* Scene                                                               */
/* ------------------------------------------------------------------ */

export function drawArena(ctx: Ctx, realm: Realm, t: number, opts: SceneOptions) {
  const pal = PALETTES[realm];
  const ashen = realm === "ashen";
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, W, H);

  for (let ty = 0; ty < ROOM_H; ty++) {
    for (let tx = 0; tx < ROOM_W; tx++) {
      if (ty < 3) wallTile(ctx, pal, tx, ty, ty === 2);
      else floorTile(ctx, pal, tx, ty);
    }
  }

  // wall: banners, the live bracket, torches
  banner(ctx, pal, 96, 4, realm);
  banner(ctx, pal, 148, 4, realm);
  bracketBoard(ctx, pal, 114, 10, t, realm);
  torch(ctx, pal, 82, 18, t, realm);
  torch(ctx, pal, 166, 18, t, realm);

  if (ashen) {
    wallSplatter(ctx, pal, 70, 34, 11, t);
    wallSplatter(ctx, pal, 196, 26, 12, t);
    wallSplatter(ctx, pal, 230, 38, 13, t);

    // floor: pools, a drag trail, body parts
    bloodPool(ctx, pal, 186, 112, 16, 6, 21);
    bloodPool(ctx, pal, 58, 128, 7, 3, 22);
    bloodPool(ctx, pal, 132, 84, 5, 2, 23);
    bloodPool(ctx, pal, 150, 100, 4, 2, 24);
    dragTrail(ctx, pal, 200, 112, W, 98);
    dragTrail(ctx, pal, 30, 140, 60, 128);

    sprite(ctx, CORPSE, pal, 172, 104);
    spurt(ctx, pal, 172 + CORPSE_STUMP.x, 104 + CORPSE_STUMP.y, t);
    sprite(ctx, HEAD, pal, 150, 112);
    sprite(ctx, ARM, pal, 44, 122);
    sprite(ctx, ENTRAILS, pal, 132, 96);
    sprite(ctx, SKULL, pal, 22, 104);
    sprite(ctx, SKULL, pal, 30, 108);
    sprite(ctx, SKULL, pal, 26, 101);

    pike(ctx, pal, 14, 44, t);
    pike(ctx, pal, 232, 48, t + 600);
  }

  // characters (idle breathing every ~600ms)
  const bob = Math.floor(t / 600) % 2;

  const heroX = 82;
  const heroY = 60;
  shadow(ctx, heroX + 12, heroY + 30, 16);
  sprite(ctx, heroGrid(realm, opts.hood), pal, heroX, heroY, bob, HERO_BOB_ROWS);

  const herX = 136;
  const herY = 56;
  shadow(ctx, herX + 12, herY + 30, 16);
  // the dead herald sways instead of breathing
  sprite(ctx, heraldGrid(realm), pal, herX + (ashen ? Math.floor(t / 900) % 2 : 0), herY, ashen ? 0 : 1 - bob, 27);
  if (ashen) {
    // blood still running from the throat into a pool at the Herald's feet
    const d = Math.floor(t / 70) % 14;
    px(ctx, herX + 12, herY + 17 + d, pal.R);
    bloodPool(ctx, pal, herX + 13, herY + 32, 7, 2, 31);
  }

  // talk prompt above the herald
  if (Math.floor(t / 400) % 2 === 0) {
    px(ctx, herX + 11, herY - 8, pal.o, 3, 5);
    px(ctx, herX + 12, herY - 7, ashen ? pal.R : pal.t, 1, 2);
    px(ctx, herX + 12, herY - 4, ashen ? pal.R : pal.t, 1, 1);
  }

  particles(ctx, pal, t, realm);

  if (ashen) {
    const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, W * 0.62);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(1, "rgba(30,0,0,0.65)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }
}

/** Draw a single 24×32 character (for the zoomed sprite sheet). */
export function drawSheetSprite(ctx: Ctx, which: "hero" | "herald", realm: Realm, hood: boolean) {
  const pal = PALETTES[realm];
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, 24, 32);
  sprite(ctx, which === "hero" ? heroGrid(realm, hood) : heraldGrid(realm), pal, 0, 0);
}
