/**
 * Job-posting keyword detection for ATS tailoring.
 * Whole-word matching with aliases, so "go" doesn't match "good" and
 * "Node", "nodejs" and "Node.js" all count as the same skill.
 */

/** Canonical name → patterns (lowercase, regex-escaped where needed). */
const DICTIONARY: Record<string, string[]> = {
  // Languages
  TypeScript: ["typescript", "ts"],
  JavaScript: ["javascript", "js", "ecmascript"],
  Python: ["python"],
  Java: ["java"],
  "C#": ["c#", "csharp"],
  "C++": ["c\\+\\+", "cpp"],
  Go: ["golang", "go(?=\\s+(?:language|developer|engineer|services?))"],
  Rust: ["rust"],
  PHP: ["php"],
  Ruby: ["ruby"],
  Kotlin: ["kotlin"],
  Swift: ["swift"],
  Dart: ["dart"],
  SQL: ["sql"],
  HTML: ["html5?"],
  CSS: ["css3?"],
  // Frontend
  React: ["react(?:\\.js|js)?"],
  "Next.js": ["next\\.?js", "nextjs"],
  Angular: ["angular"],
  "Vue.js": ["vue(?:\\.js|js)?"],
  Svelte: ["svelte"],
  Redux: ["redux"],
  "Tailwind CSS": ["tailwind(?:\\s*css)?"],
  // Backend
  "Node.js": ["node(?:\\.js|js)?"],
  NestJS: ["nest\\.?js", "nestjs"],
  "Express.js": ["express(?:\\.js|js)?"],
  "Spring Boot": ["spring\\s*boot", "spring"],
  ".NET": ["\\.net", "dotnet", "asp\\.net"],
  Django: ["django"],
  FastAPI: ["fastapi"],
  Flask: ["flask"],
  Laravel: ["laravel"],
  GraphQL: ["graphql"],
  "REST APIs": ["rest(?:ful)?(?:\\s*apis?)?"],
  gRPC: ["grpc"],
  WebSockets: ["websockets?", "socket\\.io", "real[-\\s]?time"],
  Microservices: ["micro[-\\s]?services?"],
  // Data
  PostgreSQL: ["postgres(?:ql)?"],
  MySQL: ["mysql"],
  MongoDB: ["mongo(?:db)?"],
  Redis: ["redis"],
  Elasticsearch: ["elastic(?:search)?"],
  Kafka: ["kafka"],
  RabbitMQ: ["rabbitmq"],
  "Apache Airflow": ["airflow"],
  ETL: ["etl", "data\\s*pipelines?"],
  // Cloud / DevOps
  AWS: ["aws", "amazon\\s*web\\s*services"],
  Azure: ["azure"],
  GCP: ["gcp", "google\\s*cloud"],
  Docker: ["docker", "containers?"],
  Kubernetes: ["kubernetes", "k8s"],
  Terraform: ["terraform"],
  "CI/CD": ["ci\\s*/\\s*cd", "cicd", "continuous\\s*(?:integration|delivery|deployment)"],
  "GitHub Actions": ["github\\s*actions"],
  Linux: ["linux"],
  Git: ["git"],
  "High Availability": ["high[-\\s]?availability", "scalab(?:le|ility)", "reliability"],
  // AI / ML
  "Machine Learning": ["machine\\s*learning", "ml"],
  "Computer Vision": ["computer\\s*vision", "opencv", "image\\s*processing"],
  "Generative AI": ["generative\\s*ai", "gen\\s*ai", "genai", "llms?", "large\\s*language\\s*models?"],
  "AI Agents": ["ai\\s*agents?", "agentic"],
  TensorFlow: ["tensorflow"],
  PyTorch: ["pytorch"],
  // Mobile
  Flutter: ["flutter"],
  "React Native": ["react\\s*native"],
  // Testing
  Jest: ["jest"],
  Cypress: ["cypress"],
  Playwright: ["playwright"],
  Testing: ["unit\\s*tests?", "testing", "tdd"],
  // Practices
  "System Architecture": ["system\\s*(?:architecture|design)", "software\\s*architecture", "architect(?:ure|ing)?"],
  Agile: ["agile", "scrum", "kanban"],
  "Code Review": ["code\\s*reviews?"],
  Mentoring: ["mentor(?:ing|ship)?", "coaching"],
  Leadership: ["leadership", "tech(?:nical)?\\s*lead", "team\\s*lead", "lead(?:ing)?\\s*(?:a\\s*)?teams?"],
  Security: ["security", "secure", "authentication", "oauth"],
  "Data Engineering": ["data\\s*engineering"],
  Teaching: ["teaching", "training", "instructor"],
};

const COMPILED = Object.entries(DICTIONARY).map(([name, patterns]) => ({
  name,
  // (?<![\w.#+]) / (?![\w#+]) = whole-token match that still allows "c#", ".net"
  re: new RegExp(`(?<![\\w#+])(?:${patterns.join("|")})(?![\\w#+])`, "i"),
}));

/** Canonical skills mentioned in a text. */
export function findKeywords(text: string): string[] {
  return COMPILED.filter(({ re }) => re.test(text)).map(({ name }) => name);
}

/** Does `text` mention the canonical keyword (or any alias of it)? */
export function mentions(text: string, keyword: string): boolean {
  const entry = COMPILED.find((c) => c.name === keyword);
  if (entry) return entry.re.test(text);
  const esc = keyword.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?<![\\w#+])${esc}(?![\\w#+])`, "i").test(text);
}

/** Relevance of a piece of text to the job: number of job keywords it mentions. */
export function relevance(text: string, jobKeywords: string[]): number {
  return jobKeywords.reduce((n, k) => n + (mentions(text, k) ? 1 : 0), 0);
}

/** Normalise a free-form keyword (e.g. from the LLM) to a canonical name if we know it. */
export function canonical(term: string): string {
  const hit = COMPILED.find(({ re }) => re.test(term) && term.length <= 40);
  return hit ? hit.name : term.trim();
}
