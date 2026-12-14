/**
 * The overworld: a ring road through a meadow, crossed by a river, with every
 * chapter's town along it in order. Built in code (roads, river, trees) so it
 * stays easy to change.
 *
 *   top road, west → east:     I Starlit · II Hollow · III Guild  ~river~  merchant
 *   bottom road, east → west:  IV Academy · V Arena  ~river~  VI Citadel · End Camp
 */

import { rng } from "../../draw";
import { finish, grid, rect, T, TOWN_ORDER, type Entity, type Exit, type GoreSet, type MapDef, type Spawn, type TownId } from "../world";

const W = 56;
const H = 36;

const TOP = 14; // top road rows 14–15
const BOTTOM = 30; // bottom road rows 30–31
const WEST = 3; // west road cols 3–4
const EAST = 50; // east road cols 50–51

/** Where each town's door is (px) and how its gatehouse looks. */
const TOWNS: Record<TownId, { x: number; base: number; variant: string; w: number }> = {
  starlit: { x: 200, base: TOP * T, variant: "tower", w: 40 },
  hollow: { x: 328, base: TOP * T, variant: "workshop", w: 56 },
  guild: { x: 424, base: TOP * T, variant: "guild", w: 76 },
  academy: { x: 740, base: BOTTOM * T, variant: "academy", w: 76 },
  arena: { x: 620, base: BOTTOM * T, variant: "colosseum", w: 96 },
  citadel: { x: 376, base: BOTTOM * T, variant: "citadel", w: 82 },
  camp: { x: 200, base: BOTTOM * T, variant: "camp", w: 40 },
};

const riverX = (y: number) => 31 + Math.round(Math.sin(y / 3.2) * 1.2);

function build() {
  const g = grid(W, H, '"');
  const reserved = grid(W, H, "");
  const reserve = (x: number, y: number, w: number, h: number) => rect(reserved, x, y, w, h, "r");

  // roads
  rect(g, WEST, TOP, EAST - WEST + 2, 2, "=");
  rect(g, WEST, BOTTOM, EAST - WEST + 2, 2, "=");
  rect(g, WEST, TOP, 2, BOTTOM - TOP + 2, "=");
  rect(g, EAST, TOP, 2, BOTTOM - TOP + 2, "=");
  // the plaza where the journey starts
  rect(g, 2, 11, 9, 6, "=");
  reserve(1, 10, 11, 8);
  reserve(WEST - 1, TOP - 1, EAST - WEST + 4, 4);
  reserve(WEST - 1, BOTTOM - 1, EAST - WEST + 4, 4);
  reserve(WEST - 1, TOP, 4, BOTTOM - TOP + 2);
  reserve(EAST - 1, TOP, 4, BOTTOM - TOP + 2);

  // the river, with bridges where the road crosses
  for (let y = 0; y < H; y++) {
    const x = riverX(y);
    for (const xx of [x, x + 1]) g[y][xx] = y >= TOP && y < TOP + 2 ? "b" : y >= BOTTOM && y < BOTTOM + 2 ? "b" : "~";
    reserve(x - 1, y, 4, 1);
  }

  // keep the ground in front of and around each town clear
  for (const id of TOWN_ORDER) {
    const t = TOWNS[id];
    const tx = Math.floor((t.x - t.w / 2) / T) - 1;
    const tw = Math.ceil(t.w / T) + 3;
    reserve(tx, Math.floor(t.base / T) - 7, tw, 7);
  }
  reserve(36, 11, 5, 3); // the merchant's camp

  // trees: a dense border, then scattered groves
  const r = rng(2026);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (g[y][x] !== '"' || reserved[y][x]) continue;
      const edge = Math.min(x, y, W - 1 - x, H - 1 - y);
      const p = edge < 2 ? 1 : edge < 3 ? 0.55 : 0.09 + (Math.sin(x / 3) * Math.cos(y / 4) > 0.55 ? 0.3 : 0);
      if (r() < p) g[y][x] = "T";
    }
  }
  return g;
}

const g = build();
const { tiles, trees } = finish(g, "ow");

const spawns: Record<string, Spawn> = { start: { x: 96, y: 262, dir: "up" } };
const exits: Exit[] = [];
const entities: Entity[] = [...trees];

