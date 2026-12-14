/**
 * Safa's likeness, built from shapes rather than typed by hand, so her face
 * keeps its proportions: a soft round face with full cheeks, wispy see-through
 * curtain bangs with strands falling between her eyes, a shaggy layered cut
 * that flicks out at the ends (dark roots, copper-red tips), freckles across
 * the bridge of her nose, full red-stained lips, and the little chain that
 * arcs over her nose.
 */

import type { Grid, Overlay } from "./sprites";

export type HairStyle = "bob" | "long";
export type Expression = "grin" | "pout" | "smile";
export type Outfit = "coat" | "cardigan" | "lace" | "tee" | "scarf";

export interface Look {
  hair: HairStyle;
  expr: Expression;
  outfit: Outfit;
  glasses?: "aviator" | "cateye";
  earrings?: boolean;
  circlet?: boolean;
  choker?: boolean;
  /** freckles across her nose and cheeks */
  freckles?: boolean;
  /** her black butterfly pendant; otherwise a fine gold chain */
  butterfly?: boolean;
}

/* ------------------------------------------------------------------ */
/* Palette pieces                                                      */
/* ------------------------------------------------------------------ */

export const SKIN = {
  o: "#2a1a26", // outline
  s: "#f6d3bc", // skin
  S: "#e2a990",
  f: "#a95d45", // freckles
  b: "#f3a0a4", // blush
  l: "#d4334a", // lips
  L: "#991c33",
  m: "#f2808f",
  e: "#5a2e1c", // brown eyes
  E: "#fff8ee",
  y: "#fbf1e8", // eye white
  K: "#1c100c", // lashes
  B: "#2e1a12", // brows
  t: "#fffaf2", // teeth
  j: "#c6f1ff", // the gem on her tooth, the sparkle in the nose chain
  g: "#e8bb4c", // gold
  n: "#120c14", // the black butterfly
};

/** warm honey brown, one even colour from root to tip */
export const HONEY = { h: "#a3632e", H: "#73421d", i: "#d39a52", r: "#9c5d2b", R: "#73421d" };
/** a bright, lighter red: the burgundy dye in full light */
export const RED = { h: "#b42a3c", H: "#7c1529", i: "#e4566a", r: "#ab2638", R: "#7c1529" };
/** all dark, the softest look */
export const DARK = { h: "#25170f", H: "#110a07", i: "#4a332b", r: "#3c2419", R: "#25150e" };
/** the burgundy dye, long and layered */
export const BURGUNDY = { h: "#4e1423", H: "#2a0812", i: "#82263b", r: "#6c1a2d", R: "#3c0c19" };

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

function hash(a: number, b: number) {
  let h = Math.imul(a | 0, 374761393) ^ Math.imul((b | 0) + 7, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

class Canvas {
  g: string[][];
  constructor(public w: number, public h: number) {
    this.g = Array.from({ length: h }, () => Array(w).fill("."));
  }
  set(x: number, y: number, c: string) {
    if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.g[y][x] = c;
  }
  get(x: number, y: number) {
    return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.g[y][x] : ".";
  }
  /** set only where the pixel already is one of `on` */
  paint(x: number, y: number, c: string, on: string) {
    if (on.includes(this.get(x, y))) this.set(x, y, c);
  }
  outline() {
    const add: Array<[number, number]> = [];
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++) {
        if (this.g[y][x] !== ".") continue;
        if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => !".o".includes(this.get(x + dx, y + dy)))) add.push([x, y]);
      }
    for (const [x, y] of add) this.g[y][x] = "o";
  }
  rows(): Grid {
    return this.g.map((r) => r.join(""));
  }
}

/* ------------------------------------------------------------------ */
/* Portrait: 40×44                                                     */
/* ------------------------------------------------------------------ */

export const BUST_W = 40;
export const BUST_H = 44;
const MID = 19.5;
const dx = (x: number) => Math.abs(x - MID);

