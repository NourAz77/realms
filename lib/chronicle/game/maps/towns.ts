/**
 * The other towns of the Chronicle. Each one is a chapter of the career;
 * who stands where is fixed here, what they say comes from the CMS.
 */

import type { Palette, Realm } from "../../palette";
import { banner, px, rng, torch } from "../../draw";
import { finish, grid, rect, southGate, walled, type Entity, type MapDef, type TileGrid } from "../world";

type Ctx = CanvasRenderingContext2D;

const W = 26;
const H = 18;
const GATE = [12, 13];

const npc = (id: string, x: number, y: number, look: string, interact: string): Entity => ({ id, kind: "npc", x, y, w: 14, h: 6, look, interact });
const prop = (id: string, kind: Entity["kind"], x: number, y: number, w: number, h: number, extra: Partial<Entity> = {}): Entity => ({ id, kind, x, y, w, h, ...extra });
const pike = (id: string, x: number, y: number): Entity => ({ id, kind: "pike", x, y, w: 6, h: 4, realm: "ashen" });
const cage = (id: string, x: number, y: number): Entity => ({ id, kind: "cage", x, y, w: 8, h: 4, realm: "ashen" });

/** Loose pages scattered over the floor (the burned library). */
function pages(ctx: Ctx, seed: number, n: number, x0: number, y0: number, w: number, h: number) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const x = x0 + Math.floor(r() * w);
    const y = y0 + Math.floor(r() * h);
    px(ctx, x, y, "#9a8e78", 4, 3);
    px(ctx, x, y, "#d8cbb0", 3, 2);
    if (r() < 0.3) px(ctx, x + 2, y + 1, "#8b1a1a");
    if (r() < 0.3) px(ctx, x + 3, y, "#1a1210");
  }
}

/** A tall window in the north wall: stars by night (gilded), red glow and broken glass (ashen). */
function wallWindow(ctx: Ctx, pal: Palette, realm: Realm, x: number) {
  px(ctx, x - 1, 7, pal.o, 14, 30);
  px(ctx, x, 9, realm === "gilded" ? "#1e2a66" : "#2a0606", 12, 27);
  px(ctx, x + 2, 8, realm === "gilded" ? "#1e2a66" : "#2a0606", 8, 1);
  const r = rng(x);
  for (let i = 0; i < 9; i++) px(ctx, x + 1 + Math.floor(r() * 10), 10 + Math.floor(r() * 24), realm === "gilded" ? (i % 3 ? "#fbf6ea" : "#f5c04a") : "#050404");
  px(ctx, x + 5, 9, pal.o, 2, 27);
  px(ctx, x, 21, pal.o, 12, 1);
  if (realm === "ashen") {
    px(ctx, x + 2, 12, "#c42020", 2, 3);
    for (let k = 0; k < 10; k++) px(ctx, x + 3, 15 + k, k % 3 ? "#8b1a1a" : "#c42020");
  }
}

function circleRune(ctx: Ctx, realm: Realm, cx: number, cy: number, rx: number, ry: number) {
  const c1 = realm === "gilded" ? "#6d28d9" : "#4a0808";
  const c2 = realm === "gilded" ? "#a78bfa" : "#8b1a1a";
  for (let a = 0; a < Math.PI * 2; a += 0.01) {
    px(ctx, cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, c1);
    px(ctx, cx + Math.cos(a) * (rx - 6), cy + Math.sin(a) * (ry - 3), c2);
  }
  // a five-pointed star, one point up (never a six-pointed one anywhere in the project)
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i / 5) * Math.PI * 2;
    const b = -Math.PI / 2 + ((i + 2) / 5) * Math.PI * 2;
    const x0 = cx + Math.cos(a) * (rx - 6);
    const y0 = cy + Math.sin(a) * (ry - 3);
    const x1 = cx + Math.cos(b) * (rx - 6);
    const y1 = cy + Math.sin(b) * (ry - 3);
    for (let k = 0; k <= 40; k++) px(ctx, x0 + ((x1 - x0) * k) / 40, y0 + ((y1 - y0) * k) / 40, c1);
  }
}

/* ------------------------------------------------------------------ */
/* I · Starlit Tower (education)                                       */
/* ------------------------------------------------------------------ */

function starlitTiles(): TileGrid {
  const g = walled(W, H, ":", GATE);
  rect(g, 12, 3, 2, H - 4, ",");
  return g;
}

const starGate = southGate(W, H, GATE);

