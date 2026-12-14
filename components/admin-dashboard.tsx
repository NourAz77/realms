"use client";

import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";

import BioTab from "@/components/admin/bio-tab";
import ProjectsTab from "@/components/admin/projects-tab";
import SettingsTab from "@/components/admin/settings-tab";
import CVGeneratorTab from "@/components/admin/cv-generator-tab";
import ExperienceTab from "@/components/admin/experience-tab";
import WorldTab from "@/components/admin/world-tab";
import type { Bio, Project, Settings } from "@/lib/kv-types";

/** Trim list entries and drop empty ones (forms keep raw text while typing). */
const cleanList = (list?: string[]) =>
  (list ?? []).map((s) => s.trim()).filter(Boolean);

function cleanBio(bio: Partial<Bio>): Partial<Bio> {
  const skills: Record<string, Record<string, string[]>> = {};
  for (const [cat, levels] of Object.entries(bio.skills ?? {})) {
    if (!levels || Array.isArray(levels) || typeof levels !== "object") {
      if (Array.isArray(levels) && cleanList(levels).length) {
        skills[cat] = { advanced: cleanList(levels) };
      }
      continue;
    }
    const kept: Record<string, string[]> = {};
    for (const [lvl, names] of Object.entries(levels as Record<string, string[]>)) {
      const c = cleanList(names);
      if (c.length) kept[lvl] = c;
    }
    if (Object.keys(kept).length) skills[cat] = kept;
  }
  return {
    ...bio,
    targetRoles: cleanList(bio.targetRoles),
    coreStack: cleanList(bio.coreStack),
    keyAchievements: cleanList(bio.keyAchievements),
    languages: (bio.languages ?? []).filter((l) => l.language?.trim()),
    stats: (bio.stats ?? []).filter((s) => s.value?.trim() || s.label?.trim()),
    skills: skills as Bio["skills"],
    cvSkills: (bio.cvSkills ?? [])
      .map((r) => ({ label: r.label.trim(), items: cleanList(r.items) }))
      .filter((r) => r.label && r.items.length),
  };
}

const EMPTY_PROJECT: Partial<Project> = {
  id: "",
  title: "",
  description: "",
  technologies: [],
  keyMetrics: [],
  roleAndImpact: "",
  link: "",
  status: "completed",
  featured: false,
};

function cleanProject(p: Partial<Project>): Partial<Project> {
  return {
    ...p,
    technologies: cleanList(p.technologies),
    keyMetrics: cleanList(p.keyMetrics),
    stack: undefined,
  };
}

interface AdminDashboardProps {
  apiKey: string;
  onLogout: () => void;
}

