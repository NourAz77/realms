/**
 * Safa, the Guardian Light: the hero's fairy companion.
 *
 * Her likeness lives in fairy-art.ts. Each version below is built on one of
 * her real looks: the black pea coat with the white shirt, choker and
 * butterfly pendant; the long burgundy hair and blue knit cardigan; the white
 * lace and gold; the black tee and thin silver aviators; the black cat-eye
 * glasses and soft scarf.
 *
 * She is the one thing the eclipse never touches: the same colours and the
 * same light in the Gilded and the Ashen Realm.
 */

import type { Grid } from "./sprites";
import { px } from "./draw";
import { buildBody, buildBust, BURGUNDY, DARK, HONEY, RED, SKIN, type Look } from "./fairy-art";
import { buildHandBust, buildRoseHairBust } from "./fairy-pixel";

type Ctx = CanvasRenderingContext2D;

/* ------------------------------------------------------------------ */
/* Versions                                                            */
/* ------------------------------------------------------------------ */

export type WingShape = "butterfly" | "heart" | "moth" | "dragonfly" | "none";
export type Trail = "sparkle" | "hearts" | "petals" | "stars";

export interface FairyVersion {
  id: string;
  name: string;
  tagline: string;
  /** what it takes from her */
  from: string;
  look: Look;
  pal: Record<string, string>;
  wings: WingShape;
  /** wing colours: fill, inner, rim, spot */
  wing: [string, string, string, string];
  /** rgb for the glow, "r,g,b" */
  glow: string;
  trail: Trail;
  /** draw as a tiny orb of light with her inside */
  orb?: boolean;
  /** how her portrait is built; the first trial's procedural bust by default */
  bust?: (look: Look) => Grid;
}

export const FAIRY_VERSIONS: FairyVersion[] = [
  {
    id: "papillon",
    name: "A · Papillon",
    tagline: "Her black butterfly, grown into wings.",
    from: "The black pea coat over the white shirt, the choker, the butterfly pendant, her hair in bright red, and the big smile with the gem on her tooth.",
    look: { hair: "bob", expr: "grin", outfit: "coat", choker: true, butterfly: true },
    pal: { ...SKIN, ...RED, c: "#1d1724", C: "#0b0910", w: "#fbf6ec", W: "#d9d1e3", x: "#3a3046", X: "#2a2234", G: "#d8dde6" },
    wings: "butterfly",
    wing: ["#1a1026", "#2e1a40", "#f5c04a", "#f472b6"],
    glow: "255,196,150",
    trail: "sparkle",
  },
  {
    id: "rose",
    name: "B · Rose Ember",
    tagline: "Long burgundy hair and wings that make a heart.",
    from: "The burgundy hair, the blue knit cardigan over black, the butterfly on its gold chain, the red lips.",
    look: { hair: "long", expr: "pout", outfit: "cardigan", butterfly: true },
    pal: { ...SKIN, ...BURGUNDY, c: "#3557b4", C: "#22408a", w: "#18121c", W: "#0c090f", x: "#c9d4f0", X: "#22408a", G: "#d8dde6" },
    wings: "heart",
    wing: ["#fda4af", "#fecdd3", "#fff1f2", "#e11d48"],
    glow: "255,150,180",
    trail: "hearts",
  },
  {
    id: "luna",
    name: "C · Luna",
    tagline: "A moth of pure light, the holiest of the five.",
    from: "The white lace, the gold drop earrings and gold chain, the dark hair and wispy bangs, the blush.",
    look: { hair: "bob", expr: "pout", outfit: "lace", earrings: true, circlet: true },
    pal: { ...SKIN, ...DARK, c: "#fbf7f2", C: "#e2d9d0", w: "#f6d3bc", W: "#e2a990", x: "#e8bb4c", X: "#b08a3a", G: "#e8bb4c", n: "#e8bb4c" },
    wings: "moth",
    wing: ["#ede9fe", "#ffffff", "#c4b5fd", "#8b5cf6"],
    glow: "230,220,255",
    trail: "petals",
  },
  {
    id: "scholar",
    name: "D · Starlit",
    tagline: "Thin silver aviators, freckles and a sky full of stars.",
    from: "The thin silver aviators, the honey-coloured hair, the freckles, the black tee, and that grin.",
    look: { hair: "bob", expr: "grin", outfit: "tee", glasses: "aviator", freckles: true },
    pal: { ...SKIN, ...HONEY, c: "#17131d", C: "#0a080e", w: "#17131d", W: "#0a080e", x: "#e9e6f2", X: "#9c97ab", G: "#cfd6e0", n: "#17131d" },
    wings: "dragonfly",
    wing: ["#dbeafe", "#f8fbff", "#93c5fd", "#a78bfa"],
    glow: "190,215,255",
    trail: "stars",
  },
  {
    id: "wisp",
    name: "E · Little Light",
    tagline: "A light at his shoulder; up close, it's her.",
    from: "The black cat-eye glasses, honey hair, freckles, the soft scarf over a white mesh top, the quiet little smile.",
    look: { hair: "bob", expr: "smile", outfit: "scarf", glasses: "cateye", freckles: true },
    pal: { ...SKIN, ...HONEY, c: "#f4f1f8", C: "#b9b3c8", w: "#f4f1f8", W: "#b9b3c8", x: "#dccbf2", X: "#bcd4f2", G: "#16101a", n: "#f4f1f8" },
    wings: "butterfly",
    wing: ["#fff1b8", "#fffbe8", "#f5c04a", "#ffffff"],
    glow: "255,226,150",
    trail: "sparkle",
    orb: true,
  },
];

