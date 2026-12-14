"use client";

/**
 * Safa, second trial. Instead of random pixel noise on a tiny grid, she is
 * drawn as a real illustration built on her own proportions (measured from
 * a front-on photo), then turned into pixel art from that drawing.
 *
 * Her face: wide-set dark almond eyes with heavy lids that turn down a little
 * at the outer corners; straight, low, thick brows; full soft cheeks and a
 * short rounded chin; a small round nose with a soft wide tip; very full lips
 * with a clear cupid's bow; crescent eyes when she grins. Her hair: a shaggy
 * wolf cut with see-through curtain bangs that hug her cheeks and flick out.
 *
 * viewBox 0 0 400 480, face centred on x = 200.
 */

import { useId, type ReactNode } from "react";

export type HairColor = "dark" | "burgundy" | "red" | "honey";
export type Expr = "grin" | "pout" | "smile";
export type Outfit = "coat" | "cardigan" | "lace" | "tee" | "scarf";
export type Wings = "butterfly" | "heart" | "moth" | "dragonfly" | "orb";

export type SafaLook = {
  id: string;
  name: string;
  tagline: string;
  hair: "bob" | "long";
  color: HairColor;
  expr: Expr;
  outfit: Outfit;
  wings: Wings;
  wingColors: [string, string, string];
  glow: string;
  glasses?: "aviator" | "cateye";
  freckles?: boolean;
  noseChain?: boolean;
  earrings?: boolean;
  choker?: boolean;
  butterfly?: boolean;
  goldChain?: boolean;
  /** head tilt in degrees */
  tilt?: number;
  /** blush strength 0–1 */
  blush?: number;
};

type HairPal = { deep: string; base: string; mid: string; light: string; sheen: string; brow: string };
export const HAIR: Record<HairColor, HairPal> = {
  dark: { deep: "#120a09", base: "#24150f", mid: "#362019", light: "#523128", sheen: "#7a4a3c", brow: "#21130e" },
  burgundy: { deep: "#2a070d", base: "#4a0f19", mid: "#651625", light: "#862434", sheen: "#b04656", brow: "#2e1210" },
  red: { deep: "#4a0d10", base: "#7a1a1c", mid: "#a02a26", light: "#c63f33", sheen: "#ea7056", brow: "#3a1812" },
  honey: { deep: "#5a3216", base: "#80491f", mid: "#a2622b", light: "#c48440", sheen: "#e8b46c", brow: "#4a2a18" },
};

const SKIN = { base: "#f7d9c8", light: "#fff1e8", shade: "#ebbba6", deep: "#d4927e", line: "#a8604f" };
const IRIS = { outer: "#2a140c", inner: "#6a3a22", pupil: "#0e0604" };
const LIP = { dark: "#7e1628", base: "#b32f45", light: "#d4566a" };

/* ------------------------------------------------------------------ */
/* helpers                                                              */
/* ------------------------------------------------------------------ */

type P = [number, number];

