import { NextRequest } from "next/server";
import { verifyApiKey, createErrorResponse, createSuccessResponse } from "@/lib/auth";
import { getKVValue } from "@/lib/kv-direct-api";
import {
  generateCV,
  generateCoverLetter,
  checkOllamaStatus,
  GeneratorInput,
  BioData,
  Experience,
  Skill,
  Project,
  AVAILABLE_MODELS,
} from "@/lib/cv-generator";

// Use Node.js runtime for local Ollama connections
export const runtime = "nodejs";

interface GenerateRequest {
  jobPosting: string;
  documentType?: "both" | "cv" | "cover-letter";
  model?: string;
}

export async function POST(request: NextRequest) {
  try {
    // Verify authentication
    const auth = await verifyApiKey();
    if (!auth.authenticated) {
      return createErrorResponse(auth.error || "Unauthorized", 401);
    }

    const body: GenerateRequest = await request.json();
    const { jobPosting, documentType = "both", model = "mistral:7b" } = body;

    if (!jobPosting || !jobPosting.trim()) {
      return createErrorResponse("Job posting is required", 400);
    }

    // Check if Ollama is running
    const ollamaStatus = await checkOllamaStatus();
    if (!ollamaStatus.running) {
      return createErrorResponse(
        `Ollama is not running. Please start it with: ollama serve\n\nThen pull a model: ollama pull ${model}`,
        503
      );
    }

    // Check if the selected model is available
    if (!ollamaStatus.models.includes(model)) {
      return createErrorResponse(
        `Model "${model}" is not installed. Please run: ollama pull ${model}\n\nAvailable models: ${ollamaStatus.models.join(', ') || 'none'}`,
        400
      );
    }

    console.log(`Generating ${documentType} with local Ollama model: ${model}`);

    // Fetch user data from KV
    const [bioValue, projectsValue, skillsValue, experiencesValue] = await Promise.all([
      getKVValue("cms:bio"),
      getKVValue("cms:projects"),
      getKVValue("cms:skills"),
      getKVValue("cms:experiences"),
    ]);

    if (!bioValue) {
      return createErrorResponse(
        "Bio data not found. Please complete your bio first.",
        404
      );
    }

    // Parse data
    const bio: BioData = JSON.parse(bioValue);
    const projects: Project[] = projectsValue ? JSON.parse(projectsValue) : [];
    const skills: Skill[] = skillsValue ? JSON.parse(skillsValue) : [];
    const experiences: Experience[] = experiencesValue ? JSON.parse(experiencesValue) : [];

    // Prepare input
    const input: GeneratorInput = {
      jobPosting,
      bio,
      experiences,
      skills,
      projects,
      model,
    };

    // Generate documents
    let cv = "";
    let coverLetter = "";

    try {
      if (documentType === "both") {
        // Generate sequentially to avoid overloading Ollama
        cv = await generateCV(input);
        coverLetter = await generateCoverLetter(input);
      } else if (documentType === "cv") {
        cv = await generateCV(input);
      } else if (documentType === "cover-letter") {
        coverLetter = await generateCoverLetter(input);
      }
    } catch (genError) {
      console.error("Generation error:", genError);
      return createErrorResponse(
        `Generation failed: ${(genError as Error).message}`,
        500
      );
    }

    return createSuccessResponse({
      cv: cv || undefined,
      coverLetter: coverLetter || undefined,
    });
  } catch (error) {
    console.error("Error in CV generator:", error);
    return createErrorResponse(
      error instanceof Error ? error.message : "Internal server error",
      500
    );
  }
}

// GET endpoint to check Ollama status and available models
export async function GET() {
  const status = await checkOllamaStatus();
  
  return createSuccessResponse({
    ollamaRunning: status.running,
    installedModels: status.models,
    availableModels: AVAILABLE_MODELS,
    error: status.error,
  });
}
