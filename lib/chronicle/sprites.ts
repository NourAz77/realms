/**
 * Code-authored pixel sprites. "." is transparent; every other character is a
 * palette role (see palette.ts). Symmetric parts are written as the left half
 * and mirrored. Characters are 24×32.
 */

export type Grid = string[];
export type Overlay = Array<[x: number, y: number, role: string]>;

/** Mirror half rows (n wide) into full rows (2n wide). */
export function mirror(half: Grid, width = 12): Grid {
  return half.map((row, i) => {
    if (row.length !== width) throw new Error(`mirror(): row ${i} is ${row.length} wide, expected ${width}`);
    return row + [...row].reverse().join("");
  });
}

/** Return a copy of `grid` with overlay pixels stamped on top. */
export function stamp(grid: Grid, overlay: Overlay): Grid {
  const rows = grid.map((r) => [...r]);
  for (const [x, y, role] of overlay) {
    if (rows[y] && x >= 0 && x < rows[y].length) rows[y][x] = role;
  }
  return rows.map((r) => r.join(""));
}

/* ------------------------------------------------------------------ */
/* Hero: the Spellblade Engineer (24×32)                               */
/* Long wavy dark hair, full beard, medium skin; hood up or down.      */
/* ------------------------------------------------------------------ */

const HERO_HEAD_DOWN: Grid = [
  ".......oo.ooooo.oo......",
  ".....ohhihhhhhihhho.....",
  "....ohhhhihhhhhihhho....",
  "...ohhihhhhhhhhhhihho...",
  "...ohhhhHsshhhssHhhho...",
  "...ohhHsHHssssHHsHhho...",
  "...ohHhssessssesshHho...",
  "...oHhhssssSssssshhHo...",
  "...ohhhHsssssssshhhio...",
  "...ohihhHshHHhshHhhho...",
  "...ohhHhhhhSShhhhHhho...",
  "...oHhhHhhhhhhhhhhhHo...",
  "...ohhHohhhhhhhhoihho...",
  "...oHho..ohhhho..ohHo...",
];

export const HERO_HEAD_UP: Grid = [
  "........oooooooo........",
  "......ooccccccccoo......",
  "....ooccccccccccccoo....",
  "...occcccccccccccCcco...",
  "...occChHhhhhhhHhCcco...",
  "...ocCHsHHssssHHsHCco...",
  "...ocChssessssesshCco...",
  "...ocChssssSssssshCco...",
  "...ocChHsssssssshhCco...",
  "...ocChhHshHHhshHhCco...",
  "...ocCHhhhhSShhhhHCco...",
  "...ocChHhhhhhhhhhhCco...",
  "...ocCHohhhhhhhhoiCco...",
  "...occo..ohhhho..occo...",
];

export const HERO_BODY = mirror([
  "..ooccccccta",
  ".occcccccCta",
  "occcCCaaaata",
  "occcCaaaaAaa",
  "occcCaaaaAaa",
  "occCCaaaaAaa",
  "osscCaaaaAaa",
  "osscCkkkkkkt",
  "occcCaaaaAaa",
  "occcCaaaaAaa",
  "occCCaaaaAaa",
  ".occCCaaaaAo",
  "....o.oAAAo.",
  "......oAAAo.",
  "......obbbo.",
  "......obbbo.",
  ".....obbbbo.",
  ".....oooooo.",
]);

/** Sword hilt over the right shoulder. */
const HERO_SWORD: Overlay = [
  [20, 10, "o"], [20, 11, "t"], [20, 12, "t"],
  [19, 13, "t"], [20, 13, "k"], [21, 13, "t"],
  [20, 14, "w"], [20, 15, "w"],
];

export const HERO_DOWN = stamp([...HERO_HEAD_DOWN, ...HERO_BODY], HERO_SWORD);
/** Same body without the sword, for NPCs built on the hero frame. */
export const PLAIN_DOWN = [...HERO_HEAD_DOWN, ...HERO_BODY];
export const HERO_UP = stamp([...HERO_HEAD_UP, ...HERO_BODY], HERO_SWORD);

