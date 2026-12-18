import { callAppsScript } from '@/lib/googleSheets';
import { ok, fail, badRequest, cleanParam, wantsRefresh } from '@/lib/apiResponse';

export const dynamic = 'force-dynamic';

export async function GET(req) {
  const q = cleanParam(req, 'q', 100);
  if (!q || q.length < 2) return badRequest('Search term must be at least 2 characters.');

  try {
    const data = await callAppsScript('searchInventory', { q, limit: 300 }, { refresh: wantsRefresh(req) });
    return ok(data, 'Search complete');
  } catch (err) {
    return fail(err);
  }
}
