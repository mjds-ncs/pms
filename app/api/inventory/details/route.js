import { callAppsScript } from '@/lib/googleSheets';
import { ok, fail, badRequest, cleanParam, wantsRefresh } from '@/lib/apiResponse';

export const dynamic = 'force-dynamic';

// Record ids have the form "<Department>::<sheet row number>".
const ID_PATTERN = /^.{1,120}::\d{1,7}$/;

export async function GET(req) {
  const id = cleanParam(req, 'id', 140);
  if (!id || !ID_PATTERN.test(id)) return badRequest('A valid record id is required.');

  try {
    const data = await callAppsScript('getInventoryDetails', { id }, { refresh: wantsRefresh(req) });
    return ok(data, 'Record retrieved successfully');
  } catch (err) {
    return fail(err);
  }
}
