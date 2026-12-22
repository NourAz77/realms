/**
 * Sound effects for the game. Each effect has a few versions (the options in
 * lib/chronicle/audio/catalog.ts); one is picked at random per effect, and the
 * picks are reshuffled every time the hero enters a new area, so each place
 * has its own little palette of sounds. Plays per realm: bright in the Gilded
 * Realm, low and gritty in the Ashen one.
 *
 * Background music lives here too: one piece per realm (synth loops and the
 * recorded songs), picked at random per visit; a realm switch crossfades.
 */

import type { Realm } from "@/lib/chronicle/palette";
import { SOUNDS, type SoundOption } from "@/lib/chronicle/audio/catalog";
import { Synth } from "@/lib/chronicle/audio/synth";

export type Sfx = "step" | "ui" | "talk" | "page" | "item" | "hit" | "hurt" | "ko" | "death" | "champion" | "correct" | "wrong" | "tick" | "eclipse";

const MUTE_KEY = "chronicle-sound";

let synth: Synth | null = null;
let realm: Realm = "gilded";
let picks: Partial<Record<Sfx, SoundOption>> = {};
let muted: boolean | null = null;

function isBrowser() {
  return typeof window !== "undefined";
}

function audio(): Synth | null {
  if (!isBrowser()) return null;
  if (!synth) {
    try {
      synth = new Synth();
      synth.musicLevel = MUSIC_LEVEL;
    } catch {
      return null; // no Web Audio: the game just stays quiet
    }
  }
  if (synth.ctx.state === "suspended") void synth.ctx.resume();
  return synth;
}

// The audio is created lazily, by the first sound the game plays (always after
// a key press or tap, so the browser lets it start). Nothing is created on pages
// that only import this, like the sound samples page with its own synth.

export function isMuted() {
  if (muted === null) {
    try {
      muted = isBrowser() && localStorage.getItem(MUTE_KEY) === "off";
    } catch {
      muted = false;
    }
  }
  return muted;
}

export function setMuted(m: boolean) {
  muted = m;
  syncMusic();
  try {
    localStorage.setItem(MUTE_KEY, m ? "off" : "on");
  } catch {
    /* private mode: the choice lasts for this visit */
  }
}

export function setSfxRealm(r: Realm) {
  realm = r;
  syncMusic();
}

/* ------------------------------ music ------------------------------ */

/** background music sits under the effects */
const MUSIC_LEVEL = 0.7;

/** every music option for a realm: the synth loops and the recorded songs */
export function musicOptions(r: Realm): SoundOption[] {
  return SOUNDS.find((x) => x.music === r)?.options ?? [];
}

/**
 * Test-only override, set from /fantasy/settings: force a piece per
 * realm, or no music. Not a feature: without it each realm picks at random.
 */
export const MUSIC_TEST_KEY = "chronicle-music-test";
export type MusicTest = { off?: boolean; gilded?: string; ashen?: string };
export function musicTest(): MusicTest {
  try {
    const v = JSON.parse(localStorage.getItem(MUSIC_TEST_KEY) || "{}");
    return v && typeof v === "object" ? v : {};
  } catch {
    return {};
  }
}

let musicWanted = false; // only the game page asks for music
let unlocked = false; // the browser allows audio after the first key press or tap
let pieces: Partial<Record<Realm, SoundOption>> = {};
let playing: { stop: () => void; realm: Realm } | null = null;

function choosePieces() {
  const test = musicTest();
  pieces = {};
  for (const r of ["gilded", "ashen"] as Realm[]) {
    const opts = musicOptions(r);
    pieces[r] = opts.find((o) => o.id === test[r]) ?? opts[Math.floor(Math.random() * opts.length)];
  }
  musicWanted = !test.off;
}

function syncMusic() {
  const want = musicWanted && unlocked && !isMuted() && !(isBrowser() && document.hidden);
  if (!want) {
    playing?.stop();
    playing = null;
    return;
  }
  if (playing?.realm === realm) return;
  const s = audio();
  const piece = pieces[realm];
  if (!s || !piece) return;
  // a realm change crossfades: the old piece fades out as the new one fades in
  playing?.stop();
  try {
    const stop = piece.play(s, realm);
    playing = { realm, stop: typeof stop === "function" ? stop : () => {} };
  } catch {
    playing = null; // music failing must never break the game
  }
}

/**
 * Turn background music on for the game page (returns the off switch). Each
 * realm gets one piece, picked at random per visit. It starts with the first
 * key press or tap, and pauses while the tab is hidden.
 */
export function startMusic() {
  if (!isBrowser()) return () => {};
  choosePieces();
  const unlock = () => {
    unlocked = true;
    syncMusic();
  };
  const vis = () => syncMusic();
  window.addEventListener("pointerdown", unlock, { once: true });
  window.addEventListener("keydown", unlock, { once: true });
  document.addEventListener("visibilitychange", vis);
  return () => {
    musicWanted = false;
    window.removeEventListener("pointerdown", unlock);
    window.removeEventListener("keydown", unlock);
    document.removeEventListener("visibilitychange", vis);
    syncMusic();
  };
}

/** a new area: every effect gets a fresh random version */
export function reshuffle() {
  picks = {};
}

export function sfx(name: Sfx) {
  if (isMuted()) return;
  const slot = SOUNDS.find((s) => s.id === name);
  if (!slot || slot.music || slot.options.length === 0) return;
  const s = audio();
  if (!s) return;
  const opt = (picks[name] ??= slot.options[Math.floor(Math.random() * slot.options.length)]);
  try {
    opt.play(s, slot.sameInBothRealms ? "gilded" : realm);
  } catch {
    /* a sound failing must never break the game */
  }
}