export const STARLIT: MapDef = {
  id: "starlit",
  chapter: "Chapter I",
  name: "The Starlit Tower",
  ashenName: "The Burned Library",
  w: W,
  h: H,
  tiles: finish(starlitTiles(), "starlit").tiles,
  spawns: { gate: starGate.spawn },
  exits: [{ ...starGate.exit, to: "overworld", spawn: "at-starlit" }],
  entities: [
    ...[40, 72, 104, 312, 344, 376].map((x, i) => prop(`shelf-${i}`, "shelf", x, 66, 30, 10)),
    npc("librarian", 208, 92, "librarian", "chapter:starlit"),
    prop("lectern-0", "lectern", 120, 150, 12, 6, { edu: 0 }),
    prop("lectern-1", "lectern", 296, 150, 12, 6, { edu: 1 }),
    prop("lectern-2", "lectern", 296, 222, 12, 6, { edu: 2 }),
    npc("student", 112, 220, "student", "folk:starlit:0"),
    prop("urn-sw", "urn", 36, 262, 10, 6),
    prop("urn-se", "urn", 380, 262, 10, 6),
    cage("cage-1", 60, 170),
    pike("pike-1", 360, 190),
  ],
  gore: {
    corpses: [{ x: 168, y: 240 }, { x: 260, y: 120 }],
    arms: [{ x: 330, y: 250 }],
    skulls: [{ x: 24, y: 120 }, { x: 30, y: 126 }],
    pools: [{ x: 180, y: 244, rx: 12, ry: 4 }, { x: 250, y: 124, rx: 10, ry: 3 }, { x: 208, y: 150, rx: 8, ry: 3 }],
    trails: [{ x0: 190, y0: 244, x1: 196, y1: 287 }],
    wallSplatter: [{ x: 128, y: 30 }, { x: 290, y: 28 }],
    handprints: [{ x: 60, y: 50 }, { x: 350, y: 44 }],
  },
  decor: (ctx, pal, realm) => {
    circleRune(ctx, realm, 208, 160, 52, 26);
    [150, 254].forEach((x) => wallWindow(ctx, pal, realm, x));
    if (realm === "ashen") {
      pages(ctx, 4, 70, 20, 80, 380, 190);
      // scorch marks
      const r = rng(9);
      for (let i = 0; i < 10; i++) {
        const x = 30 + Math.floor(r() * 360);
        const y = 70 + Math.floor(r() * 190);
        for (let k = 0; k < 30; k++) px(ctx, x + Math.floor(r() * 16) - 8, y + Math.floor(r() * 8) - 4, "#0d0b0a");
      }
    }
  },
  animate: (ctx, pal, realm, t) => {
    [136, 280].forEach((x) => torch(ctx, pal, x, 18, t, realm));
  },
};

/* ------------------------------------------------------------------ */
/* II · Artisan's Hollow (3S internship)                               */
/* ------------------------------------------------------------------ */

function hollowTiles(): TileGrid {
  const g = walled(W, H, ".", GATE);
  rect(g, 1, 3, W - 2, 7, "_");
  return g;
}

const hollowGate = southGate(W, H, GATE);

function toolRack(ctx: Ctx, pal: Palette, realm: Realm, x: number) {
  px(ctx, x, 14, pal.o, 40, 3);
  px(ctx, x + 1, 15, realm === "gilded" ? "#9a6a3e" : "#2a1d14", 38, 1);
  for (let i = 0; i < 5; i++) {
    const tx = x + 4 + i * 8;
    px(ctx, tx, 17, pal.o, 1, 12);
    if (i % 2) px(ctx, tx - 2, 28, realm === "gilded" ? "#8f88a3" : "#3a3534", 5, 3);
    else {
      px(ctx, tx - 1, 28, realm === "gilded" ? "#8f88a3" : "#3a3534", 1, 4);
      px(ctx, tx + 1, 28, realm === "gilded" ? "#8f88a3" : "#3a3534", 1, 4);
    }
  }
  if (realm === "ashen") {
    // something hangs from the last hook
    px(ctx, x + 36, 17, "#9a8e78", 1, 6);
    px(ctx, x + 34, 23, "#8a8f8a", 4, 4);
    for (let k = 0; k < 8; k++) px(ctx, x + 36, 27 + k, k < 4 ? "#c42020" : "#8b1a1a");
  }
}

