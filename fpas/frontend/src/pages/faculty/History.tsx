import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { DashboardLayout } from '@/components/dashboard/DashboardLayout';
import {
  History,
  LayoutDashboard,
  FileText,
  Calendar,
  Award,
  ExternalLink,
  ChevronRight,
  ShieldCheck
} from 'lucide-react';
import { cn } from '@/lib/utils';

const NAV_ITEMS = [
  { label: 'Overview', href: '/faculty/dashboard', icon: LayoutDashboard },
  { label: 'Past Cycles', href: '/faculty/history', icon: History },
  { label: 'Guidelines', href: '/faculty/guidelines', icon: FileText },
];

export default function FacultyHistory() {
  const [history, setHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const res = await axios.get('/api/faculty/history');
        setHistory(res.data.history);
      } catch (err) {
        console.error('Failed to fetch history', err);
      } finally {
        setLoading(false);
      }
    };
    fetchHistory();
  }, []);

  if (loading) return <div className="h-screen flex items-center justify-center font-serif italic text-academic-dark">Accessing Archives...</div>;

  return (
    <DashboardLayout navItems={NAV_ITEMS}>
      {/* HEADER SECTION */}
      <div className="mb-12 border-b border-academic-border pb-8">
        <h1 className="font-serif text-4xl font-bold text-academic-dark italic mb-3 flex items-center gap-3">
          <History className="text-academic-gold" size={32} />
          Appraisal History
        </h1>
        <p className="text-sm text-academic-slate max-w-2xl leading-relaxed">
          Access your finalized academic performance records from previous appraisal cycles.
          Historic are maintained in the central registry for terminal review and policy reference.
        </p>
      </div>

      {history.length === 0 ? (
        <div className="bg-white border border-dashed border-academic-border rounded-sm p-16 text-center">
          <div className="w-16 h-16 bg-academic-paper rounded-full flex items-center justify-center text-academic-slate/30 mx-auto mb-6">
            <History size={32} />
          </div>
          <h3 className="font-serif text-xl font-bold text-academic-dark italic">No Historic Records Found</h3>
          <p className="text-sm text-academic-slate mt-2">You are currently in your first appraisal cycle. Future appraisals will appear here once finalized.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {history.map((app) => (
            <div
              key={app.id}
              className="group bg-white border border-academic-border rounded-sm overflow-hidden hover:shadow-2xl hover:border-academic-gold transition-all duration-300 flex flex-col"
            >
              {/* Card Header */}
              <div className="bg-academic-dark p-6 text-white relative">
                <div className="flex justify-between items-start mb-4">
                  <div className="bg-academic-gold text-academic-dark px-2 py-0.5 rounded-sm text-[9px] font-bold uppercase tracking-widest">
                    {app.cycle.academicYear} Cycle
                  </div>
                  {app.status === 'LOCKED' && <ShieldCheck size={16} className="text-emerald-400" />}
                </div>
                <h3 className="font-serif text-xl font-bold italic tracking-tight">Academic Performance Appraisal</h3>
                <div className="absolute top-0 right-0 w-32 h-32 bg-academic-gold/5 rounded-full -mr-16 -mt-16 blur-3xl"></div>
              </div>

              {/* Card Body */}
              <div className="p-6 flex-1 space-y-4">
                <div className="flex justify-between items-center py-2 border-b border-academic-paper">
                  <div className="flex items-center gap-2 text-academic-slate">
                    <Award size={14} className="text-academic-gold" />
                    <span className="text-[10px] font-bold uppercase tracking-wider">Final Score</span>
                  </div>
                  <span className="font-serif font-black text-xl text-academic-dark">
                    {app.grandTotal} <span className="text-xs font-normal text-academic-slate">/ 300</span>
                  </span>
                </div>

                <div className="flex justify-between items-center py-2 border-b border-academic-paper">
                  <div className="flex items-center gap-2 text-academic-slate">
                    <Calendar size={14} className="text-academic-gold" />
                    <span className="text-[10px] font-bold uppercase tracking-wider">Finalized On</span>
                  </div>
                  <span className="text-xs font-bold text-academic-dark italic">
                    {new Date(app.updatedAt).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}
                  </span>
                </div>

                <div className="pt-2">
                  <div className={cn(
                    "inline-flex items-center gap-2 px-3 py-1.5 rounded-sm text-[10px] font-bold uppercase tracking-widest",
                    app.performanceBand === 'Outstanding' ? 'bg-emerald-50 text-emerald-700' :
                      app.performanceBand === 'Very Good' ? 'bg-blue-50 text-blue-700' :
                        app.performanceBand === 'Good' ? 'bg-academic-paper text-academic-dark border border-academic-border' :
                          'bg-amber-50 text-amber-700'
                  )}>
                    Performance: {app.performanceBand || 'Pending Assessment'}
                  </div>
                </div>
              </div>

              {/* Card Footer */}
              <button
                onClick={() => navigate(`/faculty/archive/${app.id}`)}
                className="w-full bg-academic-paper hover:bg-academic-dark hover:text-white p-4 text-[10px] font-bold uppercase tracking-[0.2em] transition-all flex items-center justify-center gap-2 border-t border-academic-border"
              >
                Inspect Archive Record <ChevronRight size={14} />
              </button>
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
