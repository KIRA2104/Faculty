import { useEffect, useState, useMemo } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { DashboardLayout } from '@/components/dashboard/DashboardLayout';
import { MetricTile } from '@/components/dashboard/MetricTile';
import { AppraisalForm } from '@/components/dashboard/AppraisalForm';
import { 
  Users, 
  ClipboardCheck, 
  FileCheck, 
  ShieldAlert, 
  LayoutDashboard, 
  BarChart3, 
  Settings,
  ArrowRight
} from 'lucide-react';
import { cn } from '@/lib/utils';

const NAV_ITEMS = [
  { label: 'Faculty Registry', href: '/hod/dashboard', icon: LayoutDashboard },
  { label: 'Analytics', href: '/hod/analytics', icon: BarChart3 },
  { label: 'Configuration', href: '/hod/settings', icon: Settings },
];

export default function HodDashboard() {
  const [facultyList, setFacultyList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [sortField, setSortField] = useState<string>('fullName');
  const navigate = useNavigate();

  useEffect(() => {
    const fetchFaculty = async () => {
      try {
        const res = await axios.get('/api/hod/department/faculty');
        setFacultyList(res.data.faculty);
      } catch (err) {
        console.error('Failed to fetch department faculty', err);
      } finally {
        setLoading(false);
      }
    };
    
    fetchFaculty();
    const interval = setInterval(fetchFaculty, 30000); // Poll every 30s
    return () => clearInterval(interval);
  }, []);

  const filteredFaculty = useMemo(() => {
    let result = [...facultyList];
    
    // Apply sorting
    result.sort((a, b) => {
      const appA = a.appraisals?.[0];
      const appB = b.appraisals?.[0];

      if (sortField === 'fullName') {
        return a.fullName.localeCompare(b.fullName);
      }

      const valA = appA?.[sortField as keyof any] || 0;
      const valB = appB?.[sortField as keyof any] || 0;

      if (valA !== valB) {
        // Descending order for scores (highest first)
        return (valB as number) - (valA as number);
      }
      return a.fullName.localeCompare(b.fullName);
    });

    return result;
  }, [facultyList, sortField]);

  const stats = {
    total: facultyList.length,
    pending: facultyList.filter(f => f.appraisals?.[0]?.status === 'DRAFT').length,
    submitted: facultyList.filter(f => f.appraisals?.[0]?.status === 'SUBMITTED' || f.appraisals?.[0]?.status === 'HOD_REVIEW').length,
    finalized: facultyList.filter(f => ['DEAN_REVIEW', 'APPROVED', 'LOCKED'].includes(f.appraisals?.[0]?.status)).length,
  };

  if (loading) return <div className="h-screen flex items-center justify-center font-serif italic text-academic-dark">Accessing Departmental Records...</div>;

  return (
    <DashboardLayout navItems={NAV_ITEMS}>
      {/* STATS HUD */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
        <MetricTile 
          label="Total Faculty" 
          value={stats.total} 
          icon={Users} 
        />
        <MetricTile 
          label="Drafts In Progress" 
          value={stats.pending} 
          icon={ShieldAlert} 
          trend="down"
        />
        <MetricTile 
          label="Awaiting HOD Review" 
          value={stats.submitted} 
          icon={ClipboardCheck} 
          trend="up"
        />
        <MetricTile 
          label="Finalized & Forwarded" 
          value={stats.finalized} 
          icon={FileCheck} 
        />
      </div>

      {/* PERSONNEL RECORD */}
      <AppraisalForm 
        title="Faculty Personnel Record"
        subtitle="Departmental Performance Registry"
        data={filteredFaculty}
        keyExtractor={(f) => f.id}
        actionItem={
          <div className="flex items-center gap-2">
            <span className="text-[10px] uppercase font-bold text-academic-slate tracking-widest">Sort By</span>
            <select
              value={sortField}
              onChange={e => setSortField(e.target.value)}
              className="text-xs font-bold bg-white border border-academic-border text-academic-gold px-2 py-1 rounded-sm outline-none focus:border-academic-gold"
            >
              <option value="fullName">NAME (A-Z)</option>
              <option value="grandTotal">TOTAL MARKS (DESC)</option>
              <option value="s1Weighted">S1: TEACHING</option>
              <option value="s2Weighted">S2: RESEARCH</option>
              <option value="s3Weighted">S3: CO-CURRICULAR</option>
              <option value="s4Weighted">S4: UNIVERSITY</option>
              <option value="s5Weighted">S5: PROFESSIONAL</option>
            </select>
          </div>
        }
        columns={[
          {
            header: 'Faculty Member',
            accessor: (f) => (
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-sm bg-academic-dark/5 flex items-center justify-center text-academic-dark font-serif font-bold border border-academic-border">
                  {f.fullName?.charAt(0)}
                </div>
                <div>
                  <div className="font-serif font-bold text-base leading-tight">{f.fullName}</div>
                  <div className="text-[10px] font-bold text-academic-gold uppercase tracking-wider mt-1">{f.employeeId}</div>
                </div>
              </div>
            ),
            className: "w-[25%]"
          },
          {
            header: 'S1',
            accessor: (f) => <span className="font-bold text-academic-dark">{f.appraisals?.[0]?.s1Weighted || 0}</span>,
            className: "w-[7%]"
          },
          {
            header: 'S2',
            accessor: (f) => <span className="font-bold text-academic-dark">{f.appraisals?.[0]?.s2Weighted || 0}</span>,
            className: "w-[7%]"
          },
          {
            header: 'S3',
            accessor: (f) => <span className="font-bold text-academic-dark">{f.appraisals?.[0]?.s3Weighted || 0}</span>,
            className: "w-[7%]"
          },
          {
            header: 'S4',
            accessor: (f) => <span className="font-bold text-academic-dark">{f.appraisals?.[0]?.s4Weighted || 0}</span>,
            className: "w-[7%]"
          },
          {
            header: 'S5',
            accessor: (f) => <span className="font-bold text-academic-dark">{f.appraisals?.[0]?.s5Weighted || 0}</span>,
            className: "w-[7%]"
          },
          {
            header: 'TOTAL',
            accessor: (f) => (
              <div className="flex flex-col">
                <span className="font-serif font-bold text-academic-gold">{f.appraisals?.[0]?.grandTotal || 0}</span>
                {f.appraisals?.[0]?.percentage > 0 && (
                  <span className="text-[8px] opacity-70 italic">{f.appraisals?.[0]?.percentage.toFixed(1)}%</span>
                )}
              </div>
            ),
            className: "w-[10%]"
          },
          {
            header: 'Status',
            accessor: (f) => {
              const status = f.appraisals?.[0]?.status || 'NOT STARTED';
              const isSubmitted = status === 'SUBMITTED' || status === 'HOD_REVIEW';
              const isDone = ['DEAN_REVIEW', 'APPROVED', 'LOCKED'].includes(status);
              
              return (
                <span className={cn(
                  "px-3 py-1 rounded-sm text-[8px] font-bold uppercase tracking-widest border",
                  isDone ? "bg-emerald-50 text-emerald-700 border-emerald-200" :
                  isSubmitted ? "bg-academic-dark text-white border-academic-dark" :
                  "bg-academic-paper text-academic-slate border-academic-border"
                )}>
                  {status}
                </span>
              );
            },
            className: "w-[15%]"
          },
          {
            header: 'Audit Action',
            accessor: (f) => {
              const appraisalId = f.appraisals?.[0]?.id;

              return (
                <button 
                  onClick={() => navigate(`/hod/review/${appraisalId}`)}
                  disabled={!appraisalId}
                  className={cn(
                    "flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest transition-all group",
                    appraisalId ? "text-academic-dark hover:text-academic-gold" : "text-slate-200 cursor-not-allowed"
                  )}
                >
                  Verify KPIs <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
                </button>
              );
            },
            className: "text-right"
          }
        ]}
      />
    </DashboardLayout>
  );
}
