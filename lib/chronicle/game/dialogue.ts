/**
 * What every NPC and object says, in both realms. All facts come from GameData
 * (the CMS); only the framing is written here. Interact ids look like
 * "herald", "chapter:arena", "folk:guild:1", "relic:<project id>", "edu:0".
 */

import type { Realm } from "../palette";
import { MAPS } from "./maps";
import type { Choice, Conversation, GameData, GameId, Item, JournalEntry, RelicData, SaveState, TownInfo } from "./types";
import { feats, GAME_IDS, GAMES } from "./minigames";
import { TOWN_ORDER, type TownId } from "./world";

const firstName = (d: GameData) => d.name.split(" ")[0];

function sentences(text: string, n: number) {
  const parts = text.match(/[^.!?]+[.!?]+/g) ?? [text];
  return parts.slice(0, n).join(" ").trim();
}

const dot = (s: string) => (/[.!?…]$/.test(s.trim()) ? s.trim() : `${s.trim()}.`);
const find = (list: string[], re: RegExp) => list.find((a) => re.test(a));

export function townName(d: GameData, id: TownId, realm: Realm) {
  const t = d.towns[id];
  const m = MAPS[id];
  return realm === "ashen" ? t?.ashenName || m.ashenName : t?.name || m.name;
}

export function townTitle(d: GameData, id: TownId) {
  return `${MAPS[id].chapter.replace("The End of the Road", "End")} · ${townName(d, id, "gilded")}`;
}

function relic(d: GameData, id: string): RelicData | undefined {
  return d.relics.find((r) => r.id === id);
}

/* ------------------------------------------------------------------ */
/* Townsfolk facts                                                     */
/* ------------------------------------------------------------------ */

interface Folk {
  title: string;
  facts: string[];
}

/** The facts a townsperson knows; null when the CMS has nothing for them. */
export function folkFacts(d: GameData, town: TownId, n: number): Folk | null {
  const t = d.towns[town];
  const c = t?.chapter;
  const ach = c?.achievements ?? [];
  const pick = (re: RegExp, fallback: number) => find(ach, re) ?? ach[fallback];
  switch (`${town}:${n}`) {
    case "starlit:0": {
      const e = d.education[0];
      return e ? { title: "The student", facts: [`${e.degree} in ${e.field}, ${e.school}.`, ...e.extra.map(dot)] } : null;
    }
    case "hollow:0": {
      if (!c) return null;
      return { title: "The apprentice", facts: [`Tools of the trade: ${c.technologies.join(", ")}.`, ...ach.slice(0, 1).map(dot)] };
    }
    case "guild:0": {
      const a = pick(/beefood/i, 0);
      const r = t.relics.map((id) => relic(d, id)).find((x) => x && /food|recommend/i.test(`${x.title} ${x.description}`));
      if (!a && !r) return null;
      return { title: "The tavern keeper", facts: [a ? dot(a) : "", ...(r ? [`${r.title}: ${r.metrics.join(" · ")}.`] : [])].filter(Boolean) };
    }
    case "guild:1": {
      const a = pick(/upkrus|load/i, 2);
      const b = find(ach, /guide|auth/i);
      if (!a && !b) return null;
      return { title: "The scholar", facts: [a, b].filter((x): x is string => !!x).map(dot) };
    }
    case "academy:0": {
      const a = pick(/students/i, 0);
      return a ? { title: "A recruit", facts: [dot(a)] } : null;
    }
    case "academy:1": {
      const a = find(ach, /workshop|mbuji/i) ?? ach[1];
      const b = find(ach, /online/i) ?? ach[2];
      if (!a && !b) return null;
      return { title: "Another recruit", facts: [a, b].filter((x): x is string => !!x).map(dot) };
    }
    case "arena:0": {
      const p = relic(d, t?.relics[0] ?? "");
      return p?.metrics.length ? { title: "The Bard's song", facts: p.metrics.map((m) => `♪ ${m}`) } : null;
    }
    case "arena:1": {
      const a = pick(/team|mentor/i, 3);
      return a ? { title: "A fighter", facts: [dot(a)] } : null;
    }
    case "citadel:0": {
      const a = pick(/standards|mentor/i, 4);
      const b = find(ach, /infrastructure|topology/i);
      if (!a && !b) return null;
      return { title: "The clerk", facts: [a, b].filter((x): x is string => !!x).map(dot) };
    }
  }
  return null;
}

