/**
 * Authentication utility for CMS API
 * Uses API key from environment variable for protection
 */

import { headers } from 'next/headers';

export interface AuthToken {
  authenticated: boolean;
  error?: string;
}

/**
 * Compare two strings in constant time so response timing does not leak
 * how many leading characters of a guess were correct.
 */
export function safeEqual(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const x = enc.encode(a);
  const y = enc.encode(b);
  let diff = x.length ^ y.length;
  const len = Math.max(x.length, y.length);
  for (let i = 0; i < len; i++) {
    diff |= (x[i] ?? 0) ^ (y[i] ?? 0);
  }
  return diff === 0;
}

/**
 * Verify API key from request headers
 * Expects: Authorization: Bearer <api-key>
 */
export async function verifyApiKey(): Promise<AuthToken> {
  const adminApiKey = process.env.CMS_ADMIN_API_KEY;
  if (!adminApiKey) {
    console.error('[AUTH] CMS_ADMIN_API_KEY is not set; refusing all admin requests');
    return { authenticated: false, error: 'Admin API is not configured' };
  }

  try {
    const headersList = await headers();
    const authHeader = headersList.get('authorization') || '';

    if (!authHeader.startsWith('Bearer ')) {
      return {
        authenticated: false,
        error: 'Missing or invalid Authorization header',
      };
    }

    const token = authHeader.substring(7);

    if (!safeEqual(token, adminApiKey)) {
      return {
        authenticated: false,
        error: 'Invalid API key',
      };
    }

    return { authenticated: true };
  } catch (error) {
    return {
      authenticated: false,
      error: 'Authentication error',
    };
  }
}

/**
 * Create error response
 */
export function createErrorResponse(message: string, status: number = 400) {
  return Response.json(
    { error: message },
    { status }
  );
}

/**
 * Create success response
 */
export function createSuccessResponse<T>(data: T, status: number = 200) {
  return Response.json(data, { status });
}
