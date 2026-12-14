/**
 * KV CMS Type Definitions
 * Shared types for bio, projects, and settings data
 */

export interface Bio {
  name: string;
  title: string;
  intro: string;
  email: string;
  phone?: string;
  github: string;
  linkedin: string;
  twitter?: string;
  photo: string;
  about: string;
  targetRoles?: string[];
  availability?: string;
  yearsOfExperience?: number;
  location?: string;
  /** IANA time zone for the live clock, e.g. "Africa/Tunis" */
  timeZone?: string;
  languages?: Array<{ language: string; level: string }>;
  /** Shown in the hero spec sheet; derived from expert skills when empty */
  coreStack?: string[];
  /** Tight, concrete skills block for the CV (the site Toolkit can be broader) */
  cvSkills?: Array<{ label: string; items: string[] }>;
  keyAchievements?: string[];
  skills: {
    expert?: string[];
    advanced?: string[];
    intermediate?: string[];
    languages?: string[];
    frontend?: {
      expert?: string[];
      advanced?: string[];
    };
    backend?: {
      expert?: string[];
      advanced?: string[];
    };
    databases?: {
      advanced?: string[];
    };
    devops?: {
      advanced?: string[];
    };
    aiml?: {
      intermediate?: string[];
    };
    mobile?: {
      intermediate?: string[];
    };
    tools?: {
      proficient?: string[];
    } | string[];
    methodologies?: {
      expert?: string[];
      advanced?: string[];
    } | string[];
  };
  stats?: Array<{
    label: string;
    value: string;
    description?: string;
  }>;
}

export interface Experience {
  id: string;
  company: string;
  position: string;
  startDate: string;
  endDate: string | null;
  current?: boolean;
  location?: string;
  country?: string;
  description?: string;
  achievements: string[];
  technologies: string[];
  type: 'fulltime' | 'parttime' | 'contract' | 'freelance' | 'intern';
  /** Set to false to keep an entry for the CV generator but hide it on the site */
  showOnSite?: boolean;
  /** Public URL for the company / product, shown next to the company name */
  link?: string;
  /** Extra line under the dates, e.g. how the role's phases were split */
  note?: string;
}

export interface Education {
  id: string;
  /** Older entries use `institution` */
  school?: string;
  institution?: string;
  url?: string;
  degree: string;
  field: string;
  startDate: string;
  endDate: string;
  location?: string;
  country?: string;
  description?: string;
  grade?: string;
  eqfLevel?: string;
  credits?: number;
}

export interface Certificate {
  id: string;
  name: string;
  issuer: string;
  date: string;
  expiryDate?: string;
  credentialId?: string;
  url?: string;
}

export interface Skill {
  id: string;
  name: string;
  category: 'language' | 'framework' | 'tool' | 'methodology' | 'database' | 'devops';
  proficiency: 'expert' | 'advanced' | 'intermediate' | 'beginner';
  yearsOfExperience?: number;
  endorsements?: number;
}

export interface Project {
  id: string;
  title: string;
  description: string;
  longDescription?: string;
  keyMetrics?: string[];
  technologies: string[];
  stack?: string[];
  roleAndImpact?: string;
  link: string;
  featured: boolean;
  status?: 'active' | 'completed' | 'archived';
}

export interface Settings {
  theme: 'light' | 'dark';
  defaultMode: 'classic' | 'fantasy' | 'portal';
  socials: {
    github: string;
    linkedin: string;
    twitter: string;
  };
  contactEmail: string;
  siteTitle: string;
  siteDescription: string;
  /** Editable site text; anything missing falls back to DEFAULT_COPY */
  copy?: Partial<SiteCopy>;
}

/**
 * The game version of the portfolio (/fantasy): per-town overrides. Every
 * field is optional; anything missing falls back to the experience data.
 */
export interface WorldTown {
  /** Which experience this town tells (defaults to a match on the company) */
  experienceId?: string;
  name?: string;
  ashenName?: string;
  /** The chapter NPC's name in each realm */
  npcName?: string;
  ashenNpcName?: string;
  /** When set, these replace the chapter NPC's generated lines (one page each) */
  gildedLines?: string[];
  ashenLines?: string[];
}

export interface WorldConfig {
  towns?: Partial<Record<string, WorldTown>>;
}

export interface SiteCopy {
  prompt: string;
  aboutTitle: string;
  highlightsLabel: string;
  workTitle: string;
  allWorkTitle: string;
  experienceTitle: string;
  educationLabel: string;
  toolkitTitle: string;
  contactTitle: string;
  contactElsewhereLabel: string;
}
