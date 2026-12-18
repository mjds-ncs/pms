import { callAppsScript } from '@/lib/googleSheets';
import { ok, fail, wantsRefresh } from '@/lib/apiResponse';

export const dynamic = 'force-dynamic';

export async function GET(req) {
  try {
    const data = await callAppsScript('getDashboardStats', {}, { refresh: wantsRefresh(req) });
    return ok(data, 'Dashboard statistics retrieved successfully');
  } catch (err) {
    return fail(err);
  }
}
