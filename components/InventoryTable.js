'use client';
import { useEffect, useMemo, useState } from 'react';
import { ArrowUpDown, ChevronLeft, ChevronRight, Eye } from 'lucide-react';
import { PAGE_SIZE_OPTIONS } from '@/lib/constants';
import { formatNumber, formatPeso, formatValue } from '@/lib/formatters';

const COLUMNS = [
  { key: 'itemCode', label: 'Item Code' },
  { key: 'assetCategory', label: 'Asset Category' },
  { key: 'item', label: 'Item' },
  { key: 'brandModel', label: 'Brand/Model' },
  { key: 'description', label: 'Description', wide: true },
  { key: 'good', label: 'Good', qty: true },
  { key: 'forRepair', label: 'For Repair', qty: true },
  { key: 'missing', label: 'Missing', qty: true },
  { key: 'damaged', label: 'Damaged/To Condemn', qty: true },
  { key: 'totalQty', label: 'Total Quantity', qty: true },
  { key: 'unitCost', label: 'Unit Cost', money: true },
  { key: 'totalCost', label: 'Total Cost', money: true },
  { key: 'verification', label: 'Verification Status' },
];

function renderCell(col, r) {
  if (col.qty) return formatNumber(r[col.key]);
  if (col.money) return formatPeso(r[col.key]);
  if (col.key === 'verification') {
    return (
      <span className={`badge ${r.isVerified ? 'badge-ok' : 'badge-pending'}`}>
        {formatValue(r.verification)}
      </span>
    );
  }
  return formatValue(r[col.key]);
}

export default function InventoryTable({ records, onView, showDepartment = false }) {
  const [sortKey, setSortKey] = useState(null);
  const [sortDir, setSortDir] = useState('asc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  const columns = showDepartment
    ? [{ key: 'department', label: 'Department' }, ...COLUMNS]
    : COLUMNS;

  useEffect(() => { setPage(1); }, [records, pageSize]);

  const sorted = useMemo(() => {
    if (!sortKey) return records;
    const dir = sortDir === 'asc' ? 1 : -1;
    return [...records].sort((a, b) => {
      const av = a[sortKey];
      const bv = b[sortKey];
      const aEmpty = av === null || av === undefined || av === '';
      const bEmpty = bv === null || bv === undefined || bv === '';
      if (aEmpty && bEmpty) return 0;
      if (aEmpty) return 1;   // blanks always sink to the bottom
      if (bEmpty) return -1;
      if (typeof av === 'number' && typeof bv === 'number') return (av - bv) * dir;
      return String(av).localeCompare(String(bv), undefined, { numeric: true, sensitivity: 'base' }) * dir;
    });
  }, [records, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const start = (currentPage - 1) * pageSize;
  const pageRows = sorted.slice(start, start + pageSize);

  function handleSort(key) {
    if (key === sortKey) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  }

  return (
    <div className="table-card">
      <div className="table-scroll">
        <table className="data-table">
          <thead>
            <tr>
              {columns.map((col) => (
                <th key={col.key} aria-sort={sortKey === col.key ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none'}>
                  <button type="button" className="sort-btn" onClick={() => handleSort(col.key)}>
                    {col.label}
                    <ArrowUpDown size={13} aria-hidden="true" />
                  </button>
                </th>
              ))}
              <th className="action-col">Action</th>
            </tr>
          </thead>
          <tbody>
            {pageRows.map((r) => (
              <tr key={r.id}>
                {columns.map((col) => (
                  <td key={col.key} className={col.wide ? 'wide-cell' : undefined} title={col.wide ? formatValue(r[col.key]) : undefined}>
                    {renderCell(col, r)}
                  </td>
                ))}
                <td className="action-col">
                  <button type="button" className="icon-btn" onClick={() => onView(r)} aria-label={`View details for ${formatValue(r.itemCode || r.item)}`}>
                    <Eye size={16} aria-hidden="true" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="table-footer">
        <div className="page-size">
          <label htmlFor="page-size">Rows per page</label>
          <select id="page-size" value={pageSize} onChange={(e) => setPageSize(Number(e.target.value))}>
            {PAGE_SIZE_OPTIONS.map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </div>
        <div className="pager">
          <span className="pager-info">
            {sorted.length === 0 ? '0 records' : `${start + 1}–${Math.min(start + pageSize, sorted.length)} of ${formatNumber(sorted.length)}`}
          </span>
          <button type="button" className="icon-btn" onClick={() => setPage(currentPage - 1)} disabled={currentPage <= 1} aria-label="Previous page">
            <ChevronLeft size={16} aria-hidden="true" />
          </button>
          <span className="pager-info">Page {currentPage} of {totalPages}</span>
          <button type="button" className="icon-btn" onClick={() => setPage(currentPage + 1)} disabled={currentPage >= totalPages} aria-label="Next page">
            <ChevronRight size={16} aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
