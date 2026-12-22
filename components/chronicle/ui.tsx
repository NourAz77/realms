"use client";

import { useEffect, useRef, useState } from "react";
import { UI, type Realm } from "@/lib/chronicle/palette";
import { giveAshenConsent, hasAshenConsent } from "@/lib/chronicle/consent";
import type { Conversation, Item, JournalEntry } from "@/lib/chronicle/game/types";
import type { Achievement } from "@/lib/chronicle/game/achievements";
import { sfx } from "@/lib/chronicle/game/sfx";

const head = (realm: Realm) => (realm === "gilded" ? "var(--font-cinzel)" : "var(--font-pirata)");

function panelStyle(realm: Realm): React.CSSProperties {
  const ui = UI[realm];
  return {
    background: ui.panel,
    borderColor: ui.border,
    color: ui.text,
    fontFamily: "var(--font-pixel)",
    boxShadow: realm === "ashen" ? "0 0 0 2px #050404, 0 10px 30px rgba(120,0,0,.45)" : "0 0 0 2px #2a1f3d22, 0 10px 30px rgba(109,40,217,.25)",
  };
}

const isAdvance = (k: string) => k === " " || k === "Enter" || k === "e" || k === "E";

/* ------------------------------------------------------------------ */
/* Dialogue                                                            */
/* ------------------------------------------------------------------ */

