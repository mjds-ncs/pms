
const CACHE_PREFIX = 'pms_department_cache_v1_';
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

export function getDepartmentCache(department) {
  if (typeof window === 'undefined') return null;

  try {
    const raw = localStorage.getItem(
      CACHE_PREFIX + department
    );

    if (!raw) return null;

    const cached = JSON.parse(raw);

    if (!Array.isArray(cached.records)) return null;

    return {
      records: cached.records,
      savedAt: cached.savedAt,
      fresh: Date.now() - cached.savedAt < CACHE_TTL,
    };
  } catch {
    return null;
  }
}

export function saveDepartmentCache(department, records) {
  if (typeof window === 'undefined') return;

  try {
    localStorage.setItem(
      CACHE_PREFIX + department,
      JSON.stringify({
        records,
        savedAt: Date.now(),
      })
    );
  } catch (error) {
    console.warn('Unable to save department cache:', error);
  }
}
