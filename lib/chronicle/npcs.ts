/**
 * The people of the Chronicle. Every NPC is built from a few shared parts
 * (head, body, gear) and recoloured per realm, so the whole cast stays in one
 * style. Characters are 24×32, like the hero.
 */

import { PALETTES, type Palette, type Realm } from "./palette";
import {
  BARD,
  BARD_GORE,
  HERALD,
  HERALD_GORE,
  HERO_BODY,
  HERO_HEAD_UP,
  MASTER_GORE,
  mirror,
  stamp,
  backView,
  type Grid,
  type Overlay,
} from "./sprites";
import type { Dir } from "./game/world";

/* ------------------------------------------------------------------ */
/* Parts                                                               */
/* ------------------------------------------------------------------ */

const PAD = "........................";

/** Short hair, clean-shaven (rows 0–13). */
const HEAD_SHORT: Grid = [
  PAD,
  PAD,
  ".........oooooo.........",
  "........ohhhhhho........",
  ".......ohhihhhhho.......",
  ".......ohhhhhhiho.......",
  ".......ohqqqqqqho.......",
  ".......oqqxqqxqqo.......",
  ".......oqqqqqqqqo.......",
  ".......oqqqQQqqqo.......",
  "........oqqqqqqo........",
  ".........oqQQqo.........",
  "..........oqqo..........",
  "..........oqqo..........",
];

/** Long hair to the shoulders, clean-shaven (rows 0–13). */
const HEAD_LONG: Grid = [
  PAD,
  PAD,
  "........oooooooo........",
  ".......ohhhhhhhho.......",
  "......ohhhihhhhhho......",
  "......ohhhhhhhihho......",
  "......ohhqqqqqqhho......",
  "......ohqqxqqxqqho......",
  "......ohqqqqqqqqho......",
  "......ohqqqQQqqqho......",
  "......ohhqqqqqqhho......",
  "......ohhhqQQqhhho......",
  "......ohhhoqqohhho......",
  "......ohhhoqqohhho......",
];

/** A long robe down to the feet (rows 14–31). */
const ROBE_BODY: Grid = mirror([
  "...ooocccccc",
  "..occcccccct",
  ".occccccccct",
  ".occCcccccct",
  "occCCcccccct",
  "occCccccccct",
  "ossCccccccct",
  "ossCkkkkkkkk",
  ".occCcccccct",
  ".occCcccccct",
  ".occCCccccct",
  ".occCcccccct",
  "..ocCcccccct",
  "..ocCcccccct",
  "..ocCCcccccc",
  "..oCCccccccc",
  "...ooooooooo",
  ".....obbbo..",
]);

const line = (x0: number, y0: number, x1: number, y1: number, role: string): Overlay => {
  const out: Overlay = [];
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
  for (let i = 0; i <= n; i++) out.push([Math.round(x0 + ((x1 - x0) * i) / (n || 1)), Math.round(y0 + ((y1 - y0) * i) / (n || 1)), role]);
  return out;
};
const box = (x0: number, y0: number, w: number, h: number, role: string): Overlay => {
  const out: Overlay = [];
  for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) out.push([x, y, role]);
  return out;
};

/* gear that shows from every side */
const HAMMER: Overlay = [...box(19, 10, 5, 1, "M"), ...box(19, 11, 5, 1, "m"), ...box(19, 12, 5, 1, "M"), ...line(21, 13, 21, 19, "k")];
const STAFF: Overlay = [...line(0, 5, 0, 31, "k"), [0, 4, "t"], [1, 4, "t"], [0, 2, "c"], [1, 2, "c"], [0, 3, "C"], [1, 3, "C"], [1, 1, "w"]];