const FOLK: Array<[TownId, number]> = [
  ["starlit", 0],
  ["hollow", 0],
  ["guild", 0],
  ["guild", 1],
  ["academy", 0],
  ["academy", 1],
  ["arena", 0],
  ["arena", 1],
  ["citadel", 0],
];

/* ------------------------------------------------------------------ */
/* Journal and items                                                   */
/* ------------------------------------------------------------------ */

export function catalog(d: GameData) {
  const journal: Record<string, JournalEntry> = {};
  const items: Record<string, Item> = {};

  journal.herald = {
    id: "herald",
    title: d.name,
    lines: [d.title, `${d.years}+ years of experience.`, d.intro, ...d.stats.map((s) => `${s.value} ${s.label}${s.description ? `: ${s.description}` : ""}`)].filter(Boolean),
  };
  items.scroll = {
    id: "scroll",
    name: "Scroll of Deeds",
    kind: "scroll",
    description: "The whole chronicle, written out on one page.",
    link: { href: "/classic", label: "Unroll the scroll" },
  };

  if (d.education.length) {
    journal["chapter-starlit"] = {
      id: "chapter-starlit",
      title: townTitle(d, "starlit"),
      lines: d.education.map((e) => `${e.degree} in ${e.field} · ${e.school} · ${e.period}`),
    };
  }
  d.education.forEach((e) => {
    journal[`edu-${e.id}`] = {
      id: `edu-${e.id}`,
      title: `${e.degree} · ${e.field}`,
      lines: [e.school, e.period, e.description, ...e.extra].filter(Boolean),
      link: e.url ? { href: e.url, label: `Visit ${e.school.split(" (")[0]}` } : undefined,
    };
  });

  for (const id of TOWN_ORDER) {
    const c = d.towns[id]?.chapter;
    if (!c) continue;
    journal[`chapter-${id}`] = {
      id: `chapter-${id}`,
      title: `${townTitle(d, id)} · ${c.position} @ ${c.company}`,
      lines: [c.period, c.description, ...c.achievements.map((a) => `• ${a}`), c.technologies.length ? `Forged with: ${c.technologies.join(", ")}` : ""].filter(Boolean),
      link: c.link ? { href: c.link, label: `Visit ${c.company}` } : undefined,
    };
  }

  for (const [town, n] of FOLK) {
    const f = folkFacts(d, town, n);
    if (f) journal[`folk-${town}-${n}`] = { id: `folk-${town}-${n}`, title: `${townName(d, town, "gilded")} · ${f.title}`, lines: f.facts };
  }

  if (d.skills.length) {
    journal.forge = {
      id: "forge",
      title: "The Blacksmith's forge",
      lines: d.skills.map((g) => `${g.label}: ${g.items.join(" · ")}`),
    };
  }

  d.relics.forEach((r) => {
    const link = r.link ? { href: r.link, label: "See it live" } : undefined;
    items[`relic-${r.id}`] = { id: `relic-${r.id}`, name: r.title, kind: "relic", description: r.description, link };
    journal[`relic-${r.id}`] = {
      id: `relic-${r.id}`,
      title: `Relic · ${r.title}`,
      lines: [r.description, ...r.metrics.map((m) => `• ${m}`), r.technologies.length ? `Forged with: ${r.technologies.join(", ")}` : ""].filter(Boolean),
      link,
    };
  });

  const ct = d.contact;
  if (ct.email || ct.github || ct.linkedin) {
    journal.contact = {
      id: "contact",
      title: "The Raven's letter",
      lines: [ct.email ? `Email: ${ct.email}` : "", ct.github ? `GitHub: ${ct.github}` : "", ct.linkedin ? `LinkedIn: ${ct.linkedin}` : ""].filter(Boolean),
      link: ct.email ? { href: `mailto:${ct.email}`, label: "Send a raven" } : undefined,
    };
  }

  const f = feats(d);
  for (const id of GAME_IDS) {
    const g = GAMES[id];
    const deed = g.deed(f, d);
    items[`trophy-${id}`] = { id: `trophy-${id}`, name: g.trophy, kind: "trophy", description: [g.trophyText, ...deed].join(" ") };
    journal[`deed-${id}`] = { id: `deed-${id}`, title: `${g.boss ? "Boss" : "Trial"} · ${g.title}`, lines: deed.length ? ["The deed behind it:", ...deed] : [`You beat ${g.title}.`] };
  }

  journal.eclipse = {
    id: "eclipse",
    title: "The Ashen Realm",
    lines: ["You prayed at a shrine and the eclipse rose.", "Same world, same deeds, after the fall. Pray again to light the candle."],
  };

  return { journal, items };
}