export function DialogueBox({
  conv,
  realm,
  reduced,
  onDone,
  portrait,
  speakerColor,
}: {
  conv: Conversation;
  realm: Realm;
  reduced: boolean;
  onDone: (choice: number | null) => void;
  /** drawn beside the text, e.g. Safa's face */
  portrait?: React.ReactNode;
  speakerColor?: string;
}) {
  const ui = UI[realm];
  const [page, setPage] = useState(0);
  const [n, setN] = useState(0);
  const [choice, setChoice] = useState(0);
  const text = conv.pages[page] ?? "";
  const last = page >= conv.pages.length - 1;
  const typed = n >= text.length;
  const showChoices = last && typed && !!conv.choices?.length;

  useEffect(() => {
    if (reduced) {
      setN(text.length);
      return;
    }
    setN(0);
    const id = setInterval(() => setN((v) => (v >= text.length ? v : v + 2)), 24);
    return () => clearInterval(id);
  }, [text, reduced]);

  const advance = () => {
    if (!typed) return setN(text.length);
    if (showChoices) return (sfx("ui"), onDone(choice));
    if (last) return onDone(null);
    sfx("page");
    setPage((p) => p + 1);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (isAdvance(e.key)) {
        e.preventDefault();
        advance();
      } else if (e.key === "Escape") {
        e.preventDefault();
        onDone(null);
      } else if (showChoices && ["ArrowUp", "ArrowDown", "w", "s", "W", "S"].includes(e.key)) {
        e.preventDefault();
        const n = conv.choices!.length;
        sfx("ui");
        setChoice((c) => (c + (e.key === "ArrowUp" || e.key.toLowerCase() === "w" ? n - 1 : 1)) % n);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <div className="pointer-events-auto absolute inset-x-2 bottom-2 z-30 mx-auto max-w-3xl md:bottom-5" role="dialog" aria-label={conv.speaker}>
      <div className="relative cursor-pointer rounded-sm border-2 p-4 md:p-5" style={panelStyle(realm)} onClick={() => !showChoices && advance()}>
        {portrait && <div className="float-left mr-4">{portrait}</div>}
        <p className="mb-1 text-xs tracking-wide md:text-sm" style={{ fontFamily: "var(--font-silkscreen)", color: speakerColor ?? ui.accent }}>
          {conv.speaker}
        </p>
        <p className="min-h-[3.5rem] text-[15px] leading-6 md:text-base md:leading-7" aria-live="polite">
          <span>{text.slice(0, n)}</span>
          <span className="invisible">{text.slice(n)}</span>
        </p>
        {showChoices && (
          <ul className="mt-3 max-h-[42vh] space-y-1 overflow-y-auto">
            {conv.choices!.map((c, i) => (
              <li key={c.label}>
                <button
                  className="w-full rounded-sm px-2 py-1 text-left"
                  style={{ background: i === choice ? `${ui.accent}26` : "transparent", color: i === choice ? ui.accent : ui.text }}
                  onMouseEnter={() => setChoice(i)}
                  onClick={(e) => {
                    e.stopPropagation();
                    onDone(i);
                  }}
                >
                  {i === choice ? "▶ " : "  "}
                  {c.label}
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-1 flex justify-between text-[10px] opacity-60" style={{ fontFamily: "var(--font-silkscreen)" }}>
          <span>
            {page + 1}/{conv.pages.length}
          </span>
          {!showChoices && <span className="motion-safe:animate-pulse">{typed ? (last ? "E · close" : "E · next ▼") : "E · skip"}</span>}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Journal                                                             */
/* ------------------------------------------------------------------ */

export function Journal({
  realm,
  entries,
  items,
  total,
  onClose,
}: {
  realm: Realm;
  entries: JournalEntry[];
  items: Item[];
  total: number;
  onClose: () => void;
}) {
  const ui = UI[realm];
  const [tab, setTab] = useState<"journal" | "items">("journal");
  const [sel, setSel] = useState(0);
  const list = tab === "journal" ? entries : items;
  const current = list[Math.min(sel, list.length - 1)];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === "j" || e.key === "J") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowDown" || e.key === "s") {
        e.preventDefault();
        setSel((s) => Math.min(s + 1, list.length - 1));
      } else if (e.key === "ArrowUp" || e.key === "w") {
        e.preventDefault();
        setSel((s) => Math.max(s - 1, 0));
      } else if (e.key === "Tab" || e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault();
        setTab((t) => (t === "journal" ? "items" : "journal"));
        setSel(0);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [list.length, onClose]);

  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/50 p-3" onClick={onClose}>
      <div className="flex max-h-full w-full max-w-4xl flex-col rounded-sm border-2" style={panelStyle(realm)} onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Journal">
        <header className="flex items-center justify-between gap-3 border-b-2 px-4 py-3" style={{ borderColor: ui.border }}>
          <h2 className="text-xl" style={{ fontFamily: head(realm) }}>
            {realm === "gilded" ? "Journal" : "Journal of the damned"}
          </h2>
          <div className="flex gap-1 text-xs" style={{ fontFamily: "var(--font-silkscreen)" }}>
            {(["journal", "items"] as const).map((t) => (
              <button
                key={t}
                className="rounded-sm border px-2 py-1"
                style={{ borderColor: tab === t ? ui.accent : `${ui.text}30`, color: tab === t ? ui.accent : ui.text }}
                onClick={() => {
                  setTab(t);
                  setSel(0);
                }}
              >
                {t === "journal" ? `Entries ${entries.length}/${total}` : `Items ${items.length}`}
              </button>
            ))}
            <button className="ml-2 rounded-sm border px-2 py-1" style={{ borderColor: `${ui.text}30` }} onClick={onClose} aria-label="Close journal">
              ✕
            </button>
          </div>
        </header>
        <div className="grid min-h-0 flex-1 md:grid-cols-[minmax(0,15rem)_1fr]">
          <ul className="max-h-40 overflow-y-auto border-b-2 p-2 md:max-h-none md:border-b-0 md:border-r-2" style={{ borderColor: ui.border }}>
            {list.length === 0 && <li className="p-2 text-sm opacity-60">{tab === "journal" ? "Talk to people to fill your journal." : "Nothing yet."}</li>}
            {list.map((x, i) => (
              <li key={x.id}>
                <button
                  className="w-full rounded-sm px-2 py-1.5 text-left text-sm"
                  style={{ background: i === sel ? `${ui.accent}22` : "transparent", color: i === sel ? ui.accent : ui.text }}
                  onClick={() => setSel(i)}
                >
                  {"title" in x ? x.title : x.name}
                </button>
              </li>
            ))}
          </ul>
          <div className="min-h-0 overflow-y-auto p-4 text-[15px] leading-7">
            {current && "title" in current && (
              <>
                <h3 className="mb-2 text-lg" style={{ fontFamily: head(realm), color: ui.accent }}>
                  {current.title}
                </h3>
                {current.lines.map((l, i) => (
                  <p key={i} className="mb-2">
                    {l}
                  </p>
                ))}
                {current.link && <LinkOut realm={realm} href={current.link.href} label={current.link.label} />}
              </>
            )}
            {current && "name" in current && (
              <>
                <p className="text-xs uppercase tracking-widest opacity-60" style={{ fontFamily: "var(--font-silkscreen)" }}>
                  {current.kind}
                </p>
                <h3 className="mb-2 text-lg" style={{ fontFamily: head(realm), color: ui.accent }}>
                  {current.name}
                </h3>
                <p className="mb-3">{current.description}</p>
                {current.link && <LinkOut realm={realm} href={current.link.href} label={current.link.label} />}
              </>
            )}
          </div>
        </div>
        <footer className="border-t-2 px-4 py-2 text-[10px] opacity-60" style={{ borderColor: ui.border, fontFamily: "var(--font-silkscreen)" }}>
          ↑↓ select · ←→ tab · J / Esc close
        </footer>
      </div>
    </div>
  );
}

function LinkOut({ realm, href, label }: { realm: Realm; href: string; label: string }) {
  const ui = UI[realm];
  const external = href.startsWith("http");
  return (
    <a
      href={href}
      target={external ? "_blank" : undefined}
      rel={external ? "noopener noreferrer" : undefined}
      className="inline-block rounded-sm border-2 px-3 py-1 text-sm"
      style={{ borderColor: ui.border, color: ui.accent }}
    >
      {label} {external ? "↗" : "→"}
    </a>
  );
}

/* ------------------------------------------------------------------ */
/* Menu                                                                */
/* ------------------------------------------------------------------ */

export interface MenuItem {
  label: string;
  run: () => void;
}

export function Menu({ realm, items, onClose }: { realm: Realm; items: MenuItem[]; onClose: () => void }) {
  const ui = UI[realm];
  const [sel, setSel] = useState(0);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") {
        e.preventDefault();
        sfx("ui");
        setSel((s) => (s + 1) % items.length);
      } else if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") {
        e.preventDefault();
        sfx("ui");
        setSel((s) => (s + items.length - 1) % items.length);
      } else if (isAdvance(e.key)) {
        e.preventDefault();
        sfx("ui");
        items[sel].run();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [items, onClose, sel]);

  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/50 p-3" onClick={onClose}>
      <div className="w-full max-w-sm rounded-sm border-2 p-4" style={panelStyle(realm)} onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Menu">
        <h2 className="mb-3 text-xl" style={{ fontFamily: head(realm) }}>
          {realm === "gilded" ? "Paused" : "The world waits"}
        </h2>
        <ul className="space-y-1">
          {items.map((it, i) => (
            <li key={it.label}>
              <button
                className="w-full rounded-sm px-2 py-1.5 text-left"
                style={{ background: i === sel ? `${ui.accent}26` : "transparent", color: i === sel ? ui.accent : ui.text }}
                onMouseEnter={() => setSel(i)}
                onClick={() => (sfx("ui"), it.run())}
              >
                {i === sel ? "▶ " : "  "}
                {it.label}
              </button>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-[10px] leading-5 opacity-60" style={{ fontFamily: "var(--font-silkscreen)" }}>
          WASD / arrows move · E talk · J journal · Esc menu
        </p>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Eclipse warning                                                     */
/* ------------------------------------------------------------------ */

/**
 * The content warning in front of the Ashen Realm. Nothing is accepted by
 * default: the safe choice has focus, Enter does nothing, and entering needs
 * an explicit tick. Used by the game and the concept pages.
 */
export function EclipseWarning({ onYes, onNo, returning = false, fixed = false }: { onYes: () => void; onNo: () => void; returning?: boolean; fixed?: boolean }) {
  const [agreed, setAgreed] = useState(() => hasAshenConsent());
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onNo();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onNo]);

  return (
    <div className={`${fixed ? "fixed" : "absolute"} inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-black/90 p-4`} role="alertdialog" aria-modal="true" aria-labelledby="cw-title" aria-describedby="cw-body">
      <div className="max-w-lg rounded-sm border-2 border-[#5a0f0f] bg-[#0d0b0a] p-6 text-[#e8dcc4]" style={{ fontFamily: "var(--font-pixel)", boxShadow: "0 0 40px rgba(196,32,32,.35)" }}>
        <p className="text-xs uppercase tracking-[0.3em] text-[#c42020]" style={{ fontFamily: "var(--font-silkscreen)" }}>
          Content warning · graphic violence
        </p>
        <h2 id="cw-title" className="mt-2 text-3xl text-[#e8dcc4]" style={{ fontFamily: "var(--font-pirata)" }}>
          {returning ? "You left in the dark." : "The eclipse comes."}
        </h2>
        <div id="cw-body" className="mt-3 space-y-3 text-sm leading-6 text-[#e8dcc4]/85">
          <p>
            {returning
              ? "Your last visit ended in the Ashen Realm. You're back in the light for now. "
              : ""}
            The Ashen Realm is the same world after its fall, and it is <b className="text-[#e8dcc4]">extremely graphic</b>:
          </p>
          <ul className="list-disc space-y-1 pl-5 text-[#e8dcc4]/80">
            <li>Blood and gore everywhere</li>
            <li>Mutilated and dismembered bodies, severed heads, corpses</li>
            <li>Executions and violent deaths in the trials and boss fights</li>
            <li>Red flashes and screen shake (off if your device asks for reduced motion)</li>
          </ul>
          <p className="italic text-[#e8dcc4]/75">Inspired by Dark Souls and Berserk: a ruined, hopeless world of ash, blood and endless dark.</p>
          <p className="text-[#e8dcc4]/70">It is meant for adults. You miss nothing by staying in the light: every story, project and deed is told in the Gilded Realm too. You can return to the light at any shrine, or from the menu.</p>
        </div>
        <label className="mt-4 flex cursor-pointer items-start gap-2 text-sm">
          <input type="checkbox" className="mt-1 accent-[#c42020]" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
          <span>I am 18 or older, and I choose to see graphic violence and gore.</span>
        </label>
        <div className="mt-5 flex flex-wrap justify-end gap-3">
          <button className="rounded-sm border-2 border-[#e8dcc4]/60 px-4 py-2" onClick={onNo} autoFocus>
            Stay in the light (Esc)
          </button>
          <button
            className="rounded-sm border-2 border-[#c42020] bg-[#5a0f0f] px-4 py-2 disabled:cursor-not-allowed disabled:opacity-40"
            disabled={!agreed}
            onClick={() => {
              giveAshenConsent();
              onYes();
            }}
          >
            {returning ? "Return to the Ashen Realm" : "Let the eclipse fall"}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Touch controls                                                      */
/* ------------------------------------------------------------------ */

/**
 * Touch controls: a thumb joystick on the left (drag anywhere in the pad,
 * eight directions) and big action buttons on the right.
 */
export function TouchControls({
  realm,
  onDir,
  onKey,
}: {
  realm: Realm;
  onDir: (key: string, down: boolean) => void;
  onKey: (key: string) => void;
}) {
  const ui = UI[realm];
  const R = 52; // pad radius, px
  const [knob, setKnob] = useState<{ x: number; y: number } | null>(null);
  const held = useRef(new Set<string>());
  const origin = useRef<{ x: number; y: number } | null>(null);

  const setHeld = (next: Set<string>) => {
    for (const k of held.current) if (!next.has(k)) onDir(k, false);
    for (const k of next) if (!held.current.has(k)) onDir(k, true);
    held.current = next;
  };
  const move = (cx: number, cy: number) => {
    const o = origin.current;
    if (!o) return;
    let dx = cx - o.x;
    let dy = cy - o.y;
    const d = Math.hypot(dx, dy);
    if (d > R) {
      dx = (dx / d) * R;
      dy = (dy / d) * R;
    }
    setKnob({ x: dx, y: dy });
    const next = new Set<string>();
    if (d > 12) {
      // eight directions: a key per axis once the thumb leans far enough that way
      const a = Math.atan2(dy, dx);
      const c = Math.cos(a);
      const sn = Math.sin(a);
      if (c > 0.38) next.add("ArrowRight");
      if (c < -0.38) next.add("ArrowLeft");
      if (sn > 0.38) next.add("ArrowDown");
      if (sn < -0.38) next.add("ArrowUp");
    }
    setHeld(next);
  };
  const end = () => {
    origin.current = null;
    setKnob(null);
    setHeld(new Set());
  };
  useEffect(() => () => end(), []); // eslint-disable-line react-hooks/exhaustive-deps

  const style = { borderColor: ui.border, background: `${ui.panel}d0`, color: ui.text, touchAction: "none" as const };
  const tap = (key: string) => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      onKey(key);
    },
  });
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex items-end justify-between p-4 pb-[max(1rem,env(safe-area-inset-bottom))]" style={{ fontFamily: "var(--font-silkscreen)" }}>
      <div
        className="pointer-events-auto relative rounded-full border-2"
        style={{ ...style, width: R * 2 + 24, height: R * 2 + 24, background: `${ui.panel}99` }}
        aria-label="Move"
        role="application"
        onPointerDown={(e) => {
          e.preventDefault();
          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
          const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
          origin.current = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
          move(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => origin.current && move(e.clientX, e.clientY)}
        onPointerUp={end}
        onPointerCancel={end}
      >
        <span
          className="absolute left-1/2 top-1/2 h-14 w-14 rounded-full border-2"
          style={{
            borderColor: ui.accent,
            background: `${ui.accent}40`,
            transform: `translate(calc(-50% + ${knob?.x ?? 0}px), calc(-50% + ${knob?.y ?? 0}px))`,
            transition: knob ? "none" : "transform .12s ease-out",
          }}
        />
      </div>
      <div className="pointer-events-auto flex items-end gap-2">
        <div className="flex flex-col gap-2">
          <button aria-label="Map" className="flex h-11 w-11 select-none items-center justify-center rounded-sm border-2 text-sm active:scale-95" style={style} {...tap("m")}>
            M
          </button>
          <button aria-label="Journal" className="flex h-11 w-11 select-none items-center justify-center rounded-sm border-2 text-sm active:scale-95" style={style} {...tap("j")}>
            J
          </button>
          <button aria-label="Talk to Safa" className="flex h-11 w-11 select-none items-center justify-center rounded-sm border-2 text-sm active:scale-95" style={style} {...tap("f")}>
            ✦
          </button>
        </div>
        <button aria-label="Talk / interact" className="flex h-20 w-20 select-none items-center justify-center rounded-full border-2 text-2xl active:scale-95" style={{ ...style, color: ui.accent, borderColor: ui.accent }} {...tap("e")}>
          E
        </button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Achievements                                                        */
/* ------------------------------------------------------------------ */

export function Achievements({ realm, list, got, onClose }: { realm: Realm; list: Achievement[]; got: Set<string>; onClose: () => void }) {
  const ui = UI[realm];
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" || isAdvance(e.key)) {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  const count = list.filter((a) => got.has(a.id)).length;
  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/50 p-3" onClick={onClose}>
      <div className="flex max-h-full w-full max-w-2xl flex-col rounded-sm border-2" style={panelStyle(realm)} onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Achievements">
        <header className="flex items-center justify-between gap-3 border-b-2 px-4 py-3" style={{ borderColor: ui.border }}>
          <h2 className="text-xl" style={{ fontFamily: head(realm) }}>
            {realm === "gilded" ? "Achievements" : "Deeds in the dark"}
          </h2>
          <span className="text-xs" style={{ color: ui.accent, fontFamily: "var(--font-silkscreen)" }}>
            {count}/{list.length}
          </span>
        </header>
        <ul className="grid gap-2 overflow-y-auto p-4 sm:grid-cols-2">
          {list.map((a) => {
            const on = got.has(a.id);
            return (
              <li key={a.id} className="flex items-start gap-3 rounded-sm border-2 p-2.5" style={{ borderColor: on ? ui.accent : `${ui.border}80`, opacity: on ? 1 : 0.55 }}>
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-sm text-sm" style={{ background: on ? ui.accent : "transparent", color: on ? ui.panel : ui.text, border: `2px solid ${on ? ui.accent : ui.border}` }} aria-hidden>
                  {on ? "★" : "·"}
                </span>
                <span>
                  <span className="block text-sm">{a.name}</span>
                  <span className="block text-xs opacity-70">{a.how}</span>
                </span>
                <span className="sr-only">{on ? "unlocked" : "locked"}</span>
              </li>
            );
          })}
        </ul>
        <p className="border-t-2 px-4 py-2 text-[10px] opacity-60" style={{ borderColor: ui.border, fontFamily: "var(--font-silkscreen)" }}>
          Badges only: every story is in the journal whether you earn them or not.
        </p>
      </div>
    </div>
  );
}
