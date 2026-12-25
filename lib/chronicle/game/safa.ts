/**
 * Which Safa flies with the hero: hand-drawn Rose Ember by default.
 * /fantasy/settings can swap in any version for the current browser
 * (a dev setting; visitors always get the default).
 */

import { FAIRY_VERSIONS, FAIRY_VERSIONS_HAND, type FairyVersion } from "@/lib/chronicle/fairy";

export const SAFA_DEFAULT = "rose-hand";
export const SAFA_TEST_KEY = "chronicle-safa-test";

/** every version, and which portrait set it uses */
export const SAFA_CHOICES: Array<{ v: FairyVersion; trial: "Original" | "Hand-drawn" }> = [
  ...FAIRY_VERSIONS_HAND.map((v) => ({ v, trial: "Hand-drawn" as const })),
  ...FAIRY_VERSIONS.map((v) => ({ v, trial: "Original" as const })),
];

export function safaTestId(): string | null {
  try {
    return localStorage.getItem(SAFA_TEST_KEY);
  } catch {
    return null;
  }
}

export function safaVersion(): FairyVersion {
  const id = typeof window === "undefined" ? null : safaTestId();
  const find = (x: string | null) => SAFA_CHOICES.find((c) => c.v.id === x)?.v;
  return find(id) ?? find(SAFA_DEFAULT)!;
}
