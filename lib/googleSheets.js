// SERVER-ONLY. Imported only by Next.js route handlers. Never import this from a client component.

const TIMEOUT_MS = 60000; // Allow larger Google Sheets workbooks more time to respond.
const CACHE_SECONDS = 300;

export class AppsScriptError extends Error {
  constructor(message, status = 502) {
    super(message);
    this.name = 'AppsScriptError';
    this.status = status;
  }
}

export async function callAppsScript(action, params = {}, { refresh = false } = {}) {
  const baseUrl = process.env.GOOGLE_APPS_SCRIPT_URL;
  const secret = process.env.API_SECRET;

  if (!baseUrl || !secret) {
    throw new AppsScriptError('Server configuration is incomplete. Set GOOGLE_APPS_SCRIPT_URL and API_SECRET.', 500);
  }

  const query = new URLSearchParams({ action, secret, ...params });

  let res;
  try {
    res = await fetch(`${baseUrl}?${query.toString()}`, {
      method: 'GET',
      redirect: 'follow',
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      // Manual refresh bypasses the server cache; normal loads reuse it for CACHE_SECONDS.
      ...(refresh ? { cache: 'no-store' } : { next: { revalidate: CACHE_SECONDS } }),
    });
  } catch (err) {
    const timedOut = err && (err.name === 'TimeoutError' || err.name === 'AbortError');
    throw new AppsScriptError(
      timedOut ? 'The spreadsheet service timed out. Please try again.' : 'Unable to reach the spreadsheet service.',
      504
    );
  }

  const text = await res.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    throw new AppsScriptError(
      'The spreadsheet service returned an unexpected response. Check the Apps Script deployment access settings.',
      502
    );
  }

  if (!json.success) {
    const unauthorized = json.message === 'Unauthorized';
    throw new AppsScriptError(
      unauthorized ? 'Spreadsheet service rejected the API secret. Check API_SECRET.' : json.message || 'Unable to retrieve records',
      unauthorized ? 502 : 400
    );
  }

  return json.data;
}
