/**
 * GET /api/cms/world - Game world overrides for /fantasy (World tab)
 * PUT /api/cms/world - Replace them (requires auth)
 */

import { NextRequest } from 'next/server';
import { getKVValue, setKVValue } from '@/lib/kv-direct-api';
import { verifyApiKey, createErrorResponse, createSuccessResponse } from '@/lib/auth';
import type { WorldConfig, WorldTown } from '@/lib/kv-types';

export const runtime = 'edge';

const TEXT_FIELDS = ['experienceId', 'name', 'ashenName', 'npcName', 'ashenNpcName'] as const;
const LINE_FIELDS = ['gildedLines', 'ashenLines'] as const;

/** Keep only known fields with the right types, and drop empty values. */
function sanitize(body: unknown): WorldConfig | null {
  if (!body || typeof body !== 'object') return null;
  const towns = (body as WorldConfig).towns;
  if (towns !== undefined && (typeof towns !== 'object' || towns === null || Array.isArray(towns))) return null;
  const out: Record<string, WorldTown> = {};
  for (const [id, raw] of Object.entries(towns ?? {})) {
    if (!/^[a-z]+$/.test(id) || !raw || typeof raw !== 'object') continue;
    const t: WorldTown = {};
    for (const f of TEXT_FIELDS) {
      const v = (raw as Record<string, unknown>)[f];
      if (typeof v === 'string' && v.trim()) t[f] = v.trim();
    }
    for (const f of LINE_FIELDS) {
      const v = (raw as Record<string, unknown>)[f];
      if (Array.isArray(v)) {
        const lines = v.filter((l): l is string => typeof l === 'string').map((l) => l.trim()).filter(Boolean);
        if (lines.length) t[f] = lines;
      }
    }
    if (Object.keys(t).length) out[id] = t;
  }
  return { towns: out };
}

export async function GET() {
  try {
    const raw = await getKVValue('cms:world');
    return createSuccessResponse(raw ? JSON.parse(raw) : { towns: {} });
  } catch (error) {
    console.error('[WORLD API] Error fetching world:', error);
    return createErrorResponse('Failed to fetch world', 500);
  }
}

export async function PUT(request: NextRequest) {
  const auth = await verifyApiKey();
  if (!auth.authenticated) {
    return createErrorResponse(auth.error || 'Unauthorized', 401);
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return createErrorResponse('Invalid or missing request body', 400);
  }
  const world = sanitize(body);
  if (!world) return createErrorResponse('Body must be { towns: { [townId]: {...} } }', 400);
  const ok = await setKVValue('cms:world', JSON.stringify(world));
  if (!ok) return createErrorResponse('Failed to save world', 500);
  return createSuccessResponse(world);
}
