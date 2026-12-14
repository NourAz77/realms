/**
 * POST /api/admin/auth - Authenticate with password
 * Returns an API key for subsequent requests
 */

import { NextRequest } from 'next/server';
import { createErrorResponse, createSuccessResponse, safeEqual } from '@/lib/auth';

export const runtime = 'edge';

export async function POST(request: NextRequest) {
  // No hard-coded fallbacks: if the secrets are missing, the admin stays locked.
  const adminPassword = process.env.CMS_ADMIN_PASSWORD;
  const adminApiKey = process.env.CMS_ADMIN_API_KEY;
  if (!adminPassword || !adminApiKey) {
    console.error('[AUTH] CMS_ADMIN_PASSWORD or CMS_ADMIN_API_KEY is not set');
    return createErrorResponse('Admin login is not configured on this server', 500);
  }

  try {
    const body = await request.json();
    const password = typeof body?.password === 'string' ? body.password : '';

    if (!password) {
      return createErrorResponse('Password required', 400);
    }

    if (!safeEqual(password, adminPassword)) {
      return createErrorResponse('Invalid password', 401);
    }

    return createSuccessResponse({
      apiKey: adminApiKey,
      message: 'Authentication successful',
    });
  } catch (error) {
    console.error('Error in authentication:', error);
    return createErrorResponse('Authentication failed', 500);
  }
}
