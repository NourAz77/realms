"use client";

/**
 * Sage's Riddles (The Academy · GoMyCode). Five recruits wait to graduate;
 * each riddle answered right sends one off with a scroll. A wrong answer, or
 * the sand running out, costs a heart. In the Ashen Realm the recruit pays
 * for your mistake.
 */

import { useCallback, useRef, useState } from "react";
import { UI } from "@/lib/chronicle/palette";
import { px } from "@/lib/chronicle/draw";
import { lookPalette, npcGrid } from "@/lib/chronicle/npcs";
import { sfx } from "@/lib/chronicle/game/sfx";
import { Bits, bloodColors, Cover, Frame, GameCanvas, Hearts, lightColors, Pill, shake, spriteCanvas, useCtx, useKeys, useLoop, vignette, VW, type MiniProps } from "./kit";

const COUNT = 5;
const TIME = 20;
const FLOOR = 88;

interface Riddle {
  q: string;
  a: string;
  wrong: [string, string, string];
}

/** Original riddles about the craft that's taught here. */
const RIDDLES: Riddle[] = [
  { q: "Bind me once and I never change. In JavaScript, what am I?", a: "const", wrong: ["let", "var", "static"] },
  { q: "I'm a function that remembers the scope I was born in, long after it's gone.", a: "A closure", wrong: ["A prototype", "A generator", "A callback queue"] },
  { q: "I'm a value that isn't here yet. You can await me.", a: "A Promise", wrong: ["A Symbol", "A Proxy", "A WeakMap"] },
  { q: "Last in, first out. What am I?", a: "A stack", wrong: ["A queue", "A heap", "A graph"] },
  { q: "I check value and type; my lazy cousin only checks value.", a: "===", wrong: ["==", "=", "!=="] },
  { q: "Which command carries your commits to the remote?", a: "git push", wrong: ["git pull", "git stash", "git commit"] },
  { q: "I halve the search every step, but only if the list is sorted.", a: "Binary search", wrong: ["Linear search", "Bubble sort", "Hashing"] },
  { q: "In React, I run after the render and can clean up after myself.", a: "useEffect", wrong: ["useMemo", "useRef", "useState"] },
  { q: "The page you asked for isn't here. What status do I return?", a: "404", wrong: ["200", "301", "500"] },
  { q: "I call myself until a base case stops me.", a: "Recursion", wrong: ["Iteration", "Memoization", "Inheritance"] },
  { q: "Which of these is not a primitive in JavaScript?", a: "object", wrong: ["string", "boolean", "undefined"] },
  { q: "I combine rows from two tables on a matching column.", a: "JOIN", wrong: ["GROUP BY", "UNION", "INDEX"] },
  { q: "Stateless, resource URLs, verbs like GET and POST. What style of API am I?", a: "REST", wrong: ["SMTP", "FTP", "SSH"] },
  { q: "I turn TypeScript into JavaScript and catch your type mistakes on the way.", a: "The TypeScript compiler (tsc)", wrong: ["The bundler's minifier", "The browser", "npm"] },
  { q: "Utility classes like flex, p-4 and text-center come from me.", a: "Tailwind CSS", wrong: ["jQuery", "Redux", "Express"] },
  { q: "In Python, I build a list in one line: [x * 2 for x in nums].", a: "A list comprehension", wrong: ["A lambda", "A decorator", "A generator class"] },
];

const shuffle = <T,>(a: T[]) => {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
};

type Fate = "waiting" | "graduated" | "failed";

