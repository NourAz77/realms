"use client";

/**
 * The Deploy Beast (The Arena · Defendr's CI/CD). The beast's life is the
 * deploy time. A cursor runs along the pipeline; strike when it's inside the
 * stage that lights up (Build → Test → Package → Deploy, in order) and the
 * time drops, from the real manual figure down to the real automated one.
 * Gilded: a clockwork golem that breaks into gears. Ashen: a thing of meat
 * and chains that comes apart in pieces.
 */

import { useCallback, useRef, useState } from "react";
import { PALETTES, UI } from "@/lib/chronicle/palette";
import { px, shadow } from "@/lib/chronicle/draw";
import { heroFrame, heroPalette } from "@/lib/chronicle/game/render";
import { sfx } from "@/lib/chronicle/game/sfx";
import { Bits, bloodColors, Cover, Frame, GameCanvas, Hearts, lightColors, Pill, shake, spriteCanvas, titleFont, useCtx, useKeys, useLoop, vignette, VW, WHITE, type MiniProps } from "./kit";

const STAGES = ["Build", "Test", "Package", "Deploy"];
const HITS = 13;
const FLOOR = 92;
const HERO_X = 44;
const BEAST_X = 138;
// always longer than one full sweep of the cursor plus the stagger, so a perfect player never takes a hit
const WINDUP = [6, 4.8, 4];
const SPEED = [0.42, 0.6, 0.8];
const WINDOW = [0.25, 0.15, 0.1];

interface Chunk {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  vr: number;
  w: number;
  h: number;
  c: string;
  ground: boolean;
}

const mmss = (min: number) => {
  const total = Math.max(0, Math.round(min * 60));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
};