/** half width of her face at row y: straight cheeks, then a soft round chin */
function faceHalf(y: number) {
  if (y < 8 || y > 31) return -1;
  if (y <= 23) return 10.4;
  const k = (y - 23) / 8.4;
  return 10.4 * Math.sqrt(Math.max(0, 1 - k * k));
}

const inFace = (x: number, y: number) => faceHalf(y) >= 0 && dx(x) <= faceHalf(y);

export function buildBust(look: Look): Grid {
  const c = new Canvas(BUST_W, BUST_H);
  const long = look.hair === "long";
  const tipStart = long ? 33 : 24;

  const hairAt = (x: number, y: number, front = false) => {
    const sx = x + Math.round(Math.sin(y / 4.5) * 1.2);
    const crown = 5.5 + ((x - MID) / 14) ** 2 * 6;
    if (y < 16 && Math.abs(y - crown) < 0.6 && hash(sx, 5) > 0.45) return "i";
    const tip = tipStart + hash(sx, 3) * 4 - (front ? 2 : 0);
    if (y > tip + 4) return hash(sx, 9) < 0.3 ? "R" : "r";
    if (y > tip) return hash(sx, 9) < 0.25 ? "H" : "r";
    // strands: a dark line every few, a sheen line now and then
    const k = hash(sx, 1);
    return k < 0.13 ? "H" : k > 0.94 && y < tip - 2 ? "i" : "h";
  };

  // 1 ─ the hair behind her: a round crown, then layers that flare out into flicks
  const backBottom = (x: number) => (long ? 43 : 31 + Math.round(Math.sin(x * 1.7) * 1.4 + hash(x, 11) * 2.5));
  for (let y = 0; y < BUST_H; y++)
    for (let x = 0; x < BUST_W; x++) {
      const crown = ((x - MID) / 15.5) ** 2 + ((y - 16) / 13) ** 2 <= 1;
      const sideHalf = Math.min(18, 15.6 + Math.max(0, y - 16) * (long ? 0.14 : 0.3));
      const side = y >= 16 && dx(x) <= sideHalf && y <= backBottom(x);
      if (crown || side) c.set(x, y, hairAt(x, y));
    }

  // 2 ─ neck and shoulders
  for (let y = 26; y <= 38; y++) for (let x = 0; x < BUST_W; x++) if (dx(x) <= 3.6) c.set(x, y, "s");
  const bodyHalf = (y: number) => Math.min(18.5, 5 + (y - 34) * 2.4);
  for (let y = 35; y < BUST_H; y++) for (let x = 0; x < BUST_W; x++) if (dx(x) <= bodyHalf(y)) c.set(x, y, "c");
  outfit(c, look);

  // 3 ─ her face, with a little shade on the far cheek and under the chin
  for (let y = 8; y <= 31; y++)
    for (let x = 0; x < BUST_W; x++) {
      if (!inFace(x, y)) continue;
      c.set(x, y, x > MID && dx(x) > faceHalf(y) - 1.2 && y > 15 ? "S" : "s");
    }
  for (let x = 16; x <= 23; x++) {
    let fb = 0;
    for (let y = 8; y <= 31; y++) if (inFace(x, y)) fb = y;
    c.paint(x, fb + 1, "S", "s");
    c.paint(x, fb + 2, "S", "s");
  }

  jewelleryBelow(c, look);

  // 4 ─ blush, then freckles (densest over the bridge of her nose)
  const grin = look.expr === "grin";
  for (const bx of [12.5, 26.5])
    for (let y = 21; y <= 26; y++)
      for (let x = 10; x <= 29; x++) {
        const r = ((x - bx) / 2.6) ** 2 + ((y - (grin ? 23 : 23.6)) / 1.5) ** 2;
        if (r <= 0.55 || (r <= 1 && hash(x, y * 3) > 0.45)) c.paint(x, y, "b", "sS");
      }
  if (look.freckles)
  for (let y = 20; y <= 25; y++)
    for (let x = 12; x <= 27; x++) {
      const p = 0.44 - dx(x) * 0.035 - Math.abs(y - 22) * 0.07;
      if (hash(x * 7, y * 13) < p) c.paint(x, y, "f", "sSb");
    }

  // 5 ─ eyes (brown, soft almond; they squint when she grins)
  const eye = (side: -1 | 1) => {
    const X = (x: number) => (side < 0 ? x : 39 - x);
    for (let x = 13; x <= 17; x++) c.set(X(x), 18, "K");
    c.set(X(12), 18, "K");
    c.set(X(12), 19, "K");
    c.set(X(13), 19, "y");
    c.set(X(17), 19, "y");
    for (let x = 14; x <= 16; x++) c.set(X(x), 19, "e");
    c.set(side < 0 ? 14 : 23, 19, "E");
    if (grin) {
      for (let x = 13; x <= 16; x++) c.set(X(x), 20, "S");
    } else {
      c.set(X(13), 20, "y");
      for (let x = 14; x <= 16; x++) c.set(X(x), 20, "e");
      c.set(X(17), 20, "S");
      for (let x = 13; x <= 16; x++) c.set(X(x), 21, "S");
    }
    // straight, full brows
    for (let x = 12; x <= 16; x++) c.set(X(x), 16, "B");
    for (let x = 13; x <= 15; x++) c.set(X(x), 15, "B");
  };
  eye(-1);
  eye(1);

  // 6 ─ nose: soft, rounded tip, light from her left
  c.set(21, 20, "S");
  c.set(21, 21, "S");
  c.set(18, 23, "S");
  c.set(21, 23, "S");
  c.set(19, 24, "S");
  c.set(20, 24, "S");
  // the nose chain, a tiny sparkling arch
  for (const [x, y, k] of [[18, 23, "g"], [19, 22, "j"], [20, 22, "g"], [21, 23, "g"]] as const) c.set(x, y, k);

  // 7 ─ lips: full and red
  mouth(c, look.expr);

  // 8 ─ the hair in front: face-framing curtains, then the wispy fringe
  const sideEnd = long ? 31 : 30;
  for (let y = 11; y <= sideEnd; y++) {
    const hw = faceHalf(y);
    if (hw < 0) continue;
    const cover = y < 19 ? 2.4 : y < 25 ? 1.6 : 1.1;
    for (let x = 0; x < BUST_W; x++) {
      const d = dx(x);
      if (d > hw + 0.5 || d < hw - cover) continue;
      if (d < hw - cover + 1 && hash(x, y >> 1) < 0.3) continue; // wisps
      c.set(x, y, hairAt(x, y, true));
    }
  }
  if (long) {
    // the long burgundy layers fall forward over her shoulders
    for (let y = 26; y < BUST_H; y++)
      for (let x = 0; x < BUST_W; x++) {
        const wave = Math.sin(y / 3) * 0.8;
        const d = dx(x) + wave;
        const inner = 8.5 + (y - 26) * 0.12;
        const outer = 14 + (y - 26) * 0.18;
        if (d >= inner && d <= outer && y <= 41 + Math.round(hash(x, 2) * 3)) c.set(x, y, hairAt(x, y, true));
      }
  }
  for (let x = 9; x <= 30; x++) {
    const dPart = Math.abs(x - 18);
    let bottom = Math.round(12.5 + dPart * 0.42 + (hash(x, 21) - 0.5) * 2.4);
    if (x === 15 || x === 24) bottom = 17; // loose wisps over her brows
    if (x === 10 || x === 29) bottom = 19;
    bottom = Math.min(bottom, 19);
    for (let y = 6; y <= bottom; y++) {
      // see-through: skin shows between the wisps near the ends
      if (y > bottom - 3 && y > 10 && hash(x, 31) < 0.3) continue;
      const tipCol = y >= bottom - 1 && hash(x, 4) > 0.62;
      c.set(x, y, tipCol && look.hair !== "long" ? "r" : hash(x, 1) < 0.16 || (y === bottom && hash(x, 8) < 0.5) ? "H" : y < 9 ? hairAt(x, y) : "h");
    }
    c.paint(x, bottom + 1, "S", "s");
  }

  // 9 ─ glasses, earrings, circlet
  if (look.glasses) glasses(c, look.glasses);
  if (look.earrings)
    for (const x of [9, 30]) {
      c.set(x, 26, "g");
      c.set(x, 27, "g");
      c.set(x, 28, "j");
      c.set(x, 29, "g");
    }
  if (look.circlet) {
    for (let x = 9; x <= 30; x++) c.set(x, Math.round(9.4 + ((x - MID) / 10) ** 2 * 2), "g");
    c.set(19, 8, "g");
    c.set(20, 8, "g");
    c.set(19, 9, "j");
    c.set(20, 9, "j");
  }

  c.outline();
  return c.rows();
}

