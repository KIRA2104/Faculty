import { type ReactNode, useState, useRef, useEffect, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import axios from 'axios';
import { LucideIcon, LogOut, HelpCircle, Bell, Settings, X, User, Mail, Briefcase, Hash, ShieldCheck, Clock, Menu, ChevronLeft, ChevronRight } from 'lucide-react';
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
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  const unreadCount = notifications.filter((n: any) => !n.read).length;

  const fetchNotifications = useCallback(async () => {
    try {
      const res = await axios.get('/api/notifications');
      const data = res.data;
      
      // Merge logic: keep local read state for derived, use DB state for persistent
      setNotifications(prev => {
        const readIds = new Set(prev.filter((n: any) => n.read).map((n: any) => n.id));
        return (data.notifications || []).map((n: any) => ({
          ...n,
          read: n.persistent ? n.read : (readIds.has(n.id) ? true : n.read),
        }));
      });
    } catch (e) {
      // Silent fail
    }
  }, []);

  useEffect(() => {
    if (user) {
      fetchNotifications();
      const interval = setInterval(fetchNotifications, 60_000); 
      return () => clearInterval(interval);
    }
  }, [fetchNotifications, user]);

  // Close dropdowns on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setShowNotifications(false);
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) setShowProfile(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const markRead = async (id: string, persistent?: boolean) => {
    if (persistent) {
      try {
        await axios.put(`/api/notifications/${id}/read`);
      } catch (e) { console.error('Failed to mark read', e); }
    }
    setNotifications(ns => ns.map(n => n.id === id ? { ...n, read: true } : n));
  };

  const markAllRead = () => {
    notifications.forEach(n => {
      if (!n.read) markRead(n.id, n.persistent);
    });
  };

  const clearAll = async () => {
    if (!window.confirm("Clear all notifications and activity feed?")) return;
    try {
      await axios.post('/api/notifications/clear');
      setNotifications([]);
    } catch (e) {
      console.error('Failed to clear notifications', e);
    }
  };


  return (
    <div className="min-h-screen bg-academic-paper flex text-academic-dark font-sans selection:bg-academic-gold selection:text-white">

      {/* SIDEBAR */}
      <aside className={cn(
        "bg-white border-r border-academic-border flex flex-col fixed h-full z-40 transition-all duration-300 ease-in-out overflow-hidden shadow-2xl",
        isSidebarCollapsed ? "w-0 border-none" : "w-[280px]"
      )}>
        {/* Logo / Brand */}
        <div className="h-20 flex items-center px-8 border-b border-academic-border bg-academic-dark text-white font-serif shrink-0">
          <span className="italic text-xl tracking-tight whitespace-nowrap">
            Academic <span className="font-sans font-bold text-xs uppercase tracking-[0.3em] ml-2 mt-1 text-academic-gold">Form</span>
          </span>
        </div>

        {/* User Card */}
        <div className="p-8 border-b border-academic-border shrink-0">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-12 h-12 rounded-sm bg-academic-dark flex items-center justify-center text-white font-serif text-lg border-2 border-academic-gold/30 shrink-0">
              {user?.fullName?.charAt(0) || 'U'}
            </div>
            <div className="overflow-hidden">
              <h3 className="font-serif font-bold text-sm truncate leading-tight">{user?.fullName}</h3>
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
              <span className="font-serif font-bold text-lg italic capitalize">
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

            {/* BELL — NOTIFICATIONS DROPDOWN (Dean & HoD only) */}
            {user?.role !== 'FACULTY' && (
            <div className="relative" ref={notifRef}>
              <button
                onClick={() => { setShowNotifications(v => !v); setShowProfile(false); }}
                className="text-academic-slate hover:text-academic-dark transition-colors relative"
              >
                <Bell size={20} />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 bg-academic-gold rounded-full flex items-center justify-center text-[8px] font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </button>

              {showNotifications && (
                <div className="absolute right-0 top-10 w-80 bg-white border border-academic-border rounded-sm shadow-2xl z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
                  <div className="flex items-center justify-between px-4 py-3 border-b border-academic-border bg-academic-dark text-white">
                    <span className="text-[10px] font-bold uppercase tracking-widest">Notifications</span>
                    <div className="flex gap-3">
                      {unreadCount > 0 && (
                        <button onClick={markAllRead} className="text-[9px] text-academic-gold/60 hover:text-academic-gold uppercase tracking-wider border-r border-white/20 pr-3">
                          Mark read
                        </button>
                      )}
                      {notifications.length > 0 && (
                        <button onClick={clearAll} className="text-[9px] text-academic-gold/80 hover:text-academic-gold uppercase tracking-wider font-bold">
                          Clear All
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="divide-y divide-academic-border max-h-72 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <p className="text-center py-8 text-academic-slate text-xs italic">No notifications</p>
                    ) : notifications.map(n => (
                      <div 
                        key={n.id} 
                        onClick={() => markRead(n.id, n.persistent)}
                        className={cn(
                          "flex gap-3 px-4 py-3 transition-colors cursor-pointer hover:bg-academic-paper", 
                          !n.read && "bg-academic-paper/50"
                        )}
                      >
                        <div className={cn("mt-0.5 w-1.5 h-1.5 rounded-full shrink-0", !n.read ? "bg-academic-gold" : "bg-transparent")} />
                        <div className="flex-1 min-w-0">
                          <p className={cn("text-[11px] leading-snug", !n.read ? "text-academic-dark font-semibold" : "text-academic-slate")}>{n.message}</p>
                          <p className="text-[9px] text-academic-slate/70 mt-1 flex items-center gap-1">
                            <Clock size={8} /> {n.time}
                          </p>
                        </div>
                      </div>
                    ))}

                  </div>
                  <div className="px-4 py-2 border-t border-academic-border bg-academic-paper/30 text-center">
                    <span className="text-[9px] text-academic-slate uppercase tracking-widest">System Notifications</span>
                  </div>
                </div>
              )}
            </div>
            )} {/* end notifications guard */}

            {/* GEAR — PROFILE MODAL TRIGGER */}
            <div className="relative" ref={profileRef}>
              <button
                onClick={() => { setShowProfile(v => !v); setShowNotifications(false); }}
                className="text-academic-slate hover:text-academic-dark transition-colors"
              >
                <Settings size={20} className={showProfile ? "text-academic-gold animate-spin-slow" : ""} />
              </button>

              {showProfile && (
                <div className="absolute right-0 top-10 w-72 bg-white border border-academic-border rounded-sm shadow-2xl z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
                  {/* Header */}
                  <div className="bg-academic-dark px-5 py-4 flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-academic-gold">Your Profile</span>
                    <button onClick={() => setShowProfile(false)} className="text-white/50 hover:text-white">
                      <X size={14} />
                    </button>
                  </div>

                  {/* Avatar + Name */}
                  <div className="flex flex-col items-center py-6 bg-academic-paper/30 border-b border-academic-border">
                    <img
                      src={`https://ui-avatars.com/api/?name=${user?.fullName}&background=1A2B4B&color=fff&size=80`}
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
                src={`https://ui-avatars.com/api/?name=${user?.fullName}&background=1A2B4B&color=fff`}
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
    </div>
  );
};