function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** a tapered lock of hair along a cubic curve: wide at the root, fine at the tip */
function lock(p0: P, c1: P, c2: P, p1: P, w0: number, w1 = 0.6) {
  const N = 16;
  const L: string[] = [];
  const R: string[] = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const u = 1 - t;
    const x = u * u * u * p0[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * p1[0];
    const y = u * u * u * p0[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * p1[1];
    const dx = 3 * u * u * (c1[0] - p0[0]) + 6 * u * t * (c2[0] - c1[0]) + 3 * t * t * (p1[0] - c2[0]);
    const dy = 3 * u * u * (c1[1] - p0[1]) + 6 * u * t * (c2[1] - c1[1]) + 3 * t * t * (p1[1] - c2[1]);
    const len = Math.hypot(dx, dy) || 1;
    // full through the middle, tapering hard at the tip
    const w = (w0 * Math.pow(1 - t, 0.55) + w1 * t) / 2;
    L.push(`${(x - (dy / len) * w).toFixed(1)},${(y + (dx / len) * w).toFixed(1)}`);
    R.push(`${(x + (dy / len) * w).toFixed(1)},${(y - (dx / len) * w).toFixed(1)}`);
  }
  return `M${L.join(" L")} L${R.reverse().join(" L")} Z`;
}

const mirrorP = (p: P): P => [400 - p[0], p[1]];
type Lock = { p: [P, P, P, P]; w: number; tone: keyof HairPal; op?: number };
const mirrorLock = (l: Lock, jitter: number): Lock => ({ ...l, p: l.p.map((q, i) => (i === 0 ? mirrorP(q) : ([400 - q[0] + jitter, q[1] + jitter * 0.6] as P))) as Lock["p"] });

function Locks({ locks, pal }: { locks: Lock[]; pal: HairPal }) {
  return (
    <>
      {locks.map((l, i) => (
        <path key={i} d={lock(l.p[0], l.p[1], l.p[2], l.p[3], l.w)} fill={pal[l.tone]} opacity={l.op ?? 1} />
      ))}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* hair                                                                 */
/* ------------------------------------------------------------------ */

function hairLayers(look: SafaLook) {
  const long = look.hair === "long";
  const r = rng(look.id.length * 97 + (long ? 7 : 3));
  const j = () => (r() - 0.5) * 6;

  // the deep mass behind her head: messy, full at the sides, flicking out at the ends
  const back = long
    ? "M200,56 C150,54 96,74 70,122 C48,162 46,212 50,262 C54,330 50,400 40,470 L30,560 L370,560 L360,470 C350,400 346,330 350,262 C354,212 352,162 330,122 C304,74 250,54 200,56 Z"
    : "M200,56 C150,54 96,74 70,122 C48,162 46,212 50,262 C50,316 36,360 20,396 C12,414 2,428 -6,438 C30,446 60,442 80,432 C86,448 96,460 110,466 C118,448 120,426 122,404 L278,404 C280,426 282,448 290,466 C304,460 314,448 320,432 C336,442 370,446 406,438 C398,428 388,414 380,396 C364,360 350,316 350,262 C354,212 352,162 330,122 C304,74 250,54 200,56 Z";

  const tipY = (b: number, l: number) => (long ? l : b) + j();
  // behind the face edge, falling down the sides and flicking out
  const sideL: Lock[] = long
    ? [
        { p: [[110, 140], [60, 220], [70, 340], [36, tipY(440, 540)]], w: 46, tone: "mid" },
        { p: [[130, 120], [80, 210], [92, 330], [70, tipY(456, 560)]], w: 38, tone: "base" },
        { p: [[100, 200], [64, 280], [60, 380], [24, tipY(420, 520)]], w: 20, tone: "light", op: 0.85 },
        { p: [[140, 110], [104, 190], [108, 300], [100, tipY(446, 560)]], w: 22, tone: "mid" },
      ]
    : [
        // shaggy layers that puff out round her cheeks and flick up at the ends
        { p: [[112, 140], [50, 220], [40, 340], [6, 404 + j()]], w: 52, tone: "mid" },
        { p: [[128, 122], [70, 220], [76, 350], [40, 430 + j()]], w: 42, tone: "base" },
        { p: [[104, 196], [52, 260], [40, 300], [10, 318 + j()]], w: 26, tone: "light", op: 0.85 },
        { p: [[100, 250], [60, 300], [50, 350], [18, 372 + j()]], w: 22, tone: "base" },
        { p: [[140, 112], [100, 200], [104, 320], [86, 438 + j()]], w: 24, tone: "mid" },
        { p: [[96, 300], [74, 360], [60, 400], [30, 410 + j()]], w: 14, tone: "light", op: 0.8 },
      ];
  // the crown: big locks sweeping out from the part, plus a few flyaways
  const crownL: Lock[] = [
    { p: [[200, 78], [148, 70], [94, 110], [76, 206]], w: 72, tone: "base" },
    { p: [[198, 84], [160, 84], [116, 126], [98, 222]], w: 44, tone: "mid" },
    { p: [[194, 86], [160, 92], [128, 120], [114, 172]], w: 12, tone: "light", op: 0.85 },
    { p: [[176, 74], [164, 60], [146, 54], [128, 58]], w: 4, tone: "mid" },
    { p: [[150, 82], [134, 66], [112, 66], [100, 74]], w: 3, tone: "light", op: 0.8 },
  ];
  // hugging her cheeks, in front of the face edge, ends flicking out
  // they only cover the very edge of her face so the full cheeks stay visible
  const frameL: Lock[] = [
    { p: [[110, 190], [92, 250], [90, 320], [long ? 92 : 66, tipY(392, 480)]], w: 18, tone: "base" },
    { p: [[114, 210], [100, 270], [100, 330], [long ? 106 : 80, tipY(380, 470)]], w: 9, tone: "mid" },
    { p: [[104, 230], [88, 290], [84, 350], [long ? 74 : 48, tipY(396, 490)]], w: 8, tone: "light", op: 0.85 },
  ];
  // curtain bangs: a wedge from the centre part sweeping out to the temple, with see-through wisps between
  const bangsL: Lock[] = [
    { p: [[198, 92], [160, 100], [112, 160], [102, 272]], w: 54, tone: "base" },
    { p: [[198, 96], [172, 118], [146, 180], [140, 238]], w: 26, tone: "mid" },
    { p: [[192, 98], [160, 110], [126, 160], [116, 232]], w: 6, tone: "light", op: 0.85 },
    { p: [[199, 100], [190, 140], [176, 200], [166, 240]], w: 7, tone: "mid", op: 0.75 },
    { p: [[201, 104], [202, 150], [196, 200], [188, 236]], w: 4, tone: "base", op: 0.55 },
  ];
  const right = (ls: Lock[]) => ls.map((l) => mirrorLock(l, j()));
  return { back, side: [...sideL, ...right(sideL)], crown: [...crownL, ...right(crownL)], frame: [...frameL, ...right(frameL)], bangs: [...bangsL, ...right(bangsL)] };
}

function HairBack({ look, pal }: { look: SafaLook; pal: HairPal }) {
  const h = hairLayers(look);
  return (
    <g>
      <path d={h.back} fill={pal.deep} />
      <Locks locks={h.side} pal={pal} />
    </g>
  );
}

function HairFront({ look, pal, sheenId }: { look: SafaLook; pal: HairPal; sheenId: string }) {
  const h = hairLayers(look);
  return (
    <g>
      {/* the scalp under the crown locks, so no skin shows through at the top */}
      <path d="M86,200 C86,120 136,78 200,76 C264,78 314,120 314,200 C290,150 250,128 200,128 C150,128 110,150 86,200 Z" fill={pal.base} />
      <Locks locks={h.crown} pal={pal} />
      <path d="M120,124 C150,94 250,94 280,124" stroke={`url(#${sheenId})`} strokeWidth={8} fill="none" strokeLinecap="round" opacity={0.7} />
      <Locks locks={h.frame} pal={pal} />
      <Locks locks={h.bangs} pal={pal} />
      <path d="M200,78 C199,86 198,92 198,98" stroke={pal.deep} strokeWidth={2} fill="none" />
    </g>
  );
}

/* ------------------------------------------------------------------ */
/* face                                                                 */
/* ------------------------------------------------------------------ */

const FACE = "M200,140 C264,140 314,184 315,254 C316,318 300,366 266,398 C244,416 222,424 200,424 C178,424 156,416 134,398 C100,366 84,318 85,254 C86,184 136,140 200,140 Z";

function Eye({ expr, side }: { expr: Expr; side: "l" | "r" }) {
  const flip = `${side === "r" ? "translate(400,0) scale(-1,1) " : ""}translate(148,262) scale(1.12) translate(-148,-262)`;
  const id = useId().replace(/:/g, "");
  if (expr === "grin") {
    // crescent eyes: her cheeks push up when she smiles
    return (
      <g transform={flip}>
        <path d="M120,268 C130,252 160,248 176,262 C162,266 136,268 120,268 Z" fill="#3a1d14" />
        <path d="M118,268 C130,250 162,246 178,262" stroke="#1e0f0a" strokeWidth={4} fill="none" strokeLinecap="round" />
        <path d="M172,262 L180,258" stroke="#1e0f0a" strokeWidth={3} strokeLinecap="round" />
        <path d="M126,278 C138,284 156,284 168,278" stroke={SKIN.shade} strokeWidth={2.5} fill="none" strokeLinecap="round" />
      </g>
    );
  }
  const open = expr === "pout" ? 1 : 0.86;
  const top = 262 - 19 * open;
  return (
    <g transform={flip}>
      <defs>
        <clipPath id={`eye${id}`}>
          <path d={`M122,267 C128,${top + 2} 160,${top - 2} 175,260 C163,273 138,276 122,267 Z`} />
        </clipPath>
        <radialGradient id={`iris${id}`} cx="0.5" cy="0.6" r="0.6">
          <stop offset="0" stopColor={IRIS.inner} />
          <stop offset="1" stopColor={IRIS.outer} />
        </radialGradient>
      </defs>
      {/* lid crease: heavy lids */}
      <path d={`M124,${top + 2} C134,${top - 10} 160,${top - 12} 174,${top - 2}`} stroke={SKIN.deep} strokeWidth={2.2} fill="none" opacity={0.7} />
      <path d={`M122,267 C128,${top + 2} 160,${top - 2} 175,260 C163,273 138,276 122,267 Z`} fill="#fbf3ee" />
      <g clipPath={`url(#eye${id})`}>
        <circle cx={150} cy={263} r={13.5} fill={`url(#iris${id})`} />
        <circle cx={150} cy={263} r={6} fill={IRIS.pupil} />
        <circle cx={155} cy={257} r={3.2} fill="#fff" />
        <circle cx={145} cy={268} r={1.5} fill="#fff" opacity={0.8} />
        {/* shadow of the heavy upper lid */}
        <path d={`M118,${top - 2} L180,${top - 6} L180,${top + 8} C160,${top + 4} 138,${top + 6} 118,${top + 10} Z`} fill="#2a140c" opacity={0.35} />
      </g>
      {/* upper lash line, thick, with a small flick at the outer corner */}
      <path d={`M119,269 C126,${top + 1} 160,${top - 3} 176,259`} stroke="#1c0e09" strokeWidth={4.2} fill="none" strokeLinecap="round" />
      <path d="M121,268 L113,272" stroke="#1c0e09" strokeWidth={3} strokeLinecap="round" />
      {/* lower lid */}
      <path d="M126,271 C138,277 158,276 170,268" stroke={SKIN.line} strokeWidth={1.4} fill="none" opacity={0.6} />
    </g>
  );
}

function Brows({ pal, expr }: { pal: HairPal; expr: Expr }) {
  const lift = expr === "grin" ? -3 : 0;
  const one = `M116,${236 + lift} C134,${227 + lift} 158,${226 + lift} 178,${232 + lift} L178,${238 + lift} C158,${233 + lift} 136,${234 + lift} 118,${241 + lift} Z`;
  return (
    <g fill={pal.brow}>
      <path d={one} />
      <path d={one} transform="translate(400,0) scale(-1,1)" />
    </g>
  );
}

function Nose() {
  return (
    <g>
      {/* small and round: a hint of the bridge, shading under a soft tip, no holes */}
      <path d="M193,278 C191,292 189,302 188,310" stroke={SKIN.deep} strokeWidth={1.6} fill="none" opacity={0.3} strokeLinecap="round" />
      <path d="M184,316 C188,328 212,328 216,316 C210,323 190,323 184,316 Z" fill={SKIN.deep} opacity={0.4} />
      <path d="M187,318 C192,324 208,324 213,318" stroke={SKIN.line} strokeWidth={1.6} fill="none" strokeLinecap="round" opacity={0.45} />
      <ellipse cx={201} cy={311} rx={3.5} ry={2.5} fill={SKIN.light} opacity={0.6} />
    </g>
  );
}

function Mouth({ expr, lipId }: { expr: Expr; lipId: string }) {
  if (expr === "grin") {
    return (
      <g>
        <path d="M162,366 C180,372 220,372 238,366 C230,384 216,394 200,394 C184,394 170,384 162,366 Z" fill="#5a0f1f" />
        <path d="M178,387 C190,391 210,391 222,387 C214,392 206,394 200,394 C194,394 186,392 178,387 Z" fill="#d96a7c" />
        <path d="M166,368 C184,375 216,375 234,368 L231,378 C214,382 186,382 169,378 Z" fill="#fbf4ee" />
        <path d="M186,375 L186,381 M200,376 L200,382 M214,375 L214,381" stroke="#e3d6cf" strokeWidth={1.1} />
        {/* the little gem on her tooth */}
        <circle cx={212} cy={377} r={2.4} fill="#c6f1ff" />
        <circle cx={211.3} cy={376.3} r={0.9} fill="#fff" />
        <path d="M156,364 C168,358 186,355 200,359 C214,355 232,358 244,364 C230,369 214,371 200,370 C186,371 170,369 156,364 Z" fill={`url(#${lipId})`} />
        <path d="M162,370 C172,390 186,400 200,400 C214,400 228,390 238,370 C232,392 218,406 200,406 C182,406 168,392 162,370 Z" fill={`url(#${lipId})`} />
        <ellipse cx={206} cy={401} rx={9} ry={2.5} fill="#fff" opacity={0.3} />
        <path d="M152,364 C150,360 151,356 155,353 M248,364 C250,360 249,356 245,353" stroke={SKIN.shade} strokeWidth={2.4} fill="none" strokeLinecap="round" />
      </g>
    );
  }
  const w = expr === "pout" ? 1 : 1.04;
  const smile = expr === "smile" ? 6 : 0;
  return (
    <g transform={`translate(200,374) scale(${w},1) translate(-200,-374)`}>
      {/* upper lip with a defined cupid's bow */}
      <path
        d={`M164,${373 - smile} C172,366 184,358 193,360 C197,361 199,364 200,364 C201,364 203,361 207,360 C216,358 228,366 236,${373 - smile} C222,376 210,377 200,376 C190,377 178,376 164,${373 - smile} Z`}
        fill={`url(#${lipId})`}
      />
      {/* fuller lower lip */}
      <path
        d={`M166,${374 - smile} C178,379 190,379 200,378 C210,379 222,379 234,${374 - smile} C230,392 216,${expr === "pout" ? 402 : 398} 200,${expr === "pout" ? 402 : 398} C184,${expr === "pout" ? 402 : 398} 170,392 166,${374 - smile} Z`}
        fill={`url(#${lipId})`}
      />
      <path d={`M164,${373 - smile} C180,${377 + smile * 0.4} 190,${378 + smile * 0.3} 200,377 C210,${378 + smile * 0.3} 220,${377 + smile * 0.4} 236,${373 - smile}`} stroke={LIP.dark} strokeWidth={2} fill="none" strokeLinecap="round" />
      <ellipse cx={206} cy={387} rx={11} ry={4.5} fill="#fff" opacity={0.35} />
      <ellipse cx={186} cy={365} rx={6} ry={2} fill="#fff" opacity={0.22} />
      {expr === "smile" && <path d="M160,364 C158,360 160,356 163,355 M240,364 C242,360 240,356 237,355" stroke={SKIN.shade} strokeWidth={2.2} fill="none" strokeLinecap="round" />}
    </g>
  );
}

function Freckles({ seed }: { seed: number }) {
  const r = rng(seed);
  const dots: ReactNode[] = [];
  for (let i = 0; i < 70; i++) {
    // across the nose bridge and spilling onto the upper cheeks
    const side = r() < 0.5 ? -1 : 1;
    const a = r();
    const x = 200 + side * (6 + a * 82) + (r() - 0.5) * 8;
    const y = 292 + Math.pow(a, 1.2) * 22 + (r() - 0.5) * 26 - (1 - a) * 8;
    dots.push(<circle key={i} cx={x} cy={y} r={0.9 + r() * 1.3} fill="#b87058" opacity={0.45 + r() * 0.35} />);
  }
  return <g>{dots}</g>;
}

function NoseChain() {
  const beads: ReactNode[] = [];
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    const x = 186 + t * 30;
    const y = 320 - Math.sin(t * Math.PI) * 15;
    beads.push(<circle key={i} cx={x} cy={y} r={i % 2 ? 1.5 : 2.1} fill={i % 2 ? "#e6ecf2" : "#c8d2de"} />);
  }
  return <g>{beads}</g>;
}

function Glasses({ kind }: { kind: "aviator" | "cateye" }) {
  if (kind === "aviator") {
    const lens = "M108,246 C122,236 178,234 186,248 C190,264 186,290 162,296 C138,300 116,292 110,274 C106,262 106,252 108,246 Z";
    return (
      <g fill="#ffe4ec" fillOpacity={0.14} stroke="#c3c8d4" strokeWidth={2.6}>
        <path d={lens} />
        <path d={lens} transform="translate(400,0) scale(-1,1)" />
        <path d="M186,244 L214,244 M186,256 Q200,250 214,256" fill="none" />
        <path d="M108,250 L84,246 M292,250 L316,246" fill="none" />
        <path d="M124,244 C140,240 160,240 172,244" stroke="#fff" strokeWidth={2} opacity={0.6} fill="none" />
      </g>
    );
  }
  const lens = "M112,256 C114,240 136,236 160,238 C176,240 186,248 186,262 C186,282 172,292 152,292 C130,292 114,282 112,268 C111,262 108,252 104,244 C110,248 112,252 112,256 Z";
  return (
    <g fill="#ffffff" fillOpacity={0.08} stroke="#141014" strokeWidth={6.5} strokeLinejoin="round">
      <path d={lens} />
      <path d={lens} transform="translate(400,0) scale(-1,1)" />
      <path d="M186,258 Q200,250 214,258" fill="none" strokeWidth={5} />
      <path d="M128,246 C140,242 156,242 166,246" stroke="#fff" strokeWidth={2} opacity={0.35} fill="none" />
    </g>
  );
}

/* ------------------------------------------------------------------ */
/* outfits and jewellery                                                */
/* ------------------------------------------------------------------ */

const BODY = "M20,480 C30,460 76,444 146,438 L254,438 C324,444 370,460 380,480 Z";

function ButterflyCharm({ x, y, s = 1, color = "#16121a", sheen = "#4a5ea8" }: { x: number; y: number; s?: number; color?: string; sheen?: string }) {
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <path d="M0,0 C-4,-10 -14,-12 -15,-5 C-16,1 -8,3 0,0 Z M0,0 C4,-10 14,-12 15,-5 C16,1 8,3 0,0 Z" fill={color} />
      <path d="M0,0 C-3,6 -10,9 -11,4 C-12,1 -6,0 0,0 Z M0,0 C3,6 10,9 11,4 C12,1 6,0 0,0 Z" fill={color} />
      <path d="M-11,-6 C-9,-8 -6,-7 -5,-4 M11,-6 C9,-8 6,-7 5,-4" stroke={sheen} strokeWidth={1.4} fill="none" />
      <rect x={-0.8} y={-6} width={1.6} height={11} rx={0.8} fill={color} />
    </g>
  );
}

function OutfitArt({ look }: { look: SafaLook }) {
  switch (look.outfit) {
    case "coat":
      return (
        <g>
          <path d={BODY} fill="#17141c" />
          <path d="M164,440 L200,480 L236,440 Z" fill="#f4f1f6" />
          <path d="M164,440 L184,466 L176,440 Z M236,440 L216,466 L224,440 Z" fill="#dcd8e2" />
          <path d="M146,440 L120,480 L176,480 L186,470 L164,440 Z M254,440 L280,480 L224,480 L214,470 L236,440 Z" fill="#221e28" stroke="#0c0a10" strokeWidth={1.5} />
          <circle cx={150} cy={470} r={3} fill="#3a3540" />
          <circle cx={250} cy={470} r={3} fill="#3a3540" />
        </g>
      );
    case "cardigan": {
      const dots: ReactNode[] = [];
      const r = rng(11);
      for (let i = 0; i < 90; i++) {
        const x = 50 + r() * 300;
        const y = 446 + r() * 34;
        if (x > 170 && x < 230) continue;
        dots.push(<circle key={i} cx={x} cy={y} r={1.6} fill={r() < 0.5 ? "#4a6fd0" : "#22397a"} />);
      }
      return (
        <g>
          <path d={BODY} fill="#2e4fa3" />
          {dots}
          <path d="M166,440 C176,462 190,476 200,480 C210,476 224,462 234,440 Z" fill="#141216" />
          <path d="M160,440 L188,480 M240,440 L212,480" stroke="#22397a" strokeWidth={5} />
          <circle cx={182} cy={474} r={2.6} fill="#1a1a24" />
        </g>
      );
    }
    case "lace": {
      const bits: ReactNode[] = [];
      const r = rng(5);
      for (let i = 0; i < 26; i++) {
        const x = 54 + r() * 292;
        const y = 448 + r() * 30;
        if (x > 168 && x < 232) continue;
        bits.push(<circle key={`c${i}`} cx={x} cy={y} r={4 + r() * 3} fill="none" stroke="#e2dbd6" strokeWidth={1.4} />);
        if (r() < 0.4) bits.push(<circle key={`s${i}`} cx={x + 5} cy={y + 2} r={1.6} fill={r() < 0.5 ? "#c9a24a" : "#3a2a20"} />);
      }
      return (
        <g>
          <path d={BODY} fill="#f6f2ee" />
          {bits}
          <path d="M150,440 C168,446 176,462 200,468 C224,462 232,446 250,440" fill="none" stroke="#e4ddd6" strokeWidth={4} strokeDasharray="5 3" />
        </g>
      );
    }
    case "tee":
      return (
        <g>
          <path d={BODY} fill="#19171d" />
          <path d="M170,440 C180,452 220,452 230,440" fill="none" stroke="#26232b" strokeWidth={5} />
          <path d="M96,470 L110,470 M116,470 L128,470 M96,476 L124,476" stroke="#e8e4ec" strokeWidth={2.5} />
        </g>
      );
    case "scarf":
      return (
        <g>
          <path d={BODY} fill="#ece8ee" />
          <path d={BODY} fill="none" stroke="#1d2a4a" strokeWidth={1} strokeDasharray="2 3" opacity={0.4} />
          {/* a fluffy pastel scarf wrapped high */}
          <path d="M120,444 C130,416 170,410 200,414 C232,410 270,416 282,444 C290,462 270,480 240,480 L160,480 C130,480 110,462 120,444 Z" fill="#ecc8d8" />
          <path d="M132,430 L140,478 M170,416 L176,480 M206,414 L208,480 M240,418 L238,480 M268,428 L262,478" stroke="#bcd1ee" strokeWidth={4} opacity={0.8} />
          <path d="M124,448 L280,446 M128,466 L276,466" stroke="#f4dbe6" strokeWidth={3} opacity={0.9} />
        </g>
      );
  }
}

function Neck() {
  return (
    <g>
      <path d="M168,390 L170,452 C184,462 216,462 230,452 L232,396 Z" fill={SKIN.base} />
      <path d="M168,404 C184,424 216,424 232,404 L232,418 C216,432 184,432 168,418 Z" fill={SKIN.shade} opacity={0.8} />
    </g>
  );
}

function Jewellery({ look }: { look: SafaLook }) {
  return (
    <g>
      {look.choker && (
        <>
          <path d="M170,432 C184,440 216,440 230,432" stroke="#141016" strokeWidth={5} fill="none" />
          <ButterflyCharm x={200} y={442} s={0.5} />
          <ButterflyCharm x={182} y={440} s={0.32} />
          <ButterflyCharm x={218} y={440} s={0.32} />
        </>
      )}
      {look.butterfly && (
        <>
          <path d="M172,440 C180,460 192,468 200,470 C208,468 220,460 228,440" stroke="#d4b25a" strokeWidth={1.3} fill="none" />
          <ButterflyCharm x={200} y={472} s={0.7} />
        </>
      )}
      {look.goldChain && (
        <>
          <path d="M168,432 C178,452 190,464 202,468 C214,462 224,450 232,432" stroke="#c9a24a" strokeWidth={3.4} fill="none" />
          <path d="M196,466 L204,462 L208,470 L200,474 Z" fill="#e0bb5c" />
          <path d="M202,474 L202,480" stroke="#c9a24a" strokeWidth={1.4} />
        </>
      )}
    </g>
  );
}

function Earrings() {
  return (
    <g stroke="#d9b45a" fill="none" strokeWidth={2}>
      <circle cx={92} cy={330} r={4} />
      <path d="M92,334 L92,368" strokeWidth={1.4} />
      <circle cx={92} cy={370} r={2.2} fill="#e8c766" />
      <circle cx={308} cy={330} r={4} />
      <path d="M308,334 L308,368" strokeWidth={1.4} />
      <circle cx={308} cy={370} r={2.2} fill="#e8c766" />
    </g>
  );
}

/* ------------------------------------------------------------------ */
/* wings and light                                                      */
/* ------------------------------------------------------------------ */

function WingArt({ look, gid }: { look: SafaLook; gid: string }) {
  const [a, b, c] = look.wingColors;
  const fill = `url(#${gid})`;
  const both = (d: string, extra?: ReactNode) => (
    <g fill={fill} stroke={c} strokeWidth={2.5} strokeOpacity={0.7}>
      <path d={d} />
      <path d={d} transform="translate(400,0) scale(-1,1)" />
      {extra}
    </g>
  );
  switch (look.wings) {
    case "butterfly":
      return both("M196,372 C150,280 40,150 -36,176 C-80,196 -20,330 196,386 Z M196,392 C120,400 0,420 -10,468 C-14,490 100,500 198,404 Z");
    case "heart":
      return both("M196,372 C170,250 60,150 -10,200 C-70,250 0,360 196,388 Z M196,394 C130,410 40,450 50,480 L170,480 C186,460 194,430 198,404 Z");
    case "moth":
      return both(
        "M196,370 C140,250 10,170 -44,230 C-80,280 0,350 196,386 Z M196,392 C110,410 10,440 0,480 L150,480 C180,450 192,420 198,404 Z",
        <g fill={b} opacity={0.55} stroke="none">
          <circle cx={10} cy={250} r={14} />
          <circle cx={390} cy={250} r={14} />
        </g>
      );
    case "dragonfly":
      return both("M196,376 C130,300 10,200 -50,200 C-70,206 -30,250 196,390 Z M196,396 C120,420 0,450 -50,470 C-60,480 40,486 198,406 Z");
    case "orb":
      return (
        <g>
          <circle cx={200} cy={260} r={236} fill="none" stroke={a} strokeWidth={7} opacity={0.35} />
          <circle cx={200} cy={260} r={220} fill="none" stroke={b} strokeWidth={2} opacity={0.5} strokeDasharray="2 10" />
        </g>
      );
  }
}

/** four-pointed sparkles only (never six) */
function Sparkles({ color, seed }: { color: string; seed: number }) {
  const r = rng(seed);
  const s: ReactNode[] = [];
  for (let i = 0; i < 9; i++) {
    const x = -40 + r() * 480;
    const y = 20 + r() * 180;
    if (x > 90 && x < 310 && y > 60) continue;
    const k = 4 + r() * 6;
    s.push(<path key={i} d={`M${x},${y - k} L${x + k * 0.22},${y - k * 0.22} L${x + k},${y} L${x + k * 0.22},${y + k * 0.22} L${x},${y + k} L${x - k * 0.22},${y + k * 0.22} L${x - k},${y} L${x - k * 0.22},${y - k * 0.22} Z`} fill={color} opacity={0.6 + r() * 0.4} />);
  }
  return <g>{s}</g>;
}

/* ------------------------------------------------------------------ */
/* the portrait                                                         */
/* ------------------------------------------------------------------ */

export function SafaPortrait({ look, forPixel = false, className, style }: { look: SafaLook; forPixel?: boolean; className?: string; style?: React.CSSProperties }) {
  const uid = useId().replace(/:/g, "");
  const pal = HAIR[look.color];
  const ids = { glow: `g${uid}`, wing: `w${uid}`, skin: `s${uid}`, blush: `b${uid}`, lip: `l${uid}`, sheen: `h${uid}` };
  const blush = look.blush ?? 0.45;
  return (
    <svg viewBox="-60 0 520 480" xmlns="http://www.w3.org/2000/svg" className={className} style={style} role="img" aria-label={`Safa as ${look.name}`}>
      <defs>
        <radialGradient id={ids.glow} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={look.glow} stopOpacity={0.9} />
          <stop offset="0.55" stopColor={look.glow} stopOpacity={0.35} />
          <stop offset="1" stopColor={look.glow} stopOpacity={0} />
        </radialGradient>
        <linearGradient id={ids.wing} x1="1" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={look.wingColors[0]} stopOpacity={forPixel ? 1 : 0.95} />
          <stop offset="1" stopColor={look.wingColors[1]} stopOpacity={forPixel ? 0.95 : 0.55} />
        </linearGradient>
        <radialGradient id={ids.skin} cx="0.5" cy="0.42" r="0.62">
          <stop offset="0" stopColor={SKIN.light} />
          <stop offset="0.55" stopColor={SKIN.base} />
          <stop offset="1" stopColor={SKIN.shade} />
        </radialGradient>
        <radialGradient id={ids.blush} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ff6f86" stopOpacity={blush} />
          <stop offset="1" stopColor="#ff6f86" stopOpacity={0} />
        </radialGradient>
        <linearGradient id={ids.lip} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={LIP.base} />
          <stop offset="1" stopColor={LIP.light} />
        </linearGradient>
        <linearGradient id={ids.sheen} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={pal.sheen} stopOpacity={0} />
          <stop offset="0.5" stopColor={pal.sheen} stopOpacity={1} />
          <stop offset="1" stopColor={pal.sheen} stopOpacity={0} />
        </linearGradient>
      </defs>

      {!forPixel && <ellipse cx={200} cy={260} rx={260} ry={240} fill={`url(#${ids.glow})`} />}
      <WingArt look={look} gid={ids.wing} />

      <g transform={look.tilt ? `rotate(${look.tilt} 200 330)` : undefined}>
        <HairBack look={look} pal={pal} />
        <Neck />
        <OutfitArt look={look} />
        <Jewellery look={look} />
        <path d={FACE} fill={`url(#${ids.skin})`} />
        <ellipse cx={126} cy={322} rx={34} ry={22} fill={`url(#${ids.blush})`} />
        <ellipse cx={274} cy={322} rx={34} ry={22} fill={`url(#${ids.blush})`} />
        <ellipse cx={200} cy={302} rx={22} ry={10} fill={`url(#${ids.blush})`} opacity={0.6} />
        {look.freckles && <Freckles seed={look.id.length * 31} />}
        <Eye expr={look.expr} side="l" />
        <Eye expr={look.expr} side="r" />
        <Brows pal={pal} expr={look.expr} />
        <Nose />
        {look.noseChain && <NoseChain />}
        <Mouth expr={look.expr} lipId={ids.lip} />
        {look.glasses && <Glasses kind={look.glasses} />}
        <HairFront look={look} pal={pal} sheenId={ids.sheen} />
        {look.earrings && <Earrings />}
      </g>
      {!forPixel && <Sparkles color={look.wingColors[2]} seed={look.id.length * 13} />}
    </svg>
  );
}
