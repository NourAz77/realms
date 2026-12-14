/**
 * Props: everything that stands in the world and is y-sorted with the
 * characters. Props that never move are drawn once into a small offscreen
 * canvas per realm and blitted; animated ones draw every frame.
 * Every function takes the anchor (x, y) = the centre of the prop's base.
 */

import type { Palette, Realm } from "../palette";
import { ARM, HEAD, SKULL } from "../sprites";
import { bloodPool, pike as pikeDraw, px, rng, shadow, sprite } from "../draw";
import { GROUND } from "./tiles";
import type { Entity } from "./world";

type Ctx = CanvasRenderingContext2D;

const VIOLET = "#a78bfa";

/* ------------------------------------------------------------------ */
/* Cache                                                               */
/* ------------------------------------------------------------------ */

const cache = new Map<string, { c: HTMLCanvasElement; ox: number; oy: number }>();

/** Draw once into a w×h canvas whose anchor sits at (ox, oy), then reuse it. */
function cached(ctx: Ctx, key: string, x: number, y: number, w: number, h: number, ox: number, oy: number, draw: (c: Ctx) => void) {
  let hit = cache.get(key);
  if (!hit) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const cc = c.getContext("2d")!;
    cc.imageSmoothingEnabled = false;
    draw(cc);
    hit = { c, ox, oy };
    cache.set(key, hit);
  }
  ctx.drawImage(hit.c, Math.round(x - hit.ox), Math.round(y - hit.oy));
}

/* ------------------------------------------------------------------ */
/* Shape helpers                                                       */
/* ------------------------------------------------------------------ */

/** Union of circles, shaded light (top-left) to dark (bottom-right), with an outline. */
function blob(ctx: Ctx, circles: Array<[number, number, number]>, [dark, mid, light]: string[], outline: string, seed: number) {
  const r = rng(seed);
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const [cx, cy, rad] of circles) {
    x0 = Math.min(x0, cx - rad - 1);
    y0 = Math.min(y0, cy - rad - 1);
    x1 = Math.max(x1, cx + rad + 1);
    y1 = Math.max(y1, cy + rad + 1);
  }
  const W = x1 - x0 + 1;
  const H = y1 - y0 + 1;
  const mask = new Uint8Array(W * H);
  for (let yy = 0; yy < H; yy++) {
    for (let xx = 0; xx < W; xx++) {
      const X = x0 + xx;
      const Y = y0 + yy;
      for (const [cx, cy, rad] of circles) {
        if (Math.hypot(X - cx, Y - cy) <= rad + (r() - 0.5) * 1.2) {
          mask[yy * W + xx] = 1;
          break;
        }
      }
    }
  }
  const [mcx, mcy, mr] = circles[0];
  for (let yy = 0; yy < H; yy++) {
    for (let xx = 0; xx < W; xx++) {
      if (!mask[yy * W + xx]) continue;
      const edge = !mask[yy * W + xx - 1] || !mask[yy * W + xx + 1] || !mask[(yy - 1) * W + xx] || !mask[(yy + 1) * W + xx];
      const X = x0 + xx;
      const Y = y0 + yy;
      let c = mid;
      const k = (X - mcx + (Y - mcy)) / mr;
      if (k > 0.55 + (r() - 0.5) * 0.3) c = dark;
      else if (k < -0.6 + (r() - 0.5) * 0.3) c = light;
      px(ctx, X, Y, edge ? outline : c);
    }
  }
}

function outlineRect(ctx: Ctx, x: number, y: number, w: number, h: number, fill: string, line: string) {
  px(ctx, x, y, line, w, h);
  px(ctx, x + 1, y + 1, fill, w - 2, h - 2);
}

/* ------------------------------------------------------------------ */
/* Trees                                                               */
/* ------------------------------------------------------------------ */

const CANOPIES = [
  ["#9a6f1c", "#e0b54a", "#f5d27a"], // gold
  ["#4c1d95", "#6d28d9", VIOLET], // violet
  ["#b9b3c9", "#ede9fe", "#fbf6ea"], // white blossom
];

function tree(ctx: Ctx, pal: Palette, realm: Realm, x: number, y: number, v: number) {
  if (realm === "gilded") {
    // white birch trunk
    px(ctx, x - 3, y - 15, pal.o, 6, 15);
    px(ctx, x - 2, y - 15, "#f4ecd8", 4, 14);
    px(ctx, x + 1, y - 15, "#d9ccae", 1, 14);
    [4, 8, 12].forEach((d) => px(ctx, x - 2 + (d % 3), y - d, "#7d7194", 2, 1));
    px(ctx, x - 4, y - 1, pal.o, 8, 1);
    const cols = CANOPIES[v % 3];
    blob(ctx, [[x, y - 25, 11], [x - 7, y - 20, 7], [x + 7, y - 19, 7], [x + 2, y - 32, 6]], cols, pal.o, v * 31 + 7);
    const r = rng(v * 13 + 1);
    for (let i = 0; i < 7; i++) {
      const fx = x - 9 + Math.floor(r() * 18);
      const fy = y - 33 + Math.floor(r() * 18);
      px(ctx, fx, fy, v % 3 === 2 ? "#be185d" : v % 3 === 1 ? "#fbf6ea" : "#fbf6ea");
    }
  } else {
    // dead black tree
    const bark = "#1a1210";
    const hi = "#2e231c";
    px(ctx, x - 2, y - 22, bark, 5, 22);
    px(ctx, x - 1, y - 22, hi, 1, 20);
    px(ctx, x - 4, y - 2, bark, 9, 2);
    const branch = (x0: number, y0: number, dx: number, len: number) => {
      for (let i = 0; i < len; i++) px(ctx, x0 + Math.round(dx * i), y0 - i, bark, 2, 1);
    };
    branch(x - 1, y - 18, -0.9, 10);
    branch(x + 1, y - 21, 0.8, 11);
    branch(x, y - 22, -0.2, 10);
    branch(x - 6, y - 25, -0.6, 4);
    branch(x + 6, y - 27, 0.5, 4);
    if (v % 5 === 0) {
      // a hanged body
      const hx = x + 7;
      px(ctx, hx, y - 28, "#9a8e78", 1, 7);
      sprite(ctx, HEAD, pal, hx - 5, y - 22);
      px(ctx, hx - 3, y - 12, pal.o, 7, 11);
      px(ctx, hx - 2, y - 12, "#2a2522", 5, 10);
      px(ctx, hx - 2, y - 2, "#8a8f8a", 2, 3);
      px(ctx, hx + 1, y - 2, "#8a8f8a", 2, 2);
      for (let i = 0; i < 4; i++) px(ctx, hx, y + 1 + i, i < 2 ? pal.R : pal.z);
      bloodPool(ctx, pal, hx, y + 6, 4, 1, v + 3);
    } else if (v % 5 === 1) {
      // crows
      [[x - 9, y - 27], [x + 9, y - 31], [x + 1, y - 32]].forEach(([cx, cy]) => {
        px(ctx, cx, cy, "#050404", 3, 2);
        px(ctx, cx + 2, cy - 1, "#050404");
        px(ctx, cx + 3, cy, pal.R);
      });
    } else if (v % 5 === 2) {
      // skulls on the branch tips
      sprite(ctx, SKULL, pal, x - 13, y - 33);
      sprite(ctx, SKULL, pal, x + 9, y - 37);
    }
  }
}

/* ------------------------------------------------------------------ */
/* Buildings                                                           */
/* ------------------------------------------------------------------ */

interface HouseOpts {
  roof: [string, string];
  door?: boolean;
  windows?: number;
  chimney?: boolean;
  timber?: boolean;
}

function wallColors(realm: Realm) {
  return realm === "gilded" ? { wall: "#f4ecd8", shade: "#d9ccae", beam: "#6b4426", stone: "#c8bfd8" } : { wall: "#2a2522", shade: "#1a1614", beam: "#120d0a", stone: "#3a3534" };
}

function roofColors(realm: Realm, gilded: [string, string]): [string, string] {
  return realm === "gilded" ? gilded : ["#1a1614", "#0d0b0a"];
}