/* gear that only shows from the front */
const APRON: Overlay = [...box(8, 22, 8, 6, "k"), ...line(8, 22, 8, 27, "b"), ...line(15, 22, 15, 27, "b"), ...box(9, 27, 6, 1, "b")];
const BOOK: Overlay = [...box(9, 18, 6, 1, "f"), ...box(9, 19, 6, 2, "a"), [9, 19, "f"], [14, 19, "f"], [9, 20, "f"], [14, 20, "f"], [11, 19, "A"], [12, 20, "A"], ...box(9, 21, 6, 1, "F")];
const SCROLL: Overlay = [[1, 20, "U"], [2, 20, "a"], [3, 20, "a"], [4, 20, "U"], ...box(1, 21, 4, 1, "a"), [1, 22, "U"], [2, 22, "A"], [3, 22, "a"], [4, 22, "U"]];
const MUG: Overlay = [...box(20, 19, 3, 1, "u"), ...box(20, 20, 3, 2, "k"), [23, 20, "k"]];
const SATCHEL: Overlay = [...line(8, 15, 17, 20, "b"), ...box(16, 20, 5, 4, "k"), ...box(16, 20, 5, 1, "b"), [18, 21, "t"]];

/* Ashen wounds */
const THROAT: Overlay = [...box(10, 12, 4, 1, "R"), [11, 13, "z"], [12, 13, "R"], [12, 14, "R"], [12, 15, "z"], [11, 16, "B"], [12, 17, "z"]];
const STAB: Overlay = [[13, 17, "R"], [14, 17, "R"], [13, 18, "z"], [14, 18, "R"], [15, 18, "z"], ...line(14, 19, 14, 24, "z"), [14, 22, "R"], [15, 25, "B"]];
const EYES: Overlay = [[10, 8, "z"], [10, 9, "z"], [10, 10, "B"], [13, 8, "z"], [13, 9, "z"], [13, 10, "B"]];
const HANDS: Overlay = [[1, 20, "R"], [2, 20, "z"], [1, 21, "z"], [22, 20, "R"], [21, 20, "z"], [22, 21, "R"], [2, 22, "R"], [21, 22, "z"]];
const SPLASH: Overlay = [[6, 16, "R"], [7, 17, "z"], [16, 16, "R"], [17, 18, "z"], [9, 22, "z"], [14, 23, "R"], [10, 25, "B"], [8, 19, "R"], [15, 20, "R"], [5, 23, "z"]];
const ARROWS: Overlay = [[23, 11, "U"], [22, 12, "k"], [21, 13, "k"], [20, 14, "R"], [20, 15, "z"], [2, 15, "U"], [3, 16, "k"], [4, 17, "k"], [5, 18, "R"], [5, 19, "z"]];
const GOUGED: Overlay = [[10, 7, "R"], [13, 7, "R"], [10, 8, "z"], [13, 8, "z"], ...line(10, 9, 10, 13, "z"), ...line(13, 9, 13, 12, "z")];

/* ------------------------------------------------------------------ */
/* Looks                                                               */
/* ------------------------------------------------------------------ */

type Kind = "hero" | "herald" | "folk" | "hood";

interface Look {
  base: Grid;
  kind: Kind;
  /** first leg row for the walk/idle split */
  legTop: number;
  /** gear visible from every side */
  gear?: Overlay;
  /** gear only visible from the front */
  front?: Overlay;
  gore?: Overlay;
  pal: Record<Realm, Partial<Palette>>;
  /** in the Ashen Realm this one lies dead, with a note beside the body */
  deadInAshen?: boolean;
}

const tunic = (head: Grid) => [...head, ...HERO_BODY];
const robe = (head: Grid) => [...head, ...ROBE_BODY];

const DIM = { a: "#2a2522", A: "#1a1614" };

