/**
 * What each optional challenge is called, what you win, and how it's offered.
 * The deed text always comes from the CMS (see feats.ts).
 */

import type { Realm } from "../palette";
import { feats, type Feats } from "./feats";
import type { GameData, GameId } from "./types";

export interface GameInfo {
  id: GameId;
  title: string;
  boss: boolean;
  trophy: string;
  trophyText: string;
  /** who offers it, per realm */
  speaker: Record<Realm, string>;
  intro: (f: Feats, realm: Realm) => string[];
  /** the real deed behind it, for the journal */
  deed: (f: Feats, d: GameData) => string[];
}

export const GAMES: Record<GameId, GameInfo> = {
  scry: {
    id: "scry",
    title: "The Scrying Eye",
    boss: false,
    trophy: "The Eye's Favour",
    trophyText: "A shard of the crystal, still warm. The vault trusts you with its checks.",
    speaker: { gilded: "The Scrying Crystal", ashen: "The All-Seeing Eye" },
    intro: (f, r) =>
      r === "ashen"
        ? ["The Eye turns to you. Checks crawl past on the belt, and some of them lie.", "Burn the forgeries before they reach the vault: wrong seal, or an amount that doesn't match its words. Let the true ones through."]
        : [
            `The crystal reads the kingdom's checks${f.scan?.scanners ? `, fed by ${f.scan.scanners} scanners at once` : ""}. Will you read with it?`,
            "Reject the forgeries (a seal that isn't the treasury's, or an amount that doesn't match its words) and let the true checks pass.",
          ],
    deed: (f) => (f.scan ? [f.scan.line] : []),
  },
  tavern: {
    id: "tavern",
    title: "Tavern Rush",
    boss: false,
    trophy: "The Oracle's Ladle",
    trophyText: "Given by the tavern for serving every guest exactly what the oracle saw.",
    speaker: { gilded: "The Tavern", ashen: "The Plague Kitchen" },
    intro: (f, r) =>
      r === "ashen"
        ? ["The kitchen still runs. The guests are hungry, and they are not alive.", "The oracle whispers what each one wants. Remember it, then serve it. Fast."]
        : [
            "The tavern is full and the oracle on the bar knows what every guest will love before they do.",
            `Watch what it recommends, remember it, and serve it.${f.oracle?.accuracy ? ` The real oracle got it right ${f.oracle.accuracy} of the time. Can you?` : ""}`,
          ],
    deed: (f) => (f.oracle?.line ? [f.oracle.line, ...(f.oracle.accuracy ? [`Recommendation accuracy: ${f.oracle.accuracy}`] : [])] : []),
  },
  riddles: {
    id: "riddles",
    title: "Sage's Riddles",
    boss: false,
    trophy: "The Sage's Laurel",
    trophyText: "Woven from the bench where recruits become engineers.",
    speaker: { gilded: "The Sage", ashen: "The Blind Sage" },
    intro: (f, r) =>
      r === "ashen"
        ? ["Five recruits kneel in the mud. Answer my riddles and they walk free.", "Answer wrong, and the sergeant answers for you."]
        : [`Five recruits wait to graduate.${f.students ? ` ${f.students.count} have walked out of here before them.` : ""}`, "Answer my riddles, one per recruit. Mind the sand in the glass."],
    deed: (f) => (f.students ? [f.students.line] : []),
  },
  deploy: {
    id: "deploy",
    title: "The Deploy Beast",
    boss: true,
    trophy: "Heart of the Deploy Beast",
    trophyText: "It still ticks. Every tick a pipeline stage, never a manual step again.",
    speaker: { gilded: "The Beast's Gate", ashen: "The Beast's Pen" },
    intro: (f, r) => [
      r === "ashen" ? "Something heavy throws itself against the bars. The gate is slick." : "Behind the portcullis, a beast of gears and slow, manual steps paces back and forth.",
      f.deploy
        ? `Its strength is the deploy time: ${f.deploy.from} minutes. Strike each pipeline stage as it lights up and bring it down to ${f.deploy.to}.`
        : "Strike each pipeline stage as it lights up to bring it down.",
    ],
    deed: (f) => (f.deploy ? [f.deploy.line] : []),
  },
  wraith: {
    id: "wraith",
    title: "The Sluggard Wraith",
    boss: true,
    trophy: "The Wraith's Hourglass",
    trophyText: "The sand in it falls fast now.",
    speaker: { gilded: "The Old Well", ashen: "The Well" },
    intro: (f, r) => [
      r === "ashen" ? "Something bloated breathes at the bottom of the well. Everything near it rots, slowly." : "A slow, grey shape coils at the bottom of the well. Every page near it takes an age to load.",
      f.load
        ? `Its life is the load time: ${f.load.from}s. Dodge its heavy loads and shoot it down to ${f.load.to}s.`
        : "Dodge its heavy loads and shoot it down.",
    ],
    deed: (f) => (f.load ? [f.load.line] : []),
  },
};

export const GAME_IDS = Object.keys(GAMES) as GameId[];
export { feats };
