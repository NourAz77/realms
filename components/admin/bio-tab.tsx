"use client";

import React from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import type { Bio } from "@/lib/kv-types";

interface BioTabProps {
  bioForm: Partial<Bio>;
  onChange: (field: string, value: any) => void;
  onSubmit: () => Promise<void> | void;
  loading: boolean;
}

export const SKILL_CATEGORIES = [
  ["frontend", "Frontend"],
  ["backend", "Backend"],
  ["databases", "Data"],
  ["devops", "DevOps"],
  ["aiml", "AI & Data"],
  ["mobile", "Mobile"],
  ["tools", "Tools"],
  ["methodologies", "Practice"],
] as const;

export const SKILL_LEVELS = ["expert", "advanced", "intermediate"] as const;
type Level = (typeof SKILL_LEVELS)[number];

/** Read a category in any stored shape as { expert, advanced, intermediate }. */
function levelsOf(value: unknown): Record<Level, string[]> {
  const out: Record<Level, string[]> = { expert: [], advanced: [], intermediate: [] };
  if (Array.isArray(value)) {
    out.advanced = value;
  } else if (value && typeof value === "object") {
    for (const [lvl, names] of Object.entries(value as Record<string, string[]>)) {
      const key: Level =
        lvl === "expert" ? "expert" : lvl === "intermediate" ? "intermediate" : "advanced";
      out[key] = [...out[key], ...(names ?? [])];
    }
  }
  return out;
}

function Field({
  label,
  hint,
  children,
  className = "",
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={`block space-y-1.5 ${className}`}>
      <span className="text-sm font-medium">{label}</span>
      {children}
      {hint && <span className="block text-xs text-muted-foreground">{hint}</span>}
    </label>
  );
}

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-4 border-t pt-6 first:border-t-0 first:pt-0">
      <div>
        <h3 className="font-semibold">{title}</h3>
        {description && (
          <p className="text-sm text-muted-foreground">{description}</p>
        )}
      </div>
      {children}
    </section>
  );
}

/** Edits a string[] as one item per line (empty lines are dropped on save). */
function LinesField({
  value,
  onChange,
  rows = 4,
  placeholder,
}: {
  value?: string[];
  onChange: (v: string[]) => void;
  rows?: number;
  placeholder?: string;
}) {
  return (
    <Textarea
      rows={rows}
      placeholder={placeholder}
      value={(value ?? []).join("\n")}
      onChange={(e) => onChange(e.target.value.split("\n"))}
    />
  );
}

/** Small table editor for arrays of flat objects. */
function RowsEditor<T extends Record<string, string>>({
  rows,
  columns,
  onChange,
  addLabel,
}: {
  rows: T[];
  columns: Array<{ key: keyof T & string; placeholder: string; grow?: boolean }>;
  onChange: (rows: T[]) => void;
  addLabel: string;
}) {
  const empty = Object.fromEntries(columns.map((c) => [c.key, ""])) as T;
  return (
    <div className="space-y-2">
      {rows.map((row, i) => (
        <div key={i} className="flex gap-2">
          {columns.map((c) => (
            <Input
              key={c.key}
              className={c.grow ? "flex-[2]" : "flex-1"}
              placeholder={c.placeholder}
              value={row[c.key] ?? ""}
              onChange={(e) =>
                onChange(
                  rows.map((r, j) => (j === i ? { ...r, [c.key]: e.target.value } : r))
                )
              }
            />
          ))}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onChange(rows.filter((_, j) => j !== i))}
            aria-label="Remove row"
          >
            ✕
          </Button>
        </div>
      ))}
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => onChange([...rows, empty])}
      >
        + {addLabel}
      </Button>
    </div>
  );
}

