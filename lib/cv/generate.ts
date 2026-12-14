/**
 * ATS-friendly CV & cover letter generator.
 *
 * Facts (roles, bullets, numbers, dates) come only from the CMS. The local
 * model is used for three narrow jobs — reading the job posting, writing the
 * summary, and writing the cover letter — and every AI sentence is checked
 * against the facts. If the model is off or misbehaves, deterministic text
 * built from the CMS is used instead, so generation always works.
 */

import type { Bio, Education, Experience, Project, Settings } from "@/lib/kv-types";
import { canonical, findKeywords, mentions, relevance } from "@/lib/cv/keywords";
import { askJSON, hasCliches, tidy, ungroundedNumbers } from "@/lib/cv/llm";

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

export interface CVFacts {
  bio: Bio & { phone?: string };
  experiences: Experience[];
  projects: Project[];
  education: Education[];
  settings: Settings | null;
}

export interface CVOptions {
  jobPosting: string;
  /** Optional headline override, e.g. "Senior Backend Engineer" */
  targetTitle?: string;
  /** Optional company name override (otherwise detected) */
  company?: string;
  /** Ollama model id, or null to skip AI entirely */
  model: string | null;
  documents: "cv" | "cover-letter" | "both";
  includeProjects: boolean;
  includePhone: boolean;
  /** Include roles marked "hidden on site" */
  includeHidden: boolean;
}

export interface GeneratedDoc {
  html: string;
  text: string;
}

export interface ATSReport {
  jobTitle: string;
  company: string;
  keywords: string[];
  matched: string[];
  missing: string[];
  score: number;
}

export interface CVResult {
  /** Candidate name, for export file names */
  name: string;
  cv?: GeneratedDoc;
  coverLetter?: GeneratedDoc;
  ats: ATSReport;
  usedAI: { analysis: boolean; summary: boolean; coverLetter: boolean };
  warnings: string[];
}

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const monthFmt = new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric", timeZone: "UTC" });
const fmtMonth = (d?: string | null) => {
  if (!d) return "";
  const date = new Date(d);
  return Number.isNaN(date.getTime()) ? "" : monthFmt.format(date);
};
const fmtYear = (d?: string | null) => {
  if (!d) return "";
  const date = new Date(d);
  return Number.isNaN(date.getTime()) ? "" : String(date.getUTCFullYear());
};
const dateRange = (e: Experience) =>
  `${fmtMonth(e.startDate)} – ${e.current || !e.endDate ? "Present" : fmtMonth(e.endDate)}`;

const prettyUrl = (u?: string) =>
  (u || "").replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");

const unique = <T,>(list: T[]) => [...new Set(list)];

/** Not skills: work mode, regions, seniority, contract type. */
const NOISE =
  /^(remote|hybrid|on[-\s]?site|onsite|emea|apac|europe|eu|us|uk|mena|mea|worldwide|full[-\s]?time|part[-\s]?time|contract|permanent|senior|junior|mid[-\s]?level|lead|staff|principal|english|french|german|arabic|spanish|\d+\+?\s*years?.*)$/i;

/**
 * Ask the model for one field, validate it, and retry once with feedback
 * about what was wrong. Returns the accepted text or the last problem.
 */
async function draft(
  model: string,
  system: string,
  user: string,
  maxTokens: number,
  read: (json: Record<string, unknown> | null) => string,
  check: (text: string) => string | null
): Promise<{ text: string | null; problem: string | null }> {
  let problem: string | null = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    const prompt = problem
      ? `${user}\n\nYOUR PREVIOUS DRAFT WAS REJECTED: ${problem}\nWrite it again following every rule.`
      : user;
    const text = read(await askJSON<Record<string, unknown>>(model, system, prompt, maxTokens));
    problem = text ? check(text) : "it was empty or not valid JSON";
    if (!problem) return { text, problem: null };
  }
  return { text: null, problem };
}

