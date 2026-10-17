import { useEffect, useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { DashboardLayout } from '@/components/dashboard/DashboardLayout';
import {
  History,
  LayoutDashboard,
  FileText,
  Calendar,
  Award,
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
      <div className="mb-12 animate-in fade-in slide-in-from-left-4 duration-700">
        <p className="text-[10px] font-black uppercase tracking-[0.3em] text-academic-slate/60 mb-3">Institutional Archives — Personnel Records</p>
        <h1 className="font-sans text-4xl md:text-5xl font-black uppercase tracking-tighter leading-none text-academic-dark mb-6">Appraisal History</h1>
        <p className="text-sm text-academic-slate max-w-2xl font-medium leading-relaxed">
          Access your finalized academic performance records from historical appraisal cycles.
          These records are kept in the university appraisal archive for institutional review and promotion reference.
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
              className="group bg-white border border-academic-border rounded-sm overflow-hidden hover:shadow-2xl hover:border-academic-dark transition-all duration-500 flex flex-col"
            >
              {/* Card Header */}
              <div className="bg-mit-gradient p-7 text-white relative overflow-hidden">
                <div className="flex justify-between items-start mb-6">
                  <div className="bg-white/20 backdrop-blur-md text-white px-3 py-1 rounded-sm text-[10px] font-black uppercase tracking-[0.2em] border border-white/10">
                    {app.cycle?.academicYear} Cycle
                  </div>
                  {app.status === 'LOCKED' && <ShieldCheck size={18} className="text-white/80" />}
                </div>
                <h3 className="font-sans text-xl font-black uppercase tracking-tight leading-tight">Institutional<br />Appraisal Record</h3>
                <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rotate-45 translate-x-16 -translate-y-16"></div>
              </div>

              {/* Card Body */}
              <div className="p-7 flex-1 space-y-6">
                <div className="flex justify-between items-end pb-4 border-b border-academic-border">
                  <div className="flex flex-col gap-1.5">
                    <span className="text-[10px] font-black text-academic-slate/60 uppercase tracking-widest">Aggregate Score</span>
                    <div className="flex items-center gap-2">
                      <Award size={14} className="text-academic-dark" />
                      <span className="text-2xl font-sans font-black text-academic-dark tracking-tighter">
                        {app.grandTotal} <span className="text-[10px] font-black text-academic-slate/40 uppercase tracking-widest ml-1">/ 300</span>
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex justify-between items-center pb-4 border-b border-academic-border">
                  <div className="flex flex-col gap-1.5">
                    <span className="text-[10px] font-black text-academic-slate/60 uppercase tracking-widest">Finalized On</span>
                    <span className="text-[12px] font-bold text-academic-dark uppercase tracking-tight">
                      {new Date(app.updatedAt).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}
                    </span>
                  </div>
                  <Calendar size={18} className="text-academic-slate/40" />
                </div>

                <div className="pt-2">
                  <div className={cn(
                    "inline-flex items-center gap-2 px-4 py-2 rounded-sm text-[10px] font-black uppercase tracking-[0.2em] border shadow-sm",
                    app.performanceBand === 'Outstanding' ? 'bg-emerald-50 text-emerald-700 border-emerald-100' :
                      app.performanceBand === 'Excellent' ? 'bg-purple-50 text-purple-700 border-purple-100' :
                        app.performanceBand === 'Very Good' ? 'bg-blue-50 text-blue-700 border-blue-100' :
                          'bg-orange-50 text-orange-700 border-orange-100'
                  )}>
                    Performance Band: {app.performanceBand || 'Reviewed'}
                  </div>
                </div>
              </div>

              {/* Card Footer */}
              <button
                onClick={() => navigate(`/faculty/archive/${app.id}`)}
                className="w-full bg-academic-dark hover:bg-mit-gradient text-white p-5 text-[10px] font-black uppercase tracking-[0.25em] transition-all flex items-center justify-center gap-3 border-t border-academic-border group/btn"
              >
                View Appraisal Record
                <ChevronRight size={16} className="group-hover/btn:translate-x-1 transition-transform" />
              </button>
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
