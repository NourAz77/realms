/**
 * Achievements: badges for real milestones in a playthrough. They only mark
 * what you've done; nothing is ever hidden behind them (every story is still
 * in the journal and on /classic).
 */

import type { GameData, SaveState } from "./types";
import { TOWN_ORDER } from "./world";
import { GAME_IDS, GAMES } from "./minigames";

export interface Achievement {
  id: string;
  name: string;
  /** how it's earned, shown even while locked */
  how: string;
  done: (s: SaveState, ctx: { journalTotal: number; data: GameData }) => boolean;
}

const won = (s: SaveState, id: string) => !!s.flags[`won-${id}`];

export const ACHIEVEMENTS: Achievement[] = [
  { id: "first-steps", name: "First Steps", how: "Reach your first town.", done: (s) => s.visited.some((v) => v !== "overworld") },
  { id: "long-road", name: "The Long Road", how: "Visit all seven places along the road.", done: (s) => TOWN_ORDER.every((t) => s.visited.includes(t)) },
  { id: "first-page", name: "First Page", how: "Write the first entry in your journal.", done: (s) => s.journal.length > 0 },
  {
    id: "archivist",
    name: "Archivist",
    how: "Discover every entry of the chronicle.",
    done: (s, c) => c.journalTotal > 0 && s.journal.length >= c.journalTotal,
  },
  {
    id: "relic-hunter",
    name: "Relic Hunter",
    how: "Collect every relic.",
    done: (s, c) => c.data.relics.length > 0 && c.data.relics.every((r) => s.items.includes(`relic-${r.id}`)),
  },
  { id: "champion", name: "Champion of the Arena", how: "Win the Bracket Brawl.", done: (s) => !!s.flags.brawlWon },
  ...GAME_IDS.map<Achievement>((g) => ({
    id: `won-${g}`,
    name: GAMES[g].boss ? `Slayer · ${GAMES[g].title.replace(/^The /, "")}` : `Trial · ${GAMES[g].title.replace(/^The /, "")}`,
    how: GAMES[g].boss ? `Defeat ${GAMES[g].title}.` : `Win ${GAMES[g].title}.`,
    done: (s) => won(s, g),
  })),
  {
    id: "all-trials",
    name: "Legend",
    how: "Win every trial and defeat every boss.",
    done: (s) => !!s.flags.brawlWon && GAME_IDS.every((g) => won(s, g)),
  },
  { id: "two-realms", name: "Both Realms", how: "Walk in the Ashen Realm, and return to the light.", done: (s) => s.journal.includes("eclipse") && s.realm === "gilded" },
  { id: "told", name: "The Tale, Told", how: "Watch the whole road as a tour (Menu · Auto-travel).", done: (s) => !!s.flags.toured },
];

export function unlocked(s: SaveState, ctx: { journalTotal: number; data: GameData }): Set<string> {
  return new Set(ACHIEVEMENTS.filter((a) => a.done(s, ctx)).map((a) => a.id));
}
