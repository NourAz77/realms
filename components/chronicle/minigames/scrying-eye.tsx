"use client";

/**
 * The Scrying Eye (Citadel · CIMF check pipeline). Checks ride a belt from the
 * scanners under the crystal. Reject the forged ones (a seal that isn't the
 * treasury's, or digits that don't match the words) and let the true ones
 * pass. In the Ashen Realm the Eye bleeds when a forgery slips by, and a
 * rejected forgery is nailed to the belt with the hand that wrote it.
 */

import { useCallback, useRef, useState } from "react";
import { PALETTES, UI } from "@/lib/chronicle/palette";
import { px } from "@/lib/chronicle/draw";
import { sfx } from "@/lib/chronicle/game/sfx";
import { Bits, bloodColors, Cover, Frame, GameCanvas, Hearts, lightColors, Pill, shake, useCtx, useKeys, useLoop, vignette, VH, VW, type MiniProps } from "./kit";

const DURATION = 45;
const BELT_Y = 70;
const LENS = { x0: 74, x1: 118 };
const CHECK_W = 40;
// seals; stars are always five-pointed
const SHAPES = ["◆", "★", "●", "▲"];
const COLORS = ["#6d28d9", "#b8892b", "#be185d", "#2b3a8b"];
const ONES = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];
const TENS: Record<number, string> = { 0: "", 50: "fifty" };

interface Check {
  id: number;
  x: number;
  shape: number;
  color: number;
  digits: number;
  words: string;
  forged: boolean;
  why?: "seal" | "amount";
  state: "moving" | "rejected" | "passed";
  at: number;
}

const words = (n: number) => `${ONES[Math.floor(n / 100)]} hundred${TENS[n % 100] ? ` ${TENS[n % 100]}` : ""}`;

