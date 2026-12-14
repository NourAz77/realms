import type { Settings, SiteCopy } from "@/lib/kv-types";

/** Fallback text for every editable label on the classic site. */
export const DEFAULT_COPY: SiteCopy = {
  prompt: "~/nour",
  aboutTitle: "About",
  highlightsLabel: "Highlights",
  workTitle: "Selected work",
  allWorkTitle: "All projects",
  experienceTitle: "Experience",
  educationLabel: "Education",
  toolkitTitle: "Toolkit",
  contactTitle: "Let’s build something.",
  contactElsewhereLabel: "Elsewhere",
};

export function getCopy(settings: Settings | null): SiteCopy {
  const copy = { ...DEFAULT_COPY };
  for (const [k, v] of Object.entries(settings?.copy ?? {})) {
    if (typeof v === "string" && v.trim()) copy[k as keyof SiteCopy] = v;
  }
  return copy;
}