/* ------------------------------------------------------------------ */
/* Chapter NPCs                                                        */
/* ------------------------------------------------------------------ */

interface Voice {
  speaker: string;
  intro: string;
  outro: string;
  /** dead in the Ashen Realm: lines are read from a note */
  note?: boolean;
}

const VOICES: Record<Exclude<TownId, "starlit" | "camp">, Record<Realm, Voice>> = {
  hollow: {
    gilded: { speaker: "The Craftmaster", intro: "Chapter II. Artisan's Hollow, where every engineer learns to hold the tools.", outro: "Small work, done right, is still the start of everything." },
    ashen: { speaker: "A note chained to the Craftmaster's body", intro: "'They chained me to my own anvil. Before the end, remember what was built here:'", outro: "'Tell them the work was good.'", note: true },
  },
  guild: {
    gilded: { speaker: "The Guildmaster", intro: "Chapter III. Welcome to Guild Town, where products are built from nothing and sold to the world.", outro: "Talk to the tavern keeper, the scholar and the smith. Each of them saw part of it." },
    ashen: { speaker: "The Plague Warden", intro: "Chapter III. The market rots, but the ledgers survived. Listen.", outro: "Burn the stalls when you leave. Or don't. Nothing here will stop you." },
  },
  academy: {
    gilded: { speaker: "The Drill Sergeant", intro: "Chapter IV. Fall in, recruit! This is the Academy, where people from every road learn to build.", outro: "Ask the recruits how they were trained. Then ask the sage for a riddle." },
    ashen: { speaker: "The Warlord of the Mud Camp", intro: "Chapter IV. They came to learn. The mud took most of them.", outro: "The ones who lived can still tell you what they were taught." },
  },
  arena: {
    gilded: { speaker: "The Arena Master", intro: "Welcome to the Arena: Chapter V of the chronicle!", outro: "Now, care to test your blade in the bracket? Three rounds to glory." },
    ashen: { speaker: "The Arena Executioner", intro: "Chapter V. The Arena. Smell that? Iron and rot.", outro: "The sand is thirsty. Enter the bracket… or feed it some other way." },
  },
  citadel: {
    gilded: { speaker: "The Treasurer-Seer", intro: "Chapter VI. The Citadel, where the kingdom's treasury is guarded and its scrolls are read.", outro: "Look into the crystal, and see the relics in the cases. They are the work of this chapter." },
    ashen: { speaker: "The Keeper of the Eye", intro: "Chapter VI. The Iron Vault. I gave my eyes to the Eye. It sees enough for both of us.", outro: "Go and look at what it guards. It is already looking at you." },
  },
};

/** Default chapter NPC names, for the admin World tab placeholders. */
export function defaultNpcNames(): Partial<Record<TownId, Record<Realm, string>>> {
  const out: Partial<Record<TownId, Record<Realm, string>>> = {
    starlit: { gilded: "The Librarian", ashen: "A note beside the Librarian's body" },
  };
  for (const [id, v] of Object.entries(VOICES)) out[id as TownId] = { gilded: v.gilded.speaker, ashen: v.ashen.speaker };
  return out;
}

