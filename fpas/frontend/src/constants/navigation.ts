import { 
  LayoutDashboard, 
  Users, 
  Calendar, 
  Database,
  KeyRound} from 'lucide-react';

export const ADMIN_NAV_ITEMS = [
  { label: 'Admin Dashboard', href: '/admin/dashboard', icon: LayoutDashboard },
  { label: 'Faculty Management', href: '/admin/faculty', icon: Users },
  { label: 'Appraisal Cycles', href: '/admin/cycles', icon: Calendar },
  { label: 'KPI Configuration', href: '/admin/kpi-master', icon: Database },
  { label: 'Account Security', href: '/admin/security', icon: KeyRound },
];