for (const id of TOWN_ORDER) {
  const t = TOWNS[id];
  spawns[`at-${id}`] = { x: t.x, y: t.base + 22, dir: "down" };
  exits.push({ x: t.x - 9, y: t.base + 3, w: 18, h: 7, to: id, spawn: "gate" });
  entities.push({ id: `town-${id}`, kind: "building", x: t.x, y: t.base, w: t.w - 8, h: 20, variant: t.variant });
  entities.push({ id: `sign-${id}`, kind: "sign", x: t.x - t.w / 2 - 12, y: t.base - 2, w: 8, h: 4, interact: `sign:${id}` });
}

entities.push(
  { id: "herald", kind: "npc", x: 96, y: 222, w: 14, h: 6, look: "herald", interact: "herald" },
  { id: "shrine", kind: "shrine", x: 44, y: 214, w: 22, h: 10, interact: "shrine" },
  { id: "cartographer", kind: "npc", x: 150, y: 214, w: 14, h: 6, look: "cartographer", interact: "cartographer" },
  { id: "well", kind: "well", x: 132, y: 270, w: 22, h: 8 },
  { id: "merchant", kind: "npc", x: 616, y: 214, w: 14, h: 6, look: "merchant", interact: "merchant" },
  { id: "merchant-tent", kind: "tent", x: 588, y: 206, w: 38, h: 10 },
  { id: "merchant-barrel", kind: "barrel", x: 640, y: 210, w: 12, h: 6 }
);

// Ashen: pikes along both sides of the road, the dead left where they fell
const gore: GoreSet = { corpses: [], heads: [], arms: [], skulls: [], pools: [], trails: [], entrails: [] };
{
  const r = rng(13);
  let n = 0;
  const along = (x0: number, x1: number, yTop: number) => {
    for (let x = x0; x < x1; x += 72) {
      const near = TOWN_ORDER.some((id) => Math.abs(TOWNS[id].x - x) < TOWNS[id].w / 2 + 20 && Math.abs(TOWNS[id].base - yTop) < 4);
      const river = Math.abs(x - riverX(yTop / T) * T) < 48;
      if (river) continue;
      if (!near) entities.push({ id: `pike-${n++}`, kind: "pike", x: x + 10, y: yTop - 4, w: 6, h: 4, realm: "ashen" });
      entities.push({ id: `pike-${n++}`, kind: "pike", x: x + 46, y: yTop + 2 * T + 14, w: 6, h: 4, realm: "ashen" });
      const kind = r();
      const cx = x + 24 + Math.floor(r() * 30);
      const cy = yTop + 8 + Math.floor(r() * 16);
      if (kind < 0.35) {
        gore.corpses!.push({ x: cx, y: cy });
        gore.pools!.push({ x: cx - 6, y: cy + 2, rx: 12, ry: 4 });
        gore.trails!.push({ x0: cx - 14, y0: cy, x1: cx - 50, y1: cy + (r() < 0.5 ? -6 : 6) });
      } else if (kind < 0.6) {
        gore.heads!.push({ x: cx, y: cy });
        gore.pools!.push({ x: cx, y: cy + 4, rx: 6, ry: 2 });
      } else if (kind < 0.8) {
        gore.arms!.push({ x: cx, y: cy });
        gore.entrails!.push({ x: cx + 14, y: cy + 2 });
        gore.pools!.push({ x: cx + 6, y: cy + 3, rx: 9, ry: 3 });
      } else {
        gore.skulls!.push({ x: cx, y: cy }, { x: cx + 7, y: cy + 3 });
      }
    }
  };
  along(WEST * T + 40, (EAST + 2) * T - 40, TOP * T);
  along(WEST * T + 40, (EAST + 2) * T - 40, BOTTOM * T);
  // the plaza: the Herald's last audience
  gore.corpses!.push({ x: 64, y: 250 }, { x: 150, y: 244 });
  gore.pools!.push({ x: 96, y: 236, rx: 20, ry: 6 }, { x: 60, y: 256, rx: 12, ry: 4 });
}

export const OVERWORLD: MapDef = {
  id: "overworld",
  chapter: "The Road",
  name: "The Long Road",
  ashenName: "The Road of Pikes",
  w: W,
  h: H,
  tiles,
  spawns,
  exits,
  entities,
  gore,
};