/** Ashen: the hero has been through it. */
export const HERO_GORE: Overlay = [
  // gash across the cheek
  [8, 5, "R"], [9, 6, "R"], [10, 7, "z"],
  // blood-soaked beard
  [9, 10, "R"], [10, 11, "z"], [14, 10, "z"], [13, 11, "R"], [12, 12, "z"], [11, 13, "R"], [12, 13, "z"],
  // spray across the chest and cloak
  [13, 16, "R"], [14, 17, "z"], [12, 18, "R"], [15, 18, "z"], [14, 19, "R"], [11, 20, "z"], [10, 21, "B"],
  [15, 22, "z"], [16, 23, "R"], [9, 23, "z"], [5, 18, "z"], [4, 19, "R"], [3, 22, "B"], [18, 22, "z"],
  [19, 24, "R"], [6, 24, "z"],
  // red to the wrists
  [1, 20, "R"], [2, 20, "z"], [1, 21, "z"], [22, 20, "R"], [21, 20, "z"], [22, 21, "R"],
  // standing in it
  [7, 30, "z"], [16, 30, "z"], [8, 29, "R"],
  // blood on the blade
  [20, 14, "R"], [20, 15, "z"],
];

/** Rows that bob while idle (everything above the legs). */
export const HERO_BOB_ROWS = 25;

/* ------------------------------------------------------------------ */
/* NPC: the Arena Herald (24×32)                                       */
/* ------------------------------------------------------------------ */

const tabard = (g: Grid) => g.map((r) => r.replace(/f/g, "v").replace(/F/g, "V"));

export const HERALD = tabard(mirror([
  "...........p",
  "..........pp",
  ".........ppp",
  "......oooopp",
  ".....ommmmmm",
  "....ommmmmmm",
  "....ommmmmMM",
  "...ommMMMMMM",
  "...ommqqqqqq",
  "...ommqxqqqq",
  "...ommqqqqqq",
  "...ommqqqqqQ",
  "...oMmqqQQQQ",
  "....oMoqqqqq",
  ".....oooQQQQ",
  "..oommmmffff",
  ".ommmmMfffft",
  "ommmMMffffft",
  "oqmMMffffttt",
  "oqmMfffffttp",
  "oqmMffffffft",
  "oqmkkkkkkkkt",
  ".omffffffffF",
  ".omffffffffF",
  ".omFfffffffF",
  ".omFffffffff",
  "..oFffffffff",
  "....oooooooo",
  "......oMMMo.",
  "......oMMMo.",
  ".....obbbbo.",
  ".....oooooo.",
]));

/** Ashen: the Herald is dead and still standing. */
export const HERALD_GORE: Overlay = [
  // arrow through the chest
  [1, 13, "U"], [2, 13, "U"], [1, 14, "U"], [2, 14, "u"],
  [3, 15, "k"], [4, 16, "k"], [5, 16, "k"], [6, 17, "k"], [7, 18, "k"], [8, 18, "k"], [9, 19, "k"],
  [10, 19, "R"], [10, 20, "R"], [9, 20, "z"],
  // arrow in the shoulder
  [23, 11, "U"], [22, 12, "k"], [21, 13, "k"], [20, 14, "R"], [20, 15, "z"],
  // slit throat, still running
  [8, 14, "R"], [9, 14, "R"], [10, 14, "R"], [11, 14, "R"], [12, 14, "R"], [13, 14, "R"], [14, 14, "R"], [15, 14, "R"],
  [10, 15, "z"], [13, 15, "z"], [12, 16, "R"], [12, 17, "z"], [11, 16, "z"],
  // bleeding from the eyes
  [7, 10, "z"], [7, 11, "z"], [7, 12, "B"], [16, 10, "z"], [16, 11, "z"], [16, 12, "B"],
  // disembowelled: guts spilling from under the belt
  [10, 21, "R"], [11, 21, "G"], [12, 21, "G"], [13, 21, "R"],
  [9, 22, "G"], [10, 22, "K"], [11, 22, "G"], [12, 22, "K"], [13, 22, "G"], [14, 22, "R"],
  [10, 23, "G"], [11, 23, "G"], [12, 23, "K"], [13, 23, "G"], [14, 23, "z"],
  [11, 24, "K"], [12, 24, "G"], [13, 24, "G"],
  [12, 25, "G"], [13, 25, "K"], [12, 26, "G"], [13, 26, "R"], [12, 27, "z"], [13, 28, "R"], [13, 29, "z"],
  // broken plume
  [11, 0, "."], [12, 0, "."], [10, 1, "."], [13, 1, "."],
];

