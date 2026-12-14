import { setKVValue } from '@/lib/kv-direct-api';
import { verifyApiKey, createErrorResponse, createSuccessResponse } from '@/lib/auth';

/**
 * PUT handler body: replace a whole list (keeps order, edits and deletions
 * in one atomic write). Every entry needs a unique string `id`.
 */
export async function replaceList(request: Request, key: string) {
  const auth = await verifyApiKey();
  if (!auth.authenticated) {
    return createErrorResponse(auth.error || 'Unauthorized', 401);
  }

  let list: unknown;
  try {
    list = await request.json();
  } catch {
    return createErrorResponse('Invalid or missing request body', 400);
  }

  if (!Array.isArray(list)) {
    return createErrorResponse('Body must be an array', 400);
  }
  const ids = list.map((item: any) => item?.id);
  if (ids.some((id) => typeof id !== 'string' || !id.trim())) {
    return createErrorResponse('Every entry needs a non-empty string id', 400);
  }
  if (new Set(ids).size !== ids.length) {
    return createErrorResponse('Duplicate ids in list', 409);
  }

  const ok = await setKVValue(key, JSON.stringify(list));
  if (!ok) return createErrorResponse(`Failed to save ${key}`, 500);
  return createSuccessResponse(list);
}
