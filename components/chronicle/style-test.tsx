"use client";

import { useEffect, useRef, useState } from "react";
import { drawArena, drawSheetSprite, ROOM_H, ROOM_W, TILE } from "@/lib/chronicle/draw";
import { PALETTES, UI, type Realm } from "@/lib/chronicle/palette";
import { AshenGate } from "./ashen-gate";

const LINES: Record<Realm, { speaker: string; text: string }> = {
  gilded: {
    speaker: "Arena Herald",
    text: "Hail, traveler! Within these walls 282 tournaments were fought by 3,438 champions, and the brackets change the moment a blow lands.",
  },
  ashen: {
    speaker: "Arena Herald (fallen)",
    text: "…282 tournaments. 3,438 came to fight. The sand drank every one of them. Will you be next?",
  },
};

type FontChoice = "pixel" | "serif";
const FONT: FontChoice = "pixel"; // decided: option A

function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const m = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(m.matches);
    const on = () => setReduced(m.matches);
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, []);
  return reduced;
}

function Scene({ realm, reduced, hood }: { realm: Realm; reduced: boolean; hood: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (!ctx) return;
    if (reduced) {
      drawArena(ctx, realm, 0, { hood });
      return;
    }
    let raf = 0;
    const loop = (t: number) => {
      drawArena(ctx, realm, t, { hood });
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [realm, reduced, hood]);
  return (
    <canvas
      ref={ref}
      width={ROOM_W * TILE}
      height={ROOM_H * TILE}
      className="block w-full"
      style={{ imageRendering: "pixelated", aspectRatio: `${ROOM_W} / ${ROOM_H}` }}
      aria-label={`${realm === "gilded" ? "Gilded" : "Ashen"} Arena scene`}
    />
  );
}

function SheetSprite({ which, realm, hood }: { which: "hero" | "herald"; realm: Realm; hood: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (ctx) drawSheetSprite(ctx, which, realm, hood);
  }, [which, realm, hood]);
  return (
    <canvas
      ref={ref}
      width={24}
      height={32}
      style={{ imageRendering: "pixelated", width: 144, height: 192 }}
      aria-hidden
    />
  );
}

function Typewriter({ text, reduced }: { text: string; reduced: boolean }) {
  const [n, setN] = useState(reduced ? text.length : 0);
  useEffect(() => {
    if (reduced) {
      setN(text.length);
      return;
    }
    setN(0);
    const id = setInterval(() => setN((v) => (v >= text.length ? v : v + 1)), 32);
    return () => clearInterval(id);
  }, [text, reduced]);
  return (
    <>
      <span>{text.slice(0, n)}</span>
      <span className="invisible">{text.slice(n)}</span>
    </>
  );
}

function Dialogue({ realm, font, reduced }: { realm: Realm; font: FontChoice; reduced: boolean }) {
  const ui = UI[realm];
  const line = LINES[realm];
  const body = font === "pixel" ? "var(--font-pixel)" : "var(--font-garamond)";
  const head =
    font === "pixel" ? "var(--font-silkscreen)" : realm === "gilded" ? "var(--font-cinzel)" : "var(--font-pirata)";
  return (
    <div
      className="relative mx-3 -mt-10 mb-3 rounded-sm border-2 p-4 shadow-lg md:mx-6"
      style={{
        background: ui.panel,
        borderColor: ui.border,
        color: ui.text,
        boxShadow: realm === "ashen" ? "0 0 0 2px #050404, 0 8px 24px rgba(120,0,0,.35)" : "0 0 0 2px #2a1f3d22, 0 8px 24px rgba(109,40,217,.15)",
      }}
    >
      <p className="mb-1 text-sm tracking-wide" style={{ fontFamily: head, color: ui.accent }}>
        {line.speaker}
      </p>
      <p className={font === "pixel" ? "text-[15px] leading-6" : "text-lg leading-7"} style={{ fontFamily: body }}>
        <Typewriter key={`${realm}-${font}`} text={line.text} reduced={reduced} />
      </p>
      <span
        className="absolute bottom-2 right-3 text-xs motion-safe:animate-bounce"
        style={{ color: ui.accent }}
        aria-hidden
      >
        ▼
      </span>
    </div>
  );
}