function mouth(c: Canvas, expr: Expression) {
  const span = (y: number, x0: number, x1: number, k: string) => {
    for (let x = x0; x <= x1; x++) c.set(x, y, k);
  };
  if (expr === "grin") {
    // the big smile from the photos, with the gem on her tooth
    c.set(15, 25, "S");
    c.set(24, 25, "S");
    c.set(16, 26, "L");
    span(26, 17, 22, "l");
    c.set(23, 26, "L");
    c.set(16, 27, "L");
    span(27, 17, 22, "t");
    c.set(23, 27, "L");
    c.set(18, 27, "j");
    c.set(17, 28, "L");
    span(28, 18, 21, "l");
    c.set(22, 28, "L");
    span(29, 18, 21, "l");
    c.set(19, 29, "m");
  } else if (expr === "pout") {
    span(26, 18, 21, "l");
    c.set(16, 27, "S");
    span(27, 17, 22, "L");
    c.set(23, 27, "S");
    span(28, 17, 22, "l");
    c.set(18, 28, "m");
    c.set(19, 28, "m");
    span(29, 18, 21, "l");
  } else {
    c.set(16, 26, "L");
    c.set(23, 26, "L");
    span(26, 18, 21, "l");
    span(27, 17, 22, "L");
    span(28, 18, 21, "l");
    c.set(19, 28, "m");
  }
}

