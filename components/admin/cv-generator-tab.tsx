"use client";

import React, { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { CVResult } from "@/lib/cv/generate";

interface CVGeneratorTabProps {
  apiKey: string;
  onMessage: (type: "success" | "error", text: string) => void;
}

type Docs = "both" | "cv" | "cover-letter";
const NO_AI = "__none__";
const STORE_KEY = "cv-generator-state";

/** sessionStorage can throw (private mode, blocked storage) — never let it break the tab. */
const store = {
  load(): Record<string, unknown> {
    try {
      return JSON.parse(sessionStorage.getItem(STORE_KEY) || "{}");
    } catch {
      return {};
    }
  },
  save(v: Record<string, unknown>) {
    try {
      sessionStorage.setItem(STORE_KEY, JSON.stringify(v));
    } catch {
      /* ignore */
    }
  },
};

function download(filename: string, content: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const slug = (s: string) => s.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "");

export default function CVGeneratorTab({ apiKey, onMessage }: CVGeneratorTabProps) {
  const [status, setStatus] = useState<{ ollamaRunning: boolean; installedModels: string[] } | null>(null);
  const [model, setModel] = useState<string>(NO_AI);
  const [jobPosting, setJobPosting] = useState("");
  const [targetTitle, setTargetTitle] = useState("");
  const [company, setCompany] = useState("");
  const [documents, setDocuments] = useState<Docs>("both");
  const [includeProjects, setIncludeProjects] = useState(false);
  const [includePhone, setIncludePhone] = useState(true);
  const [includeHidden, setIncludeHidden] = useState(false);
  const [result, setResult] = useState<CVResult | null>(null);
  const [view, setView] = useState<"cv" | "cover-letter">("cv");
  const [generating, setGenerating] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const frameRef = useRef<HTMLIFrameElement>(null);

  // Restore the last session (tabs unmount when you switch away)
  useEffect(() => {
    const s = store.load();
    if (typeof s.jobPosting === "string") setJobPosting(s.jobPosting);
    if (typeof s.targetTitle === "string") setTargetTitle(s.targetTitle);
    if (typeof s.company === "string") setCompany(s.company);
    if (s.result) setResult(s.result as CVResult);
    refreshStatus(typeof s.model === "string" ? s.model : undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    store.save({ jobPosting, targetTitle, company, model, result });
  }, [jobPosting, targetTitle, company, model, result]);

  useEffect(() => {
    if (!generating) return;
    setElapsed(0);
    const id = setInterval(() => setElapsed((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, [generating]);

  const refreshStatus = async (preferred?: string) => {
    try {
      const res = await fetch("/api/cms/generate-cv");
      const data = await res.json();
      setStatus(data);
      const models: string[] = data.installedModels ?? [];
      if (preferred && (preferred === NO_AI || models.includes(preferred))) setModel(preferred);
      else setModel(models[0] ?? NO_AI);
    } catch {
      setStatus({ ollamaRunning: false, installedModels: [] });
      setModel(NO_AI);
    }
  };

  const generate = async () => {
    if (jobPosting.trim().length < 40) {
      onMessage("error", "Paste the full job posting first.");
      return;
    }
    setGenerating(true);
    try {
      const res = await fetch("/api/cms/generate-cv", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({
          jobPosting,
          targetTitle,
          company,
          model: model === NO_AI ? null : model,
          documents,
          includeProjects,
          includePhone,
          includeHidden,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Generation failed");
      setResult(data);
      setView(data.cv ? "cv" : "cover-letter");
      onMessage("success", "Documents generated");
    } catch (err) {
      onMessage("error", err instanceof Error ? err.message : "Generation failed");
    } finally {
      setGenerating(false);
    }
  };

  const doc = result ? (view === "cv" ? result.cv : result.coverLetter) : undefined;
  const baseName = slug(
    `${result?.name ?? "Resume"}-${view === "cv" ? "CV" : "Cover-Letter"}${result?.ats.company ? `-${result.ats.company}` : ""}`
  );

  const printPdf = () => {
    const w = frameRef.current?.contentWindow;
    if (!w) return;
    // The document <title> becomes the suggested PDF filename
    w.document.title = baseName;
    w.focus();
    w.print();
  };

  const copyText = async () => {
    if (!doc) return;
    try {
      await navigator.clipboard.writeText(doc.text);
      onMessage("success", "Copied as plain text");
    } catch {
      onMessage("error", "Couldn't access the clipboard");
    }
  };

  const ats = result?.ats;
  const scoreColor =
    !ats ? "" : ats.score >= 75 ? "bg-green-500" : ats.score >= 50 ? "bg-amber-500" : "bg-red-500";

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>CV & Cover Letter Generator</CardTitle>
          <CardDescription>
            Builds an ATS-friendly CV from your CMS data, tailored to the job. Your
            roles, bullets and numbers are never rewritten — the local AI only
            reads the posting and writes the summary and cover letter, and any
            invented number is rejected.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {/* Model */}
          <div className="flex flex-wrap items-end gap-3">
            <label className="block flex-1 min-w-[220px] space-y-1.5">
              <span className="text-sm font-medium">AI model (local Ollama)</span>
              <select
                value={model}
                onChange={(e) => setModel(e.target.value)}
                className="h-9 w-full rounded-md border bg-transparent px-3 text-sm"
              >
                {(status?.installedModels ?? []).map((m, i) => (
                  <option key={m} value={m}>
                    {m}
                    {i === 0 ? " (recommended)" : ""}
                  </option>
                ))}
                <option value={NO_AI}>No AI — template text from my CMS only</option>
              </select>
            </label>
            <Button variant="outline" size="sm" onClick={() => refreshStatus(model)}>
              Refresh
            </Button>
            <span className="flex items-center gap-2 pb-2 text-sm">
              <span
                className={`inline-block h-2 w-2 rounded-full ${
                  status?.ollamaRunning ? "bg-green-500" : "bg-gray-400"
                }`}
              />
              {status === null
                ? "Checking Ollama…"
                : status.ollamaRunning
                  ? `Ollama running · ${status.installedModels.length} models`
                  : "Ollama not running — run `ollama serve` (generation still works without AI)"}
            </span>
          </div>

          {/* Job */}
          <label className="block space-y-1.5">
            <span className="text-sm font-medium">Job posting</span>
            <Textarea
              rows={10}
              placeholder="Paste the full job description: title, company, responsibilities and requirements…"
              value={jobPosting}
              onChange={(e) => setJobPosting(e.target.value)}
              className="font-mono text-xs"
            />
            <span className="block text-xs text-muted-foreground">
              {jobPosting.length.toLocaleString()} characters
            </span>
          </label>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <label className="block space-y-1.5">
              <span className="text-sm font-medium">CV headline (optional)</span>
              <Input
                placeholder="Defaults to your Bio title"
                value={targetTitle}
                onChange={(e) => setTargetTitle(e.target.value)}
              />
              <span className="block text-xs text-muted-foreground">
                Matching the job title helps ATS ranking — only use a title you can
                honestly claim.
              </span>
            </label>
            <label className="block space-y-1.5">
              <span className="text-sm font-medium">Company (optional)</span>
              <Input
                placeholder="Detected from the posting"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-3 text-sm">
            <div className="flex overflow-hidden rounded-md border">
              {(
                [
                  ["both", "CV + cover letter"],
                  ["cv", "CV only"],
                  ["cover-letter", "Cover letter only"],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setDocuments(value)}
                  className={`px-3 py-1.5 ${
                    documents === value ? "bg-primary text-primary-foreground" : "hover:bg-muted"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            {(
              [
                ["Include projects", includeProjects, setIncludeProjects],
                ["Include phone", includePhone, setIncludePhone],
                ["Include roles hidden on site", includeHidden, setIncludeHidden],
              ] as const
            ).map(([label, value, set]) => (
              <label key={label} className="flex items-center gap-2">
                <input type="checkbox" checked={value} onChange={(e) => set(e.target.checked)} />
                {label}
              </label>
            ))}
          </div>

          <Button onClick={generate} disabled={generating || jobPosting.trim().length < 40}>
            {generating
              ? `Generating… ${elapsed}s${model !== NO_AI ? " (local AI can take a minute)" : ""}`
              : "Generate"}
          </Button>
        </CardContent>
      </Card>

      {result && ats && (
        <Card>
          <CardHeader>
            <CardTitle className="flex flex-wrap items-center gap-3">
              ATS keyword match
              <span className="text-2xl tabular-nums">{ats.score}%</span>
            </CardTitle>
            <CardDescription>
              {ats.jobTitle || "Role not detected"}
              {ats.company ? ` · ${ats.company}` : ""} — {ats.matched.length} of{" "}
              {ats.keywords.length} keywords from the posting appear in your CV.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
              <div className={`h-full ${scoreColor}`} style={{ width: `${ats.score}%` }} />
            </div>
            {ats.matched.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-sm font-medium">Matched</p>
                <div className="flex flex-wrap gap-1.5">
                  {ats.matched.map((k) => (
                    <Badge key={k} variant="secondary">
                      ✓ {k}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
            {ats.missing.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-sm font-medium">Missing from your CV</p>
                <div className="flex flex-wrap gap-1.5">
                  {ats.missing.map((k) => (
                    <Badge key={k} variant="outline">
                      {k}
                    </Badge>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">
                  If you genuinely have experience with any of these, add it to your
                  Toolkit (Bio tab) or to a role&apos;s technologies, then generate again.
                  Don&apos;t add skills you can&apos;t back up in an interview.
                </p>
              </div>
            )}
            <div className="flex flex-wrap gap-2 text-xs">
              <Badge variant={result.usedAI.analysis ? "default" : "outline"}>
                Job analysis: {result.usedAI.analysis ? "AI" : "keywords"}
              </Badge>
              <Badge variant={result.usedAI.summary ? "default" : "outline"}>
                Summary: {result.usedAI.summary ? "AI (fact-checked)" : "from CMS"}
              </Badge>
              <Badge variant={result.usedAI.coverLetter ? "default" : "outline"}>
                Cover letter: {result.usedAI.coverLetter ? "AI (fact-checked)" : "template"}
              </Badge>
            </div>
            {result.warnings.length > 0 && (
              <ul className="list-disc space-y-1 pl-5 text-sm text-amber-700 dark:text-amber-400">
                {result.warnings.map((w) => (
                  <li key={w}>{w}</li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      )}

      {result && (result.cv || result.coverLetter) && (
        <Card>
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
            <div className="flex overflow-hidden rounded-md border text-sm">
              {result.cv && (
                <button
                  type="button"
                  onClick={() => setView("cv")}
                  className={`px-3 py-1.5 ${view === "cv" ? "bg-primary text-primary-foreground" : "hover:bg-muted"}`}
                >
                  CV
                </button>
              )}
              {result.coverLetter && (
                <button
                  type="button"
                  onClick={() => setView("cover-letter")}
                  className={`px-3 py-1.5 ${
                    view === "cover-letter" ? "bg-primary text-primary-foreground" : "hover:bg-muted"
                  }`}
                >
                  Cover letter
                </button>
              )}
            </div>
            {doc && (
              <div className="flex flex-wrap gap-2">
                <Button size="sm" onClick={printPdf}>
                  Save as PDF
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => download(`${baseName}.doc`, doc.html, "application/msword")}
                >
                  Word (.doc)
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => download(`${baseName}.txt`, doc.text, "text/plain;charset=utf-8")}
                >
                  Text (.txt)
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => download(`${baseName}.html`, doc.html, "text/html;charset=utf-8")}
                >
                  HTML
                </Button>
                <Button size="sm" variant="outline" onClick={copyText}>
                  Copy text
                </Button>
              </div>
            )}
          </CardHeader>
          <CardContent>
            {doc ? (
              <>
                <iframe
                  ref={frameRef}
                  title="Document preview"
                  srcDoc={doc.html}
                  sandbox="allow-same-origin allow-modals"
                  className="h-[1100px] w-full rounded-md border bg-white"
                />
                <p className="mt-2 text-xs text-muted-foreground">
                  &quot;Save as PDF&quot; opens the print dialog — pick &quot;Save as PDF&quot; as the
                  destination. The PDF keeps real, selectable text, which ATS parsers need.
                </p>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">Not generated this time.</p>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
