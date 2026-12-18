// Browser-side helper. Calls only this app's own /api routes, never Apps Script directly.
export async function apiGet(path, { signal } = {}) {
  const res = await fetch(path, { signal, cache: 'no-store' });
  const json = await res.json().catch(() => null);
  if (!res.ok || !json || !json.success) {
    throw new Error((json && json.message) || 'Unable to load data. Please try again.');
  }
  return json.data;
}