function chapterConv(d: GameData, town: TownId, realm: Realm, save: SaveState): Conversation {
  const ashen = realm === "ashen";
  const t: TownInfo = d.towns[town];
  const custom = t.lines?.[realm];

  if (town === "starlit") {
    const speaker = (ashen ? t.ashenNpcName : t.npcName) || (ashen ? "A note beside the Librarian's body" : "The Librarian");
    const facts = d.education.map((e) => `${e.degree} in ${e.field} · ${e.school} · ${e.period}.`);
    const pages = custom ?? (ashen
      ? ["'They burned the books first. I hid what mattered:'", ...facts.map((f) => `'${f}'`), "'Read the lecterns, if the fire left them.'"]
      : ["Welcome to the Starlit Tower, Chapter I. Every chronicle begins with study.", ...facts, "Read the lecterns for the full record. Then follow the road east."]);
    return { speaker, pages: pages.length ? pages : ["The shelves are empty."], actions: d.education.length ? [{ type: "journal", id: "chapter-starlit" }] : [] };
  }

  const v = VOICES[town as keyof typeof VOICES][realm];
  const speaker = (ashen ? t.ashenNpcName : t.npcName) || v.speaker;
  const c = t.chapter;
  if (!c) return { speaker, pages: custom ?? [ashen ? "…nothing. Not even ghosts." : "This chapter hasn't been written yet."] };

  const name = firstName(d);
  const q = (s: string) => (v.note ? `'${s}'` : s);
  const pages =
    custom ??
    [
      v.intro,
      q(ashen ? `${name} was ${c.position} at ${c.company} once. ${c.period}.` : `Here ${name} served as ${c.position} at ${c.company}, ${c.period}.`),
      ...(c.description ? [q(c.description)] : []),
      ...c.achievements.map((a) => q(ashen && !v.note ? `They still whisper of it: ${dot(a)}` : dot(a))),
      ...(c.technologies.length ? [q(`Forged with ${c.technologies.slice(0, 9).join(", ")}.`)] : []),
      town === "arena" && save.flags.brawlWon ? (ashen ? "You lived through my bracket once. The sand wants another taste." : "The crowd still chants your name, champion. Another round?") : v.outro,
    ];

  const choices: Choice[] | undefined =
    town === "arena"
      ? [
          { label: "Enter the bracket", actions: [{ type: "brawl" }] },
          { label: ashen ? "Back away" : "Not now", actions: [] },
        ]
      : undefined;
  return { speaker, pages, actions: [{ type: "journal", id: `chapter-${town}` }], choices };
}

/* ------------------------------------------------------------------ */
/* Townsfolk                                                           */
/* ------------------------------------------------------------------ */

function folkConv(d: GameData, town: TownId, n: number, realm: Realm): Conversation {
  const ashen = realm === "ashen";
  const f = folkFacts(d, town, n);
  const facts = f?.facts ?? [];
  const journal = f ? [{ type: "journal" as const, id: `folk-${town}-${n}` }] : [];
  const say = (speaker: string, pages: string[]): Conversation => ({ speaker, pages: pages.filter(Boolean), actions: journal });
  const nothing = ashen ? "…" : "Lovely day on the road, isn't it?";

  switch (`${town}:${n}`) {
    case "starlit:0":
      return ashen
        ? say("A student (throat cut)", ["…hhk… they took my tongue's breath, not my memory.", ...facts, "…go. The fire is still hungry."])
        : say("A student", ["I'm studying for the same degree the Engineer earned in this tower.", ...facts, "The lecterns hold the full record. Mind the candles."]);
    case "hollow:0":
      return ashen
        ? say("The apprentice (stabbed)", ["The master is dead. I only lasted because I hid under the bench.", ...facts, "Take that knowledge with you. There is no one left to use it here."])
        : say("The apprentice", ["The Craftmaster is teaching me what the Engineer learned here.", ...facts, "Next time you come by, I'll have built my own."]);
    case "guild:0":
      return ashen
        ? say("A note under the tavern keeper's body", ["'The oracle kept recommending. We kept serving. Then the plague came.'", ...facts.map((x) => `'${x}'`), "'Kitchen's closed. Forever, I think.'"])
        : say("The tavern keeper", ["Welcome to the BeeFood tavern! Every dish here was ordered through the Engineer's work.", ...facts, "One day I'll let you serve beside the oracle. Not today: the kitchen's being rebuilt."]);
    case "guild:1":
      return ashen
        ? say("The scholar (bleeding)", ["A wraith of slowness haunts the old library. It bled us dry page by page.", ...facts, "It will come back. They always do."])
        : say("The scholar", ["I keep the records of the guild's slowest days, and how they ended.", ...facts, "A wraith of slowness still lurks somewhere. Someone will have to banish it properly."]);
    case "academy:0":
      return ashen
        ? say("A recruit (arrows in him)", ["Hold still… the arrows are the only thing keeping me upright.", ...facts, "Most of them are in the mud now."])
        : say("A recruit", ["Sir! The sergeant says we're the newest class.", ...facts, "One day I'll ship something real."]);
    case "academy:1":
      return ashen
        ? say("A recruit (throat cut)", ["…they came from every road to learn. The roads are full of graves now.", ...facts])
        : say("Another recruit", ["I came a long way to train here. Many of us did.", ...facts]);
    case "arena:0": {
      const sung: string[] = [];
      for (let i = 0; i < facts.length; i += 2) sung.push(facts.slice(i, i + 2).map((x) => `${x} ♪`).join("  "));
      return ashen
        ? say("The Bard (throat cut)", ["…♪ hhk… ♪", "They made me sing it until I bled. Listen…", ...sung, "…and now no one sings at all."])
        : say("The Bard", ["♪ Gather round, gather round, and hear the song of the Arena! ♪", ...sung, "Want the whole tale? The Arena Master by the bracket board tells it best."]);
    }
    case "arena:1":
      return ashen
        ? say("A fighter (dying)", ["I was trained by the best of them, and still I'm bleeding out in the sand.", ...facts])
        : say("A fighter", ["Every fighter in this arena learned from the Master's company.", ...facts, "Code reviews in the morning, bracket in the evening!"]);
    case "citadel:0":
      return ashen
        ? say("A note in the clerk's dead hand", ["'The Eye wanted order. We gave it order.'", ...facts.map((x) => `'${x}'`), "'Then it wanted us.'"])
        : say("The clerk", ["Every scroll that leaves the Citadel follows the same rules.", ...facts]);
  }
  return say(ashen ? "Someone dying" : "Townsperson", [nothing]);
}

