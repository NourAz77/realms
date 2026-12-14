"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { UI, type Realm } from "@/lib/chronicle/palette";
import { useAshenGate } from "./ashen-gate";
import {
  drawFairy,
  drawParticles,
  drawPortrait,
  PORTRAIT_H,
  PORTRAIT_W,
  FAIRY_LINES,
  FAIRY_VERSIONS,
  FAIRY_VERSIONS_HAND,
  FairyFollower,
  type FairyVersion,
} from "@/lib/chronicle/fairy";
import { buildStatic, drawFrame, type Dir } from "@/lib/chronicle/game/render";
import { finish, grid, rect, type MapDef } from "@/lib/chronicle/game/world";

function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const m = window.matchMedia("(prefers-reduced-motion: reduce)");
    const on = () => setReduced(m.matches);
    on();
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, []);
  return reduced;
}

/* ------------------------------------------------------------------ */
/* A small meadow for the demo                                         */
/* ------------------------------------------------------------------ */

const DEMO: MapDef = (() => {
  const W = 22;
  const H = 11;
  const g = grid(W, H, '"');
  rect(g, 0, 0, W, 1, "T");
  rect(g, 0, H - 1, W, 1, "T");
  [[0, 1], [0, 2], [21, 1], [21, 2], [0, 8], [0, 9], [21, 8], [21, 9], [3, 2], [18, 8]].forEach(([x, y]) => (g[y][x] = "T"));
  rect(g, 1, 5, W - 2, 2, "=");
  rect(g, 10, 1, 2, 4, "=");
  const { tiles, trees } = finish(g, "demo");
  return {
    id: "camp",
    chapter: "",
    name: "",
    ashenName: "",
    w: W,
    h: H,
    tiles,
    spawns: {},
    exits: [],
    entities: [
      ...trees,
      { id: "s", kind: "shrine", x: 290, y: 60, w: 0, h: 0 },
      { id: "c", kind: "campfire", x: 80, y: 140, w: 0, h: 0 },
      { id: "p1", kind: "pike", x: 140, y: 70, w: 0, h: 0, realm: "ashen" },
      { id: "p2", kind: "pike", x: 230, y: 140, w: 0, h: 0, realm: "ashen" },
    ],
    gore: {
      corpses: [{ x: 120, y: 150 }, { x: 260, y: 80 }],
      pools: [{ x: 130, y: 152, rx: 14, ry: 4 }, { x: 266, y: 84, rx: 12, ry: 4 }],
      trails: [{ x0: 110, y0: 150, x1: 60, y1: 160 }],
      heads: [{ x: 200, y: 70 }],
      skulls: [{ x: 300, y: 150 }, { x: 306, y: 153 }],
    },
  };
})();

/** The hero walks this loop and stops now and then, so you see how she behaves. */
const PATH: Array<[number, number, number]> = [
  [60, 100, 0],
  [176, 100, 2.6],
  [176, 56, 0],
  [176, 100, 0],
  [300, 100, 2.2],
  [200, 104, 0],
];

