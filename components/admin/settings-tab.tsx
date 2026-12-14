"use client";

import React from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import type { Settings, SiteCopy } from "@/lib/kv-types";
import { DEFAULT_COPY } from "@/lib/site-copy";

const COPY_FIELDS: Array<[keyof SiteCopy, string]> = [
  ["prompt", "Terminal prompt (hero)"],
  ["aboutTitle", "About title"],
  ["highlightsLabel", "Highlights label"],
  ["workTitle", "Work title (home)"],
  ["allWorkTitle", "Work title (projects page)"],
  ["experienceTitle", "Experience title"],
  ["educationLabel", "Education label"],
  ["toolkitTitle", "Toolkit title"],
  ["contactTitle", "Contact title"],
  ["contactElsewhereLabel", "Social links label"],
];

interface SettingsTabProps {
  settingsForm: Partial<Settings>;
  onChange: (field: string, value: any) => void;
  onSubmit: () => Promise<void> | void;
  loading: boolean;
}

export default function SettingsTab({
  settingsForm,
  onChange,
  onSubmit,
  loading,
}: SettingsTabProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Edit Settings</CardTitle>
        <CardDescription>Configure site-wide settings</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-2">
              Site Title <span className="text-muted-foreground">(browser tab)</span>
            </label>
            <Input
              value={settingsForm.siteTitle || ""}
              onChange={(e) => onChange("siteTitle", e.target.value)}
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">
              Default Mode
            </label>
            <select
              value={settingsForm.defaultMode || "classic"}
              onChange={(e) => onChange("defaultMode", e.target.value)}
              className="w-full px-3 py-2 border rounded-md"
            >
              <option value="classic">Classic</option>
              <option value="fantasy">Fantasy</option>
              <option value="portal">Portal</option>
            </select>
          </div>
        </div>

        <Textarea
          placeholder="Site Description"
          value={settingsForm.siteDescription || ""}
          onChange={(e) => onChange("siteDescription", e.target.value)}
          rows={3}
        />

        <div className="space-y-3">
          <h3 className="font-semibold">Social Links</h3>
          <Input
            placeholder="GitHub URL"
            value={settingsForm.socials?.github || ""}
            onChange={(e) =>
              onChange("socials", {
                ...settingsForm.socials,
                github: e.target.value,
              })
            }
          />
          <Input
            placeholder="LinkedIn URL"
            value={settingsForm.socials?.linkedin || ""}
            onChange={(e) =>
              onChange("socials", {
                ...settingsForm.socials,
                linkedin: e.target.value,
              })
            }
          />
          <Input
            placeholder="Twitter URL"
            value={settingsForm.socials?.twitter || ""}
            onChange={(e) =>
              onChange("socials", {
                ...settingsForm.socials,
                twitter: e.target.value,
              })
            }
          />
        </div>

        <Input
          placeholder="Contact Email"
          value={settingsForm.contactEmail || ""}
          onChange={(e) => onChange("contactEmail", e.target.value)}
        />

        <div className="space-y-3">
          <div>
            <h3 className="font-semibold">Site text</h3>
            <p className="text-sm text-muted-foreground">
              Leave a field empty to use the default shown as placeholder.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {COPY_FIELDS.map(([key, label]) => (
              <label key={key} className="block space-y-1.5">
                <span className="text-sm font-medium">{label}</span>
                <Input
                  placeholder={DEFAULT_COPY[key]}
                  value={settingsForm.copy?.[key] || ""}
                  onChange={(e) =>
                    onChange("copy", { ...settingsForm.copy, [key]: e.target.value })
                  }
                />
              </label>
            ))}
          </div>
        </div>

        <Button onClick={onSubmit} disabled={loading} variant="default">
          {loading ? "Saving..." : "Save Settings"}
        </Button>
      </CardContent>
    </Card>
  );
}
