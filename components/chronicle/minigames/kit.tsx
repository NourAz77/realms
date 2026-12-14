"use client";

/**
 * Shared pieces for the mini-games and bosses: the frame they sit in, the
 * frame loop, keys, hearts, result screens, sprite caching and a small
 * particle system with blood that lands and stays.
 */

import { useEffect, useRef, type ReactNode } from "react";
import { PALETTES, UI, type Palette, type Realm } from "@/lib/chronicle/palette";
import { px } from "@/lib/chronicle/draw";
import type { Grid } from "@/lib/chronicle/sprites";
import type { Feats } from "@/lib/chronicle/game/feats";
import type { GameData } from "@/lib/chronicle/game/types";

export type GameResult = "won" | "lost" | "quit";

export interface MiniProps {
  realm: Realm;
  hood: boolean;
  reduced: boolean;
  data: GameData;
  feats: Feats;
  onExit: (r: GameResult) => void;
}

export const VW = 192;
export const VH = 108;

/* ------------------------------------------------------------------ */
/* Hooks                                                               */
/* ------------------------------------------------------------------ */

/** requestAnimationFrame loop; `fn` always sees the latest closure. dt is capped. */
export function useLoop(fn: (dt: number, now: number) => void) {
  const ref = useRef(fn);
  ref.current = fn;
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const loop = (t: number) => {
      const dt = Math.min(0.05, (t - last) / 1000);
      last = t;
      ref.current(dt, t / 1000);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);
}

/** keydown / keyup with the latest handler; Escape always quits. */
export function useKeys(handler: (key: string, down: boolean, e: KeyboardEvent) => void, onQuit: () => void) {
  const ref = useRef({ handler, onQuit });
  ref.current = { handler, onQuit };
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        ref.current.onQuit();
        return;
      }
      if ([" ", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) e.preventDefault();
      ref.current.handler(e.key, true, e);
    };
    const up = (e: KeyboardEvent) => ref.current.handler(e.key, false, e);
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, []);
}

/** A 2D context with crisp pixels, once the canvas exists. */
export function useCtx() {
  const ref = useRef<HTMLCanvasElement>(null);
  const ctx = useRef<CanvasRenderingContext2D | null>(null);
  useEffect(() => {
    const c = ref.current?.getContext("2d") ?? null;
    if (c) c.imageSmoothingEnabled = false;
    ctx.current = c;
  }, []);
  return { ref, ctx };
}

/* ------------------------------------------------------------------ */
/* Sprites                                                             */
/* ------------------------------------------------------------------ */

const spriteCache = new Map<string, HTMLCanvasElement>();

export function spriteCanvas(grid: Grid, pal: Palette, key: string) {
  let c = spriteCache.get(key);
  if (c) return c;
  c = document.createElement("canvas");
  c.width = grid[0].length;
  c.height = grid.length;
  const ctx = c.getContext("2d")!;
  grid.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const col = pal[row[x]];
      if (row[x] !== "." && col) {
        ctx.fillStyle = col;
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });
  spriteCache.set(key, c);
  return c;
}

export const WHITE: Palette = new Proxy({} as Palette, { get: () => "#ffffff" });

/* ------------------------------------------------------------------ */
/* Particles                                                           */
/* ------------------------------------------------------------------ */

export interface Bit {
  x: number;
  y: number;
  vx: number;
  vy: number;
  c: string;
  life: number;
  /** blood lands on the floor and stays */
  blood?: boolean;
  gy?: number;
  size?: number;
  /** no gravity (sparkles, light) */
  float?: boolean;
}

export class Bits {
  list: Bit[] = [];
  decals: Array<{ x: number; y: number; c: string; s: number }> = [];
  constructor(private reduced: boolean, private floor = VH - 8) {}

