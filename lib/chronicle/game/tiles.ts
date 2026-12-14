/**
 * Ground tiles for every map, drawn once per realm into the static layer.
 * Gilded: no green anywhere (the meadow is pale gold with violet and white
 * flowers). Ashen: dead grass, bones, a river of blood.
 */

import type { Palette, Realm } from "../palette";
import { floorTile, px, rng, wallTile } from "../draw";
import { T, tileAt, type MapDef } from "./world";

type Ctx = CanvasRenderingContext2D;

export const GROUND: Record<
  Realm,
  {
    meadow: [string, string, string];
    flowers: string[];
    water: [string, string, string, string];
    wood: [string, string, string];
    cobble: [string, string, string];
    carpet: [string, string, string];
    mud: [string, string, string];
    void: string;
  }
> = {
  gilded: {
    meadow: ["#ecdca8", "#dcc68c", "#f7ecc6"],
    flowers: ["#a78bfa", "#fbf6ea", "#be185d", "#6d28d9"],
    water: ["#2b3a8b", "#3b4fb0", "#a78bfa", "#ede9fe"],
    wood: ["#c08a56", "#9a6a3e", "#6b4426"],
    cobble: ["#ddd5e4", "#bdb2cf", "#958aab"],
    carpet: ["#2b3a8b", "#1e2a66", "#e0b54a"],
    mud: ["#d4c094", "#bfa878", "#e8d9b5"],
    void: "#1a1424",
  },
  ashen: {
    meadow: ["#2a2420", "#1f1a17", "#3a312a"],
    flowers: ["#d8cbb0", "#5a0f0f", "#8b1a1a", "#9a8e78"],
    water: ["#4a0808", "#6b0f0f", "#8b1a1a", "#c42020"],
    wood: ["#3a2a1e", "#2a1d14", "#160f0a"],
    cobble: ["#302b29", "#231f1d", "#141110"],
    carpet: ["#3a0d0f", "#220708", "#8a6a3a"],
    mud: ["#2a1a14", "#1c110d", "#3a2418"],
    void: "#050404",
  },
};

function meadow(ctx: Ctx, realm: Realm, tx: number, ty: number) {
  const g = GROUND[realm];
  const r = rng(tx * 211 + ty * 97 + 5);
  const ox = tx * T;
  const oy = ty * T;
  px(ctx, ox, oy, g.meadow[0], T, T);
  // tufts of grass blades
  for (let i = 0; i < 9; i++) {
    const x = ox + Math.floor(r() * 15);
    const y = oy + 2 + Math.floor(r() * 13);
    px(ctx, x, y, g.meadow[1], 1, 2);
    px(ctx, x + 1, y + 1, g.meadow[1]);
  }
  for (let i = 0; i < 6; i++) px(ctx, ox + Math.floor(r() * T), oy + Math.floor(r() * T), g.meadow[2]);
  if (r() < 0.28) {
    // a flower (gilded) or a bone / blood fleck (ashen)
    const x = ox + 3 + Math.floor(r() * 10);
    const y = oy + 3 + Math.floor(r() * 10);
    const c = g.flowers[Math.floor(r() * g.flowers.length)];
    if (realm === "gilded") {
      px(ctx, x, y - 1, c);
      px(ctx, x - 1, y, c);
      px(ctx, x + 1, y, c);
      px(ctx, x, y + 1, c);
      px(ctx, x, y, "#f5c04a");
    } else {
      px(ctx, x, y, c, 3, 1);
      px(ctx, x - 1, y - 1, c);
      px(ctx, x + 3, y + 1, c);
    }
  }
}

function cobble(ctx: Ctx, realm: Realm, tx: number, ty: number) {
  const g = GROUND[realm];
  const r = rng(tx * 53 + ty * 211 + 9);
  const ox = tx * T;
  const oy = ty * T;
  px(ctx, ox, oy, g.cobble[2], T, T);
  for (let row = 0; row < 4; row++) {
    const off = (row + ty) % 2 ? 2 : 0;
    for (let col = -1; col < 4; col++) {
      const x = ox + col * 4 + off;
      const y = oy + row * 4;
      const x0 = Math.max(x, ox);
      const x1 = Math.min(x + 3, ox + T);
      if (x1 <= x0) continue;
      px(ctx, x0, y, r() < 0.5 ? g.cobble[0] : g.cobble[1], x1 - x0, 3);
      px(ctx, x0, y, g.cobble[0], x1 - x0, 1);
    }
  }
  if (realm === "ashen" && r() < 0.18) {
    const x = ox + Math.floor(r() * 12);
    const y = oy + Math.floor(r() * 12);
    px(ctx, x, y, "#5a0f0f", 3, 2);
    px(ctx, x + 1, y + 2, "#4a0808");
  }
}