/** A plastered house seen from the front in ¾ view. */
function house(ctx: Ctx, pal: Palette, realm: Realm, x: number, y: number, w: number, wallH: number, roofH: number, o: HouseOpts, seed: number) {
  const r = rng(seed);
  const c = wallColors(realm);
  const left = Math.round(x - w / 2);
  const top = y - wallH;
  // wall
  px(ctx, left, top, pal.o, w, wallH);
  px(ctx, left + 1, top, c.wall, w - 2, wallH - 1);
  px(ctx, left + w - 5, top, c.shade, 4, wallH - 1);
  px(ctx, left + 1, y - 4, c.stone, w - 2, 3);
  if (o.timber) {
    px(ctx, left + 1, top + 1, c.beam, w - 2, 2);
    for (let bx = left + 1; bx < left + w - 2; bx += 12) px(ctx, bx, top + 1, c.beam, 2, wallH - 5);
  }
  // roof
  const [r1, r2] = roofColors(realm, o.roof);
  const rl = left - 3;
  const rw = w + 6;
  const rt = top - roofH;
  px(ctx, rl, rt, pal.o, rw, roofH + 2);
  for (let yy = 1; yy < roofH + 1; yy++) {
    px(ctx, rl + 1, rt + yy, yy % 4 === 0 ? r2 : r1, rw - 2, 1);
    if (yy % 4 === 2) for (let sx = rl + 2 + ((yy / 4) % 2 ? 3 : 0); sx < rl + rw - 2; sx += 6) px(ctx, sx, rt + yy, r2);
  }
  px(ctx, rl + 1, rt + 1, realm === "gilded" ? "#e0b54a" : "#3a3534", rw - 2, 1); // ridge
  if (o.chimney) {
    const cx = left + w - 12;
    px(ctx, cx, rt - 8, pal.o, 7, 10);
    px(ctx, cx + 1, rt - 7, c.stone, 5, 9);
  }
  // windows
  const n = o.windows ?? 2;
  for (let i = 0; i < n; i++) {
    const wx = Math.round(left + ((i + 1) * w) / (n + 1) - 3 + (o.door && n % 2 === 1 && i === (n - 1) / 2 ? 0 : 0));
    if (o.door && Math.abs(wx + 3 - x) < 9) continue;
    const wy = top + 5;
    px(ctx, wx - 1, wy - 1, pal.o, 8, 8);
    if (realm === "gilded") {
      px(ctx, wx, wy, "#f5c04a", 6, 6);
      px(ctx, wx, wy, "#fff1b8", 3, 3);
      px(ctx, wx + 3, wy, pal.o, 1, 6);
      px(ctx, wx, wy + 3, pal.o, 6, 1);
    } else {
      px(ctx, wx, wy, r() < 0.5 ? "#2a0606" : "#050404", 6, 6);
      // boarded over
      for (let k = 0; k < 6; k++) {
        px(ctx, wx + k, wy + k, "#3a2a1e");
        px(ctx, wx + 5 - k, wy + k, "#3a2a1e");
      }
    }
  }
  // door
  if (o.door) {
    const dw = 10;
    const dh = Math.min(15, wallH - 4);
    const dl = Math.round(x - dw / 2);
    px(ctx, dl - 1, y - dh - 1, pal.o, dw + 2, dh + 1);
    px(ctx, dl, y - dh, realm === "gilded" ? "#7a4a2a" : "#160f0a", dw, dh);
    px(ctx, dl + dw / 2, y - dh, pal.o, 1, dh);
    px(ctx, dl + dw - 3, y - dh / 2, pal.t);
    if (realm === "ashen") {
      // bloody handprints on the door
      px(ctx, dl + 1, y - dh + 3, pal.R, 3, 3);
      px(ctx, dl + 1, y - dh + 1, pal.z, 1, 2);
      px(ctx, dl + 3, y - dh + 1, pal.z, 1, 2);
      for (let k = 0; k < 6; k++) px(ctx, dl + 2, y - dh + 6 + k, pal.z);
    }
  }
  if (realm === "ashen") {
    // holes burned through the roof, scorch on the wall
    for (let i = 0; i < 3; i++) {
      const hx = rl + 4 + Math.floor(r() * (rw - 14));
      const hy = rt + 2 + Math.floor(r() * Math.max(1, roofH - 5));
      px(ctx, hx, hy, "#050404", 5 + Math.floor(r() * 4), 3);
      px(ctx, hx + 1, hy + 3, "#050404", 3, 1);
      px(ctx, hx + 2, hy - 1, "#c2410c");
    }
    for (let i = 0; i < 18; i++) px(ctx, left + 1 + Math.floor(r() * (w - 2)), top + Math.floor(r() * 6), "#0d0b0a");
  }
}

function banner(ctx: Ctx, realm: Realm, x: number, y: number, h: number, color: string, seed: number) {
  const r = rng(seed);
  px(ctx, x, y - 4, "#8f88a3", 1, h + 4);
  for (let yy = 0; yy < h; yy++) {
    if (realm === "ashen" && r() < 0.2) continue;
    const w = yy > h - 3 ? 5 - (yy - (h - 3)) * 2 : 5;
    px(ctx, x + 1, y + yy, realm === "gilded" ? color : "#2a0a0b", Math.max(1, w), 1);
  }
  if (realm === "gilded") px(ctx, x + 2, y + 2, "#e0b54a", 2, 2);
}

function tower(ctx: Ctx, pal: Palette, realm: Realm, x: number, y: number) {
  const w = 36;
  const h = 64;
  const left = x - w / 2;
  const top = y - h;
  px(ctx, left, top, pal.o, w, h);
  for (let yy = 0; yy < h - 1; yy++) {
    const off = Math.floor(yy / 6) % 2 ? 0 : 4;
    for (let xx = 1; xx < w - 1; xx++) {
      const mortar = yy % 6 === 5 || (xx + off) % 8 === 0;
      const shade = xx > w - 8 ? pal.n : xx < 5 ? pal.l ?? pal.g : pal.g;
      px(ctx, left + xx, top + yy, mortar ? pal.j : shade);
    }
  }
  // windows (arched)
  const win = (wx: number, wy: number) => {
    px(ctx, wx - 1, wy - 1, pal.o, 7, 11);
    px(ctx, wx, wy + 1, realm === "gilded" ? "#6d28d9" : "#c2410c", 5, 8);
    px(ctx, wx + 1, wy, realm === "gilded" ? "#6d28d9" : "#c2410c", 3, 1);
    px(ctx, wx + 1, wy + 2, realm === "gilded" ? VIOLET : "#f5c04a", 2, 3);
  };
  win(x - 3, top + 8);
  win(x - 12, top + 26);
  win(x + 6, top + 26);
  // door
  px(ctx, x - 7, y - 17, pal.o, 14, 17);
  px(ctx, x - 6, y - 15, realm === "gilded" ? "#7a4a2a" : "#160f0a", 12, 15);
  px(ctx, x - 4, y - 16, realm === "gilded" ? "#7a4a2a" : "#160f0a", 8, 1);
  px(ctx, x, y - 15, pal.o, 1, 15);
  if (realm === "gilded") {
    // conical lapis roof with a gold star
    for (let yy = 0; yy < 30; yy++) {
      const half = Math.round(((yy + 1) / 30) * 23);
      px(ctx, x - half, top - 30 + yy, pal.o, half * 2, 1);
      if (half > 1) px(ctx, x - half + 1, top - 30 + yy, yy % 5 === 0 ? "#1e2a66" : "#2b3a8b", half * 2 - 2, 1);
      if (half > 3) px(ctx, x + half - 4, top - 30 + yy, "#1e2a66", 3, 1);
    }
    px(ctx, x - 23, top - 1, "#e0b54a", 46, 2);
    const sy = top - 36;
    px(ctx, x, sy - 3, "#f5c04a", 1, 7);
    px(ctx, x - 3, sy, "#f5c04a", 7, 1);
    px(ctx, x - 1, sy - 1, "#fff1b8", 3, 3);
    // stars painted on the roof
    [[x - 8, top - 10], [x + 6, top - 16], [x - 2, top - 21], [x + 12, top - 6]].forEach(([sx, sy2]) => px(ctx, sx, sy2, "#f5c04a"));
  } else {
    // the roof has burned away: charred rafters and smoke stains
    for (let i = -18; i <= 18; i += 6) {
      for (let k = 0; k < 14 - Math.abs(i) / 2; k++) px(ctx, x + i + Math.round(i > 0 ? -k * 0.4 : k * 0.4), top - k, "#0d0b0a", 2, 1);
    }
    for (let i = 0; i < 40; i++) {
      const r = rng(i + 3);
      px(ctx, left + 1 + Math.floor(r() * (w - 2)), top + Math.floor(r() * 14), "#0d0b0a");
    }
    // pages and a body fallen from the top window
    px(ctx, x - 2, top + 20, "#d8cbb0", 3, 2);
    px(ctx, x + 9, top + 40, "#d8cbb0", 2, 2);
    for (let i = 0; i < 18; i++) px(ctx, x - 1, top + 18 + i, i % 4 === 0 ? pal.R : pal.z);
  }
}

