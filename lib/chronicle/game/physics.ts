import type { Realm } from "../palette";
import { isSolidTile, T, type Dir, type Entity, type Exit, type MapDef } from "./world";

const HERO_W = 12;
const HERO_H = 6;

function overlaps(ax: number, ay: number, aw: number, ah: number, bx: number, by: number, bw: number, bh: number) {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

const inRealm = (e: Entity, realm: Realm) => !e.realm || e.realm === realm;

/** Can the hero's feet stand at (x, y)? */
export function canStand(map: MapDef, entities: Entity[], x: number, y: number, realm: Realm) {
  const left = x - HERO_W / 2;
  const top = y - HERO_H;
  for (const [cx, cy] of [
    [left, top],
    [left + HERO_W - 1, top],
    [left, top + HERO_H - 1],
    [left + HERO_W - 1, top + HERO_H - 1],
  ]) {
    if (isSolidTile(map, Math.floor(cx / T), Math.floor(cy / T))) return false;
  }
  for (const e of entities) {
    if (!e.w || !e.h || !inRealm(e, realm)) continue;
    if (overlaps(left, top, HERO_W, HERO_H, e.x - e.w / 2, e.y - e.h, e.w, e.h)) return false;
  }
  return true;
}

const STEP: Record<Dir, [number, number]> = { down: [0, 1], up: [0, -1], left: [-1, 0], right: [1, 0] };

/** The interactable the hero is facing (or standing right next to). */
export function findTarget(entities: Entity[], x: number, y: number, dir: Dir, realm: Realm): Entity | null {
  const [dx, dy] = STEP[dir];
  const probeX = x + dx * 12;
  const probeY = y - 3 + dy * 12;
  let best: Entity | null = null;
  let bestD = Infinity;
  for (const e of entities) {
    if (!e.interact || !inRealm(e, realm)) continue;
    const ex = e.x;
    const ey = e.y - Math.max(e.h, 4) / 2;
    const facing = Math.hypot(probeX - ex, probeY - ey);
    const near = Math.hypot(x - ex, y - 3 - ey);
    const d = Math.min(facing, near + 6);
    if (d < 24 + Math.min(e.w, 40) / 2 && d < bestD) {
      best = e;
      bestD = d;
    }
  }
  return best;
}

/** The exit the hero's feet are in, if any. */
export function exitAt(map: MapDef, x: number, y: number): Exit | null {
  for (const ex of map.exits) {
    if (x >= ex.x && x <= ex.x + ex.w && y >= ex.y && y <= ex.y + ex.h) return ex;
  }
  return null;
}

/** Which way should an NPC face to look at the hero? */
export function faceToward(e: Entity, hx: number, hy: number): Dir {
  const dx = hx - e.x;
  const dy = hy - e.y;
  if (Math.abs(dy) >= Math.abs(dx)) return dy < 0 ? "up" : "down";
  return dx < 0 ? "left" : "right";
}