export const HOLLOW: MapDef = {
  id: "hollow",
  chapter: "Chapter II",
  name: "Artisan's Hollow",
  ashenName: "The Chained Forge",
  w: W,
  h: H,
  tiles: finish(hollowTiles(), "hollow").tiles,
  spawns: { gate: hollowGate.spawn },
  exits: [{ ...hollowGate.exit, to: "overworld", spawn: "at-hollow" }],
  entities: [
    prop("forge", "forge", 316, 80, 30, 12),
    prop("anvil", "anvil", 260, 124, 18, 6),
    npc("craftmaster", 208, 104, "craftmaster", "chapter:hollow"),
    prop("bench-1", "table", 96, 92, 28, 8),
    prop("bench-2", "table", 96, 136, 28, 8),
    prop("barrel-1", "barrel", 36, 78, 12, 6),
    prop("barrel-2", "barrel", 52, 82, 12, 6),
    prop("barrel-3", "barrel", 380, 140, 12, 6),
    npc("apprentice", 136, 206, "apprentice", "folk:hollow:0"),
    prop("lectern", "lectern", 300, 210, 12, 6),
    prop("urn-sw", "urn", 36, 262, 10, 6),
    prop("urn-se", "urn", 380, 262, 10, 6),
    pike("pike-1", 64, 190),
    pike("pike-2", 352, 196),
    cage("cage-1", 380, 220),
  ],
  gore: {
    corpses: [{ x: 280, y: 170 }],
    heads: [{ x: 248, y: 140 }],
    entrails: [{ x: 228, y: 132 }],
    pools: [{ x: 256, y: 132, rx: 14, ry: 5 }, { x: 290, y: 176, rx: 12, ry: 4 }, { x: 120, y: 214, rx: 8, ry: 3 }],
    trails: [{ x0: 270, y0: 176, x1: 210, y1: 250 }, { x0: 210, y0: 250, x1: 204, y1: 287 }],
    wallSplatter: [{ x: 196, y: 30 }, { x: 356, y: 36 }],
    handprints: [{ x: 40, y: 44 }],
  },
  decor: (ctx, pal, realm) => {
    toolRack(ctx, pal, realm, 60);
    toolRack(ctx, pal, realm, 150);
  },
  animate: (ctx, pal, realm, t) => {
    [236, 380].forEach((x) => torch(ctx, pal, x, 18, t, realm));
  },
};

/* ------------------------------------------------------------------ */
/* III · Guild Town (Wereact)                                          */
/* ------------------------------------------------------------------ */

function guildTiles(): TileGrid {
  const g = walled(W, H, "=", GATE);
  rect(g, 1, 3, W - 2, 4, ":");
  return g;
}

const guildGate = southGate(W, H, GATE);

export const GUILD: MapDef = {
  id: "guild",
  chapter: "Chapter III",
  name: "Guild Town",
  ashenName: "The Plague Market",
  w: W,
  h: H,
  tiles: finish(guildTiles(), "guild").tiles,
  spawns: { gate: guildGate.spawn },
  exits: [{ ...guildGate.exit, to: "overworld", spawn: "at-guild" }],
  entities: [
    prop("tavern", "building", 92, 104, 60, 40, { variant: "tavern", interact: "game:tavern" }),
    prop("house", "building", 330, 100, 44, 36, { variant: "house-violet" }),
    npc("tavernkeeper", 138, 124, "tavernkeeper", "folk:guild:0"),
    npc("guildmaster", 214, 118, "guildmaster", "chapter:guild"),
    prop("well", "well", 214, 182, 22, 8, { interact: "game:wraith" }),
    prop("stall-1", "stall", 108, 196, 42, 10, { variant: "0" }),
    prop("stall-2", "stall", 300, 236, 42, 10, { variant: "1" }),
    npc("smith", 352, 172, "smith", "smith"),
    prop("anvil", "anvil", 322, 178, 18, 6),
    npc("scholar", 64, 236, "scholar", "folk:guild:1"),
    prop("chest", "chest", 384, 132, 18, 8, { relic: 0 }),
    prop("barrel-1", "barrel", 160, 130, 12, 6),
    prop("barrel-2", "barrel", 386, 236, 12, 6),
    cage("cage-1", 40, 160),
    pike("pike-1", 170, 250),
    pike("pike-2", 262, 160),
  ],
  gore: {
    corpses: [{ x: 160, y: 168 }, { x: 250, y: 214 }, { x: 330, y: 266 }],
    heads: [{ x: 196, y: 226 }],
    arms: [{ x: 276, y: 196 }],
    entrails: [{ x: 120, y: 226 }],
    skulls: [{ x: 26, y: 200 }, { x: 34, y: 206 }],
    pools: [{ x: 168, y: 172, rx: 14, ry: 5 }, { x: 258, y: 218, rx: 14, ry: 5 }, { x: 214, y: 190, rx: 10, ry: 3 }],
    trails: [{ x0: 170, y0: 172, x1: 236, y1: 150 }, { x0: 258, y0: 222, x1: 214, y1: 287 }],
    wallSplatter: [{ x: 190, y: 30 }, { x: 250, y: 34 }],
  },
  decor: (ctx, pal, realm) => {
    [176, 240].forEach((x) => banner(ctx, pal, x, 4, realm));
  },
  animate: (ctx, pal, realm, t, reduced) => {
    [30, 386].forEach((x) => torch(ctx, pal, x, 18, t, realm));
    if (realm === "ashen" && !reduced) {
      // flies over the rotting stalls and the dead
      for (const [cx, cy] of [[108, 178], [300, 218], [160, 160], [250, 206]]) {
        for (let i = 0; i < 6; i++) {
          const a = t / (180 + i * 30) + i;
          px(ctx, cx + Math.cos(a) * (6 + i), cy + Math.sin(a * 1.3) * 4, "#050404");
        }
      }
    }
  },
};

