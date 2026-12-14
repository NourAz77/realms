/**
 * Realm palettes. Every sprite is authored once with single-character
 * "roles"; each realm maps those roles to its own colours.
 * Gilded rule: no green anywhere.
 */

export type Realm = "gilded" | "ashen";

export type Palette = Record<string, string>;

export const PALETTES: Record<Realm, Palette> = {
  gilded: {
    // characters
    o: "#2a1f3d", // outline
    h: "#3b2a20", // hair
    H: "#24180f",
    s: "#d9a074", // hero skin
    S: "#b07850",
    e: "#2a1f3d", // hero eyes
    q: "#e9b48a", // npc skin
    Q: "#c98a63",
    x: "#2a1f3d", // npc eyes
    c: "#6d28d9", // cloak
    C: "#4c1d95",
    t: "#e0b54a", // gold trim
    a: "#f4ecd8", // tunic
    A: "#d9ccae",
    k: "#7a4a2a", // leather
    b: "#4a3426", // boots
    m: "#c9c4d6", // metal
    M: "#8f88a3",
    p: "#be185d", // plume / rose
    f: "#2b3a8b", // tabard / banner (lapis)
    F: "#1e2a66",
    w: "#ede9fe", // blade
    u: "#efe6d2", // bone
    U: "#b9ad94",
    // tiles
    d: "#e8d9b5", // sand
    D: "#d4c094",
    l: "#f6ecd2",
    g: "#c8bfd8", // stone
    n: "#a89dbd",
    j: "#7d7194", // mortar
    y: "#fff1b8", // flame core
    Y: "#f5c04a",
    r: "#e07a2a",
    i: "#5a4030", // hair highlight
    v: "#2b3a8b", // herald tabard
    V: "#1e2a66",
    // gore (unused in gilded, kept so lookups never miss)
    R: "#c42020",
    B: "#5a0f0f",
    z: "#8b1a1a",
    G: "#a8435a",
    K: "#5e1a24",
  },
  ashen: {
    o: "#050404",
    h: "#1a1411",
    H: "#0d0a08",
    s: "#a8826a",
    S: "#7a5a48",
    e: "#1a0d0d",
    q: "#8a8f8a", // the dead are grey
    Q: "#5c615e",
    x: "#ff2a1a", // hollow, glowing eyes
    c: "#3a1416",
    C: "#1f0a0b",
    t: "#8a6a3a", // tarnished brass
    a: "#2a2522",
    A: "#1a1614",
    k: "#2a1a12",
    b: "#1a120c",
    m: "#5a5552",
    M: "#353130",
    p: "#5a0f0f",
    f: "#4a1214", // torn crimson cloth
    F: "#2a0a0b",
    w: "#b8b0a8",
    u: "#d8cbb0",
    U: "#9a8e78",
    d: "#3a2a22", // blood-soaked dirt
    D: "#2a1d17",
    l: "#4a3a2e",
    g: "#3a3534",
    n: "#2a2625",
    j: "#151212",
    y: "#ffd08a",
    Y: "#e04a1a",
    r: "#8b1a1a",
    R: "#c42020", // fresh blood
    z: "#8b1a1a", // blood
    B: "#4a0808", // dried blood
    G: "#9c3a50", // entrails
    K: "#4e1019",
    i: "#2e231c",
    v: "#141212", // black tabard so the gore reads
    V: "#0a0909",
  },
};

/** Page-level UI colours per realm (dialogue boxes, HUD). */
export const UI: Record<Realm, { bg: string; panel: string; border: string; text: string; accent: string; muted: string }> = {
  gilded: {
    bg: "#f4ecd8",
    panel: "#fbf6ea",
    border: "#b8892b",
    text: "#2a1f3d",
    accent: "#6d28d9",
    muted: "#7a6a8f",
  },
  ashen: {
    bg: "#0d0b0a",
    panel: "#16120f",
    border: "#5a0f0f",
    text: "#e8dcc4",
    accent: "#c42020",
    muted: "#8a7d6a",
  },
};
