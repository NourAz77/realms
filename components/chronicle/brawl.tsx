"use client";

/**
 * Bracket Brawl: three timed duels (quarterfinal, semifinal, final).
 * Strike when the cursor is inside the zone; miss, or wait too long, and the
 * opponent strikes you. In the Ashen realm, losers lose their heads.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { PALETTES, UI, type Palette, type Realm } from "@/lib/chronicle/palette";
import { HERALD, HERALD_GORE, HERO_GORE, PLAIN_DOWN, stamp, type Grid } from "@/lib/chronicle/sprites";
import { px, rng, shadow } from "@/lib/chronicle/draw";
import { heroFrame, shiftEyes } from "@/lib/chronicle/game/render";
import { sfx } from "@/lib/chronicle/game/sfx";

const VW = 192;
const VH = 108;
const FLOOR = 92;
const HERO_X = 60;
const OPP_X = 132;

const ROUNDS = ["Quarterfinal", "Semifinal", "Final"] as const;
const OPP_HP = [3, 3, 4];
const ZONE_W = [0.26, 0.18, 0.13];
const SPEED = [0.75, 1.05, 1.4];
const WINDUP = [3.6, 3.0, 2.4];

interface Opponent {
  name: string;
  grid: Grid;
  pal: Partial<Palette>;
  headRows: number;
}

const OPPONENTS: Record<Realm, Opponent[]> = {
  gilded: [
    { name: "Iron Duelist", grid: HERALD, pal: { v: "#5b5f7a", V: "#3d4058", p: "#e0b54a" }, headRows: 15 },
    { name: "Rose Lancer", grid: PLAIN_DOWN, pal: { c: "#be185d", C: "#8a1043", h: "#e0b54a", H: "#b8892b", i: "#f6ecd2" }, headRows: 14 },
    { name: "The Undefeated", grid: HERALD, pal: { v: "#2a1f3d", V: "#140f20", m: "#e6d08a", M: "#b8892b", p: "#6d28d9" }, headRows: 15 },
  ],
  ashen: [
    { name: "The Flayed Duelist", grid: stamp(HERALD, HERALD_GORE.slice(0, 20)), pal: { q: "#a83a3a", Q: "#7a2020" }, headRows: 15 },
    { name: "The Butcher of Gate Six", grid: stamp(PLAIN_DOWN, HERO_GORE), pal: { c: "#2a1a12", C: "#160e09", s: "#8a8f8a", S: "#5c615e", a: "#4a1214", A: "#2a0a0b" }, headRows: 14 },
    { name: "The Thing That Wins", grid: stamp(HERALD, HERALD_GORE), pal: { m: "#1a1614", M: "#0d0a08", q: "#5c615e", Q: "#3a3e3c" }, headRows: 15 },
  ],
};

type Phase = "intro" | "fight" | "ko" | "dead" | "champion";

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  c: string;
  life: number;
  blood: boolean;
  /** where on the floor this drop lands */
  gy?: number;
}

interface Body {
  flashUntil: number;
  lungeUntil: number;
  /** set when this fighter goes down */
  koAt: number | null;
}