export function AdminDashboard({ apiKey, onLogout }: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState("bio");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Bio state
  const [bio, setBio] = useState<Bio | null>(null);
  const [bioForm, setBioForm] = useState<Partial<Bio>>({});

  // Projects state
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectForm, setProjectForm] = useState<Partial<Project>>(EMPTY_PROJECT);
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);

  // Settings state
  const [settings, setSettings] = useState<Settings | null>(null);
  const [settingsForm, setSettingsForm] = useState<Partial<Settings>>({});

  const showMessage = (type: "success" | "error", text: string) => {
    setMessage({ type, text });
    setTimeout(() => setMessage(null), 3000);
  };

  // Load data on mount
  useEffect(() => {
    loadAllData();
  }, []);

  const loadAllData = async () => {
    try {
      setLoading(true);
      const [bioRes, projectsRes, settingsRes] = await Promise.all([
        fetch("/api/cms/bio"),
        fetch("/api/cms/projects"),
        fetch("/api/cms/settings"),
      ]);

      let bioData: Bio | null = null;
      if (bioRes.ok) {
        bioData = await bioRes.json();
        setBio(bioData);
        setBioForm(bioData ?? {});
      }

      if (projectsRes.ok) {
        const projectsData = await projectsRes.json();
        setProjects(projectsData);
      }

      if (settingsRes.ok) {
        const settingsData = await settingsRes.json();
        setSettings(settingsData);
        setSettingsForm(settingsData);
      } else if (bioData) {
        // Nothing saved yet: start from what the site currently shows.
        setSettingsForm({
          theme: "dark",
          defaultMode: "classic",
          siteTitle: `${bioData.name} — Portfolio`,
          siteDescription: bioData.intro,
          contactEmail: bioData.email,
          socials: {
            github: bioData.github || "",
            linkedin: bioData.linkedin || "",
            twitter: bioData.twitter || "",
          },
        });
      }
    } catch (error) {
      console.error("Error loading data:", error);
      showMessage("error", "Failed to load data");
    } finally {
      setLoading(false);
    }
  };

  // BIO HANDLERS
  const handleBioChange = (field: string, value: any) => {
    setBioForm((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleBioSubmit = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/cms/bio", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify(cleanBio(bioForm)),
      });

      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Failed to update bio");
      }

      const updated = await res.json();
      setBio(updated);
      setBioForm(updated);
      showMessage("success", "Bio updated successfully");
    } catch (error) {
      showMessage(
        "error",
        error instanceof Error ? error.message : "Failed to update bio"
      );
    } finally {
      setLoading(false);
    }
  };

  // PROJECTS HANDLERS
  const handleProjectFieldChange = (field: string, value: any) => {
    setProjectForm((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleEditProject = (id: string) => {
    const project = projects.find((p) => p.id === id);
    if (!project) return;
    setEditingProjectId(id);
    setProjectForm({
      ...EMPTY_PROJECT,
      ...project,
      // older entries stored the stack under `stack`
      technologies: project.technologies?.length ? project.technologies : project.stack ?? [],
    });
  };

  const handleCancelEdit = () => {
    setEditingProjectId(null);
    setProjectForm(EMPTY_PROJECT);
  };

  const handleSaveProject = async () => {
    try {
      if (!projectForm.id || !projectForm.title) {
        showMessage("error", "ID and Title are required");
        return;
      }

      setLoading(true);
      const editing = editingProjectId !== null;
      const res = await fetch(
        editing
          ? `/api/cms/projects/${encodeURIComponent(editingProjectId)}`
          : "/api/cms/projects",
        {
          method: editing ? "PATCH" : "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify(cleanProject(projectForm)),
        }
      );

      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Failed to save project");
      }

      const updated = await res.json();
      if (editing) {
        setProjects((prev) => prev.map((p) => (p.id === editingProjectId ? updated : p)));
      } else {
        setProjects(updated);
      }
      handleCancelEdit();
      showMessage("success", editing ? "Project updated" : "Project added");
    } catch (error) {
      showMessage(
        "error",
        error instanceof Error ? error.message : "Failed to save project"
      );
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteProject = async (id: string) => {
    if (!confirm("Are you sure you want to delete this project?")) return;

    try {
      setLoading(true);
      const res = await fetch(`/api/cms/projects/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${apiKey}`,
        },
      });

      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Failed to delete project");
      }

      setProjects((prev) => prev.filter((p) => p.id !== id));
      showMessage("success", "Project deleted successfully");
    } catch (error) {
      showMessage(
        "error",
        error instanceof Error ? error.message : "Failed to delete project"
      );
    } finally {
      setLoading(false);
    }
  };

  // SETTINGS HANDLERS
  const handleSettingsChange = (field: string, value: any) => {
    setSettingsForm((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSettingsSubmit = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/cms/settings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify(settingsForm),
      });

      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Failed to update settings");
      }

      const updated = await res.json();
      setSettings(updated);
      showMessage("success", "Settings updated successfully");
    } catch (error) {
      showMessage(
        "error",
        error instanceof Error ? error.message : "Failed to update settings"
      );
    } finally {
      setLoading(false);
    }
  };

  // Pushing to /admin while already on /admin kept the dashboard mounted,
  // so logout appeared to do nothing. Let the parent reset its auth state.
  const handleLogout = onLogout;

  return (
    <div className="w-full max-w-6xl mx-auto p-6 bg-card">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">CMS Admin Dashboard</h1>
        {/* Top-right logout */}
        <Button onClick={handleLogout} variant="secondary">
          Logout
        </Button>
      </div>

      {message && (
        <Alert
          className={`mb-4 ${
            message.type === "error" ? "bg-red-50" : "bg-green-50"
          }`}
        >
          <AlertDescription>{message.text}</AlertDescription>
        </Alert>
      )}

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-6">
          <TabsTrigger value="bio">Bio</TabsTrigger>
          <TabsTrigger value="experience">Experience</TabsTrigger>
          <TabsTrigger value="projects">Projects</TabsTrigger>
          <TabsTrigger value="world">World</TabsTrigger>
          <TabsTrigger value="settings">Settings</TabsTrigger>
          <TabsTrigger value="cv-generator">CV Generator</TabsTrigger>
        </TabsList>

        <TabsContent value="bio">
          <BioTab
            bioForm={bioForm}
            onChange={handleBioChange}
            onSubmit={handleBioSubmit}
            loading={loading}
          />
        </TabsContent>

        <TabsContent value="experience">
          <ExperienceTab apiKey={apiKey} onMessage={showMessage} />
        </TabsContent>

        <TabsContent value="projects">
          <ProjectsTab
            projectForm={projectForm}
            onFieldChange={handleProjectFieldChange}
            onSaveProject={handleSaveProject}
            onEditProject={handleEditProject}
            onCancelEdit={handleCancelEdit}
            editingId={editingProjectId}
            projects={projects}
            onDeleteProject={handleDeleteProject}
            loading={loading}
          />
        </TabsContent>

        <TabsContent value="world">
          <WorldTab apiKey={apiKey} onMessage={showMessage} />
        </TabsContent>

        <TabsContent value="settings">
          <SettingsTab
            settingsForm={settingsForm}
            onChange={handleSettingsChange}
            onSubmit={handleSettingsSubmit}
            loading={loading}
          />
        </TabsContent>

        <TabsContent value="cv-generator">
          <CVGeneratorTab apiKey={apiKey} onMessage={showMessage} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
