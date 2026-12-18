'use client';
import { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import AppShell from '@/components/AppShell';
import DashboardStats from '@/components/DashboardStats';
import DepartmentCard from '@/components/DepartmentCard';
import SearchBar from '@/components/SearchBar';
import InventoryTable from '@/components/InventoryTable';
import InventoryDetails from '@/components/InventoryDetails';
import LoadingState from '@/components/LoadingState';
import EmptyState from '@/components/EmptyState';
import { apiGet } from '@/lib/api';
import { APP_NAME, APP_SUBTITLE } from '@/lib/constants';

export default function DashboardPage() {
  const [stats, setStats] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [query, setQuery] = useState('');
  const [results, setResults] = useState(null);
  const [searching, setSearching] = useState(false);
  const [selected, setSelected] = useState(null);

  const load = useCallback(async (refresh = false) => {
    setLoading(true);
    setError('');
    const suffix = refresh ? '?refresh=1' : '';
    try {
      // Read the workbook sequentially. Both Apps Script actions scan all worksheets;
      // running them simultaneously can overload/slow the spreadsheet service.
      const s = await apiGet(`/api/dashboard${suffix}`);
      setStats(s);

      const d = await apiGet(`/api/departments${suffix}`);
      setDepartments(d);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(false); }, [load]);

  async function handleSearch(e) {
    e.preventDefault();
    const q = query.trim();
    if (!q) { setResults(null); return; }
    setSearching(true);
    setError('');
    try {
      setResults(await apiGet(`/api/search?q=${encodeURIComponent(q)}`));
    } catch (err) {
      setError(err.message);
    } finally {
      setSearching(false);
    }
  }

  return (
    <AppShell
      active="dashboard"
      title={APP_NAME}
      subtitle={APP_SUBTITLE}
      actions={
        <button type="button" className="btn btn-outline" onClick={() => load(true)} disabled={loading}>
          <RefreshCw size={16} className={loading ? 'spin' : undefined} aria-hidden="true" /> Refresh data
        </button>
      }
    >
      {error && <div className="alert error" role="alert">{error}</div>}

      <SearchBar
        value={query}
        onChange={setQuery}
        onSubmit={handleSearch}
        loading={searching}
      />

      {results && (
        <section className="section">
          <div className="section-head">
            <h2>Search results</h2>
            <button type="button" className="link-btn" onClick={() => { setResults(null); setQuery(''); }}>Clear</button>
          </div>
          {results.length === 0 ? (
            <EmptyState title="No matching records" message="Try a different spelling or a shorter term." />
          ) : (
            <InventoryTable records={results} onView={setSelected} showDepartment />
          )}
        </section>
      )}

      {loading && !stats ? (
        <LoadingState message="Loading dashboard from spreadsheet…" />
      ) : (
        stats && <DashboardStats stats={stats} />
      )}

      <section className="section" id="departments">
        <div className="section-head">
          <h2>Departments</h2>
          <span className="muted">{departments.length} worksheets detected</span>
        </div>
        {departments.length === 0 && !loading ? (
          <EmptyState title="No department worksheets found" message="Check SPREADSHEET_ID and that the workbook has at least one worksheet." />
        ) : (
          <div className="dept-grid">
            {departments.map((d) => <DepartmentCard key={d.name} department={d} />)}
          </div>
        )}
      </section>

      {selected && <InventoryDetails record={selected} onClose={() => setSelected(null)} />}
    </AppShell>
  );
}
