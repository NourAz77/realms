/** Chapter V · The Arena (Defendr). The vertical-slice map, now with an open gate. */

import type { Palette, Realm } from "../../palette";
import { banner, bracketBoard, px, rng, torch } from "../../draw";
import { finish, southGate, walled, type MapDef } from "../world";

const W = 26;
const H = 18;
const GATE = [12, 13];
const RING = { cx: 208, cy: 156, rx: 92, ry: 52 };

function ring(ctx: CanvasRenderingContext2D, pal: Palette, realm: Realm) {
  const r = rng(77);
  for (let a = 0; a < Math.PI * 2; a += 0.006) {
    for (let k = 0; k < 2; k++) px(ctx, RING.cx + Math.cos(a) * (RING.rx - k), RING.cy + Math.sin(a) * (RING.ry - k), realm === "gilded" ? pal.t : pal.B);
  }
  for (let i = 0; i < 900; i++) {
    const a = r() * Math.PI * 2;
    const d = Math.sqrt(r()) * 0.94;
    px(ctx, RING.cx + Math.cos(a) * RING.rx * d, RING.cy + Math.sin(a) * RING.ry * d, realm === "gilded" ? (i % 3 ? pal.l : pal.D) : i % 4 ? pal.D : pal.B);
  }
  if (realm === "gilded") {
    for (let a = 0; a < Math.PI * 2; a += 0.05) px(ctx, RING.cx + Math.cos(a) * 14, RING.cy + Math.sin(a) * 8, pal.c);
    for (let i = -6; i <= 6; i++) {
      px(ctx, RING.cx + i, RING.cy, "#a78bfa");
      px(ctx, RING.cx, RING.cy + i * 0.6, "#a78bfa");
    }
  }
}

const g = walled(W, H, ".", GATE);
const { tiles } = finish(g, "arena");
const gate = southGate(W, H, GATE);

export const ARENA: MapDef = {
  id: "arena",
  chapter: "Chapter V",
  name: "The Arena",
  ashenName: "The Blood Colosseum",
  w: W,
  h: H,
  tiles,
  spawns: { gate: gate.spawn },
  exits: [{ ...gate.exit, to: "overworld", spawn: "at-arena" }],
  entities: [
    { id: "master", kind: "npc", x: 208, y: 92, w: 14, h: 6, interact: "chapter:arena", look: "master" },
    { id: "bard", kind: "npc", x: 86, y: 196, w: 14, h: 6, interact: "folk:arena:0", look: "bard" },
    { id: "fighter", kind: "npc", x: 330, y: 200, w: 14, h: 6, interact: "folk:arena:1", look: "recruit" },
    { id: "shrine", kind: "shrine", x: 56, y: 116, w: 22, h: 10, interact: "shrine" },
    { id: "chest", kind: "chest", x: 356, y: 104, w: 18, h: 8, relic: 1 },
    { id: "beastgate", kind: "beastgate", x: 372, y: 214, w: 28, h: 8, interact: "game:deploy" },
    { id: "urn-nw", kind: "urn", x: 36, y: 70, w: 10, h: 6 },
    { id: "urn-ne", kind: "urn", x: 380, y: 70, w: 10, h: 6 },
    { id: "urn-sw", kind: "urn", x: 36, y: 262, w: 10, h: 6 },
    { id: "urn-se", kind: "urn", x: 380, y: 262, w: 10, h: 6 },
    { id: "pike-1", kind: "pike", x: 126, y: 168, w: 6, h: 4, realm: "ashen" },
    { id: "pike-2", kind: "pike", x: 292, y: 168, w: 6, h: 4, realm: "ashen" },
    { id: "pike-3", kind: "pike", x: 150, y: 70, w: 6, h: 4, realm: "ashen" },
    { id: "pike-4", kind: "pike", x: 268, y: 70, w: 6, h: 4, realm: "ashen" },
    { id: "pike-5", kind: "pike", x: 326, y: 236, w: 6, h: 4, realm: "ashen" },
  ],
  gore: {
    corpses: [{ x: 236, y: 150 }, { x: 140, y: 236 }, { x: 300, y: 214 }],
    heads: [{ x: 222, y: 166 }, { x: 176, y: 238 }],
    arms: [{ x: 160, y: 130 }, { x: 330, y: 150 }],
    entrails: [{ x: 264, y: 170 }, { x: 120, y: 120 }],
    skulls: [{ x: 24, y: 160 }, { x: 32, y: 164 }, { x: 28, y: 156 }, { x: 386, y: 196 }, { x: 380, y: 200 }],
    pools: [
      { x: 250, y: 158, rx: 18, ry: 7 },
      { x: 152, y: 244, rx: 14, ry: 5 },
      { x: 312, y: 222, rx: 14, ry: 5 },
      { x: 208, y: 156, rx: 9, ry: 4 },
      { x: 96, y: 150, rx: 6, ry: 2 },
      { x: 60, y: 128, rx: 12, ry: 4 },
    ],
    trails: [
      { x0: 266, y0: 154, x1: 344, y1: 134 },
      { x0: 140, y0: 246, x1: 70, y1: 262 },
      { x0: 318, y0: 216, x1: 352, y1: 178 },
      { x0: 200, y0: 270, x1: 208, y1: 287 },
    ],
    wallSplatter: [{ x: 88, y: 36 }, { x: 160, y: 30 }, { x: 290, y: 38 }, { x: 330, y: 26 }, { x: 384, y: 34 }],
  },
  decor: (ctx, pal, realm) => {
    ring(ctx, pal, realm);
    [56, 140, 264, 348].forEach((x) => banner(ctx, pal, x, 4, realm));
  },
  animate: (ctx, pal, realm, t) => {
    bracketBoard(ctx, pal, 194, 10, t, realm);
    [104, 176, 236, 308].forEach((x) => torch(ctx, pal, x, 18, t, realm));
  },
};