export function SagesRiddles({ realm, reduced, feats, onExit }: MiniProps) {
  const ashen = realm === "ashen";
  const ui = UI[realm];
  const { ref, ctx } = useCtx();
  const [phase, setPhase] = useState<"intro" | "play" | "won" | "lost">("intro");
  const [hearts, setHearts] = useState(3);
  const [round, setRound] = useState(0);
  const [set, setSet] = useState<Array<{ r: Riddle; options: string[] }>>([]);
  const [answered, setAnswered] = useState<{ pick: string | null; ok: boolean } | null>(null);
  const [graduated, setGraduated] = useState(0);
  const sandRef = useRef<HTMLDivElement>(null);

  const s = useRef({
    phase: "intro" as "intro" | "play" | "won" | "lost",
    now: 0,
    round: 0,
    hearts: 3,
    left: TIME,
    locked: false,
    fates: Array<Fate>(COUNT).fill("waiting"),
    fateAt: Array<number>(COUNT).fill(0),
    shakeUntil: 0,
    bits: new Bits(reduced, FLOOR),
  });

  const start = useCallback(() => {
    const g = s.current;
    const picked = shuffle(RIDDLES).slice(0, COUNT).map((r) => ({ r, options: shuffle([r.a, ...r.wrong]) }));
    Object.assign(g, { phase: "play", round: 0, hearts: 3, left: TIME, locked: false, fates: Array(COUNT).fill("waiting"), fateAt: Array(COUNT).fill(0), bits: new Bits(reduced, FLOOR) });
    setSet(picked);
    setRound(0);
    setHearts(3);
    setGraduated(0);
    setAnswered(null);
    setPhase("play");
  }, [reduced]);

  const resolve = useCallback(
    (pick: string | null) => {
      const g = s.current;
      if (g.phase !== "play" || g.locked) return;
      const cur = set[g.round];
      if (!cur) return;
      g.locked = true;
      const ok = pick === cur.r.a;
      g.fates[g.round] = ok ? "graduated" : "failed";
      g.fateAt[g.round] = g.now;
      setAnswered({ pick, ok });
      const rx = recruitX(g.round, g);
      if (ok) {
        setGraduated((n) => n + 1);
        sfx("item");
        g.bits.burst(rx, FLOOR - 30, 18, lightColors, { float: true, speed: 30, up: 20 });
      } else {
        g.hearts -= 1;
        setHearts(g.hearts);
        sfx("hurt");
        if (!reduced) g.shakeUntil = g.now + 0.25;
        if (ashen) setTimeout(() => s.current.bits.burst(rx, FLOOR - 22, 50, bloodColors(realm), { blood: true, speed: 60, up: 70 }), 350);
      }
      setTimeout(() => {
        const st = s.current;
        if (st.hearts <= 0) {
          st.phase = "lost";
          setPhase("lost");
          sfx("death");
        } else if (st.round + 1 >= COUNT) {
          st.phase = "won";
          setPhase("won");
          sfx("champion");
        } else {
          st.round += 1;
          st.left = TIME;
          st.locked = false;
          setRound(st.round);
          setAnswered(null);
        }
      }, 1500);
    },
    [ashen, realm, reduced, set]
  );

  useKeys(
    (key, down) => {
      if (!down) return;
      const n = Number(key);
      const cur = set[s.current.round];
      if (cur && n >= 1 && n <= 4) resolve(cur.options[n - 1]);
    },
    () => onExit("quit")
  );

  /** where recruit i stands: they shuffle forward as the line moves */
  function recruitX(i: number, g = s.current) {
    return 74 + (i - g.round) * 22;
  }

  useLoop((dt, now) => {
    const g = s.current;
    g.now = now;
    const c = ctx.current;
    if (!c) return;
    if (g.phase === "play" && !g.locked) {
      g.left -= dt;
      if (g.left <= 0) resolve(null);
    }
    if (sandRef.current) sandRef.current.style.width = `${Math.max(0, g.left / TIME) * 100}%`;
    g.bits.update(dt);

    c.save();
    shake(c, g.shakeUntil, now);
    // sky / tent canvas, palisade, mud
    px(c, -4, -4, ashen ? "#1a0d0d" : "#efe6d2", VW + 8, 60);
    if (!ashen) for (let x = 0; x < VW; x += 3) px(c, x, 40 + ((x * 7) % 5), "#f6ecd2");
    for (let x = 0; x < VW; x += 6) {
      px(c, x, 30, ashen ? "#050404" : "#2a1f3d", 5, 30);
      px(c, x + 1, 31, ashen ? "#2a1a12" : "#7a4a2a", 3, 29);
      px(c, x + 1, 28, ashen ? "#050404" : "#2a1f3d", 3, 2);
    }
    px(c, 0, 58, ashen ? "#2a1d17" : "#d4c094", VW, 60);
    for (let i = 0; i < 120; i++) px(c, (i * 37) % VW, 60 + ((i * 53) % 48), ashen ? (i % 3 ? "#3a2a22" : "#4a0808") : i % 2 ? "#e8d9b5" : "#c9b78e");
    g.bits.drawDecals(c);

    // the sage on the left, on his bench
    const sage = spriteCanvas(npcGrid("sage", realm, "right"), lookPalette("sage", realm), `rid-sage-${realm}`);
    px(c, 14, FLOOR - 8, ashen ? "#1a120c" : "#7a4a2a", 26, 4);
    c.drawImage(sage, 16, FLOOR - 34);
    // Ashen: the sergeant stands by the line with his blade
    if (ashen) {
      const sg = spriteCanvas(npcGrid("sergeant", realm, "left"), lookPalette("sergeant", realm), `rid-sgt-${realm}`);
      c.drawImage(sg, 168, FLOOR - 32);
    }

    // the recruits
    for (let i = COUNT - 1; i >= 0; i--) {
      const fate = g.fates[i];
      const since = now - g.fateAt[i];
      const look = i % 2 ? "recruit2" : "recruit";
      const img = spriteCanvas(npcGrid(look, realm, "left"), lookPalette(look, realm), `rid-${look}-${realm}`);
      let x = recruitX(i, g);
      if (fate === "graduated") {
        const walk = Math.max(0, since - 0.5) * 70;
        if (74 - walk < -30) continue;
        x = 74 - walk;
        const hop = since < 0.5 && !reduced ? -Math.abs(Math.sin(since * 14)) * 3 : 0;
        c.drawImage(img, Math.round(x - 12), FLOOR - 32 + hop);
        // a gold cap and a scroll
        px(c, x - 5, FLOOR - 33 + hop, "#b8892b", 10, 2);
        px(c, x - 2, FLOOR - 35 + hop, "#e0b54a", 4, 2);
        px(c, x + 8, FLOOR - 18 + hop, "#f6ecd2", 6, 2);
        continue;
      }
      if (fate === "failed") {
        if (ashen) {
          // the sergeant's blade
          const k = Math.min(1, since / 0.35);
          if (since < 0.5) px(c, 74 + 18 - k * 14, FLOOR - 40 + k * 18, "#b8b0a8", 12, 2);
          if (since > 0.35) {
            c.save();
            c.translate(74, FLOOR - 2);
            c.rotate(Math.min(1, (since - 0.35) / 0.5) * -1.4);
            c.drawImage(img, 0, 14, 24, 18, -12, -18, 24, 18);
            c.restore();
            // the head rolls away
            const k2 = Math.min(1, (since - 0.35) / 0.6);
            const hx = 74 - k2 * 24;
            const hy = FLOOR - 20 + Math.min(1, k2 * 1.6) * 12 - Math.sin(k2 * Math.PI) * 8;
            c.save();
            c.translate(hx, hy);
            c.rotate(-k2 * 4.5);
            c.drawImage(img, 0, 0, 24, 14, -12, -7, 24, 14);
            c.restore();
            continue;
          }
          c.drawImage(img, 74 - 12, FLOOR - 32);
          continue;
        }
        // Gilded: they sit down in the sand and sulk
        c.drawImage(img, 0, 0, 24, 22, 74 - 12 - Math.min(20, since * 30), FLOOR - 22, 24, 22);
        continue;
      }
      c.drawImage(img, Math.round(x - 12), FLOOR - 32);
    }
    g.bits.draw(c);
    c.restore();
    if (ashen) vignette(c, 0.55);
  });

  const cur = set[round];

  return (
    <Frame
      realm={realm}
      title="Sage's Riddles"
      badge={feats.students ? `${feats.students.count} students` : undefined}
      onQuit={() => onExit("quit")}
      status={
        <>
          <Hearts realm={realm} n={hearts} max={3} />
          <Pill realm={realm}>
            Graduated {graduated}/{COUNT}
          </Pill>
          {phase === "play" && (
            <Pill realm={realm}>
              Riddle {round + 1}/{COUNT}
            </Pill>
          )}
        </>
      }
      footer={
        phase === "play" && cur ? (
          <>
            <p className="text-base leading-snug" aria-live="polite">
              <span className="opacity-60">{ashen ? "The Blind Sage" : "The Sage"}: </span>
              {cur.r.q}
            </p>
            <div className="h-1.5 overflow-hidden rounded-sm" style={{ background: `${ui.text}20` }} aria-hidden>
              <div ref={sandRef} className="h-full" style={{ background: ashen ? "#c42020" : "#b8892b" }} />
            </div>
            <div className="grid gap-1.5 sm:grid-cols-2">
              {cur.options.map((o, i) => {
                const show = answered && (o === cur.r.a || o === answered.pick);
                const good = o === cur.r.a;
                return (
                  <button
                    key={o}
                    disabled={!!answered}
                    onClick={() => resolve(o)}
                    className="rounded-sm border-2 px-2 py-1.5 text-left text-sm"
                    style={{
                      borderColor: show ? (good ? (ashen ? "#d8cbb0" : "#6d28d9") : "#c42020") : ui.border,
                      background: show ? (good ? (ashen ? "#2a2522" : "#ede9fe") : ashen ? "#4a0808" : "#fde2e2") : "transparent",
                    }}
                  >
                    <b className="mr-1 opacity-60">{i + 1}</b> {o}
                  </button>
                );
              })}
            </div>
            <p className="min-h-[1.25rem] text-xs" style={{ color: ui.accent }} aria-live="polite">
              {answered ? (answered.ok ? (ashen ? "The recruit crawls out of the mud, alive." : "Correct. The recruit graduates!") : answered.pick === null ? "The sand ran out." : `Wrong. It was: ${cur.r.a}.`) : "Answer with a click or keys 1–4."}
            </p>
          </>
        ) : (
          <p className="text-xs opacity-70">Five riddles about the craft. A heart lost for each wrong answer.</p>
        )
      }
    >
      <GameCanvas canvasRef={ref} label="The training ground: the sage and a line of recruits" />
      {phase === "intro" && (
        <Cover
          realm={realm}
          kicker="Chapter IV · Trial"
          title="Sage's Riddles"
          lines={[
            ashen ? "Five recruits kneel in the mud. The sergeant waits with his blade." : "Five recruits wait in line to graduate.",
            `Answer a riddle for each of them before the sand runs out (${TIME}s). Three wrong answers and the trial ends.`,
          ]}
          primary={{ label: "Begin", run: start }}
          secondary={{ label: "Leave", run: () => onExit("quit") }}
        />
      )}
      {phase === "won" && (
        <Cover
          realm={realm}
          tone="won"
          kicker={ashen ? "The mud lets them go" : "Graduation day"}
          title={`${graduated} of ${COUNT} recruits graduated`}
          lines={feats.students ? [`In truth: ${feats.students.line}.`] : []}
          primary={{ label: "Take the laurel", run: () => onExit("won") }}
        />
      )}
      {phase === "lost" && (
        <Cover
          realm={realm}
          tone="lost"
          kicker={ashen ? "The sergeant wipes his blade" : "Class dismissed"}
          title={ashen ? "Thy chronicle is ended" : "Back to the books"}
          lines={[ashen ? "The mud takes the rest of them." : "The recruits will try again tomorrow. So can you."]}
          primary={{ label: "Try again", run: start }}
          secondary={{ label: "Leave", run: () => onExit("lost") }}
        />
      )}
    </Frame>
  );
}
