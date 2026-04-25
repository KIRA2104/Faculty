import { Activity, FileCheck, LayoutDashboard } from 'lucide-react';
import { DashboardLayout } from '@/components/dashboard/DashboardLayout';

const NAV_ITEMS = [
  { label: 'Faculty Registry', href: '/dean/dashboard', icon: LayoutDashboard },
  { label: 'Audit Trail', href: '/dean/audit', icon: Activity },
  { label: 'Finalized Marks', href: '/dean/marks', icon: FileCheck },
];

export default function DeanMarks() {
  return (
    <DashboardLayout navItems={NAV_ITEMS}>
      <div className="max-w-4xl">
        <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-academic-gold mb-2">Dean Console</p>
        <h1 className="font-serif text-4xl font-bold italic text-academic-dark mb-4">Finalized Marks</h1>
        <div className="bg-white border border-academic-border rounded-sm p-8 shadow-sm">
          <p className="text-sm text-academic-slate leading-relaxed">
            This branch now has a valid routed destination for finalized marks. The screen is ready for a dedicated
            locked-appraisal ledger when you want to extend it.
          </p>
        </div>
      </div>
    </DashboardLayout>
  );
}