function outfit(c: Canvas, look: Look) {
  for (let y = 33; y < BUST_H; y++)
    for (let x = 0; x < BUST_W; x++) {
      const d = dx(x);
      const k = c.get(x, y);
      const body = k === "c";
      switch (look.outfit) {
        case "coat": {
          // black pea coat open over a white shirt with a spread collar
          if (y >= 35 && d <= 6.2 - (y - 35) * 0.42) c.set(x, y, d <= 2.6 - (y - 35) * 0.5 ? "s" : d > 4.6 - (y - 35) * 0.4 && y < 38 ? "W" : "w");
          if (body && Math.abs(d - (6.9 - (y - 35) * 0.42)) < 0.55) c.set(x, y, "C");
          if (body && y > 39 && d > 13 && hash(x, y) < 0.3) c.set(x, y, "C");
          break;
        }
        case "cardigan": {
          // blue knit cardigan, open over a black top cut low enough for the butterfly
          if (body && hash(x, y) < 0.33) c.set(x, y, "C");
          const open = 4.4 + (y - 35) * 0.25;
          if (y >= 35 && d <= open) c.set(x, y, d <= 4 - (y - 35) * 0.35 ? "s" : "w");
          if (y >= 36 && Math.abs(d - open - 0.8) < 0.5 && y % 3 === 0) c.set(x, y, "x");
          break;
        }
        case "lace": {
          // white lace with a little gold embroidery
          if (body && ((x + y * 2) % 4 === 0 || hash(x, y) < 0.12)) c.set(x, y, "C");
          if (y >= 35 && d <= 7.5 - (y - 35) * 0.75) c.set(x, y, "s");
          if (body && hash(x * 3, y) < 0.05 && d > 8) c.set(x, y, "x");
          break;
        }
        case "tee": {
          if (y >= 35 && y <= 37 && d <= 3.6 - (y - 35) * 0.6) c.set(x, y, "s");
          if (body && y >= 35 && Math.abs(d - (3.9 - (y - 35) * 0.6)) < 0.6 && y <= 38) c.set(x, y, "C");
          // the print on her tee
          if (body && y >= 41 && x >= 9 && x <= 16 && hash(x, y) < 0.35) c.set(x, y, "x");
          break;
        }
        case "scarf": {
          // a white mesh top under a soft lilac-and-blue scarf
          if (body && x % 2 === 0 && y % 2 === 0) c.set(x, y, "C");
          const sh = 6.5 + (y - 31) * 0.9;
          if (y >= 31 && y <= 39 && d <= sh) c.set(x, y, hash(x, y) < 0.45 ? "X" : "x");
          break;
        }
      }
    }
}