  burst(x: number, y: number, n: number, colors: string[], o: { dir?: number; speed?: number; up?: number; blood?: boolean; float?: boolean; size?: number; life?: number } = {}) {
    const count = this.reduced ? Math.ceil(n / 3) : n;
    const sp = o.speed ?? 60;
    for (let i = 0; i < count; i++) {
      this.list.push({
        x,
        y,
        vx: (o.dir ?? 0) * (sp * 0.4 + Math.random() * sp) + (Math.random() - 0.5) * sp,
        vy: -(o.up ?? 40) - Math.random() * sp * (o.float ? 0.3 : 1),
        c: colors[Math.floor(Math.random() * colors.length)],
        life: (o.life ?? 1.1) + Math.random() * 0.6,
        blood: o.blood,
        float: o.float,
        size: o.size,
      });
    }
  }

  update(dt: number) {
    for (const p of this.list) {
      if (!p.float) p.vy += 260 * dt;
      else p.vy *= 0.96;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.blood) {
        p.gy ??= this.floor - 4 + Math.random() * 8;
        if (p.y >= p.gy && p.vy > 0) {
          this.decals.push({ x: Math.round(p.x), y: Math.round(p.gy), c: p.c, s: p.size ?? 1 });
          p.life = 0;
        }
      }
    }
    this.list = this.list.filter((p) => p.life > 0 && p.x > -20 && p.x < VW + 20 && p.y < VH + 20);
    if (this.decals.length > 1500) this.decals.splice(0, this.decals.length - 1500);
  }

  drawDecals(ctx: CanvasRenderingContext2D) {
    for (const d of this.decals) px(ctx, d.x, d.y, d.c, d.s, d.s);
  }

  draw(ctx: CanvasRenderingContext2D) {
    for (const p of this.list) {
      ctx.globalAlpha = p.float ? Math.max(0, Math.min(1, p.life)) : 1;
      px(ctx, Math.round(p.x), Math.round(p.y), p.c, p.size ?? 1, p.size ?? 1);
    }
    ctx.globalAlpha = 1;
  }
}

export const bloodColors = (realm: Realm) => {
  const p = PALETTES[realm];
  return [p.R, p.R, p.z, p.B, p.G];
};
export const lightColors = ["#fff1b8", "#f5c04a", "#a78bfa", "#ffffff", "#fbcfe8"];

/** The Ashen vignette, drawn last. */
export function vignette(ctx: CanvasRenderingContext2D, strength = 0.6) {
  const vg = ctx.createRadialGradient(VW / 2, VH / 2, 30, VW / 2, VH / 2, 120);
  vg.addColorStop(0, "rgba(0,0,0,0)");
  vg.addColorStop(1, `rgba(40,0,0,${strength})`);
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, VW, VH);
}

/* ------------------------------------------------------------------ */
/* UI                                                                  */
/* ------------------------------------------------------------------ */

export const titleFont = (realm: Realm) => (realm === "ashen" ? "var(--font-pirata)" : "var(--font-cinzel)");