/* ------------------------------------------------------------------ */
/* Conversations                                                       */
/* ------------------------------------------------------------------ */

function travelChoices(d: GameData): Choice[] {
  return [
    ...TOWN_ORDER.map((id) => ({ label: townTitle(d, id), actions: [{ type: "travel" as const, to: id, spawn: "gate" }] })),
    { label: "The plaza (where the road begins)", actions: [{ type: "travel" as const, to: "overworld" as const, spawn: "start" }] },
    { label: "Stay here", actions: [] },
  ];
}

export function conversation(id: string, realm: Realm, d: GameData, save: SaveState): Conversation {
  const ashen = realm === "ashen";
  const [kind, a, b] = id.split(":");

  switch (kind) {
    case "herald": {
      const hasScroll = save.items.includes("scroll");
      return ashen
        ? {
            speaker: "The Herald (fallen)",
            pages: [
              "…another one. Crawled in over the bodies, did you?",
              `This is what is left of the Chronicle of ${d.name}. ${d.title}.`,
              sentences(d.intro, 2),
              "Seven places along the road. Seven chapters. All of them burned.",
              hasScroll ? "You already carry the Scroll. Read it (J) before the eclipse takes your eyes too." : "Take the Scroll of Deeds. Read it before the eclipse takes your eyes too.",
            ],
            actions: [{ type: "journal", id: "herald" }, { type: "item", id: "scroll" }],
          }
        : {
            speaker: "The Herald",
            pages: [
              `Welcome, traveler, to the Chronicle of ${d.name}!`,
              `${d.title}. ${d.years}+ years of forging systems people rely on.`,
              sentences(d.intro, 2),
              hasScroll ? "You already carry the Scroll of Deeds. Press J to read your journal." : "In a hurry? Take this: the Scroll of Deeds. The whole chronicle on one page.",
              "Or walk the Long Road. Seven places, one for each chapter, starting with the Starlit Tower just up the road. The Cartographer can take you anywhere (M).",
            ],
            actions: [{ type: "journal", id: "herald" }, { type: "item", id: "scroll" }],
          };
    }

    case "chapter":
      return chapterConv(d, a as TownId, realm, save);

    case "folk":
      return folkConv(d, a as TownId, Number(b) || 0, realm);

    case "edu": {
      const e = d.education[Number(a)];
      if (!e) return { speaker: "Lectern", pages: ["The page is blank."] };
      const facts = [`${e.degree} in ${e.field}.`, `${e.school}, ${e.period}.`, ...(e.description ? [e.description] : []), ...(e.extra.length ? [e.extra.map(dot).join(" ")] : [])];
      return {
        speaker: ashen ? "A bloodied lectern" : "Lectern",
        pages: [ashen ? "The pages are stuck together with blood, but you can still read them." : "A heavy book lies open, its letters glowing faintly.", ...facts],
        actions: [{ type: "journal", id: `edu-${e.id}` }],
      };
    }

    case "relic": {
      const r = relic(d, a);
      const inCase = MAPS[(Object.keys(d.towns) as TownId[]).find((t) => d.towns[t].relics.includes(a)) ?? "arena"]?.entities.some((e) => e.kind === "pedestal");
      const speaker = inCase ? (ashen ? "A shattered display case" : "Display case") : ashen ? "A chest under a corpse" : "Relic chest";
      if (!r) return { speaker, pages: ["Empty."] };
      if (save.items.includes(`relic-${r.id}`)) return { speaker, pages: [`Empty now. ${r.title} is in your journal (J).`] };
      const open = inCase
        ? ashen
          ? "You reach through the broken glass. It cuts. It doesn't matter."
          : "The glass slides aside. The relic hums in your hand."
        : ashen
          ? "You drag the body off the chest. Something wet comes with it."
          : "The lid creaks open. Violet light spills out…";
      return {
        speaker,
        pages: [open, `Relic found: ${r.title}!`, r.description, ...(r.metrics.length ? [r.metrics.join(" · ")] : [])],
        actions: [{ type: "item", id: `relic-${r.id}` }, { type: "journal", id: `relic-${r.id}` }],
      };
    }

    case "smith": {
      const groups = d.skills.map((g, i) => `${i === 0 ? (ashen ? "The blades" : "Your weapons") : ashen ? "The rest" : "Your tools"}, ${g.label.toLowerCase()}: ${g.items.join(" · ")}.`);
      return ashen
        ? {
            speaker: "The Blacksmith (red to the elbows)",
            pages: ["Still sharpening. Someone has to. The steel doesn't care whose blood it drinks.", ...groups, "Take them. They've been used. They'll be used again."],
            actions: d.skills.length ? [{ type: "journal", id: "forge" }] : [],
          }
        : {
            speaker: "The Blacksmith",
            pages: ["Welcome to my forge! Every tool the Engineer carries was hammered out here.", ...groups, "Keep them sharp, traveler."],
            actions: d.skills.length ? [{ type: "journal", id: "forge" }] : [],
          };
    }

    case "merchant": {
      if (a) {
        const r = relic(d, a);
        if (!r) return { speaker: "The Relic Merchant", pages: ["Sold out, sorry."] };
        return {
          speaker: ashen ? "The Hollow Peddler" : "The Relic Merchant",
          pages: [r.title, r.description, ...(r.metrics.length ? [r.metrics.join(" · ")] : []), ...(r.technologies.length ? [`Forged with: ${r.technologies.join(", ")}.`] : [])],
          actions: [{ type: "journal", id: `relic-${r.id}` }],
          choices: [
            { label: "Browse more", actions: [{ type: "talk", id: "merchant" }] },
            { label: "That's all", actions: [] },
          ],
        };
      }
      return {
        speaker: ashen ? "The Hollow Peddler" : "The Relic Merchant",
        pages: [ashen ? "Trinkets pulled from the dead, every one. Look all you like. They're beyond selling." : "Relics from every road of the chronicle! Browse freely, traveler: no coin needed here."],
        choices: [...d.relics.map((r) => ({ label: r.title, actions: [{ type: "talk" as const, id: `merchant:${r.id}` }] })), { label: "Nothing today", actions: [] }],
      };
    }

    case "cartographer":
      return {
        speaker: ashen ? "The Cartographer (arrow-struck)" : "The Cartographer",
        pages: [ashen ? "The maps are wet. Red ink, all of it. Tell me where and I'll drag you there." : "Where to, traveler? I've charted every road of the chronicle."],
        choices: travelChoices(d),
      };

    case "map":
      return { speaker: "Your map", pages: ["Where do you want to go?"], choices: travelChoices(d) };

    case "sign": {
      const town = a as TownId;
      if (b === "here") {
        return { speaker: "Signpost", pages: [ashen ? "Someone carved into the wood: THE ROAD ENDS IN FIRE." : "The road ends here. Rest by the fire, or send word with the raven."] };
      }
      const t = d.towns[town];
      const c = t?.chapter;
      const what = c ? `${c.position} · ${c.company} · ${c.period}` : town === "starlit" ? "Where the studies were done." : town === "camp" ? "The end of the road. Send word from here." : "";
      return {
        speaker: "Signpost",
        pages: [`${MAPS[town].chapter} · ${townName(d, town, realm)}`, what, `Hero level on arrival: LV ${t?.level ?? 1}`].filter(Boolean),
      };
    }

    case "crystal": {
      const rs = d.towns.citadel.relics.map((id) => relic(d, id)).filter((r): r is RelicData => !!r).slice(0, 2);
      const lines = rs.map((r) => `${r.title}: ${r.metrics.join(" · ")}.`);
      const choices = playChoices("scry", realm);
      return ashen
        ? { speaker: "The All-Seeing Eye", pages: ["The Eye opens. It has watched every check, every hand that signed it.", ...lines, "It blinks. It wants you to look with it."], choices }
        : { speaker: "The Scrying Crystal", pages: ["The crystal reads every scroll the kingdom sends it, faster than any scribe.", ...lines, "It offers you its sight: hunt the forgeries yourself?"], choices };
    }

    case "sage": {
      const c = d.towns.academy.chapter;
      const a1 = c ? find(c.achievements, /course/i) : undefined;
      const choices = playChoices("riddles", realm);
      return ashen
        ? { speaker: "The Blind Sage", pages: ["You want riddles? Here is one: what has two hundred mouths and none of them speak? …the mud pit.", ...(a1 ? [dot(a1)] : []), "Kneel. I have more."], choices }
        : { speaker: "The Sage", pages: ["Riddles, young one? Every recruit here must answer mine before they graduate.", ...(a1 ? [`Know what is taught here: ${dot(a1)}`] : []), "Will you answer for them?"], choices };
    }

    case "game": {
      const id = a as GameId;
      const g = GAMES[id];
      if (!g) break;
      const won = save.flags[`won-${id}`];
      const pages = g.intro(feats(d), realm);
      if (won) pages.push(ashen ? "You have bled it once. It remembers." : `You have already won the ${g.boss ? "fight" : "trial"}. Again?`);
      return { speaker: g.speaker[realm], pages, choices: playChoices(id, realm) };
    }

    case "raven": {
      const ct = d.contact;
      const choices: Choice[] = [];
      if (ct.email) choices.push({ label: "Send a raven (email)", actions: [{ type: "link", href: `mailto:${ct.email}` }] });
      if (ct.github) choices.push({ label: "Follow the tracks (GitHub)", actions: [{ type: "link", href: ct.github }] });
      if (ct.linkedin) choices.push({ label: "Ask at the guild hall (LinkedIn)", actions: [{ type: "link", href: ct.linkedin }] });
      choices.push({ label: "Read the chronicle as a page", actions: [{ type: "link", href: "/classic" }] }, { label: "Not now", actions: [] });
      return ashen
        ? {
            speaker: "The Raven",
            pages: ["The raven tears at something soft. It looks up, chewing.", `"Caw. ${firstName(d)} still reads letters, even here. Still want to write?"`],
            actions: journalIf(d, "contact"),
            choices,
          }
        : {
            speaker: "The Raven",
            pages: [`Caw! You walked the whole road. I carry letters to ${d.name}.`, "Write, and I'll fly it straight to them. Or find them elsewhere:"],
            actions: journalIf(d, "contact"),
            choices,
          };
    }

    case "shrine":
      return ashen
        ? {
            speaker: "The Shrine",
            pages: ["The candle is out. Blood pools around the altar.", "Light it again and return to the Gilded Realm?"],
            choices: [
              { label: "Light the candle", actions: [{ type: "realm" }] },
              { label: "Stay in the dark", actions: [] },
            ],
          }
        : {
            speaker: "Shrine of the Eclipse",
            pages: ["A quiet shrine. A single candle burns before a darkened sun.", "Pray here, and the world falls into the Ashen Realm."],
            choices: [
              { label: "Pray", actions: [{ type: "realm" }] },
              { label: "Leave", actions: [] },
            ],
          };
  }
  return { speaker: "…", pages: ["Nothing happens."] };
}

function playChoices(game: GameId, realm: Realm): Choice[] {
  const boss = GAMES[game].boss;
  return [
    { label: realm === "ashen" ? (boss ? "Open the gate" : "Begin") : boss ? "Face it" : "Play", actions: [{ type: "play", game }] },
    { label: realm === "ashen" ? "Walk away" : "Not now", actions: [] },
  ];
}

function journalIf(d: GameData, id: string) {
  return d.contact.email || d.contact.github || d.contact.linkedin ? [{ type: "journal" as const, id }] : [];
}
