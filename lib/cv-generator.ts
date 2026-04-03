/**
 * CV & Cover Letter Generator
 * Uses LOCAL Ollama models with template-based approach
 * to minimize hallucination and produce high-quality, tailored documents
 */

// Types
export interface BioData {
  name: string;
  title: string;
  email: string;
  phone: string;
  location: string;
  website?: string;
  github?: string;
  linkedin?: string;
  about: string;
  intro?: string;
  yearsOfExperience?: number;
  education?: Education[];
  languages?: Language[];
}

export interface Education {
  degree: string;
  institution: string;
  location: string;
  startDate: string;
  endDate: string;
  field?: string;
}

export interface Language {
  language: string;
  level: string;
}

export interface Experience {
  id: string;
  company: string;
  position: string;
  startDate: string;
  endDate: string | null;
  current: boolean;
  location: string;
  country: string;
  description: string;
  achievements: string[];
  technologies: string[];
  type: string;
}

export interface Skill {
  id: string;
  name: string;
  category: string;
  proficiency: string;
  yearsOfExperience: number;
}

export interface Project {
  id: string;
  title: string;
  description: string;
  longDescription?: string;
  technologies: string[];
  keyMetrics?: string[];
  roleAndImpact?: string;
  featured?: boolean;
}

export interface GeneratorInput {
  jobPosting: string;
  bio: BioData;
  experiences: Experience[];
  skills: Skill[];
  projects: Project[];
  model: string;
}

// Ollama configuration
const OLLAMA_BASE_URL = "http://localhost:11434";

// Available models - user can pull these with `ollama pull <model>`
export const AVAILABLE_MODELS = [
  { id: "mistral:7b", name: "Mistral 7B", description: "Best balance of speed & quality", size: "4.1GB" },
  { id: "llama3.2:3b", name: "Llama 3.2 3B", description: "Fast, good for quick drafts", size: "2.0GB" },
  { id: "llama3.1:8b", name: "Llama 3.1 8B", description: "Higher quality, slower", size: "4.7GB" },
  { id: "phi3:mini", name: "Phi-3 Mini", description: "Microsoft's efficient model", size: "2.2GB" },
  { id: "gemma2:9b", name: "Gemma 2 9B", description: "Google's quality model", size: "5.4GB" },
  { id: "qwen2.5:7b", name: "Qwen 2.5 7B", description: "Excellent instruction following", size: "4.4GB" },
  { id: "deepseek-r1:8b", name: "DeepSeek R1 8B", description: "Great reasoning model", size: "4.9GB" },
] as const;

export type ModelId = typeof AVAILABLE_MODELS[number]["id"];

/**
 * Extract keywords from job posting for tailoring
 */
