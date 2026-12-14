/**
 * Every sound in The Chronicle, each with a few candidate versions to choose
 * from on /fantasy/style-test/sounds. Each option plays differently per realm:
 * Gilded is bright and clean; Ashen is lower, minor and gritty. Safa's sounds
 * stay bright in both realms. Music options return a stop function.
 */

import type { Realm } from "@/lib/chronicle/palette";
import { loop, mtof, type Synth } from "./synth";

export type SoundOption = {
  id: string;
  name: string;
  note: string;
  play: (s: Synth, realm: Realm) => void | (() => void);
};

export type SoundGroup = "World" | "Dialogue" | "Combat" | "Trials" | "Realm" | "Safa" | "Music";

export type SoundSlot = {
  id: string;
  name: string;
  group: SoundGroup;
  when: string;
  /** music slots loop until stopped and belong to one realm */
  music?: Realm;
  /** true: plays the same in both realms */
  sameInBothRealms?: boolean;
  options: SoundOption[];
};

const rep = (s: Synth, n: number, gap: number, fn: (t: number, i: number) => void) => {
  const t0 = s.now;
  for (let i = 0; i < n; i++) fn(t0 + i * gap, i);
};
const PENTA = [0, 2, 4, 7, 9];
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];

export const SOUNDS: SoundSlot[] = [
  /* ------------------------------- world ------------------------------- */
  {
    id: "step",
    name: "Footsteps",
    group: "World",
    when: "Each step the hero takes (demo: four steps).",
    options: [
      {
        id: "boots",
        name: "Soft boots",
        note: "Muffled and quiet; easy to listen to for a long walk.",
        play: (s, r) =>
          rep(s, 4, 0.26, (at, i) => {
            s.noise({ at, dur: 0.07, vol: 0.45, f: i % 2 ? 420 : 360, to: 140 });
            if (r === "ashen") s.tone({ at, f: 140, to: 55, dur: 0.1, vol: 0.12 });
          }),
      },
      {
        id: "stone",
        name: "Stone tap",
        note: "A small click on flagstones, like a castle floor.",
        play: (s, r) =>
          rep(s, 4, 0.26, (at, i) => {
            s.tone({ at, f: (r === "ashen" ? 150 : 240) * (i % 2 ? 1 : 0.92), type: "triangle", dur: 0.05, vol: 0.14 });
            s.noise({ at, dur: 0.03, vol: 0.08, filter: "highpass", f: r === "ashen" ? 900 : 2200 });
          }),
      },
      {
        id: "chip",
        name: "Chiptune tick",
        note: "The classic handheld-console step.",
        play: (s, r) => rep(s, 4, 0.26, (at, i) => s.tone({ at, f: (r === "ashen" ? 220 : 660) * (i % 2 ? 1 : 1.12), type: "square", dur: 0.03, vol: 0.05, dirt: r === "ashen" })),
      },
      {
        id: "gravel",
        name: "Gravel crunch",
        note: "Crunchy grit; in Ashen it's wet underfoot.",
        play: (s, r) =>
          rep(s, 4, 0.26, (at) => {
            s.noise({ at, dur: 0.09, vol: 0.16, filter: "bandpass", f: r === "ashen" ? 500 : 1400, q: 0.9 });
            s.noise({ at: at + 0.02, dur: 0.06, vol: 0.1, filter: "bandpass", f: r === "ashen" ? 300 : 2400, q: 1.2 });
            if (r === "ashen") s.tone({ at, f: 220, to: 70, dur: 0.12, vol: 0.1, lp: 600 });
          }),
      },
    ],
  },
  {
    id: "ui",
    name: "Menu and journal",
    group: "World",
    when: "Opening the menu, map or journal, and moving between entries.",
    options: [
      {
        id: "soft",
        name: "Soft click",
        note: "Barely there.",
        play: (s, r) => rep(s, 3, 0.14, (at, i) => s.tone({ at, f: (r === "ashen" ? 300 : 900) * (i === 2 ? 1.5 : 1), type: "sine", dur: 0.05, vol: 0.12 })),
      },
      {
        id: "wood",
        name: "Wood knock",
        note: "A wooden block, like a bound book closing.",
        play: (s, r) =>
          rep(s, 3, 0.14, (at, i) => {
            s.tone({ at, f: (r === "ashen" ? 260 : 520) * (i === 2 ? 1.33 : 1), type: "triangle", dur: 0.08, vol: 0.18, lp: 1800 });
            s.noise({ at, dur: 0.02, vol: 0.06, filter: "bandpass", f: 1800 });
          }),
      },
      {
        id: "glass",
        name: "Glass tick",
        note: "A tiny bell on each move.",
        play: (s, r) => rep(s, 3, 0.14, (at, i) => s.bell(r === "ashen" ? 440 : 1760 * (i === 2 ? 1.25 : 1), { at, dur: 0.35, vol: 0.08, verb: 0.15, dirt: r === "ashen" })),
      },
    ],
  },
  /* ----------------------------- dialogue ----------------------------- */
  {
    id: "talk",
    name: "Dialogue voice",
    group: "Dialogue",
    when: "A blip per letter while someone speaks (demo: one sentence).",
    options: [
      {
        id: "square",
        name: "Square blip",
        note: "Classic RPG text beeps.",
        play: (s, r) => rep(s, 12, 0.055, (at) => s.tone({ at, f: (r === "ashen" ? 190 : 520) * (0.94 + Math.random() * 0.12), type: "square", dur: 0.035, vol: 0.04, dirt: r === "ashen" })),
      },
      {
        id: "voice",
        name: "Soft voice",
        note: "A rounded hum that rises and falls like speech.",
        play: (s, r) =>
          rep(s, 10, 0.07, (at, i) => s.tone({ at, f: (r === "ashen" ? 130 : 300) * (1 + Math.sin(i * 1.3) * 0.12), type: "triangle", dur: 0.06, vol: 0.12, lp: r === "ashen" ? 700 : 1600, vib: 20 })),
      },
      {
        id: "quill",
        name: "Quill scratch",
        note: "Like the words being written as they appear.",
        play: (s, r) => rep(s, 12, 0.055, (at) => s.noise({ at, dur: 0.025, vol: r === "ashen" ? 0.14 : 0.07, filter: r === "ashen" ? "bandpass" : "highpass", f: r === "ashen" ? 1200 : 3500 + Math.random() * 1500 })),
      },
      {
        id: "musicbox",
        name: "Music box",
        note: "Each letter plucks a random note of a gentle scale.",
        play: (s, r) => {
          const base = r === "ashen" ? 57 : 81;
          const scale = r === "ashen" ? [0, 1, 5, 7, 8] : PENTA;
          rep(s, 10, 0.075, (at) => s.bell(mtof(base + pick(scale)), { at, dur: 0.3, vol: 0.06, verb: 0.2, dirt: r === "ashen" }));
        },
      },
    ],
  },
  {
    id: "page",
    name: "Next page",
    group: "Dialogue",
    when: "Moving to the next page of dialogue.",
    options: [
      {
        id: "paper",
        name: "Paper flick",
        note: "A page turning.",
        play: (s, r) => s.noise({ dur: 0.14, vol: 0.18, filter: "bandpass", f: r === "ashen" ? 1500 : 3000, to: r === "ashen" ? 300 : 700, q: 0.8 }),
      },
      {
        id: "chime",
        name: "Little chime",
        note: "A high bell in Gilded; a low knell in Ashen.",
        play: (s, r) => s.bell(r === "ashen" ? 196 : 1318, { dur: r === "ashen" ? 1.2 : 0.6, vol: 0.1, dirt: r === "ashen" }),
      },
      {
        id: "click",
        name: "Two-tone click",
        note: "Short and snappy.",
        play: (s, r) => {
          const t = s.now;
          s.tone({ at: t, f: r === "ashen" ? 300 : 880, type: "square", dur: 0.03, vol: 0.06 });
          s.tone({ at: t + 0.05, f: r === "ashen" ? 225 : 1320, type: "square", dur: 0.04, vol: 0.06 });
        },
      },
      {
        id: "rune",
        name: "Rune hum",
        note: "A small magical swell.",
        play: (s, r) => s.tone({ f: r === "ashen" ? 110 : 440, to: r === "ashen" ? 70 : 700, dur: 0.22, vol: 0.12, a: 0.06, vib: 25, verb: 0.3, dirt: r === "ashen" }),
      },
    ],
  },
  /* ------------------------------ combat ------------------------------ */
  {
    id: "item",
    name: "Item found",
    group: "World",
    when: "Opening a chest, finding a relic, receiving a trophy.",
    options: [
      {
        id: "arp",
        name: "Treasure arpeggio",
        note: "Four notes climbing up.",
        play: (s, r) => {
          const notes = r === "ashen" ? [45, 48, 52, 57] : [72, 76, 79, 84];
          rep(s, 4, 0.07, (at, i) => s.tone({ at, f: mtof(notes[i]), type: "square", dur: i === 3 ? 0.4 : 0.1, vol: 0.07, lp: 4000, verb: 0.15, dirt: r === "ashen" }));
        },
      },
      {
        id: "coin",
        name: "Bright coin",
        note: "Two quick notes, short and satisfying.",
        play: (s, r) => {
          const t = s.now;
          s.tone({ at: t, f: mtof(r === "ashen" ? 50 : 79), type: "square", dur: 0.07, vol: 0.08, dirt: r === "ashen" });
          s.tone({ at: t + 0.07, f: mtof(r === "ashen" ? 51 : 86), type: "square", dur: 0.35, vol: 0.08, dirt: r === "ashen" });
        },
      },
      {
        id: "sparkle",
        name: "Sparkle bells",
        note: "A shower of little bells.",
        play: (s, r) =>
          rep(s, 7, 0.05, (at, i) => s.bell(mtof((r === "ashen" ? 55 : 84) + (r === "ashen" ? [0, 1, 5, 7, 8] : PENTA)[i % 5] + (i > 4 ? 12 : 0)), { at, dur: 0.6, vol: 0.06, verb: 0.4, pan: (i % 2 ? 1 : -1) * 0.4 })),
      },
      {
        id: "fanfare",
        name: "Small fanfare",
        note: "A brassy swell, for bigger finds.",
        play: (s, r) => {
          const chord = r === "ashen" ? [45, 48, 52] : [60, 64, 67, 72];
          const t = s.now;
          s.tone({ at: t, f: mtof(chord[0] + 7), type: "sawtooth", dur: 0.12, vol: 0.06, lp: 2500 });
          chord.forEach((n) => s.tone({ at: t + 0.14, f: mtof(n), type: "sawtooth", dur: 0.9, vol: 0.05, a: 0.04, lp: 400, lpTo: 2600, verb: 0.3, dirt: r === "ashen" }));
        },
      },
    ],
  },
  {
    id: "hit",
    name: "Landing a hit",
    group: "Combat",
    when: "Your strike lands in the Brawl and the boss fights.",
    options: [
      {
        id: "punch",
        name: "Heavy punch",
        note: "A deep thump.",
        play: (s, r) => {
          s.tone({ f: 170, to: 45, dur: 0.16, vol: 0.5 });
          s.noise({ dur: 0.06, vol: 0.2, f: 900 });
          if (r === "ashen") s.noise({ at: s.now + 0.03, dur: 0.18, vol: 0.18, f: 700, to: 200, filter: "lowpass", dirt: true });
        },
      },
      {
        id: "clang",
        name: "Blade clang",
        note: "Steel on steel. In Ashen, steel into flesh.",
        play: (s, r) => {
          if (r === "ashen") {
            s.noise({ dur: 0.05, vol: 0.2, filter: "highpass", f: 3000 });
            s.noise({ at: s.now + 0.02, dur: 0.22, vol: 0.25, filter: "bandpass", f: 600, to: 180, q: 1.5 });
            s.tone({ f: 120, to: 50, dur: 0.15, vol: 0.3 });
          } else {
            s.bell(620, { dur: 0.5, vol: 0.16, verb: 0.2 });
            s.noise({ dur: 0.04, vol: 0.16, filter: "highpass", f: 4000 });
          }
        },
      },
      {
        id: "whoosh",
        name: "Whoosh and slap",
        note: "The swing, then the impact.",
        play: (s, r) => {
          const t = s.now;
          s.noise({ at: t, dur: 0.12, vol: 0.14, filter: "bandpass", f: 400, to: 2400, q: 1.2, a: 0.08 });
          s.noise({ at: t + 0.12, dur: 0.07, vol: 0.3, f: r === "ashen" ? 800 : 2400 });
          s.tone({ at: t + 0.12, f: r === "ashen" ? 110 : 200, to: 60, dur: 0.1, vol: 0.3, dirt: r === "ashen" });
        },
      },
      {
        id: "chip",
        name: "Chiptune hit",
        note: "Retro noise burst.",
        play: (s, r) => {
          s.noise({ dur: 0.12, vol: 0.2, filter: "lowpass", f: r === "ashen" ? 2000 : 6000, to: 300, dirt: r === "ashen" });
          s.tone({ f: r === "ashen" ? 200 : 400, to: 80, type: "square", dur: 0.1, vol: 0.06 });
        },
      },
    ],
  },
  {
    id: "hurt",
    name: "Taking damage",
    group: "Combat",
    when: "The hero loses a heart.",
    options: [
      {
        id: "buzz",
        name: "Buzz down",
        note: "A quick falling buzz.",
        play: (s, r) => s.tone({ f: r === "ashen" ? 260 : 420, to: r === "ashen" ? 60 : 120, type: "square", dur: 0.22, vol: 0.07, dirt: r === "ashen" }),
      },
      {
        id: "crunch",
        name: "Crunch",
        note: "Bone-ish in Ashen, a scuff in Gilded.",
        play: (s, r) => {
          s.noise({ dur: 0.12, vol: 0.24, filter: "bandpass", f: r === "ashen" ? 700 : 1600, q: 1.4, dirt: r === "ashen" });
          s.tone({ f: 200, to: 70, type: "sawtooth", dur: 0.14, vol: 0.08, lp: 900 });
        },
      },
      {
        id: "jolt",
        name: "Heart jolt",
        note: "Two fast heartbeats.",
        play: (s, r) => rep(s, 2, 0.16, (at, i) => s.tone({ at, f: r === "ashen" ? 55 : 70, to: 35, dur: 0.15, vol: i ? 0.35 : 0.5 })),
      },
    ],
  },
  {
    id: "ko",
    name: "Enemy defeated",
    group: "Combat",
    when: "An opponent falls.",
    options: [
      {
        id: "fall",
        name: "Long fall",
        note: "Sliding down, then a thud.",
        play: (s, r) => {
          const t = s.now;
          s.tone({ at: t, f: r === "ashen" ? 400 : 700, to: 80, type: "triangle", dur: 0.45, vol: 0.12 });
          s.tone({ at: t + 0.45, f: 120, to: 40, dur: 0.2, vol: 0.45 });
          if (r === "ashen") s.noise({ at: t + 0.45, dur: 0.3, vol: 0.2, f: 600, to: 150, dirt: true });
        },
      },
      {
        id: "bell",
        name: "Knockout bell",
        note: "Ding-ding, like a ring bell. A funeral bell in Ashen.",
        play: (s, r) => rep(s, r === "ashen" ? 1 : 2, 0.18, (at) => s.bell(r === "ashen" ? 98 : 880, { at, dur: r === "ashen" ? 2.4 : 0.8, vol: 0.14, verb: 0.35 })),
      },
      {
        id: "chip",
        name: "Chiptune tumble",
        note: "Five notes falling.",
        play: (s, r) => {
          const n = r === "ashen" ? [57, 56, 53, 50, 45] : [84, 79, 76, 72, 67];
          rep(s, 5, 0.07, (at, i) => s.tone({ at, f: mtof(n[i]), type: "square", dur: 0.08, vol: 0.06, dirt: r === "ashen" }));
        },
      },
    ],
  },
  {
    id: "death",
    name: "Defeat",
    group: "Combat",
    when: "The hero falls: \"Thy chronicle is ended\".",
    options: [
      {
        id: "minor",
        name: "Minor descent",
        note: "A slow sad line going down.",
        play: (s, r) => {
          const n = r === "ashen" ? [45, 44, 41, 40] : [69, 67, 65, 64];
          rep(s, 4, 0.32, (at, i) => s.tone({ at, f: mtof(n[i]), type: "sawtooth", dur: i === 3 ? 1.4 : 0.34, vol: 0.06, lp: 1400, verb: 0.35, dirt: r === "ashen" }));
        },
      },
      {
        id: "toll",
        name: "Funeral toll",
        note: "Two deep bells.",
        play: (s, r) => rep(s, 2, 0.9, (at) => s.bell(r === "ashen" ? 73 : 147, { at, dur: 3, vol: 0.2, verb: 0.6 })),
      },
      {
        id: "fade",
        name: "Fading chord",
        note: "A dark chord that sinks away.",
        play: (s, r) =>
          (r === "ashen" ? [33, 40, 44] : [57, 60, 64]).forEach((n) => s.tone({ f: mtof(n), to: mtof(n - 5), dur: 2.4, a: 0.2, vol: 0.07, type: "sawtooth", lp: 900, lpTo: 150, verb: 0.5, dirt: r === "ashen" })),
      },
    ],
  },
  {
    id: "champion",
    name: "Victory",
    group: "Combat",
    when: "Winning the Brawl, a trial or a boss fight.",
    options: [
      {
        id: "royal",
        name: "Royal fanfare",
        note: "Trumpet call, then a full chord.",
        play: (s, r) => {
          const tr = r === "ashen" ? [57, 57, 60, 64] : [67, 67, 72, 76];
          const ch = r === "ashen" ? [45, 52, 57, 60] : [60, 67, 72, 76];
          rep(s, 4, 0.13, (at, i) => s.tone({ at, f: mtof(tr[i]), type: "sawtooth", dur: 0.12, vol: 0.07, lp: 2600, dirt: r === "ashen" }));
          ch.forEach((n) => s.tone({ at: s.now + 0.55, f: mtof(n), type: "sawtooth", dur: 1.6, a: 0.05, vol: 0.05, lp: 3000, lpTo: 800, verb: 0.4, dirt: r === "ashen" }));
        },
      },
      {
        id: "chime",
        name: "Victory chimes",
        note: "Bells climbing up into a chord.",
        play: (s, r) => {
          const sc = r === "ashen" ? [57, 60, 64, 69, 72] : [72, 74, 76, 79, 84];
          rep(s, 5, 0.11, (at, i) => s.bell(mtof(sc[i]), { at, dur: 1.4, vol: 0.09, verb: 0.45, pan: (i - 2) * 0.2, dirt: r === "ashen" }));
        },
      },
      {
        id: "jingle",
        name: "Chiptune jingle",
        note: "Eight quick notes and a hold.",
        play: (s, r) => {
          const m = r === "ashen" ? [57, 60, 64, 63, 60, 57, 56, 57] : [72, 76, 79, 84, 79, 84, 88, 91];
          rep(s, 8, 0.09, (at, i) => {
            s.tone({ at, f: mtof(m[i]), type: "square", dur: i === 7 ? 0.6 : 0.08, vol: 0.06, dirt: r === "ashen" });
            if (i % 2 === 0) s.tone({ at, f: mtof(m[i] - 24), type: "triangle", dur: 0.16, vol: 0.12 });
          });
        },
      },
    ],
  },
  /* ------------------------------ trials ------------------------------ */
  {
    id: "correct",
    name: "Right answer",
    group: "Trials",
    when: "A correct riddle answer, a perfect plate, a forgery caught.",
    options: [
      {
        id: "up",
        name: "Two up",
        note: "Two notes rising.",
        play: (s, r) => rep(s, 2, 0.08, (at, i) => s.tone({ at, f: mtof((r === "ashen" ? 57 : 76) + i * 7), type: "triangle", dur: 0.18, vol: 0.14, dirt: r === "ashen" })),
      },
      {
        id: "ding",
        name: "Ding",
        note: "A single bright bell.",
        play: (s, r) => s.bell(r === "ashen" ? 330 : 1046, { dur: 0.9, vol: 0.12, dirt: r === "ashen" }),
      },
      {
        id: "pluck",
        name: "Lute pluck",
        note: "A plucked major third.",
        play: (s, r) => rep(s, 2, 0.06, (at, i) => s.pluck(mtof((r === "ashen" ? 50 : 67) + i * (r === "ashen" ? 3 : 4)), { at, vol: 0.12, dirt: r === "ashen" })),
      },
    ],
  },
  {
    id: "wrong",
    name: "Wrong answer",
    group: "Trials",
    when: "A wrong answer or a wrong dish.",
    options: [
      {
        id: "buzzer",
        name: "Buzzer",
        note: "A low game-show buzz.",
        play: (s, r) => s.tone({ f: r === "ashen" ? 70 : 110, type: "sawtooth", dur: 0.35, vol: 0.09, lp: 1200, dirt: r === "ashen" }),
      },
      {
        id: "thud",
        name: "Dull thud",
        note: "Like a closed door.",
        play: (s, r) => {
          s.tone({ f: r === "ashen" ? 90 : 140, to: 50, dur: 0.25, vol: 0.4 });
          s.noise({ dur: 0.08, vol: 0.12, f: 500 });
        },
      },
      {
        id: "sour",
        name: "Sour chord",
        note: "Two notes that clash.",
        play: (s, r) => [0, 1].forEach((i) => s.tone({ f: mtof((r === "ashen" ? 46 : 64) + i), type: "square", dur: 0.4, vol: 0.05, lp: 1500, dirt: r === "ashen" })),
      },
    ],
  },
  {
    id: "tick",
    name: "Timer running out",
    group: "Trials",
    when: "The last seconds of a trial's sand timer.",
    options: [
      {
        id: "clock",
        name: "Clock tick",
        note: "Tick-tock.",
        play: (s, r) => rep(s, 4, 0.5, (at, i) => s.tone({ at, f: (r === "ashen" ? 600 : 1500) * (i % 2 ? 0.8 : 1), type: "square", dur: 0.015, vol: 0.08, lp: 3000 })),
      },
      {
        id: "heart",
        name: "Heartbeat",
        note: "A heartbeat that speeds up.",
        play: (s) => {
          const t0 = s.now;
          [0, 0.5, 0.95, 1.35, 1.7].forEach((d) => {
            s.tone({ at: t0 + d, f: 60, to: 35, dur: 0.12, vol: 0.5 });
            s.tone({ at: t0 + d + 0.14, f: 55, to: 35, dur: 0.1, vol: 0.3 });
          });
        },
      },
      {
        id: "beep",
        name: "Rising beeps",
        note: "Each beep a little higher.",
        play: (s, r) => rep(s, 4, 0.4, (at, i) => s.tone({ at, f: mtof((r === "ashen" ? 57 : 81) + i), type: "square", dur: 0.06, vol: 0.05, dirt: r === "ashen" })),
      },
    ],
  },
  /* ------------------------------ realm ------------------------------ */
  {
    id: "eclipse",
    name: "The eclipse",
    group: "Realm",
    when: "Switching realms. The Gilded version plays when you return to the light; the Ashen one when the eclipse falls.",
    options: [
      {
        id: "swell",
        name: "Deep swell",
        note: "Wind rising, then a low boom.",
        play: (s, r) => {
          const t = s.now;
          if (r === "ashen") {
            s.noise({ at: t, dur: 1.4, vol: 0.18, f: 200, to: 2400, a: 1.1 });
            s.tone({ at: t + 1.2, f: 60, to: 28, dur: 2.2, vol: 0.55 });
            s.bell(55, { at: t + 1.2, dur: 4, vol: 0.2, verb: 0.7, dirt: true });
          } else {
            s.noise({ at: t, dur: 1.4, vol: 0.12, filter: "bandpass", f: 400, to: 5000, a: 1, q: 1 });
            [72, 76, 79, 84].forEach((n, i) => s.bell(mtof(n), { at: t + 1 + i * 0.08, dur: 2, vol: 0.09, verb: 0.6 }));
          }
        },
      },
      {
        id: "reverse",
        name: "Reverse bell",
        note: "A bell played backwards, sucking in.",
        play: (s, r) => {
          const t = s.now;
          const f = r === "ashen" ? 110 : 880;
          s.tone({ at: t, f, dur: 1.2, a: 1.15, vol: 0.18, verb: 0.5, dirt: r === "ashen" });
          s.tone({ at: t, f: f * 2.76, dur: 1.2, a: 1.15, vol: 0.06, verb: 0.5 });
          if (r === "ashen") s.tone({ at: t + 1.2, f: 70, to: 30, dur: 0.6, vol: 0.6 });
          else s.bell(f * 1.5, { at: t + 1.2, dur: 1.6, vol: 0.12, verb: 0.6 });
        },
      },
      {
        id: "choir",
        name: "Choir pad",
        note: "A wordless choir swelling in.",
        play: (s, r) =>
          (r === "ashen" ? [38, 45, 48, 51] : [60, 64, 67, 71]).forEach((n, i) =>
            [-8, 8].forEach((d) => s.tone({ f: mtof(n), detune: d, type: "sawtooth", dur: 3, a: 1.2, vol: 0.035, lp: r === "ashen" ? 700 : 1600, vib: 12, verb: 0.6, pan: (i - 1.5) * 0.3, dirt: r === "ashen" }))
          ),
      },
    ],
  },
  /* ------------------------------- safa ------------------------------- */
  {
    id: "safa",
    name: "Safa, the Guardian Light",
    group: "Safa",
    when: "When the fairy speaks or glows. She stays bright in both realms, so these play the same in Ashen.",
    sameInBothRealms: true,
    options: [
      {
        id: "glass",
        name: "Glass bells",
        note: "A little rising handful of glass bells.",
        play: (s) => rep(s, 4, 0.07, (at, i) => s.bell(mtof(84 + PENTA[i + 1]), { at, dur: 1.2, vol: 0.07, verb: 0.5, pan: (i - 1.5) * 0.3 })),
      },
      {
        id: "harp",
        name: "Harp glissando",
        note: "A quick sweep up a harp.",
        play: (s) => rep(s, 8, 0.035, (at, i) => s.pluck(mtof(72 + PENTA[i % 5] + Math.floor(i / 5) * 12), { at, dur: 1, vol: 0.06, verb: 0.5 })),
      },
      {
        id: "twinkle",
        name: "Twinkle dust",
        note: "Soft sparkles scattered high up.",
        play: (s) => rep(s, 9, 0.06, (at) => s.tone({ at, f: mtof(91 + pick(PENTA)), dur: 0.25, vol: 0.1, verb: 0.6, pan: Math.random() * 1.6 - 0.8 })),
      },
      {
        id: "heart",
        name: "Heart chord",
        note: "A warm, loving chord that blooms.",
        play: (s) => {
          [64, 68, 71, 75].forEach((n, i) => s.tone({ f: mtof(n), type: "triangle", dur: 2, a: 0.25 + i * 0.05, vol: 0.06, vib: 8, verb: 0.55 }));
          s.bell(mtof(87), { at: s.now + 0.25, dur: 1.5, vol: 0.05, verb: 0.6 });
        },
      },
    ],
  },
  /* ------------------------------ music ------------------------------ */
  {
    id: "music-gilded",
    name: "Gilded Realm music",
    group: "Music",
    music: "gilded",
    when: "Loops while you explore in the light.",
    options: [
      {
        id: "waltz",
        name: "Lute waltz",
        note: "A plucked waltz in D major, warm and unhurried.",
        play: (s) => {
          const prog = [
            [50, 62, 66, 69],
            [47, 59, 62, 66],
            [43, 55, 59, 62],
            [45, 57, 61, 64],
          ];
          return loop(s, 132, 1, (i, t, _d, bus) => {
            const c = prog[Math.floor(i / 6) % 4];
            const beat = i % 3;
            if (beat === 0) s.tone({ at: t, f: mtof(c[0] - 12), type: "triangle", dur: 0.9, vol: 0.14, bus });
            else s.pluck(mtof(c[beat]), { at: t, dur: 0.5, vol: 0.05, bus, verb: 0.2 });
            if (beat === 0 && i % 6 === 0) s.pluck(mtof(c[3] + 12), { at: t, dur: 1.2, vol: 0.05, bus, verb: 0.3 });
          });
        },
      },
      {
        id: "musicbox",
        name: "Music box",
        note: "A slow, gentle bell melody over a soft pad.",
        play: (s) => {
          const mel = [76, 79, 81, 79, 76, 74, 72, 74, 76, 79, 84, 81, 79, 76, 74, -1];
          const bass = [48, 45, 41, 43];
          return loop(s, 84, 2, (i, t, d, bus) => {
            const n = mel[i % 16];
            if (n > 0) s.bell(mtof(n), { at: t, dur: 1.6, vol: 0.06, verb: 0.45, bus });
            if (i % 8 === 0) {
              const b = bass[Math.floor(i / 8) % 4];
              [b, b + 7, b + 16].forEach((x) => s.tone({ at: t, f: mtof(x), type: "triangle", dur: d * 8, a: 0.6, vol: 0.035, bus }));
            }
          });
        },
      },
      {
        id: "march",
        name: "Chiptune march",
        note: "An upbeat handheld-console adventure tune.",
        play: (s) => {
          const mel = [72, -1, 76, 79, 77, -1, 76, 74, 72, -1, 74, 76, 74, -1, 67, -1, 72, -1, 76, 79, 81, -1, 79, 77, 76, 74, 72, 74, 72, -1, -1, -1];
          const bass = [48, 48, 55, 55, 53, 53, 55, 55];
          return loop(s, 112, 2, (i, t, d, bus) => {
            const n = mel[i % 32];
            if (n > 0) s.tone({ at: t, f: mtof(n), type: "square", dur: d * 0.9, vol: 0.035, bus });
            if (i % 2 === 0) s.tone({ at: t, f: mtof(bass[Math.floor(i / 4) % 8] - 12), type: "triangle", dur: d * 1.6, vol: 0.12, bus });
            if (i % 2 === 1) s.noise({ at: t, dur: 0.03, vol: 0.03, filter: "highpass", f: 7000, bus });
          });
        },
      },
    ],
  },
  {
    id: "music-ashen",
    name: "Ashen Realm music",
    group: "Music",
    music: "ashen",
    when: "Loops while you walk the fallen world.",
    options: [
      {
        id: "heartbeat",
        name: "Heartbeat drone",
        note: "A low drone, a slow heartbeat and a distant bell.",
        play: (s) =>
          loop(s, 60, 2, (i, t, d, bus) => {
            if (i % 16 === 0) [33, 40, 45.1].forEach((n) => s.tone({ at: t, f: mtof(n), type: "sawtooth", dur: d * 17, a: 2, vol: 0.04, lp: 260, bus }));
            if (i % 2 === 0) {
              s.tone({ at: t, f: 55, to: 32, dur: 0.14, vol: 0.4, bus });
              s.tone({ at: t + 0.2, f: 50, to: 32, dur: 0.12, vol: 0.25, bus });
            }
            if (i % 32 === 12) s.bell(mtof(43), { at: t, dur: 5, vol: 0.12, verb: 0.8, dirt: true, bus });
          }),
      },
      {
        id: "dirge",
        name: "Dirge",
        note: "Slow minor chords, like a funeral organ.",
        play: (s) => {
          const prog = [
            [45, 57, 60, 64],
            [41, 57, 60, 65],
            [38, 57, 62, 65],
            [40, 56, 59, 64],
          ];
          return loop(s, 50, 1, (i, t, d, bus) => {
            if (i % 4 === 0) {
              const c = prog[Math.floor(i / 4) % 4];
              c.forEach((n, k) => [-6, 6].forEach((dt) => s.tone({ at: t, f: mtof(n - 12), detune: dt, type: k ? "sawtooth" : "triangle", dur: d * 4.2, a: 0.8, vol: k ? 0.025 : 0.1, lp: 900, bus, verb: 0.3 })));
            }
            if (i % 8 === 2) s.bell(mtof(57), { at: t, dur: 4, vol: 0.06, verb: 0.7, bus });
          });
        },
      },
      {
        id: "dread",
        name: "Dread pulse",
        note: "A pulsing low throb, wind, and a thin high whine.",
        play: (s) =>
          loop(s, 96, 4, (i, t, d, bus) => {
            const accent = i % 4 === 0;
            s.tone({ at: t, f: mtof(i % 32 < 24 ? 33 : 34), type: "square", dur: d * 0.9, vol: accent ? 0.07 : 0.04, lp: 200 + Math.sin(i / 10) * 140, bus });
            if (i % 32 === 0) {
              s.noise({ at: t, dur: d * 32, a: d * 12, vol: 0.06, filter: "bandpass", f: 300, to: 900, q: 2, bus });
              s.tone({ at: t, f: mtof(93), detune: 30, dur: d * 32, a: d * 16, vol: 0.012, vib: 40, bus });
            }
            if (i % 64 === 40) s.noise({ at: t, dur: 0.5, vol: 0.08, filter: "bandpass", f: 500, to: 120, q: 3, dirt: true, bus });
          }),
      },
    ],
  },
];

export const SOUND_GROUPS: SoundGroup[] = ["World", "Dialogue", "Combat", "Trials", "Realm", "Safa", "Music"];

/** the picks saved on the sound lab page */
export const PICKS_KEY = "chronicle-sound-picks";
