import Link from 'next/link';
import { LayoutDashboard, Building2 } from 'lucide-react';
import { APP_NAME } from '@/lib/constants';

export default function Sidebar({ active }) {
  return (
    <aside className="sidebar">
      <div className="brand">{APP_NAME}</div>
      <nav className="nav">
        <Link href="/" className={`nav-link${active === 'dashboard' ? ' active' : ''}`}>
          <LayoutDashboard size={18} aria-hidden="true" /> Dashboard
        </Link>
        <Link href="/#departments" className="nav-link">
          <Building2 size={18} aria-hidden="true" /> Departments
        </Link>
      </nav>
    </aside>
  );
}