export const LOOKS: Record<string, Look> = {
  herald: { base: HERALD, kind: "herald", legTop: 28, gore: HERALD_GORE, pal: { gilded: {}, ashen: {} } },
  master: {
    base: HERALD,
    kind: "herald",
    legTop: 28,
    gore: MASTER_GORE,
    pal: {
      gilded: { v: "#9d174d", V: "#6b0f35", p: "#e0b54a", m: "#e6d08a", M: "#b8892b" },
      ashen: { m: "#4a3a1e", M: "#2a200f", p: "#2a0a0b", q: "#a8826a", Q: "#7a5a48", x: "#1a0d0d" },
    },
  },
  sergeant: {
    base: HERALD,
    kind: "herald",
    legTop: 28,
    gore: [...MASTER_GORE, ...SPLASH],
    pal: {
      gilded: { v: "#be185d", V: "#8a1043", p: "#f4ecd8", m: "#c9c4d6", M: "#8f88a3" },
      ashen: { v: "#2a1416", V: "#160a0b", p: "#4a0808", m: "#4a4442", M: "#2a2625" },
    },
  },
  bard: {
    base: BARD,
    kind: "hero",
    legTop: 26,
    gore: BARD_GORE,
    pal: {
      gilded: { h: "#6b4226", H: "#4a2c18", i: "#8a5a34", c: "#be185d", C: "#8a1043", s: "#e9b48a", S: "#c98a63", e: "#2a1f3d" },
      ashen: { h: "#2a1c14", H: "#160e09", c: "#2a1416", C: "#160a0b", s: "#8a8f8a", S: "#5c615e", e: "#1a0d0d" },
    },
  },
  cartographer: {
    base: tunic(HEAD_SHORT),
    kind: "folk",
    legTop: 26,
    front: SCROLL,
    gore: [...ARROWS, ...STAB],
    pal: {
      gilded: { h: "#8a5a34", H: "#6b4226", i: "#a8784a", c: "#2b3a8b", C: "#1e2a66", q: "#d9a074", Q: "#b07850" },
      ashen: { h: "#2a1c14", H: "#160e09", c: "#1e1a2a", C: "#110e18" },
    },
  },
  merchant: {
    base: robe(HERO_HEAD_UP),
    kind: "hood",
    legTop: 31,
    front: SATCHEL,
    gore: [...SPLASH],
    pal: {
      gilded: { c: "#be185d", C: "#8a1043", h: "#4a3426", H: "#2a1a10", i: "#6b4226", q: "#c98a63", Q: "#a06a48" },
      ashen: { c: "#2a1416", C: "#160a0b", h: "#1a1411", H: "#0d0a08" },
    },
  },
  librarian: {
    base: robe(HEAD_LONG),
    kind: "folk",
    legTop: 31,
    front: BOOK,
    deadInAshen: true,
    pal: {
      gilded: { h: "#e8e4f0", H: "#b9b3c9", i: "#fbf6ea", c: "#2b3a8b", C: "#1e2a66", f: "#6d28d9", F: "#4c1d95" },
      ashen: { c: "#1e1a2a", C: "#110e18", ...DIM },
    },
  },
  student: {
    base: tunic(HEAD_SHORT),
    kind: "folk",
    legTop: 26,
    front: BOOK,
    gore: [...THROAT, ...EYES],
    pal: {
      gilded: { c: "#6d28d9", C: "#4c1d95", h: "#3b2a20", H: "#24180f", q: "#e9b48a", Q: "#c98a63" },
      ashen: { c: "#24182e", C: "#140d1a" },
    },
  },
  craftmaster: {
    base: tunic(HEAD_SHORT),
    kind: "folk",
    legTop: 26,
    gear: HAMMER,
    front: APRON,
    deadInAshen: true,
    pal: {
      gilded: { c: "#9a4a1a", C: "#6b3010", h: "#2a1a10", H: "#140c08", i: "#4a3020", q: "#b07850", Q: "#8a5a3a" },
      ashen: { c: "#2a1a12", C: "#160e09", ...DIM },
    },
  },
  apprentice: {
    base: tunic(HEAD_LONG),
    kind: "folk",
    legTop: 26,
    front: APRON,
    gore: [...STAB, ...EYES],
    pal: {
      gilded: { c: "#be185d", C: "#8a1043", h: "#6b4226", H: "#4a2c18", i: "#8a5a34", q: "#e9b48a", Q: "#c98a63" },
      ashen: { c: "#2a1416", C: "#160a0b", h: "#2a1c14", H: "#160e09" },
    },
  },
  guildmaster: {
    base: robe(HEAD_SHORT),
    kind: "folk",
    legTop: 31,
    gore: [...SPLASH, ...HANDS],
    pal: {
      gilded: { c: "#be185d", C: "#8a1043", h: "#6b4226", H: "#4a2c18", i: "#8a5a34", q: "#d9a074", Q: "#b07850" },
      ashen: { c: "#2a2522", C: "#1a1614", t: "#5a4a2a" },
    },
  },
  tavernkeeper: {
    base: tunic(HEAD_SHORT),
    kind: "folk",
    legTop: 26,
    front: [...APRON, ...MUG],
    deadInAshen: true,
    pal: {
      gilded: { c: "#b8892b", C: "#8a6a1f", h: "#6b4226", H: "#4a2c18", i: "#8a5a34", q: "#e9b48a", Q: "#c98a63" },
      ashen: { c: "#2a2010", C: "#16100a", ...DIM },
    },
  },
  smith: {
    base: tunic(HEAD_SHORT),
    kind: "folk",
    legTop: 26,
    gear: HAMMER,
    front: APRON,
    gore: [...HANDS, ...SPLASH],
    pal: {
      gilded: { c: "#4a3426", C: "#2a1a10", h: "#140c08", H: "#0a0604", i: "#2a1a10", q: "#8a5a3a", Q: "#6b4226" },
      ashen: { c: "#1a120c", C: "#0d0906", m: "#6a5a52", M: "#3a3230" },
    },
  },
  scholar: {
    base: robe(HERO_HEAD_UP),
    kind: "hood",
    legTop: 31,
    front: BOOK,
    gore: [...STAB, ...HANDS],
    pal: {
      gilded: { c: "#f4ecd8", C: "#d9ccae", h: "#8f88a3", H: "#6b6480", i: "#c9c4d6", q: "#e9b48a", Q: "#c98a63" },
      ashen: { c: "#3a3534", C: "#2a2625", h: "#5a5552", H: "#353130" },
    },
  },
  recruit: {
    base: tunic(HEAD_SHORT),
    kind: "folk",
    legTop: 26,
    gore: [...ARROWS, ...STAB],
    pal: {
      gilded: { c: "#2b3a8b", C: "#1e2a66", h: "#24180f", H: "#140c08", q: "#b07850", Q: "#8a5a3a" },
      ashen: { c: "#1a1a24", C: "#0e0e14" },
    },
  },
  recruit2: {
    base: tunic(HEAD_LONG),
    kind: "folk",
    legTop: 26,
    gore: [...THROAT, ...EYES, ...SPLASH],
    pal: {
      gilded: { c: "#6d28d9", C: "#4c1d95", h: "#24180f", H: "#140c08", q: "#d9a074", Q: "#b07850" },
      ashen: { c: "#24182e", C: "#140d1a" },
    },
  },
  sage: {
    base: robe(HERO_HEAD_UP),
    kind: "hood",
    legTop: 31,
    gear: STAFF,
    gore: [...EYES.map(([x, y, r]) => [x - 1, y - 1, r] as [number, number, string]), ...STAB],
    pal: {
      gilded: { c: "#6d28d9", C: "#4c1d95", h: "#e8e4f0", H: "#b9b3c9", i: "#fbf6ea", q: "#d9a074", Q: "#b07850" },
      ashen: { c: "#24182e", C: "#140d1a", h: "#5a5552", H: "#353130" },
    },
  },
  seer: {
    base: robe(HEAD_LONG),
    kind: "folk",
    legTop: 31,
    gear: STAFF,
    gore: [...GOUGED, ...HANDS],
    pal: {
      gilded: { c: "#4c1d95", C: "#2e1065", h: "#f4ecd8", H: "#d9ccae", i: "#fbf6ea", q: "#c98a63", Q: "#a06a48" },
      ashen: { c: "#1a0d0f", C: "#0d0607", h: "#5a5552", H: "#353130" },
    },
  },
  clerk: {
    base: tunic(HEAD_SHORT),
    kind: "folk",
    legTop: 26,
    front: BOOK,
    deadInAshen: true,
    pal: {
      gilded: { c: "#2b3a8b", C: "#1e2a66", h: "#3b2a20", H: "#24180f", q: "#d9a074", Q: "#b07850", f: "#be185d", F: "#8a1043" },
      ashen: { c: "#1a1a24", C: "#0e0e14", ...DIM },
    },
  },
};

