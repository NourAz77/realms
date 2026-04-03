"use client";

import React, { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";

// Available models that can be downloaded
const AVAILABLE_MODELS = [
  { id: "mistral:7b", name: "Mistral 7B", description: "Best balance of speed & quality", size: "4.1GB" },
  { id: "llama3.2:3b", name: "Llama 3.2 3B", description: "Fast, good for quick drafts", size: "2.0GB" },
  { id: "llama3.1:8b", name: "Llama 3.1 8B", description: "Higher quality, slower", size: "4.7GB" },
  { id: "phi3:mini", name: "Phi-3 Mini", description: "Microsoft's efficient model", size: "2.2GB" },
  { id: "gemma2:9b", name: "Gemma 2 9B", description: "Google's quality model", size: "5.4GB" },
  { id: "qwen2.5:7b", name: "Qwen 2.5 7B", description: "Excellent instruction following", size: "4.4GB" },
  { id: "deepseek-r1:8b", name: "DeepSeek R1 8B", description: "Great reasoning model", size: "4.9GB" },
];

interface CVGeneratorProps {
  jobPosting: string;
  setJobPosting: (v: string) => void;
  documentType: DocumentType;
  setDocumentType: (v: DocumentType) => void;
  selectedModel: string;
  setSelectedModel: (v: string) => void;
  generating: boolean;
  onGenerate: () => Promise<void> | void;
  generatedCV: string;
  generatedCoverLetter: string;
  clearCV: () => void;
  clearCoverLetter: () => void;
}

type DocumentType = "both" | "cv" | "cover-letter";

interface OllamaStatus {
  ollamaRunning: boolean;
  installedModels: string[];
  error?: string;
}

export default function CVGeneratorTab({
  jobPosting,
  setJobPosting,
  documentType,
  setDocumentType,
  selectedModel,
  setSelectedModel,
  generating,
  onGenerate,
  generatedCV,
  generatedCoverLetter,
  clearCV,
  clearCoverLetter,
}: CVGeneratorProps) {
  const [ollamaStatus, setOllamaStatus] = useState<OllamaStatus | null>(null);
  const [checkingStatus, setCheckingStatus] = useState(true);

  // Check Ollama status on mount
  useEffect(() => {
    checkOllamaStatus();
  }, []);

  const checkOllamaStatus = async () => {
    setCheckingStatus(true);
    try {
      const res = await fetch("/api/cms/generate-cv");
      if (res.ok) {
        const data = await res.json();
        setOllamaStatus(data);
        // Auto-select first installed model if current selection isn't installed
        if (data.installedModels?.length > 0 && !data.installedModels.includes(selectedModel)) {
          setSelectedModel(data.installedModels[0]);
        }
      }
    } catch (error) {
      setOllamaStatus({ ollamaRunning: false, installedModels: [], error: "Failed to check Ollama status" });
    } finally {
      setCheckingStatus(false);
    }
  };

  const canGenerate = jobPosting.trim() !== "" && ollamaStatus?.ollamaRunning && ollamaStatus.installedModels.includes(selectedModel);

  const printCV = () => {
    const printWindow = window.open("", "_blank");
    if (printWindow) {
      printWindow.document.write(`
        <!DOCTYPE html>
        <html>
          <head>
            <title>CV</title>
            <meta charset="UTF-8">
            <style>
              @page { margin: 0.6in; size: A4; }
              * { box-sizing: border-box; }
              body { 
                font-family: 'Segoe UI', Arial, sans-serif; 
                font-size: 10.5pt;
                line-height: 1.4;
                color: #1a1a1a;
                margin: 0;
                padding: 0;
              }
              .cv-container { padding: 0; }
              .cv-header { margin-bottom: 12px; border-bottom: 2px solid #2563eb; padding-bottom: 10px; }
              h1 { font-size: 22pt; font-weight: 700; margin: 0 0 4px 0; color: #1e293b; }
              .title { font-size: 11pt; color: #475569; margin-bottom: 6px; }
              .contact-info { font-size: 9pt; color: #64748b; }
              .cv-section { margin-bottom: 14px; }
              h2 { 
                font-size: 11pt; 
                font-weight: 700; 
                margin: 0 0 8px 0; 
                text-transform: uppercase;
                color: #2563eb;
                border-bottom: 1px solid #e2e8f0;
                padding-bottom: 4px;
                letter-spacing: 0.5px;
              }
              .experience-item, .education-item, .project-item { margin-bottom: 12px; }
              .experience-header { display: flex; justify-content: space-between; align-items: baseline; }
              .date-range { font-weight: 600; font-size: 9pt; color: #475569; }
              .company { font-weight: 700; color: #1e293b; }
              .location { font-size: 9pt; color: #64748b; margin: 2px 0; }
              .job-title { font-weight: 600; color: #334155; margin: 2px 0 6px 0; }
              .achievements { margin: 4px 0 0 0; padding-left: 16px; }
              .achievements li { margin: 3px 0; font-size: 10pt; list-style: none; }
              .degree { font-weight: 600; }
              .institution { color: #475569; }
              .skills-grid { font-size: 10pt; }
              .skills-grid > div { margin: 4px 0; }
              strong { font-weight: 600; }
              p { margin: 4px 0 8px 0; }
              .project-title { font-weight: 600; }
              .project-desc { font-size: 9.5pt; color: #475569; margin: 2px 0; }
              .project-tech { font-size: 9pt; color: #64748b; }
              @media print { 
                body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
                h2 { page-break-after: avoid; }
                .experience-item, .education-item { page-break-inside: avoid; }
              }
            </style>
          </head>
          <body>${generatedCV}</body>
        </html>
      `);
      printWindow.document.close();
      printWindow.print();
    }
  };

  const printCoverLetter = () => {
    const printWindow = window.open("", "_blank");
    if (printWindow) {
      printWindow.document.write(`
        <!DOCTYPE html>
        <html>
          <head>
            <title>Cover Letter</title>
            <meta charset="UTF-8">
            <style>
              @page { margin: 1in; size: A4; }
              body { 
                font-family: 'Georgia', serif; 
                font-size: 11pt;
                line-height: 1.7;
                color: #1a1a1a;
                max-width: 7in;
                margin: 0 auto;
              }
              .cover-letter { padding: 20px 0; }
              .greeting { margin-bottom: 20px; }
              p { margin-bottom: 16px; text-align: justify; }
              .signature { margin-top: 30px; line-height: 1.5; }
              @media print { body { margin: 0; } }
            </style>
          </head>
          <body>${generatedCoverLetter}</body>
        </html>
      `);
      printWindow.document.close();
      printWindow.print();
    }
  };

  return (
    <div className="space-y-6">
      {/* Ollama Status Alert */}
      {!checkingStatus && ollamaStatus && !ollamaStatus.ollamaRunning && (
        <Alert className="border-orange-500 bg-orange-50 dark:bg-orange-950">
          <AlertDescription className="text-orange-800 dark:text-orange-200">
            <strong>Ollama is not running.</strong> Start it with:
            <code className="ml-2 px-2 py-1 bg-orange-100 dark:bg-orange-900 rounded text-sm">
              ollama serve
            </code>
            <Button variant="outline" size="sm" className="ml-4" onClick={checkOllamaStatus}>
              Refresh
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {/* Input Card */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>AI CV & Cover Letter Generator</CardTitle>
              <CardDescription>
                Paste a job posting to generate tailored, professional documents using local AI
              </CardDescription>
            </div>
            {ollamaStatus?.ollamaRunning && (
              <Badge variant="secondary" className="text-xs bg-green-100 text-green-800">
                ✓ Ollama Running
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Model Selection */}
          <div>
            <label className="block text-sm font-medium mb-2">
              Select Model
            </label>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
              {AVAILABLE_MODELS.map((model) => {
                const isInstalled = ollamaStatus?.installedModels?.includes(model.id);
                const isSelected = selectedModel === model.id;
                
                return (
                  <button
                    key={model.id}
                    type="button"
                    onClick={() => isInstalled && setSelectedModel(model.id)}
                    className={`p-3 text-left rounded-lg border transition-all ${
                      isSelected
                        ? "border-blue-500 bg-blue-50 dark:bg-blue-950"
                        : isInstalled
                        ? "border-gray-200 hover:border-gray-300 dark:border-gray-700"
                        : "border-gray-100 bg-gray-50 dark:bg-gray-900 opacity-60"
                    }`}
                    disabled={!isInstalled}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-sm">{model.name}</span>
                      {isInstalled ? (
                        <Badge variant="outline" className="text-xs bg-green-50 text-green-700">
                          Installed
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="text-xs">
                          {model.size}
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">{model.description}</p>
                    {!isInstalled && (
                      <code className="text-xs text-muted-foreground mt-1 block">
                        ollama pull {model.id}
                      </code>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Document Type Selection */}
          <div>
            <label className="block text-sm font-medium mb-2">
              What to Generate
            </label>
            <div className="flex gap-2">
              {[
                { value: "both", label: "📄 Both Documents" },
                { value: "cv", label: "📋 CV Only" },
                { value: "cover-letter", label: "✉️ Cover Letter Only" },
              ].map((option) => (
                <Button
                  key={option.value}
                  type="button"
                  variant={documentType === option.value ? "default" : "outline"}
                  size="sm"
                  onClick={() => setDocumentType(option.value as DocumentType)}
                >
                  {option.label}
                </Button>
              ))}
            </div>
          </div>

          {/* Job Posting Input */}
          <div>
            <label className="block text-sm font-medium mb-2">
              Job Posting
            </label>
            <Textarea
              placeholder="Paste the full job posting here. Include the job title, requirements, responsibilities, and any other details for best results..."
              value={jobPosting}
              onChange={(e) => setJobPosting(e.target.value)}
              rows={12}
              className="font-mono text-sm"
            />
            <p className="text-xs text-muted-foreground mt-1">
              Tip: Include the full job description for better keyword matching
            </p>
          </div>

          {/* Generate Button */}
          <Button
            onClick={onGenerate}
            disabled={generating || !canGenerate}
            size="lg"
            className="w-full"
          >
            {generating ? (
              <>
                <span className="animate-pulse">⏳</span>
                <span className="ml-2">Generating... (30-60 seconds)</span>
              </>
            ) : (
              <>
                <span>✨</span>
                <span className="ml-2">Generate Tailored Documents</span>
              </>
            )}
          </Button>
          
          {/* How it works */}
          <div className="text-xs text-muted-foreground bg-muted/50 p-3 rounded-md">
            <p className="font-medium mb-1">How it works:</p>
            <ul className="space-y-1 list-disc list-inside">
              <li>Extracts keywords from the job posting to tailor your CV</li>
              <li>Uses your actual profile data — no hallucination</li>
              <li>AI enhances descriptions while keeping facts accurate</li>
              <li>Generates ATS-optimized, professional formatting</li>
            </ul>
          </div>
        </CardContent>
      </Card>

      {/* Generated CV Card */}
      {generatedCV && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Generated CV</CardTitle>
                <CardDescription>
                  Tailored to the job posting • ATS-optimized
                </CardDescription>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => navigator.clipboard.writeText(generatedCV)}
                >
                  📋 Copy
                </Button>
                <Button variant="outline" size="sm" onClick={printCV}>
                  🖨️ Print/PDF
                </Button>
                <Button variant="ghost" size="sm" onClick={clearCV}>
                  ✕
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <ScrollArea className="w-full h-[500px]">
              <div
                className="cv-preview p-8 bg-white text-black rounded-md shadow-sm"
                dangerouslySetInnerHTML={{ __html: generatedCV }}
              />
            </ScrollArea>
          </CardContent>
          <style jsx global>{`
            .cv-preview {
              font-family: 'Segoe UI', Arial, sans-serif;
              font-size: 11pt;
              line-height: 1.5;
              color: #1a1a1a;
            }
            .cv-preview .cv-header {
              border-bottom: 2px solid #2563eb;
              padding-bottom: 12px;
              margin-bottom: 16px;
            }
            .cv-preview h1 {
              font-size: 24pt;
              font-weight: 700;
              margin: 0 0 4px 0;
              color: #1e293b;
            }
            .cv-preview .title {
              font-size: 12pt;
              color: #475569;
              margin-bottom: 8px;
            }
            .cv-preview .contact-info {
              font-size: 10pt;
              color: #64748b;
            }
            .cv-preview .cv-section {
              margin-bottom: 18px;
            }
            .cv-preview h2 {
              font-size: 12pt;
              font-weight: 700;
              margin: 0 0 10px 0;
              text-transform: uppercase;
              color: #2563eb;
              border-bottom: 1px solid #e2e8f0;
              padding-bottom: 4px;
              letter-spacing: 0.5px;
            }
            .cv-preview .experience-item,
            .cv-preview .education-item,
            .cv-preview .project-item {
              margin-bottom: 14px;
            }
            .cv-preview .experience-header {
              display: flex;
              justify-content: space-between;
              align-items: baseline;
              flex-wrap: wrap;
              gap: 8px;
            }
            .cv-preview .date-range {
              font-weight: 600;
              font-size: 10pt;
              color: #475569;
            }
            .cv-preview .company {
              font-weight: 700;
              color: #1e293b;
            }
            .cv-preview .location {
              font-size: 10pt;
              color: #64748b;
              margin: 2px 0;
            }
            .cv-preview .job-title {
              font-weight: 600;
              color: #334155;
              margin: 2px 0 8px 0;
            }
            .cv-preview .achievements {
              margin: 6px 0 0 0;
              padding-left: 0;
              list-style: none;
            }
            .cv-preview .achievements li {
              margin: 4px 0;
              padding-left: 0;
              font-size: 10.5pt;
            }
            .cv-preview .education-header {
              margin-bottom: 4px;
            }
            .cv-preview .degree {
              font-weight: 600;
            }
            .cv-preview .institution {
              color: #475569;
            }
            .cv-preview .field {
              font-size: 10pt;
              color: #64748b;
              font-style: italic;
            }
            .cv-preview .skills-grid {
              font-size: 10.5pt;
            }
            .cv-preview .skills-grid > div {
              margin: 5px 0;
            }
            .cv-preview strong {
              font-weight: 600;
            }
            .cv-preview p {
              margin: 6px 0 10px 0;
            }
            .cv-preview .project-title {
              font-weight: 600;
            }
            .cv-preview .project-desc {
              font-size: 10pt;
              color: #475569;
              margin: 2px 0;
            }
            .cv-preview .project-tech {
              font-size: 9.5pt;
              color: #64748b;
            }
          `}</style>
        </Card>
      )}

      {/* Generated Cover Letter Card */}
      {generatedCoverLetter && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Generated Cover Letter</CardTitle>
                <CardDescription>
                  Personalized for the role • Professional tone
                </CardDescription>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => navigator.clipboard.writeText(generatedCoverLetter)}
                >
                  📋 Copy
                </Button>
                <Button variant="outline" size="sm" onClick={printCoverLetter}>
                  🖨️ Print/PDF
                </Button>
                <Button variant="ghost" size="sm" onClick={clearCoverLetter}>
                  ✕
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <ScrollArea className="w-full h-[400px]">
              <div
                className="cover-letter-preview p-8 bg-white text-black rounded-md shadow-sm"
                dangerouslySetInnerHTML={{ __html: generatedCoverLetter }}
              />
            </ScrollArea>
          </CardContent>
          <style jsx global>{`
            .cover-letter-preview {
              font-family: Georgia, serif;
              font-size: 12pt;
              line-height: 1.8;
            }
            .cover-letter-preview .cover-letter {
              max-width: 600px;
            }
            .cover-letter-preview .greeting {
              margin-bottom: 20px;
              font-weight: 500;
            }
            .cover-letter-preview p {
              margin-bottom: 16px;
              text-align: justify;
            }
            .cover-letter-preview .signature {
              margin-top: 30px;
              line-height: 1.6;
            }
          `}</style>
        </Card>
      )}
    </div>
  );
}
