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
  Shield,
  Search,
  BarChart3, 
  Settings,
  ArrowRight
} from 'lucide-react';
import { cn } from '@/lib/utils';

const NAV_ITEMS = [
  { label: 'Department Intelligence', href: '/hod/dashboard', icon: Shield },
  { label: 'Analytical Reports', href: '/hod/analytics', icon: BarChart3 },
  { label: 'Metric Parameters', href: '/hod/settings', icon: Settings },
];

export default function HodDashboard() {
  const [facultyList, setFacultyList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [sortField, setSortField] = useState<string>('fullName');
  const [search, setSearch] = useState('');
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
    const q = search.trim().toLowerCase();
    let result = facultyList.filter(f => 
      (f.fullName || '').toLowerCase().includes(q) || 
      (f.employeeId || '').toLowerCase().includes(q)
    );
    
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
  }, [facultyList, sortField, search]);

  const stats = {
    total: facultyList.length,
    pending: facultyList.filter(f => f.appraisals?.[0]?.status === 'DRAFT').length,
    submitted: facultyList.filter(f => f.appraisals?.[0]?.status === 'SUBMITTED' || f.appraisals?.[0]?.status === 'HOD_REVIEW').length,
    finalized: facultyList.filter(f => ['DEAN_REVIEW', 'APPROVED', 'LOCKED'].includes(f.appraisals?.[0]?.status)).length,
  };

  if (loading) return (
    <div className="h-screen flex flex-col items-center justify-center bg-academic-paper">
      <div className="w-12 h-12 border-4 border-academic-gold/20 border-t-academic-gold rounded-full animate-spin mb-4"></div>
      <p className="font-sans font-black text-academic-dark uppercase tracking-widest text-[10px]">Accessing Departmental Records...</p>
    </div>
  );

  return (
    <DashboardLayout navItems={NAV_ITEMS}>
      {/* HEADER SECTION */}
      <div className="mb-10 animate-in fade-in slide-in-from-left-4 duration-700 relative">
        {/* Watermark removed */}
        <h1 className="font-sans text-4xl font-black text-academic-dark uppercase tracking-tighter leading-none">
          MIT-ADT Department <span className="text-academic-gold">Command Hub</span>
        </h1>
        <p className="text-academic-slate/60 text-[10px] font-bold uppercase tracking-[0.25em] mt-3 flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-academic-gold"></span> Academic Performance Ledger & Verification Console
        </p>
      </div>

      {/* STATS HUD */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
        <MetricTile 
          label="Department Faculty" 
          value={stats.total} 
          icon={Users} 
        />
        <MetricTile 
          label="Ledgers In Draft" 
          value={stats.pending} 
          icon={ShieldAlert} 
          trend="down"
        />
        <MetricTile 
          label="Verification Queue" 
          value={stats.submitted} 
          icon={ClipboardCheck} 
          trend="up"
        />
        <MetricTile 
          label="Audit Completed" 
          value={stats.finalized} 
          icon={FileCheck} 
        />
      </div>

      {/* SEARCH & FILTERS BAR */}
      <div className="bg-white border border-academic-border p-5 mb-8 flex flex-col md:flex-row items-center gap-6 shadow-sm">
        <div className="flex-1 relative w-full group">
          <Search size={14} className="absolute left-6 top-1/2 -translate-y-1/2 text-academic-slate/40 group-focus-within:text-academic-gold transition-colors" />
          <input 
            type="text" 
            placeholder="SEARCH BY NAME OR EMPLOYEE ID..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-14 pr-6 py-3.5 bg-academic-paper/50 border-2 border-academic-border focus:border-academic-gold focus:outline-none text-[11px] font-black text-academic-dark transition-all uppercase tracking-widest group-hover:border-academic-slate/30"
          />
          <div className="absolute right-6 top-1/2 -translate-y-1/2 w-2 h-2 bg-academic-gold rounded-full shadow-[0_0_8px_rgba(243,112,33,0.4)]"></div>
        </div>
        
        <div className="flex items-center gap-4 w-full md:w-auto border-t md:border-t-0 md:border-l border-academic-border pt-4 md:pt-0 md:pl-6">
          <span className="text-[10px] uppercase font-black text-academic-slate/60 tracking-[0.2em] whitespace-nowrap">Sort Registry</span>
          <select
            value={sortField}
            onChange={e => setSortField(e.target.value)}
            className="w-full md:w-auto text-[11px] font-black bg-white border-2 border-academic-border text-academic-dark px-4 py-3 outline-none focus:border-academic-gold uppercase tracking-widest transition-all cursor-pointer"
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
      </div>
      {/* PERSONNEL RECORD */}
      <AppraisalForm 
        title="Faculty Personnel Record"
        subtitle="Departmental Performance Registry"
        data={filteredFaculty}
        keyExtractor={(f) => f.id}
        columns={[
          {
            header: 'Faculty Member',
            accessor: (f) => (
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-sm bg-mit-gradient flex items-center justify-center text-white font-sans font-black border border-white/10 shadow-md uppercase">
                  {f.fullName?.charAt(0)}
                </div>
                <div>
                  <div className="font-sans font-black text-base leading-tight text-academic-dark uppercase tracking-tight">{f.fullName}</div>
                  <div className="text-[10px] font-bold text-academic-gold uppercase tracking-[0.2em] mt-1">{f.employeeId}</div>
                </div>
              </div>
            ),
            className: "w-[25%]"
          },
          {
            header: 'S1',
            accessor: (f) => <span className="font-black text-academic-dark">{f.appraisals?.[0]?.s1Weighted || 0}</span>,
            className: "w-[7%]"
          },
          {
            header: 'S2',
            accessor: (f) => <span className="font-black text-academic-dark">{f.appraisals?.[0]?.s2Weighted || 0}</span>,
            className: "w-[7%]"
          },
          {
            header: 'S3',
            accessor: (f) => <span className="font-black text-academic-dark">{f.appraisals?.[0]?.s3Weighted || 0}</span>,
            className: "w-[7%]"
          },
          {
            header: 'S4',
            accessor: (f) => <span className="font-black text-academic-dark">{f.appraisals?.[0]?.s4Weighted || 0}</span>,
            className: "w-[7%]"
          },
          {
            header: 'S5',
            accessor: (f) => <span className="font-black text-academic-dark">{f.appraisals?.[0]?.s5Weighted || 0}</span>,
            className: "w-[7%]"
          },
          {
            header: 'TOTAL',
            accessor: (f) => (
              <div className="flex flex-col">
                <span className="font-sans font-black text-academic-gold text-lg">{f.appraisals?.[0]?.grandTotal || 0}</span>
                {f.appraisals?.[0]?.percentage > 0 && (
                  <span className="text-[8px] font-bold opacity-70 italic">{f.appraisals?.[0]?.percentage.toFixed(1)}%</span>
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
                  "px-3 py-1 rounded-sm text-[8px] font-black uppercase tracking-widest border",
                  isDone ? "bg-emerald-50 text-emerald-700 border-emerald-200" :
                  isSubmitted ? "bg-mit-gradient text-white border-transparent shadow-sm" :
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
                    "flex items-center gap-2 text-[10px] font-black uppercase tracking-widest transition-all group",
                    appraisalId ? "text-academic-dark hover:text-academic-gold" : "text-slate-200 cursor-not-allowed"
                  )}
                >
                  Verify Ledger <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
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
