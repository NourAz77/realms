"use client";

/** Launch any trial or boss directly, in either realm, without walking there. */

import { useEffect, useState } from "react";
import Link from "next/link";
import type { Realm } from "@/lib/chronicle/palette";
import { feats as readFeats, GAME_IDS, GAMES } from "@/lib/chronicle/game/minigames";
import type { GameData, GameId } from "@/lib/chronicle/game/types";
import { MINIGAMES } from "./minigames";
import { useAshenGate } from "./ashen-gate";

export function GamesPreview({ data }: { data: GameData }) {
  const [realm, setRealm] = useState<Realm>("gilded");
  const gate = useAshenGate();
  const [open, setOpen] = useState<GameId | null>(null);
  const [last, setLast] = useState<string | null>(null);
  const [reduced, setReduced] = useState(false);
  useEffect(() => setReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches), []);
  const f = readFeats(data);
  const Mini = open ? MINIGAMES[open] : null;

  return (
    <main className="min-h-screen px-4 py-8 md:px-8" style={{ background: "#14101c", color: "#f4ecd8", fontFamily: "var(--font-garamond)" }}>
      <div className="mx-auto max-w-4xl space-y-6">
        <Link href="/fantasy/style-test" className="text-xs opacity-60 hover:opacity-100" style={{ fontFamily: "var(--font-silkscreen)" }}>
          ← Style test
        </Link>
        <h1 className="text-4xl" style={{ fontFamily: "var(--font-cinzel)" }}>
          Trials and bosses
        </h1>
        <p className="opacity-80">Phase 4: every optional challenge, launchable directly. In the game they&rsquo;re found in their towns.</p>
        <div className="flex gap-2 text-xs" style={{ fontFamily: "var(--font-silkscreen)" }}>
          {(["gilded", "ashen"] as Realm[]).map((r) => (
            <button key={r} onClick={() => (r === "ashen" ? gate.request(() => setRealm("ashen")) : setRealm(r))} className="rounded-sm border-2 px-3 py-1.5" style={{ borderColor: realm === r ? "#a78bfa" : "#ffffff30" }}>
              {r === "gilded" ? "☀ Gilded" : "🩸 Ashen"}
            </button>
          ))}
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {GAME_IDS.map((id) => {
            const g = GAMES[id];
            return (
              <button key={id} onClick={() => setOpen(id)} className="space-y-1 rounded-md border-2 p-4 text-left hover:border-violet-400" style={{ borderColor: "#ffffff25", background: "#1b1526" }}>
                <p className="text-xs uppercase tracking-widest opacity-60" style={{ fontFamily: "var(--font-silkscreen)" }}>
                  {g.boss ? "Boss" : "Trial"}
                </p>
                <p className="text-2xl" style={{ fontFamily: "var(--font-cinzel)" }}>
                  {g.title}
                </p>
                <p className="text-sm opacity-75">{g.deed(f, data)[0] ?? "No metric found in the CMS."}</p>
              </button>
            );
          })}
        </div>
        {last && <p className="text-sm opacity-70">Last result: {last}</p>}
      </div>
      {gate.modal}
      {Mini && open && (
        <Mini
          realm={realm}
          hood={false}
          reduced={reduced}
          data={data}
          feats={f}
          onExit={(r) => {
            setLast(`${GAMES[open].title}: ${r}`);
            setOpen(null);
          }}
        />
      )}
    </main>
  );
}