function jewelleryBelow(c: Canvas, look: Look) {
  if (look.choker) {
    for (let x = 16; x <= 23; x++) c.set(x, 33, "n");
    c.set(19, 34, "n");
    c.set(20, 34, "g");
  }
  if (look.butterfly) {
    // fine gold chain down to her black butterfly
    for (let i = 0; i <= 4; i++) {
      c.set(15 + Math.round(i * 0.6), 34 + i, "g");
      c.set(24 - Math.round(i * 0.6), 34 + i, "g");
    }
    for (const [x, y] of [[17, 39], [18, 39], [21, 39], [22, 39], [18, 40], [19, 40], [20, 40], [21, 40], [18, 41], [21, 41], [19, 39], [20, 39]]) c.set(x, y, "n");
    c.set(19, 39, "j"); // a glint on the body
  } else if (look.outfit !== "tee" && look.outfit !== "scarf") {
    for (let i = 0; i <= 6; i++) {
      c.set(14 + Math.round(i * 0.8), 33 + i, "g");
      c.set(25 - Math.round(i * 0.8), 33 + i, "g");
    }
    c.set(19, 40, "g");
    c.set(20, 40, "g");
    c.set(19, 41, "g");
    c.set(20, 41, "j");
    c.set(19, 42, "g");
  }
}

function glasses(c: Canvas, kind: "aviator" | "cateye") {
  const av = kind === "aviator";
  const inLens = (x: number, y: number, cx: number) => {
    const cy = av ? 19.4 : 19.2;
    const ry = y < cy ? (av ? 2.6 : 2.4) : av ? 3.6 : 2.9;
    return ((x - cx) / (av ? 4.8 : 4.4)) ** 2 + ((y - cy) / ry) ** 2 <= 1;
  };
  for (const cx of [14.5, 24.5])
    for (let y = 14; y <= 25; y++)
      for (let x = 8; x <= 31; x++) {
        if (!inLens(x, y, cx)) continue;
        const edge = !inLens(x + 1, y, cx) || !inLens(x - 1, y, cx) || !inLens(x, y + 1, cx) || !inLens(x, y - 1, cx);
        const thickTop = !av && !inLens(x, y - 2, cx) && y < 19;
        if (edge || thickTop) c.set(x, y, "G");
      }
  if (av) {
    for (let x = 18; x <= 21; x++) c.set(x, 17, "G"); // the double bridge
    for (const x of [6, 7, 8, 31, 32, 33]) c.set(x, 18, "G");
  } else {
    for (const [x, y] of [[9, 16], [10, 16], [9, 17], [30, 16], [29, 16], [30, 17]]) c.set(x, y, "G"); // cat-eye flicks
    for (let x = 18; x <= 21; x++) c.set(x, 18, "G");
  }
}

/* ------------------------------------------------------------------ */
/* In-game sprite: 16×20                                               */
/* ------------------------------------------------------------------ */