/** Bullets that start with an action verb read well on a CV and after "I …". */
const VERB = /^(?:[A-Z][a-z]+ed|Built|Led|Ran|Taught|Shipped|Drove|Made|Grew|Cut|Wrote|Set|Won|Brought|Define|Lead|Own)\b/;
const shortCompany = (c: string) => c.split(/\s+[—–-]\s+/)[0];

/**
 * How strong a bullet is for this job. Keyword overlap is capped so a
 * keyword-stuffed line can't outrank a real achievement; hard numbers and an
 * action verb count as much as relevance.
 */
const strength = (b: string, keywords: string[]) =>
  Math.min(relevance(b, keywords), 2) + (/\d/.test(b) ? 1 : 0) + (VERB.test(b) ? 1 : -1);

/** Stable sort by score desc, keeping original order on ties. */
function rank<T>(items: T[], score: (t: T) => number): T[] {
  return items
    .map((item, i) => ({ item, i, s: score(item) }))
    .sort((a, b) => b.s - a.s || a.i - b.i)
    .map(({ item }) => item);
}

const LEVEL: Record<string, number> = { expert: 3, advanced: 2, proficient: 2, intermediate: 1 };
const CATEGORY_LABELS: Record<string, string> = {
  frontend: "Frontend",
  backend: "Backend",
  databases: "Databases",
  devops: "DevOps & Infrastructure",
  aiml: "AI & Data",
  mobile: "Mobile",
  tools: "Tools & Testing",
  methodologies: "Practices",
};

/** bio.skills → [{label, items}] with job-relevant, higher-level skills first. */
function skillRows(skills: Bio["skills"], keywords: string[]) {
  const seen = new Set<string>();
  const rows: Array<{ label: string; items: string[] }> = [];
  for (const [key, label] of Object.entries(CATEGORY_LABELS)) {
    const value = (skills as Record<string, unknown>)?.[key];
    if (!value) continue;
    const entries: Array<{ name: string; level: number }> = [];
    if (Array.isArray(value)) value.forEach((n: string) => entries.push({ name: n, level: 2 }));
    else
      for (const [lvl, names] of Object.entries(value as Record<string, string[]>))
        (names ?? []).forEach((n) => entries.push({ name: n, level: LEVEL[lvl] ?? 2 }));
    const items = rank(
      entries.filter((e) => !seen.has(e.name.toLowerCase())),
      (e) => (keywords.some((k) => mentions(e.name, k)) ? 10 : 0) + e.level
    ).map((e) => e.name);
    items.forEach((n) => seen.add(n.toLowerCase()));
    if (items.length) rows.push({ label, items });
  }
  return rows;
}

/** First "Job title" looking line of a posting, as a fallback. */
function guessTitle(job: string) {
  const line = job
    .split("\n")
    .map((l) => l.trim())
    .find((l) => l.length > 3 && l.length < 80 && /engineer|developer|lead|architect|manager|cto|head of|scientist|devops|sre/i.test(l));
  return (
    line
      ?.replace(/^(job\s*title|position|role)\s*[:\-–]\s*/i, "")
      .replace(/\s*[([].*?[)\]]\s*$/, "") // "(Remote, EMEA)"
      .trim() ?? ""
  );
}

function guessCompany(job: string) {
  const m = job.match(
    /(?:\b[Aa]t|\b[Jj]oin|^[Aa]bout|\b[Aa]bout)[ \t]+([A-Z][\w&.\-]*(?:[ \t]+[A-Z][\w&.\-]*){0,3})(?=[ \t]*(?:[,.!:\n]|$|[ \t]+(?:is|are|we|as|and|builds?|–|-)))/m
  );
  return m?.[1]?.trim() ?? "";
}

/* ------------------------------------------------------------------ */
/* Main                                                                */
/* ------------------------------------------------------------------ */

