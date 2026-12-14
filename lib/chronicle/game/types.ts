import type { Realm } from "../palette";
import type { MapId, TownId } from "./world";

/** One experience, as a town tells it. */
export interface ChapterData {
  company: string;
  position: string;
  period: string;
  description: string;
  achievements: string[];
  technologies: string[];
  link?: string;
}

export interface RelicData {
  id: string;
  title: string;
  description: string;
  metrics: string[];
  technologies: string[];
  link?: string;
}

export interface EducationData {
  id: string;
  school: string;
  degree: string;
  field: string;
  period: string;
  description: string;
  /** EQF level, credits, place */
  extra: string[];
  url?: string;
}

export interface TownInfo {
  id: TownId;
  /** CMS overrides (World tab) */
  name?: string;
  ashenName?: string;
  npcName?: string;
  ashenNpcName?: string;
  lines?: { gilded?: string[]; ashen?: string[] };
  /** Hero level on reaching this town: years into the career at that role's start. */
  level: number;
  chapter: ChapterData | null;
  /** Relic ids found in this town, in CMS order. */
  relics: string[];
}

/** Everything the game needs from the CMS. */
export interface GameData {
  name: string;
  title: string;
  years: number;
  intro: string;
  stats: Array<{ value: string; label: string; description?: string }>;
  skills: Array<{ label: string; items: string[] }>;
  education: EducationData[];
  towns: Record<TownId, TownInfo>;
  relics: RelicData[];
  /** The same public links /classic shows. */
  contact: { email?: string; github?: string; linkedin?: string };
}

export interface Link {
  href: string;
  label: string;
}

export interface JournalEntry {
  id: string;
  title: string;
  lines: string[];
  link?: Link;
}

/** The optional mini-games and bosses (the Bracket Brawl has its own action). */
export type GameId = "scry" | "tavern" | "riddles" | "deploy" | "wraith";

export interface Item {
  id: string;
  name: string;
  kind: "scroll" | "relic" | "trophy";
  description: string;
  link?: Link;
}

export type Action =
  | { type: "journal"; id: string }
  | { type: "item"; id: string }
  | { type: "flag"; id: string }
  | { type: "brawl" }
  | { type: "play"; game: GameId }
  | { type: "realm" }
  | { type: "link"; href: string }
  | { type: "talk"; id: string }
  | { type: "travel"; to: MapId; spawn: string };

export interface Choice {
  label: string;
  actions: Action[];
}

export interface Conversation {
  speaker: string;
  pages: string[];
  /** Run when the conversation finishes (before any choice actions). */
  actions?: Action[];
  /** Shown on the last page. */
  choices?: Choice[];
}

export interface SaveState {
  realm: Realm;
  hood: boolean;
  journal: string[];
  items: string[];
  flags: Record<string, boolean>;
  /** towns entered at least once */
  visited: string[];
  /** where to wake up: a map and one of its spawns */
  map: MapId;
  spawn: string;
}

export const EMPTY_SAVE: SaveState = { realm: "gilded", hood: false, journal: [], items: [], flags: {}, visited: [], map: "overworld", spawn: "start" };
