/**
 * Safa, third trial: her portrait placed by hand, pixel by pixel (no noise,
 * no downsampled illustration). 40×44, the same size and palette roles as the
 * first trial, so the same wings, glow, light trail and road scene apply.
 *
 * The left half is drawn here and mirrored, then expressions and jewellery
 * are laid on top. What it keeps of her: the centre-parted curtain bangs that
 * sweep out to her temples with see-through wisps between, the shaggy bob that
 * hugs her full cheeks and flicks out at the ends, wide-set dark eyes under
 * heavy lids that dip at the outer corner, straight low brows, a tiny round
 * nose, very full lips, crescent eyes when she grins, the gem on her tooth.
 */

import type { Grid } from "./sprites";
import { buildBust, type Look } from "./fairy-art";

const W = 40;

// prettier-ignore
const LEFT: string[] = [
  "....................", // 0
  "...........ooooooooo", // 1
  ".........oohhhhhhhhh", // 2
  "........ohhhhhiihhhh", // 3
  ".......ohhhhhiihhhhH", // 4  centre part
  "......ohhhhhiihhHhhH", // 5
  ".....ohhhhhiihhhhhhH", // 6
  ".....ohhhhhhHhhhhihh", // 7
  "....ohhhhhhhhhhhihhh", // 8
  "....ohhhhHhhhhhihhhs", // 9  the bangs part: forehead shows through
  "...ohhhhhhhhhhihhhss", // 10
  "...ohhhHhhhhhihhhsss", // 11
  "..ohHhhhhhhhhihhsHss", // 12 see-through wisps
  "..ohHhhhhhhhihhssHss", // 13
  "..ohHhhhhhhihhssHsss", // 14
  "..ohHhhhhhihhsssssss", // 15
  "..ohHhhhhihhBBBBBsss", // 16 straight low brows
  "..ohHhhhhhssssssssss", // 17 curtain tip at the temple
  "..ohHhihHsssKKKKKsss", // 18 heavy upper lid
  "..ohHhihHssKyEeeysss", // 19 outer corner dips
  "..ohHhihHsssyeKeysss", // 20
  "..ohHhihHssssSSSssss", // 21
  ".ohhHhihHSssssssssss", // 22 full cheeks
  ".ohhHhihHSbbbssssssS", // 23 blush, tiny nose
  ".ohhHhihHSbbbsssssss", // 24
  "ohhhHhihHSssssssssll", // 25 very full lips
  ".ohhHhihHSsssssssLLL", // 26
  ".ohhHhihHSsssssssllm", // 27
  ".ohhHhihHHssssssssll", // 28
  "ohhhHhihHHosssssssss", // 29
  "ohhhhHhhHHHossssssss", // 30 short round chin
  "oihhhhHHHHHHHossssss", // 31
  ".oohhhHHHHHHHHoooSSS", // 32 ends flick out
  "....ooHHHHHHHHHHosss", // 33
  "......ooooooooooosss", // 34
  ".....oocccccccccowww", // 35
  "....occccccccccccoww", // 36
  "...occcccccccccccCow", // 37
  "...oCccccccccccccccc", // 38
  "..oCcccccccccccccccc", // 39
  "..oCcccccccccccccccc", // 40
  ".oCccccccccccccccccc", // 41
  ".oCccccccccccccccccc", // 42
  ".oCccccccccccccccccc", // 43
];

type Px = [number, number, string];

/** pixels given on the left half are mirrored to the right */
const both = (pts: Px[]): Px[] => pts.flatMap(([x, y, k]) => [[x, y, k], [W - 1 - x, y, k]] as Px[]);

const EYES_OPEN_CLEAR: Px[] = [];
for (let y = 18; y <= 21; y++) for (let x = 11; x <= 16; x++) EYES_OPEN_CLEAR.push([x, y, "s"]);

const MOUTH_CLEAR: Px[] = [];
for (let y = 25; y <= 29; y++) for (let x = 15; x <= 19; x++) MOUTH_CLEAR.push([x, y, "s"]);

