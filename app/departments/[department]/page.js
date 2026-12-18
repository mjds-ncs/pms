'use client';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, RefreshCw, Search } from 'lucide-react';
import AppShell from '@/components/AppShell';
import InventoryTable from '@/components/InventoryTable';
import InventoryDetails from '@/components/InventoryDetails';
import LoadingState from '@/components/LoadingState';
import EmptyState from '@/components/EmptyState';
import { apiGet } from '@/lib/api';
import { APP_NAME, VERIFICATION_OPTIONS } from '@/lib/constants';
import { formatNumber } from '@/lib/formatters';

import {
  getDepartmentCache,
  saveDepartmentCache,
} from '@/lib/departmentCache';


function safeDecode(value) {
  try { return decodeURIComponent(value); } catch { return value; }
}

export default function DepartmentPage({ params }) {
  const department = safeDecode(params.department);

  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [term, setTerm] = useState('');
  const [category, setCategory] = useState('All');
  const [verification, setVerification] = useState('All');
  const [selected, setSelected] = useState(null);

  const load = useCallback(async (refresh = false) => {
  if (!refresh) {
    const cached = getDepartmentCache(department);

    if (cached) {
      setRecords(cached.records);
      setLoading(false);

      // Fresh cache: no need to fetch again yet.
      if (cached.fresh) return;
    }
  }

  setError('');

  try {
    const suffix = refresh ? '&refresh=1' : '';
    const freshRecords = await apiGet(
      `/api/inventory?department=${encodeURIComponent(department)}${suffix}`
    );

    setRecords(freshRecords);
    saveDepartmentCache(department, freshRecords);
    setError('');
  } catch (err) {
    setError(err.message);
  } finally {
    setLoading(false);
  }
}, [department]);

  useEffect(() => { load(false); }, [load]);

  const categories = useMemo(() => {
    const set = new Set(records.map((r) => r.assetCategory).filter(Boolean));
    return ['All', ...Array.from(set).sort()];
  }, [records]);

  const filtered = useMemo(() => {
    const needle = term.trim().toLowerCase();
    return records.filter((r) => {
      if (category !== 'All' && r.assetCategory !== category) return false;
      if (verification === 'Verified' && !r.isVerified) return false;
      if (verification === 'Not Verified' && r.isVerified) return false;
      if (!needle) return true;
      return [r.itemCode, r.item, r.description, r.brandModel, r.personInCharge]
        .some((v) => String(v ?? '').toLowerCase().includes(needle));
    });
  }, [records, term, category, verification]);

  const totalQty = useMemo(() => records.reduce((sum, r) => sum + (r.totalQty || 0), 0), [records]);
  const verifiedCount = useMemo(() => records.filter((r) => r.isVerified).length, [records]);

  return (
    <AppShell
      active="departments"
      title={department}
      subtitle={`${APP_NAME} · Department inventory records`}
      actions={
        <button type="button" className="btn btn-outline" onClick={() => load(true)} disabled={loading}>
          <RefreshCw size={16} className={loading ? 'spin' : undefined} aria-hidden="true" /> Refresh data
        </button>
      }
    >
      <Link href="/" className="back-link"><ArrowLeft size={16} aria-hidden="true" /> Back to dashboard</Link>

      {error && <div className="alert error" role="alert">{error}</div>}

      {!loading && !error && (
        <div className="summary-chips">
          <span className="chip">Records: <strong>{formatNumber(records.length)}</strong></span>
          <span className="chip">Total quantity: <strong>{formatNumber(totalQty)}</strong></span>
          <span className="chip">Verified: <strong>{formatNumber(verifiedCount)}</strong></span>
        </div>
      )}

      <div className="filter-bar">
        <div className="filter-search">
          <Search size={16} className="search-icon" aria-hidden="true" />
          <input
            type="search"
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            placeholder="Search within this department"
            aria-label="Search within department"
          />
        </div>
        <label className="filter-select">
          <span>Asset category</span>
          <select value={category} onChange={(e) => setCategory(e.target.value)}>
            {categories.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </label>
        <label className="filter-select">
          <span>Verification</span>
          <select value={verification} onChange={(e) => setVerification(e.target.value)}>
            {VERIFICATION_OPTIONS.map((v) => <option key={v} value={v}>{v}</option>)}
          </select>
        </label>
      </div>

      {loading ? (
        <LoadingState message="Loading inventory records…" />
      ) : records.length === 0 && !error ? (
        <EmptyState title="No inventory records" message="This worksheet has headers but no inventory records yet." />
      ) : error && records.length === 0 ? null : filtered.length === 0 ? (
        <EmptyState title="No matching records" message="Adjust the search term or filters." />
      ) : (
        <InventoryTable records={filtered} onView={setSelected} />
      )}

      {selected && <InventoryDetails record={selected} onClose={() => setSelected(null)} />}
    </AppShell>
  );
}