export function DeployBeast({ realm, hood, reduced, feats, onExit }: MiniProps) {
  const ashen = realm === "ashen";
  const ui = UI[realm];
  const pal = PALETTES[realm];
  const from = feats.deploy?.from ?? null;
  const to = feats.deploy?.to ?? null;
  const { ref, ctx } = useCtx();
  const [phase, setPhase] = useState<"intro" | "fight" | "won" | "lost">("intro");
  const [hearts, setHearts] = useState(3);
  const [hits, setHits] = useState(0);
  const [stage, setStage] = useState(0);
  const cursorRef = useRef<HTMLDivElement>(null);
  const windowRef = useRef<HTMLDivElement>(null);
  const windupRef = useRef<HTMLDivElement>(null);

  const s = useRef({
    phase: "intro" as "intro" | "fight" | "won" | "lost",
    now: 0,
    t: 0,
    hearts: 3,
    hits: 0,
    stage: 0,
    cursor: 0,
    win: 0.125,
    windup: 0,
    lastStrike: -1,
    /** after a landed blow the beast staggers and the next stage spins up */
    readyAt: 0,
    heroLunge: 0,
    heroFlash: 0,
    beastFlash: 0,
    beastLunge: 0,
    shakeUntil: 0,
    deadAt: 0,
    chunks: [] as Chunk[],
    bits: new Bits(reduced, FLOOR),
  });

  const tier = (h: number) => (h < HITS / 3 ? 0 : h < (HITS * 2) / 3 ? 1 : 2);

  const placeWindow = useCallback(() => {
    const g = s.current;
    const w = WINDOW[tier(g.hits)];
    const lo = g.stage * 0.25;
    g.win = lo + w / 2 + Math.random() * (0.25 - w);
  }, []);

  const start = useCallback(() => {
    const g = s.current;
    Object.assign(g, { phase: "fight", t: 0, hearts: 3, hits: 0, stage: 0, windup: 0, chunks: [], deadAt: 0, bits: new Bits(reduced, FLOOR) });
    placeWindow();
    setHearts(3);
    setHits(0);
    setStage(0);
    setPhase("fight");
  }, [placeWindow, reduced]);

  const hurtHero = useCallback(() => {
    const g = s.current;
    g.hearts -= 1;
    setHearts(g.hearts);
    g.beastLunge = g.now + 0.25;
    g.heroFlash = g.now + 0.15;
    g.windup = 0;
    if (!reduced) g.shakeUntil = g.now + 0.3;
    g.bits.burst(HERO_X + 4, FLOOR - 20, ashen ? 26 : 8, ashen ? bloodColors(realm) : ["#c9c4d6", "#e0b54a"], { dir: -1, blood: ashen });
    sfx("hurt");
    if (g.hearts <= 0) {
      g.phase = "lost";
      setPhase("lost");
      sfx("death");
    }
  }, [ashen, realm, reduced]);

  const killBeast = useCallback(() => {
    const g = s.current;
    g.deadAt = g.now;
    const parts: Array<[number, number, number, number, string]> = ashen
      ? [
          [-14, -46, 16, 14, "#8b1a1a"],
          [8, -40, 12, 18, "#5e1a24"],
          [-24, -30, 8, 22, "#9c3a50"],
          [18, -28, 8, 22, "#9c3a50"],
          [-6, -30, 14, 16, "#c42020"],
          [-10, -12, 10, 12, "#5e1a24"],
          [6, -12, 10, 12, "#5e1a24"],
          [-2, -54, 10, 8, "#d8cbb0"],
        ]
      : [
          [-14, -46, 16, 14, "#4c1d95"],
          [8, -40, 12, 18, "#6d28d9"],
          [-24, -30, 8, 22, "#7d7194"],
          [18, -28, 8, 22, "#7d7194"],
          [-6, -30, 14, 16, "#e0b54a"],
          [-10, -12, 10, 12, "#4c1d95"],
          [6, -12, 10, 12, "#4c1d95"],
          [-2, -54, 10, 8, "#c9c4d6"],
        ];
    g.chunks = parts.map(([dx, dy, w, h, c]) => ({
      x: BEAST_X + dx,
      y: FLOOR + dy,
      vx: (dx + (Math.random() - 0.3) * 10) * 3,
      vy: -60 - Math.random() * 80,
      r: 0,
      vr: (Math.random() - 0.5) * 12,
      w,
      h,
      c,
      ground: false,
    }));
    if (ashen) g.bits.burst(BEAST_X, FLOOR - 34, 120, bloodColors(realm), { blood: true, speed: 110, up: 90, size: 1 });
    else g.bits.burst(BEAST_X, FLOOR - 34, 90, lightColors, { float: true, speed: 80, up: 40 });
    if (!reduced) g.shakeUntil = g.now + 0.7;
    g.phase = "won";
    sfx("ko");
    setTimeout(() => {
      setPhase("won");
      sfx("champion");
    }, 1600);
  }, [ashen, realm, reduced]);

  const strike = useCallback(() => {
    const g = s.current;
    if (g.phase !== "fight" || g.now - g.lastStrike < 0.25 || g.now < g.readyAt) return;
    g.lastStrike = g.now;
    const w = WINDOW[tier(g.hits)];
    if (Math.abs(g.cursor - g.win) > w / 2) {
      hurtHero();
      return;
    }
    g.hits += 1;
    setHits(g.hits);
    g.heroLunge = g.now + 0.18;
    g.beastFlash = g.now + 0.15;
    g.windup = 0;
    g.bits.burst(BEAST_X - 16, FLOOR - 30, ashen ? 30 : 14, ashen ? bloodColors(realm) : ["#e0b54a", "#c9c4d6", "#a78bfa"], { dir: 1, blood: ashen, speed: 70 });
    sfx("hit");
    if (g.hits >= HITS) {
      killBeast();
      return;
    }
    g.stage = (g.stage + 1) % 4;
    setStage(g.stage);
    g.readyAt = g.now + 0.75;
    placeWindow();
  }, [ashen, hurtHero, killBeast, placeWindow, realm]);

  useKeys(
    (key, down) => {
      if (down && [" ", "Enter", "e", "E"].includes(key)) strike();
    },
    () => onExit("quit")
  );

  useLoop((dt, now) => {
    const g = s.current;
    g.now = now;
    const c = ctx.current;
    if (!c) return;
    if (g.phase === "fight") {
      g.t += dt;
      const k = tier(g.hits);
      const tri = (g.t * SPEED[k]) % 2;
      g.cursor = tri < 1 ? tri : 2 - tri;
      g.windup += dt;
      if (g.windup >= WINDUP[k]) hurtHero();
    }
    if (cursorRef.current) cursorRef.current.style.left = `${g.cursor * 100}%`;
    if (windowRef.current) {
      windowRef.current.style.opacity = now < g.readyAt ? "0.25" : "1";
      const w = WINDOW[tier(g.hits)];
      windowRef.current.style.left = `${(g.win - w / 2) * 100}%`;
      windowRef.current.style.width = `${w * 100}%`;
    }
    if (windupRef.current) windupRef.current.style.width = `${(g.phase === "fight" ? g.windup / WINDUP[tier(g.hits)] : 0) * 100}%`;

    for (const ch of g.chunks) {
      if (ch.ground) continue;
      ch.vy += 300 * dt;
      ch.x += ch.vx * dt;
      ch.y += ch.vy * dt;
      ch.r += ch.vr * dt;
      if (ch.y >= FLOOR - 2) {
        ch.y = FLOOR - 2;
        ch.ground = true;
        if (ashen) g.bits.burst(ch.x, FLOOR - 4, 8, bloodColors(realm), { blood: true, speed: 30, up: 20 });
      }
    }
    // Ashen: the stumps keep pumping for a while
    if (ashen && g.deadAt && now - g.deadAt < 2 && Math.random() < 0.6) g.bits.burst(BEAST_X, FLOOR - 24, 3, bloodColors(realm), { blood: true, speed: 40, up: 110 });
    g.bits.update(dt);
    draw(c, now);
  });

  const drawBeast = (c: CanvasRenderingContext2D, now: number) => {
    const g = s.current;
    const flash = now < g.beastFlash;
    const lunge = now < g.beastLunge ? -16 : 0;
    const breathe = reduced ? 0 : Math.round(Math.sin(now * 2.2));
    const x = BEAST_X + lunge;
    const y = FLOOR - 2;
    const col = (a: string) => (flash ? "#ffffff" : a);
    const o = pal.o;
    const body = ashen ? "#8b1a1a" : "#4c1d95";
    const body2 = ashen ? "#5e1a24" : "#6d28d9";
    const plate = ashen ? "#9c3a50" : "#7d7194";
    shadow(c, x, y, 50);
    // legs
    px(c, x - 16, y - 14, o, 12, 14);
    px(c, x + 4, y - 14, o, 12, 14);
    px(c, x - 15, y - 13, col(body2), 10, 12);
    px(c, x + 5, y - 13, col(body2), 10, 12);
    // torso
    px(c, x - 24, y - 52 + breathe, o, 48, 40);
    px(c, x - 23, y - 51 + breathe, col(body), 46, 38);
    px(c, x - 23, y - 51 + breathe, col(body2), 46, 4);
    for (let i = -20; i <= 16; i += 9) px(c, x + i, y - 46 + breathe, col(plate), 6, 30);
    if (ashen) for (let k = 0; k < 5; k++) px(c, x - 18 + k * 8, y - 40 + breathe, col("#d8cbb0"), 2, 14); // ribs
    // arms, the near one raised when it swings
    const swing = now < g.beastLunge ? -14 : 0;
    px(c, x - 34, y - 46 + breathe + swing, o, 12, 30);
    px(c, x - 33, y - 45 + breathe + swing, col(plate), 10, 28);
    px(c, x - 36, y - 18 + breathe + swing, o, 14, 8);
    px(c, x - 35, y - 17 + breathe + swing, col(ashen ? "#d8cbb0" : "#c9c4d6"), 12, 6);
    px(c, x + 22, y - 46 + breathe, o, 12, 30);
    px(c, x + 23, y - 45 + breathe, col(plate), 10, 28);
    // head
    px(c, x - 10, y - 62 + breathe, o, 20, 14);
    px(c, x - 9, y - 61 + breathe, col(body2), 18, 12);
    px(c, x - 7, y - 57 + breathe, ashen ? "#ff2a1a" : "#f5c04a", 4, 2);
    px(c, x + 3, y - 57 + breathe, ashen ? "#ff2a1a" : "#f5c04a", 4, 2);
    if (ashen) px(c, x - 6, y - 51 + breathe, "#d8cbb0", 12, 2); // teeth
    // the core: a clock in the Gilded Realm, a heart in the Ashen
    const cx = x;
    const cy = y - 32 + breathe;
    if (ashen) {
      const beat = reduced ? 0 : Math.max(0, Math.sin(now * 7)) * 2;
      px(c, cx - 6 - beat / 2, cy - 6 - beat / 2, o, 12 + beat, 12 + beat);
      px(c, cx - 5 - beat / 2, cy - 5 - beat / 2, col("#c42020"), 10 + beat, 10 + beat);
      px(c, cx - 3, cy - 3, col("#e04a4a"), 3, 3);
      for (let k = 0; k < 3; k++) px(c, cx - 14 + k * 10, cy - 14, "#5a5552", 1, 30); // chains through it
    } else {
      for (let a = 0; a < Math.PI * 2; a += 0.2) px(c, cx + Math.cos(a) * 7, cy + Math.sin(a) * 7, "#e0b54a");
      for (let r = 0; r < 6; r++) for (let a = 0; a < Math.PI * 2; a += 0.3) px(c, cx + Math.cos(a) * r, cy + Math.sin(a) * r, col("#fff1b8"));
      // the hands are the deploy time
      const frac = 1 - g.hits / HITS;
      const ang = -Math.PI / 2 + frac * Math.PI * 2 * 0.99;
      for (let r = 0; r < 5; r++) px(c, cx + Math.cos(ang) * r, cy + Math.sin(ang) * r, "#2a1f3d");
      const ang2 = reduced ? 0 : now * 3;
      for (let r = 0; r < 4; r++) px(c, cx + Math.cos(ang2) * r, cy + Math.sin(ang2) * r, "#be185d");
      // a gear on the shoulder
      const gr = reduced ? 0 : now * 2;
      for (let k = 0; k < 8; k++) {
        const a = gr + (k * Math.PI) / 4;
        px(c, x + 18 + Math.cos(a) * 6, y - 52 + breathe + Math.sin(a) * 6, "#b8892b", 2, 2);
      }
    }
  };

  const draw = (c: CanvasRenderingContext2D, now: number) => {
    const g = s.current;
    c.save();
    shake(c, g.shakeUntil, now, 4);
    // the pit: stone walls, braziers, sand
    px(c, -4, -4, ashen ? "#151212" : "#7d7194", VW + 8, 52);
    for (let y = 0; y < 48; y += 8) for (let x = (y / 8) % 2 ? 0 : 8; x < VW; x += 16) px(c, x, y, ashen ? "#1f1b1a" : "#8f84a8", 15, 7);
    for (const bx of [20, 96, 172]) {
      px(c, bx - 3, 26, pal.o, 6, 10);
      const f = reduced ? 0 : Math.floor(now * 10) % 2;
      px(c, bx - 2, 22 - f, ashen ? "#e04a1a" : "#f5c04a", 4, 4 + f);
      px(c, bx - 1, 21 - f, "#fff1b8", 2, 2);
    }
    px(c, -4, 46, ashen ? "#2a1d17" : "#e8d9b5", VW + 8, 80);
    for (let i = 0; i < 160; i++) px(c, (i * 47) % VW, 48 + ((i * 29) % 60), ashen ? (i % 4 ? "#3a2a22" : "#4a0808") : i % 2 ? "#d4c094" : "#f6ecd2");
    g.bits.drawDecals(c);

    // hero
    const hp = heroPalette(realm);
    const heroImg = spriteCanvas(heroFrame(realm, hood, "right", g.phase === "fight" && !reduced ? Math.floor(now * 4) % 2 : 0), now < g.heroFlash ? WHITE : hp, `db-hero-${realm}-${hood}-${now < g.heroFlash ? "w" : Math.floor(now * 4) % 2}`);
    const hl = now < g.heroLunge ? 22 : 0;
    shadow(c, HERO_X + hl, FLOOR - 2, 16);
    c.drawImage(heroImg, Math.round(HERO_X - 12 + hl), FLOOR - 33);
    if (now < g.heroLunge) for (let k = 0; k < 10; k++) px(c, HERO_X + 12 + hl + k, FLOOR - 20 - k, ashen ? "#b8b0a8" : "#ede9fe");

    if (!g.deadAt) drawBeast(c, now);
    for (const ch of g.chunks) {
      c.save();
      c.translate(ch.x, ch.y);
      c.rotate(ch.r);
      px(c, -ch.w / 2 - 1, -ch.h / 2 - 1, pal.o, ch.w + 2, ch.h + 2);
      px(c, -ch.w / 2, -ch.h / 2, ch.c, ch.w, ch.h);
      if (ashen) {
        px(c, -ch.w / 2, -ch.h / 2, "#c42020", ch.w, 2);
        px(c, -ch.w / 2 + 2, ch.h / 2 - 4, "#5e1a24", ch.w - 4, 2);
        if (ch.w >= 10) {
          px(c, -1, -ch.h / 2 - 4, "#d8cbb0", 3, 5); // a bone stub
          px(c, -2, -ch.h / 2 - 5, "#efe6d2", 5, 2);
        }
      }
      c.restore();
    }
    g.bits.draw(c);
    c.restore();
    if (ashen) vignette(c);
  };

  const minutes = from !== null && to !== null ? from - ((from - to) * hits) / HITS : null;
  const lifeFrac = 1 - hits / HITS;

  return (
    <Frame
      realm={realm}
      title="Boss · The Deploy Beast"
      badge={from !== null && to !== null ? `${from} min → ${to} min` : undefined}
      onQuit={() => onExit("quit")}
      status={
        <>
          <Hearts realm={realm} n={hearts} max={3} />
          <Pill realm={realm}>{minutes !== null ? `Deploy time ${mmss(minutes)}` : `Strength ${Math.round(lifeFrac * 100)}%`}</Pill>
        </>
      }
      footer={
        <>
          <div className="h-2 overflow-hidden rounded-sm" style={{ background: `${ui.text}20` }} aria-hidden>
            <div className="h-full transition-[width]" style={{ width: `${lifeFrac * 100}%`, background: ashen ? "#c42020" : "#6d28d9" }} />
          </div>
          <div className="relative h-8 cursor-pointer overflow-hidden rounded-sm border-2" style={{ borderColor: ui.border, background: ashen ? "#0d0b0a" : "#efe6d2" }} onPointerDown={strike} role="button" aria-label="Strike">
            {STAGES.map((name, i) => (
              <div
                key={name}
                className="absolute inset-y-0 flex items-center justify-center border-r text-[10px] uppercase tracking-wider"
                style={{ left: `${i * 25}%`, width: "25%", borderColor: `${ui.text}30`, background: i === stage ? (ashen ? "#3a0a0a" : "#ede9fe") : "transparent", fontFamily: "var(--font-silkscreen)", opacity: i === stage ? 1 : 0.45 }}
              >
                {name}
              </div>
            ))}
            <div ref={windowRef} className="absolute inset-y-1 rounded-sm" style={{ background: ashen ? "#8b1a1acc" : "#a78bfacc" }} />
            <div ref={cursorRef} className="absolute inset-y-0 w-1 -translate-x-1/2" style={{ background: ashen ? "#e8dcc4" : "#2a1f3d" }} />
          </div>
          <div className="flex items-center gap-2 text-[11px] opacity-80">
            <span className="shrink-0">Beast&rsquo;s swing</span>
            <div className="h-1.5 flex-1 overflow-hidden rounded-sm" style={{ background: `${ui.text}20` }}>
              <div ref={windupRef} className="h-full" style={{ background: ashen ? "#c42020" : "#be185d" }} />
            </div>
          </div>
          <p className="text-xs opacity-70">Space / tap when the line is inside the lit window of the {STAGES[stage]} stage.</p>
        </>
      }
    >
      <GameCanvas canvasRef={ref} label="The hero faces the Deploy Beast" onPointerDown={strike} />
      {phase === "intro" && (
        <Cover
          realm={realm}
          kicker="Chapter V · Boss"
          title="The Deploy Beast"
          lines={[
            ashen ? "It was built from every manual step anyone ever forgot. It is hungry." : "A clockwork beast of slow, manual steps.",
            from !== null && to !== null ? `Its life is the deploy time: ${from} minutes. Bring it down to ${to}.` : "Bring it down.",
            "Strike each pipeline stage in turn, Build, Test, Package, Deploy, when the line is inside its lit window. Miss, or wait too long, and it hits back.",
          ]}
          primary={{ label: ashen ? "Open the gate" : "Fight", run: start }}
          secondary={{ label: "Leave", run: () => onExit("quit") }}
        />
      )}
      {phase === "won" && (
        <Cover
          realm={realm}
          tone="won"
          kicker={ashen ? "It comes apart" : "Shipped"}
          title={to !== null ? `Deployed in ~${to} minutes` : "The beast is slain"}
          lines={feats.deploy ? [`In truth: ${feats.deploy.line}.`] : []}
          primary={{ label: "Take its heart", run: () => onExit("won") }}
        />
      )}
      {phase === "lost" && (
        <Cover
          realm={realm}
          tone="lost"
          kicker={ashen ? "It feeds" : "Rolled back"}
          title={ashen ? "Thy chronicle is ended" : "The deploy failed"}
          lines={[ashen ? "It drags you back into the pen." : "Back to manual steps. Catch your breath and try again."]}
          primary={{ label: ashen ? "Rise again" : "Retry the deploy", run: start }}
          secondary={{ label: "Leave", run: () => onExit("lost") }}
        />
      )}
      {phase === "fight" && hits === 0 && s.current.t < 2 && (
        <div className="pointer-events-none absolute inset-x-0 top-3 text-center text-lg" style={{ fontFamily: titleFont(realm), textShadow: ashen ? "0 0 8px #c42020" : "0 1px 0 #fbf6ea" }}>
          Build first
        </div>
      )}
    </Frame>
  );
}
