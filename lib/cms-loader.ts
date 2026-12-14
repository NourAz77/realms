/**
 * CMS Data Loading Layer - Edge Runtime Compatible
 * Reads data straight from Cloudflare KV (REST API) on the server.
 *
 * Results are memoised per request with React `cache`, so the hero, about,
 * skills, contact and footer sections share a single KV read for the bio
 * instead of each making their own round-trip through /api/cms/*.
 */

import { cache } from 'react';
import { getKVValue } from '@/lib/kv-direct-api';
import type { Bio, Education, Experience, Project, Settings, WorldConfig } from '@/lib/kv-types';

const readJSON = cache(async <T>(key: string): Promise<T | null> => {
  const raw = await getKVValue(key);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch (error) {
    console.error(`[CMS-Loader] Invalid JSON stored at ${key}:`, error);
    return null;
  }
});

/**
 * Get bio data from KV
 */
export async function getBio(): Promise<Bio | null> {
  const bio = await readJSON<Bio>('cms:bio');
  if (!bio) console.error('[CMS-Loader] Failed to load bio');
  return bio;
}

/**
 * Get projects from KV
 */
export async function getProjects(): Promise<Project[]> {
  const projects = await readJSON<Project[]>('cms:projects');
  return Array.isArray(projects) ? projects : [];
}

/**
 * Get settings from KV
 */
export async function getSettings(): Promise<Settings | null> {
  // Optional: sections fall back to the bio when settings are missing.
  return readJSON<Settings>('cms:settings');
}

/**
 * Get experiences from KV, newest first
 */
export async function getExperiences(): Promise<Experience[]> {
  const list = await readJSON<Experience[]>('cms:experiences');
  if (!Array.isArray(list)) return [];
  return [...list].sort((a, b) => {
    if (!!a.current !== !!b.current) return a.current ? -1 : 1;
    return (b.startDate || '').localeCompare(a.startDate || '');
  });
}

/**
 * Get education entries from KV, newest first
 */
export async function getEducation(): Promise<Education[]> {
  const list = await readJSON<Education[]>('cms:education');
  if (!Array.isArray(list)) return [];
  return [...list].sort((a, b) => (b.startDate || '').localeCompare(a.startDate || ''));
}

/**
 * Get the game world overrides (World tab). Optional: the game falls back to
 * the experience data when there are none.
 */
export async function getWorld(): Promise<WorldConfig | null> {
  return readJSON<WorldConfig>('cms:world');
}
