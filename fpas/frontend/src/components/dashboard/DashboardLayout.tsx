import { type ReactNode, useState, useRef, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { LucideIcon, LogOut, Settings, X, User, Mail, Briefcase, Hash, ShieldCheck, Menu, Info } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Link, useLocation } from 'react-router-dom';

interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

interface DashboardLayoutProps {
  children: ReactNode;
  navItems: NavItem[];
}


export const DashboardLayout = ({ children, navItems }: DashboardLayoutProps) => {
  const { user, logout } = useAuth();
  const location = useLocation();

  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [showCredits, setShowCredits] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);


  // Close dropdowns on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) setShowProfile(false);    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);



  return (
    <div className="min-h-screen bg-academic-paper flex text-academic-dark font-sans selection:bg-academic-gold selection:text-white">

      {/* SIDEBAR */}
      <aside className={cn(
        "bg-white border-r border-academic-border flex flex-col fixed h-full z-40 transition-all duration-300 ease-in-out overflow-hidden shadow-2xl",
        isSidebarCollapsed ? "w-0 border-none" : "w-[280px]"
      )}>
        <div className="h-28 flex items-center px-8 border-b border-academic-border bg-white font-sans shrink-0">
          {/* Logo removed per user request */}
        </div>

        {/* User Card */}
        <div className="p-8 border-b border-academic-border shrink-0">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-12 h-12 rounded-sm bg-mit-gradient flex items-center justify-center text-white font-sans text-lg border-2 border-academic-gold/30 shrink-0">
              {user?.fullName?.charAt(0) || 'U'}
            </div>
            <div className="overflow-hidden">
              <h3 className="font-sans font-bold text-sm truncate leading-tight text-academic-dark">{user?.fullName}</h3>
              <p className="text-[10px] font-bold text-academic-gold uppercase tracking-wider mt-1">{user?.designation}</p>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 py-8 space-y-2 overflow-y-auto px-6">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.href;
            return (
              <Link
                key={item.href}
                to={item.href}
                className={cn(
                  "flex items-center gap-4 px-4 py-3 rounded-sm text-[11px] font-bold uppercase tracking-widest transition-all duration-200 whitespace-nowrap",
                  isActive
                    ? "bg-academic-paper text-academic-dark border-l-4 border-academic-gold"
                    : "text-academic-slate hover:bg-academic-paper hover:text-academic-dark"
                )}
              >
                <Icon size={16} className={isActive ? "text-academic-gold" : ""} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Sidebar Footer */}
        <div className="p-6 border-t border-academic-border space-y-4 shrink-0">
          {/* Help Center removed per user request */}
          <button
            onClick={logout}
            className="flex items-center gap-4 px-4 text-[10px] font-bold uppercase tracking-widest text-rose-700 hover:text-rose-900 transition-colors whitespace-nowrap w-full"
          >
            <LogOut size={14} /> System Exit
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT AREA */}
      <main className={cn(
        "flex-1 flex flex-col h-screen overflow-hidden transition-all duration-300 ease-in-out",
        isSidebarCollapsed ? "ml-0" : "ml-[280px]"
      )}>

        {/* TOP NAVBAR */}
        <header className="h-20 bg-white/80 backdrop-blur-md border-b border-academic-border flex items-center justify-between px-10 sticky top-0 z-10">
          <div className="flex items-center gap-6">
            <button 
              onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
              className="p-2 hover:bg-academic-paper rounded-sm text-academic-slate hover:text-academic-dark transition-all active:scale-90"
            >
              <Menu size={20} />
            </button>
            <div className="flex items-center gap-2">
              <div className="h-1 w-8 bg-academic-gold" />
              <span className="font-sans font-extrabold text-lg uppercase tracking-tight text-academic-dark">
                {(() => {
                  const segments = location.pathname.split('/').filter(Boolean);
                  const last = segments[segments.length - 1];
                  const penultimate = segments[segments.length - 2];
                  
                  // If last segment is a UUID/ID (contains digits or is very long), use penultimate
                  if (last && (/\d/.test(last) || last.length > 20)) {
                    return penultimate?.replace('-', ' ') || 'Audit View';
                  }
                  return last?.replace('-', ' ') || 'Dashboard';
                })()}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-6">


            {/* GEAR — PROFILE MODAL TRIGGER */}
            <div className="relative" ref={profileRef}>
              <button
                onClick={() => { setShowProfile(v => !v); }}                className="text-academic-slate hover:text-academic-dark transition-colors"
              >
                <Settings size={20} className={showProfile ? "text-academic-gold animate-spin-slow" : ""} />
              </button>

              {showProfile && (
                <div className="absolute right-0 top-10 w-72 bg-white border border-academic-border rounded-sm shadow-2xl z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
                  {/* Header */}
                  <div className="bg-mit-gradient px-5 py-4 flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-academic-gold">Your Profile</span>
                    <button onClick={() => setShowProfile(false)} className="text-white/50 hover:text-white">
                      <X size={14} />
                    </button>
                  </div>

                  {/* Avatar + Name */}
                  <div className="flex flex-col items-center py-6 bg-academic-paper/30 border-b border-academic-border">
                    <img
                      src={`https://ui-avatars.com/api/?name=${user?.fullName}&background=631976&color=fff&size=80`}
                      alt="avatar"
                      className="w-16 h-16 rounded-sm border-2 border-academic-gold/40 mb-3"
                    />
                    <h3 className="font-serif font-bold text-sm text-academic-dark">{user?.fullName}</h3>
                    <span className="text-[10px] font-bold text-academic-gold uppercase tracking-widest mt-1">{user?.role || user?.designation}</span>
                  </div>

                  {/* Profile Fields */}
                  <div className="px-5 py-4 space-y-3">
                    {[
                      { icon: User,       label: 'Full Name',    value: user?.fullName },
                      { icon: Hash,       label: 'Employee ID',  value: user?.employeeId || '—' },
                      { icon: Briefcase,  label: 'Designation',  value: user?.designation },
                      { icon: Mail,       label: 'Email',        value: user?.email || '—' },
                      { icon: ShieldCheck, label: 'Access Level', value: user?.role === 'DEAN' ? 'Dean · High-Level' : user?.role === 'HOD' ? 'HoD · Mid-Level' : 'Faculty' },
                    ].map(({ icon: Icon, label, value }) => (
                      <div key={label} className="flex items-center gap-3">
                        <div className="w-7 h-7 bg-academic-paper rounded-sm flex items-center justify-center shrink-0">
                          <Icon size={12} className="text-academic-gold" />
                        </div>
                        <div>
                          <p className="text-[9px] font-bold uppercase tracking-widest text-academic-slate/60">{label}</p>
                          <p className="text-[11px] font-semibold text-academic-dark">{value}</p>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Logout */}
                  <div className="px-5 py-3 border-t border-academic-border">
                    <button
                      onClick={logout}
                      className="w-full flex items-center justify-center gap-2 py-2 text-[10px] font-bold uppercase tracking-widest text-rose-700 hover:bg-rose-50 rounded-sm transition-colors"
                    >
                      <LogOut size={12} /> Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="w-[1px] h-8 bg-academic-border mx-2" />
            <div className="flex items-center gap-3">
              <div className="text-right hidden sm:block">
                <p className="text-[10px] font-bold text-academic-dark leading-none">Access Session</p>
                <p className="text-[9px] font-medium text-academic-slate mt-1 italic">V2.4.0 High-Level</p>
              </div>
              <img
                src={`https://ui-avatars.com/api/?name=${user?.fullName}&background=631976&color=fff`}
                alt="avatar"
                className="w-9 h-9 rounded-sm border border-academic-gold/50"
              />
            </div>
          </div>
        </header>

        {/* SCROLLABLE VIEWPORT */}
        <div className="flex-1 overflow-y-auto">
          <div className="p-10 max-w-[1400px] w-full mx-auto">
            {children}
          </div>

          {/* GLOBAL FOOTER */}
          <footer className="mt-auto p-10 border-t border-academic-border bg-white text-center">
            <p className="text-[10px] font-bold text-academic-slate uppercase tracking-[0.3em]">
              FPAS Appraisal Form © 2026 — Integrity in Performance
            </p>
          </footer>
        </div>
      </main>
      {/* Floating Credits Trigger */}
      <button
        onClick={() => setShowCredits(true)}
        className="fixed bottom-6 right-6 w-10 h-10 bg-white border border-academic-border rounded-full shadow-xl flex items-center justify-center text-academic-slate hover:text-academic-gold hover:border-academic-gold transition-all z-50 group"
      >
        <Info size={18} />
        <span className="absolute right-12 bg-academic-dark text-white text-[9px] font-bold uppercase tracking-widest px-3 py-1 rounded-sm opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap">
          System Credits
        </span>
      </button>

      {/* Credits Overlay */}
      {showCredits && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-academic-dark/40 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white max-w-xs w-full shadow-2xl relative overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="h-1 bg-mit-gradient" />
            <button 
              onClick={() => setShowCredits(false)}
              className="absolute top-4 right-4 text-academic-slate hover:text-academic-dark transition-colors"
            >
              <X size={16} />
            </button>
            <div className="p-8 text-center">
              <h2 className="text-[11px] font-black uppercase tracking-[0.3em] text-academic-dark mb-6">System Protocol</h2>
              <div className="mt-8 pt-6 border-t border-academic-border">
                <p className="text-[11px] font-black text-academic-dark uppercase tracking-[0.4em]">MIT-ADT University</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