function colosseum(ctx: Ctx, pal: Palette, realm: Realm, x: number, y: number) {
  const w = 96;
  const left = x - w / 2;
  const tiers = [
    { y: y - 18, h: 18, inset: 0 },
    { y: y - 34, h: 16, inset: 6 },
    { y: y - 48, h: 14, inset: 12 },
  ];
  for (const t of tiers) {
    const l = left + t.inset;
    const tw = w - t.inset * 2;
    px(ctx, l, t.y, pal.o, tw, t.h);
    px(ctx, l + 1, t.y, pal.g, tw - 2, t.h - 1);
    px(ctx, l + 1, t.y, pal.l ?? pal.g, tw - 2, 1);
    px(ctx, l + tw - 7, t.y, pal.n, 6, t.h - 1);
    for (let ax = l + 4; ax < l + tw - 8; ax += 10) {
      const ah = t.h - 6;
      px(ctx, ax, t.y + 4, pal.o, 7, ah);
      px(ctx, ax + 1, t.y + 5, realm === "gilded" ? "#2a1f3d" : "#050404", 5, ah - 1);
      px(ctx, ax + 2, t.y + 3, pal.o, 3, 1);
    }
    px(ctx, l, t.y + t.h - 2, pal.j, tw, 1);
  }
  // main gate
  px(ctx, x - 9, y - 16, pal.o, 18, 16);
  px(ctx, x - 8, y - 14, realm === "gilded" ? "#2a1f3d" : "#050404", 16, 14);
  for (let i = 0; i < 16; i += 3) px(ctx, x - 8 + i, y - 14, pal.M, 1, 14);
  // banners on top
  [-36, -12, 12, 36].forEach((dx, i) => banner(ctx, realm, x + dx, y - 62, 10, i % 2 ? "#be185d" : "#2b3a8b", 40 + i));
  if (realm === "ashen") {
    // bodies hung from the arches, blood down the stone
    for (let ax = left + 14; ax < left + w - 14; ax += 20) {
      px(ctx, ax + 3, y - 34, "#9a8e78", 1, 4);
      px(ctx, ax + 2, y - 30, "#8a8f8a", 3, 3);
      px(ctx, ax + 1, y - 27, "#2a2522", 5, 7);
      for (let k = 0; k < 10; k++) px(ctx, ax + 3, y - 20 + k, k < 5 ? pal.R : pal.z);
    }
  }
}

function citadel(ctx: Ctx, pal: Palette, realm: Realm, x: number, y: number) {
  const stone = realm === "gilded" ? ["#fbf6ea", "#e5dcc6", "#c8bfd8"] : ["#2a2522", "#1a1614", "#0d0b0a"];
  const dome = realm === "gilded" ? ["#e0b54a", "#b8892b", "#fff1b8"] : ["#353130", "#1a1614", "#5a5552"];
  const block = (l: number, t: number, w: number, h: number) => {
    px(ctx, l, t, pal.o, w, h);
    px(ctx, l + 1, t + 1, stone[0], w - 2, h - 2);
    px(ctx, l + w - 6, t + 1, stone[1], 5, h - 2);
    for (let yy = t + 6; yy < t + h - 1; yy += 6) px(ctx, l + 1, yy, stone[2], w - 2, 1);
    for (let cx = l; cx < l + w; cx += 6) px(ctx, cx, t - 3, pal.o, 4, 3); // crenels
    for (let cx = l; cx < l + w; cx += 6) px(ctx, cx + 1, t - 2, stone[0], 2, 2);
  };
  const domeAt = (cx: number, by: number, r: number) => {
    for (let yy = 0; yy < r; yy++) {
      const half = Math.round(Math.sqrt(r * r - (r - yy) * (r - yy)));
      px(ctx, cx - half - 1, by - r + yy, pal.o, half * 2 + 2, 1);
      px(ctx, cx - half, by - r + yy, yy < 2 ? dome[2] : dome[0], half * 2, 1);
      px(ctx, cx + Math.round(half / 2), by - r + yy, dome[1], Math.ceil(half / 2), 1);
    }
    px(ctx, cx, by - r - 5, pal.o, 1, 5);
    px(ctx, cx - 1, by - r - 6, dome[0], 3, 2);
  };
  block(x - 40, y - 34, 18, 34);
  block(x + 22, y - 34, 18, 34);
  block(x - 24, y - 26, 48, 26);
  block(x - 12, y - 62, 24, 40);
  domeAt(x - 31, y - 37, 7);
  domeAt(x + 31, y - 37, 7);
  domeAt(x, y - 65, 11);
  // gate
  px(ctx, x - 7, y - 16, pal.o, 14, 16);
  px(ctx, x - 6, y - 14, realm === "gilded" ? "#2b3a8b" : "#050404", 12, 14);
  px(ctx, x - 6, y - 14, realm === "gilded" ? "#e0b54a" : "#5a5552", 12, 1);
  // the great window: a scrying crystal (gilded) or an eye (ashen)
  px(ctx, x - 4, y - 52, pal.o, 9, 11);
  if (realm === "gilded") {
    px(ctx, x - 3, y - 51, "#6d28d9", 7, 9);
    px(ctx, x - 1, y - 49, VIOLET, 3, 4);
  } else {
    px(ctx, x - 3, y - 51, "#e8dcc4", 7, 9);
    px(ctx, x - 1, y - 49, "#c42020", 3, 4);
    px(ctx, x, y - 48, "#050404");
    // chains hanging off the walls
    for (const cx of [x - 30, x + 30, x - 16, x + 16]) for (let k = 0; k < 16; k += 2) px(ctx, cx, y - 26 + k, "#5a5552", 1, 1);
    for (let k = 0; k < 20; k++) px(ctx, x - 22 + (k % 3), y - 24 + k, k % 4 ? pal.z : pal.R);
  }
}

function walledGate(ctx: Ctx, pal: Palette, realm: Realm, x: number, y: number, kind: "guild" | "academy") {
  const w = 76;
  const left = x - w / 2;
  if (kind === "guild") {
    // two houses peeking over the wall
    house(ctx, pal, realm, x - 20, y - 16, 28, 14, 10, { roof: ["#be185d", "#8a1043"], windows: 1 }, 11);
    house(ctx, pal, realm, x + 18, y - 18, 30, 16, 12, { roof: ["#6d28d9", "#4c1d95"], windows: 1, chimney: true }, 12);
    px(ctx, left, y - 20, pal.o, w, 20);
    px(ctx, left + 1, y - 19, pal.g, w - 2, 18);
    for (let yy = y - 14; yy < y - 1; yy += 5) px(ctx, left + 1, yy, pal.n, w - 2, 1);
    for (let cx = left; cx < left + w; cx += 6) {
      px(ctx, cx, y - 23, pal.o, 4, 3);
      px(ctx, cx + 1, y - 22, pal.g, 2, 2);
    }
    banner(ctx, realm, left + 6, y - 34, 12, "#be185d", 7);
    banner(ctx, realm, left + w - 10, y - 34, 12, "#be185d", 8);
  } else {
    // tents behind a palisade
    tentShape(ctx, pal, realm, x - 18, y - 14, 26, 18, 21);
    tentShape(ctx, pal, realm, x + 16, y - 16, 28, 20, 22);
    const g = GROUND[realm];
    for (let sx = left; sx < left + w; sx += 4) {
      px(ctx, sx, y - 18, pal.o, 4, 18);
      px(ctx, sx + 1, y - 17, g.wood[0], 2, 17);
      px(ctx, sx + 1, y - 20, g.wood[1], 2, 3);
    }
    px(ctx, left, y - 8, g.wood[2], w, 2);
    banner(ctx, realm, left + 4, y - 32, 12, "#6d28d9", 9);
    banner(ctx, realm, left + w - 8, y - 32, 12, "#6d28d9", 10);
  }
  // gate arch
  px(ctx, x - 9, y - 18, pal.o, 18, 18);
  px(ctx, x - 8, y - 16, realm === "gilded" ? "#2a1f3d" : "#050404", 16, 16);
  px(ctx, x - 10, y - 20, pal.o, 20, 3);
  px(ctx, x - 9, y - 19, pal.t, 18, 1);
  if (realm === "ashen") {
    // heads mounted above the gate
    sprite(ctx, HEAD, pal, x - 15, y - 31);
    sprite(ctx, HEAD, pal, x + 5, y - 31);
    for (let k = 0; k < 10; k++) px(ctx, x - 11, y - 21 + k, k % 3 ? pal.z : pal.R);
  }
}

