import { Shield, BarChart3, Settings } from 'lucide-react';
import { DashboardLayout } from '@/components/dashboard/DashboardLayout';

const NAV_ITEMS = [
  { label: 'Department Intelligence', href: '/hod/dashboard', icon: Shield },
  { label: 'Analytical Reports', href: '/hod/analytics', icon: BarChart3 },
  { label: 'Metric Parameters', href: '/hod/settings', icon: Settings },
];

export default function HodSettings() {
  return (
    <DashboardLayout navItems={NAV_ITEMS}>
      <div className="mb-10 animate-in fade-in slide-in-from-left-4 duration-700">
        <h1 className="font-sans text-4xl font-black text-academic-dark uppercase tracking-tighter leading-none">
          Metric <span className="text-academic-gold">Parameters</span>
        </h1>
        <p className="text-academic-slate/60 text-[10px] font-bold uppercase tracking-[0.25em] mt-3 flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-academic-gold"></span> Departmental Configuration & Policy Console
        </p>
      </div>

      <div className="max-w-3xl bg-white border border-academic-border p-10 shadow-xl relative overflow-hidden group">
        <div className="absolute top-0 left-0 w-1.5 h-full bg-mit-gradient group-hover:w-2 transition-all duration-500"></div>
        <div className="relative z-10">
          <div className="w-12 h-12 bg-academic-paper rounded-sm flex items-center justify-center mb-6 border border-academic-border group-hover:scale-110 transition-transform duration-500">
            <Settings size={24} className="text-academic-gold" />
          </div>
          <p className="text-xs text-academic-dark font-black uppercase tracking-[0.2em] mb-4">Implementation Pending</p>
          <p className="text-sm text-academic-slate leading-relaxed font-medium">
            Department-level metric overrides and policy tuning modules are currently being synchronized with the institutional framework. 
            All departmental records are currently being managed via the central Administrative Registry.
          </p>
          <div className="mt-8 pt-8 border-t border-academic-border flex items-center gap-3">
            <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
            <span className="text-[10px] font-black uppercase tracking-widest text-academic-slate/60 italic">System is Online & Secure</span>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
