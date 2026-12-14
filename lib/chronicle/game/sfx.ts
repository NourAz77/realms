/**
 * Sound hook. Sound is a later phase; every game event already calls this so
 * wiring audio in later is a one-file change. Muted by default.
 */
export type Sfx = "step" | "talk" | "page" | "item" | "hit" | "hurt" | "ko" | "death" | "champion" | "eclipse";

export function sfx(_name: Sfx) {
  // intentionally silent for now
}
