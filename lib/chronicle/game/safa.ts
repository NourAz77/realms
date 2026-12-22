/**
 * Which Safa flies with the hero. The default is Rose Ember from the new
 * trial (the hand-placed portrait with her real hair). The test page at
 * /fantasy/settings can swap in any version from either trial, for
 * this browser only. Not a feature: visitors always get the default.
 */

import { FAIRY_VERSIONS, FAIRY_VERSIONS_HAND, type FairyVersion } from "@/lib/chronicle/fairy";

export const SAFA_DEFAULT = "rose-hand";
export const SAFA_TEST_KEY = "chronicle-safa-test";

/** every version, with which trial it comes from */
export const SAFA_CHOICES: Array<{ v: FairyVersion; trial: "First trial" | "New trial" }> = [
  ...FAIRY_VERSIONS_HAND.map((v) => ({ v, trial: "New trial" as const })),
  ...FAIRY_VERSIONS.map((v) => ({ v, trial: "First trial" as const })),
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
