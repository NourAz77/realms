/**
 * Server-side: turn CMS records into the small GameData the client needs.
 * Pure function, no I/O. Contact details are only the public ones /classic
 * already shows (email, GitHub, LinkedIn).
 */

import type { Bio, Education, Experience, Project, Settings, WorldConfig } from "@/lib/kv-types";
import type { ChapterData, GameData, TownInfo } from "./types";
import { TOWN_ORDER, type TownId } from "./world";

const month = new Intl.DateTimeFormat("en-GB", { month: "short", year: "numeric" });

function fmt(date?: string | null) {
  if (!date) return null;
  const d = new Date(date);
  return Number.isNaN(d.getTime()) ? null : month.format(d);
}

/** Which experience each town tells when the World tab doesn't say. */
const DEFAULT_MATCH: Partial<Record<TownId, RegExp>> = {
  hollow: /\b3s\b/i,
  guild: /wereact/i,
  academy: /gomycode/i,
  arena: /defendr/i,
  citadel: /cimf/i,
};

const clean = (l?: string[]) => (l ?? []).map((s) => s.trim()).filter(Boolean);
const years = (from: string, to: string) => (new Date(to).getTime() - new Date(from).getTime()) / (365.25 * 24 * 3600 * 1000);

function chapterOf(e: Experience): ChapterData {
  return {
    company: e.company,
    position: e.position,
    period: `${fmt(e.startDate) ?? "?"} – ${e.current ? "Present" : fmt(e.endDate) ?? "Present"}`,
    description: e.description || "",
    achievements: e.achievements ?? [],
    technologies: e.technologies ?? [],
    link: e.link || undefined,
  };
}

/** Words that tie a project to an experience: the id prefix and the company's first word. */
function keywords(e: Experience) {
  const words = [e.id.split("-")[0], (e.company.match(/[a-z0-9]+/i) ?? [""])[0]].map((w) => w.toLowerCase()).filter((w) => w.length >= 2);
  return [...new Set(words)];
}

export function buildGameData(
  bio: Bio | null,
  experiences: Experience[],
  education: Education[],
  projects: Project[],
  settings: Settings | null,
  world: WorldConfig | null
): GameData {
  const shown = experiences.filter((e) => e.showOnSite !== false);
  const careerStart = shown.map((e) => e.startDate).filter(Boolean).sort()[0];
  const bioYears = Number(bio?.yearsOfExperience) || 0;

  const towns = {} as Record<TownId, TownInfo>;
  const used = new Set<string>();
  for (const id of TOWN_ORDER) {
    const cfg = world?.towns?.[id] ?? {};
    let exp: Experience | undefined;
    if (cfg.experienceId) exp = shown.find((e) => e.id === cfg.experienceId);
    if (!exp && DEFAULT_MATCH[id]) exp = shown.find((e) => !used.has(e.id) && (DEFAULT_MATCH[id]!.test(e.id) || DEFAULT_MATCH[id]!.test(e.company)));
    if (exp) used.add(exp.id);

    let level = 1;
    if (exp && careerStart) level = Math.floor(years(careerStart, exp.startDate)) + 1;
    if (id === "camp") level = Math.max(bioYears, ...Object.values(towns).map((t) => t.level));

    const gl = clean(cfg.gildedLines);
    const al = clean(cfg.ashenLines);
    towns[id] = {
      id,
      name: cfg.name?.trim() || undefined,
      ashenName: cfg.ashenName?.trim() || undefined,
      npcName: cfg.npcName?.trim() || undefined,
      ashenNpcName: cfg.ashenNpcName?.trim() || undefined,
      lines: gl.length || al.length ? { gilded: gl.length ? gl : undefined, ashen: al.length ? al : undefined } : undefined,
      level,
      chapter: exp ? chapterOf(exp) : null,
      relics: [],
    };

    if (exp) {
      const words = keywords(exp).map((w) => new RegExp(`\\b${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`, "i"));
      towns[id].relics = projects
        .filter((p) => words.some((re) => re.test(p.id) || re.test(p.title) || re.test(p.roleAndImpact ?? "")))
        .map((p) => p.id);
    }
  }

  return {
    name: bio?.name || "The Engineer",
    title: bio?.title || "Engineer",
    years: bioYears || 5,
    intro: bio?.intro || "",
    stats: (bio?.stats ?? []).map((s) => ({ value: s.value, label: s.label, description: s.description })),
    skills: (bio?.cvSkills ?? []).map((g) => ({ label: g.label, items: clean(g.items) })).filter((g) => g.items.length),
    education: education.map((e) => ({
      id: e.id,
      school: e.school || e.institution || "",
      degree: e.degree,
      field: e.field,
      period: `${fmt(e.startDate) ?? "?"} – ${fmt(e.endDate) ?? "Present"}`,
      description: e.description || "",
      extra: [e.eqfLevel, e.credits ? `${e.credits} credits` : "", [e.location, e.country].filter(Boolean).join(", ")].filter((x): x is string => !!x),
      url: e.url || undefined,
    })),
    towns,
    relics: projects.map((p) => ({
      id: p.id,
      title: p.title,
      description: p.description,
      metrics: p.keyMetrics ?? [],
      technologies: p.technologies ?? [],
      link: p.link || undefined,
    })),
    contact: {
      email: settings?.contactEmail || bio?.email || undefined,
      github: bio?.github || settings?.socials?.github || undefined,
      linkedin: bio?.linkedin || settings?.socials?.linkedin || undefined,
    },
  };
}