function planks(ctx: Ctx, realm: Realm, tx: number, ty: number, vertical = false) {
  const g = GROUND[realm];
  const r = rng(tx * 17 + ty * 71 + 3);
  const ox = tx * T;
  const oy = ty * T;
  px(ctx, ox, oy, g.wood[0], T, T);
  for (let i = 0; i < 4; i++) {
    if (vertical) {
      px(ctx, ox + i * 4 + 3, oy, g.wood[2], 1, T);
      if (r() < 0.6) px(ctx, ox + i * 4 + 1, oy + Math.floor(r() * 14), g.wood[1], 1, 2);
    } else {
      px(ctx, ox, oy + i * 4 + 3, g.wood[2], T, 1);
      const seam = Math.floor(r() * 14);
      px(ctx, ox + seam, oy + i * 4, g.wood[2], 1, 3);
      if (r() < 0.6) px(ctx, ox + Math.floor(r() * 14), oy + i * 4 + 1, g.wood[1], 2, 1);
    }
  }
  if (realm === "ashen" && r() < 0.2) {
    const x = ox + Math.floor(r() * 10);
    px(ctx, x, oy + 6, "#5a0f0f", 5, 3);
    px(ctx, x + 1, oy + 9, "#4a0808", 2, 1);
  }
}

function water(ctx: Ctx, realm: Realm, tx: number, ty: number, map: MapDef) {
  const g = GROUND[realm];
  const r = rng(tx * 29 + ty * 43 + 1);
  const ox = tx * T;
  const oy = ty * T;
  px(ctx, ox, oy, g.water[0], T, T);
  for (let i = 0; i < 5; i++) {
    const x = ox + Math.floor(r() * 12);
    const y = oy + Math.floor(r() * 15);
    px(ctx, x, y, g.water[1], 4, 1);
  }
  // banks: a lip of earth where water meets land
  const land = (c: string) => c !== "~" && c !== "b";
  if (land(tileAt(map, tx - 1, ty))) px(ctx, ox, oy, g.water[1], 2, T);
  if (land(tileAt(map, tx + 1, ty))) px(ctx, ox + T - 2, oy, g.water[1], 2, T);
  if (land(tileAt(map, tx, ty - 1))) px(ctx, ox, oy, realm === "gilded" ? "#b8892b" : "#1a1210", T, 2);
}

function carpet(ctx: Ctx, realm: Realm, tx: number, ty: number, map: MapDef) {
  const g = GROUND[realm];
  const ox = tx * T;
  const oy = ty * T;
  px(ctx, ox, oy, g.carpet[0], T, T);
  const r = rng(tx * 5 + ty * 3);
  for (let i = 0; i < 6; i++) px(ctx, ox + Math.floor(r() * T), oy + Math.floor(r() * T), g.carpet[1]);
  if (tileAt(map, tx - 1, ty) !== ",") px(ctx, ox + 1, oy, g.carpet[2], 1, T);
  if (tileAt(map, tx + 1, ty) !== ",") px(ctx, ox + T - 2, oy, g.carpet[2], 1, T);
  if ((ty % 2) === 0) {
    const cx = ox + 8;
    const cy = oy + 8;
    px(ctx, cx, cy - 2, g.carpet[2]);
    px(ctx, cx - 2, cy, g.carpet[2]);
    px(ctx, cx + 2, cy, g.carpet[2]);
    px(ctx, cx, cy + 2, g.carpet[2]);
  }
  if (realm === "ashen" && r() < 0.35) px(ctx, ox + 4 + Math.floor(r() * 6), oy + 3 + Math.floor(r() * 8), "#5a0f0f", 4, 3);
}

function flagstone(ctx: Ctx, pal: Palette, realm: Realm, tx: number, ty: number) {
  const ox = tx * T;
  const oy = ty * T;
  const r = rng(tx * 61 + ty * 19 + 11);
  px(ctx, ox, oy, pal.j, T, T);
  const big = (tx + ty) % 2 === 0;
  if (big) px(ctx, ox + 1, oy + 1, pal.g, T - 2, T - 2);
  else {
    px(ctx, ox + 1, oy + 1, pal.g, 6, 6);
    px(ctx, ox + 8, oy + 1, pal.g, 7, 6);
    px(ctx, ox + 1, oy + 8, pal.g, 14, 7);
  }
  for (let i = 0; i < 5; i++) px(ctx, ox + 1 + Math.floor(r() * 14), oy + 1 + Math.floor(r() * 14), pal.n);
  px(ctx, ox + 1, oy + 1, realm === "gilded" ? "#ddd5e8" : "#4a4442", T - 2, 1);
  if (realm === "ashen" && r() < 0.15) {
    // a crack with blood in it
    let x = ox + 3 + Math.floor(r() * 9);
    for (let y = oy + 2; y < oy + 13; y++) {
      px(ctx, x, y, y % 3 ? pal.j : "#5a0f0f");
      if (r() < 0.4) x += r() < 0.5 ? -1 : 1;
    }
  }
}