function Demo({ version, realm, reduced }: { version: FairyVersion; realm: Realm; reduced: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const vRef = useRef(version);
  vRef.current = version;
  const rRef = useRef(realm);
  rRef.current = realm;

  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (!ctx) return;
    const statics = new Map<Realm, HTMLCanvasElement>();
    const hero = { x: PATH[0][0], y: PATH[0][1], dir: "right" as Dir, frame: 0, anim: 0 };
    const fairy = new FairyFollower(hero.x + 14, hero.y - 28);
    let leg = 1;
    let wait = 0;
    let last = performance.now();
    let raf = 0;

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const realm = rRef.current;
      const v = vRef.current;
      let moving = false;
      if (wait > 0) wait -= dt;
      else {
        const [tx, ty, pause] = PATH[leg];
        const dx = tx - hero.x;
        const dy = ty - hero.y;
        const d = Math.hypot(dx, dy);
        if (d < 1) {
          wait = pause;
          leg = (leg + 1) % PATH.length;
        } else {
          const step = Math.min(d, 46 * dt);
          hero.x += (dx / d) * step;
          hero.y += (dy / d) * step;
          hero.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? "left" : "right") : dy < 0 ? "up" : "down";
          moving = true;
        }
      }
      hero.anim = moving ? hero.anim + dt : 0;
      hero.frame = moving ? Math.floor(hero.anim * 8) % 4 : 0;
      fairy.update(dt, { ...hero, moving }, v.trail, reduced);

      let st = statics.get(realm);
      if (!st) {
        st = buildStatic(DEMO, realm);
        statics.set(realm, st);
      }
      const t = reduced ? 0 : now;
      drawFrame(
        ctx,
        st,
        { map: DEMO, entities: DEMO.entities, realm, hood: false, hero, npcDirs: {}, taken: () => false, prompt: null, t, reduced },
        DEMO.w * 16,
        DEMO.h * 16
      );
      // she is drawn after the eclipse's vignette, so the dark never touches her
      drawParticles(ctx, v, fairy.particles);
      drawFairy(ctx, v, { x: fairy.x, y: fairy.y, left: fairy.left, t, reduced, ashen: realm === "ashen" });
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [reduced]);

  return (
    <canvas
      ref={ref}
      width={DEMO.w * 16}
      height={DEMO.h * 16}
      className="block w-full rounded-sm"
      style={{ imageRendering: "pixelated", aspectRatio: `${DEMO.w} / ${DEMO.h}` }}
      aria-label={`The hero walking with ${version.name} in the ${realm === "gilded" ? "Gilded" : "Ashen"} Realm`}
    />
  );
}

/* ------------------------------------------------------------------ */
/* Portrait and sprite canvases                                        */
/* ------------------------------------------------------------------ */