/* ------------------------------------------------------------------ */
/* IV · The Academy (GoMyCode)                                         */
/* ------------------------------------------------------------------ */

function academyTiles(): TileGrid {
  const g = walled(W, H, '"', GATE, "p", "p");
  rect(g, 4, 8, W - 8, 7, "m");
  rect(g, 12, 15, 2, 2, "m");
  return g;
}

const academyGate = southGate(W, H, GATE);

export const ACADEMY: MapDef = {
  id: "academy",
  chapter: "Chapter IV",
  name: "The Academy",
  ashenName: "The War Camp",
  w: W,
  h: H,
  tiles: finish(academyTiles(), "academy").tiles,
  spawns: { gate: academyGate.spawn },
  exits: [{ ...academyGate.exit, to: "overworld", spawn: "at-academy" }],
  entities: [
    ...[60, 150, 266, 356].map((x, i) => prop(`tent-${i}`, "tent", x, 96, 38, 10)),
    npc("sergeant", 208, 116, "sergeant", "chapter:academy"),
    ...[[100, 172], [132, 182], [284, 172], [316, 182]].map(([x, y], i) => prop(`dummy-${i}`, "dummy", x, y, 8, 4)),
    npc("recruit", 156, 236, "recruit", "folk:academy:0"),
    npc("recruit2", 262, 236, "recruit2", "folk:academy:1"),
    npc("sage", 52, 214, "sage", "sage"),
    prop("campfire", "campfire", 362, 222, 16, 6),
    prop("bench", "bench", 362, 248, 22, 4),
    pike("pike-1", 34, 140),
    pike("pike-2", 384, 140),
    pike("pike-3", 196, 170),
    pike("pike-4", 226, 170),
  ],
  gore: {
    corpses: [{ x: 120, y: 214 }, { x: 300, y: 206 }, { x: 214, y: 250 }],
    heads: [{ x: 160, y: 150 }, { x: 258, y: 146 }],
    arms: [{ x: 90, y: 236 }],
    entrails: [{ x: 330, y: 230 }],
    pools: [{ x: 128, y: 218, rx: 16, ry: 5 }, { x: 306, y: 210, rx: 14, ry: 5 }, { x: 208, y: 160, rx: 22, ry: 6 }, { x: 222, y: 254, rx: 10, ry: 3 }],
    trails: [{ x0: 130, y0: 220, x1: 192, y1: 287 }, { x0: 300, y0: 210, x1: 380, y1: 190 }],
  },
};

/* ------------------------------------------------------------------ */
/* VI · The Citadel (CIMF)                                             */
/* ------------------------------------------------------------------ */

function citadelTiles(): TileGrid {
  const g = walled(W, H, ":", GATE);
  rect(g, 11, 3, 4, H - 4, ",");
  return g;
}

const citadelGate = southGate(W, H, GATE);

