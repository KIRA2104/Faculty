import { BarChart3, LayoutDashboard, Settings } from 'lucide-react';
import { DashboardLayout } from '@/components/dashboard/DashboardLayout';

const NAV_ITEMS = [
  { label: 'Faculty Registry', href: '/hod/dashboard', icon: LayoutDashboard },
  { label: 'Analytics', href: '/hod/analytics', icon: BarChart3 },
  { label: 'Configuration', href: '/hod/settings', icon: Settings },
];

export default function HodSettings() {
  return (
    <DashboardLayout navItems={NAV_ITEMS}>
      <div className="max-w-3xl">
        <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-academic-gold mb-2">HoD Console</p>
        <h1 className="font-serif text-4xl font-bold italic text-academic-dark mb-4">Configuration</h1>
        <div className="bg-white border border-academic-border rounded-sm p-8 shadow-sm">
          <p className="text-sm text-academic-slate leading-relaxed">
            Department-level settings are not fully implemented on this branch yet, but the route now exists so the HoD
            dashboard does not navigate into a missing page.
          </p>
        </div>
      </div>
    </DashboardLayout>
  );
}
