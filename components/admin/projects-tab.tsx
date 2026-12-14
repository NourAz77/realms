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
import { Badge } from "@/components/ui/badge";
import type { Project } from "@/lib/kv-types";

interface ProjectsTabProps {
  projectForm: Partial<Project>;
  onFieldChange: (field: string, value: any) => void;
  onSaveProject: () => Promise<void> | void;
  onEditProject: (id: string) => void;
  onCancelEdit: () => void;
  editingId: string | null;
  projects: Project[];
  onDeleteProject: (id: string) => Promise<void> | void;
  loading: boolean;
}

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-medium">{label}</span>
      {children}
      {hint && <span className="block text-xs text-muted-foreground">{hint}</span>}
    </label>
  );
}

export default function ProjectsTab({
  projectForm,
  onFieldChange,
  onSaveProject,
  onEditProject,
  onCancelEdit,
  editingId,
  projects,
  onDeleteProject,
  loading,
}: ProjectsTabProps) {
  const editing = editingId !== null;

  return (
    <div className="space-y-6">
      <Card className={editing ? "ring-2 ring-primary" : undefined}>
        <CardHeader>
          <CardTitle>{editing ? `Editing “${editingId}”` : "Add New Project"}</CardTitle>
          <CardDescription>
            Featured projects appear on the home page; all of them appear on
            /classic/projects.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Field label="ID" hint={editing ? "IDs can't be changed." : "Unique, e.g. project-001"}>
              <Input
                value={projectForm.id || ""}
                disabled={editing}
                onChange={(e) => onFieldChange("id", e.target.value)}
              />
            </Field>
            <Field label="Title">
              <Input
                value={projectForm.title || ""}
                onChange={(e) => onFieldChange("title", e.target.value)}
              />
            </Field>
          </div>

          <Field label="Description">
            <Textarea
              rows={3}
              value={projectForm.description || ""}
              onChange={(e) => onFieldChange("description", e.target.value)}
            />
          </Field>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Field label="Role" hint="Shown in the right column.">
              <Textarea
                rows={2}
                value={projectForm.roleAndImpact || ""}
                onChange={(e) => onFieldChange("roleAndImpact", e.target.value)}
              />
            </Field>
            <Field label="Key metrics" hint="One per line; the first 3 are shown.">
              <Textarea
                rows={3}
                value={(projectForm.keyMetrics ?? []).join("\n")}
                onChange={(e) => onFieldChange("keyMetrics", e.target.value.split("\n"))}
              />
            </Field>
          </div>

          <Field label="Stack" hint="Comma separated: React, Next.js, Tailwind CSS">
            <Input
              value={(projectForm.technologies ?? []).join(",")}
              // Raw text while typing; entries are trimmed on save.
              onChange={(e) => onFieldChange("technologies", e.target.value.split(","))}
            />
          </Field>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <Field label="Link">
              <Input
                placeholder="https://…"
                value={projectForm.link || ""}
                onChange={(e) => onFieldChange("link", e.target.value)}
              />
            </Field>
            <Field label="Status">
              <select
                value={projectForm.status || "completed"}
                onChange={(e) => onFieldChange("status", e.target.value)}
                className="h-9 w-full rounded-md border bg-transparent px-3 text-sm"
              >
                <option value="active">Active</option>
                <option value="completed">Completed</option>
                <option value="archived">Archived</option>
              </select>
            </Field>
            <label className="flex items-center gap-2 pt-7">
              <input
                type="checkbox"
                checked={projectForm.featured || false}
                onChange={(e) => onFieldChange("featured", e.target.checked)}
                className="h-4 w-4"
              />
              <span className="text-sm">Featured on home page</span>
            </label>
          </div>

          <div className="flex gap-2">
            <Button onClick={onSaveProject} disabled={loading}>
              {loading ? "Saving..." : editing ? "Save changes" : "Add Project"}
            </Button>
            {editing && (
              <Button variant="outline" onClick={onCancelEdit} disabled={loading}>
                Cancel
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Projects ({projects.length})</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {projects.map((project) => {
            const stack = project.technologies?.length ? project.technologies : project.stack ?? [];
            return (
              <div key={project.id} className="space-y-2 rounded-lg border p-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="font-semibold">
                      {project.title}{" "}
                      <span className="font-mono text-xs text-muted-foreground">
                        {project.id}
                      </span>
                    </h3>
                    <p className="text-sm text-muted-foreground">{project.description}</p>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <Button
                      onClick={() => onEditProject(project.id)}
                      variant="outline"
                      size="sm"
                    >
                      Edit
                    </Button>
                    <Button
                      onClick={() => onDeleteProject(project.id)}
                      variant="destructive"
                      size="sm"
                    >
                      Delete
                    </Button>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {project.featured && <Badge>Featured</Badge>}
                  {project.status && <Badge variant="secondary">{project.status}</Badge>}
                  {stack.map((tech) => (
                    <Badge key={tech} variant="outline">
                      {tech}
                    </Badge>
                  ))}
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}