const spriteCache = new Map<string, HTMLCanvasElement>();
function spriteCanvas(grid: Grid, pal: Palette, key: string) {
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

const WHITE: Palette = new Proxy({} as Palette, { get: () => "#ffffff" });

export interface BrawlProps {
  realm: Realm;
  hood: boolean;
  reduced: boolean;
  prizeName?: string;
  onExit: (result: "won" | "lost" | "quit") => void;
}

export function Brawl({ realm, hood, reduced, prizeName, onExit }: BrawlProps) {
  const ashen = realm === "ashen";
  const ui = UI[realm];
  const pal = PALETTES[realm];
  const opponents = OPPONENTS[realm];

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cursorRef = useRef<HTMLDivElement>(null);
  const zoneRef = useRef<HTMLDivElement>(null);
  const windupRef = useRef<HTMLDivElement>(null);

  const [round, setRound] = useState(0);
  const [phase, setPhase] = useState<Phase>("intro");
  const [hp, setHp] = useState(3);
  const [ohp, setOhp] = useState(OPP_HP[0]);

  // mutable game state for the loop
  const g = useRef({
    round: 0,
    phase: "intro" as Phase,
    phaseAt: 0,
    hp: 3,
    ohp: OPP_HP[0],
    cursor: 0,
    zone: 0.5,
    windup: 0,
    lastStrike: -1,
    hero: { flashUntil: 0, lungeUntil: 0, koAt: null } as Body,
    opp: { flashUntil: 0, lungeUntil: 0, koAt: null } as Body,
    shakeUntil: 0,
    particles: [] as Particle[],
    decals: [] as Array<{ x: number; y: number; c: string }>,
    now: 0,
  });

  const setPhaseBoth = useCallback((p: Phase) => {
    g.current.phase = p;
    g.current.phaseAt = g.current.now;
    setPhase(p);
  }, []);

  const burst = useCallback(
    (x: number, y: number, dir: number, n: number, blood: boolean) => {
      const s = g.current;
      const count = reduced ? Math.ceil(n / 3) : n;
      for (let i = 0; i < count; i++) {
        s.particles.push({
          x,
          y,
          vx: dir * (20 + Math.random() * 70) + (Math.random() - 0.5) * 30,
          vy: -30 - Math.random() * 90,
          c: blood ? (Math.random() < 0.6 ? pal.R : Math.random() < 0.5 ? pal.z : pal.G) : Math.random() < 0.5 ? pal.t : "#a78bfa",
          life: 1.2 + Math.random(),
          blood,
        });
      }
    },
    [pal, reduced]
  );

  const startRound = useCallback(
    (r: number) => {
      const s = g.current;
      s.round = r;
      s.hp = 3;
      s.ohp = OPP_HP[r];
      s.windup = 0;
      s.zone = 0.25 + Math.random() * 0.5;
      s.hero = { flashUntil: 0, lungeUntil: 0, koAt: null };
      s.opp = { flashUntil: 0, lungeUntil: 0, koAt: null };
      setRound(r);
      setHp(3);
      setOhp(OPP_HP[r]);
      setPhaseBoth("intro");
    },
    [setPhaseBoth]
  );

  const hurtHero = useCallback(() => {
    const s = g.current;
    s.hp -= 1;
    setHp(s.hp);
    s.opp.lungeUntil = s.now + 0.18;
    s.hero.flashUntil = s.now + 0.15;
    if (!reduced) s.shakeUntil = s.now + 0.2;
    burst(HERO_X + 4, FLOOR - 20, -1, ashen ? 22 : 8, ashen);
    sfx("hurt");
    if (s.hp <= 0) {
      s.hero.koAt = s.now;
      if (ashen) burst(HERO_X, FLOOR - 30, -1, 60, true);
      sfx("death");
      setPhaseBoth("dead");
    }
  }, [ashen, burst, reduced, setPhaseBoth]);

  const strike = useCallback(() => {
    const s = g.current;
    if (s.phase !== "fight" || s.now - s.lastStrike < 0.28) return;
    s.lastStrike = s.now;
    const inZone = Math.abs(s.cursor - s.zone) <= ZONE_W[s.round] / 2;
    if (!inZone) {
      hurtHero();
      return;
    }
    s.ohp -= 1;
    setOhp(s.ohp);
    s.hero.lungeUntil = s.now + 0.18;
    s.opp.flashUntil = s.now + 0.15;
    s.zone = 0.2 + Math.random() * 0.6;
    s.windup = Math.max(0, s.windup - 0.8);
    burst(OPP_X - 4, FLOOR - 20, 1, ashen ? 26 : 10, ashen);
    sfx("hit");
    if (s.ohp <= 0) {
      s.opp.koAt = s.now;
      if (ashen) burst(OPP_X, FLOOR - 30, 1, 70, true);
      sfx("ko");
      setPhaseBoth("ko");
    }
  }, [ashen, burst, hurtHero, setPhaseBoth]);

  // input
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const s = g.current;
      if (e.key === "Escape") {
        e.preventDefault();
        onExit("quit");
        return;
      }
      if ([" ", "Enter", "e", "E"].includes(e.key)) {
        e.preventDefault();
        if (s.phase === "fight") strike();
        else if (s.phase === "champion" && s.now - s.phaseAt > 0.8) onExit("won");
        else if (s.phase === "dead" && s.now - s.phaseAt > 1.6) startRound(s.round);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onExit, startRound, strike]);

  // loop
  useEffect(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    let raf = 0;
    let last = performance.now();
    const floorNoise = (() => {
      const r = rng(5);
      return Array.from({ length: 260 }, () => [Math.floor(r() * VW), 40 + Math.floor(r() * (VH - 40)), r()]);
    })();

    const drawFighter = (grid: Grid, p: Palette, key: string, x: number, body: Body, isHero: boolean, headRows: number) => {
      const s = g.current;
      const flash = s.now < body.flashUntil;
      const lunge = s.now < body.lungeUntil ? (isHero ? 8 : -8) : 0;
      const img = spriteCanvas(grid, flash ? WHITE : p, flash ? `${key}-w` : key);
      const left = Math.round(x - 12 + lunge);
      const top = FLOOR - 32;
      if (body.koAt === null) {
        shadow(ctx, x + lunge, FLOOR - 2, 16);
        ctx.drawImage(img, left, top);
        return;
      }
      const t = s.now - body.koAt;
      const fallDir = isHero ? -1 : 1;
      const angle = Math.min(1, Math.max(0, (t - (ashen ? 0.25 : 0)) / 0.5)) * (Math.PI / 2) * fallDir;
      if (ashen) {
        // body without the head topples; the head flies
        ctx.save();
        ctx.translate(x, FLOOR - 2);
        ctx.rotate(angle);
        ctx.drawImage(img, 0, headRows, 24, 32 - headRows, -12, -(32 - headRows), 24, 32 - headRows);
        ctx.restore();
        const hx = x + fallDir * (40 * Math.min(t, 0.9));
        const hy = Math.min(FLOOR - 8, top + headRows / 2 - 70 * t + 160 * t * t);
        ctx.save();
        ctx.translate(hx, hy);
        ctx.rotate(t * 9 * fallDir * (hy >= FLOOR - 8 ? 0 : 1));
        ctx.drawImage(img, 0, 0, 24, headRows, -12, -headRows / 2, 24, headRows);
        ctx.restore();
        // the neck fountains for a while
        if (t < 1.6 && Math.random() < 0.9) {
          const nx = x + Math.sin(angle) * (32 - headRows - 2);
          const ny = FLOOR - 2 - Math.cos(angle) * (32 - headRows - 2);
          s.particles.push({ x: nx, y: ny, vx: fallDir * (10 + Math.random() * 30), vy: -60 - Math.random() * 60, c: Math.random() < 0.7 ? pal.R : pal.z, life: 1.4, blood: true });
        }
      } else {
        ctx.save();
        ctx.translate(x, FLOOR - 2);
        ctx.rotate(angle);
        ctx.drawImage(img, -12, -30);
        ctx.restore();
        if (t < 1.2 && Math.random() < 0.3) {
          s.particles.push({ x: x + (Math.random() - 0.5) * 30, y: FLOOR - 10, vx: 0, vy: -20, c: Math.random() < 0.5 ? pal.t : "#a78bfa", life: 0.8, blood: false });
        }
      }
    };

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const s = g.current;
      s.now += dt;

      // phase timers
      if (s.phase === "intro" && s.now - s.phaseAt > 1.4) setPhaseBoth("fight");
      if (s.phase === "ko" && s.now - s.phaseAt > 2.2) {
        if (s.round < ROUNDS.length - 1) startRound(s.round + 1);
        else {
          sfx("champion");
          setPhaseBoth("champion");
        }
      }
      if (s.phase === "fight") {
        const sp = SPEED[s.round];
        const tri = (s.now * sp) % 2;
        s.cursor = tri < 1 ? tri : 2 - tri;
        s.windup += dt;
        if (s.windup >= WINDUP[s.round]) {
          s.windup = 0;
          hurtHero();
        }
      }

      // DOM bars
      if (cursorRef.current) cursorRef.current.style.left = `${s.cursor * 100}%`;
      if (zoneRef.current) {
        zoneRef.current.style.left = `${(s.zone - ZONE_W[s.round] / 2) * 100}%`;
        zoneRef.current.style.width = `${ZONE_W[s.round] * 100}%`;
      }
      if (windupRef.current) windupRef.current.style.width = `${(s.phase === "fight" ? s.windup / WINDUP[s.round] : 0) * 100}%`;

      // particles
      for (const p of s.particles) {
        p.vy += 260 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;
        if (p.blood) {
          p.gy ??= FLOOR - 6 + Math.random() * 12;
          if (p.y >= p.gy && p.vy > 0) {
            s.decals.push({ x: Math.round(p.x), y: Math.round(p.gy), c: p.c });
            p.life = 0;
          }
        }
      }
      s.particles = s.particles.filter((p) => p.life > 0 && p.x > -10 && p.x < VW + 10);
      if (s.decals.length > 1600) s.decals.splice(0, s.decals.length - 1600);

      // draw
      ctx.save();
      if (s.now < s.shakeUntil) ctx.translate(Math.round((Math.random() - 0.5) * 4), Math.round((Math.random() - 0.5) * 3));
      // wall + crowd
      px(ctx, -4, -4, pal.j, VW + 8, 48);
      for (let x = 0; x < VW; x += 8) px(ctx, x, 36, pal.g, 7, 4);
      const cheer = s.phase === "ko" || s.phase === "champion";
      const r = rng(3);
      for (let row = 0; row < 3; row++) {
        for (let i = 0; i < 26; i++) {
          const cx = i * 8 + (row % 2) * 4 + 2;
          const jump = cheer && Math.floor(s.now * 8 + i + row) % 2 ? 2 : 0;
          const cy = 10 + row * 9 - jump;
          const shirt = ashen ? "#1a1411" : [pal.c, pal.p, pal.f, pal.t, "#a78bfa"][Math.floor(r() * 5)];
          px(ctx, cx, cy + 3, shirt, 5, 4);
          px(ctx, cx + 1, cy, ashen ? "#0d0a08" : r() < 0.5 ? pal.s : pal.q, 3, 3);
          if (ashen) px(ctx, cx + 1 + (i % 2), cy + 1, pal.x);
        }
      }
      // floor
      px(ctx, -4, 40, pal.d, VW + 8, VH - 36);
      for (const [x, y, v] of floorNoise) px(ctx, x, y, v < 0.5 ? pal.D : pal.l);
      for (const d of s.decals) px(ctx, d.x, d.y, d.c);

      const op = opponents[s.round];
      const oppPal = { ...pal, ...op.pal } as Palette;
      drawFighter(heroFrame(realm, hood, "right", 0), pal, `hero-${realm}-${hood}`, HERO_X, s.hero, true, 14);
      drawFighter(shiftEyes(op.grid, -1), oppPal, `opp-${realm}-${s.round}`, OPP_X, s.opp, false, op.headRows);

      for (const p of s.particles) px(ctx, p.x, p.y, p.c);
      ctx.restore();

      if (ashen) {
        const vg = ctx.createRadialGradient(VW / 2, VH / 2, 30, VW / 2, VH / 2, 120);
        vg.addColorStop(0, "rgba(0,0,0,0)");
        vg.addColorStop(1, "rgba(40,0,0,0.6)");
        ctx.fillStyle = vg;
        ctx.fillRect(0, 0, VW, VH);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [ashen, hood, hurtHero, opponents, pal, realm, setPhaseBoth, startRound]);

  const heart = (on: boolean, key: number) => (
    <span key={key} style={{ color: on ? (ashen ? "#c42020" : "#be185d") : "#00000040" }}>
      ♥
    </span>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3" style={{ background: ashen ? "rgba(5,4,4,.92)" : "rgba(42,31,61,.75)" }}>
      <div className="w-full max-w-3xl overflow-hidden rounded-sm border-2" style={{ background: ui.panel, borderColor: ui.border, color: ui.text, fontFamily: "var(--font-pixel)" }}>
        {/* bracket */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 px-3 py-2 text-xs" style={{ borderColor: ui.border }}>
          <span style={{ fontFamily: "var(--font-silkscreen)", color: ui.accent }}>Bracket Brawl</span>
          <ol className="flex flex-wrap items-center gap-1.5">
            {ROUNDS.map((name, i) => {
              const done = i < round || (i === round && (phase === "ko" || phase === "champion"));
              const live = i === round && !done;
              return (
                <li
                  key={name}
                  className="rounded-sm border px-2 py-0.5"
                  style={{
                    borderColor: live ? ui.accent : `${ui.text}30`,
                    opacity: i > round ? 0.5 : 1,
                    background: done ? `${ui.accent}22` : "transparent",
                  }}
                >
                  {name}: You vs {i <= round ? opponents[i].name : "?"} {done ? "✓" : ""}
                </li>
              );
            })}
          </ol>
          <span className="animate-pulse rounded-sm px-1.5 py-0.5 text-[10px]" style={{ background: ui.accent, color: ashen ? "#0d0b0a" : "#fbf6ea", fontFamily: "var(--font-silkscreen)" }}>
            Live
          </span>
        </div>

        {/* arena */}
        <div className="relative">
          <canvas ref={canvasRef} width={VW} height={VH} className="block w-full" style={{ imageRendering: "pixelated", aspectRatio: `${VW} / ${VH}` }} onPointerDown={strike} aria-label="Duel" />
          <div className="pointer-events-none absolute inset-x-3 top-2 flex justify-between text-sm">
            <span className="rounded-sm px-1.5" style={{ background: `${ui.panel}cc` }}>You {[0, 1, 2].map((i) => heart(i < hp, i))}</span>
            <span className="rounded-sm px-1.5" style={{ background: `${ui.panel}cc` }}>
              {opponents[round].name} {Array.from({ length: OPP_HP[round] }, (_, i) => heart(i < ohp, i))}
            </span>
          </div>

          {phase === "intro" && (
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center" style={{ textShadow: ashen ? "0 0 10px #c42020" : "0 2px 0 #fbf6ea" }}>
              <p className="text-xs uppercase tracking-[0.3em]" style={{ fontFamily: "var(--font-silkscreen)" }}>{ROUNDS[round]}</p>
              <p className="text-2xl md:text-4xl" style={{ fontFamily: ashen ? "var(--font-pirata)" : "var(--font-cinzel)" }}>
                vs {opponents[round].name}
              </p>
            </div>
          )}
          {phase === "ko" && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <p className="text-3xl md:text-5xl" style={{ fontFamily: ashen ? "var(--font-pirata)" : "var(--font-cinzel)", color: ashen ? "#c42020" : "#6d28d9", textShadow: ashen ? "0 0 12px #000" : "0 2px 0 #fbf6ea" }}>
                {ashen ? "Slaughtered" : "Victory!"}
              </p>
            </div>
          )}
          {phase === "dead" && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-center" style={{ background: ashen ? "rgba(0,0,0,.72)" : "rgba(251,246,234,.75)" }}>
              <p className="text-3xl md:text-5xl" style={{ fontFamily: ashen ? "var(--font-pirata)" : "var(--font-cinzel)", color: ashen ? "#c42020" : "#2a1f3d" }}>
                {ashen ? "Thy chronicle is ended" : "Defeated!"}
              </p>
              <p className="text-sm opacity-80">{ashen ? "The sand drinks. The crowd howls." : "The crowd still cheers your name."}</p>
              <div className="flex gap-2">
                <button className="rounded-sm border-2 px-3 py-1" style={{ borderColor: ui.border }} onClick={() => startRound(round)}>
                  {ashen ? "Rise again" : "Try again"}
                </button>
                <button className="rounded-sm border px-3 py-1 opacity-80" style={{ borderColor: `${ui.text}40` }} onClick={() => onExit("lost")}>
                  Leave the arena
                </button>
              </div>
            </div>
          )}
          {phase === "champion" && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-4 text-center" style={{ background: ashen ? "rgba(0,0,0,.7)" : "rgba(251,246,234,.8)" }}>
              <p className="text-xs uppercase tracking-[0.3em]" style={{ fontFamily: "var(--font-silkscreen)", color: ui.accent }}>
                Champion of the Arena
              </p>
              <p className="text-2xl md:text-4xl" style={{ fontFamily: ashen ? "var(--font-pirata)" : "var(--font-cinzel)" }}>
                {ashen ? "You alone still stand" : "The bracket is yours!"}
              </p>
              {prizeName && <p className="text-sm">Relic won: {prizeName}</p>}
              <button className="mt-2 rounded-sm border-2 px-3 py-1" style={{ borderColor: ui.border }} onClick={() => onExit("won")}>
                Claim it
              </button>
            </div>
          )}
        </div>

        {/* timing bar */}
        <div className="space-y-2 px-3 py-3">
          <div className="relative h-6 cursor-pointer overflow-hidden rounded-sm border-2" style={{ borderColor: ui.border, background: ashen ? "#0d0b0a" : "#efe6d2" }} onPointerDown={strike}>
            <div ref={zoneRef} className="absolute inset-y-0" style={{ background: ashen ? "#8b1a1a" : "#a78bfa" }} />
            <div ref={cursorRef} className="absolute inset-y-0 w-1 -translate-x-1/2" style={{ background: ashen ? "#e8dcc4" : "#2a1f3d" }} />
          </div>
          <div className="flex items-center gap-2 text-[11px] opacity-80">
            <span className="shrink-0">Enemy strike</span>
            <div className="h-1.5 flex-1 overflow-hidden rounded-sm" style={{ background: `${ui.text}20` }}>
              <div ref={windupRef} className="h-full" style={{ background: ashen ? "#c42020" : "#be185d" }} />
            </div>
          </div>
          <div className="flex items-center justify-between text-xs opacity-70">
            <span>Space / tap when the line is inside the {ashen ? "red" : "violet"} zone.</span>
            <button className="underline" onClick={() => onExit("quit")}>
              Esc · leave
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