export function Frame({ realm, title, badge, status, children, footer, onQuit }: { realm: Realm; title: string; badge?: string; status?: ReactNode; children: ReactNode; footer?: ReactNode; onQuit: () => void }) {
  const ui = UI[realm];
  const ashen = realm === "ashen";
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3" style={{ background: ashen ? "rgba(5,4,4,.92)" : "rgba(42,31,61,.75)" }} role="dialog" aria-label={title}>
      <div className="w-full max-w-3xl overflow-hidden rounded-sm border-2" style={{ background: ui.panel, borderColor: ui.border, color: ui.text, fontFamily: "var(--font-pixel)" }}>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 px-3 py-2 text-xs" style={{ borderColor: ui.border }}>
          <span style={{ fontFamily: "var(--font-silkscreen)", color: ui.accent }}>{title}</span>
          <div className="flex flex-wrap items-center gap-2">{status}</div>
          {badge && (
            <span className="rounded-sm px-1.5 py-0.5 text-[10px]" style={{ background: ui.accent, color: ashen ? "#0d0b0a" : "#fbf6ea", fontFamily: "var(--font-silkscreen)" }}>
              {badge}
            </span>
          )}
        </div>
        <div className="relative">{children}</div>
        <div className="space-y-2 px-3 py-3">
          {footer}
          <div className="flex items-center justify-end text-xs opacity-70">
            <button className="underline" onClick={onQuit}>
              Esc · leave
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function Hearts({ realm, n, max }: { realm: Realm; n: number; max: number }) {
  const ashen = realm === "ashen";
  return (
    <span aria-label={`${n} of ${max} hearts`}>
      {Array.from({ length: max }, (_, i) => (
        <span key={i} style={{ color: i < n ? (ashen ? "#c42020" : "#be185d") : "#00000040" }}>
          ♥
        </span>
      ))}
    </span>
  );
}

export function Pill({ realm, children }: { realm: Realm; children: ReactNode }) {
  const ui = UI[realm];
  return (
    <span className="rounded-sm border px-1.5 py-0.5" style={{ borderColor: `${ui.text}30` }}>
      {children}
    </span>
  );
}

/** Full-cover screen for intros, wins and losses. */
export function Cover({
  realm,
  kicker,
  title,
  lines = [],
  primary,
  secondary,
  tone = "neutral",
}: {
  realm: Realm;
  kicker?: string;
  title: string;
  lines?: string[];
  primary?: { label: string; run: () => void };
  secondary?: { label: string; run: () => void };
  tone?: "neutral" | "won" | "lost";
}) {
  const ui = UI[realm];
  const ashen = realm === "ashen";
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    ref.current?.focus();
  }, []);
  return (
    <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 overflow-y-auto p-4 text-center" style={{ background: ashen ? "rgba(0,0,0,.76)" : "rgba(251,246,234,.86)" }}>
      {kicker && (
        <p className="text-xs uppercase tracking-[0.3em]" style={{ fontFamily: "var(--font-silkscreen)", color: ui.accent }}>
          {kicker}
        </p>
      )}
      <p className="text-2xl md:text-4xl" style={{ fontFamily: titleFont(realm), color: tone === "lost" && ashen ? "#c42020" : ui.text }}>
        {title}
      </p>
      {lines.map((l, i) => (
        <p key={i} className="max-w-xl text-sm opacity-90">
          {l}
        </p>
      ))}
      <div className="mt-2 flex gap-2">
        {primary && (
          <button ref={ref} className="rounded-sm border-2 px-3 py-1" style={{ borderColor: ui.border }} onClick={primary.run}>
            {primary.label}
          </button>
        )}
        {secondary && (
          <button className="rounded-sm border px-3 py-1 opacity-80" style={{ borderColor: `${ui.text}40` }} onClick={secondary.run}>
            {secondary.label}
          </button>
        )}
      </div>
    </div>
  );
}

export function GameCanvas({ canvasRef, label, onPointerDown, onPointerMove, onPointerUp }: { canvasRef: React.RefObject<HTMLCanvasElement>; label: string; onPointerDown?: (e: React.PointerEvent<HTMLCanvasElement>) => void; onPointerMove?: (e: React.PointerEvent<HTMLCanvasElement>) => void; onPointerUp?: (e: React.PointerEvent<HTMLCanvasElement>) => void }) {
  return (
    <canvas
      ref={canvasRef}
      width={VW}
      height={VH}
      className="block w-full touch-none"
      style={{ imageRendering: "pixelated", aspectRatio: `${VW} / ${VH}` }}
      aria-label={label}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    />
  );
}

/** Pointer position in canvas pixels. */
export function canvasPoint(e: React.PointerEvent<HTMLCanvasElement>) {
  const r = e.currentTarget.getBoundingClientRect();
  return { x: ((e.clientX - r.left) / r.width) * VW, y: ((e.clientY - r.top) / r.height) * VH };
}

export function shake(ctx: CanvasRenderingContext2D, until: number, now: number, amount = 3) {
  if (now < until) ctx.translate(Math.round((Math.random() - 0.5) * amount), Math.round((Math.random() - 0.5) * amount));
}
