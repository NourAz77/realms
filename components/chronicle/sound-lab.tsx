"use client";

/**
 * Phase 5 sound lab: every sound in the game with a few versions each. Play
 * them in either realm, choose one per sound, and copy the picks.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { Realm } from "@/lib/chronicle/palette";
import { Synth } from "@/lib/chronicle/audio/synth";
import { PICKS_KEY, SOUND_GROUPS, SOUNDS, type SoundOption, type SoundSlot } from "@/lib/chronicle/audio/catalog";
import { useAshenGate } from "./ashen-gate";

type Picks = Record<string, string>;

const THEME = {
  gilded: { bg: "#14101c", card: "#1e1830", border: "#3b2f5c", accent: "#a78bfa", gold: "#f5c04a", text: "#f4ecd8" },
  ashen: { bg: "#0d0b0a", card: "#171110", border: "#3a1414", accent: "#c42020", gold: "#c42020", text: "#e8dcc4" },
};

export function SoundLab() {
  const [realm, setRealm] = useState<Realm>("gilded");
  const gate = useAshenGate();
  const [picks, setPicks] = useState<Picks>({});
  const [volume, setVolume] = useState(0.6);
  const [playing, setPlaying] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const synth = useRef<Synth | null>(null);
  const stopMusic = useRef<(() => void) | null>(null);
  const [musicOn, setMusicOn] = useState<string | null>(null);
  const t = THEME[realm];

  useEffect(() => {
    try {
      const raw = localStorage.getItem(PICKS_KEY);
      if (raw) setPicks(JSON.parse(raw));
    } catch {
      // ignore a broken save
    }
    return () => stopMusic.current?.();
  }, []);

  const audio = useCallback(() => {
    if (!synth.current) synth.current = new Synth();
    if (synth.current.ctx.state === "suspended") void synth.current.ctx.resume();
    synth.current.setVolume(volume);
    return synth.current;
  }, [volume]);

  useEffect(() => synth.current?.setVolume(volume), [volume]);

  const play = (slot: SoundSlot, opt: SoundOption) => {
    const s = audio();
    const key = `${slot.id}:${opt.id}`;
    if (slot.music) {
      stopMusic.current?.();
      stopMusic.current = null;
      if (musicOn === key) {
        setMusicOn(null);
        return;
      }
      const stop = opt.play(s, slot.music);
      if (typeof stop === "function") stopMusic.current = stop;
      setMusicOn(key);
      return;
    }
    opt.play(s, slot.sameInBothRealms ? "gilded" : realm);
    setPlaying(key);
    window.setTimeout(() => setPlaying((p) => (p === key ? null : p)), 400);
  };

  const choose = (slot: SoundSlot, opt: SoundOption) => {
    const next = { ...picks, [slot.id]: opt.id };
    setPicks(next);
    try {
      localStorage.setItem(PICKS_KEY, JSON.stringify(next));
    } catch {
      // private mode: picks last for this visit only
    }
  };

  const pickedCount = SOUNDS.filter((s) => picks[s.id]).length;
  const summary = SOUNDS.map((s) => {
    const o = s.options.find((x) => x.id === picks[s.id]);
    return `${s.name}: ${o ? o.name : "(not chosen)"}`;
  }).join("\n");

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <main className="min-h-screen px-4 py-8 transition-colors md:px-8" style={{ background: t.bg, color: t.text, fontFamily: "var(--font-garamond)" }}>
      <div className="mx-auto max-w-5xl space-y-8">
        <header className="space-y-4">
          <Link href="/fantasy/style-test" className="text-xs opacity-60 hover:opacity-100" style={{ fontFamily: "var(--font-silkscreen)" }}>
            ← Style test
          </Link>
          <p className="text-xs uppercase tracking-[0.3em]" style={{ color: t.accent, fontFamily: "var(--font-silkscreen)" }}>
            The Chronicle · Phase 5
          </p>
          <h1 className="text-4xl" style={{ fontFamily: "var(--font-cinzel)" }}>
            Sound samples
          </h1>
          <p className="max-w-3xl opacity-80">
            Every sound in the game, with a few versions each. Press ▶ to listen and <b>Choose</b> the one you like. Switch the realm to hear how each version
            changes in the dark: lower, minor and grittier. Everything is generated live in the browser, so there are no audio files, and any sound can still be
            tuned. Your picks are saved in this browser.
          </p>
          <div className="flex flex-wrap items-center gap-3 text-xs" style={{ fontFamily: "var(--font-silkscreen)" }}>
            {(["gilded", "ashen"] as Realm[]).map((r) => (
              <button
                key={r}
                onClick={() => (r === "ashen" ? gate.request(() => setRealm("ashen")) : setRealm(r))}
                className="rounded-sm border-2 px-3 py-1.5"
                style={{ borderColor: realm === r ? t.accent : "#ffffff30" }}
                aria-pressed={realm === r}
              >
                {r === "gilded" ? "☀ Gilded" : "🩸 Ashen"}
              </button>
            ))}
            <label className="ml-2 flex items-center gap-2">
              Volume
              <input type="range" min={0} max={1} step={0.05} value={volume} onChange={(e) => setVolume(Number(e.target.value))} style={{ accentColor: t.accent }} />
            </label>
            {musicOn && (
              <button
                className="rounded-sm border-2 px-3 py-1.5"
                style={{ borderColor: t.accent }}
                onClick={() => {
                  stopMusic.current?.();
                  stopMusic.current = null;
                  setMusicOn(null);
                }}
              >
                ■ Stop music
              </button>
            )}
            <span className="opacity-60">
              {pickedCount}/{SOUNDS.length} chosen
            </span>
          </div>
        </header>

        {SOUND_GROUPS.map((group) => (
          <section key={group} className="space-y-3">
            <h2 className="text-2xl" style={{ fontFamily: "var(--font-cinzel)" }}>
              {group === "Safa" ? "Safa" : group}
            </h2>
            <div className="grid gap-4 md:grid-cols-2">
              {SOUNDS.filter((s) => s.group === group).map((slot) => (
                <article key={slot.id} className="space-y-3 rounded-md border-2 p-4" style={{ background: t.card, borderColor: t.border }}>
                  <div>
                    <h3 className="text-lg" style={{ fontFamily: "var(--font-pixel)" }}>
                      {slot.name}
                      {slot.music && (
                        <span className="ml-2 align-middle text-[10px] uppercase tracking-widest opacity-60" style={{ fontFamily: "var(--font-silkscreen)" }}>
                          {slot.music} · loops
                        </span>
                      )}
                    </h3>
                    <p className="text-sm opacity-70">{slot.when}</p>
                  </div>
                  <ul className="space-y-2">
                    {slot.options.map((opt) => {
                      const key = `${slot.id}:${opt.id}`;
                      const chosen = picks[slot.id] === opt.id;
                      const active = playing === key || musicOn === key;
                      return (
                        <li
                          key={opt.id}
                          className="flex items-center gap-3 rounded-sm border px-3 py-2"
                          style={{ borderColor: chosen ? t.gold : "#ffffff18", background: chosen ? `${t.gold}14` : "transparent" }}
                        >
                          <button
                            onClick={() => play(slot, opt)}
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 text-sm transition-transform"
                            style={{ borderColor: t.accent, background: active ? t.accent : "transparent", color: active ? t.bg : t.text, transform: active ? "scale(1.08)" : "none" }}
                            aria-label={`${slot.music && musicOn === key ? "Stop" : "Play"} ${slot.name}: ${opt.name}`}
                          >
                            {slot.music && musicOn === key ? "■" : "▶"}
                          </button>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm" style={{ fontFamily: "var(--font-pixel)" }}>
                              {opt.name}
                            </p>
                            <p className="text-xs opacity-65">{opt.note}</p>
                          </div>
                          <button
                            onClick={() => choose(slot, opt)}
                            className="shrink-0 rounded-sm border-2 px-2.5 py-1 text-[11px]"
                            style={{ borderColor: chosen ? t.gold : "#ffffff30", color: chosen ? t.gold : t.text, fontFamily: "var(--font-silkscreen)" }}
                            aria-pressed={chosen}
                          >
                            {chosen ? "✓ Chosen" : "Choose"}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </article>
              ))}
            </div>
          </section>
        ))}

        <section className="space-y-3 rounded-md border-2 p-5" style={{ background: t.card, borderColor: t.border }}>
          <h2 className="text-2xl" style={{ fontFamily: "var(--font-cinzel)" }}>
            Your picks
          </h2>
          <pre className="whitespace-pre-wrap text-sm leading-6 opacity-90" style={{ fontFamily: "var(--font-pixel)" }}>
            {summary}
          </pre>
          <button onClick={copy} className="rounded-sm border-2 px-3 py-1.5 text-xs" style={{ borderColor: t.accent, fontFamily: "var(--font-silkscreen)" }}>
            {copied ? "Copied" : "Copy picks"}
          </button>
          <p className="text-xs opacity-60">Paste the list back to me (or just tell me) and those become the game&rsquo;s sounds.</p>
        </section>
      </div>
      {gate.modal}
    </main>
  );
}
