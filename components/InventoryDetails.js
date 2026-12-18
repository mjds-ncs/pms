'use client';
import { useEffect, useState } from 'react';
import { X, QrCode, ExternalLink, Loader2 } from 'lucide-react';
import { apiGet } from '@/lib/api';
import { formatDate, formatNumber, formatPercent, formatPeso, formatValue } from '@/lib/formatters';

function Field({ label, children }) {
  return (
    <div className="detail-field">
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

function Section({ title, children }) {
  return (
    <section className="detail-section">
      <h3>{title}</h3>
      <dl className="detail-grid">{children}</dl>
    </section>
  );
}

export default function InventoryDetails({ record, onClose }) {
  const [full, setFull] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Fetch the freshest copy of the record; the table row is shown until it arrives.
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    apiGet(`/api/inventory/details?id=${encodeURIComponent(record.id)}`, { signal: controller.signal })
      .then((data) => setFull(data))
      .catch((err) => { if (err.name !== 'AbortError') setError(err.message); })
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, [record.id]);

  useEffect(() => {
    function onKey(e) { if (e.key === 'Escape') onClose(); }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const r = full || record;
  const hasQr = Boolean(r.qrLink);

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="detail-title" onClick={(e) => e.stopPropagation()}>
        <header className="modal-header">
          <div>
            <h2 id="detail-title">{formatValue(r.item)}</h2>
            <p className="subtitle">{formatValue(r.department)} · Item Code {formatValue(r.itemCode)}</p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close details">
            <X size={18} aria-hidden="true" />
          </button>
        </header>

        <div className="modal-body">
          {loading && <p className="inline-status"><Loader2 size={14} className="spin" aria-hidden="true" /> Refreshing record…</p>}
          {error && <div className="alert error">{error} Showing the table copy of this record.</div>}

          <Section title="Asset Information">
            <Field label="Department">{formatValue(r.department)}</Field>
            <Field label="Person in Charged">{formatValue(r.personInCharge)}</Field>
            <Field label="Asset Category">{formatValue(r.assetCategory)}</Field>
            <Field label="Item">{formatValue(r.item)}</Field>
            <Field label="Brand/Model">{formatValue(r.brandModel)}</Field>
            <Field label="Description">{formatValue(r.description)}</Field>
            <Field label="Item Code">{formatValue(r.itemCode)}</Field>
          </Section>

          <Section title="Quantity and Condition">
            <Field label="Good (%)">{formatPercent(r.goodPct)}</Field>
            <Field label="Good">{formatNumber(r.good)}</Field>
            <Field label="For Repair (%)">{formatPercent(r.forRepairPct)}</Field>
            <Field label="For Repair">{formatNumber(r.forRepair)}</Field>
            <Field label="Missing (%)">{formatPercent(r.missingPct)}</Field>
            <Field label="Missing">{formatNumber(r.missing)}</Field>
            <Field label="Damaged/To Condemn (%)">{formatPercent(r.damagedPct)}</Field>
            <Field label="Damaged/To Condemn">{formatNumber(r.damaged)}</Field>
            <Field label="Total Quantity (%)">{formatPercent(r.totalPct)}</Field>
            <Field label="Total Quantity">{formatNumber(r.totalQty)}</Field>
          </Section>

          <Section title="Financial Information">
            <Field label="Unit Cost">{formatPeso(r.unitCost)}</Field>
            <Field label="Total Cost">{formatPeso(r.totalCost)}</Field>
            <Field label="Date Ledger">{formatDate(r.dateLedger)}</Field>
            <Field label="Date Purchased">{formatDate(r.datePurchased)}</Field>
          </Section>

          <Section title="Other Information">
            <Field label="Requestor">{formatValue(r.requestor)}</Field>
            <Field label="Remarks">{formatValue(r.remarks)}</Field>
            <Field label="Verification Status">
              <span className={`badge ${r.isVerified ? 'badge-ok' : 'badge-pending'}`}>{formatValue(r.verification)}</span>
            </Field>
            <Field label="QR Link">
              {hasQr ? (
                <a className="btn btn-outline btn-sm" href={r.qrLink} target="_blank" rel="noopener noreferrer">
                  <QrCode size={15} aria-hidden="true" /> View QR / View Property <ExternalLink size={13} aria-hidden="true" />
                </a>
              ) : (
                <span className="muted">No QR Link Available</span>
              )}
            </Field>
          </Section>
        </div>
      </div>
    </div>
  );
}
