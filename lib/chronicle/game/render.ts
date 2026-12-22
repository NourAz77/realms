/**
 * Renderer for any map. The ground, decor and static gore are drawn once per
 * map and realm into an offscreen canvas; props, people and animated gore
 * draw every frame, y-sorted.
 */

import { PALETTES, type Palette, type Realm } from "../palette";
import { CORPSE, CORPSE_STUMP, ENTRAILS, HEAD, ARM, SKULL, HERO_DOWN, HERO_GORE, HERO_LEG_TOP, HERO_UP, backView, stamp, walkFrame, type Grid } from "../sprites";
import { bloodPool, dragTrail, particles, px, shadow, sprite, spurt, wallSplatter } from "../draw";
import { isDeadInAshen, lookPalette, npcGrid, npcIdleSplit, shiftEyes } from "../npcs";
import { drawProp, promptHeight } from "./props";
import { drawTiles, GROUND, waterTiles } from "./tiles";
import { T, type Dir, type Entity, type MapDef } from "./world";

export type { Dir };
export { shiftEyes };

type Ctx = CanvasRenderingContext2D;

/* ------------------------------------------------------------------ */
/* Hero                                                                */
/* ------------------------------------------------------------------ */

const gridCache = new Map<string, Grid>();

export function heroFrame(realm: Realm, hood: boolean, dir: Dir, frame: number): Grid {
  const key = `hero-${realm}-${hood}-${dir}-${frame}`;
  let g = gridCache.get(key);
  if (!g) {
    let base = hood ? HERO_UP : HERO_DOWN;
    if (realm === "ashen") base = stamp(base, HERO_GORE);
    const o = dir === "up" ? backView(base, "hero", hood) : dir === "left" ? shiftEyes(base, -1) : dir === "right" ? shiftEyes(base, 1) : base;
    g = walkFrame(o, frame, HERO_LEG_TOP);
    gridCache.set(key, g);
  }
  return g;
}

export function heroPalette(realm: Realm): Palette {
  return PALETTES[realm];
}

/* ------------------------------------------------------------------ */
/* Static layer                                                        */
/* ------------------------------------------------------------------ */

export function buildStatic(map: MapDef, realm: Realm): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = map.w * T;
  c.height = map.h * T;
  const ctx = c.getContext("2d")!;
  const pal = PALETTES[realm];
  ctx.imageSmoothingEnabled = false;

  drawTiles(ctx, pal, realm, map);
  map.decor?.(ctx, pal, realm);

  const g = map.gore;
  if (realm === "ashen" && g) {
    g.pools?.forEach((p, i) => bloodPool(ctx, pal, p.x, p.y, p.rx, p.ry, 100 + i + p.x));
    g.trails?.forEach((t) => dragTrail(ctx, pal, t.x0, t.y0, t.x1, t.y1));
    g.corpses?.forEach((p) => sprite(ctx, CORPSE, pal, p.x - 16, p.y - 6));
    g.heads?.forEach((p) => sprite(ctx, HEAD, pal, p.x - 5, p.y - 5));
    g.arms?.forEach((p) => sprite(ctx, ARM, pal, p.x - 7, p.y - 2));
    g.entrails?.forEach((p) => sprite(ctx, ENTRAILS, pal, p.x - 5, p.y - 2));
    g.skulls?.forEach((p) => sprite(ctx, SKULL, pal, p.x - 4, p.y - 4));
    g.handprints?.forEach((p) => {
      px(ctx, p.x, p.y, pal.R, 3, 3);
      px(ctx, p.x - 1, p.y - 2, pal.z, 1, 2);
      px(ctx, p.x + 1, p.y - 3, pal.z, 1, 3);
      px(ctx, p.x + 3, p.y - 2, pal.z, 1, 2);
      for (let k = 0; k < 5; k++) px(ctx, p.x + 1, p.y + 3 + k, pal.z);
    });
  }
  return c;
}

/* ------------------------------------------------------------------ */
/* People                                                              */
/* ------------------------------------------------------------------ */

function drawNpc(ctx: Ctx, e: Entity, realm: Realm, dir: Dir, t: number) {
  const look = e.look ?? "herald";
  const pal = lookPalette(look, realm);
  if (realm === "ashen" && isDeadInAshen(look)) {
    // lying dead, a note beside the body
    bloodPool(ctx, pal, e.x - 2, e.y - 2, 14, 4, e.x + e.y);
    sprite(ctx, CORPSE, pal, e.x - 16, e.y - 10);
    const note = e.x + 12;
    px(ctx, note - 1, e.y - 7, pal.o, 8, 7);
    px(ctx, note, e.y - 6, "#d8cbb0", 6, 5);
    px(ctx, note + 1, e.y - 5, "#5a4a3a", 4, 1);
    px(ctx, note + 1, e.y - 3, "#5a4a3a", 3, 1);
    px(ctx, note + 4, e.y - 3, pal.R, 2, 2);
    return;
  }
  shadow(ctx, e.x, e.y - 2, 16);
  const ashenHerald = look === "herald" && realm === "ashen";
  const bob = ashenHerald ? 0 : Math.floor((t + e.x * 13) / 650) % 2;
  const sway = ashenHerald ? Math.floor(t / 900) % 2 : 0;
  sprite(ctx, npcGrid(look, realm, dir), pal, e.x - 12 + sway, e.y - 32, bob, npcIdleSplit(look));
  if (ashenHerald) {
    const d = Math.floor(t / 70) % 14;
    px(ctx, e.x, e.y - 15 + d, pal.R);
  }
}