export async function generateDocuments(facts: CVFacts, opts: CVOptions): Promise<CVResult> {
  const warnings: string[] = [];
  const usedAI = { analysis: false, summary: false, coverLetter: false };
  const { bio, settings } = facts;
  const job = opts.jobPosting.trim().slice(0, 12_000);

  /* ---------- 1. Understand the job ---------- */
  let jobTitle = opts.targetTitle?.trim() || "";
  let company = opts.company?.trim() || "";
  let keywords = findKeywords(job);

  if (opts.model) {
    const analysis = await askJSON<{ jobTitle?: string; company?: string; keywords?: string[] }>(
      opts.model,
      "You extract structured data from job postings. Reply with JSON only.",
      `From the job posting below, return JSON with:
- "jobTitle": the exact role title being hired for
- "company": the hiring company's name, or "" if not stated
- "keywords": up to 25 short skills, technologies, tools or practices the posting asks for (1–3 words each, as written in the posting)

JOB POSTING:
"""
${job}
"""`,
      500
    );
    if (analysis) {
      usedAI.analysis = true;
      jobTitle ||= tidy(analysis.jobTitle ?? "");
      company ||= tidy(analysis.company ?? "");
      const extra = (analysis.keywords ?? [])
        .filter((k) => typeof k === "string" && k.trim() && k.split(/\s+/).length <= 3 && k.length <= 30)
        .filter((k) => !NOISE.test(k.trim()))
        .map(canonical);
      keywords = unique([...keywords, ...extra]);
    } else {
      warnings.push("The AI couldn't read the job posting; used keyword matching only.");
    }
  }
  jobTitle ||= guessTitle(job);
  company ||= guessCompany(job);
  keywords = keywords.slice(0, 35);

  /* ---------- 2. Select & order the facts ---------- */
  const experiences = facts.experiences
    .filter((e) => opts.includeHidden || e.showOnSite !== false)
    // Standard CV order: newest start date first
    .sort((a, b) => (b.startDate || "").localeCompare(a.startDate || ""));

  let fullTimeSeen = 0;
  const roles = experiences.map((e) => {
    const cap =
      e.type === "intern" ? 2 : e.type === "parttime" ? 3 : fullTimeSeen++ < 2 ? 6 : 4;
    // The first bullet in the CMS is the author's lead and stays first; the rest are ranked.
    const [lead, ...rest] = (e.achievements ?? []).filter(Boolean);
    const bullets = (lead ? [lead, ...rank(rest, (a) => strength(a, keywords))] : []).slice(0, cap);
    const tech = rank(e.technologies ?? [], (t) => (keywords.some((k) => mentions(t, k)) ? 1 : 0));
    return { e, bullets, tech };
  });

  const projects = opts.includeProjects
    ? rank(facts.projects, (p) =>
        relevance(
          [p.title, p.description, ...(p.keyMetrics ?? []), ...(p.technologies ?? p.stack ?? [])].join(" "),
          keywords
        ) * 2 + (p.featured ? 1 : 0)
      ).slice(0, 2)
    : [];

  /** First sentence only, to keep the CV to two pages. */
  const firstSentence = (t: string) => (t.match(/^.*?[.!?](?=\s|$)/)?.[0] ?? t).trim();

  const skills = bio.cvSkills?.length
    ? bio.cvSkills
        .map((row) => ({
          label: row.label,
          // Curated groups ("React, Next.js") keep the author's order; flat lists lead with job matches
          items: row.items.some((i) => i.includes(","))
            ? row.items
            : rank(row.items, (n) => (keywords.some((k) => mentions(n, k)) ? 1 : 0)),
        }))
        .filter((row) => row.label && row.items.length)
    : skillRows(bio.skills, keywords);
  const email = settings?.contactEmail || bio.email;
  const linkedin = settings?.socials?.linkedin || bio.linkedin;
  const github = settings?.socials?.github || bio.github;
  const headline = opts.targetTitle?.trim() || bio.title;

  // Everything the model is allowed to know; also the reference for number checks.
  const bulletObjs = rank(
    roles.flatMap((r) => r.bullets.map((b) => ({ b, role: r.e }))),
    ({ b }) => strength(b, keywords)
  );
  const topBullets = bulletObjs.slice(0, 10).map(({ b, role }) => `${b} (${role.position}, ${role.company})`);
  const candidateText = [
    bio.intro,
    bio.about,
    ...experiences.flatMap((e) => [e.position, e.company, e.description ?? "", ...(e.achievements ?? []), ...(e.technologies ?? [])]),
    ...facts.projects.flatMap((p) => [p.title, p.description, ...(p.keyMetrics ?? []), ...(p.technologies ?? [])]),
    ...skills.flatMap((s) => s.items),
  ].join("\n");
  const matchedSkills = keywords.filter((k) => mentions(candidateText, k));
  const factSheet = `NAME: ${bio.name}
HEADLINE: ${headline}
YEARS OF EXPERIENCE: ${bio.yearsOfExperience ?? ""}+
LOCATION: ${bio.location ?? ""}
INTRO: ${bio.intro}
ROLES:
${roles.map((r) => `- ${r.e.position} at ${r.e.company} (${dateRange(r.e)})${r.e.description ? `: ${r.e.description}` : ""}`).join("\n")}
MOST RELEVANT ACHIEVEMENTS:
${topBullets.map((b) => `- ${b}`).join("\n")}
SKILLS THAT MATCH THE JOB: ${matchedSkills.join(", ") || "(none detected)"}
LANGUAGES: ${(bio.languages ?? []).map((l) => `${l.language} (${l.level})`).join(", ")}`;

  const current = experiences.find((e) => e.current) ?? experiences[0];

  /* ---------- 3. Summary ---------- */
  const fallbackSummary = tidy(
    `${bio.intro}${matchedSkills.length ? ` Hands-on with ${listJoin(matchedSkills.slice(0, 6))}.` : ""}`
  );
  let summary = fallbackSummary;
  if (opts.model && opts.documents !== "cover-letter") {
    const titleClaim =
      jobTitle && !headline.toLowerCase().includes(jobTitle.toLowerCase()) ? jobTitle.toLowerCase() : "";
    const result = await draft(
      opts.model,
      `You write professional summaries for software engineers' CVs. Rules:
- Use ONLY the facts provided. Never invent employers, titles, numbers, skills or achievements.
- Describe the candidate with their own HEADLINE / current title — never with the target job's title.
- Implied first person: no "I", "me" or "my", and never the candidate's name (e.g. "Principal Engineer with 5+ years…").
- 3 flowing sentences, 50–85 words, plain text.
- Lead with the role and years of experience, then the most relevant achievements, then the matching skills.
- Naturally include up to 5 of the "skills that match the job".
- No clichés (passionate, results-driven, team player, hard-working, synergy).
Reply as JSON: {"summary": "..."}`,
      `TARGET JOB (for tailoring only, not the candidate's title): ${jobTitle || "(not stated)"}${company ? ` at ${company}` : ""}

FACTS:
${factSheet}`,
      400,
      (json) => tidy(String(json?.summary ?? "")),
      (text) => {
        const bad = ungroundedNumbers(text, factSheet);
        if (bad.length) return `it used numbers that are not in the facts (${bad.join(", ")})`;
        if (titleClaim && text.toLowerCase().includes(titleClaim))
          return `it called the candidate a "${jobTitle}", which is not their title`;
        if (/\b(I|me|my)\b/.test(text)) return "it used first-person pronouns";
        if (text.includes(bio.name) || text.includes(bio.name.split(" ")[0] + " ")) return "it used the candidate's name";
        if (hasCliches(text)) return "it used clichés or placeholders";
        if (text.length < 120 || text.length > 800) return "it was not 50–85 words";
        return null;
      }
    );
    if (result.text) {
      summary = result.text;
      usedAI.summary = true;
    } else {
      warnings.push(`AI summary not used (${result.problem}); used your CMS intro instead.`);
    }
  }

  /* ---------- 4. CV ---------- */
  let cv: GeneratedDoc | undefined;
  if (opts.documents !== "cover-letter") {
    const contact = [
      bio.location,
      opts.includePhone ? bio.phone : "",
      email,
      prettyUrl(linkedin),
      prettyUrl(github),
    ].filter(Boolean) as string[];

    const html: string[] = [];
    const text: string[] = [];

    html.push(`<header><h1>${esc(bio.name)}</h1><p class="headline">${esc(headline)}</p><p class="contact">${contact
      .map((c) => (c.includes("linkedin.com") || c.includes("github.com") ? `<a href="https://${esc(c)}">${esc(c)}</a>` : c.includes("@") ? `<a href="mailto:${esc(c)}">${esc(c)}</a>` : esc(c)))
      .join(" | ")}</p></header>`);
    text.push(bio.name.toUpperCase(), headline, contact.join(" | "), "");

    html.push(section("Summary", `<p>${esc(summary)}</p>`));
    text.push("SUMMARY", summary, "");

    // Rows can hold groups ("React, Next.js, Angular"); groups are separated with " | "
    const joinItems = (items: string[]) => items.join(items.some((i) => i.includes(",")) ? " | " : ", ");
    html.push(
      section(
        "Skills",
        `<ul class="skills">${skills.map((s) => `<li><strong>${esc(s.label)}:</strong> ${esc(joinItems(s.items))}</li>`).join("")}</ul>`
      )
    );
    text.push("SKILLS", ...skills.map((s) => `${s.label}: ${joinItems(s.items)}`), "");

    html.push(
      section(
        "Experience",
        roles
          .map(
            ({ e, bullets, tech }) => `<div class="item">
  <div class="row"><span><strong>${esc(roleTitle(e))}</strong>, ${esc(e.company)}${e.link ? ` (<a href="${esc(e.link)}">${esc(prettyUrl(e.link))}</a>)` : ""}</span><span class="date">${esc(dateRange(e))}</span></div>
  ${e.location ? `<div class="meta">${esc(e.location)}</div>` : ""}
  ${e.note ? `<div class="meta note">${esc(e.note)}</div>` : ""}
  ${e.description && bullets.length < 2 ? `<p class="desc">${esc(e.description)}</p>` : ""}
  ${bullets.length ? `<ul>${bullets.map((b) => `<li>${linkify(esc(b))}</li>`).join("")}</ul>` : ""}
  ${tech.length ? `<p class="tech"><strong>Technologies:</strong> ${esc(tech.join(", "))}</p>` : ""}
</div>`
          )
          .join("")
      )
    );
    text.push("EXPERIENCE");
    for (const { e, bullets, tech } of roles) {
      text.push(
        `${roleTitle(e)}, ${e.company}${e.link ? ` (${prettyUrl(e.link)})` : ""} | ${dateRange(e)}${e.location ? ` | ${e.location}` : ""}`
      );
      if (e.note) text.push(e.note);
      if (e.description && bullets.length < 2) text.push(e.description);
      bullets.forEach((b) => text.push(`- ${b}`));
      if (tech.length) text.push(`Technologies: ${tech.join(", ")}`);
      text.push("");
    }

    if (projects.length) {
      html.push(
        section(
          "Selected Projects",
          projects
            .map((p) => {
              const stack = p.technologies?.length ? p.technologies : p.stack ?? [];
              const results = (p.keyMetrics ?? []).slice(0, 3);
              return `<div class="item">
  <div class="row"><span><strong>${esc(p.title)}</strong>${p.link ? ` | <a href="${esc(p.link)}">${esc(prettyUrl(p.link))}</a>` : ""}</span></div>
  <p class="desc">${esc(firstSentence(p.description))}${results.length ? ` <span class="results">Results: ${esc(results.join("; "))}.</span>` : ""}</p>
  ${stack.length ? `<p class="tech"><strong>Technologies:</strong> ${esc(stack.join(", "))}</p>` : ""}
</div>`;
            })
            .join("")
        )
      );
      text.push("SELECTED PROJECTS");
      for (const p of projects) {
        const results = (p.keyMetrics ?? []).slice(0, 3);
        text.push(
          `${p.title}${p.link ? ` | ${prettyUrl(p.link)}` : ""}`,
          `${firstSentence(p.description)}${results.length ? ` Results: ${results.join("; ")}.` : ""}`
        );
        const stack = p.technologies?.length ? p.technologies : p.stack ?? [];
        if (stack.length) text.push(`Technologies: ${stack.join(", ")}`);
        text.push("");
      }
    }

    if (facts.education.length) {
      const eduLines = facts.education.map((ed) => {
        const school = ed.school || ed.institution || "";
        const years = [fmtYear(ed.startDate), fmtYear(ed.endDate)].filter(Boolean).join(" – ");
        return {
          title: [ed.degree, ed.field].filter(Boolean).join(", "),
          where: [school, ed.location].filter(Boolean).join(", "),
          years,
        };
      });
      html.push(
        section(
          "Education",
          eduLines
            .map(
              (l) => `<div class="item"><div class="row"><span><strong>${esc(l.title)}</strong></span><span class="date">${esc(l.years)}</span></div><div class="meta">${esc(l.where)}</div></div>`
            )
            .join("")
        )
      );
      text.push("EDUCATION", ...eduLines.flatMap((l) => [`${l.title} | ${l.years}`, l.where]), "");
    }

    if (bio.languages?.length) {
      const langs = bio.languages.map((l) => `${l.language} (${l.level})`).join(", ");
      html.push(section("Languages", `<p>${esc(langs)}</p>`));
      text.push("LANGUAGES", langs);
    }

    cv = {
      html: wrapDocument(`${bio.name} – CV`, html.join("\n"), CV_CSS),
      text: text.join("\n").replace(/\n{3,}/g, "\n\n").trim() + "\n",
    };
  }

  /* ---------- 5. Cover letter ---------- */
  let coverLetter: GeneratedDoc | undefined;
  if (opts.documents !== "cv") {
    const role = jobTitle || "open";
    // Present-tense bullets ("Define …") don't read well after "At X, I …"
    const sayable = bulletObjs.filter(({ b }) => VERB.test(b) && !/^(Define|Lead|Own)\b/.test(b));
    const asSentence = ({ b, role }: { b: string; role: Experience }) =>
      `At ${shortCompany(role.company)}, I ${lowerFirst(b).replace(/\.$/, "")}.`;
    const leadership = rank(
      sayable.filter(({ b }) => /mentor|taught|teach|managed|team/i.test(b)),
      ({ b }) => (/\d/.test(b) ? 1 : 0)
    )[0];
    // One achievement per employer, so the letter doesn't repeat "At X, …"
    const technical = sayable
      .filter((x) => x !== leadership)
      .filter((x, i, all) => all.findIndex((y) => y.role.company === x.role.company) === i)
      .slice(0, 3);
    const fallback = [
      `I'm applying for the ${role} role${company ? ` at ${company}` : ""}. ${current ? `I'm currently ${current.position} at ${shortCompany(current.company)}, ` : ""}with ${bio.yearsOfExperience ?? ""}+ years of hands-on engineering experience${matchedSkills.length ? ` across ${listJoin(matchedSkills.slice(0, 4))}` : ""}.`,
      technical.length ? technical.map(asSentence).join(" ") : "",
      leadership ? `Beyond the code, I invest in people. ${asSentence(leadership)}` : "",
      `I'd welcome a conversation about how I can help ${company || "your team"}. You can reach me at ${email}${opts.includePhone && bio.phone ? ` or ${bio.phone}` : ""}.`,
    ].filter(Boolean);

    let paragraphs = fallback;
    if (opts.model) {
      const result = await draft(
        opts.model,
        `You write concise, specific cover letters for software engineers. Rules:
- Use ONLY the candidate facts provided. Never invent employers, titles, numbers, skills or achievements.
- You may refer to the company's needs as described in the job posting.
- Exactly 4 paragraphs, 220–320 words in total, plain text, first person.
- Paragraph 1: the role${company ? " and company" : ""} and why this candidate fits, in one or two sentences.
- Paragraph 2: two or three achievements from the facts that best match the job, with their real numbers.
- Paragraph 3: leadership, mentoring or teaching from the facts, tied to what the job needs.
- Paragraph 4: a short, confident close inviting a conversation.
- No greeting, no sign-off, no placeholders, no clichés ("I am writing to express", passionate, results-driven, team player).
Reply as JSON: {"paragraphs": ["...", "...", "...", "..."]}`,
        `TARGET JOB: ${jobTitle || "(not stated)"}${company ? ` at ${company}` : ""}

JOB POSTING (for context only):
"""
${job.slice(0, 4000)}
"""

CANDIDATE FACTS:
${factSheet}
CONTACT: ${email}`,
        900,
        (json) =>
          (Array.isArray(json?.paragraphs) ? (json.paragraphs as unknown[]) : [])
            .map((p) => tidy(String(p)))
            .filter(Boolean)
            .join("\n\n"),
        (text) => {
          const paras = text.split("\n\n");
          if (paras.length < 3) return "it had fewer than 3 paragraphs";
          const bad = ungroundedNumbers(text, `${factSheet}\n${job}\n${email}\n${bio.phone ?? ""}`);
          if (bad.length) return `it used numbers that are not in the facts (${bad.join(", ")})`;
          if (hasCliches(text)) return "it used clichés or placeholders";
          const words = text.split(/\s+/).length;
          if (words < 150 || words > 420) return `it was ${words} words, not 220–320`;
          return null;
        }
      );
      if (result.text) {
        paragraphs = result.text.split("\n\n");
        usedAI.coverLetter = true;
      } else {
        warnings.push(`AI cover letter not used (${result.problem}); used the template letter.`);
      }
    }

    const greeting = company ? `Dear ${company} Hiring Team,` : "Dear Hiring Manager,";
    const today = new Intl.DateTimeFormat("en-US", { dateStyle: "long" }).format(new Date());
    const signature = [bio.name, email, opts.includePhone ? bio.phone : "", prettyUrl(linkedin)].filter(Boolean) as string[];

    coverLetter = {
      html: wrapDocument(
        `${bio.name} – Cover Letter`,
        `<header class="letter-head"><h1>${esc(bio.name)}</h1><p class="contact">${esc(
          [bio.location, email, opts.includePhone ? bio.phone : "", prettyUrl(linkedin)].filter(Boolean).join(" | ")
        )}</p></header>
<p class="date">${esc(today)}</p>
${jobTitle ? `<p><strong>Re: ${esc(jobTitle)}${company ? ` – ${esc(company)}` : ""}</strong></p>` : ""}
<p>${esc(greeting)}</p>
${paragraphs.map((p) => `<p>${esc(p)}</p>`).join("\n")}
<p>Best regards,<br>${signature.map(esc).join("<br>")}</p>`,
        LETTER_CSS
      ),
      text: [
        bio.name,
        [bio.location, email, opts.includePhone ? bio.phone : ""].filter(Boolean).join(" | "),
        "",
        today,
        jobTitle ? `Re: ${jobTitle}${company ? ` – ${company}` : ""}` : "",
        "",
        greeting,
        "",
        paragraphs.join("\n\n"),
        "",
        "Best regards,",
        ...signature,
      ]
        .join("\n")
        .replace(/\n{3,}/g, "\n\n")
        .trim() + "\n",
    };
  }

  /* ---------- 6. ATS report ---------- */
  const reference = cv?.text ?? candidateText;
  const matched = keywords.filter((k) => mentions(reference, k));
  const missing = keywords.filter((k) => !matched.includes(k));
  const ats: ATSReport = {
    jobTitle,
    company,
    keywords,
    matched,
    missing,
    score: keywords.length ? Math.round((matched.length / keywords.length) * 100) : 0,
  };

  return { name: bio.name, cv, coverLetter, ats, usedAI, warnings };
}

