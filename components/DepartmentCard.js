import Link from 'next/link';
import { Building2, ChevronRight } from 'lucide-react';
import { formatNumber } from '@/lib/formatters';

export default function DepartmentCard({ department }) {
  const { name, recordCount, totalQuantity, verifiedCount, hasHeader } = department;
  const note = !hasHeader
    ? 'No inventory header detected'
    : recordCount === 0
      ? 'No inventory records yet'
      : null;

  return (
    <Link href={`/departments/${encodeURIComponent(name)}`} className="dept-card">
      <div className="dept-card-head">
        <span className="dept-icon"><Building2 size={18} aria-hidden="true" /></span>
        <ChevronRight size={18} className="dept-chevron" aria-hidden="true" />
      </div>
      <h3 className="dept-name">{name}</h3>
      <dl className="dept-metrics">
        <div><dt>Records</dt><dd>{formatNumber(recordCount)}</dd></div>
        <div><dt>Total Qty</dt><dd>{formatNumber(totalQuantity)}</dd></div>
        <div><dt>Verified</dt><dd>{formatNumber(verifiedCount)}</dd></div>
      </dl>
      {note && <p className="dept-note">{note}</p>}
    </Link>
  );
}