// crescent eyes, cheeks pushed up, wide open smile with her top teeth and the gem
const GRIN: Px[] = [
  ...both(EYES_OPEN_CLEAR),
  ...both([[13, 18, "K"], [14, 18, "K"], [15, 18, "K"], [12, 19, "K"], [16, 19, "K"], [11, 20, "K"], [13, 21, "b"], [14, 21, "b"]]),
  ...both(MOUTH_CLEAR),
  ...both([[16, 25, "l"], [17, 25, "l"], [18, 25, "l"], [19, 25, "l"], [15, 24, "S"], [16, 26, "l"], [17, 26, "t"], [18, 26, "t"], [19, 26, "t"], [16, 27, "l"], [17, 27, "L"], [18, 27, "L"], [19, 27, "L"], [17, 28, "l"], [18, 28, "l"], [19, 28, "m"]]),
  [22, 26, "j"],
];

// soft closed smile, eyes a little narrowed
const SMILE: Px[] = [
  ...both([[12, 21, "K"], [13, 21, "S"], [14, 21, "S"], [15, 21, "S"]]),
  ...both(MOUTH_CLEAR),
  ...both([[16, 25, "L"], [17, 25, "l"], [18, 25, "l"], [19, 25, "l"], [17, 26, "L"], [18, 26, "L"], [19, 26, "L"], [17, 27, "l"], [18, 27, "l"], [19, 27, "m"], [18, 28, "l"], [19, 28, "l"]]),
];

// the default face is the full-lipped pout
const POUT: Px[] = [];

// catchlights on the same side in both eyes
const CATCH: Px[] = [[26, 19, "e"], [25, 19, "E"]];

const FRECKLES: Px[] = both([[12, 22, "f"], [14, 23, "f"], [16, 22, "f"], [11, 24, "f"], [15, 24, "f"], [17, 23, "f"], [13, 25, "f"]]);


const AVIATOR: Px[] = both([
  [11, 17, "G"], [12, 17, "G"], [13, 17, "G"], [14, 17, "G"], [15, 17, "G"], [16, 17, "G"],
  [10, 18, "G"], [17, 18, "G"], [18, 18, "G"], [19, 18, "G"],
  [10, 19, "G"], [17, 19, "G"],
  [10, 20, "G"], [17, 20, "G"],
  [11, 21, "G"], [17, 21, "G"],
  [12, 22, "G"], [13, 22, "G"], [14, 22, "G"], [15, 22, "G"], [16, 22, "G"],
]);
const CATEYE: Px[] = both([
  [9, 15, "G"], [10, 16, "G"], [11, 17, "G"], [12, 17, "G"], [13, 17, "G"], [14, 17, "G"], [15, 17, "G"], [16, 17, "G"],
  [17, 18, "G"], [18, 18, "G"], [19, 18, "G"],
]);

const CHOKER: Px[] = both([[16, 33, "n"], [17, 33, "n"], [18, 33, "n"], [19, 33, "n"]]);
const BUTTERFLY: Px[] = [
  ...both([[18, 35, "g"], [17, 36, "g"]]),
  [17, 37, "n"], [18, 37, "n"], [21, 37, "n"], [22, 37, "n"],
  [18, 38, "n"], [19, 38, "n"], [20, 38, "n"], [21, 38, "n"],
  [17, 38, "x"], [22, 38, "x"],
];
const GOLD_CHAIN: Px[] = [...both([[17, 35, "g"], [18, 36, "g"], [19, 37, "g"]])];
const EARRINGS: Px[] = both([[8, 27, "g"], [8, 28, "g"], [8, 29, "j"]]);

function outfitPx(o: Look["outfit"]): Px[] {
  switch (o) {
    case "coat":
      // black pea coat, white shirt, lapels
      return both([[15, 36, "x"], [14, 37, "x"], [13, 38, "x"], [16, 37, "w"], [17, 38, "w"], [18, 39, "w"], [19, 40, "w"], [17, 39, "w"], [18, 40, "w"], [12, 41, "C"], [8, 40, "C"]]);
    case "cardigan": {
      const p: Px[] = [];
      for (let y = 36; y <= 43; y++) for (let x = 3; x <= 15; x++) if ((x + 2 * y) % 5 === 0) p.push([x, y, "C"]);
      p.push([16, 37, "w"], [17, 38, "w"], [18, 39, "w"], [19, 40, "w"], [17, 39, "w"], [18, 40, "w"], [19, 39, "w"]);
      return both(p);
    }
    case "lace": {
      const p: Px[] = [];
      for (let y = 37; y <= 43; y += 2) for (let x = 4 + (y % 4); x <= 15; x += 4) p.push([x, y, "x"]);
      p.push([16, 37, "w"], [17, 38, "w"], [18, 38, "w"], [19, 38, "w"]);
      return both(p);
    }
    case "tee":
      return [[8, 41, "x"], [9, 41, "x"], [11, 41, "x"], [12, 41, "x"], [8, 42, "x"], [11, 42, "x"]];
    case "scarf": {
      const p: Px[] = [];
      for (let y = 32; y <= 37; y++) for (let x = 11 + Math.max(0, 33 - y); x <= 19; x++) p.push([x, y, (x + y) % 2 ? "x" : "X"]);
      p.push([10, 34, "o"], [10, 35, "o"], [11, 36, "o"]);
      return both(p);
    }
  }
}