export function extractKeywords(jobPosting: string): {
  technologies: string[];
  softSkills: string[];
  requirements: string[];
} {
  const text = jobPosting.toLowerCase();
  
  // Common tech keywords
  const techKeywords = [
    'typescript', 'javascript', 'python', 'java', 'c#', 'c++', 'go', 'rust', 'ruby', 'php', 'swift', 'kotlin',
    'react', 'angular', 'vue', 'next.js', 'nextjs', 'nuxt', 'svelte', 'solid',
    'node', 'nodejs', 'express', 'nestjs', 'fastify', 'django', 'flask', 'spring', 'rails', '.net',
    'mongodb', 'postgresql', 'mysql', 'redis', 'elasticsearch', 'dynamodb', 'firebase',
    'aws', 'azure', 'gcp', 'google cloud', 'docker', 'kubernetes', 'k8s', 'terraform', 'jenkins', 'ci/cd', 'cicd',
    'graphql', 'rest', 'api', 'microservices', 'serverless',
    'git', 'github', 'gitlab', 'bitbucket',
    'agile', 'scrum', 'kanban', 'jira',
    'tensorflow', 'pytorch', 'machine learning', 'ml', 'ai', 'llm',
    'flutter', 'react native', 'mobile',
    'html', 'css', 'sass', 'tailwind', 'bootstrap',
    'testing', 'jest', 'cypress', 'playwright', 'selenium',
  ];
  
  // Soft skill keywords
  const softSkillKeywords = [
    'leadership', 'team lead', 'mentor', 'communication', 'collaboration',
    'problem-solving', 'analytical', 'creative', 'innovative',
    'fast-paced', 'deadline', 'pressure', 'startup',
    'cross-functional', 'stakeholder', 'client-facing',
  ];

  const foundTech = techKeywords.filter(kw => text.includes(kw));
  const foundSoft = softSkillKeywords.filter(kw => text.includes(kw));
  
  // Extract specific requirements using patterns
  const requirements: string[] = [];
  const reqPatterns = [
    /(\d+)\+?\s*years?\s+(?:of\s+)?experience/gi,
    /experience\s+(?:with|in)\s+([a-z\s,]+)/gi,
    /proficient\s+in\s+([a-z\s,]+)/gi,
    /strong\s+([a-z\s]+)\s+skills/gi,
  ];
  
  reqPatterns.forEach(pattern => {
    const matches = text.matchAll(pattern);
    for (const match of matches) {
      if (match[0]) requirements.push(match[0].trim());
    }
  });

  return {
    technologies: [...new Set(foundTech)],
    softSkills: [...new Set(foundSoft)],
    requirements: [...new Set(requirements)].slice(0, 5),
  };
}

/**
 * Match candidate skills to job requirements
 */
export function matchSkillsToJob(
  candidateSkills: Skill[],
  jobKeywords: string[]
): Skill[] {
  const matched: Skill[] = [];
  const unmatched: Skill[] = [];
  
  candidateSkills.forEach(skill => {
    const skillLower = skill.name.toLowerCase();
    if (jobKeywords.some(kw => skillLower.includes(kw) || kw.includes(skillLower))) {
      matched.push(skill);
    } else {
      unmatched.push(skill);
    }
  });
  
  // Return matched first, then unmatched (sorted by proficiency)
  const profOrder = { expert: 0, advanced: 1, intermediate: 2, beginner: 3 };
  return [
    ...matched.sort((a, b) => (profOrder[a.proficiency as keyof typeof profOrder] || 4) - (profOrder[b.proficiency as keyof typeof profOrder] || 4)),
    ...unmatched.sort((a, b) => (profOrder[a.proficiency as keyof typeof profOrder] || 4) - (profOrder[b.proficiency as keyof typeof profOrder] || 4)),
  ];
}

/**
 * Format date for display
 */
export function formatDate(dateStr: string | null, includeDay = false): string {
  if (!dateStr) return 'Present';
  const date = new Date(dateStr);
  const month = date.toLocaleString('en-US', { month: 'short' });
  const year = date.getFullYear();
  if (includeDay) {
    const day = date.getDate();
    return `${day} ${month} ${year}`;
  }
  return `${month} ${year}`;
}

/**
 * Check if Ollama is running and model is available
 */
export async function checkOllamaStatus(): Promise<{ 
  running: boolean; 
  models: string[]; 
  error?: string 
}> {
  try {
    const response = await fetch(`${OLLAMA_BASE_URL}/api/tags`, {
      method: 'GET',
      signal: AbortSignal.timeout(5000),
    });

    if (!response.ok) {
      return { running: false, models: [], error: 'Ollama not responding' };
    }

    const data = await response.json();
    const models = (data.models || []).map((m: any) => m.name);
    return { running: true, models };
  } catch (error) {
    return { 
      running: false, 
      models: [], 
      error: 'Ollama not running. Start with: ollama serve' 
    };
  }
}

/**
 * Call local Ollama model
 */
