"use client";

/**
 * The Sluggard Wraith (Guild Town · the Upkrus refactor). Dodge-and-shoot:
 * the wraith drifts above and drops slow, heavy loads; the hero fires bolts
 * of light up at it. Its life is the page-load time, draining from the real
 * "before" to the real "after". Gilded: a grey, sleepy ghost with a loading
 * ring for a halo. Ashen: a bloated corpse-thing that bursts.
 */

import { useCallback, useRef, useState } from "react";
import { UI } from "@/lib/chronicle/palette";
import { px, shadow } from "@/lib/chronicle/draw";
import { heroFrame, heroPalette } from "@/lib/chronicle/game/render";
import { sfx } from "@/lib/chronicle/game/sfx";
import { Bits, bloodColors, canvasPoint, Cover, Frame, GameCanvas, Hearts, lightColors, Pill, shake, spriteCanvas, useCtx, useKeys, useLoop, vignette, VH, VW, WHITE, type MiniProps } from "./kit";

const HP = 40;
const FLOOR = 102;
const HERO_SPEED = 95;
const FIRE_EVERY = 0.26;

interface Shot {
  x: number;
  y: number;
}
interface Load {
  x: number;
  y: number;
  vx: number;
  vy: number;
  spin: number;
}

export function SluggardWraith({ realm, hood, reduced, feats, onExit }: MiniProps) {
  const ashen = realm === "ashen";
  const ui = UI[realm];
  const from = feats.load?.from ?? null;
  const to = feats.load?.to ?? null;
  const { ref, ctx } = useCtx();
  const [phase, setPhase] = useState<"intro" | "fight" | "won" | "lost">("intro");
  const [hearts, setHearts] = useState(3);
  const [hits, setHits] = useState(0);

  const s = useRef({
    phase: "intro" as "intro" | "fight" | "won" | "lost",
    now: 0,
    t: 0,
    hearts: 3,
    hits: 0,
    hx: VW / 2,
    target: null as number | null,
    keys: new Set<string>(),
    fireIn: 0,
    dropIn: 1.5,
    shots: [] as Shot[],
    loads: [] as Load[],
    wx: VW / 2,
    wy: 28,
    wFlash: 0,
    hurtUntil: 0,
    shakeUntil: 0,
    deadAt: 0,
    bits: new Bits(reduced, FLOOR),
  });

  const start = useCallback(() => {
    const g = s.current;
    Object.assign(g, { phase: "fight", t: 0, hearts: 3, hits: 0, hx: VW / 2, target: null, fireIn: 0, dropIn: 1.5, shots: [], loads: [], deadAt: 0, bits: new Bits(reduced, FLOOR) });
    setHearts(3);
    setHits(0);
    setPhase("fight");
  }, [reduced]);

  useKeys(
    (key, down) => {
      const g = s.current;
      const k = key.length === 1 ? key.toLowerCase() : key;
      if (["arrowleft", "ArrowLeft", "a"].includes(k)) down ? g.keys.add("l") : g.keys.delete("l");
      if (["arrowright", "ArrowRight", "d"].includes(k)) down ? g.keys.add("r") : g.keys.delete("r");
      if (down) g.target = null;
    },
    () => onExit("quit")
  );

  const tier = (h: number) => (h < HP / 3 ? 0 : h < (HP * 2) / 3 ? 1 : 2);

  const drop = () => {
    const g = s.current;
    const k = tier(g.hits);
    const base = 26 + k * 6;
    if (k === 0) {
      g.loads.push({ x: g.wx, y: g.wy + 10, vx: (g.hx - g.wx) * 0.25, vy: base, spin: 0 });
    } else if (k === 1) {
      for (const dx of [-1, 0, 1]) g.loads.push({ x: g.wx, y: g.wy + 10, vx: dx * 22 + (g.hx - g.wx) * 0.15, vy: base, spin: 0 });
    } else {
      const off = g.t * 1.7;
      for (let i = 0; i < 5; i++) {
        const a = off + (i / 5) * Math.PI;
        g.loads.push({ x: g.wx, y: g.wy + 10, vx: Math.cos(a) * 34, vy: base * 0.7 + Math.abs(Math.sin(a)) * 18, spin: 0 });
      }
    }
  };

  useLoop((dt, now) => {
    const g = s.current;
    g.now = now;
    const c = ctx.current;
    if (!c) return;

    if (g.phase === "fight") {
      g.t += dt;
      // hero
      let dir = (g.keys.has("r") ? 1 : 0) - (g.keys.has("l") ? 1 : 0);
      if (g.target !== null && Math.abs(g.target - g.hx) > 2) dir = Math.sign(g.target - g.hx);
      g.hx = Math.max(10, Math.min(VW - 10, g.hx + dir * HERO_SPEED * dt));
      // wraith drifts, slowly
      const k = tier(g.hits);
      g.wx = VW / 2 + Math.sin(g.t * (0.45 + k * 0.15)) * 62;
      g.wy = 28 + Math.sin(g.t * 1.2) * 5;
      // fire
      g.fireIn -= dt;
      if (g.fireIn <= 0) {
        g.shots.push({ x: g.hx, y: FLOOR - 30 });
        g.fireIn = FIRE_EVERY;
      }
      for (const sh of g.shots) sh.y -= 170 * dt;
      g.shots = g.shots.filter((sh) => {
        if (sh.y < -4) return false;
        const hit = ((sh.x - g.wx) / 18) ** 2 + ((sh.y - g.wy) / 14) ** 2 <= 1;
        if (hit) {
          g.hits += 1;
          setHits(g.hits);
          g.wFlash = now + 0.08;
          g.bits.burst(sh.x, sh.y, ashen ? 6 : 4, ashen ? bloodColors(realm) : lightColors, { blood: ashen, float: !ashen, speed: 40, up: 10 });
          sfx("hit");
          if (g.hits >= HP) {
            g.phase = "won";
            g.deadAt = now;
            g.loads = [];
            if (ashen) g.bits.burst(g.wx, g.wy, 160, bloodColors(realm), { blood: true, speed: 120, up: 60, size: 2 });
            else g.bits.burst(g.wx, g.wy, 120, lightColors, { float: true, speed: 90, up: 20 });
            if (!reduced) g.shakeUntil = now + 0.7;
            sfx("ko");
            setTimeout(() => {
              setPhase("won");
              sfx("champion");
            }, 1500);
          }
          return false;
        }
        return true;
      });
      // its loads
      if (g.phase === "fight") {
        g.dropIn -= dt;
        if (g.dropIn <= 0) {
          drop();
          g.dropIn = [1.5, 1.7, 1.5][k];
        }
      }
      for (const l of g.loads) {
        l.x += l.vx * dt;
        l.y += l.vy * dt;
        l.spin += dt * 3;
      }
      g.loads = g.loads.filter((l) => {
        if (l.y > FLOOR + 6 || l.x < -10 || l.x > VW + 10) {
          if (ashen && l.y > FLOOR) g.bits.burst(l.x, FLOOR - 2, 4, ["#6a5a6a", "#9c3a50", "#efe6d2"], { speed: 20, up: 10 });
          return false;
        }
        if (now > g.hurtUntil && Math.abs(l.x - g.hx) < 8 && l.y > FLOOR - 26 && l.y < FLOOR) {
          g.hearts -= 1;
          setHearts(g.hearts);
          g.hurtUntil = now + 1.1;
          if (!reduced) g.shakeUntil = now + 0.25;
          g.bits.burst(g.hx, FLOOR - 16, ashen ? 24 : 8, ashen ? bloodColors(realm) : ["#c9c4d6", "#a78bfa"], { blood: ashen, speed: 50 });
          sfx("hurt");
          if (g.hearts <= 0) {
            g.phase = "lost";
            setPhase("lost");
            sfx("death");
          }
          return false;
        }
        return true;
      });
    }
    // gore rain after it bursts
    if (ashen && g.deadAt && now - g.deadAt < 1.4 && Math.random() < 0.8) g.bits.burst(Math.random() * VW, -2, 3, bloodColors(realm), { blood: true, speed: 10, up: -40 });
    g.bits.update(dt);
    draw(c, now);
  });

  const draw = (c: CanvasRenderingContext2D, now: number) => {
    const g = s.current;
    c.save();
    shake(c, g.shakeUntil, now, 4);
    // the well's depths: damp stone rings, a little light from above
    px(c, -4, -4, ashen ? "#0d0b0a" : "#2a1f3d", VW + 8, VH + 8);
    for (let y = 0; y < FLOOR; y += 7) for (let x = (y / 7) % 2 ? 0 : 6; x < VW; x += 12) px(c, x, y, ashen ? "#151212" : "#3b2d57", 11, 6);
    const lg = c.createRadialGradient(VW / 2, -10, 4, VW / 2, -10, 100);
    lg.addColorStop(0, ashen ? "rgba(139,26,26,0.25)" : "rgba(196,181,253,0.35)");
    lg.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = lg;
    c.fillRect(0, 0, VW, VH);
    px(c, -4, FLOOR, ashen ? "#2a1d17" : "#4a3a6e", VW + 8, 20);
    px(c, -4, FLOOR, ashen ? "#3a2a22" : "#5b4a80", VW + 8, 1);
    g.bits.drawDecals(c);

    // the wraith
    if (!g.deadAt) {
      const flash = now < g.wFlash;
      const x = Math.round(g.wx);
      const y = Math.round(g.wy);
      const body = flash ? "#ffffff" : ashen ? "#6a5a6a" : "#b9b3c8";
      const dark = flash ? "#ffffff" : ashen ? "#3a2a36" : "#8f88a3";
      // a ragged tail
      for (let i = 0; i < 18; i++) {
        const w = 18 - i;
        const sway = reduced ? 0 : Math.sin(now * 2 + i * 0.4) * (i * 0.4);
        px(c, x - w / 2 + sway, y + 8 + i, i % 3 ? body : dark, w, 1);
      }
      for (let r = -12; r <= 12; r++) {
        const w = Math.round(Math.sqrt(144 - r * r) * 1.5);
        px(c, x - w, y + r * 0.8, r > 6 ? dark : body, w * 2, 1);
      }
      // sleepy eyes, a yawning mouth
      px(c, x - 8, y - 2, "#050404", 5, 2);
      px(c, x + 3, y - 2, "#050404", 5, 2);
      if (ashen) {
        px(c, x - 7, y - 2, "#ff2a1a", 1, 1);
        px(c, x + 6, y - 2, "#ff2a1a", 1, 1);
      }
      const yawn = reduced ? 3 : 2 + Math.round((Math.sin(now * 0.8) + 1) * 2);
      px(c, x - 3, y + 4, "#050404", 6, yawn);
      if (ashen) {
        // bloated: bruises, maggots, entrails hanging down
        px(c, x - 14, y - 4, "#3a1416", 4, 3);
        px(c, x + 9, y + 2, "#3a1416", 5, 3);
        for (let k = 0; k < 6; k++) px(c, x - 10 + k * 4, y - 6 + ((k * 3) % 7), "#efe6d2");
        for (let k = 0; k < 3; k++) {
          const len = 10 + k * 4 + (reduced ? 0 : Math.round(Math.sin(now * 2 + k) * 2));
          for (let j = 0; j < len; j++) px(c, x - 6 + k * 6 + Math.round(Math.sin(j / 2 + k) * 1.5), y + 10 + j, j % 4 ? "#9c3a50" : "#5e1a24");
        }
      } else {
        // the loading ring, turning slowly
        for (let k = 0; k < 8; k++) {
          const a = (reduced ? 0 : now * 2.4) + (k * Math.PI) / 4;
          px(c, x + Math.cos(a) * 10, y - 18 + Math.sin(a) * 3, k === 0 ? "#6d28d9" : "#c4b5fd", 2, 2);
        }
      }
    }

    // its loads
    for (const l of g.loads) {
      const x = Math.round(l.x);
      const y = Math.round(l.y);
      if (ashen) {
        px(c, x - 3, y - 3, "#050404", 7, 7);
        px(c, x - 2, y - 2, "#6a5a6a", 5, 5);
        px(c, x - 1, y - 1, "#9c3a50", 2, 2);
        px(c, x + 1, y, "#efe6d2", 1, 1);
      } else {
        // an hourglass
        px(c, x - 3, y - 4, "#2a1f3d", 7, 1);
        px(c, x - 3, y + 4, "#2a1f3d", 7, 1);
        px(c, x - 2, y - 3, "#e0b54a", 5, 2);
        px(c, x - 1, y - 1, "#e0b54a", 3, 1);
        px(c, x, y, "#e0b54a", 1, 1);
        px(c, x - 1, y + 1, "#c9c4d6", 3, 1);
        px(c, x - 2, y + 2, "#c9c4d6", 5, 2);
      }
    }

    // bolts of light
    for (const sh of g.shots) {
      px(c, sh.x - 1, sh.y, ashen ? "#ffd08a" : "#fff1b8", 2, 5);
      px(c, sh.x - 1, sh.y + 5, ashen ? "#e04a1a" : "#a78bfa", 2, 2);
    }

    // hero (blinking while hurt)
    const blink = now < g.hurtUntil && Math.floor(now * 12) % 2 === 0;
    if (g.phase !== "lost" || blink) {
      const moving = g.phase === "fight" && !reduced;
      const fr = moving ? Math.floor(now * 6) % 2 : 0;
      const img = spriteCanvas(heroFrame(realm, hood, "up", fr), blink ? WHITE : heroPalette(realm), `sw-hero-${realm}-${hood}-${fr}-${blink ? "w" : ""}`);
      shadow(c, g.hx, FLOOR - 1, 16);
      c.drawImage(img, Math.round(g.hx - 12), FLOOR - 32);
    }
    g.bits.draw(c);
    c.restore();
    if (ashen) vignette(c);
  };

  const loadTime = from !== null && to !== null ? from - ((from - to) * hits) / HP : null;
  const lifeFrac = 1 - hits / HP;

  return (
    <Frame
      realm={realm}
      title="Boss · The Sluggard Wraith"
      badge={from !== null && to !== null ? `${from}s → ${to}s` : undefined}
      onQuit={() => onExit("quit")}
      status={
        <>
          <Hearts realm={realm} n={hearts} max={3} />
          <Pill realm={realm}>{loadTime !== null ? `Page load ${loadTime.toFixed(1)}s` : `Strength ${Math.round(lifeFrac * 100)}%`}</Pill>
        </>
      }
      footer={
        <>
          <div className="h-2 overflow-hidden rounded-sm" style={{ background: `${ui.text}20` }} aria-hidden>
            <div className="h-full transition-[width]" style={{ width: `${lifeFrac * 100}%`, background: ashen ? "#c42020" : "#6d28d9" }} />
          </div>
          <p className="text-xs opacity-70">Move with ← → or A/D (or drag on the picture). You fire on your own. Dodge what it drops.</p>
        </>
      }
    >
      <GameCanvas
        canvasRef={ref}
        label="The bottom of the well: the hero below, the wraith above"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          s.current.target = canvasPoint(e).x;
        }}
        onPointerMove={(e) => {
          if (e.buttons) s.current.target = canvasPoint(e).x;
        }}
        onPointerUp={() => (s.current.target = null)}
      />
      {phase === "intro" && (
        <Cover
          realm={realm}
          kicker="Chapter III · Boss"
          title="The Sluggard Wraith"
          lines={[
            ashen ? "It swelled on every slow page anyone ever waited for. Now it waits for you." : "It lives on every slow page load. Everything near it crawls.",
            from !== null && to !== null ? `Its life is the load time: ${from}s. Shoot it down to ${to}s.` : "Shoot it down.",
            "Move left and right; you fire on your own. Dodge the loads it drops.",
          ]}
          primary={{ label: ashen ? "Climb down" : "Fight", run: start }}
          secondary={{ label: "Leave", run: () => onExit("quit") }}
        />
      )}
      {phase === "won" && (
        <Cover
          realm={realm}
          tone="won"
          kicker={ashen ? "It bursts" : "Loaded"}
          title={to !== null ? `Pages load in ~${to}s` : "The wraith is gone"}
          lines={feats.load ? [`In truth: ${feats.load.line}.`] : []}
          primary={{ label: "Take the hourglass", run: () => onExit("won") }}
        />
      )}
      {phase === "lost" && (
        <Cover
          realm={realm}
          tone="lost"
          kicker={ashen ? "It settles on you" : "Timed out"}
          title={ashen ? "Thy chronicle is ended" : "Still loading…"}
          lines={[ashen ? "The well is quiet again. Something chews." : "The wraith yawns. Try again."]}
          primary={{ label: ashen ? "Rise again" : "Reload", run: start }}
          secondary={{ label: "Leave", run: () => onExit("lost") }}
        />
      )}
    </Frame>
  );
}