/* ------------------------------------------------------------------ */
/* Palettes and frames                                                 */
/* ------------------------------------------------------------------ */

const palCache = new Map<string, Palette>();

export function lookPalette(id: string, realm: Realm): Palette {
  const key = `${id}-${realm}`;
  let p = palCache.get(key);
  if (!p) {
    const base = PALETTES[realm];
    const look = LOOKS[id] ?? LOOKS.herald;
    const o = look.pal[realm];
    p = { ...base, s: o.q ?? base.q, S: o.Q ?? base.Q, e: base.x, ...o } as Palette;
    // hooded NPCs use the hero head, whose skin roles are s/S
    if (look.kind === "hood" || look.kind === "folk") {
      p.s = o.s ?? o.q ?? base.q;
      p.S = o.S ?? o.Q ?? base.Q;
    }
    palCache.set(key, p);
  }
  return p;
}

export function shiftEyes(grid: Grid, dx: number): Grid {
  return grid.map((row, y) => {
    if (y < 5 || y > 10) return row;
    const cells = [...row];
    const eyes = cells.map((c, x) => (c === "e" || c === "x" ? x : -1)).filter((x) => x >= 0);
    for (const x of dx > 0 ? eyes.reverse() : eyes) {
      const t = x + dx;
      if ("sq".includes(cells[t] ?? "")) [cells[x], cells[t]] = [cells[t], cells[x]];
    }
    return cells.join("");
  });
}