/**
 * Third trial: the same five looks, wings, glow and trails, with her portrait
 * placed by hand pixel by pixel (fairy-pixel.ts). Only Rose Ember wears the
 * first trial's hair, the one part she said was right. The first trial stays as is.
 */
export const FAIRY_VERSIONS_HAND: FairyVersion[] = FAIRY_VERSIONS.map((v) => {
  const hand: FairyVersion = { ...v, id: `${v.id}-hand`, bust: v.id === "rose" ? buildRoseHairBust : buildHandBust };
  if (v.id === "wisp") {
    // no freckles and no glasses on this one: just her face and the scarf
    hand.look = { ...v.look, freckles: false, glasses: undefined };
    hand.from = "Honey hair, the soft scarf over a white mesh top, the quiet little smile.";
  }
  return hand;
});

/* ------------------------------------------------------------------ */
/* Sprites                                                             */
/* ------------------------------------------------------------------ */

const cache = new Map<string, Grid>();

export function fairyBody(v: FairyVersion): Grid {
  const key = `body-${v.id}`;
  let g = cache.get(key);
  if (!g) {
    g = buildBody(v.look);
    cache.set(key, g);
  }
  return g;
}

export function fairyPortrait(v: FairyVersion): Grid {
  const key = `bust-${v.id}`;
  let g = cache.get(key);
  if (!g) {
    g = (v.bust ?? buildBust)(v.look);
    cache.set(key, g);
  }
  return g;
}

function drawGrid(ctx: Ctx, grid: Grid, pal: Record<string, string>, x: number, y: number, flip = false) {
  const w = grid[0].length;
  grid.forEach((row, ry) => {
    for (let rx = 0; rx < row.length; rx++) {
      const c = row[rx];
      if (c === ".") continue;
      const col = pal[c];
      if (col) px(ctx, x + (flip ? w - 1 - rx : rx), y + ry, col);
    }
  });
}

/* ------------------------------------------------------------------ */
/* Wings                                                               */
/* ------------------------------------------------------------------ */

const inEllipse = (u: number, v: number, cx: number, cy: number, rx: number, ry: number) => ((u - cx) / rx) ** 2 + ((v - cy) / ry) ** 2 <= 1;

/** An ellipse turned by `deg` (positive tips the outer end upwards). */
function inTilted(u: number, v: number, cx: number, cy: number, rx: number, ry: number, deg: number) {
  const a = (deg * Math.PI) / 180;
  const du = u - cx;
  const dv = v - cy;
  const ru = du * Math.cos(a) - dv * Math.sin(a);
  const rv = du * Math.sin(a) + dv * Math.cos(a);
  return (ru / rx) ** 2 + (rv / ry) ** 2 <= 1;
}