function Hud({ realm, font }: { realm: Realm; font: FontChoice }) {
  const ui = UI[realm];
  const label = font === "pixel" ? "var(--font-silkscreen)" : "var(--font-cinzel)";
  return (
    <div
      className="pointer-events-none absolute left-2 top-2 rounded-sm border px-2 py-1.5 text-[10px] md:left-3 md:top-3 md:text-xs"
      style={{
        background: realm === "gilded" ? "rgba(251,246,234,.88)" : "rgba(10,6,6,.82)",
        borderColor: ui.border,
        color: ui.text,
        fontFamily: label,
      }}
    >
      <div className="flex items-center gap-2">
        <span style={{ color: ui.accent }}>LV 5</span>
        <span>Spellblade Engineer</span>
      </div>
      <div className="mt-1 h-1.5 w-28 overflow-hidden rounded-sm md:w-36" style={{ background: realm === "gilded" ? "#e5dcc6" : "#2a2522" }}>
        <div className="h-full" style={{ width: "68%", background: realm === "gilded" ? "linear-gradient(90deg,#6d28d9,#be185d)" : "linear-gradient(90deg,#5a0f0f,#c42020)" }} />
      </div>
    </div>
  );
}

function TitleCard({ realm, font }: { realm: Realm; font: FontChoice }) {
  const ui = UI[realm];
  const head = font === "pixel" ? "var(--font-silkscreen)" : realm === "gilded" ? "var(--font-cinzel)" : "var(--font-pirata)";
  return (
    <div
      className="pointer-events-none absolute right-2 top-2 text-right md:right-3 md:top-3"
      style={{ fontFamily: head, color: realm === "gilded" ? "#2a1f3d" : "#e8dcc4", textShadow: realm === "gilded" ? "0 1px 0 #fbf6ea" : "0 0 8px #c42020" }}
    >
      <div className="text-[9px] uppercase tracking-[0.3em] opacity-70 md:text-[10px]">Chapter V</div>
      <div className="text-sm md:text-lg">The Arena</div>
    </div>
  );
}

function RealmPanel({ realm, font, reduced, hood }: { realm: Realm; font: FontChoice; reduced: boolean; hood: boolean }) {
  const ui = UI[realm];
  return (
    <section className="overflow-hidden rounded-md border" style={{ background: ui.bg, borderColor: ui.border }}>
      <header className="flex items-baseline justify-between px-4 py-3" style={{ color: ui.text }}>
        <h2 className="text-lg" style={{ fontFamily: realm === "gilded" ? "var(--font-cinzel)" : "var(--font-pirata)" }}>
          {realm === "gilded" ? "☀ The Gilded Realm" : "🩸 The Ashen Realm"}
        </h2>
        <span className="text-xs" style={{ color: ui.muted }}>
          {realm === "gilded" ? "light theme" : "dark theme · full gore"}
        </span>
      </header>
      <div className="relative">
        <Scene realm={realm} reduced={reduced} hood={hood} />
        <Hud realm={realm} font={font} />
        <TitleCard realm={realm} font={font} />
      </div>
      <Dialogue realm={realm} font={font} reduced={reduced} />
    </section>
  );
}

const SWATCH_ROLES: Array<[string, string]> = [
  ["c", "cloak"], ["t", "trim"], ["f", "banner"], ["p", "plume"], ["a", "tunic"],
  ["d", "ground"], ["g", "stone"], ["Y", "flame"], ["z", "blood"], ["x", "eyes"],
];