function campGate(ctx: Ctx, pal: Palette, realm: Realm, x: number, y: number) {
  tentShape(ctx, pal, realm, x + 6, y - 10, 30, 20, 31);
  const g = GROUND[realm];
  px(ctx, x - 16, y - 26, pal.o, 4, 26);
  px(ctx, x - 15, y - 25, g.wood[0], 2, 25);
  px(ctx, x + 12, y - 26, pal.o, 4, 26);
  px(ctx, x + 13, y - 25, g.wood[0], 2, 25);
  px(ctx, x - 19, y - 29, pal.o, 38, 4);
  px(ctx, x - 18, y - 28, g.wood[1], 36, 2);
  // hanging lantern
  px(ctx, x, y - 25, pal.o, 1, 4);
  px(ctx, x - 2, y - 21, pal.o, 5, 5);
  px(ctx, x - 1, y - 20, realm === "gilded" ? "#f5c04a" : "#c42020", 3, 3);
  if (realm === "ashen") {
    px(ctx, x - 8, y - 25, "#9a8e78", 1, 5);
    sprite(ctx, SKULL, pal, x - 12, y - 20);
  }
}

function buildingVariant(ctx: Ctx, pal: Palette, realm: Realm, x: number, y: number, v: string) {
  switch (v) {
    case "tower":
      return tower(ctx, pal, realm, x, y);
    case "workshop":
      return house(ctx, pal, realm, x, y, 56, 30, 16, { roof: ["#9a4a1a", "#6b3010"], door: true, windows: 2, chimney: true, timber: true }, 5);
    case "guild":
      return walledGate(ctx, pal, realm, x, y, "guild");
    case "academy":
      return walledGate(ctx, pal, realm, x, y, "academy");
    case "colosseum":
      return colosseum(ctx, pal, realm, x, y);
    case "citadel":
      return citadel(ctx, pal, realm, x, y);
    case "camp":
      return campGate(ctx, pal, realm, x, y);
    case "tavern":
      house(ctx, pal, realm, x, y, 60, 30, 16, { roof: ["#b8892b", "#8a6a1f"], door: true, windows: 3, chimney: true, timber: true }, 6);
      return tavernSign(ctx, pal, realm, x + 22, y - 32);
    case "house-rose":
      return house(ctx, pal, realm, x, y, 44, 26, 14, { roof: ["#be185d", "#8a1043"], door: true, windows: 2, timber: true }, 7);
    case "house-violet":
      return house(ctx, pal, realm, x, y, 44, 26, 14, { roof: ["#6d28d9", "#4c1d95"], door: true, windows: 2, chimney: true }, 8);
    default:
      return house(ctx, pal, realm, x, y, 44, 26, 14, { roof: ["#2b3a8b", "#1e2a66"], door: true, windows: 2 }, 9);
  }
}

const BUILDING_BOX: Record<string, [number, number, number, number]> = {
  // canvas w, h, anchor x, anchor y
  tower: [52, 112, 26, 108],
  workshop: [70, 72, 35, 68],
  guild: [84, 64, 42, 60],
  academy: [84, 56, 42, 52],
  colosseum: [104, 80, 52, 76],
  citadel: [90, 100, 45, 96],
  camp: [56, 48, 24, 44],
  tavern: [76, 72, 36, 68],
};

function tavernSign(ctx: Ctx, pal: Palette, realm: Realm, x: number, y: number) {
  px(ctx, x, y, pal.o, 10, 1);
  px(ctx, x + 2, y + 1, pal.o, 1, 2);
  px(ctx, x + 7, y + 1, pal.o, 1, 2);
  px(ctx, x, y + 3, pal.o, 10, 8);
  px(ctx, x + 1, y + 4, realm === "gilded" ? "#e0b54a" : "#3a2a1e", 8, 6);
  // a bee (it is BeeFood's tavern)
  px(ctx, x + 3, y + 6, realm === "gilded" ? "#2a1f3d" : "#8b1a1a", 4, 2);
  px(ctx, x + 4, y + 5, realm === "gilded" ? "#fbf6ea" : "#5a5552", 2, 1);
}

/* ------------------------------------------------------------------ */
/* Town furniture                                                      */
/* ------------------------------------------------------------------ */

const BOOKS_G = ["#2b3a8b", "#6d28d9", "#be185d", "#e0b54a", "#f4ecd8", "#4c1d95", "#8a1043"];
const BOOKS_A = ["#2a1a12", "#1a1210", "#3a2a1e", "#4a1214", "#2a2522"];

function shelf(ctx: Ctx, pal: Palette, realm: Realm, x: number, y: number, seed: number) {
  const r = rng(seed);
  const g = GROUND[realm];
  const left = x - 15;
  const top = y - 30;
  px(ctx, left, top, pal.o, 30, 30);
  px(ctx, left + 1, top + 1, g.wood[1], 28, 28);
  for (let s = 0; s < 3; s++) {
    const sy = top + 2 + s * 9;
    px(ctx, left + 2, sy, g.wood[2], 26, 7);
    let bx = left + 2;
    while (bx < left + 27) {
      const bw = 2 + Math.floor(r() * 2);
      const bh = 5 + Math.floor(r() * 3);
      if (realm === "ashen" && r() < 0.3) {
        bx += bw;
        continue;
      }
      const c = realm === "gilded" ? BOOKS_G[Math.floor(r() * BOOKS_G.length)] : BOOKS_A[Math.floor(r() * BOOKS_A.length)];
      px(ctx, bx, sy + 7 - bh, c, bw, bh);
      if (realm === "gilded") px(ctx, bx, sy + 8 - bh, "#e0b54a", bw, 1);
      bx += bw + (r() < 0.2 ? 1 : 0);
    }
    px(ctx, left + 1, sy + 7, g.wood[0], 28, 1);
  }
  if (realm === "ashen") {
    for (let i = 0; i < 26; i++) px(ctx, left + 1 + Math.floor(r() * 28), top + 1 + Math.floor(r() * 10), "#050404");
    px(ctx, left + 6, y - 1, "#d8cbb0", 3, 2);
    px(ctx, left + 20, y, "#d8cbb0", 2, 2);
  }
}

function lectern(ctx: Ctx, pal: Palette, realm: Realm, x: number, y: number) {
  const g = GROUND[realm];
  shadow(ctx, x, y - 1, 14);
  px(ctx, x - 2, y - 12, pal.o, 4, 12);
  px(ctx, x - 1, y - 12, g.wood[0], 2, 11);
  px(ctx, x - 5, y - 2, pal.o, 10, 2);
  px(ctx, x - 7, y - 19, pal.o, 14, 7);
  px(ctx, x - 6, y - 18, g.wood[1], 12, 5);
  // open book
  px(ctx, x - 6, y - 21, realm === "gilded" ? "#fbf6ea" : "#9a8e78", 12, 3);
  px(ctx, x, y - 21, pal.o, 1, 3);
  for (let i = 0; i < 4; i++) {
    px(ctx, x - 5 + i, y - 20, pal.n);
    px(ctx, x + 2 + i, y - 20, pal.n);
  }
  if (realm === "ashen") {
    px(ctx, x - 4, y - 21, pal.R, 3, 2);
    for (let k = 0; k < 8; k++) px(ctx, x - 6, y - 18 + k, pal.z);
  }
}

function anvil(ctx: Ctx, pal: Palette, realm: Realm, x: number, y: number) {
  shadow(ctx, x, y - 1, 18);
  px(ctx, x - 3, y - 6, pal.o, 6, 6);
  px(ctx, x - 2, y - 6, "#353130", 4, 5);
  px(ctx, x - 6, y - 1, pal.o, 12, 1);
  px(ctx, x - 9, y - 11, pal.o, 18, 6);
  px(ctx, x - 8, y - 10, realm === "gilded" ? "#8f88a3" : "#3a3534", 16, 4);
  px(ctx, x - 8, y - 10, realm === "gilded" ? "#c9c4d6" : "#5a5552", 16, 1);
  px(ctx, x - 12, y - 10, pal.o, 4, 3);
  if (realm === "ashen") {
    // chained, with a severed hand still gripping the horn
    for (let k = 0; k < 14; k += 2) px(ctx, x - 10 + k, y - 4 + (k % 4 ? 1 : 0), "#5a5552");
    px(ctx, x + 4, y - 13, "#8a8f8a", 4, 3);
    px(ctx, x + 5, y - 14, "#8a8f8a", 1, 1);
    px(ctx, x + 8, y - 12, pal.R, 2, 2);
    bloodPool(ctx, pal, x + 6, y, 5, 1, 77);
  }
}