function mud(ctx: Ctx, realm: Realm, tx: number, ty: number) {
  const g = GROUND[realm];
  const r = rng(tx * 37 + ty * 83 + 2);
  const ox = tx * T;
  const oy = ty * T;
  px(ctx, ox, oy, g.mud[0], T, T);
  for (let i = 0; i < 14; i++) px(ctx, ox + Math.floor(r() * T), oy + Math.floor(r() * T), r() < 0.6 ? g.mud[1] : g.mud[2], r() < 0.3 ? 2 : 1, 1);
  // boot prints
  if (r() < 0.4) {
    const x = ox + 3 + Math.floor(r() * 8);
    const y = oy + 3 + Math.floor(r() * 8);
    px(ctx, x, y, g.mud[1], 2, 3);
    px(ctx, x + 4, y + 3, g.mud[1], 2, 3);
  }
  if (realm === "ashen" && r() < 0.35) {
    const x = ox + Math.floor(r() * 12);
    const y = oy + Math.floor(r() * 12);
    px(ctx, x, y, "#4a0808", 4, 2);
    px(ctx, x + 1, y + 2, "#8b1a1a", 2, 1);
  }
}

export function sideWall(ctx: Ctx, pal: Palette, tx: number, ty: number) {
  const ox = tx * T;
  const oy = ty * T;
  px(ctx, ox, oy, pal.n, T, T);
  const r = rng(tx * 31 + ty * 17);
  for (let y = 0; y < T; y += 8) {
    px(ctx, ox, oy + y, pal.j, T, 1);
    const off = (ty * 2 + y / 8) % 2 ? 0 : 8;
    px(ctx, ox + off, oy + y, pal.j, 1, 8);
    px(ctx, ox + off + 1, oy + y + 1, pal.g, 6, 1);
    if (r() < 0.4) px(ctx, ox + Math.floor(r() * 14), oy + y + 3 + Math.floor(r() * 3), pal.j);
  }
}

function palisade(ctx: Ctx, realm: Realm, tx: number, ty: number, map: MapDef) {
  const g = GROUND[realm];
  const ox = tx * T;
  const oy = ty * T;
  // ground behind the stakes
  mud(ctx, realm, tx, ty);
  const top = tileAt(map, tx, ty - 1) !== "p";
  for (let i = 0; i < 4; i++) {
    const x = ox + i * 4;
    px(ctx, x, oy + (top ? 3 : 0), g.wood[1], 3, T - (top ? 3 : 0));
    px(ctx, x, oy + (top ? 3 : 0), g.wood[0], 1, T - (top ? 3 : 0));
    px(ctx, x + 3, oy, "#00000033", 1, T);
    if (top) {
      px(ctx, x + 1, oy, g.wood[1]);
      px(ctx, x, oy + 1, g.wood[1], 3, 2);
    }
  }
  px(ctx, ox, oy + 10, g.wood[2], T, 2); // binding rope
  if (realm === "ashen" && (tx * 7 + ty) % 5 === 0) {
    for (let i = 0; i < 6; i++) px(ctx, ox + 5, oy + 4 + i, i < 3 ? "#c42020" : "#8b1a1a");
  }
}

export function drawTiles(ctx: Ctx, pal: Palette, realm: Realm, map: MapDef) {
  for (let ty = 0; ty < map.h; ty++) {
    for (let tx = 0; tx < map.w; tx++) {
      const c = tileAt(map, tx, ty);
      switch (c) {
        case "#":
          wallTile(ctx, pal, tx, ty, tileAt(map, tx, ty + 1) !== "#");
          break;
        case "X":
          sideWall(ctx, pal, tx, ty);
          break;
        case "p":
          palisade(ctx, realm, tx, ty, map);
          break;
        case ".":
          floorTile(ctx, pal, tx, ty);
          break;
        case ":":
          flagstone(ctx, pal, realm, tx, ty);
          break;
        case ",":
          carpet(ctx, realm, tx, ty, map);
          break;
        case "_":
          planks(ctx, realm, tx, ty);
          break;
        case "b":
          water(ctx, realm, tx, ty, map);
          planks(ctx, realm, tx, ty, true);
          break;
        case "=":
          cobble(ctx, realm, tx, ty);
          break;
        case '"':
        case "T":
          meadow(ctx, realm, tx, ty);
          break;
        case "~":
          water(ctx, realm, tx, ty, map);
          break;
        case "m":
          mud(ctx, realm, tx, ty);
          break;
        default:
          px(ctx, tx * T, ty * T, GROUND[realm].void, T, T);
      }
    }
  }
}

/** Where the water is, for the animated shimmer. */
export function waterTiles(map: MapDef) {
  const out: Array<[number, number]> = [];
  for (let ty = 0; ty < map.h; ty++) for (let tx = 0; tx < map.w; tx++) if (tileAt(map, tx, ty) === "~") out.push([tx, ty]);
  return out;
}
