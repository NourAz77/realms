"use client";

/**
 * Tavern Rush (Guild Town · BeeFood's recommendation engine). Each guest
 * steps up, the oracle on the bar sees what they'll love and shows it for a
 * moment; then you serve it from memory, in order, before they lose patience.
 * In the Ashen Realm the guests are dead, the food is worse, and a wrong
 * plate ends badly for them.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { PALETTES, UI, type Realm } from "@/lib/chronicle/palette";
import { px } from "@/lib/chronicle/draw";
import { lookPalette, npcGrid } from "@/lib/chronicle/npcs";
import { sfx } from "@/lib/chronicle/game/sfx";
import { Bits, bloodColors, Cover, Frame, GameCanvas, Hearts, lightColors, Pill, shake, spriteCanvas, useCtx, useKeys, useLoop, vignette, VH, VW, type MiniProps } from "./kit";

const ORDERS = [1, 2, 2, 2, 3, 3, 3, 4];
const GUESTS = ["merchant", "student", "bard", "scholar", "recruit", "clerk", "apprentice", "cartographer"];
const COUNTER_Y = 74;
const GUEST_X = 128;

const DISHES: Record<Realm, string[]> = {
  gilded: ["Honey bread", "Lamb stew", "Rose pie", "River fish", "Wheel of cheese", "Plum wine"],
  ashen: ["Maggot loaf", "Eye stew", "Finger pie", "Bloated fish", "Grave cheese", "Blood wine"],
};

/** 12×12 dish icons, drawn with rects; the Ashen versions are the same dish, gone wrong. */
export function drawDish(c: CanvasRenderingContext2D, i: number, realm: Realm, x: number, y: number) {
  const a = realm === "ashen";
  const o = a ? "#050404" : "#2a1f3d";
  const plate = a ? "#6a625a" : "#efe6d2";
  const r = (dx: number, dy: number, w: number, h: number, col: string) => px(c, x + dx, y + dy, col, w, h);
  if (i !== 5) {
    r(0, 9, 12, 3, o);
    r(1, 9, 10, 2, plate);
  }
  switch (i) {
    case 0: // bread
      r(1, 3, 10, 7, o);
      r(2, 3, 8, 6, a ? "#7a5a30" : "#d9a04a");
      r(3, 4, 6, 1, a ? "#5a4020" : "#f2c46a");
      if (a) [2, 5, 8].forEach((k) => r(k, 5 + (k % 2), 1, 1, "#efe6d2"));
      break;
    case 1: // stew
      r(1, 5, 10, 5, o);
      r(2, 5, 8, 4, a ? "#5a1a14" : "#8a4a2a");
      r(3, 6, 2, 1, a ? "#e8e0d0" : "#e0b54a");
      r(7, 6, 2, 1, a ? "#e8e0d0" : "#e07a2a");
      if (a) {
        r(4, 6, 1, 1, "#3a1a10");
        r(8, 6, 1, 1, "#3a1a10");
      } else r(5, 3, 1, 2, "#efe6d2");
      break;
    case 2: // pie
      r(1, 4, 10, 6, o);
      r(2, 4, 8, 5, a ? "#8a6a3a" : "#e0b54a");
      r(2, 4, 8, 1, a ? "#6a4a2a" : "#f2c46a");
      r(4, 6, 4, 2, a ? "#c42020" : "#be185d");
      if (a) {
        r(5, 3, 1, 3, "#a8826a");
        r(7, 2, 1, 4, "#a8826a");
      }
      break;
    case 3: // fish
      r(1, 5, 9, 4, o);
      r(2, 5, 7, 3, a ? "#6a6a7a" : "#8fa6d8");
      r(9, 4, 3, 6, o);
      r(10, 5, 1, 4, a ? "#6a6a7a" : "#8fa6d8");
      r(3, 6, 1, 1, a ? "#e8e0d0" : o);
      if (a) r(4, 8, 4, 1, "#9c3a50");
      break;
    case 4: // cheese
      r(1, 4, 10, 6, o);
      r(2, 4, 8, 5, a ? "#9a9a7a" : "#f5c04a");
      r(2, 4, 8, 1, a ? "#b8b89a" : "#fff1b8");
      [[3, 6], [7, 5], [5, 7]].forEach(([dx, dy]) => r(dx, dy, 1, 1, a ? "#4a4a3a" : "#e0a020"));
      break;
    case 5: // wine
      r(4, 0, 4, 2, o);
      r(3, 2, 6, 10, o);
      r(4, 3, 4, 8, a ? "#8b1a1a" : "#6d28d9");
      r(5, 4, 1, 5, a ? "#c42020" : "#a78bfa");
      if (a) r(4, 10, 6, 2, "#c42020");
      break;
  }
}