function Portrait({ v, realm, reduced, size = 64 * 5 }: { v: FairyVersion; realm: Realm; reduced: boolean; size?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    const bg = realm === "gilded" ? "#2a1f3d" : "#0d0b0a";
    if (reduced) {
      drawPortrait(ctx, v, 0, true, bg);
      return;
    }
    let raf = 0;
    const loop = (t: number) => {
      drawPortrait(ctx, v, t, false, bg);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [v, realm, reduced]);
  return <canvas ref={ref} width={PORTRAIT_W} height={PORTRAIT_H} style={{ imageRendering: "pixelated", width: size, height: (size * PORTRAIT_H) / PORTRAIT_W }} className="rounded-sm" aria-label={`${v.name} portrait`} />;
}

function Sprite({ v, realm, reduced }: { v: FairyVersion; realm: Realm; reduced: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    const draw = (t: number) => {
      ctx.fillStyle = realm === "gilded" ? "#ecdca8" : "#1f1a17";
      ctx.fillRect(0, 0, 56, 46);
      drawFairy(ctx, v, { x: 28, y: 38, left: false, t, reduced, ashen: realm === "ashen" });
    };
    if (reduced) {
      draw(0);
      return;
    }
    let raf = 0;
    const loop = (t: number) => {
      draw(t);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [v, realm, reduced]);
  return <canvas ref={ref} width={56} height={46} style={{ imageRendering: "pixelated", width: 168, height: 138 }} className="rounded-sm" aria-label={`${v.name} in the ${realm} realm`} />;
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

function DialoguePreview({ v, realm, reduced }: { v: FairyVersion; realm: Realm; reduced: boolean }) {
  const ui = UI[realm];
  const [i, setI] = useState(0);
  const lines = FAIRY_LINES[realm];
  return (
    <div
      className="flex cursor-pointer items-center gap-4 rounded-sm border-2 p-3"
      style={{ background: ui.panel, borderColor: ui.border, color: ui.text, fontFamily: "var(--font-pixel)" }}
      onClick={() => setI((n) => (n + 1) % lines.length)}
      title="Click for another line"
    >
      <Portrait v={v} realm={realm} reduced={reduced} size={128} />
      <div>
        <p className="text-xs tracking-wide" style={{ fontFamily: "var(--font-silkscreen)", color: realm === "gilded" ? "#be185d" : "#f9a8d4" }}>
          Safa
        </p>
        <p className="text-[15px] leading-6">{lines[i]}</p>
      </div>
    </div>
  );
}

export function FairyConcepts({ trial = "first" }: { trial?: "first" | "hand" }) {
  const versions: FairyVersion[] = trial === "hand" ? FAIRY_VERSIONS_HAND : FAIRY_VERSIONS;
  const reduced = useReducedMotion();
  const [sel, setSel] = useState(0);
  const [realm, setRealm] = useState<Realm>("gilded");
  const gate = useAshenGate();
  const pickRealm = (r: Realm) => (r === "ashen" ? gate.request(() => setRealm("ashen")) : setRealm(r));
  const v = versions[sel];

  return (
    <main className="min-h-screen px-4 py-8 md:px-8" style={{ background: "#14101c", color: "#f4ecd8", fontFamily: "var(--font-garamond)" }}>
      <div className="mx-auto max-w-6xl space-y-10">
        <header className="space-y-3">
          <Link href="/fantasy/style-test" className="text-xs opacity-60 hover:opacity-100" style={{ fontFamily: "var(--font-silkscreen)" }}>
            ← Style test
          </Link>
          <Link
            href={trial === "first" ? "/fantasy/style-test/fairy-2" : "/fantasy/style-test/fairy"}
            className="ml-4 text-xs text-[#ffb3c8] opacity-80 hover:opacity-100"
            style={{ fontFamily: "var(--font-silkscreen)" }}
          >
            {trial === "first" ? "New trial, drawn by hand →" : "← First trial (kept)"}
          </Link>
          <p className="text-xs uppercase tracking-[0.35em] opacity-70" style={{ fontFamily: "var(--font-silkscreen)" }}>
            {trial === "first" ? "Concept · Companion" : "Concept · Companion · new trial"}
          </p>
          <h1 className="text-4xl md:text-5xl" style={{ fontFamily: "var(--font-cinzel)", color: "#fbf6ea", textShadow: "0 0 24px rgba(244,114,182,.45)" }}>
            Safa, the Guardian Light
          </h1>
          <p className="max-w-3xl text-lg leading-relaxed opacity-90">
            She flies at the hero&rsquo;s shoulder the whole journey. She circles him when he rests, flies in now and then for a
            kiss on the cheek, and leaves a little trail of light behind her. When the eclipse falls and everything else turns to
            ash and blood, she doesn&rsquo;t change at all. She stays exactly as bright, and her light pushes the dark back from
            around him.
          </p>
{trial === "first" ? (
          <p className="max-w-3xl text-sm leading-relaxed opacity-70">
            Drawn from her: the soft round face and full cheeks, wispy see-through curtain bangs with loose strands over
            her brows, the shaggy layers that flick out at the ends in her real colours (honey, bright red, burgundy,
            dark), a little blush, freckles on the versions that wear them, full red lips, the little chain over her nose, the gem on her tooth when she grins, and the black
            butterfly she wears in so many photos. Each version is one of her real looks.
          </p>
          ) : (
            <p className="max-w-3xl text-sm leading-relaxed opacity-70">
              Her portrait is now placed by hand, pixel by pixel: the centre-parted curtain bangs, wide-set dark eyes under heavy lids, straight low brows, a
              tiny nose, very full lips, crescent eyes when she grins and the gem on her tooth. Rose Ember keeps the long burgundy hair from the first trial, the
              one part that was right. Same wings, same light.
            </p>
          )}
        </header>

        {/* live demo */}
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-2xl" style={{ fontFamily: "var(--font-cinzel)" }}>
              With him on the road
            </h2>
            <div className="flex flex-wrap gap-2 text-xs" style={{ fontFamily: "var(--font-silkscreen)" }}>
              {(["gilded", "ashen"] as Realm[]).map((r) => (
                <button
                  key={r}
                  onClick={() => pickRealm(r)}
                  className="rounded-sm border-2 px-3 py-1.5"
                  style={{ borderColor: realm === r ? "#f472b6" : "#ffffff30", color: realm === r ? "#f9a8d4" : "#f4ecd8" }}
                >
                  {r === "gilded" ? "☀ Gilded" : "🩸 Ashen"}
                </button>
              ))}
            </div>
          </div>
          <div className="overflow-hidden rounded-sm border-2" style={{ borderColor: realm === "gilded" ? "#b8892b" : "#5a0f0f" }}>
            <Demo version={v} realm={realm} reduced={reduced} />
          </div>
          <div className="flex flex-wrap gap-2 text-xs" style={{ fontFamily: "var(--font-silkscreen)" }}>
            {versions.map((f, i) => (
              <button
                key={f.id}
                onClick={() => setSel(i)}
                className="rounded-sm border-2 px-3 py-1.5"
                style={{ borderColor: sel === i ? "#f472b6" : "#ffffff30", color: sel === i ? "#f9a8d4" : "#f4ecd8", background: sel === i ? "#f472b61a" : "transparent" }}
              >
                {f.name}
              </button>
            ))}
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            <DialoguePreview v={v} realm="gilded" reduced={reduced} />
            {gate.ok ? <DialoguePreview v={v} realm="ashen" reduced={reduced} /> : <div className="flex items-center justify-center rounded-sm border-2 border-[#5a0f0f] bg-[#0d0b0a] p-3 text-sm text-[#e8dcc4]/70">Ashen preview hidden until you choose the Ashen Realm above.</div>}
          </div>
        </section>

        {/* versions */}
        <section className="space-y-4">
          <h2 className="text-2xl" style={{ fontFamily: "var(--font-cinzel)" }}>
            Five versions, pick the one that is her
          </h2>
          <div className="grid gap-5 lg:grid-cols-2">
            {versions.map((f, i) => (
              <article
                key={f.id}
                className="space-y-4 rounded-md border-2 p-4"
                style={{ borderColor: sel === i ? "#f472b6" : "#ffffff20", background: "#1b1526", boxShadow: sel === i ? `0 0 30px rgba(${f.glow},.25)` : "none" }}
              >
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="text-2xl" style={{ fontFamily: "var(--font-cinzel)", color: "#fbf6ea" }}>
                    {f.name}
                  </h3>
                  <button className="text-xs underline-offset-4 hover:underline" style={{ fontFamily: "var(--font-silkscreen)", color: "#f9a8d4" }} onClick={() => setSel(i)}>
                    Try on the road ↑
                  </button>
                </div>
                <p className="italic opacity-90">{f.tagline}</p>
                <div className="flex flex-wrap items-end gap-3">
                  <Portrait v={f} realm="gilded" reduced={reduced} />
                  <div className="flex flex-col gap-2">
                    <Sprite v={f} realm="gilded" reduced={reduced} />
                    <Sprite v={f} realm="ashen" reduced={reduced} />
                  </div>
                </div>
                <p className="text-sm leading-relaxed opacity-75">{f.from}</p>
                <div className="flex gap-1">
                  {[f.pal.h, f.pal.r, f.pal.c, f.pal.w, f.pal.l, ...f.wing].map((c, k) => (
                    <span key={k} className="h-4 w-4 rounded-sm border border-white/20" style={{ background: c }} />
                  ))}
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="space-y-2 text-sm leading-relaxed opacity-80">
          <h2 className="text-2xl opacity-100" style={{ fontFamily: "var(--font-cinzel)" }}>
            How she&rsquo;ll work in the game
          </h2>
          <ul className="list-disc space-y-1 pl-5">
            <li>She is with him on every map, from the first step to the campfire at the end of the road.</li>
            <li>She speaks up now and then (and you can talk to her) with the lines above, which can be changed later.</li>
            <li>She is never hurt and never bloodied. In the Ashen Realm she is the only bright thing left, and the dark parts around her.</li>
            <li>With reduced motion on, she stays still beside him, with no trail or flapping.</li>
          </ul>
        </section>
      </div>
      {gate.modal}
    </main>
  );
}
