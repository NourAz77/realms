"use client";

import React, { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { Experience, WorldConfig, WorldTown } from "@/lib/kv-types";
import { MAPS } from "@/lib/chronicle/game/maps";
import { defaultNpcNames } from "@/lib/chronicle/game/dialogue";
import { TOWN_ORDER, type TownId } from "@/lib/chronicle/game/world";

interface WorldTabProps {
  apiKey: string;
  onMessage: (type: "success" | "error", text: string) => void;
}

/** Which experience a town tells when nothing is picked (mirrors lib/chronicle/game/data.ts). */
const AUTO_HINT: Partial<Record<TownId, string>> = {
  hollow: "3S",
  guild: "Wereact",
  academy: "GoMyCode",
  arena: "Defendr",
  citadel: "CIMF",
};

const NPCS = defaultNpcNames();

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-medium">{label}</span>
      {children}
      {hint && <span className="block text-xs text-muted-foreground">{hint}</span>}
    </label>
  );
}

const toLines = (s: string) => s.split("\n");
const fromLines = (l?: string[]) => (l ?? []).join("\n");

export default function WorldTab({ apiKey, onMessage }: WorldTabProps) {
  const [towns, setTowns] = useState<Partial<Record<string, WorldTown>>>({});
  const [experiences, setExperiences] = useState<Experience[]>([]);
  const [open, setOpen] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([fetch("/api/cms/world"), fetch("/api/cms/experiences")])
      .then(async ([w, e]) => {
        if (w.ok) setTowns(((await w.json()) as WorldConfig).towns ?? {});
        if (e.ok) setExperiences(await e.json());
      })
      .catch(() => onMessage("error", "Failed to load the world"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const update = (id: string, patch: Partial<WorldTown>) => setTowns((t) => ({ ...t, [id]: { ...t[id], ...patch } }));

  const save = async () => {
    try {
      setSaving(true);
      const res = await fetch("/api/cms/world", {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({ towns }),
      });
      if (!res.ok) throw new Error((await res.json()).error || "Failed to save the world");
      setTowns(((await res.json()) as WorldConfig).towns ?? {});
      onMessage("success", "World saved");
    } catch (err) {
      onMessage("error", err instanceof Error ? err.message : "Failed to save the world");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>World (game version)</CardTitle>
        <CardDescription>
          Names and lines for the towns of /fantasy. Leave anything empty to use the default shown as placeholder: the
          chapter NPCs then tell the experience straight from the Experience tab.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {TOWN_ORDER.map((id) => {
          const map = MAPS[id];
          const t = towns[id] ?? {};
          const isOpen = open === id;
          const npc = NPCS[id];
          const custom = (t.gildedLines?.length ?? 0) + (t.ashenLines?.length ?? 0) > 0;
          return (
            <div key={id} className="rounded-lg border">
              <button type="button" className="flex w-full items-center justify-between gap-4 p-4 text-left" onClick={() => setOpen(isOpen ? null : id)}>
                <span>
                  <span className="text-muted-foreground">{map.chapter} · </span>
                  <span className="font-semibold">{t.name || map.name}</span>
                  {custom && <span className="ml-2 text-xs text-muted-foreground">(custom lines)</span>}
                </span>
                <span className="font-mono text-xs text-muted-foreground">{id}</span>
              </button>

              {isOpen && (
                <div className="space-y-4 border-t p-4">
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <Field label="Town name (Gilded)">
                      <Input placeholder={map.name} value={t.name || ""} onChange={(e) => update(id, { name: e.target.value })} />
                    </Field>
                    <Field label="Town name (Ashen)">
                      <Input placeholder={map.ashenName} value={t.ashenName || ""} onChange={(e) => update(id, { ashenName: e.target.value })} />
                    </Field>

                    {id !== "starlit" && id !== "camp" && (
                      <Field label="Experience told here" hint={`Auto picks the ${AUTO_HINT[id] ?? "matching"} role.`}>
                        <select
                          value={t.experienceId || ""}
                          onChange={(e) => update(id, { experienceId: e.target.value })}
                          className="h-9 w-full rounded-md border bg-transparent px-3 text-sm"
                        >
                          <option value="">Auto</option>
                          {experiences.map((x) => (
                            <option key={x.id} value={x.id}>
                              {x.position} @ {x.company}
                            </option>
                          ))}
                        </select>
                      </Field>
                    )}
                    {id === "starlit" && (
                      <p className="self-end text-sm text-muted-foreground md:col-span-1">This town tells the Education entries.</p>
                    )}
                  </div>

                  {npc && (
                    <>
                      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        <Field label="Chapter NPC (Gilded)">
                          <Input placeholder={npc.gilded} value={t.npcName || ""} onChange={(e) => update(id, { npcName: e.target.value })} />
                        </Field>
                        <Field label="Chapter NPC (Ashen)">
                          <Input placeholder={npc.ashen} value={t.ashenNpcName || ""} onChange={(e) => update(id, { ashenNpcName: e.target.value })} />
                        </Field>
                      </div>
                      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        <Field label="Lines (Gilded)" hint="One dialogue page per line. Empty = generated from the experience.">
                          <Textarea rows={6} value={fromLines(t.gildedLines)} onChange={(e) => update(id, { gildedLines: toLines(e.target.value) })} />
                        </Field>
                        <Field label="Lines (Ashen)" hint="Same, for the fallen version of this NPC.">
                          <Textarea rows={6} value={fromLines(t.ashenLines)} onChange={(e) => update(id, { ashenLines: toLines(e.target.value) })} />
                        </Field>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          );
        })}

        <Button onClick={save} disabled={saving}>
          {saving ? "Saving..." : "Save World"}
        </Button>
      </CardContent>
    </Card>
  );
}