function DishIcon({ i, realm }: { i: number; realm: Realm }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current?.getContext("2d");
    if (!c) return;
    c.clearRect(0, 0, 12, 12);
    drawDish(c, i, realm, 0, 0);
  }, [i, realm]);
  return <canvas ref={ref} width={12} height={12} style={{ imageRendering: "pixelated", width: 36, height: 36 }} aria-hidden />;
}

type Mood = "walking" | "seeing" | "waiting" | "happy" | "angry" | "dead";

export function TavernRush({ realm, reduced, feats, onExit }: MiniProps) {
  const ashen = realm === "ashen";
  const ui = UI[realm];
  const pal = PALETTES[realm];
  const dishes = DISHES[realm];
  const { ref, ctx } = useCtx();
  const [phase, setPhase] = useState<"intro" | "play" | "won" | "lost">("intro");
  const [hearts, setHearts] = useState(3);
  const [served, setServed] = useState(0);
  const [picked, setPicked] = useState<number[]>([]);
  const [canPick, setCanPick] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const s = useRef({
    phase: "intro" as "intro" | "play" | "won" | "lost",
    now: 0,
    guest: 0,
    hearts: 3,
    served: 0,
    order: [] as number[],
    picked: [] as number[],
    mood: "walking" as Mood,
    moodAt: 0,
    gx: VW + 20,
    showFor: 2,
    patience: 1,
    patienceMax: 8,
    shakeUntil: 0,
    bits: new Bits(reduced, COUNTER_Y + 20),
  });

  const nextGuest = useCallback((i: number) => {
    const g = s.current;
    g.guest = i;
    g.order = Array.from({ length: ORDERS[i] }, () => Math.floor(Math.random() * 6));
    g.picked = [];
    g.mood = "walking";
    g.moodAt = g.now;
    g.gx = VW + 20;
    g.showFor = Math.max(1.1, 1.3 + ORDERS[i] * 0.55 - i * 0.08);
    g.patienceMax = 5 + ORDERS[i] * 1.8;
    g.patience = g.patienceMax;
    setPicked([]);
    setCanPick(false);
  }, []);

  const start = useCallback(() => {
    const g = s.current;
    Object.assign(g, { phase: "play", hearts: 3, served: 0, bits: new Bits(reduced, COUNTER_Y + 20) });
    setHearts(3);
    setServed(0);
    setMsg(null);
    setPhase("play");
    nextGuest(0);
  }, [nextGuest, reduced]);

  const finishGuest = useCallback(
    (ok: boolean, why?: string) => {
      const g = s.current;
      g.mood = ok ? "happy" : ashen ? "dead" : "angry";
      g.moodAt = g.now;
      setCanPick(false);
      if (ok) {
        g.served += 1;
        setServed(g.served);
        setMsg(ashen ? "It eats. Loudly." : "Exactly what they wanted.");
        sfx("item");
        if (ashen) g.bits.burst(g.gx, COUNTER_Y - 18, 12, bloodColors(realm), { blood: true, speed: 30 });
        else g.bits.burst(g.gx, COUNTER_Y - 26, 16, lightColors, { float: true, speed: 30, up: 20 });
      } else {
        g.hearts -= 1;
        setHearts(g.hearts);
        setMsg(why ?? null);
        sfx("hurt");
        if (!reduced) g.shakeUntil = g.now + 0.25;
        if (ashen) g.bits.burst(g.gx - 2, COUNTER_Y - 18, 40, bloodColors(realm), { blood: true, dir: -1, speed: 60, up: 20 });
      }
    },
    [ashen, realm, reduced]
  );

  const pick = useCallback(
    (d: number) => {
      const g = s.current;
      if (g.phase !== "play" || g.mood !== "waiting") return;
      const want = g.order[g.picked.length];
      g.picked = [...g.picked, d];
      setPicked(g.picked);
      if (d !== want) {
        finishGuest(false, ashen ? `It wanted ${dishes[want].toLowerCase()}. It chokes on your ${dishes[d].toLowerCase()}.` : `They wanted ${dishes[want].toLowerCase()}, not ${dishes[d].toLowerCase()}.`);
        return;
      }
      if (g.picked.length === g.order.length) finishGuest(true);
    },
    [ashen, dishes, finishGuest]
  );

  useKeys(
    (key, down) => {
      if (!down) return;
      const n = Number(key);
      if (n >= 1 && n <= 6) pick(n - 1);
    },
    () => onExit("quit")
  );

  useLoop((dt, now) => {
    const g = s.current;
    g.now = now;
    const c = ctx.current;
    if (!c) return;
    if (g.phase === "play") {
      const since = now - g.moodAt;
      if (g.mood === "walking") {
        g.gx = Math.max(GUEST_X, g.gx - 120 * dt);
        if (g.gx <= GUEST_X) {
          g.mood = "seeing";
          g.moodAt = now;
        }
      } else if (g.mood === "seeing" && since >= g.showFor) {
        g.mood = "waiting";
        g.moodAt = now;
        setCanPick(true);
      } else if (g.mood === "waiting") {
        g.patience -= dt;
        if (g.patience <= 0) finishGuest(false, ashen ? "It stopped waiting. It started eating the guest beside it." : "They waited too long and left.");
      } else if ((g.mood === "happy" || g.mood === "angry" || g.mood === "dead") && since > 1.3) {
        if (g.hearts <= 0) {
          g.phase = "lost";
          setPhase("lost");
          sfx("death");
        } else if (g.guest + 1 >= ORDERS.length) {
          g.phase = "won";
          setPhase("won");
          sfx("champion");
        } else nextGuest(g.guest + 1);
      }
    }
    g.bits.update(dt);
    draw(c, now);
  });

  const draw = (c: CanvasRenderingContext2D, now: number) => {
    const g = s.current;
    c.save();
    shake(c, g.shakeUntil, now);
    // back wall, shelves and bottles
    px(c, -4, -4, ashen ? "#1a1411" : "#4a3426", VW + 8, VH + 8);
    for (let x = 0; x < VW; x += 12) px(c, x, 0, ashen ? "#151010" : "#5a4030", 1, COUNTER_Y);
    for (const sy of [16, 34]) {
      px(c, 0, sy, ashen ? "#2a1a12" : "#7a4a2a", VW, 3);
      for (let x = 6; x < VW; x += 9) {
        const col = ashen ? ["#3a1416", "#2a2522", "#4a0808"][(x + sy) % 3] : ["#6d28d9", "#be185d", "#2b3a8b", "#e0b54a"][(x + sy) % 4];
        px(c, x, sy - 7, ashen ? "#050404" : "#2a1f3d", 4, 7);
        px(c, x + 1, sy - 6, col, 2, 5);
      }
    }
    // hanging lamp light
    const lg = c.createRadialGradient(VW / 2, 10, 2, VW / 2, 10, 90);
    lg.addColorStop(0, ashen ? "rgba(224,74,26,0.25)" : "rgba(255,241,184,0.35)");
    lg.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = lg;
    c.fillRect(0, 0, VW, VH);

    // the guest (behind the counter)
    const look = GUESTS[g.guest % GUESTS.length];
    const grid = npcGrid(look, realm, g.mood === "walking" ? "left" : "down");
    const img = spriteCanvas(grid, lookPalette(look, realm), `tav-${look}-${realm}-${g.mood === "walking" ? "l" : "d"}`);
    const since = now - g.moodAt;
    if (g.phase !== "intro") {
      const bob = g.mood === "walking" && !reduced ? Math.round(Math.sin(now * 14)) : 0;
      if (g.mood === "dead") {
        // it slumps forward over the counter
        c.save();
        c.translate(g.gx, COUNTER_Y);
        c.rotate(Math.min(1, since / 0.4) * 0.9);
        c.drawImage(img, -12, -32);
        c.restore();
      } else {
        const leave = g.mood === "happy" || g.mood === "angry" ? Math.max(0, since - 0.6) * (g.mood === "happy" ? -120 : 160) : 0;
        const jump = g.mood === "happy" && since < 0.6 && !reduced ? -Math.abs(Math.sin(since * 16)) * 3 : 0;
        c.drawImage(img, Math.round(g.gx - 12 + leave), COUNTER_Y - 30 + bob + jump);
        if (g.mood === "angry" && since < 0.6) px(c, g.gx + 6, COUNTER_Y - 34, "#c42020", 2, 4);
      }
    }

    // the oracle on the bar
    const ox = 46;
    const oy = COUNTER_Y - 2;
    const seeing = g.mood === "seeing";
    if (ashen) {
      px(c, ox - 9, oy - 20, "#050404", 18, 20);
      px(c, ox - 8, oy - 19, "#3a2a22", 16, 18);
      px(c, ox - 6, oy - 16, "#8a8f8a", 12, 11);
      px(c, ox - 4, oy - 12, seeing ? "#ff2a1a" : "#1a0d0d", 2, 2);
      px(c, ox + 2, oy - 12, seeing ? "#ff2a1a" : "#1a0d0d", 2, 2);
      px(c, ox - 3, oy - 7, "#4a0808", 6, 1);
      px(c, ox - 8, oy - 4, "#5a0f0f", 16, 3);
    } else {
      const pulse = seeing && !reduced ? 1 + Math.sin(now * 10) * 0.3 : 0.6;
      const og = c.createRadialGradient(ox, oy - 10, 1, ox, oy - 10, 18 * pulse + 6);
      og.addColorStop(0, "rgba(196,181,253,0.8)");
      og.addColorStop(1, "rgba(196,181,253,0)");
      c.fillStyle = og;
      c.fillRect(ox - 30, oy - 40, 60, 50);
      for (let r = -7; r <= 7; r++) {
        const w = Math.round(Math.sqrt(49 - r * r));
        px(c, ox - w, oy - 10 + r, r < -3 ? "#ede9fe" : "#a78bfa", w * 2, 1);
      }
      px(c, ox - 6, oy - 3, "#b8892b", 12, 3);
    }
    if (seeing) {
      // a thread of sight from the oracle to the guest
      c.globalAlpha = 0.35;
      for (let k = 0; k < 30; k++) px(c, ox + ((g.gx - ox) * k) / 30, oy - 12 - Math.sin((k / 30) * Math.PI) * 14, ashen ? "#c42020" : "#c4b5fd");
      c.globalAlpha = 1;
    }

    // the order bubble
    if (seeing) {
      const n = g.order.length;
      const bw = n * 14 + 4;
      const bx = Math.round(g.gx - bw / 2);
      const by = COUNTER_Y - 52;
      px(c, bx - 1, by - 1, ashen ? "#c42020" : "#2a1f3d", bw + 2, 18);
      px(c, bx, by, ashen ? "#1a1411" : "#fbf6ea", bw, 16);
      px(c, g.gx - 1, by + 16, ashen ? "#c42020" : "#2a1f3d", 3, 3);
      g.order.forEach((d, i) => drawDish(c, d, realm, bx + 2 + i * 14, by + 2));
      const left = 1 - (now - g.moodAt) / g.showFor;
      px(c, bx, by + 15, ashen ? "#8b1a1a" : "#a78bfa", Math.max(0, Math.round(bw * left)), 1);
    }

    // the counter
    px(c, 0, COUNTER_Y, ashen ? "#050404" : "#2a1f3d", VW, VH - COUNTER_Y);
    px(c, 0, COUNTER_Y + 1, ashen ? "#2a1a12" : "#7a4a2a", VW, 5);
    px(c, 0, COUNTER_Y + 6, ashen ? "#1a120c" : "#5a3a22", VW, VH);
    for (let x = 0; x < VW; x += 16) px(c, x, COUNTER_Y + 6, ashen ? "#0d0a08" : "#4a2e1a", 1, VH);
    // plates served so far for this guest
    g.picked.forEach((d, i) => drawDish(c, d, realm, Math.round(g.gx - (g.order.length * 14) / 2 + i * 14), COUNTER_Y - 9));
    g.bits.drawDecals(c);
    g.bits.draw(c);

    // patience
    if (g.mood === "waiting") {
      const k = g.patience / g.patienceMax;
      px(c, g.gx - 12, COUNTER_Y - 36, pal.o, 24, 3);
      px(c, g.gx - 11, COUNTER_Y - 35, k > 0.35 ? (ashen ? "#8a6a3a" : "#6d28d9") : "#c42020", Math.round(22 * k), 1);
    }
    c.restore();
    if (ashen) vignette(c, 0.5);
  };

  const acc = Math.round((served / ORDERS.length) * 100);

  return (
    <Frame
      realm={realm}
      title="Tavern Rush"
      badge={feats.oracle?.accuracy ? `Oracle: ${feats.oracle.accuracy}` : undefined}
      onQuit={() => onExit("quit")}
      status={
        <>
          <Hearts realm={realm} n={hearts} max={3} />
          <Pill realm={realm}>
            Served {served}/{ORDERS.length}
          </Pill>
        </>
      }
      footer={
        <>
          <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6" role="group" aria-label="The kitchen">
            {dishes.map((name, i) => (
              <button
                key={name}
                disabled={!canPick}
                onClick={() => pick(i)}
                className="flex flex-col items-center gap-0.5 rounded-sm border-2 px-1 py-1 text-[11px] transition-opacity disabled:opacity-40"
                style={{ borderColor: ui.border, background: ashen ? "#0d0b0a" : "#fbf6ea" }}
              >
                <DishIcon i={i} realm={realm} />
                <span>
                  <b>{i + 1}</b> {name}
                </span>
              </button>
            ))}
          </div>
          <p className="text-xs opacity-70">
            Watch the oracle&rsquo;s bubble, then serve those dishes in order (click, or keys 1–6).{picked.length > 0 && canPick ? ` · ${picked.length} served` : ""}
          </p>
          <p className="min-h-[1.25rem] text-xs" style={{ color: ui.accent }} aria-live="polite">
            {msg}
          </p>
        </>
      }
    >
      <GameCanvas canvasRef={ref} label="The tavern counter, the oracle on the bar, and a guest" />
      {phase === "intro" && (
        <Cover
          realm={realm}
          kicker="Chapter III · Trial"
          title="Tavern Rush"
          lines={[
            ashen ? "The dead line up at the counter. The oracle in the jar knows what each one craves." : "Guests line up at the counter. The oracle on the bar knows what each one will love.",
            "It shows you their order for a moment. Remember it, then serve it in order before they lose patience.",
            `${ORDERS.length} guests. Three bad plates and the kitchen closes.`,
          ]}
          primary={{ label: "Open the kitchen", run: start }}
          secondary={{ label: "Leave", run: () => onExit("quit") }}
        />
      )}
      {phase === "won" && (
        <Cover
          realm={realm}
          tone="won"
          kicker={ashen ? "The dead are fed" : "Full house"}
          title={ashen ? "Not one of them ate you" : "Every guest left happy"}
          lines={[
            `You served ${served} of ${ORDERS.length} guests exactly what the oracle saw: ${acc}%.`,
            ...(feats.oracle?.accuracy ? [`In truth, the recommendation engine behind BeeFood was right ${feats.oracle.accuracy} of the time.`] : feats.oracle?.line ? [`In truth: ${feats.oracle.line}`] : []),
          ]}
          primary={{ label: "Take the ladle", run: () => onExit("won") }}
        />
      )}
      {phase === "lost" && (
        <Cover
          realm={realm}
          tone="lost"
          kicker={ashen ? "The kitchen goes quiet" : "The kitchen closes"}
          title={ashen ? "Thy chronicle is ended" : "Too many wrong plates"}
          lines={[ashen ? "They are still hungry. They look at you." : "The guests grumble out into the street."]}
          primary={{ label: ashen ? "Light the stove again" : "Try again", run: start }}
          secondary={{ label: "Leave", run: () => onExit("lost") }}
        />
      )}
    </Frame>
  );
}