export function ScryingEye({ realm, reduced, feats, onExit }: MiniProps) {
  const ashen = realm === "ashen";
  const ui = UI[realm];
  const pal = PALETTES[realm];
  const { ref, ctx } = useCtx();
  const [phase, setPhase] = useState<"intro" | "play" | "won" | "lost">("intro");
  const [hearts, setHearts] = useState(3);
  const [stats, setStats] = useState({ caught: 0, passed: 0, time: DURATION });
  const [checks, setChecks] = useState<Check[]>([]);
  const [flash, setFlash] = useState<string | null>(null);
  const els = useRef(new Map<number, HTMLDivElement>());

  const s = useRef({
    phase: "intro" as "intro" | "play" | "won" | "lost",
    t: 0,
    now: 0,
    hearts: 3,
    caught: 0,
    passed: 0,
    spawnIn: 0.4,
    nextId: 1,
    checks: [] as Check[],
    seal: { shape: 0, color: 0 },
    bleedUntil: 0,
    crackUntil: 0,
    shakeUntil: 0,
    nails: [] as Array<{ x: number; at: number }>,
    bits: new Bits(reduced, BELT_Y + 18),
  });

  const sync = useCallback(() => {
    const g = s.current;
    setChecks([...g.checks]);
    setStats({ caught: g.caught, passed: g.passed, time: Math.max(0, Math.ceil(DURATION - g.t)) });
  }, []);

  const start = useCallback(() => {
    const g = s.current;
    Object.assign(g, {
      phase: "play",
      t: 0,
      hearts: 3,
      caught: 0,
      passed: 0,
      spawnIn: 0.4,
      checks: [],
      nails: [],
      seal: { shape: Math.floor(Math.random() * 4), color: Math.floor(Math.random() * 4) },
      bits: new Bits(reduced, BELT_Y + 18),
    });
    setHearts(3);
    setPhase("play");
    sync();
  }, [reduced, sync]);

  const hurt = useCallback(
    (msg: string) => {
      const g = s.current;
      g.hearts -= 1;
      setHearts(g.hearts);
      setFlash(msg);
      if (!reduced) g.shakeUntil = g.now + 0.25;
      if (ashen) g.bleedUntil = g.now + 2.5;
      else g.crackUntil = g.now + 0.6;
      sfx("hurt");
      if (g.hearts <= 0) {
        g.phase = "lost";
        setPhase("lost");
        sfx("death");
      }
    },
    [ashen, reduced]
  );

  const reject = useCallback(
    (c: Check) => {
      const g = s.current;
      if (g.phase !== "play" || c.state !== "moving") return;
      c.state = "rejected";
      c.at = g.now;
      const cx = c.x + CHECK_W / 2;
      if (c.forged) {
        g.caught += 1;
        setFlash(c.why === "seal" ? "Forged seal. Burned." : "The words lied about the amount. Burned.");
        sfx("hit");
        if (ashen) {
          g.nails.push({ x: cx, at: g.now });
          g.bits.burst(cx, BELT_Y - 4, 34, bloodColors(realm), { blood: true, speed: 70, up: 60 });
        } else g.bits.burst(cx, BELT_Y - 6, 26, lightColors, { float: true, speed: 50, up: 30 });
      } else {
        if (ashen) g.bits.burst(cx, BELT_Y - 4, 10, bloodColors(realm), { blood: true });
        hurt("That check was true. The vault loses trust in you.");
      }
      sync();
    },
    [ashen, hurt, realm, sync]
  );

  const rejectInLens = useCallback(() => {
    const g = s.current;
    const inLens = g.checks
      .filter((c) => c.state === "moving" && c.x + CHECK_W / 2 >= LENS.x0 && c.x + CHECK_W / 2 <= LENS.x1)
      .sort((a, b) => b.x - a.x)[0];
    if (inLens) reject(inLens);
  }, [reject]);

  useKeys(
    (key, down) => {
      if (!down) return;
      const g = s.current;
      if ([" ", "Enter", "e", "E", "x", "X"].includes(key)) {
        if (g.phase === "play") rejectInLens();
      }
    },
    () => onExit("quit")
  );

  const spawn = () => {
    const g = s.current;
    const forged = Math.random() < 0.42;
    const digits = 100 + Math.floor(Math.random() * 18) * 50;
    let shape = g.seal.shape;
    let color = g.seal.color;
    let w = words(digits);
    let why: Check["why"];
    if (forged) {
      if (Math.random() < 0.5) {
        why = "seal";
        if (Math.random() < 0.5) shape = (shape + 1 + Math.floor(Math.random() * 3)) % 4;
        else color = (color + 1 + Math.floor(Math.random() * 3)) % 4;
      } else {
        why = "amount";
        const alt = digits % 100 === 0 ? digits + (Math.random() < 0.5 ? 50 : 100) : digits - 50 + (Math.random() < 0.5 ? 0 : 100);
        w = words(Math.min(950, Math.max(100, alt === digits ? digits + 100 : alt)));
      }
    }
    g.checks.push({ id: g.nextId++, x: -CHECK_W - 2, shape, color, digits, words: w, forged, why, state: "moving", at: g.now });
  };

  useLoop((dt, now) => {
    const g = s.current;
    g.now = now;
    const c = ctx.current;
    if (!c) return;

    if (g.phase === "play") {
      g.t += dt;
      const speed = 13 + Math.min(18, g.t * 0.42);
      g.spawnIn -= dt;
      if (g.spawnIn <= 0) {
        spawn();
        g.spawnIn = Math.max(1.35, 3 - g.t * 0.04) + Math.random() * 0.5;
        sync();
      }
      let changed = false;
      for (const ch of g.checks) {
        if (ch.state === "moving") {
          ch.x += speed * dt;
          if (ch.x > VW) {
            ch.state = "passed";
            ch.at = now;
            changed = true;
            if (ch.forged) hurt(ch.why === "seal" ? "A forged seal slipped into the vault." : "A check with a lying amount slipped through.");
            else {
              g.passed += 1;
              if (!ashen) g.bits.burst(VW - 6, BELT_Y - 8, 6, ["#f5c04a", "#fff1b8"], { float: true, speed: 20 });
            }
          }
        }
      }
      const before = g.checks.length;
      g.checks = g.checks.filter((ch) => ch.state === "moving" || now - ch.at < 0.45);
      if (changed || g.checks.length !== before) sync();
      if (Math.ceil(DURATION - g.t) !== Math.ceil(DURATION - g.t + dt)) sync();
      if (g.t >= DURATION && g.phase === "play") {
        g.phase = "won";
        setPhase("won");
        sfx("champion");
        sync();
      }
    }

    // DOM checks follow the belt
    for (const ch of g.checks) {
      const el = els.current.get(ch.id);
      if (!el) continue;
      el.style.left = `${(ch.x / VW) * 100}%`;
      if (ch.state === "rejected") {
        const k = Math.min(1, (now - ch.at) / 0.4);
        el.style.opacity = `${1 - k}`;
        el.style.transform = ashen ? `translateY(${k * 6}px) rotate(${k * 8}deg)` : `scale(${1 - k * 0.4})`;
      }
    }

    g.bits.update(dt);
    draw(c, now);
  });

  const draw = (c: CanvasRenderingContext2D, now: number) => {
    const g = s.current;
    c.save();
    shake(c, g.shakeUntil, now);
    // the vault
    px(c, -4, -4, ashen ? "#0d0b0a" : "#2a1f3d", VW + 8, VH + 8);
    for (let x = 0; x < VW; x += 24) {
      px(c, x + 2, 0, ashen ? "#1a1614" : "#3b2d57", 8, BELT_Y - 8);
      px(c, x + 3, 0, ashen ? "#221d1a" : "#4a3a6e", 2, BELT_Y - 8);
      if (ashen) for (let k = 0; k < 4; k++) px(c, x + 6, 8 + k * 6, "#5a5552", 1, 4); // chains
    }
    px(c, 0, BELT_Y - 10, ashen ? "#151212" : "#1e1630", VW, 2);

    // the crystal / the Eye
    const ex = VW / 2;
    const ey = 20;
    const near = g.checks.find((ch) => ch.state === "moving" && ch.x + CHECK_W / 2 > LENS.x0 - 10);
    if (ashen) {
      for (let a = 0; a < Math.PI * 2; a += 0.07) for (let r = 0; r < 16; r += 1) if (((Math.cos(a) * r) / 16) ** 2 + ((Math.sin(a) * r) / 9) ** 2 <= 1) px(c, ex + Math.cos(a) * r, ey + Math.sin(a) * r * 0.6, r > 13 ? "#5e1a24" : "#d8cbb0");
      for (let k = 0; k < 7; k++) px(c, ex - 13 + k * 4, ey - 2 + ((k * 7) % 5) - 2, "#8b1a1a", 2, 1);
      const look = near ? Math.max(-6, Math.min(6, (near.x + CHECK_W / 2 - ex) / 8)) : Math.sin(now) * 3;
      const blink = !reduced && Math.floor(now * 6) % 40 === 0;
      if (!blink) {
        px(c, ex - 4 + look, ey - 4, "#8b1a1a", 8, 8);
        px(c, ex - 2 + look, ey - 2, "#050404", 4, 4);
        px(c, ex - 2 + look, ey - 3, "#ff2a1a", 1, 1);
      } else px(c, ex - 15, ey - 1, "#5e1a24", 30, 2);
      if (now < g.bleedUntil || g.hearts < 3) {
        const len = Math.min(40, (3 - g.hearts) * 14 + (now < g.bleedUntil ? 8 : 0));
        for (let k = 0; k < len; k++) px(c, ex - 6 + (k % 2), ey + 6 + k, k < 4 ? "#c42020" : "#8b1a1a");
        for (let k = 0; k < len * 0.7; k++) px(c, ex + 7, ey + 6 + k, "#8b1a1a");
      }
    } else {
      const pulse = reduced ? 0 : Math.sin(now * 2) * 1.5;
      const grd = c.createRadialGradient(ex, ey, 2, ex, ey, 28 + pulse * 3);
      grd.addColorStop(0, "rgba(196,181,253,0.55)");
      grd.addColorStop(1, "rgba(196,181,253,0)");
      c.fillStyle = grd;
      c.fillRect(ex - 34, ey - 30, 68, 64);
      // a tall cut crystal: a point above, a longer point below
      for (let r = 0; r < 10; r++) px(c, ex - r, ey - 12 + r, r < 3 ? "#ede9fe" : "#a78bfa", r * 2 + 1, 1);
      for (let r = 0; r < 12; r++) px(c, ex - (10 - Math.round(r * 0.85)), ey - 2 + r, "#6d28d9", (10 - Math.round(r * 0.85)) * 2 + 1, 1);
      px(c, ex - 4, ey - 6, "#ede9fe", 2, 8);
      px(c, ex + 2, ey - 2, "#c4b5fd", 1, 8);
      px(c, ex - 8, ey + 10, "#b8892b", 16, 3);
      if (now < g.crackUntil) for (let k = 0; k < 8; k++) px(c, ex - 4 + k, ey - 6 + ((k * 5) % 9), "#ffffff");
    }

    // the gaze on the lens
    c.globalAlpha = 0.18 + (reduced ? 0 : Math.sin(now * 3) * 0.05);
    c.fillStyle = ashen ? "#c42020" : "#c4b5fd";
    c.beginPath();
    c.moveTo(ex - 3, ey + 8);
    c.lineTo(ex + 3, ey + 8);
    c.lineTo(LENS.x1, BELT_Y + 10);
    c.lineTo(LENS.x0, BELT_Y + 10);
    c.closePath();
    c.fill();
    c.globalAlpha = 1;

    // scanners on the left, the vault door on the right
    for (let i = 0; i < 3; i++) {
      px(c, 2 + i * 7, BELT_Y - 18, pal.o, 6, 8);
      px(c, 3 + i * 7, BELT_Y - 17, ashen ? "#2a2522" : "#c8bfd8", 4, 4);
      px(c, 3 + i * 7, BELT_Y - 12, Math.floor(now * 4 + i) % 2 ? (ashen ? "#c42020" : "#f5c04a") : pal.o, 1, 1);
    }
    px(c, VW - 10, BELT_Y - 26, pal.o, 10, 26);
    px(c, VW - 9, BELT_Y - 25, ashen ? "#353130" : "#b8892b", 8, 24);
    px(c, VW - 6, BELT_Y - 15, pal.o, 3, 3);

    // the belt
    px(c, 0, BELT_Y, pal.o, VW, 12);
    px(c, 0, BELT_Y + 1, ashen ? "#2a2522" : "#7d7194", VW, 9);
    const roll = reduced ? 0 : Math.floor(g.t * 14) % 8;
    for (let x = -8 + roll; x < VW; x += 8) px(c, x, BELT_Y + 3, ashen ? "#1a1614" : "#5b5072", 4, 5);
    px(c, LENS.x0, BELT_Y + 10, ashen ? "#8b1a1a" : "#a78bfa", LENS.x1 - LENS.x0, 2);
    // floor
    px(c, 0, BELT_Y + 12, ashen ? "#1a1411" : "#3b2d57", VW, VH - BELT_Y);
    g.bits.drawDecals(c);

    // Ashen: the nails through the burned forgeries (and the hands)
    if (ashen)
      for (const n of g.nails) {
        const k = Math.min(1, (now - n.at) / 0.12);
        px(c, n.x - 1, BELT_Y - 30 + k * 26, "#b8b0a8", 2, 12);
        if (now - n.at < 3) {
          px(c, n.x - 4, BELT_Y - 2, "#8a8f8a", 7, 4);
          px(c, n.x - 5, BELT_Y - 1, "#8a8f8a", 2, 2);
          px(c, n.x + 2, BELT_Y + 2, "#c42020", 3, 2);
        }
      }
    g.bits.draw(c);
    c.restore();
    if (ashen) vignette(c);
  };

  const ink = ashen ? "#d8cbb0" : "#2a1f3d";
  const paper = ashen ? "#3a2f28" : "#fbf6ea";

  return (
    <Frame
      realm={realm}
      title="The Scrying Eye"
      badge={feats.scan?.scanners ? `${feats.scan.scanners} scanners` : undefined}
      onQuit={() => onExit("quit")}
      status={
        <>
          <Hearts realm={realm} n={hearts} max={3} />
          <Pill realm={realm}>Caught {stats.caught}</Pill>
          <Pill realm={realm}>Passed {stats.passed}</Pill>
          <Pill realm={realm}>⧗ {stats.time}s</Pill>
        </>
      }
      footer={
        <>
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <span>
              The treasury&rsquo;s seal:{" "}
              <b className="text-lg" style={{ color: COLORS[s.current.seal.color] }}>
                {SHAPES[s.current.seal.shape]}
              </b>
            </span>
            <span className="opacity-80">Reject a check if its seal differs, or if its digits don&rsquo;t match its words.</span>
          </div>
          <p className="text-xs opacity-70">Click a check, or press Space while it&rsquo;s under the {ashen ? "Eye's red gaze" : "crystal's light"}.</p>
          <p className="min-h-[1.25rem] text-xs" style={{ color: ui.accent }} aria-live="polite">
            {flash}
          </p>
        </>
      }
    >
      <GameCanvas canvasRef={ref} label="The vault: checks ride a belt under the crystal" />
      <div className="pointer-events-none absolute inset-0">
        {checks.map((ch) => (
          <div
            key={ch.id}
            ref={(el) => {
              if (el) els.current.set(ch.id, el);
              else els.current.delete(ch.id);
            }}
            className="pointer-events-auto absolute cursor-pointer select-none rounded-[2px] border px-1 py-0.5 leading-tight"
            style={{ top: `${((BELT_Y - 21) / VH) * 100}%`, width: `${(CHECK_W / VW) * 100}%`, left: `${(ch.x / VW) * 100}%`, background: paper, borderColor: ashen ? "#5a0f0f" : "#b8892b", color: ink, fontSize: "clamp(8px, 1.5vw, 12px)", boxShadow: ashen ? "inset 0 -3px 0 #4a080888" : "0 1px 0 #00000030" }}
            onPointerDown={(e) => {
              e.stopPropagation();
              reject(ch);
            }}
            role="button"
            aria-label={`Check: ${ch.digits} crowns, written as ${ch.words}. Reject it.`}
          >
            <div className="flex items-center justify-between">
              <b style={{ color: COLORS[ch.color] }}>{SHAPES[ch.shape]}</b>
              <b>{ch.digits}</b>
            </div>
            <div className="truncate opacity-90" style={{ fontSize: "0.85em" }}>
              {ch.words}
            </div>
          </div>
        ))}
      </div>

      {phase === "intro" && (
        <Cover
          realm={realm}
          kicker="Chapter VI · Trial"
          title="The Scrying Eye"
          lines={[
            "Checks ride the belt from the scanners into the vault.",
            "Reject the forgeries: a seal that isn't the treasury's, or digits that don't match the words. Let the true ones pass.",
            `Survive ${DURATION} seconds. Three mistakes and the vault closes on you.`,
          ]}
          primary={{ label: "Begin", run: start }}
          secondary={{ label: "Leave", run: () => onExit("quit") }}
        />
      )}
      {phase === "won" && (
        <Cover
          realm={realm}
          tone="won"
          kicker={ashen ? "The Eye closes, satisfied" : "The vault is safe"}
          title={ashen ? "Not one lie got past you" : "The Eye's Favour is yours"}
          lines={[
            `You burned ${stats.caught} forger${stats.caught === 1 ? "y" : "ies"} and let ${stats.passed} true check${stats.passed === 1 ? "" : "s"} through.`,
            ...(feats.scan
              ? [`In truth: ${feats.scan.scanners} scanners at once${feats.scan.perMinute ? `, up to ${feats.scan.perMinute} checks a minute at peak` : ""}${feats.scan.seconds ? `, ~${feats.scan.seconds} seconds from scan to result` : ""}.`]
              : []),
          ]}
          primary={{ label: "Claim it", run: () => onExit("won") }}
        />
      )}
      {phase === "lost" && (
        <Cover
          realm={realm}
          tone="lost"
          kicker={ashen ? "The Eye weeps" : "The vault closes"}
          title={ashen ? "Thy chronicle is ended" : "Too many slipped through"}
          lines={[ashen ? "Blood runs down the crystal. The forgers laugh in the dark." : "The treasurers will check them by hand tonight."]}
          primary={{ label: ashen ? "Look again" : "Try again", run: start }}
          secondary={{ label: "Leave", run: () => onExit("lost") }}
        />
      )}
    </Frame>
  );
}