async function callOllama(
  prompt: string,
  modelId: string,
  maxTokens: number = 500
): Promise<string> {
  const response = await fetch(`${OLLAMA_BASE_URL}/api/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: modelId,
      prompt: prompt,
      stream: false,
      options: {
        temperature: 0.3, // Lower = more focused, less hallucination
        top_p: 0.9,
        num_predict: maxTokens,
      },
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Ollama error: ${error}`);
  }

  const result = await response.json();
  return (result.response || '').trim();
}

/**
 * Generate an enhanced About Me section
 */
async function generateAboutMe(
  input: GeneratorInput,
  keywords: ReturnType<typeof extractKeywords>
): Promise<string> {
  const { bio, experiences, model } = input;
  
  const currentRole = experiences.find(e => e.current);
  const yearsExp = bio.yearsOfExperience || 4;
  const relevantTech = keywords.technologies.slice(0, 5).join(', ');
  
  const prompt = `Write a 4-sentence professional summary for a CV. Be concise and professional.

Person: ${bio.name}, ${bio.title}
Years of experience: ${yearsExp}+
Current role: ${currentRole?.position || 'Software Engineer'} at ${currentRole?.company || 'Tech Company'}
Key technologies from job: ${relevantTech || 'Full-Stack Development'}
Background: ${bio.intro || bio.about}

Rules:
- First person ("I"), professional tone
- Mention specific years of experience
- Reference 2-3 technologies that match the job
- Include leadership/mentoring if applicable
- Keep it under 100 words
- No generic phrases like "passionate about coding"
- Output ONLY the summary text, nothing else

Summary:`;

  try {
    const result = await callOllama(prompt, model, 200);
    // Clean up any artifacts
    return result.replace(/^[\s\n]*/, '').replace(/[\s\n]*$/, '').replace(/^["']|["']$/g, '');
  } catch (error) {
    // Fallback to template-based
    return `Full-Stack Software Engineer with ${yearsExp}+ years of hands-on experience building production systems. ${currentRole ? `Currently serving as ${currentRole.position} at ${currentRole.company}, ` : ''}specializing in ${relevantTech || 'TypeScript, React, and Node.js'}. Proven track record of leading teams, architecting scalable solutions, and delivering high-impact projects. Passionate about modern development practices and building exceptional user experiences.`;
  }
}

/**
 * Generate CV HTML - Template-based with AI enhancement
 */
export async function generateCV(
  input: GeneratorInput
): Promise<string> {
  const { bio, experiences, skills, projects } = input;
  const keywords = extractKeywords(input.jobPosting);
  
  // Generate enhanced About Me
  const aboutMe = await generateAboutMe(input, keywords);
  
  // Sort experiences: current first, then by date
  const sortedExperiences = [...experiences].sort((a, b) => {
    if (a.current && !b.current) return -1;
    if (!a.current && b.current) return 1;
    const dateA = a.startDate ? new Date(a.startDate).getTime() : 0;
    const dateB = b.startDate ? new Date(b.startDate).getTime() : 0;
    return dateB - dateA;
  });

  // Match and prioritize skills
  const prioritizedSkills = matchSkillsToJob(skills, keywords.technologies);
  
  // Group skills by category
  const skillsByCategory: Record<string, Skill[]> = {};
  prioritizedSkills.forEach(skill => {
    const cat = skill.category || 'other';
    if (!skillsByCategory[cat]) skillsByCategory[cat] = [];
    skillsByCategory[cat].push(skill);
  });

  // Build contact info line
  const contactParts = [
    bio.email,
    bio.phone,
    bio.location,
    bio.linkedin ? `LinkedIn: ${bio.linkedin.replace('https://www.linkedin.com/in/', '')}` : null,
    bio.github ? `GitHub: ${bio.github.replace('https://github.com/', '')}` : null,
  ].filter(Boolean);

  // Generate experience HTML
  const experienceHTML = sortedExperiences.map(exp => {
    const dateRange = `${formatDate(exp.startDate)} – ${exp.current ? 'Present' : formatDate(exp.endDate)}`;
    const location = exp.location && exp.country ? `${exp.location}, ${exp.country}` : exp.location || '';
    
    const achievementsList = exp.achievements
      .map(a => `<li>• ${a}</li>`)
      .join('\n          ');
    
    return `
      <div class="experience-item">
        <div class="experience-header">
          <span class="date-range">${dateRange}</span>
          <span class="company">${exp.company}</span>
        </div>
        <div class="location">${location}</div>
        <div class="job-title">${exp.position}</div>
        <ul class="achievements">
          ${achievementsList}
        </ul>
      </div>`;
  }).join('\n');

  // Generate education HTML
  const educationHTML = (bio.education || []).map(edu => {
    const dateRange = `${formatDate(edu.startDate)} – ${formatDate(edu.endDate)}`;
    return `
      <div class="education-item">
        <div class="education-header">
          <span class="date-range">${dateRange}</span>
        </div>
        <div class="degree"><strong>${edu.degree}</strong></div>
        <div class="institution">${edu.institution}</div>
        <div class="location">${edu.location}</div>
        ${edu.field ? `<div class="field">${edu.field}</div>` : ''}
      </div>`;
  }).join('\n');

  // Generate skills HTML
  const categoryLabels: Record<string, string> = {
    language: 'Languages',
    framework: 'Frameworks & Libraries',
    database: 'Databases',
    devops: 'DevOps & Cloud',
    tool: 'Tools',
    other: 'Other Skills',
  };
  
  const skillsHTML = Object.entries(skillsByCategory)
    .filter(([_, skills]) => skills.length > 0)
    .map(([category, catSkills]) => {
      const label = categoryLabels[category] || category;
      const skillNames = catSkills.slice(0, 10).map(s => s.name).join(', ');
      return `<div><strong>${label}:</strong> ${skillNames}</div>`;
    })
    .join('\n        ');

  // Languages
  const languagesHTML = (bio.languages || [])
    .map(l => `${l.language} (${l.level})`)
    .join(' | ');

  // Selected projects (featured or first 3)
  const selectedProjects = projects
    .filter(p => p.featured)
    .slice(0, 3);
  
  const projectsHTML = selectedProjects.length > 0 ? `
    <section class="cv-section">
      <h2>KEY PROJECTS</h2>
      ${selectedProjects.map(p => `
      <div class="project-item">
        <div class="project-title"><strong>${p.title}</strong></div>
        <div class="project-desc">${p.description}</div>
        <div class="project-tech">Technologies: ${p.technologies.slice(0, 6).join(', ')}</div>
      </div>`).join('\n')}
    </section>` : '';

  // Final CV HTML
  const cvHTML = `<div class="cv-container">
  <header class="cv-header">
    <h1>${bio.name}</h1>
    <div class="title">${bio.title}</div>
    <div class="contact-info">${contactParts.join(' | ')}</div>
  </header>
  
  <section class="cv-section">
    <h2>PROFESSIONAL SUMMARY</h2>
    <p>${aboutMe}</p>
  </section>
  
  <section class="cv-section">
    <h2>WORK EXPERIENCE</h2>
    ${experienceHTML}
  </section>
  
  <section class="cv-section">
    <h2>EDUCATION</h2>
    ${educationHTML}
  </section>
  
  <section class="cv-section">
    <h2>TECHNICAL SKILLS</h2>
    <div class="skills-grid">
      ${skillsHTML}
    </div>
  </section>
  ${projectsHTML}
  ${languagesHTML ? `
  <section class="cv-section">
    <h2>LANGUAGES</h2>
    <p>${languagesHTML}</p>
  </section>` : ''}
</div>`;

  return cvHTML;
}

/**
 * Generate Cover Letter HTML
 */
export async function generateCoverLetter(
  input: GeneratorInput
): Promise<string> {
  const { bio, experiences, skills, jobPosting, model } = input;
  const keywords = extractKeywords(jobPosting);
  
  const currentRole = experiences.find(e => e.current);
  const yearsExp = bio.yearsOfExperience || 4;
  const relevantTech = keywords.technologies.slice(0, 5).join(', ');
  const topSkills = skills.slice(0, 5).map(s => s.name).join(', ');
  
  // Extract company name if present
  const companyMatch = jobPosting.match(/(?:at|for|join)\s+([A-Z][a-zA-Z0-9\s&]+?)(?:\s+as|\s+is|,|\.|$)/);
  const companyName = companyMatch ? companyMatch[1].trim() : 'your company';

  const prompt = `Write a professional cover letter (4 paragraphs) for a job application. Be concise and professional.

Applicant: ${bio.name}
Current Role: ${currentRole?.position || 'Software Engineer'} at ${currentRole?.company || 'Tech Company'}
Years Experience: ${yearsExp}+
Key Skills: ${relevantTech || topSkills}
Achievements: Led team of 8+, reduced deployment time by 40%, handled 10k+ daily transactions

Company: ${companyName}
Job Requirements: ${keywords.requirements.slice(0, 3).join('; ') || 'Full-stack development experience'}

Structure:
1. Opening: Express interest in the specific role, mention years of experience
2. Technical paragraph: Discuss 2-3 relevant skills/technologies with brief examples  
3. Achievements paragraph: Mention 1-2 quantified achievements
4. Closing: Strong call to action, availability to discuss

Rules:
- Professional but confident tone
- Use "I" statements
- Include specific numbers/metrics
- Keep under 300 words total
- NO generic phrases like "Thank you for your time"
- End with a clear call to action
- Output ONLY the paragraphs, no greeting or signature

Cover letter:`;

  let paragraphs: string;
  
  try {
    paragraphs = await callOllama(prompt, model, 600);
    // Clean up
    paragraphs = paragraphs
      .replace(/^[\s\n]*/, '')
      .replace(/[\s\n]*$/, '')
      .replace(/\n{3,}/g, '\n\n')
      .replace(/^Dear.*?,?\n*/i, '') // Remove any greeting the model added
      .replace(/\n*Sincerely,?[\s\S]*$/i, ''); // Remove any signature
  } catch (error) {
    // Fallback template
    paragraphs = `I am writing to express my strong interest in the position at ${companyName}. With over ${yearsExp} years of hands-on experience in full-stack development, specializing in ${relevantTech || 'modern web technologies'}, I am confident I can make an immediate impact on your team.

In my current role as ${currentRole?.position || 'Software Engineer'} at ${currentRole?.company || 'my company'}, I have honed my expertise in ${topSkills}. I have architected scalable systems, led development teams, and delivered production-ready solutions that handle real-world traffic and user demands.

My track record includes leading a team of 8+ engineers, implementing CI/CD pipelines that reduced deployment time by 40%, and building systems that process over 10,000 daily transactions. I bring both technical depth and leadership experience to every project.

I would welcome the opportunity to discuss how my skills and experience align with your team's needs. I am available for a conversation at your convenience and can be reached at ${bio.phone || bio.email}.`;
  }

  // Wrap in HTML
  const paragraphsHTML = paragraphs
    .split(/\n\n+/)
    .filter(p => p.trim().length > 0)
    .map((p, i) => `<p class="${i === 0 ? 'opening' : i === paragraphs.split(/\n\n+/).length - 1 ? 'closing' : 'body'}">${p.trim()}</p>`)
    .join('\n    ');

  return `<div class="cover-letter">
  <p class="greeting">Dear Hiring Manager,</p>
  
  ${paragraphsHTML}
  
  <p class="signature">
    Sincerely,<br>
    ${bio.name}<br>
    ${bio.email}<br>
    ${bio.phone || ''}
  </p>
</div>`;
}
