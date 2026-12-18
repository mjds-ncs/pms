import { callAppsScript } from '@/lib/googleSheets';
import { ok, fail, badRequest, cleanParam, wantsRefresh } from '@/lib/apiResponse';

export const dynamic = 'force-dynamic';

export async function GET(req) {
  const department = cleanParam(req, 'department', 120);
  if (!department) return badRequest('A valid department name is required.');

  try {
    const data = await callAppsScript('getDepartmentRecords', { department }, { refresh: wantsRefresh(req) });
    return ok(data, 'Inventory records retrieved successfully');
  } catch (err) {
    return fail(err);
  }
}