export default function BioTab({
  bioForm,
  onChange,
  onSubmit,
  loading,
}: BioTabProps) {
  const skills = (bioForm.skills ?? {}) as Record<string, unknown>;

  const setSkill = (category: string, level: Level, raw: string) => {
    onChange("skills", {
      ...skills,
      [category]: { ...levelsOf(skills[category]), [level]: raw.split(",") },
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Edit Bio</CardTitle>
        <CardDescription>
          Everything shown on the classic site comes from here, Projects and
          Settings.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-8">
        <Section title="Identity" description="Hero heading, status line and spec sheet.">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Field label="Name">
              <Input value={bioForm.name || ""} onChange={(e) => onChange("name", e.target.value)} />
            </Field>
            <Field label="Title" hint="Used as roles if 'Rotating roles' is empty.">
              <Input value={bioForm.title || ""} onChange={(e) => onChange("title", e.target.value)} />
            </Field>
            <Field label="Availability" hint="Status line next to the green light.">
              <Input
                placeholder="Open to new opportunities"
                value={bioForm.availability || ""}
                onChange={(e) => onChange("availability", e.target.value)}
              />
            </Field>
            <Field label="Location">
              <Input
                placeholder="Tunis, Tunisia"
                value={bioForm.location || ""}
                onChange={(e) => onChange("location", e.target.value)}
              />
            </Field>
            <Field label="Time zone" hint="For the live clock, e.g. Africa/Tunis.">
              <Input
                placeholder="Africa/Tunis"
                value={bioForm.timeZone || ""}
                onChange={(e) => onChange("timeZone", e.target.value)}
              />
            </Field>
            <Field label="Years of experience">
              <Input
                type="number"
                min={0}
                value={bioForm.yearsOfExperience ?? ""}
                onChange={(e) =>
                  onChange(
                    "yearsOfExperience",
                    e.target.value === "" ? undefined : Number(e.target.value)
                  )
                }
              />
            </Field>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Field label="Rotating roles" hint="One per line — cycles in the hero prompt.">
              <LinesField
                value={bioForm.targetRoles}
                onChange={(v) => onChange("targetRoles", v)}
              />
            </Field>
            <Field
              label="Core stack"
              hint="One per line. Leave empty to hide this row."
            >
              <LinesField
                value={bioForm.coreStack}
                onChange={(v) => onChange("coreStack", v)}
              />
            </Field>
          </div>
          <Field label="Languages">
            <RowsEditor
              rows={(bioForm.languages ?? []) as Array<{ language: string; level: string }>}
              columns={[
                { key: "language", placeholder: "Language" },
                { key: "level", placeholder: "Level (Native, Professional…)" },
              ]}
              onChange={(v) => onChange("languages", v)}
              addLabel="Add language"
            />
          </Field>
        </Section>

        <Section title="Story">
          <Field label="Intro" hint="Paragraph under your name.">
            <Textarea
              rows={3}
              value={bioForm.intro || ""}
              onChange={(e) => onChange("intro", e.target.value)}
            />
          </Field>
          <Field label="About" hint="Leave a blank line between paragraphs.">
            <Textarea
              rows={6}
              value={bioForm.about || ""}
              onChange={(e) => onChange("about", e.target.value)}
            />
          </Field>
          <Field
            label="Highlights"
            hint='One per line. "Label: detail" makes the label bold.'
          >
            <LinesField
              rows={8}
              value={bioForm.keyAchievements}
              onChange={(v) => onChange("keyAchievements", v)}
            />
          </Field>
        </Section>

        <Section title="Stats" description="The ruled strip under the hero.">
          <RowsEditor
            rows={(bioForm.stats ?? []) as Array<{ value: string; label: string; description: string }>}
            columns={[
              { key: "value", placeholder: "30+" },
              { key: "label", placeholder: "Label" },
              { key: "description", placeholder: "Description", grow: true },
            ]}
            onChange={(v) => onChange("stats", v)}
            addLabel="Add stat"
          />
        </Section>

        <Section
          title="CV skills"
          description='The skills block on generated CVs. One line per row, "Label: skill, skill" — or group with "|": "Label: TypeScript, Python | React, Next.js". Keep it to concrete technologies; soft skills belong in your bullets. Empty = built from the Toolkit below.'
        >
          <Textarea
            rows={8}
            className="font-mono text-sm"
            placeholder={"Languages: TypeScript, Python, C#\nBackend: Node.js, NestJS, Spring Boot"}
            value={(bioForm.cvSkills ?? [])
              .map((r) =>
                r.items.length
                  ? `${r.label}:${r.items.join(r.items.some((i) => i.includes(",")) ? "|" : ",")}`
                  : r.label
              )
              .join("\n")}
            onChange={(e) =>
              onChange(
                "cvSkills",
                e.target.value.split("\n").map((line) => {
                  const i = line.indexOf(":");
                  return i === -1
                    ? { label: line, items: [] }
                    : {
                        label: line.slice(0, i),
                        items: line.slice(i + 1).split(line.includes("|") ? "|" : ","),
                      };
                })
              )
            }
          />
        </Section>

        <Section
          title="Toolkit"
          description="Comma separated. Expert = ●●●, Advanced = ●●○, Intermediate = ●○○. Empty categories are hidden."
        >
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="text-left text-muted-foreground">
                  <th className="w-28 pb-2 font-medium">Category</th>
                  {SKILL_LEVELS.map((l) => (
                    <th key={l} className="pb-2 font-medium capitalize">
                      {l}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {SKILL_CATEGORIES.map(([key, label]) => {
                  const levels = levelsOf(skills[key]);
                  return (
                    <tr key={key}>
                      <td className="py-1 pr-2 font-medium">{label}</td>
                      {SKILL_LEVELS.map((l) => (
                        <td key={l} className="py-1 pr-2">
                          <Input
                            value={levels[l].join(",")}
                            onChange={(e) => setSkill(key, l, e.target.value)}
                          />
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Section>

        <Section title="Contact & links">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Field label="Email">
              <Input value={bioForm.email || ""} onChange={(e) => onChange("email", e.target.value)} />
            </Field>
            <Field label="Photo URL">
              <Input value={bioForm.photo || ""} onChange={(e) => onChange("photo", e.target.value)} />
            </Field>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <Field label="GitHub URL">
              <Input value={bioForm.github || ""} onChange={(e) => onChange("github", e.target.value)} />
            </Field>
            <Field label="LinkedIn URL">
              <Input value={bioForm.linkedin || ""} onChange={(e) => onChange("linkedin", e.target.value)} />
            </Field>
            <Field label="Twitter URL">
              <Input value={bioForm.twitter || ""} onChange={(e) => onChange("twitter", e.target.value)} />
            </Field>
          </div>
          <p className="text-xs text-muted-foreground">
            The site uses the social links from Settings when they are saved,
            otherwise these.
          </p>
        </Section>

        <Button onClick={onSubmit} disabled={loading} variant="default">
          {loading ? "Saving..." : "Save Bio"}
        </Button>
      </CardContent>
    </Card>
  );
}
