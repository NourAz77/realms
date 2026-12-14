/**
 * Small, guarded wrapper around a local Ollama model.
 * The model only ever writes prose; every fact comes from the CMS, and any
 * number the model writes that isn't in the facts gets the text rejected.
 */

const OLLAMA_BASE_URL = process.env.OLLAMA_BASE_URL || "http://localhost:11434";

/** Models we know behave well for this task, best first. */
export const RECOMMENDED_MODELS = [
  "qwen2.5:7b",
  "llama3.1:8b",
  "gemma2:9b",
  "mistral:7b",
  "deepseek-r1:8b",
  "llama3.2:3b",
  "phi3:mini",
];

export async function ollamaStatus(): Promise<{ running: boolean; models: string[] }> {
  try {
    const res = await fetch(`${OLLAMA_BASE_URL}/api/tags`, {
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) return { running: false, models: [] };
    const data = await res.json();
    const models: string[] = (data.models || []).map((m: { name: string }) => m.name);
    // Recommended first, in our order; anything else after
    models.sort((a, b) => {
      const ia = RECOMMENDED_MODELS.indexOf(a);
      const ib = RECOMMENDED_MODELS.indexOf(b);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    });
    return { running: true, models };
  } catch {
    return { running: false, models: [] };
  }
}

/** Ask the model for a JSON object; returns null on any failure. */
export async function askJSON<T>(
  model: string,
  system: string,
  user: string,
  maxTokens = 600
): Promise<T | null> {
  try {
    const res = await fetch(`${OLLAMA_BASE_URL}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(180_000),
      body: JSON.stringify({
        model,
        stream: false,
        format: "json",
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
        options: { temperature: 0.2, top_p: 0.9, num_predict: maxTokens, num_ctx: 8192 },
      }),
    });
    if (!res.ok) {
      console.error("[CV] Ollama error", res.status, await res.text());
      return null;
    }
    const data = await res.json();
    let content: string = data.message?.content ?? "";
    // Reasoning models wrap their thoughts in <think>…</think>
    content = content.replace(/<think>[\s\S]*?<\/think>/g, "").trim();
    const start = content.indexOf("{");
    const end = content.lastIndexOf("}");
    if (start === -1 || end === -1) return null;
    return JSON.parse(content.slice(start, end + 1)) as T;
  } catch (error) {
    console.error("[CV] Ollama call failed:", error);
    return null;
  }
}

/* ------------------------------------------------------------------ */
/* Guards                                                              */
/* ------------------------------------------------------------------ */

const numberTokens = (text: string) =>
  (
    text
      // digits inside emails / URLs / handles aren't claims
      .replace(/\S+@\S+|https?:\/\/\S+|\b[\w.-]+\.(?:com|gg|io|dev|net|org|tn)\S*/gi, " ")
      .match(/\d[\d,.]*/g) ?? []
  ).map((n) => n.replace(/[,.]+$/, "").replace(/,/g, ""));

/**
 * Every number in `output` must also appear in `facts`.
 * Stops the model inventing metrics ("increased revenue by 200%").
 */
export function ungroundedNumbers(output: string, facts: string): string[] {
  const known = new Set(numberTokens(facts));
  return [...new Set(numberTokens(output).filter((n) => !known.has(n)))];
}

export function numbersAreGrounded(output: string, facts: string): boolean {
  return ungroundedNumbers(output, facts).length === 0;
}

const CLICHES = [
  /passionate about/i,
  /rockstar|ninja|guru/i,
  /synerg/i,
  /i am writing to express/i,
  /to whom it may concern/i,
  /results[-\s]driven/i,
  /team player/i,
  /hard[-\s]working/i,
  /go[-\s]getter/i,
  /think outside the box/i,
  /\bseasoned\b/i,
  /valuable (addition|asset)/i,
  /perfect (fit|candidate)/i,
  /\[.*?\]/, // unfilled template placeholders like [Company]
];

export function hasCliches(text: string): boolean {
  return CLICHES.some((re) => re.test(text));
}

/** Clean model prose: drop quotes, markdown and stray whitespace. */
export function tidy(text: string): string {
  return text
    .replace(/\*\*|__|`/g, "")
    .replace(/^["'\s]+|["'\s]+$/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
