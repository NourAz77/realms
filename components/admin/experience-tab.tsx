"use client";

import React, { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { Education, Experience } from "@/lib/kv-types";

interface ExperienceTabProps {
  apiKey: string;
  onMessage: (type: "success" | "error", text: string) => void;
}

const TYPES: Experience["type"][] = ["fulltime", "parttime", "contract", "freelance", "intern"];

const clean = (l?: string[]) => (l ?? []).map((s) => s.trim()).filter(Boolean);
const slug = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "entry";

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-medium">{label}</span>
      {children}
      {hint && <span className="block text-xs text-muted-foreground">{hint}</span>}
    </label>
  );
}

/** <input type="month"> works with "YYYY-MM"; we store "YYYY-MM-01". */
const toMonth = (d?: string | null) => (d ? d.slice(0, 7) : "");
const fromMonth = (m: string) => (m ? `${m}-01` : "");

export default function ExperienceTab({ apiKey, onMessage }: ExperienceTabProps) {
  const [experiences, setExperiences] = useState<Experience[]>([]);
  const [education, setEducation] = useState<Education[]>([]);
  const [open, setOpen] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([fetch("/api/cms/experiences"), fetch("/api/cms/education")])
      .then(async ([e, ed]) => {
        if (e.ok) setExperiences(await e.json());
        if (ed.ok) setEducation(await ed.json());
      })
      .catch(() => onMessage("error", "Failed to load experience data"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const updateExp = (id: string, patch: Partial<Experience>) =>
    setExperiences((list) => list.map((x) => (x.id === id ? { ...x, ...patch } : x)));
  const updateEdu = (id: string, patch: Partial<Education>) =>
    setEducation((list) => list.map((x) => (x.id === id ? { ...x, ...patch } : x)));

  const addExperience = () => {
    const id = `experience-${Date.now()}`;
    setExperiences((l) => [
      {
        id,
        company: "",
        position: "",
        startDate: "",
        endDate: null,
        current: true,
        achievements: [],
        technologies: [],
        type: "fulltime",
      },
      ...l,
    ]);
    setOpen(id);
  };

  const addEducation = () => {
    const id = `education-${Date.now()}`;
    setEducation((l) => [{ id, school: "", degree: "", field: "", startDate: "", endDate: "" }, ...l]);
    setOpen(id);
  };

  const put = async (path: string, body: unknown) => {
    const res = await fetch(path, {
      method: "PUT",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error((await res.json()).error || `Failed to save ${path}`);
    return res.json();
  };

  const saveAll = async () => {
    try {
      setSaving(true);
      const exps = experiences.map((x) => ({
        ...x,
        id: x.id.startsWith("experience-") && x.company ? slug(`${x.company}-${x.position}`) : x.id,
        endDate: x.current ? null : x.endDate || null,
        achievements: clean(x.achievements),
        technologies: clean(x.technologies),
      }));
      const edus = education.map((x) => ({
        ...x,
        id: x.id.startsWith("education-") && (x.school || x.institution)
          ? slug(`${x.school || x.institution}-${x.degree}`)
          : x.id,
      }));
      const [e, ed] = await Promise.all([
        put("/api/cms/experiences", exps),
        put("/api/cms/education", edus),
      ]);
      setExperiences(e);
      setEducation(ed);
      onMessage("success", "Experience & education saved");
    } catch (err) {
      onMessage("error", err instanceof Error ? err.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-row items-start justify-between gap-4">
          <div>
            <CardTitle>Experience ({experiences.length})</CardTitle>
            <CardDescription>
              Shown as the timeline on the site (sorted by date) and used by the CV generator.
            </CardDescription>
          </div>
          <Button variant="outline" size="sm" onClick={addExperience}>
            + Add role
          </Button>
        </CardHeader>
        <CardContent className="space-y-3">
          {experiences.map((x) => {
            const isOpen = open === x.id;
            return (
              <div key={x.id} className="rounded-lg border">
                <button
                  type="button"
                  className="flex w-full items-center justify-between gap-4 p-4 text-left"
                  onClick={() => setOpen(isOpen ? null : x.id)}
                >
                  <span>
                    <span className="font-semibold">{x.position || "New role"}</span>
                    <span className="text-muted-foreground"> @ {x.company || "…"}</span>
                    {x.showOnSite === false && (
                      <span className="ml-2 text-xs text-muted-foreground">(hidden on site)</span>
                    )}
                  </span>
                  <span className="font-mono text-xs text-muted-foreground">
                    {toMonth(x.startDate)} → {x.current ? "present" : toMonth(x.endDate)}
                  </span>
                </button>

                {isOpen && (
                  <div className="space-y-4 border-t p-4">
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      <Field label="Position">
                        <Input value={x.position} onChange={(e) => updateExp(x.id, { position: e.target.value })} />
                      </Field>
                      <Field label="Company">
                        <Input value={x.company} onChange={(e) => updateExp(x.id, { company: e.target.value })} />
                      </Field>
                      <Field label="Location" hint='e.g. "Tunis, Tunisia · Hybrid"'>
                        <Input value={x.location || ""} onChange={(e) => updateExp(x.id, { location: e.target.value })} />
                      </Field>
                      <Field label="Type">
                        <select
                          value={x.type}
                          onChange={(e) => updateExp(x.id, { type: e.target.value as Experience["type"] })}
                          className="h-9 w-full rounded-md border bg-transparent px-3 text-sm"
                        >
                          {TYPES.map((t) => (
                            <option key={t} value={t}>
                              {t}
                            </option>
                          ))}
                        </select>
                      </Field>
                      <Field label="Website" hint="Shown next to the company name.">
                        <Input
                          placeholder="https://…"
                          value={x.link || ""}
                          onChange={(e) => updateExp(x.id, { link: e.target.value })}
                        />
                      </Field>
                      <Field label="Note under dates" hint="Optional, e.g. how the role's phases were split.">
                        <Input value={x.note || ""} onChange={(e) => updateExp(x.id, { note: e.target.value })} />
                      </Field>
                      <Field label="Start">
                        <Input
                          type="month"
                          value={toMonth(x.startDate)}
                          onChange={(e) => updateExp(x.id, { startDate: fromMonth(e.target.value) })}
                        />
                      </Field>
                      <Field label="End">
                        <Input
                          type="month"
                          disabled={x.current}
                          value={x.current ? "" : toMonth(x.endDate)}
                          onChange={(e) => updateExp(x.id, { endDate: fromMonth(e.target.value) || null })}
                        />
                      </Field>
                    </div>
                    <div className="flex flex-wrap gap-6">
                      <label className="flex items-center gap-2 text-sm">
                        <input
                          type="checkbox"
                          checked={!!x.current}
                          onChange={(e) => updateExp(x.id, { current: e.target.checked })}
                        />
                        I currently work here
                      </label>
                      <label className="flex items-center gap-2 text-sm">
                        <input
                          type="checkbox"
                          checked={x.showOnSite !== false}
                          onChange={(e) => updateExp(x.id, { showOnSite: e.target.checked })}
                        />
                        Show on site
                      </label>
                    </div>
                    <Field label="Description">
                      <Textarea
                        rows={3}
                        value={x.description || ""}
                        onChange={(e) => updateExp(x.id, { description: e.target.value })}
                      />
                    </Field>
                    <Field label="Achievements" hint="One per line. The first one always stays first on CVs; the rest are reordered per job.">
                      <Textarea
                        rows={6}
                        value={(x.achievements ?? []).join("\n")}
                        onChange={(e) => updateExp(x.id, { achievements: e.target.value.split("\n") })}
                      />
                    </Field>
                    <Field label="Technologies" hint="Comma separated.">
                      <Input
                        value={(x.technologies ?? []).join(",")}
                        onChange={(e) => updateExp(x.id, { technologies: e.target.value.split(",") })}
                      />
                    </Field>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => {
                        if (confirm(`Remove "${x.position} @ ${x.company}"? (Saved when you click Save)`)) {
                          setExperiences((l) => l.filter((y) => y.id !== x.id));
                        }
                      }}
                    >
                      Remove role
                    </Button>
                  </div>
                )}
              </div>
            );
          })}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-start justify-between gap-4">
          <div>
            <CardTitle>Education ({education.length})</CardTitle>
            <CardDescription>Listed under the experience timeline.</CardDescription>
          </div>
          <Button variant="outline" size="sm" onClick={addEducation}>
            + Add education
          </Button>
        </CardHeader>
        <CardContent className="space-y-3">
          {education.map((x) => (
            <div key={x.id} className="grid grid-cols-1 gap-3 rounded-lg border p-4 md:grid-cols-2">
              <Field label="School">
                <Input
                  value={x.school || x.institution || ""}
                  onChange={(e) => updateEdu(x.id, { school: e.target.value, institution: undefined })}
                />
              </Field>
              <Field label="Degree">
                <Input value={x.degree} onChange={(e) => updateEdu(x.id, { degree: e.target.value })} />
              </Field>
              <Field label="Field">
                <Input value={x.field} onChange={(e) => updateEdu(x.id, { field: e.target.value })} />
              </Field>
              <Field label="Location">
                <Input value={x.location || ""} onChange={(e) => updateEdu(x.id, { location: e.target.value })} />
              </Field>
              <Field label="Start">
                <Input type="month" value={toMonth(x.startDate)} onChange={(e) => updateEdu(x.id, { startDate: fromMonth(e.target.value) })} />
              </Field>
              <Field label="End">
                <Input type="month" value={toMonth(x.endDate)} onChange={(e) => updateEdu(x.id, { endDate: fromMonth(e.target.value) })} />
              </Field>
              <Field label="Website">
                <Input value={x.url || ""} onChange={(e) => updateEdu(x.id, { url: e.target.value })} />
              </Field>
              <div className="flex items-end">
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => setEducation((l) => l.filter((y) => y.id !== x.id))}
                >
                  Remove
                </Button>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      <Button onClick={saveAll} disabled={saving}>
        {saving ? "Saving..." : "Save experience & education"}
      </Button>
    </div>
  );
}
