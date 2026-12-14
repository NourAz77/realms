/**
 * Map model shared by every place in the Chronicle: the overworld and the
 * towns. A map is a grid of tile characters plus entities (people and props),
 * named spawn points and exits to other maps.
 * Positions are in art pixels; an entity's (x, y) is the centre of its feet.
 */

import type { Palette, Realm } from "../palette";

export const T = 16;

export type Dir = "down" | "up" | "left" | "right";

export type TownId = "starlit" | "hollow" | "guild" | "academy" | "arena" | "citadel" | "camp";
export type MapId = "overworld" | TownId;

/** Chapter order along the road. */
export const TOWN_ORDER: TownId[] = ["starlit", "hollow", "guild", "academy", "arena", "citadel", "camp"];

export type EntityKind =
  | "npc"
  | "shrine"
  | "chest"
  | "pedestal"
  | "urn"
  | "pike"
  | "tree"
  | "building"
  | "shelf"
  | "lectern"
  | "anvil"
  | "forge"
  | "stall"
  | "dummy"
  | "crystal"
  | "campfire"
  | "tent"
  | "sign"
  | "raven"
  | "table"
  | "barrel"
  | "cage"
  | "well"
  | "bench"
  | "beastgate";

export interface Entity {
  id: string;
  kind: EntityKind;
  x: number;
  y: number;
  /** collision box around the feet (0 = walk-through) */
  w: number;
  h: number;
  interact?: string;
  /** npc look (see npcs.ts) */
  look?: string;
  /** prop variant (building type, tree colour…) */
  variant?: string;
  /** only exists in this realm */
  realm?: Realm;
  /** relic slot in the town's relic list: hidden when the slot is empty */
  relic?: number;
  /** education slot (Starlit Tower lecterns): hidden when empty */
  edu?: number;
}

export interface Spawn {
  x: number;
  y: number;
  dir: Dir;
}

/** Stepping inside this rectangle (feet point) travels to another map. */
export interface Exit {
  x: number;
  y: number;
  w: number;
  h: number;
  to: MapId;
  spawn: string;
}

export interface GoreSet {
  corpses?: Array<{ x: number; y: number }>;
  heads?: Array<{ x: number; y: number }>;
  arms?: Array<{ x: number; y: number }>;
  entrails?: Array<{ x: number; y: number }>;
  skulls?: Array<{ x: number; y: number }>;
  pools?: Array<{ x: number; y: number; rx: number; ry: number }>;
  trails?: Array<{ x0: number; y0: number; x1: number; y1: number }>;
  /** splatter with running drips, drawn every frame (walls) */
  wallSplatter?: Array<{ x: number; y: number }>;
  handprints?: Array<{ x: number; y: number }>;
}

type Ctx = CanvasRenderingContext2D;

export interface MapDef {
  id: MapId;
  /** title card */
  chapter: string;
  name: string;
  ashenName: string;
  w: number; // tiles
  h: number;
  tiles: string[];
  spawns: Record<string, Spawn>;
  exits: Exit[];
  entities: Entity[];
  gore?: GoreSet;
  /** extra art baked into the static layer, after tiles */
  decor?: (ctx: Ctx, pal: Palette, realm: Realm) => void;
  /** animated art under the entities, every frame */
  animate?: (ctx: Ctx, pal: Palette, realm: Realm, t: number, reduced: boolean) => void;
}

/* ------------------------------------------------------------------ */
/* Tiles                                                               */
/* ------------------------------------------------------------------ */

/**
 * Tile legend
 *  #  brick wall face        X  wall top / side wall     p  palisade
 *  .  sand / dirt            :  flagstones               ,  carpet
 *  _  wooden planks          =  cobbled road             "  meadow
 *  ~  water (blood in Ashen) b  bridge                   T  tree (on meadow)
 *  m  mud                    (space) nothing
 */
const SOLID = new Set(["#", "X", "p", "~", "T", " "]);

export function tileAt(map: MapDef, tx: number, ty: number) {
  if (tx < 0 || ty < 0 || tx >= map.w || ty >= map.h) return " ";
  return map.tiles[ty][tx] ?? " ";
}

export function isSolidTile(map: MapDef, tx: number, ty: number) {
  return SOLID.has(tileAt(map, tx, ty));
}

/* ------------------------------------------------------------------ */
/* Builders                                                            */
/* ------------------------------------------------------------------ */

export type TileGrid = string[][];

export function grid(w: number, h: number, fill: string): TileGrid {
  return Array.from({ length: h }, () => Array.from({ length: w }, () => fill));
}

export function rect(g: TileGrid, x: number, y: number, w: number, h: number, ch: string) {
  for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) if (g[yy]?.[xx] !== undefined) g[yy][xx] = ch;
}

/** A walled town: 3 rows of wall to the north, side walls, a gate in the south wall. */
export function walled(w: number, h: number, floor: string, gate: number[], wall = "#", side = "X"): TileGrid {
  const g = grid(w, h, floor);
  rect(g, 0, 0, w, 3, wall);
  for (let y = 0; y < h; y++) {
    g[y][0] = side;
    g[y][w - 1] = side;
  }
  for (let x = 0; x < w; x++) g[h - 1][x] = gate.includes(x) ? "=" : side;
  return g;
}

/** Turn a grid into tile rows plus the tree entities its "T" tiles stand for. */
export function finish(g: TileGrid, idPrefix: string): { tiles: string[]; trees: Entity[] } {
  const trees: Entity[] = [];
  g.forEach((row, ty) =>
    row.forEach((c, tx) => {
      if (c !== "T") return;
      const v = (tx * 7 + ty * 13) % 5;
      trees.push({
        id: `${idPrefix}-tree-${tx}-${ty}`,
        kind: "tree",
        x: tx * T + 8,
        y: ty * T + 15,
        w: 0,
        h: 0,
        variant: String(v),
      });
    })
  );
  return { tiles: g.map((r) => r.join("")), trees };
}

/** The usual south-gate exit and its matching spawn for a town map. */
export function southGate(w: number, h: number, gate: number[]): { exit: Omit<Exit, "to" | "spawn">; spawn: Spawn } {
  const x0 = gate[0] * T;
  const x1 = (gate[gate.length - 1] + 1) * T;
  return {
    exit: { x: x0, y: (h - 1) * T + 9, w: x1 - x0, h: 8 },
    spawn: { x: (x0 + x1) / 2, y: (h - 2) * T + 6, dir: "up" },
  };
}
