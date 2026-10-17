import { Activity, FileCheck, LayoutDashboard } from 'lucide-react';
import { DashboardLayout } from '@/components/dashboard/DashboardLayout';

const NAV_ITEMS = [
  { label: 'Faculty Appraisals', href: '/dean/dashboard', icon: LayoutDashboard },
  { label: 'Review History', href: '/dean/audit', icon: Activity },
  { label: 'Finalized Marks', href: '/dean/marks', icon: FileCheck },
];

export default function DeanMarks() {
  return (
    <DashboardLayout navItems={NAV_ITEMS}>
      <div className="max-w-4xl animate-in fade-in slide-in-from-left-4 duration-700">
        <p className="text-[10px] font-black uppercase tracking-[0.3em] text-academic-slate/60 mb-3">Institutional Intelligence Hub — Dean Console</p>
        <h1 className="font-sans text-4xl md:text-5xl font-black uppercase tracking-tighter leading-none text-academic-dark mb-8">Finalized Appraisal Scores</h1>
        <div className="bg-white border border-academic-border rounded-sm p-10 shadow-xl relative overflow-hidden">
          <div className="relative z-10">
            <p className="text-sm text-academic-slate font-medium leading-relaxed max-w-2xl">
              This page brings together finalized faculty appraisal scores. Verified totals appear here when an appraisal cycle is complete, ready for institutional records and reporting.
            </p>
          </div>
          <div className="absolute top-0 right-0 w-32 h-32 bg-mit-gradient opacity-[0.03] rotate-45 translate-x-16 -translate-y-16"></div>
        </div>
      </div>
    </DashboardLayout>
  );
}