export const BODY_W = 16;
export const BODY_H = 20;

const BODY: Grid = [
  "......oooo......",
  "....oohhhhoo....",
  "...ohhhhihhho...",
  "..ohhihhhhihho..",
  "..ohhhhhhhhhho..",
  ".ohhhhhHhhhhhho.",
  ".ohhhshHhshhhho.",
  ".ohhsBBshBBshho.",
  ".ohhsKKssKKshho.",
  ".orhseEsseEshro.",
  ".orrbsfSsfsbrro.",
  ".orrssLllLssrro.",
  ".orrossssssorro.",
  "orro.osssso.orro",
  ".oo.occwwcco.oo.",
  "...occwnnwcco...",
  "...occcwwccco...",
  "...ocCccccCco...",
  "....ocCcccCco...",
  "....ooooooooo...",
];

const EXPR: Record<Expression, Overlay> = {
  grin: [[7, 11, "t"], [8, 11, "t"]],
  pout: [[6, 11, "l"], [9, 11, "l"], [7, 11, "L"], [8, 11, "L"]],
  smile: [],
};

const NOSE_CHAIN: Overlay = [[8, 10, "g"]];

const LONG: Overlay = (() => {
  const o: Overlay = [];
  for (let y = 13; y <= 17; y++) o.push([0, y, "o"], [1, y, "r"], [2, y, "r"], [13, y, "r"], [14, y, "r"], [15, y, "o"]);
  o.push([1, 18, "o"], [2, 18, "o"], [13, 18, "o"], [14, 18, "o"], [3, 13, "r"], [12, 13, "r"], [3, 14, "o"], [12, 14, "o"]);
  return o;
})();

const GLASSES: Overlay = [
  [4, 8, "G"], [7, 8, "G"], [8, 8, "G"], [11, 8, "G"],
  [4, 9, "G"], [7, 9, "G"], [8, 9, "G"], [11, 9, "G"],
  [5, 10, "G"], [6, 10, "G"], [9, 10, "G"], [10, 10, "G"],
];
const CATEYE: Overlay = [...GLASSES, [3, 7, "G"], [12, 7, "G"], [5, 7, "G"], [10, 7, "G"]];

const CHOKER: Overlay = [[6, 13, "n"], [7, 13, "n"], [8, 13, "n"], [9, 13, "n"]];
const EARRINGS: Overlay = [[3, 11, "g"], [12, 11, "g"], [3, 12, "g"], [12, 12, "g"]];
const CIRCLET: Overlay = [[3, 5, "g"], [4, 5, "g"], [5, 5, "g"], [6, 5, "g"], [7, 5, "j"], [8, 5, "j"], [9, 5, "g"], [10, 5, "g"], [11, 5, "g"], [12, 5, "g"]];
const SCARF: Overlay = (() => {
  const o: Overlay = [[3, 13, "o"], [12, 13, "o"]];
  for (let x = 4; x <= 11; x++) o.push([x, 13, x % 2 ? "x" : "X"], [x, 14, x % 2 ? "X" : "x"]);
  return o;
})();

export function buildBody(look: Look): Grid {
  const g = BODY.map((r) => r.split(""));
  const apply = (o: Overlay) => {
    for (const [x, y, k] of o) g[y][x] = k;
  };
  apply(EXPR[look.expr]);
  apply(NOSE_CHAIN);
  if (look.hair === "long") apply(LONG);
  if (look.glasses === "aviator") apply(GLASSES);
  if (look.glasses === "cateye") apply(CATEYE);
  if (look.choker) apply(CHOKER);
  if (look.earrings) apply(EARRINGS);
  if (look.circlet) apply(CIRCLET);
  if (look.outfit === "scarf") apply(SCARF);
  if (!look.freckles) g[10] = g[10].map((k) => (k === "f" ? "s" : k));
  return g.map((r) => r.join(""));
}
