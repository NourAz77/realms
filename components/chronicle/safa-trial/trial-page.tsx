"use client";

/** /fantasy/style-test/fairy-2: Safa, second trial. The first trial page stays as it was. */

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { SafaPortrait, type SafaLook } from "./portrait";
import { PixelArt } from "./pixelate";
import { SAFA_LOOKS } from "./looks";

const PICK_KEY = "chronicle-safa-trial-2";

function LookCard({ look, picked, onPick }: { look: SafaLook; picked: boolean; onPick: () => void }) {
  // the hidden plain version (no glow or sparkles) that the pixel art is made from
  const [src, setSrc] = useState<SVGSVGElement | null>(null);
  const holder = useRef<HTMLSpanElement>(null);
  useEffect(() => setSrc((holder.current?.firstElementChild as SVGSVGElement | null) ?? null), []);
  return (
    <article className="space-y-4 rounded-md border-2 p-5" style={{ background: "#1e1830", borderColor: picked ? "#f5c04a" : "#3b2f5c" }}>
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-2xl" style={{ fontFamily: "var(--font-cinzel)" }}>
          {look.name}
        </h2>
        <button
          onClick={onPick}
          className="shrink-0 rounded-sm border-2 px-3 py-1 text-[11px]"
          style={{ borderColor: picked ? "#f5c04a" : "#ffffff30", color: picked ? "#f5c04a" : "#f4ecd8", fontFamily: "var(--font-silkscreen)" }}
          aria-pressed={picked}
        >
          {picked ? "✓ Closest to her" : "Closest to her?"}
        </button>
      </div>
      <p className="text-sm italic opacity-80">{look.tagline}</p>
      <div className="grid items-end gap-4 sm:grid-cols-[1.25fr_1fr]">
        <figure className="space-y-1">
          <div className="overflow-hidden rounded-sm" style={{ background: "radial-gradient(circle at 50% 40%, #3a2f58, #16111f)" }}>
            <SafaPortrait look={look} className="block h-auto w-full" />
          </div>
          <figcaption className="text-xs opacity-60">Illustration</figcaption>
        </figure>
        <div className="space-y-3">
          <figure className="space-y-1">
            <div className="flex justify-center rounded-sm p-2" style={{ background: "#fbf6ea" }}>
              <PixelArt svg={src} width={64} scale={3} />
            </div>
            <figcaption className="text-xs opacity-60">Pixel portrait, 64 px wide (dialogue)</figcaption>
          </figure>
          <figure className="space-y-1">
            <div className="flex items-end justify-center gap-4 rounded-sm p-2" style={{ background: "#120d0c" }}>
              <PixelArt svg={src} width={40} scale={3} colors={16} />
              <PixelArt svg={src} width={24} scale={3} colors={12} />
            </div>
            <figcaption className="text-xs opacity-60">40 px and 24 px, on the dark realm&rsquo;s ground</figcaption>
          </figure>
        </div>
      </div>
      <div className="hidden" aria-hidden>
        <span ref={holder}>
          <SafaPortrait look={look} forPixel />
        </span>
      </div>
    </article>
  );
}

export function SafaTrialPage() {
  const [pick, setPick] = useState<string | null>(null);
  useEffect(() => {
    try {
      setPick(localStorage.getItem(PICK_KEY));
    } catch {
      // ignore
    }
  }, []);
  const choose = (id: string) => {
    setPick(id);
    try {
      localStorage.setItem(PICK_KEY, id);
    } catch {
      // private mode
    }
  };

  return (
    <main className="min-h-screen px-4 py-8 md:px-8" style={{ background: "#14101c", color: "#f4ecd8", fontFamily: "var(--font-garamond)" }}>
      <div className="mx-auto max-w-6xl space-y-8">
        <header className="max-w-3xl space-y-4">
          <div className="flex flex-wrap gap-4 text-xs opacity-70" style={{ fontFamily: "var(--font-silkscreen)" }}>
            <Link href="/fantasy/style-test" className="hover:opacity-100">
              ← Style test
            </Link>
            <Link href="/fantasy/style-test/fairy" className="hover:opacity-100">
              First trial (kept) →
            </Link>
          </div>
          <p className="text-xs uppercase tracking-[0.3em] text-[#ffb3c8]" style={{ fontFamily: "var(--font-silkscreen)" }}>
            Companion · second trial
          </p>
          <h1 className="text-4xl md:text-5xl" style={{ fontFamily: "var(--font-cinzel)", textShadow: "0 0 24px rgba(255,179,200,.35)" }}>
            Safa, drawn again
          </h1>
          <p className="opacity-85">
            The first trial built her from tiny random pixels, and a face that small can&rsquo;t hold a likeness. This time she&rsquo;s drawn as a real illustration first,
            on her own proportions, and the pixel art is made from that drawing.
          </p>
          <p className="text-sm opacity-70">
            Drawn from her: wide-set dark almond eyes with heavy lids that dip a little at the outer corners, straight low brows half under the fringe, full soft
            cheeks and a short round chin, a small round nose, very full lips with a clear cupid&rsquo;s bow, crescent eyes when she grins, and the shaggy cut with
            see-through curtain bangs that hug her cheeks and flick out at the ends.
          </p>
        </header>

        <div className="grid gap-6 lg:grid-cols-2">
          {SAFA_LOOKS.map((look) => (
            <LookCard key={look.id} look={look} picked={pick === look.id} onPick={() => choose(look.id)} />
          ))}
        </div>
      </div>
    </main>
  );
}