function forge(ctx: Ctx, pal: Palette, realm: Realm, x: number, y: number, t: number) {
  const left = x - 15;
  px(ctx, left, y - 22, pal.o, 30, 22);
  px(ctx, left + 1, y - 21, pal.n, 28, 20);
  for (let yy = y - 18; yy < y; yy += 4) px(ctx, left + 1, yy, pal.j, 28, 1);
  px(ctx, x - 5, y - 42, pal.o, 10, 21);
  px(ctx, x - 4, y - 41, pal.n, 8, 20);
  // the mouth of the forge
  px(ctx, x - 9, y - 15, pal.o, 18, 11);
  px(ctx, x - 8, y - 14, "#2a0a04", 16, 9);
  const f = Math.floor(t / 120) % 3;
  for (let i = 0; i < 16; i++) {
    const hgt = 3 + ((i * 7 + f * 3) % 5);
    px(ctx, x - 8 + i, y - 6 - hgt, i % 3 === f ? "#fff1b8" : realm === "gilded" ? "#f5c04a" : "#e04a1a", 1, hgt);
  }
  const g = ctx.createRadialGradient(x, y - 10, 2, x, y - 10, 26);
  g.addColorStop(0, realm === "gilded" ? "rgba(255,190,90,0.35)" : "rgba(230,60,20,0.4)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(x - 26, y - 36, 52, 52);
  if (realm === "ashen") {
    // something is burning in there
    sprite(ctx, SKULL, pal, x - 4, y - 13);
  }
}

function stall(ctx: Ctx, pal: Palette, realm: Realm, x: number, y: number, v: number) {
  const g = GROUND[realm];
  const left = x - 21;
  // counter
  px(ctx, left, y - 12, pal.o, 42, 12);
  px(ctx, left + 1, y - 11, g.wood[0], 40, 10);
  px(ctx, left + 1, y - 11, g.wood[1], 40, 2);
  // goods (gilded: bread, violet grapes, golden pears; never green)
  const r = rng(v * 11 + 3);
  for (let i = 0; i < 6; i++) {
    const gx = left + 3 + i * 6;
    if (realm === "gilded") {
      const kind = (i + v) % 3;
      if (kind === 0) {
        px(ctx, gx, y - 15, "#c08a56", 5, 3);
        px(ctx, gx + 1, y - 15, "#e0b06a", 3, 1);
      } else if (kind === 1) {
        px(ctx, gx + 1, y - 16, "#6d28d9", 3, 2);
        px(ctx, gx + 2, y - 14, "#4c1d95", 2, 2);
      } else {
        px(ctx, gx + 1, y - 16, "#f5c04a", 3, 3);
        px(ctx, gx + 2, y - 17, "#6b4426");
      }
    } else {
      // rotting meat
      px(ctx, gx, y - 15, r() < 0.5 ? "#5e1a24" : "#4a3a2e", 5, 3);
      px(ctx, gx + 1, y - 15, "#2a2420", 2, 1);
    }
  }
  if (realm === "ashen" && v % 2 === 0) sprite(ctx, HEAD, pal, x - 5, y - 22);
  // posts and awning
  px(ctx, left + 1, y - 34, pal.o, 2, 22);
  px(ctx, left + 39, y - 34, pal.o, 2, 22);
  const stripes = realm === "gilded" ? (v % 2 ? ["#be185d", "#fbf6ea"] : ["#2b3a8b", "#e0b54a"]) : ["#1a1614", "#2a0a0b"];
  for (let i = 0; i < 46; i++) {
    const torn = realm === "ashen" && r() < 0.18;
    const len = torn ? 2 + Math.floor(r() * 3) : 8;
    px(ctx, left - 2 + i, y - 38, pal.o, 1, 1);
    px(ctx, left - 2 + i, y - 37, stripes[Math.floor(i / 5) % 2], 1, len);
  }
  px(ctx, left - 2, y - 29, pal.o, 46, 1);
}

function dummy(ctx: Ctx, pal: Palette, realm: Realm, x: number, y: number) {
  const g = GROUND[realm];
  shadow(ctx, x, y - 1, 12);
  px(ctx, x - 1, y - 28, pal.o, 3, 28);
  px(ctx, x, y - 28, g.wood[0], 1, 27);
  if (realm === "gilded") {
    px(ctx, x - 8, y - 20, pal.o, 17, 3);
    px(ctx, x - 7, y - 19, "#d4b86a", 15, 1);
    px(ctx, x - 5, y - 22, pal.o, 11, 12);
    px(ctx, x - 4, y - 21, "#e8d48a", 9, 10);
    px(ctx, x - 4, y - 30, pal.o, 9, 9);
    px(ctx, x - 3, y - 29, "#e8d48a", 7, 7);
    // target
    px(ctx, x - 2, y - 18, "#be185d", 5, 5);
    px(ctx, x - 1, y - 17, "#fbf6ea", 3, 3);
    px(ctx, x, y - 16, "#be185d");
  } else {
    // a body impaled on the post
    px(ctx, x - 6, y - 22, pal.o, 13, 3);
    px(ctx, x - 5, y - 21, "#8a8f8a", 11, 1);
    px(ctx, x - 4, y - 24, pal.o, 9, 13);
    px(ctx, x - 3, y - 23, "#2a2522", 7, 11);
    sprite(ctx, HEAD, pal, x - 5, y - 33);
    px(ctx, x, y - 33, "#9a8e78", 1, 2); // the stake through the head
    for (let k = 0; k < 14; k++) px(ctx, x + (k % 2), y - 12 + k, k < 6 ? pal.R : pal.z);
    bloodPool(ctx, pal, x, y, 6, 2, x);
  }
}

function crystal(ctx: Ctx, pal: Palette, realm: Realm, x: number, y: number, t: number, reduced: boolean) {
  shadow(ctx, x, y - 1, 22);
  // pedestal
  px(ctx, x - 10, y - 8, pal.o, 20, 8);
  px(ctx, x - 9, y - 7, pal.g, 18, 6);
  px(ctx, x - 9, y - 7, realm === "gilded" ? "#e0b54a" : "#3a3534", 18, 1);
  const bob = reduced ? 0 : Math.round(Math.sin(t / 500) * 2);
  const cy = y - 26 + bob;
  if (realm === "gilded") {
    const g = ctx.createRadialGradient(x, cy, 2, x, cy, 22);
    g.addColorStop(0, `rgba(167,139,250,${0.45 + (reduced ? 0 : Math.sin(t / 300) * 0.1)})`);
    g.addColorStop(1, "rgba(167,139,250,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - 22, cy - 22, 44, 44);
    for (let yy = -12; yy <= 12; yy++) {
      const half = Math.round(6 - Math.abs(yy) / 2);
      if (half <= 0) continue;
      px(ctx, x - half, cy + yy, pal.o, half * 2 + 1, 1);
      px(ctx, x - half + 1, cy + yy, yy < 0 ? VIOLET : "#6d28d9", half * 2 - 1, 1);
      px(ctx, x - half + 1, cy + yy, "#ede9fe", 1, 1);
    }
    // a scroll turning inside it (it reads scrolls)
    px(ctx, x - 2, cy - 2, "#fbf6ea", 4, 3);
  } else {
    // the all-seeing eye, chained to the floor
    for (const dx of [-9, 9]) for (let k = 0; k < 18; k += 2) px(ctx, x + dx - (dx > 0 ? k / 4 : -k / 4), y - 8 - k, "#5a5552");
    const blink = !reduced && Math.floor(t / 180) % 24 === 0;
    for (let yy = -6; yy <= 6; yy++) {
      const half = Math.round(11 * Math.sqrt(1 - (yy * yy) / 49));
      px(ctx, x - half - 1, cy + yy, pal.o, half * 2 + 3, 1);
      if (!blink) px(ctx, x - half, cy + yy, Math.abs(yy) > 4 ? "#a8826a" : "#e8dcc4", half * 2 + 1, 1);
      else px(ctx, x - half, cy + yy, "#7a5a48", half * 2 + 1, 1);
    }
    if (!blink) {
      const look = reduced ? 0 : Math.round(Math.sin(t / 900) * 3);
      px(ctx, x - 3 + look, cy - 3, "#8b1a1a", 7, 7);
      px(ctx, x - 2 + look, cy - 4, "#c42020", 5, 9);
      px(ctx, x - 1 + look, cy - 1, "#050404", 3, 3);
      px(ctx, x - 2 + look, cy - 3, "#ffd08a");
      // veins
      px(ctx, x - 9, cy, "#c42020", 3, 1);
      px(ctx, x + 7, cy - 1, "#c42020", 3, 1);
    }
    for (let k = 0; k < 10; k++) px(ctx, x + 2, cy + 7 + k, k < 4 ? pal.R : pal.z);
  }
}

function campfire(ctx: Ctx, pal: Palette, realm: Realm, x: number, y: number, t: number, reduced: boolean) {
  const g = GROUND[realm];
  // stones and logs
  for (let a = 0; a < Math.PI * 2; a += 0.7) px(ctx, x + Math.cos(a) * 9 - 1, y - 4 + Math.sin(a) * 4, a % 1.4 < 0.7 ? pal.n : pal.g, 3, 2);
  px(ctx, x - 7, y - 5, pal.o, 14, 3);
  px(ctx, x - 6, y - 5, g.wood[1], 12, 2);
  px(ctx, x - 3, y - 7, g.wood[2], 6, 2);
  if (realm === "ashen") {
    sprite(ctx, SKULL, pal, x - 15, y - 8);
    sprite(ctx, SKULL, pal, x + 8, y - 6);
    sprite(ctx, ARM, pal, x - 6, y - 3);
  }
  const f = reduced ? 0 : Math.floor(t / 110) % 4;
  const tall = realm === "gilded" ? 12 : 18;
  for (let i = -5; i <= 5; i++) {
    const h = Math.max(2, tall - Math.abs(i) * 2 - ((i + f) % 3));
    for (let k = 0; k < h; k++) {
      const c = k < h * 0.35 ? "#fff1b8" : k < h * 0.7 ? (realm === "gilded" ? "#f5c04a" : "#e04a1a") : realm === "gilded" ? "#e07a2a" : "#8b1a1a";
      px(ctx, x + i + (k > h / 2 ? ((f + k) % 3) - 1 : 0), y - 6 - k, c);
    }
  }
  const glow = ctx.createRadialGradient(x, y - 8, 2, x, y - 8, 46);
  glow.addColorStop(0, realm === "gilded" ? "rgba(255,200,110,0.35)" : "rgba(220,50,20,0.38)");
  glow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(x - 46, y - 54, 92, 92);
  if (!reduced) {
    for (let i = 0; i < 5; i++) {
      const life = ((t / 900 + i / 5) % 1);
      px(ctx, x - 3 + ((i * 7) % 7) + Math.sin(t / 200 + i) * 2, y - 14 - life * 22, realm === "gilded" ? "#f5c04a" : "#c42020");
    }
  }
}

function tentShape(ctx: Ctx, pal: Palette, realm: Realm, x: number, y: number, w: number, h: number, seed: number) {
  const r = rng(seed);
  const stripes = realm === "gilded" ? ["#fbf6ea", "#6d28d9"] : ["#2a2522", "#1a1614"];
  for (let yy = 0; yy < h; yy++) {
    const half = Math.round(((yy + 1) / h) * (w / 2));
    px(ctx, x - half - 1, y - h + yy, pal.o, half * 2 + 2, 1);
    for (let xx = -half; xx < half; xx++) {
      if (realm === "ashen" && r() < 0.03) continue;
      px(ctx, x + xx, y - h + yy, stripes[Math.floor((xx + w) / 4) % 2]);
    }
  }
  // the flap
  px(ctx, x - 3, y - 10, pal.o, 6, 10);
  px(ctx, x - 2, y - 9, realm === "gilded" ? "#2a1f3d" : "#050404", 4, 9);
  // pennant
  px(ctx, x, y - h - 6, pal.o, 1, 6);
  px(ctx, x + 1, y - h - 6, realm === "gilded" ? "#e0b54a" : "#4a0808", 4, 2);
}

function tent(ctx: Ctx, pal: Palette, realm: Realm, x: number, y: number) {
  tentShape(ctx, pal, realm, x, y, 40, 28, x + y);
  if (realm === "ashen") {
    // a pair of feet sticking out, and a handprint on the canvas
    px(ctx, x - 2, y - 3, "#8a8f8a", 2, 3);
    px(ctx, x + 1, y - 3, "#8a8f8a", 2, 3);
    px(ctx, x - 10, y - 16, pal.R, 3, 3);
    px(ctx, x - 11, y - 18, pal.z, 1, 2);
    px(ctx, x - 9, y - 19, pal.z, 1, 2);
    for (let k = 0; k < 8; k++) px(ctx, x - 10, y - 13 + k, pal.z);
    bloodPool(ctx, pal, x, y + 1, 8, 2, x);
  }
}

function sign(ctx: Ctx, pal: Palette, realm: Realm, x: number, y: number) {
  const g = GROUND[realm];
  shadow(ctx, x, y - 1, 10);
  px(ctx, x - 1, y - 18, pal.o, 3, 18);
  px(ctx, x, y - 18, g.wood[0], 1, 17);
  px(ctx, x - 9, y - 21, pal.o, 18, 9);
  px(ctx, x - 8, y - 20, g.wood[0], 16, 7);
  px(ctx, x - 6, y - 18, g.wood[2], 10, 1);
  px(ctx, x - 6, y - 16, g.wood[2], 7, 1);
  px(ctx, x + 6, y - 18, g.wood[2], 2, 3);
  if (realm === "ashen") {
    px(ctx, x - 3, y - 25, "#9a8e78", 1, 4);
    sprite(ctx, SKULL, pal, x - 4, y - 28);
  }
}

function raven(ctx: Ctx, pal: Palette, realm: Realm, x: number, y: number, t: number, reduced: boolean) {
  const g = GROUND[realm];
  shadow(ctx, x, y - 1, 10);
  px(ctx, x - 1, y - 14, pal.o, 3, 14);
  px(ctx, x, y - 14, g.wood[0], 1, 13);
  px(ctx, x - 5, y - 15, pal.o, 11, 2);
  const bob = reduced ? 0 : Math.floor(t / 400) % 3 === 0 ? 1 : 0;
  const body = "#141018";
  const sheen = realm === "gilded" ? "#4c1d95" : "#2a0a0b";
  px(ctx, x - 4, y - 22, body, 7, 7);
  px(ctx, x - 3, y - 21, sheen, 3, 3);
  px(ctx, x + 2, y - 25 + bob, body, 4, 4);
  px(ctx, x + 6, y - 24 + bob, realm === "gilded" ? "#e0b54a" : "#5a5552", 2, 1);
  px(ctx, x + 4, y - 24 + bob, realm === "gilded" ? "#fbf6ea" : "#c42020");
  px(ctx, x - 6, y - 19, body, 3, 2); // tail
  px(ctx, x - 1, y - 15, "#e0b54a", 1, 1);
  px(ctx, x + 1, y - 15, "#e0b54a", 1, 1);
  if (realm === "ashen") {
    // an eye in its beak
    px(ctx, x + 7, y - 23 + bob, "#e8dcc4", 2, 2);
    px(ctx, x + 8, y - 23 + bob, "#c42020");
  } else {
    // a sealed letter at its feet
    px(ctx, x - 6, y - 4, pal.o, 7, 5);
    px(ctx, x - 5, y - 3, "#fbf6ea", 5, 3);
    px(ctx, x - 3, y - 2, "#be185d");
  }
}

function table(ctx: Ctx, pal: Palette, realm: Realm, x: number, y: number) {
  const g = GROUND[realm];
  shadow(ctx, x, y - 1, 30);
  px(ctx, x - 14, y - 12, pal.o, 28, 8);
  px(ctx, x - 13, y - 11, g.wood[0], 26, 6);
  px(ctx, x - 13, y - 6, g.wood[2], 26, 1);
  px(ctx, x - 12, y - 4, pal.o, 2, 4);
  px(ctx, x + 10, y - 4, pal.o, 2, 4);
  if (realm === "gilded") {
    px(ctx, x - 9, y - 15, "#c9c4d6", 3, 4);
    px(ctx, x - 9, y - 15, "#fbf6ea", 3, 1);
    px(ctx, x + 5, y - 15, "#c9c4d6", 3, 4);
    px(ctx, x - 3, y - 12, "#fbf6ea", 6, 2);
    px(ctx, x - 2, y - 13, "#c08a56", 4, 1);
  } else {
    px(ctx, x - 9, y - 13, "#3a3534", 4, 2);
    px(ctx, x - 2, y - 12, pal.R, 7, 3);
    for (let k = 0; k < 6; k++) px(ctx, x + 3, y - 9 + k, pal.z);
    sprite(ctx, ARM, pal, x - 13, y - 16);
  }
}

function barrel(ctx: Ctx, pal: Palette, realm: Realm, x: number, y: number) {
  const g = GROUND[realm];
  shadow(ctx, x, y - 1, 12);
  px(ctx, x - 6, y - 15, pal.o, 12, 15);
  px(ctx, x - 5, y - 14, g.wood[0], 10, 13);
  px(ctx, x + 2, y - 14, g.wood[1], 3, 13);
  px(ctx, x - 5, y - 11, pal.M, 10, 1);
  px(ctx, x - 5, y - 4, pal.M, 10, 1);
  px(ctx, x - 5, y - 14, g.wood[2], 10, 2);
  if (realm === "ashen") {
    px(ctx, x - 4, y - 14, pal.R, 8, 2);
    for (let k = 0; k < 6; k++) px(ctx, x - 2, y - 12 + k, pal.z);
  }
}

function cage(ctx: Ctx, pal: Palette, x: number, y: number, t: number, reduced: boolean) {
  // a gibbet: post, arm, and a hanging cage with what is left of someone
  px(ctx, x - 9, y - 44, pal.o, 3, 44);
  px(ctx, x - 9, y - 44, pal.o, 16, 2);
  const sway = reduced ? 0 : Math.round(Math.sin(t / 900));
  px(ctx, x + 4 + sway, y - 42, "#5a5552", 1, 6);
  const cx = x + 4 + sway;
  px(ctx, cx - 6, y - 36, pal.o, 12, 20);
  px(ctx, cx - 5, y - 35, "#0d0b0a", 10, 18);
  sprite(ctx, SKULL, pal, cx - 4, y - 34);
  px(ctx, cx - 2, y - 27, "#d8cbb0", 4, 1);
  px(ctx, cx - 1, y - 25, "#d8cbb0", 2, 1);
  px(ctx, cx - 2, y - 23, "#d8cbb0", 4, 1);
  for (let i = -5; i <= 5; i += 3) px(ctx, cx + i, y - 35, "#5a5552", 1, 18);
  for (let k = 0; k < 8; k++) px(ctx, cx, y - 16 + k * 2, k < 3 ? pal.R : pal.z);
  bloodPool(ctx, pal, cx, y, 5, 1, x);
}

function well(ctx: Ctx, pal: Palette, realm: Realm, x: number, y: number) {
  const g = GROUND[realm];
  shadow(ctx, x, y - 1, 22);
  px(ctx, x - 11, y - 12, pal.o, 22, 12);
  px(ctx, x - 10, y - 11, pal.g, 20, 10);
  for (let yy = y - 8; yy < y; yy += 4) px(ctx, x - 10, yy, pal.n, 20, 1);
  px(ctx, x - 9, y - 13, pal.o, 18, 3);
  px(ctx, x - 8, y - 12, realm === "gilded" ? "#2b3a8b" : "#5a0f0f", 16, 1);
  px(ctx, x - 10, y - 30, pal.o, 2, 18);
  px(ctx, x + 8, y - 30, pal.o, 2, 18);
  px(ctx, x - 13, y - 33, pal.o, 26, 4);
  px(ctx, x - 12, y - 32, realm === "gilded" ? "#6d28d9" : "#1a1614", 24, 2);
  px(ctx, x, y - 29, g.wood[2], 1, 12);
  if (realm === "ashen") {
    // a hand on the rim
    px(ctx, x + 4, y - 14, "#8a8f8a", 4, 2);
    px(ctx, x + 4, y - 13, "#8a8f8a", 1, 2);
    for (let k = 0; k < 7; k++) px(ctx, x + 6, y - 11 + k, pal.z);
  }
}

function bench(ctx: Ctx, pal: Palette, realm: Realm, x: number, y: number) {
  const g = GROUND[realm];
  shadow(ctx, x, y - 1, 22);
  px(ctx, x - 11, y - 7, pal.o, 22, 4);
  px(ctx, x - 10, y - 6, g.wood[0], 20, 2);
  px(ctx, x - 9, y - 3, pal.o, 2, 3);
  px(ctx, x + 7, y - 3, pal.o, 2, 3);
  if (realm === "ashen") px(ctx, x - 4, y - 6, pal.R, 6, 2);
}

/* ------------------------------------------------------------------ */
/* Arena-era props                                                     */
/* ------------------------------------------------------------------ */

function urn(ctx: Ctx, pal: Palette, x: number, y: number, realm: Realm, t: number) {
  const left = x - 6;
  const top = y - 18;
  shadow(ctx, x, y - 1, 12);
  const body = realm === "gilded" ? pal.t : pal.m;
  const dark = realm === "gilded" ? "#b8892b" : pal.M;
  for (let i = 0; i < 10; i++) {
    const half = i < 2 ? 4 : i < 7 ? 5 : 3;
    px(ctx, x - half, top + 8 + i, i === 0 ? pal.o : body, half * 2, 1);
    px(ctx, x + half - 2, top + 8 + i, dark, 2, 1);
  }
  px(ctx, left + 1, top + 8, pal.o, 10, 1);
  if (realm === "gilded") {
    const sway = Math.round(Math.sin(t / 800 + x) * 1);
    for (let s = -3; s <= 3; s += 3) {
      px(ctx, x + s, top + 3, pal.t, 1, 5);
      const fx = x + s + sway;
      px(ctx, fx - 1, top + 1, s === 0 ? "#f4ecd8" : VIOLET, 3, 2);
      px(ctx, fx, top, s === 0 ? pal.p : pal.c);
    }
  } else {
    for (let s = -3; s <= 3; s += 3) px(ctx, x + s, top + 2 + Math.abs(s), pal.o, 1, 6 - Math.abs(s));
    px(ctx, x + 1, top + 10, pal.o, 1, 4);
    px(ctx, x + 2, top + 13, pal.o, 1, 3);
    px(ctx, x - 3, top + 11, pal.z, 1, 6);
    bloodPool(ctx, pal, x - 2, y, 4, 1, x + y);
  }
}

function shrine(ctx: Ctx, pal: Palette, x: number, y: number, realm: Realm, t: number) {
  const left = x - 11;
  const top = y - 22;
  shadow(ctx, x, y - 1, 24);
  const cy = top - 6 + Math.round(Math.sin(t / 900) * 1);
  for (let a = 0; a < Math.PI * 2; a += 0.08) px(ctx, x + Math.cos(a) * 7, cy + Math.sin(a) * 7, realm === "gilded" ? pal.c : pal.R);
  for (let yy = -5; yy <= 5; yy++) {
    const w = Math.floor(Math.sqrt(25 - yy * yy));
    px(ctx, x - w, cy + yy, realm === "gilded" ? "#2a1f3d" : "#050404", w * 2 + 1, 1);
  }
  const g = ctx.createRadialGradient(x, cy, 4, x, cy, 17);
  g.addColorStop(0, realm === "gilded" ? "rgba(167,139,250,0.5)" : "rgba(196,32,32,0.5)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(x - 18, cy - 18, 36, 36);
  px(ctx, left, top + 8, pal.o, 22, 14);
  px(ctx, left + 1, top + 9, pal.g, 20, 12);
  px(ctx, left + 1, top + 9, pal.n, 20, 2);
  px(ctx, left + 4, top + 13, realm === "gilded" ? pal.t : pal.z, 14, 1);
  px(ctx, x - 1, top + 3, realm === "gilded" ? "#fbf6ea" : "#d8cbb0", 3, 5);
  if (realm === "gilded") {
    const f = Math.floor(t / 150) % 3;
    px(ctx, x, top + 1 - (f === 1 ? 1 : 0), pal.Y, 1, 2);
    px(ctx, x, top + 2, pal.y);
  } else {
    px(ctx, x, top + 1, pal.o);
    for (let i = 0; i < 9; i++) px(ctx, left + 6, top + 11 + i, i < 6 ? pal.R : pal.z);
    for (let i = 0; i < 7; i++) px(ctx, left + 15, top + 12 + i, pal.z);
    bloodPool(ctx, pal, x, y + 1, 10, 2, 9);
  }
}

function chest(ctx: Ctx, pal: Palette, x: number, y: number, realm: Realm, open: boolean, t: number) {
  const left = x - 9;
  const top = y - 13;
  shadow(ctx, x, y - 1, 18);
  px(ctx, left, top + 4, pal.o, 18, 10);
  px(ctx, left + 1, top + 5, pal.k, 16, 8);
  px(ctx, left + 1, top + 8, pal.t, 16, 1);
  px(ctx, left + 8, top + 7, pal.t, 2, 3);
  if (open) {
    px(ctx, left, top - 2, pal.o, 18, 6);
    px(ctx, left + 1, top - 1, pal.k, 16, 4);
    px(ctx, left + 1, top + 5, pal.o, 16, 2);
    if (realm === "gilded") {
      ctx.fillStyle = `rgba(167,139,250,${0.25 + 0.15 * Math.sin(t / 300)})`;
      ctx.fillRect(left + 2, top - 10, 14, 15);
    }
  } else {
    px(ctx, left, top, pal.o, 18, 5);
    px(ctx, left + 1, top + 1, pal.k, 16, 3);
    px(ctx, left + 1, top + 2, pal.t, 16, 1);
  }
  if (realm === "ashen") {
    if (!open) {
      sprite(ctx, ARM, pal, left + 2, top - 3);
      px(ctx, left + 3, top + 4, pal.R, 2, 9);
    }
    bloodPool(ctx, pal, x + 4, y, 8, 2, 55);
  }
}

function pedestal(ctx: Ctx, pal: Palette, x: number, y: number, realm: Realm, taken: boolean, t: number, reduced: boolean) {
  shadow(ctx, x, y - 1, 16);
  px(ctx, x - 7, y - 10, pal.o, 14, 10);
  px(ctx, x - 6, y - 9, pal.g, 12, 8);
  px(ctx, x - 6, y - 9, realm === "gilded" ? "#e0b54a" : "#3a3534", 12, 1);
  // glass case
  px(ctx, x - 6, y - 24, pal.o, 12, 14);
  px(ctx, x - 5, y - 23, realm === "gilded" ? "#ede9fe" : "#1a1614", 10, 13);
  if (!taken) {
    const bob = reduced ? 0 : Math.round(Math.sin(t / 400 + x) * 1);
    px(ctx, x - 2, y - 19 + bob, realm === "gilded" ? "#6d28d9" : "#c42020", 4, 4);
    px(ctx, x - 1, y - 18 + bob, realm === "gilded" ? VIOLET : "#ff6a4a", 2, 2);
    if (realm === "gilded") {
      ctx.fillStyle = `rgba(167,139,250,${0.2 + (reduced ? 0 : 0.1 * Math.sin(t / 300 + x))})`;
      ctx.fillRect(x - 8, y - 28, 16, 20);
    }
  }
  if (realm === "ashen") {
    // shattered glass, a bloody smear where someone grabbed at it
    px(ctx, x - 5, y - 23, "#050404", 4, 5);
    px(ctx, x + 2, y - 15, pal.R, 3, 4);
    for (let k = 0; k < 6; k++) px(ctx, x + 3, y - 11 + k, pal.z);
    px(ctx, x - 9, y - 1, "#9a8e78");
    px(ctx, x + 8, y, "#9a8e78");
  }
}

/* ------------------------------------------------------------------ */
/* Dispatcher                                                          */
/* ------------------------------------------------------------------ */

export interface PropState {
  realm: Realm;
  pal: Palette;
  t: number;
  reduced: boolean;
  /** relic ids already collected (open chests / empty cases) */
  taken: (e: Entity) => boolean;
}

export function drawProp(ctx: Ctx, e: Entity, s: PropState) {
  const { realm, pal, t, reduced } = s;
  const v = e.variant ?? "";
  const k = `${realm}`;
  switch (e.kind) {
    case "tree":
      return cached(ctx, `tree-${k}-${v}`, e.x, e.y, 40, 48, 20, 42, (c) => tree(c, pal, realm, 20, 42, Number(v) || 0));
    case "building": {
      const [w, h, ox, oy] = BUILDING_BOX[v] ?? [64, 60, 32, 56];
      shadow(ctx, e.x, e.y - 1, Math.min(w - 8, 80));
      return cached(ctx, `bld-${k}-${v}`, e.x, e.y, w, h, ox, oy, (c) => buildingVariant(c, pal, realm, ox, oy, v));
    }
    case "shelf":
      return cached(ctx, `shelf-${k}-${e.x}`, e.x, e.y, 32, 34, 16, 32, (c) => shelf(c, pal, realm, 16, 32, e.x));
    case "lectern":
      return cached(ctx, `lectern-${k}`, e.x, e.y, 20, 26, 10, 24, (c) => lectern(c, pal, realm, 10, 24));
    case "anvil":
      return cached(ctx, `anvil-${k}`, e.x, e.y, 30, 20, 15, 16, (c) => anvil(c, pal, realm, 15, 16));
    case "forge":
      return forge(ctx, pal, realm, e.x, e.y, reduced ? 0 : t);
    case "stall":
      return cached(ctx, `stall-${k}-${v}`, e.x, e.y, 50, 44, 25, 42, (c) => stall(c, pal, realm, 25, 42, Number(v) || 0));
    case "dummy":
      return cached(ctx, `dummy-${k}`, e.x, e.y, 22, 40, 11, 36, (c) => dummy(c, pal, realm, 11, 36));
    case "crystal":
      return crystal(ctx, pal, realm, e.x, e.y, t, reduced);
    case "campfire":
      return campfire(ctx, pal, realm, e.x, e.y, t, reduced);
    case "tent":
      return cached(ctx, `tent-${k}-${e.x}`, e.x, e.y, 48, 44, 24, 40, (c) => tent(c, pal, realm, 24, 40));
    case "sign":
      return cached(ctx, `sign-${k}`, e.x, e.y, 22, 32, 11, 30, (c) => sign(c, pal, realm, 11, 30));
    case "raven":
      return raven(ctx, pal, realm, e.x, e.y, t, reduced);
    case "table":
      return cached(ctx, `table-${k}`, e.x, e.y, 34, 22, 17, 20, (c) => table(c, pal, realm, 17, 20));
    case "barrel":
      return cached(ctx, `barrel-${k}`, e.x, e.y, 16, 20, 8, 18, (c) => barrel(c, pal, realm, 8, 18));
    case "cage":
      return cage(ctx, pal, e.x, e.y, t, reduced);
    case "well":
      return cached(ctx, `well-${k}`, e.x, e.y, 30, 38, 15, 36, (c) => well(c, pal, realm, 15, 36));
    case "bench":
      return cached(ctx, `bench-${k}`, e.x, e.y, 26, 12, 13, 10, (c) => bench(c, pal, realm, 13, 10));
    case "urn":
      return urn(ctx, pal, e.x, e.y, realm, t);
    case "shrine":
      return shrine(ctx, pal, e.x, e.y, realm, t);
    case "chest":
      return chest(ctx, pal, e.x, e.y, realm, s.taken(e), t);
    case "pedestal":
      return pedestal(ctx, pal, e.x, e.y, realm, s.taken(e), t, reduced);
    case "pike":
      return pikeDraw(ctx, pal, e.x - 5, e.y - 39, t + e.x * 7);
    case "beastgate":
      return beastGate(ctx, pal, realm, e.x, e.y, t, reduced);
  }
}

/** The Deploy Beast's pen: a stone arch, a portcullis, and eyes in the dark behind it. */
function beastGate(ctx: Ctx, pal: Palette, realm: Realm, x: number, y: number, t: number, reduced: boolean) {
  const ashen = realm === "ashen";
  shadow(ctx, x, y - 1, 30);
  px(ctx, x - 16, y - 34, pal.o, 32, 34);
  px(ctx, x - 15, y - 33, pal.g, 30, 33);
  for (let yy = y - 29; yy < y; yy += 5) px(ctx, x - 15, yy, pal.n, 30, 1);
  // the dark mouth
  px(ctx, x - 10, y - 26, pal.o, 20, 26);
  px(ctx, x - 9, y - 25, "#0a0710", 18, 25);
  px(ctx, x - 8, y - 28, pal.o, 16, 2);
  // eyes that blink now and then
  const blink = !reduced && Math.floor(t / 160) % 27 === 0;
  if (!blink) {
    const c = ashen ? "#ff2a1a" : "#f5c04a";
    const dx = reduced ? 0 : Math.round(Math.sin(t / 1300) * 2);
    px(ctx, x - 5 + dx, y - 16, c, 2, 1);
    px(ctx, x + 3 + dx, y - 16, c, 2, 1);
  }
  // the portcullis
  for (let i = -8; i <= 8; i += 4) px(ctx, x + i, y - 25, ashen ? "#5a5552" : pal.t, 1, 25);
  for (let yy = y - 22; yy < y; yy += 6) px(ctx, x - 9, yy, ashen ? "#5a5552" : pal.t, 18, 1);
  // banner over the arch
  px(ctx, x - 12, y - 38, pal.o, 24, 6);
  px(ctx, x - 11, y - 37, ashen ? "#4a1214" : pal.c, 22, 4);
  px(ctx, x - 2, y - 36, ashen ? "#c42020" : pal.t, 4, 2);
  if (ashen) {
    // claw marks and something dragged under the gate
    for (let k = 0; k < 3; k++) px(ctx, x - 14 + k * 2, y - 24 + k, pal.z, 1, 8);
    bloodPool(ctx, pal, x + 2, y + 1, 10, 2, 9);
    px(ctx, x - 3, y - 2, "#8a8f8a", 6, 2);
  }
}

/** Height above the base where the "talk" bubble floats. */
export function promptHeight(e: Entity) {
  switch (e.kind) {
    case "npc":
    case "shrine":
      return 44;
    case "building":
      return 30;
    case "crystal":
      return 52;
    case "beastgate":
      return 46;
    case "shelf":
      return 38;
    case "raven":
      return 32;
    case "sign":
    case "lectern":
    case "pedestal":
      return 32;
    case "stall":
      return 46;
    case "anvil":
      return 22;
    default:
      return 26;
  }
}
