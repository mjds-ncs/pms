import { Building2, Package, CheckCircle2, Wrench, AlertTriangle, XCircle, ClipboardCheck } from 'lucide-react';
import { formatNumber } from '@/lib/formatters';

export default function DashboardStats({ stats }) {
  const cards = [
    { label: 'Total Departments', value: stats.totalDepartments, icon: Building2 },
    { label: 'Inventory Records', value: stats.totalRecords, icon: Package },
    { label: 'Total Quantity', value: stats.totalQuantity, icon: Package },
    { label: 'Good Items', value: stats.totalGood, icon: CheckCircle2 },
    { label: 'Items for Repair', value: stats.totalForRepair, icon: Wrench },
    { label: 'Missing Items', value: stats.totalMissing, icon: AlertTriangle },
    { label: 'Damaged Items', value: stats.totalDamaged, icon: XCircle },
    { label: 'Verified Records', value: stats.totalVerified, icon: ClipboardCheck },
  ];

  return (
    <section className="stats-grid" aria-label="Overview statistics">
      {cards.map((c) => {
        const Icon = c.icon;
        return (
          <div className="stat-card" key={c.label}>
            <div className="stat-icon"><Icon size={18} aria-hidden="true" /></div>
            <div>
              <div className="stat-value">{formatNumber(c.value)}</div>
              <div className="stat-label">{c.label}</div>
            </div>
          </div>
        );
      })}
    </section>
  );
}