/** Back view for folk: the face becomes hair (or hood), the tunic becomes the cloak. */
function folkBack(grid: Grid, hood: boolean, robeBody: boolean): Grid {
  return grid.map((row, y) => {
    const cells = [...row];
    for (let x = 0; x < cells.length; x++) {
      const c = cells[x];
      if (y <= 13) {
        if (hood) {
          if (y >= 4 && x >= 7 && x <= 16 && c !== "." && c !== "o") cells[x] = (x + y) % 5 === 0 ? "C" : "c";
        } else if ("qQxsSe".includes(c)) cells[x] = (x * 3 + y) % 4 === 0 ? "H" : "h";
      } else if (!robeBody && y <= 25) {
        if (c === "a" || c === "t") cells[x] = "c";
        else if (c === "A") cells[x] = "C";
      } else if (robeBody && c === "t") cells[x] = "c";
    }
    return cells.join("");
  });
}

const frames = new Map<string, Grid>();

export function npcGrid(id: string, realm: Realm, dir: Dir): Grid {
  const key = `${id}-${realm}-${dir}`;
  let g = frames.get(key);
  if (g) return g;
  const look = LOOKS[id] ?? LOOKS.herald;
  const ashen = realm === "ashen";
  let grid = look.base;
  if (look.gear) grid = stamp(grid, look.gear);
  if (dir !== "up" && look.front) grid = stamp(grid, look.front);
  if (ashen && look.gore) grid = stamp(grid, look.gore);
  if (dir === "up") {
    if (look.kind === "hero" || look.kind === "herald") grid = backView(grid, look.kind, false);
    else grid = folkBack(grid, look.kind === "hood", look.legTop === 31);
  } else if (dir === "left") grid = shiftEyes(grid, -1);
  else if (dir === "right") grid = shiftEyes(grid, 1);
  frames.set(key, grid);
  return grid;
}

export function npcIdleSplit(id: string) {
  const look = LOOKS[id];
  return look ? (look.legTop === 31 ? 27 : look.legTop - 1) : 25;
}

export function isDeadInAshen(id: string) {
  return !!LOOKS[id]?.deadInAshen;
}