/* ------------------------------------------------------------------ */
/* Ashen props                                                         */
/* ------------------------------------------------------------------ */

/** A beheaded fighter lying in the sand, neck stump at the left (32×12). */
export const CORPSE: Grid = [
  "................................",
  "......oooooooooooo..............",
  "....ooaaaaaaaaaAAAoooooooooo....",
  "..RRoaaaaaaaaaAAAAAoMMMMMMMMoo..",
  ".zRRoaaaaaaaaAAAAAAokkMMMMMMbbo.",
  "zRGRoaaaaaaaAAAAAAAoMMMMMMMMbbo.",
  ".zRRoaaaaaaaaAAAAAAokkMMMMMMbbo.",
  "..zzoaaaaaaaaaAAAAoMMMMMMMMoo...",
  "...zooaaaaaaaaaoooooooooooo.....",
  "..zzzzooooqqqqo.................",
  ".zzRRzzzzoqqqo..................",
  "zzzRRRRzzzzzz...................",
];

/** Where the stump is, relative to the corpse sprite (for the spurt). */
export const CORPSE_STUMP = { x: 1, y: 5 };

/** A severed head (10×10). */
export const HEAD: Grid = [
  "..oooooo..",
  ".ohhhhhho.",
  "ohhqqqqhho",
  "ohqBqqBqho",
  "oqqzqqzqqo",
  "oqqqQQqqqo",
  "oqzQBBQzqo",
  ".oqzRRzqo.",
  "..oRzzRo..",
  "...zRRz...",
];

/** A severed arm (14×5). */
export const ARM: Grid = [
  "..oooooooo....",
  ".oaaaaaaaoqqo.",
  "zRaaaaAAAoqqqo",
  ".oaaaaaaaoqqo.",
  "..oooooooo....",
];

/** A pile of entrails (10×5). */
export const ENTRAILS: Grid = [
  "...oGGo...",
  ".oGKGGKGo.",
  "oGGKGRGKGo",
  "zRGGKGGRzz",
  ".zzRRzzz..",
];

/** A skull (8×7). */
export const SKULL: Grid = [
  "..oooo..",
  ".ouuuuo.",
  "ouuuuuuo",
  "ouoouoou",
  "ouuuuuuo",
  ".oUuUuo.",
  "..oooo..",
];

/* ------------------------------------------------------------------ */
/* NPC: the Bard (hero frame, holding a lute)                          */
/* ------------------------------------------------------------------ */

export const LUTE: Overlay = [
  // body
  [6, 21, "k"], [7, 21, "k"], [8, 21, "k"], [9, 21, "k"],
  [5, 22, "k"], [6, 22, "k"], [7, 22, "b"], [8, 22, "k"], [9, 22, "k"], [10, 22, "k"],
  [5, 23, "k"], [6, 23, "k"], [7, 23, "k"], [8, 23, "k"], [9, 23, "k"], [10, 23, "k"],
  [6, 24, "k"], [7, 24, "k"], [8, 24, "k"], [9, 24, "k"],
  // neck and pegs
  [10, 21, "b"], [11, 20, "b"], [12, 19, "b"], [13, 18, "b"], [14, 17, "b"], [15, 16, "b"], [16, 15, "t"], [17, 14, "t"],
];

