"use client";

/**
 * Test page only (not a feature): choose which background music the game
 * plays in this browser, per realm, instead of the random pick.
 */

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { drawFairy, type FairyVersion } from "@/lib/chronicle/fairy";
import { SAFA_CHOICES, SAFA_DEFAULT, SAFA_TEST_KEY, safaTestId } from "@/lib/chronicle/game/safa";
import type { Realm } from "@/lib/chronicle/palette";
import { MUSIC_TEST_KEY, musicOptions, musicTest, type MusicTest } from "@/lib/chronicle/game/sfx";

const REALMS: Array<{ id: Realm; name: string; note: string }> = [
  { id: "gilded", name: "Gilded Realm", note: "Plays while you explore in the light." },
  { id: "ashen", name: "Ashen Realm", note: "Plays after the eclipse (behind the content warning)." },
];

/** a small animated preview of one Safa version */
function SafaSprite({ v }: { v: FairyVersion }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    const draw = (t: number) => {
      ctx.fillStyle = "#ecdca8";
      ctx.fillRect(0, 0, 40, 36);
      drawFairy(ctx, v, { x: 20, y: 31, left: false, t, reduced, ashen: false });
      if (!reduced) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [v]);
  return <canvas ref={ref} width={40} height={36} className="shrink-0 rounded-sm" style={{ imageRendering: "pixelated", width: 80, height: 72 }} aria-hidden />;
}

export function MusicTestPage() {
  const [test, setTest] = useState<MusicTest>({});
  const [safa, setSafa] = useState<string>(SAFA_DEFAULT);
  useEffect(() => {
    setTest(musicTest());
    setSafa(safaTestId() ?? SAFA_DEFAULT);
  }, []);
  const chooseSafa = (id: string) => {
    setSafa(id);
    try {
      if (id === SAFA_DEFAULT) localStorage.removeItem(SAFA_TEST_KEY);
      else localStorage.setItem(SAFA_TEST_KEY, id);
    } catch {
      /* private mode */
    }
  };

  const save = (next: MusicTest) => {
    setTest(next);
    try {
      const clean = Object.fromEntries(Object.entries(next).filter(([, v]) => v));
      if (Object.keys(clean).length === 0) localStorage.removeItem(MUSIC_TEST_KEY);
      else localStorage.setItem(MUSIC_TEST_KEY, JSON.stringify(clean));
    } catch {
      /* private mode */
    }
  };

  const row = (checked: boolean) => ({
    borderColor: checked ? "#a78bfa" : "#3b2f52",
    background: checked ? "#2a2040" : "transparent",
  });

  return (
    <main className="min-h-screen bg-[#1a1424] px-4 py-10 text-[#f3ecff]" style={{ fontFamily: "var(--font-garamond)" }}>
      <div className="mx-auto max-w-3xl">
        <p className="text-xs uppercase tracking-[0.3em] text-[#a78bfa]" style={{ fontFamily: "var(--font-silkscreen)" }}>
          Test page · not a feature
        </p>
        <h1 className="mt-2 text-3xl" style={{ fontFamily: "var(--font-cinzel)" }}>
          Background music
        </h1>
        <p className="mt-2 text-sm opacity-75">
          Each realm normally picks one piece at random per visit. Force one here to test it. It&apos;s saved in this browser only; visitors always get
          the random pick.
        </p>

        <label className="mt-6 flex cursor-pointer items-center gap-3 rounded-sm border-2 p-3" style={row(!!test.off)}>
          <input type="checkbox" className="accent-[#a78bfa]" checked={!!test.off} onChange={(e) => save({ ...test, off: e.target.checked })} />
          <span style={{ fontFamily: "var(--font-pixel)" }}>No music (sound effects only)</span>
        </label>

        <div className="mt-6 grid gap-6 md:grid-cols-2" style={{ opacity: test.off ? 0.4 : 1 }}>
          {REALMS.map((r) => {
            const current = test[r.id] ?? "";
            return (
              <fieldset key={r.id} className="space-y-2" disabled={!!test.off}>
                <legend className="mb-1">
                  <span className="text-xl" style={{ fontFamily: "var(--font-cinzel)" }}>
                    {r.name}
                  </span>
                  <span className="block text-xs opacity-60">{r.note}</span>
                </legend>
                {[{ id: "", name: "Random", note: "The normal behaviour." }, ...musicOptions(r.id)].map((o) => (
                  <label key={o.id || "random"} className="flex cursor-pointer items-start gap-3 rounded-sm border-2 p-2.5" style={row(current === o.id)}>
                    <input
                      type="radio"
                      name={`music-${r.id}`}
                      className="mt-1 accent-[#a78bfa]"
                      checked={current === o.id}
                      onChange={() => save({ ...test, [r.id]: o.id || undefined })}
                    />
                    <span>
                      <span className="block text-sm" style={{ fontFamily: "var(--font-pixel)" }}>
                        {o.name}
                      </span>
                      <span className="block text-xs opacity-70">{o.note}</span>
                    </span>
                  </label>
                ))}
              </fieldset>
            );
          })}
        </div>

        <h2 className="mt-12 text-3xl" style={{ fontFamily: "var(--font-cinzel)" }}>
          Safa
        </h2>
        <p className="mt-2 text-sm opacity-75">
          Which version of Safa flies with the hero. The default is Rose Ember from the new trial. Saved in this browser only.
        </p>
        <fieldset className="mt-4 grid gap-2 sm:grid-cols-2">
          <legend className="sr-only">Safa version</legend>
          {SAFA_CHOICES.map(({ v, trial }) => (
            <label key={v.id} className="flex cursor-pointer items-center gap-3 rounded-sm border-2 p-2" style={row(safa === v.id)}>
              <input type="radio" name="safa" className="accent-[#a78bfa]" checked={safa === v.id} onChange={() => chooseSafa(v.id)} />
              <SafaSprite v={v} />
              <span>
                <span className="block text-sm" style={{ fontFamily: "var(--font-pixel)" }}>
                  {v.name.replace(/^[A-E] · /, "")}
                  {v.id === SAFA_DEFAULT ? " (default)" : ""}
                </span>
                <span className="block text-xs opacity-70">{trial}</span>
              </span>
            </label>
          ))}
        </fieldset>

        <div className="mt-8 flex flex-wrap items-center gap-3 text-sm" style={{ fontFamily: "var(--font-silkscreen)" }}>
          <Link href="/fantasy" className="rounded-sm border-2 border-[#a78bfa] px-3 py-1.5 text-[#a78bfa]">
            ▶ Open the game
          </Link>
          <button
            className="opacity-70 underline"
            onClick={() => {
              save({});
              chooseSafa(SAFA_DEFAULT);
            }}
          >
            Reset everything
          </button>
          <Link href="/fantasy/style-test/sounds" className="opacity-70 underline">
            Sound samples
          </Link>
        </div>
        <p className="mt-4 text-xs opacity-60">The choice applies when the game page loads. If the game is already open in another tab, reload it.</p>
      </div>
    </main>
  );
}