function longHair(): Px[] {
  // long layers falling over her shoulders, ends flicking out
  const p: Px[] = [];
  for (let y = 31; y <= 43; y++) {
    const x0 = y < 36 ? 0 : 1;
    const x1 = y < 34 ? 8 : 6;
    p.push([x0, y, "o"]);
    for (let x = x0 + 1; x <= x1; x++) p.push([x, y, x === x0 + 2 ? "i" : (x + y) % 5 === 0 ? "H" : "h"]);
    p.push([x1 + 1, y, "o"]);
  }
  return both(p);
}

export function buildHandBust(look: Look): Grid {
  const g: string[][] = LEFT.map((row) => (row + row.split("").reverse().join("")).split(""));
  const put = (pts: Px[]) => {
    for (const [x, y, k] of pts) if (y >= 0 && y < g.length && x >= 0 && x < W) g[y][x] = k;
  };
  put(CATCH);
  put(outfitPx(look.outfit));
  if (look.hair === "long") put(longHair());
  put(look.expr === "grin" ? GRIN : look.expr === "smile" ? SMILE : POUT);
  if (look.freckles) put(FRECKLES);
  if (look.glasses === "aviator") put(AVIATOR);
  if (look.glasses === "cateye") put(CATEYE);
  if (look.choker) put(CHOKER);
  if (look.butterfly) put(BUTTERFLY);
  else if (look.outfit === "lace") put(GOLD_CHAIN);
  if (look.earrings) put(EARRINGS);
  if (look.circlet) put(both([[13, 9, "g"], [14, 8, "g"], [15, 8, "g"], [16, 7, "g"], [17, 7, "g"], [18, 7, "j"]]));
  return g.map((r) => r.join(""));
}

/* ------------------------------------------------------------------ */
/* Her Rose Ember hair around the hand-drawn face                      */
/* ------------------------------------------------------------------ */

const HAIR_ROLES = new Set(["h", "H", "i", "r", "R"]);

/**
 * The one part she said was right: the first trial's Rose Ember hair (long
 * layers, strand texture, wispy see-through bangs). It is taken pixel for
 * pixel from that portrait and laid around the hand-drawn face, recoloured
 * per look by the palette.
 */
export function buildRoseHairBust(look: Look): Grid {
  const hair = buildBust({ ...look, hair: "long", circlet: false });
  const face = buildHandBust({ ...look, hair: "bob", circlet: false });
  const out: string[] = [];
  for (let y = 0; y < hair.length; y++) {
    let row = "";
    for (let x = 0; x < W; x++) {
      const a = hair[y][x];
      const b = face[y][x];
      const isHair = HAIR_ROLES.has(a) || (a === "o" && y <= 33);
      if (isHair) row += a;
      else if (a === "." && y <= 33) row += ".";
      else if (y > 33 && a === ".") row += b === "o" || HAIR_ROLES.has(b) ? "." : b;
      else if (HAIR_ROLES.has(b) || b === "o" || b === ".") row += y > 33 ? b : "s";
      else row += b;
    }
    out.push(row);
  }
  if (look.circlet) {
    const g = out.map((r) => r.split(""));
    for (const [x, y, k] of both([[13, 9, "g"], [14, 8, "g"], [15, 8, "g"], [16, 7, "g"], [17, 7, "g"], [18, 7, "j"]])) g[y][x] = k;
    return g.map((r) => r.join(""));
  }
  return out;
}
