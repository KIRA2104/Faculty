import { Calendar, LayoutDashboard, Users, Database } from 'lucide-react';
import { DashboardLayout } from '@/components/dashboard/DashboardLayout';

const NAV_ITEMS = [
  { label: 'Executive Intelligence', href: '/admin/dashboard', icon: LayoutDashboard },
  { label: 'Personnel Audit', href: '/admin/faculty', icon: Users },
  { label: 'Cycle Registry', href: '/admin/cycles', icon: Calendar },
  { label: 'KPI configuration', href: '/admin/kpi-master', icon: Database },
];

export default function CycleRegistry() {
  return (
    <DashboardLayout navItems={NAV_ITEMS}>
      <div className="max-w-4xl">
        <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-academic-gold mb-2">Admin Console</p>
        <h1 className="font-serif text-4xl font-bold italic text-academic-dark mb-4">Cycle Registry</h1>
        <div className="bg-white border border-academic-border rounded-sm p-8 shadow-sm">
          <p className="text-sm text-academic-slate leading-relaxed">
            Cycle creation and closure are managed from the backend workflow in this branch. This page is now routed so
            the admin navigation no longer lands on a dead screen, and it can be expanded into a full cycle console next.
          </p>
        </div>
      </div>
    </DashboardLayout>
  );
}