/** Wing-local test: u ∈ [0,1] away from the body, v ∈ [-1,1] top to bottom. */
function inWing(shape: WingShape, u: number, v: number) {
  switch (shape) {
    case "butterfly":
      return inTilted(u, v, 0.5, -0.38, 0.52, 0.4, 32) || inTilted(u, v, 0.34, 0.42, 0.36, 0.3, -38);
    case "heart":
      return inEllipse(u, v, 0.46, -0.3, 0.46, 0.5) || (v >= -0.3 && v <= 0.95 && u <= 0.92 * (1 - (v + 0.3) / 1.25));
    case "moth":
      return inTilted(u, v, 0.52, -0.32, 0.5, 0.42, 22) || inTilted(u, v, 0.34, 0.3, 0.3, 0.26, -30) || inTilted(u, v, 0.46, 0.72, 0.09, 0.3, 35);
    case "dragonfly":
      return inEllipse(u, v, 0.52, -0.32, 0.5, 0.16) || inEllipse(u, v, 0.47, 0.18, 0.45, 0.14);
    default:
      return false;
  }
}

/** Pattern inside a wing: returns which of the 4 colours to use. */
function wingPattern(shape: WingShape, u: number, v: number, edge: boolean, t: number): number {
  if (edge) return 2;
  switch (shape) {
    case "butterfly":
      if (inEllipse(u, v, 0.66, -0.55, 0.11, 0.13)) return 3; // the glowing eye-spot
      if (inEllipse(u, v, 0.42, 0.52, 0.08, 0.09)) return 3;
      // veins fanning out from the body
      return Math.abs(Math.atan2(v, u) * 4) % 1 < 0.14 ? 1 : 0;
    case "heart":
      return u < 0.12 + 0.05 * Math.sin(t / 300) ? 3 : (u + v) % 0.3 < 0.08 ? 1 : 0;
    case "moth":
      if (inEllipse(u, v, 0.6, -0.4, 0.1, 0.12)) return 3;
      return v > 0.2 ? 1 : 0;
    case "dragonfly":
      return Math.round(u * 12 + v * 4) % 3 === 0 ? 1 : 0;
    default:
      return 0;
  }
}

/**
 * Both wings around (cx, cy). halfW / h are the full size of one wing in
 * pixels; `open` (0..1) squashes them for the flap.
 */
export function drawWings(ctx: Ctx, v: FairyVersion, cx: number, cy: number, halfW: number, h: number, open: number, t: number, alpha = 0.92) {
  if (v.wings === "none") return;
  const w = Math.max(2, Math.round(halfW * open));
  const mask = (dx: number, dy: number) => dx >= 1 && dx <= w && inWing(v.wings, dx / w, dy / (h / 2));
  ctx.save();
  ctx.globalAlpha = alpha;
  for (let dy = -Math.ceil(h / 2); dy <= Math.ceil(h / 2); dy++) {
    for (let dx = 1; dx <= w; dx++) {
      if (!mask(dx, dy)) continue;
      const edge = !mask(dx + 1, dy) || !mask(dx - 1, dy) || !mask(dx, dy - 1) || !mask(dx, dy + 1);
      const c = v.wing[wingPattern(v.wings, dx / w, dy / (h / 2), edge, t)];
      px(ctx, cx + dx, cy + dy, c);
      px(ctx, cx - dx, cy + dy, c);
    }
  }
  ctx.restore();
}

/* ------------------------------------------------------------------ */
/* Glow                                                                */
/* ------------------------------------------------------------------ */