/* ------------------------------------------------------------------ */
/* Rendering                                                           */
/* ------------------------------------------------------------------ */

function listJoin(items: string[]) {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

function lowerFirst(s: string) {
  // Keep acronyms / proper nouns ("CI/CD", "BeeFood") intact
  return /^[A-Z][a-z]/.test(s) && !/^[A-Z][a-z]+[A-Z]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s;
}

/** "IT Instructor" → "IT Instructor (Part-time)" for part-time roles. */
function roleTitle(e: Experience) {
  return e.type === "parttime" && !/part[-\s]?time/i.test(e.position) ? `${e.position} (Part-time)` : e.position;
}

/** Turn bare domains in (already escaped) text into links, e.g. "e-timbres.finances.gov.tn/fr". */
function linkify(escaped: string) {
  return escaped.replace(
    /(?<![\w@/.-])((?:[a-z0-9-]+\.)+(?:gg|tn|com|io|dev|org|app)(?:\/[\w\-./]*[\w/])?)/gi,
    '<a href="https://$1">$1</a>'
  );
}

function section(title: string, body: string) {
  return `<section><h2>${esc(title)}</h2>${body}</section>`;
}

function wrapDocument(title: string, body: string, css: string) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${esc(title)}</title>
<style>${css}</style>
</head>
<body>
${body}
</body>
</html>`;
}

/* Single column, standard fonts and headings, real text: what ATS parsers like. */
const CV_CSS = `
@page { size: A4; margin: 11mm 14mm; }
* { box-sizing: border-box; }
body { font-family: Arial, Helvetica, sans-serif; font-size: 10pt; line-height: 1.32; color: #111; margin: 0 auto; max-width: 780px; padding: 24px; background: #fff; }
@media print { body { padding: 0; max-width: none; } a { color: inherit; } }
h1 { font-size: 21pt; margin: 0; letter-spacing: -0.2px; color: #2e1065; }
.headline { font-size: 11.5pt; font-weight: bold; color: #6d28d9; margin: 2px 0 4px; }
.contact { font-size: 9.5pt; color: #333; margin: 0; }
a { color: #6d28d9; text-decoration: none; }
section { margin-top: 9px; }
h2 { font-size: 11pt; text-transform: uppercase; letter-spacing: 0.6px; color: #4c1d95; border-bottom: 1.5px solid #a78bfa; padding-bottom: 2px; margin: 0 0 6px; }
p { margin: 0 0 4px; }
ul { margin: 3px 0 4px; padding-left: 18px; }
li { margin: 0 0 1px; }
.skills { list-style: none; padding: 0; }
.item { margin-bottom: 7px; page-break-inside: avoid; }
.row { display: flex; justify-content: space-between; gap: 12px; }
.date { white-space: nowrap; color: #333; }
.meta { font-size: 9.5pt; color: #444; }
.note { font-style: italic; }
.desc { color: #222; }
.tech { font-size: 9.5pt; color: #333; }
`;

const LETTER_CSS = `
@page { size: A4; margin: 22mm 22mm; }
body { font-family: Arial, Helvetica, sans-serif; font-size: 11pt; line-height: 1.55; color: #111; margin: 0 auto; max-width: 720px; padding: 32px; background: #fff; }
@media print { body { padding: 0; max-width: none; } }
h1 { font-size: 18pt; margin: 0; color: #2e1065; }
.contact { font-size: 9.5pt; color: #333; margin: 2px 0 0; }
.letter-head { border-bottom: 1.5px solid #a78bfa; padding-bottom: 8px; margin-bottom: 18px; }
.date { color: #333; }
p { margin: 0 0 12px; }
`;