/* ------------------------------------------------------------------ */
/* Frame                                                               */
/* ------------------------------------------------------------------ */

export interface FrameState {
  map: MapDef;
  entities: Entity[];
  realm: Realm;
  hood: boolean;
  hero: { x: number; y: number; dir: Dir; frame: number };
  npcDirs: Record<string, Dir>;
  taken: (e: Entity) => boolean;
  prompt: Entity | null;
  t: number;
  reduced: boolean;
}

const water = new WeakMap<MapDef, Array<[number, number]>>();

/** Draws one frame; returns the camera offset, so the caller can draw over it in world space. */
export function drawFrame(ctx: Ctx, statics: HTMLCanvasElement, s: FrameState, viewW: number, viewH: number): { camX: number; camY: number } {
  const { map, realm } = s;
  const pal = PALETTES[realm];
  const ashen = realm === "ashen";
  const mapW = map.w * T;
  const mapH = map.h * T;
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = GROUND[realm].void;
  ctx.fillRect(0, 0, viewW, viewH);

  // camera follows the hero, clamped to the map (centred if the map is smaller)
  const camX = mapW <= viewW ? Math.round((mapW - viewW) / 2) : Math.round(Math.min(Math.max(s.hero.x - viewW / 2, 0), mapW - viewW));
  const camY = mapH <= viewH ? Math.round((mapH - viewH) / 2) : Math.round(Math.min(Math.max(s.hero.y - 16 - viewH / 2, 0), mapH - viewH));

  ctx.save();
  ctx.translate(-camX, -camY);
  ctx.drawImage(statics, 0, 0);

  // water shimmer
  let wt = water.get(map);
  if (!wt) {
    wt = waterTiles(map);
    water.set(map, wt);
  }
  if (wt.length && !s.reduced) {
    const g = GROUND[realm];
    for (const [tx, ty] of wt) {
      const x = tx * T;
      const y = ty * T;
      if (x < camX - T || x > camX + viewW || y < camY - T || y > camY + viewH) continue;
      const k = Math.floor(s.t / 260 + tx * 3 + ty * 5) % 6;
      if (k < 2) px(ctx, x + ((tx * 5 + k * 4) % 12), y + ((ty * 7 + k * 3) % 13), g.water[k === 0 ? 2 : 3], 2, 1);
    }
  }

  map.animate?.(ctx, pal, realm, s.t, s.reduced);
  if (ashen && map.gore) {
    map.gore.wallSplatter?.forEach((p, i) => wallSplatter(ctx, pal, p.x, p.y, 200 + i, s.t));
    if (!s.reduced) map.gore.corpses?.forEach((p, i) => spurt(ctx, pal, p.x - 16 + CORPSE_STUMP.x, p.y - 6 + CORPSE_STUMP.y, s.t + i * 370));
  }

  // y-sorted world objects (culled to the view)
  const list: Array<{ y: number; draw: () => void }> = [];
  const propState = { realm, pal, t: s.t, reduced: s.reduced, taken: s.taken };
  for (const e of s.entities) {
    if (e.realm && e.realm !== realm) continue;
    if (e.x < camX - 70 || e.x > camX + viewW + 70 || e.y < camY - 10 || e.y > camY + viewH + 120) continue;
    if (e.kind === "npc") list.push({ y: e.y, draw: () => drawNpc(ctx, e, realm, s.npcDirs[e.id] ?? "down", s.t) });
    else list.push({ y: e.y, draw: () => drawProp(ctx, e, propState) });
  }
  const h = s.hero;
  list.push({
    y: h.y,
    draw: () => {
      shadow(ctx, h.x, h.y - 2, 16);
      const idleBob = h.frame === 0 ? Math.floor(s.t / 600) % 2 : 0;
      sprite(ctx, heroFrame(realm, s.hood, h.dir, h.frame), pal, h.x - 12, h.y - 32, idleBob, 25);
    },
  });
  list.sort((a, b) => a.y - b.y).forEach((d) => d.draw());

  // "talk" prompt
  if (s.prompt) {
    const p = s.prompt;
    const dead = p.kind === "npc" && ashen && isDeadInAshen(p.look ?? "");
    const top = p.y - (dead ? 22 : promptHeight(p));
    const bounce = Math.floor(s.t / 250) % 2;
    px(ctx, p.x - 3, top - bounce, pal.o, 7, 9);
    px(ctx, p.x - 2, top + 1 - bounce, ashen ? "#16120f" : "#fbf6ea", 5, 7);
    px(ctx, p.x, top + 2 - bounce, ashen ? pal.R : pal.c, 1, 3);
    px(ctx, p.x, top + 6 - bounce, ashen ? pal.R : pal.c, 1, 1);
  }
  ctx.restore();

  if (!s.reduced) particles(ctx, pal, s.t, realm, viewW, viewH);

  if (ashen) {
    const g = ctx.createRadialGradient(viewW / 2, viewH / 2, Math.min(viewW, viewH) * 0.3, viewW / 2, viewH / 2, Math.max(viewW, viewH) * 0.7);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(1, "rgba(30,0,0,0.6)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, viewW, viewH);
  }
  return { camX, camY };
}