export const CITADEL: MapDef = {
  id: "citadel",
  chapter: "Chapter VI",
  name: "The Citadel",
  ashenName: "The Iron Vault",
  w: W,
  h: H,
  tiles: finish(citadelTiles(), "citadel").tiles,
  spawns: { gate: citadelGate.spawn },
  exits: [{ ...citadelGate.exit, to: "overworld", spawn: "at-citadel" }],
  entities: [
    npc("seer", 208, 84, "seer", "chapter:citadel"),
    prop("crystal", "crystal", 208, 158, 20, 8, { interact: "crystal" }),
    prop("case-0", "pedestal", 92, 110, 14, 6, { relic: 0 }),
    prop("case-1", "pedestal", 324, 110, 14, 6, { relic: 1 }),
    prop("case-2", "pedestal", 92, 188, 14, 6, { relic: 2 }),
    prop("case-3", "pedestal", 324, 188, 14, 6, { relic: 3 }),
    npc("clerk", 136, 236, "clerk", "folk:citadel:0"),
    prop("urn-nw", "urn", 36, 70, 10, 6),
    prop("urn-ne", "urn", 380, 70, 10, 6),
    prop("urn-sw", "urn", 36, 262, 10, 6),
    prop("urn-se", "urn", 380, 262, 10, 6),
    cage("cage-1", 52, 150),
    cage("cage-2", 372, 150),
    cage("cage-3", 300, 250),
  ],
  gore: {
    corpses: [{ x: 160, y: 140 }, { x: 270, y: 226 }],
    heads: [{ x: 250, y: 120 }],
    skulls: [{ x: 120, y: 260 }, { x: 128, y: 264 }],
    pools: [{ x: 208, y: 166, rx: 16, ry: 5 }, { x: 168, y: 144, rx: 12, ry: 4 }, { x: 276, y: 230, rx: 12, ry: 4 }],
    trails: [{ x0: 208, y0: 170, x1: 204, y1: 287 }],
    wallSplatter: [{ x: 160, y: 30 }, { x: 260, y: 26 }, { x: 330, y: 36 }],
    handprints: [{ x: 90, y: 40 }, { x: 320, y: 42 }],
  },
  decor: (ctx, pal, realm) => {
    [56, 120, 284, 348].forEach((x) => banner(ctx, pal, x, 4, realm));
    if (realm === "ashen") {
      // chains across the wall
      for (let x = 20; x < 400; x += 2) px(ctx, x, 40 + Math.round(Math.sin(x / 30) * 3), x % 4 ? "#5a5552" : "#353130");
    } else {
      // gold leaf border along the wall
      px(ctx, 16, 44, "#e0b54a", 384, 1);
    }
  },
  animate: (ctx, pal, realm, t) => {
    [180, 236].forEach((x) => torch(ctx, pal, x, 18, t, realm));
  },
};

/* ------------------------------------------------------------------ */
/* End · The Camp (contact)                                            */
/* ------------------------------------------------------------------ */

const CW = 24;
const CH = 16;

function campTiles(): TileGrid {
  const g = grid(CW, CH, '"');
  for (let y = 0; y < CH; y++) {
    for (let x = 0; x < CW; x++) {
      const border = x < 2 || x >= CW - 2 || y < 2 || y >= CH - 1;
      if (border) g[y][x] = "T";
    }
  }
  // scattered trees inside the ring, kept away from the fire
  [[3, 3], [20, 3], [3, 12], [20, 12], [6, 2], [17, 2]].forEach(([x, y]) => (g[y][x] = "T"));
  rect(g, 11, 10, 2, CH - 10, "=");
  rect(g, 9, 6, 6, 4, ".");
  return g;
}

const camp = finish(campTiles(), "camp");

export const CAMP: MapDef = {
  id: "camp",
  chapter: "The End of the Road",
  name: "The Camp",
  ashenName: "The Bonfire of the Dead",
  w: CW,
  h: CH,
  tiles: camp.tiles,
  spawns: { gate: { x: 192, y: 222, dir: "up" } },
  exits: [{ x: 176, y: 241, w: 32, h: 16, to: "overworld", spawn: "at-camp" }],
  entities: [
    ...camp.trees,
    prop("campfire", "campfire", 192, 128, 18, 6),
    prop("log-1", "bench", 160, 150, 22, 4),
    prop("log-2", "bench", 226, 150, 22, 4),
    prop("tent", "tent", 104, 100, 38, 10),
    prop("raven", "raven", 252, 112, 8, 4, { interact: "raven" }),
    prop("shrine", "shrine", 304, 96, 22, 10, { interact: "shrine" }),
    prop("sign", "sign", 150, 196, 8, 4, { interact: "sign:camp:here" }),
    pike("pike-1", 120, 170),
    pike("pike-2", 266, 170),
    pike("pike-3", 300, 200),
  ],
  gore: {
    corpses: [{ x: 150, y: 120 }, { x: 236, y: 132 }, { x: 196, y: 170 }],
    heads: [{ x: 214, y: 112 }],
    arms: [{ x: 172, y: 104 }],
    entrails: [{ x: 230, y: 170 }],
    skulls: [{ x: 120, y: 140 }, { x: 128, y: 146 }, { x: 260, y: 150 }],
    pools: [{ x: 160, y: 124, rx: 14, ry: 4 }, { x: 240, y: 136, rx: 12, ry: 4 }, { x: 196, y: 176, rx: 16, ry: 5 }],
    trails: [{ x0: 196, y0: 178, x1: 190, y1: 255 }],
  },
};