export const BARD = stamp(PLAIN_DOWN, LUTE);

/** Ashen: the Bard's throat is cut, and the lute is strung with something else. */
export const BARD_GORE: Overlay = [
  [9, 13, "R"], [10, 13, "R"], [11, 13, "R"], [12, 13, "R"], [13, 13, "R"], [14, 13, "R"],
  [10, 14, "z"], [12, 15, "R"], [12, 16, "z"], [13, 17, "z"], [11, 18, "B"],
  [7, 22, "R"], [8, 23, "z"], [6, 25, "z"], [9, 26, "R"],
  [9, 6, "B"], [14, 6, "B"], // eyes gone dark
];

/** Ashen: the Arena Master is the one who did all this, covered in other people's blood. */
export const MASTER_GORE: Overlay = [
  [6, 16, "R"], [7, 17, "z"], [5, 18, "z"], [16, 16, "R"], [17, 17, "z"], [18, 19, "B"],
  [9, 22, "z"], [14, 23, "R"], [15, 24, "z"], [10, 25, "B"], [8, 19, "R"], [15, 20, "R"],
  [1, 18, "R"], [1, 19, "R"], [1, 20, "z"], [22, 18, "R"], [22, 19, "R"], [22, 20, "z"],
  [9, 12, "z"], [14, 12, "z"], [11, 11, "R"],
];

/* ------------------------------------------------------------------ */
/* Animation helpers                                                   */
/* ------------------------------------------------------------------ */

export function flipH(grid: Grid): Grid {
  return grid.map((r) => [...r].reverse().join(""));
}

/**
 * Back view built from a front view: the face becomes hair (or hood/helmet),
 * the tunic becomes the cloak.
 */
export function backView(grid: Grid, kind: "hero" | "herald", hood = false): Grid {
  return grid.map((row, y) => {
    const cells = [...row];
    for (let x = 0; x < cells.length; x++) {
      const c = cells[x];
      if (kind === "hero") {
        if (y >= 4 && y <= 13 && x >= 7 && x <= 16) {
          if (hood) cells[x] = c === "." || c === "o" ? c : (x + y) % 5 === 0 ? "C" : "c";
          else if ("sSe".includes(c)) cells[x] = (x * 3 + y) % 4 === 0 ? "H" : "h";
        }
        if (y >= 14 && y <= 25) {
          if (c === "a" || c === "t") cells[x] = "c";
          else if (c === "A") cells[x] = "C";
        }
      } else {
        if (y >= 8 && y <= 14 && "qQx".includes(c)) cells[x] = c === "Q" ? "M" : "m";
        if (y >= 15 && y <= 21 && (c === "t" || c === "p")) cells[x] = "v";
      }
    }
    return cells.join("");
  });
}

/** Walk cycle: frame 1 lifts the left leg, frame 3 the right; 0 and 2 are neutral. */
export function walkFrame(grid: Grid, frame: number, legTop: number): Grid {
  if (frame % 2 === 0) return grid;
  const src = grid.map((r) => [...r]);
  const out = grid.map((r) => [...r]);
  const w = src[0].length;
  const [x0, x1] = frame === 1 ? [0, w / 2] : [w / 2, w];
  const last = src.length - 1;
  for (let x = x0; x < x1; x++) {
    for (let y = legTop; y <= last; y++) {
      const c = src[y][x];
      // the row above the legs is the hem: only overwrite it where the leg has pixels
      if (y - 1 < legTop) {
        if (c !== ".") out[y - 1][x] = c;
      } else out[y - 1][x] = c;
    }
    out[last][x] = ".";
  }
  return out.map((r) => r.join(""));
}

export const HERO_LEG_TOP = 26;
export const HERALD_LEG_TOP = 28;

export const ALL_GRIDS: Record<string, Grid> = {
  HERO_DOWN,
  HERO_UP,
  HERALD,
  BARD,
  CORPSE,
  HEAD,
  ARM,
  ENTRAILS,
  SKULL,
};
