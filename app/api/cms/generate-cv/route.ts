/**
 * POST /api/cms/generate-cv - Generate a tailored, ATS-friendly CV and/or
 *                             cover letter from CMS data (requires auth)
 * GET  /api/cms/generate-cv - Local Ollama status and installed models
 */

import { NextRequest } from "next/server";
import { verifyApiKey, createErrorResponse, createSuccessResponse } from "@/lib/auth";
import { getBio, getEducation, getExperiences, getProjects, getSettings } from "@/lib/cms-loader";
import { generateDocuments, type CVOptions } from "@/lib/cv/generate";
import { ollamaStatus } from "@/lib/cv/llm";

// Edge runtime, like every other route: Cloudflare Pages only builds edge routes.
// It only calls a local Ollama server over fetch, so this works in `next dev`;
// on the deployed site there is no Ollama, and the GET status says so.
export const runtime = "edge";

export async function POST(request: NextRequest) {
  const auth = await verifyApiKey();
  if (!auth.authenticated) {
    return createErrorResponse(auth.error || "Unauthorized", 401);
  }

  let body: Partial<CVOptions>;
  try {
    body = await request.json();
  } catch {
    return createErrorResponse("Invalid or missing request body", 400);
  }

  const jobPosting = typeof body.jobPosting === "string" ? body.jobPosting : "";
  if (jobPosting.trim().length < 40) {
    return createErrorResponse("Paste the full job posting (at least a few sentences).", 400);
  }

  const [bio, experiences, projects, education, settings] = await Promise.all([
    getBio(),
    getExperiences(),
    getProjects(),
    getEducation(),
    getSettings(),
  ]);
  if (!bio) {
    return createErrorResponse("Bio data not found. Fill in the Bio tab first.", 404);
  }

  // Only use the model if it's actually installed; otherwise generate without AI.
  let model = typeof body.model === "string" && body.model ? body.model : null;
  const warnings: string[] = [];
  if (model) {
    const status = await ollamaStatus();
    if (!status.running) {
      warnings.push("Ollama isn't running (start it with `ollama serve`), so no AI text was used.");
      model = null;
    } else if (!status.models.includes(model)) {
      warnings.push(`Model "${model}" isn't installed (\`ollama pull ${model}\`), so no AI text was used.`);
      model = null;
    }
  }

  const documents = body.documents === "cv" || body.documents === "cover-letter" ? body.documents : "both";

  try {
    const result = await generateDocuments(
      { bio, experiences, projects, education, settings },
      {
        jobPosting,
        targetTitle: typeof body.targetTitle === "string" ? body.targetTitle.slice(0, 120) : undefined,
        company: typeof body.company === "string" ? body.company.slice(0, 120) : undefined,
        model,
        documents,
        includeProjects: body.includeProjects !== false,
        includePhone: body.includePhone !== false,
        includeHidden: body.includeHidden === true,
      }
    );
    result.warnings.unshift(...warnings);
    return createSuccessResponse(result);
  } catch (error) {
    console.error("[CV] Generation failed:", error);
    return createErrorResponse(
      `Generation failed: ${error instanceof Error ? error.message : "unknown error"}`,
      500
    );
  }
}

export async function GET() {
  const status = await ollamaStatus();
  return createSuccessResponse({ ollamaRunning: status.running, installedModels: status.models });
}