export function StyleTest() {
  const reduced = useReducedMotion();
  const font = FONT;
  const [hood, setHood] = useState(false);

  return (
    <main className="min-h-screen bg-[#141012] px-4 py-10 text-[#e8dcc4] md:px-8" style={{ fontFamily: "var(--font-garamond)" }}>
      <div className="mx-auto max-w-7xl space-y-10">
        <header className="space-y-3">
          <p className="text-xs uppercase tracking-[0.3em] text-[#a78bfa]" style={{ fontFamily: "var(--font-silkscreen)" }}>
            The Chronicle · Phase 1
          </p>
          <h1 className="text-3xl md:text-4xl" style={{ fontFamily: "var(--font-cinzel)" }}>
            Style test
          </h1>
          <p className="max-w-2xl text-lg text-[#e8dcc4]/75">
            The same sprites drawn once and rendered in both realms. Characters are 24×32, tiles 16×16, drawn at native
            resolution and scaled up with crisp pixels. Dialogue uses the pixel font.
          </p>
          <a href="/fantasy/style-test/fairy" className="inline-block rounded-sm border px-3 py-1.5 text-sm" style={{ borderColor: "#f472b6", color: "#f9a8d4", fontFamily: "var(--font-pixel)" }}>
            ✦ Companion concepts: Safa, the Guardian Light →
          </a>
          <a href="/fantasy/style-test/games" className="ml-2 inline-block rounded-sm border px-3 py-1.5 text-sm" style={{ borderColor: "#a78bfa", color: "#c4b5fd", fontFamily: "var(--font-pixel)" }}>
            ⚔ Trials and bosses →
          </a>
          <a href="/fantasy/style-test/sounds" className="ml-2 inline-block rounded-sm border px-3 py-1.5 text-sm" style={{ borderColor: "#f5c04a", color: "#f5d78a", fontFamily: "var(--font-pixel)" }}>
            ♪ Sound samples →
          </a>
          <a href="/fantasy/style-test/fairy-2" className="ml-2 inline-block rounded-sm border px-3 py-1.5 text-sm" style={{ borderColor: "#ffb3c8", color: "#ffd1dc", fontFamily: "var(--font-pixel)" }}>
            ✦ Safa, hand-drawn →
          </a>
          <div className="flex flex-wrap items-center gap-3 pt-2 text-sm">
            <span className="text-[#e8dcc4]/60">Hero hood:</span>
            {([false, true] as const).map((h) => (
              <button
                key={String(h)}
                onClick={() => setHood(h)}
                className="rounded-sm border px-3 py-1.5 transition-colors"
                style={{
                  borderColor: hood === h ? "#a78bfa" : "#e8dcc433",
                  background: hood === h ? "#6d28d933" : "transparent",
                  fontFamily: "var(--font-pixel)",
                }}
                aria-pressed={hood === h}
              >
                {h ? "Hood up" : "Hood down"}
              </button>
            ))}
          </div>
        </header>

        <div className="grid gap-8 xl:grid-cols-2">
          <RealmPanel realm="gilded" font={font} reduced={reduced} hood={hood} />
          <AshenGate label="The Ashen Realm" minHeight={420}>
            <RealmPanel realm="ashen" font={font} reduced={reduced} hood={hood} />
          </AshenGate>
        </div>

        <section className="space-y-4">
          <h2 className="text-xl" style={{ fontFamily: "var(--font-cinzel)" }}>
            Sprite sheet (24×32, 6× zoom)
          </h2>
          <div className="flex flex-wrap gap-8">
            {(["gilded", "ashen"] as const).map((realm) => {
              const sheet = (
                <div key={realm} className="flex gap-6 rounded-md p-5" style={{ background: UI[realm].bg }}>
                  {(["hero", "herald"] as const).map((w) => (
                    <figure key={w} className="space-y-2 text-center">
                      <SheetSprite which={w} realm={realm} hood={hood} />
                      <figcaption className="text-xs" style={{ color: UI[realm].muted, fontFamily: "var(--font-silkscreen)" }}>
                        {w === "hero" ? "Hero" : "Herald"}
                      </figcaption>
                    </figure>
                  ))}
                </div>
              );
              return realm === "ashen" ? (
                <AshenGate key={realm} label="Ashen sprites" minHeight={232}>
                  {sheet}
                </AshenGate>
              ) : (
                sheet
              );
            })}
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl" style={{ fontFamily: "var(--font-cinzel)" }}>
            Palettes
          </h2>
          {(["gilded", "ashen"] as const).map((realm) => (
            <div key={realm} className="flex flex-wrap items-center gap-2">
              <span className="w-20 text-sm capitalize text-[#e8dcc4]/60">{realm}</span>
              {SWATCH_ROLES.map(([role, name]) => (
                <span key={role} className="flex items-center gap-1.5 rounded-sm bg-black/20 px-2 py-1 text-xs">
                  <span className="inline-block h-4 w-4 rounded-sm border border-white/10" style={{ background: PALETTES[realm][role] }} />
                  {name}
                </span>
              ))}
            </div>
          ))}
        </section>
      </div>
    </main>
  );
}
