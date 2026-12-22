import type { Metadata } from "next";
import Link from "next/link";
import { Cinzel, Pixelify_Sans, Silkscreen } from "next/font/google";
import { getBio } from "@/lib/cms-loader";

// the front door: read the CMS on each visit, like the rest of the site
export const runtime = "edge";

const cinzel = Cinzel({ subsets: ["latin"], variable: "--font-cinzel" });
const pixel = Pixelify_Sans({ subsets: ["latin"], variable: "--font-pixel" });
const silkscreen = Silkscreen({ subsets: ["latin"], weight: "400", variable: "--font-silkscreen" });

export async function generateMetadata(): Promise<Metadata> {
  const bio = await getBio();
  return {
    title: bio?.name ? `${bio.name} · Portfolio` : "Portfolio",
    description: "Read the portfolio as a classic website, or play it as a pixel RPG.",
  };
}

/** The welcome page: pick the classic site or the game. */
export default async function Home() {
  const bio = await getBio();
  return (
    <main
      className={`${cinzel.variable} ${pixel.variable} ${silkscreen.variable} relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[#0f0c15] px-5 py-14 text-[#f3ecff]`}
    >
      {/* a faint pixel grid behind everything */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{ backgroundImage: "linear-gradient(#a78bfa 1px, transparent 1px), linear-gradient(90deg, #a78bfa 1px, transparent 1px)", backgroundSize: "24px 24px" }}
      />
      <div aria-hidden className="pointer-events-none absolute left-1/2 top-1/3 h-[480px] w-[480px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#6d28d9] opacity-20 blur-[120px]" />

      <header className="relative text-center">
        {bio?.name && (
          <h1 className="text-3xl tracking-tight md:text-5xl" style={{ fontFamily: "var(--font-cinzel)" }}>
            {bio.name}
          </h1>
        )}
        {bio?.title && <p className="mt-2 text-sm text-[#f3ecff]/60 md:text-base">{bio.title}</p>}
        <p className="mt-10 text-lg md:text-xl">How would you like to see my work?</p>
      </header>

      <nav aria-label="Choose an experience" className="relative mt-8 grid w-full max-w-4xl gap-5 md:grid-cols-2">
        {/* classic */}
        <Link
          href="/classic"
          className="group flex flex-col rounded-xl border border-white/10 bg-[#fafafa] p-7 text-[#111] shadow-2xl transition duration-200 hover:-translate-y-1 hover:shadow-[0_20px_60px_rgba(255,255,255,0.12)] focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-[#a78bfa] motion-reduce:transition-none motion-reduce:hover:translate-y-0"
        >
          <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#111]/45">01 · Classic</span>
          <span className="mt-3 text-2xl font-semibold tracking-tight">The website</span>
          <span className="mt-2 text-sm leading-6 text-[#111]/65">
            A clean, quick portfolio: about, experience, projects, skills and contact. Everything at a glance, in a couple of minutes.
          </span>
          {/* a tiny wireframe of the page */}
          <span aria-hidden className="mt-6 space-y-2 rounded-lg border border-black/10 bg-white p-4">
            <span className="block h-2.5 w-2/5 rounded-full bg-black/80" />
            <span className="block h-2 w-4/5 rounded-full bg-black/15" />
            <span className="block h-2 w-3/5 rounded-full bg-black/15" />
            <span className="mt-3 grid grid-cols-3 gap-2">
              <span className="h-10 rounded-md bg-black/[0.07]" />
              <span className="h-10 rounded-md bg-black/[0.07]" />
              <span className="h-10 rounded-md bg-black/[0.07]" />
            </span>
          </span>
          <span className="mt-6 inline-flex items-center gap-2 text-sm font-medium">
            Open the website <span className="transition group-hover:translate-x-1 motion-reduce:transition-none">→</span>
          </span>
        </Link>

        {/* the game */}
        <Link
          href="/fantasy"
          className="group flex flex-col rounded-sm border-4 border-[#e8bb4c] bg-[#2a1f3d] p-7 text-[#fbf6ea] shadow-[0_0_0_4px_#0f0c15,0_0_0_6px_#6d28d9] transition duration-200 hover:-translate-y-1 hover:shadow-[0_0_0_4px_#0f0c15,0_0_0_6px_#a78bfa,0_20px_60px_rgba(109,40,217,0.45)] focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-8 focus-visible:outline-[#a78bfa] motion-reduce:transition-none motion-reduce:hover:translate-y-0"
          style={{ fontFamily: "var(--font-pixel)" }}
        >
          <span className="text-[11px] uppercase tracking-[0.2em] text-[#e8bb4c]" style={{ fontFamily: "var(--font-silkscreen)" }}>
            02 · The game
          </span>
          <span className="mt-3 text-2xl" style={{ fontFamily: "var(--font-cinzel)" }}>
            The Chronicle
          </span>
          <span className="mt-2 text-sm leading-6 text-[#fbf6ea]/75">
            Walk the road of my career as a pixel RPG: talk to its people, collect the relics, win the trials. About ten minutes, or sit back and watch it as a tour.
          </span>
          {/* a tiny pixel road */}
          <span aria-hidden className="mt-6 block rounded-sm border-2 border-[#4c3b6b] bg-[#ecdca8] p-3">
            <span className="flex items-end justify-between">
              {["#6d28d9", "#e8bb4c", "#6d28d9", "#a78bfa", "#e8bb4c"].map((c, i) => (
                <span key={i} className="flex flex-col items-center">
                  <span className="block h-4 w-4" style={{ background: c }} />
                  <span className="block h-2 w-1 bg-[#8b6b3e]" />
                </span>
              ))}
            </span>
            <span className="mt-2 block h-2 w-full bg-[#b9a6d8]" />
          </span>
          <span className="mt-6 inline-flex items-center gap-2 text-sm" style={{ fontFamily: "var(--font-silkscreen)" }}>
            ▶ Start the adventure
          </span>
          <span className="mt-3 text-[11px] leading-5 text-[#fbf6ea]/55">
            It begins in the bright Gilded Realm. A darker realm exists, but only opens if you choose it, behind a content warning.
          </span>
        </Link>
      </nav>

      <p className="relative mt-10 text-center text-xs text-[#f3ecff]/40">Both tell the same story, from the same up-to-date content.</p>
    </main>
  );
}