export function drawGlow(ctx: Ctx, v: FairyVersion, x: number, y: number, r: number, strength = 1) {
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${v.glow},${0.55 * strength})`);
  g.addColorStop(0.35, `rgba(${v.glow},${0.22 * strength})`);
  g.addColorStop(1, `rgba(${v.glow},0)`);
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.restore();
}

/* ------------------------------------------------------------------ */
/* The fairy in the world                                              */
/* ------------------------------------------------------------------ */

export interface FairyPose {
  x: number;
  /** y of her feet (she floats: this is in the air) */
  y: number;
  /** facing left flips her */
  left: boolean;
  t: number;
  reduced: boolean;
  /** in the Ashen Realm her light also holds back the dark around her */
  ashen: boolean;
}

const FLAP = [1, 0.82, 0.5, 0.82];

export function drawFairy(ctx: Ctx, v: FairyVersion, p: FairyPose) {
  const bob = p.reduced ? 0 : Math.round(Math.sin(p.t / 380) * 1.5);
  const x = Math.round(p.x);
  const y = Math.round(p.y) + bob;
  const open = p.reduced ? 1 : FLAP[Math.floor(p.t / 85) % 4];

  drawGlow(ctx, v, x, y - 11, p.ashen ? 50 : 32, p.ashen ? 1 : 0.8);
  if (p.ashen) drawGlow(ctx, v, x, y - 11, 96, 0.35);

  if (v.orb) {
    // a small sun with her shape inside, and butterfly flickers of light
    const pulse = p.reduced ? 1 : 0.85 + 0.15 * Math.sin(p.t / 220);
    drawGlow(ctx, v, x, y - 8, 18 * pulse, 1.6);
    drawWings(ctx, v, x, y - 13, 13, 18, open, p.t, 0.6);
    ctx.save();
    ctx.globalAlpha = 0.85;
    drawGrid(ctx, fairyBody(v), v.pal, x - 8, y - 20, p.left);
    ctx.restore();
    drawGlow(ctx, v, x, y - 9, 9 * pulse, 1.4);
    return;
  }

  drawWings(ctx, v, x, y - 14, 16, 22, open, p.t);
  drawGrid(ctx, fairyBody(v), v.pal, x - 8, y - 20, p.left);
}

export const PORTRAIT_W = 64;
export const PORTRAIT_H = 52;

/** Portrait for the dialogue box: 64×48 canvas units, her bust with wings spread behind. */
export function drawPortrait(ctx: Ctx, v: FairyVersion, t: number, reduced: boolean, bg: string) {
  ctx.clearRect(0, 0, PORTRAIT_W, PORTRAIT_H);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, PORTRAIT_W, PORTRAIT_H);
  drawGlow(ctx, v, 32, 24, 42, 1.1);
  const open = reduced ? 1 : 0.88 + 0.12 * Math.sin(t / 260);
  drawWings(ctx, v, 32, 24, 31, 44, open, t, v.orb ? 0.6 : 0.95);
  drawGrid(ctx, fairyPortrait(v), v.pal, 12, 8);
  if (!reduced) {
    // a few motes of her light drifting up
    for (let i = 0; i < 6; i++) {
      const k = (t / 2400 + i / 6) % 1;
      const mx = 8 + ((i * 37) % 48) + Math.sin(t / 500 + i) * 2;
      ctx.globalAlpha = Math.sin(k * Math.PI);
      px(ctx, Math.round(mx), Math.round(50 - k * 48), i % 2 ? "#ffffff" : v.wing[3]);
    }
    ctx.globalAlpha = 1;
  }
}

/* ------------------------------------------------------------------ */
/* Following the hero                                                  */
/* ------------------------------------------------------------------ */

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  kind: Trail | "heart";
}

/**
 * Keeps her close: a soft spring towards a point by the hero's shoulder,
 * circling his head when he stands still, and now and then flying in for a
 * little kiss on the cheek (a heart pops).
 */
export class FairyFollower {
  x = 0;
  y = 0;
  vx = 0;
  vy = 0;
  left = false;
  particles: Particle[] = [];
  private idle = 0;
  private kissAt = 6;
  private kissing = 0;

  constructor(x: number, y: number) {
    this.x = x;
    this.y = y;
  }

  update(dt: number, hero: { x: number; y: number; dir: "up" | "down" | "left" | "right"; moving: boolean }, trail: Trail, reduced: boolean) {
    this.idle = hero.moving ? 0 : this.idle + dt;
    this.kissAt -= dt;
    const headY = hero.y - 30;
    let tx: number;
    let ty: number;
    if (this.kissing > 0) {
      this.kissing -= dt;
      tx = hero.x + (this.left ? 9 : -9);
      ty = hero.y - 12;
      if (this.kissing <= 0) this.particles.push({ x: tx, y: ty - 6, vx: 0, vy: -14, life: 1.4, kind: "heart" });
    } else if (this.idle > 0.8) {
      const a = (this.idle - 0.8) * 1.4;
      tx = hero.x + Math.cos(a) * 22;
      ty = headY + Math.sin(a) * 6;
    } else {
      // over the shoulder away from where he's heading
      const side = hero.dir === "left" ? 1 : hero.dir === "right" ? -1 : this.x >= hero.x ? 1 : -1;
      tx = hero.x + side * 20;
      ty = headY + (hero.dir === "up" ? 2 : -2);
    }
    if (this.kissAt <= 0 && !reduced) {
      this.kissing = 0.9;
      this.kissAt = 9 + Math.random() * 6;
    }
    // critically damped spring
    const k = 22;
    const damp = 2 * Math.sqrt(k);
    this.vx += ((tx - this.x) * k - this.vx * damp) * dt;
    this.vy += ((ty - this.y) * k - this.vy * damp) * dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    if (Math.abs(this.vx) > 4) this.left = this.vx < 0;
    else this.left = hero.x < this.x;

    if (!reduced && Math.random() < dt * (Math.hypot(this.vx, this.vy) > 10 ? 18 : 5)) {
      this.particles.push({ x: this.x + (Math.random() - 0.5) * 8, y: this.y - 8 + (Math.random() - 0.5) * 8, vx: (Math.random() - 0.5) * 6, vy: trail === "petals" ? 8 : -6, life: 1, kind: trail });
    }
    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt * (p.kind === "heart" ? 0.7 : 1.1);
    }
    this.particles = this.particles.filter((p) => p.life > 0).slice(-60);
  }
}

export function drawParticles(ctx: Ctx, v: FairyVersion, parts: Particle[]) {
  ctx.save();
  for (const p of parts) {
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
    const x = Math.round(p.x);
    const y = Math.round(p.y);
    if (p.kind === "heart" || p.kind === "hearts") {
      const c = p.kind === "heart" ? "#ff4d7a" : v.wing[3];
      const big = p.kind === "heart";
      px(ctx, x - 1, y, c, 1, 1);
      px(ctx, x + 1, y, c, 1, 1);
      px(ctx, x - 1, y + 1, c, 3, 1);
      px(ctx, x, y + 2, c);
      if (big) {
        px(ctx, x - 2, y, c, 1, 2);
        px(ctx, x + 2, y, c, 1, 2);
        px(ctx, x - 1, y - 1, c);
        px(ctx, x + 1, y - 1, c);
        px(ctx, x - 1, y + 2, c, 3, 1);
        px(ctx, x, y + 3, c);
        px(ctx, x - 1, y, "#ffd1dc");
      }
    } else if (p.kind === "stars") {
      px(ctx, x, y - 1, "#ffffff");
      px(ctx, x - 1, y, "#dbeafe", 3, 1);
      px(ctx, x, y + 1, "#ffffff");
    } else if (p.kind === "petals") {
      px(ctx, x, y, v.wing[0], 2, 1);
      px(ctx, x + 1, y + 1, v.wing[2]);
    } else {
      px(ctx, x, y, p.life > 0.5 ? "#fff6d0" : v.wing[2]);
    }
  }
  ctx.restore();
}

/** What she says. The game will pick from these when she speaks up. */
export const FAIRY_LINES = {
  gilded: [
    "I'm right here. I always am.",
    "Look how far you've come. I saw every step.",
    "You've got this. I've never once doubted you.",
    "Rest a little. I'll keep the light on.",
  ],
  ashen: [
    "Don't look at them. Look at me. I'm still here.",
    "The dark can't touch you while I'm near.",
    "Everything else burned. We didn't.",
    "Hold on to my light. I'll get you through this.",
  ],
};
