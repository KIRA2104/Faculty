import { useEffect, useState } from 'react';
import axios from 'axios';
import { DashboardLayout } from '@/components/dashboard/DashboardLayout';
import { MetricTile } from '@/components/dashboard/MetricTile';
import { AppraisalForm } from '@/components/dashboard/AppraisalForm';
import { 
  DepartmentBarChart, 
  StatusPieChart, 
  ScoreTrendLine 
} from '@/components/dashboard/ExecutiveCharts';
import { ExecutiveFilters } from '@/components/dashboard/ExecutiveFilters';
import { 
  ShieldCheck, 
  Calendar, 
  Database, 
  FileUp, 
  LayoutDashboard, 
  Activity,
  Plus,
  Users,
  Award,
  FlaskConical,
  ArrowRight
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const NAV_ITEMS = [
  { label: 'Executive Intelligence', href: '/admin/dashboard', icon: LayoutDashboard },
  { label: 'Personnel Audit', href: '/admin/faculty', icon: Users },
  { label: 'Cycle Registry', href: '/admin/cycles', icon: Calendar },
  { label: 'KPI configuration', href: '/admin/kpi-master', icon: Database },
];

interface AppraisalRecord {
  id: string;
  faculty: {
    fullName: string;
    department: {
      name: string;
    };
  };
  status: string;
  grandTotal: number;
}

export default function AdminDashboard() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [depts, setDepts] = useState<any[]>([]);
  
  const [selectedYear, setSelectedYear] = useState('all');
  const [selectedDept, setSelectedDept] = useState('all');

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const [analyticsRes, deptsRes] = await Promise.all([
          axios.get('/api/admin/analytics', {
             params: { 
               year: selectedYear === 'all' ? undefined : selectedYear,
               departmentId: selectedDept === 'all' ? undefined : selectedDept
             }
          }),
          axios.get('/api/hod/department/faculty') // Just to get list of depts/faculty for demo
        ]);
        
        setData(analyticsRes.data);
        // Extract depts if not directly provided
        if (analyticsRes.data.deptStats) {
            setDepts(analyticsRes.data.deptStats.map((d: any, i: number) => ({ id: `dept-${i}`, name: d.name })));
        }
      } catch (err) {
        console.error('Failed to fetch executive data', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [selectedYear, selectedDept]);

  const handleReset = async (appraisalId: string) => {
    if (!window.confirm("CRITICAL: Reset this appraisal to DRAFT? This action is recorded in the audit trail and will unlock the file for the faculty.")) return;
    try {
      await axios.post(`/api/admin/appraisal/${appraisalId}/reset`);
      alert("Appraisal released to DRAFT.");
      // Refresh data
      setData((prev: any) => ({
        ...prev,
        recentAppraisals: prev.recentAppraisals.map((a: any) => 
          a.id === appraisalId ? { ...a, status: 'DRAFT' } : a
        )
      }));
    } catch (e) {
      alert("Reset failed.");
    }
  };

  if (loading && !data) return <div className="h-screen flex items-center justify-center font-serif italic text-academic-dark">Consolidating University Intel...</div>;

  return (
    <DashboardLayout navItems={NAV_ITEMS}>
      {/* EXECUTIVE HEADER & FILTERS */}
      <div className="mb-10 animate-in fade-in slide-in-from-top-4 duration-700">
        <div className="flex justify-between items-end mb-6">
          <div>
            <h1 className="font-serif text-4xl font-black text-academic-dark italic">University Command Hub</h1>
            <p className="text-academic-slate text-xs font-bold uppercase tracking-[0.2em] mt-2 flex items-center gap-2">
              <ShieldCheck size={14} className="text-academic-gold" /> Centralized Appraisal Analytics Console
            </p>
          </div>
          <div className="flex gap-3">
             <Button className="bg-academic-paper hover:bg-white text-academic-dark border border-academic-border text-[9px] font-bold uppercase tracking-widest px-4 h-9">
               <Activity size={12} className="mr-2" /> Global Health Audit
             </Button>
          </div>
        </div>
        
        <ExecutiveFilters 
          years={["2023-24", "2024-25", "2025-26"]}
          departments={depts}
          selectedYear={selectedYear}
          selectedDept={selectedDept}
          onYearChange={setSelectedYear}
          onDeptChange={setSelectedDept}
        />
      </div>

      {/* METRIC HUD */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
        <MetricTile 
          label="Total Active Faculty" 
          value={data?.metrics?.totalFaculty || 0} 
          icon={Users} 
          trend="up"
        />
        <MetricTile 
          label="University Avg Score" 
          value={data?.metrics?.avgScore || 0} 
          subValue="/ 300"
          icon={Award} 
          trend="neutral"
        />
        <MetricTile 
          label="Research Intensity" 
          value={data?.metrics?.researchOutput || 0} 
          icon={FlaskConical} 
          trend="up"
        />
        <MetricTile 
          label="System Throughput" 
          value="98.2%" 
          icon={Activity} 
        />
      </div>

      {/* ANALYTICS GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-10">
        <div className="lg:col-span-2 bg-white border border-academic-border p-8 rounded-sm shadow-sm h-[400px] flex flex-col">
          <div className="flex justify-between items-center mb-8">
            <h3 className="font-serif text-xl font-bold text-academic-dark">Departmental Performance Index</h3>
            <span className="text-[10px] font-bold text-academic-slate uppercase tracking-widest bg-academic-paper px-3 py-1 border border-academic-border rounded-full">Comparative Analytics</span>
          </div>
          <div className="flex-1 min-h-0">
            <DepartmentBarChart data={data?.deptStats || []} />
          </div>
        </div>

        <div className="lg:col-span-1 bg-white border border-academic-border p-8 rounded-sm shadow-sm h-[400px] flex flex-col">
          <h3 className="font-serif text-xl font-bold text-academic-dark mb-8">Cycle Status Mix</h3>
          <div className="flex-1 min-h-0">
            <StatusPieChart data={data?.statusStats || []} />
          </div>
        </div>
      </div>

      {/* TREND SECTION */}
      <div className="bg-white border border-academic-border p-8 rounded-sm shadow-sm mb-10 h-[350px] flex flex-col">
        <div className="flex justify-between items-center mb-8">
           <h3 className="font-serif text-xl font-bold text-academic-dark">Longitudinal Score Repository</h3>
           <div className="flex gap-4">
              <div className="flex items-center gap-1.5 px-3 py-1 border border-academic-border rounded-full text-[9px] font-black text-academic-gold uppercase">
                <div className="w-1.5 h-1.5 rounded-full bg-academic-gold"></div>
                Target Threshold: 220
              </div>
           </div>
        </div>
        <div className="flex-1 min-h-0">
           <ScoreTrendLine data={data?.trendData || []} />
        </div>
      </div>

      {/* RECENT ACTIVITY & OPERATIONS */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
           <AppraisalForm 
            title="Personnel Action History"
            data={(data?.recentAppraisals as AppraisalRecord[]) || []}
            keyExtractor={(f: AppraisalRecord) => f.id}
            columns={[
              {
                header: 'Faculty Identity',
                accessor: (f: AppraisalRecord) => (
                  <div>
                    <div className="font-serif font-bold text-base">{f.faculty.fullName}</div>
                    <div className="text-[9px] font-bold text-academic-gold uppercase">{f.faculty.department.name} Department</div>
                  </div>
                ),
                className: "w-1/2"
              },
              {
                header: 'Audit Status',
                accessor: (f: AppraisalRecord) => (
                  <span className={cn(
                    "px-3 py-1 rounded-full text-[9px] font-bold uppercase tracking-widest border",
                    f.status === 'LOCKED' ? "bg-emerald-50 text-emerald-700 border-emerald-200" :
                    f.status === 'DRAFT' ? "bg-academic-paper text-academic-slate border-academic-border" :
                    "bg-academic-dark text-white border-academic-dark"
                  )}>
                    {f.status}
                  </span>
                )
              },
              {
                header: 'Audit Action',
                accessor: (f: AppraisalRecord) => (
                  <div className="flex justify-end gap-3 text-right">
                    {f.status !== 'DRAFT' && (
                       <Button 
                         variant="ghost" 
                         onClick={() => handleReset(f.id)}
                         className="text-[9px] font-bold uppercase tracking-widest text-red-600 hover:text-red-700 hover:bg-red-50 h-auto p-0"
                       >
                         Reset
                       </Button>
                    )}
                    <button className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.1em] text-academic-dark hover:text-academic-gold transition-colors">
                      View <ArrowRight size={12} />
                    </button>
                  </div>
                ),
                className: "text-right"
              }
            ]}
           />
        </div>

        <div className="lg:col-span-1 space-y-8">
           <div className="bg-academic-dark text-white p-8 rounded-sm shadow-xl relative overflow-hidden">
              <div className="relative z-10">
                <h3 className="font-serif text-2xl font-bold italic mb-6">Cycle Operations</h3>
                <p className="text-academic-paper/60 text-xs mb-8 leading-relaxed italic">System command for initializing academic cycles and bulk registry updates.</p>
                <div className="space-y-3">
                  <Button className="w-full bg-academic-gold hover:bg-white text-white hover:text-academic-dark font-bold uppercase tracking-widest text-[10px] py-6 shadow-lg transition-all">
                    <Plus size={16} className="mr-2" /> New Cycle Registry
                  </Button>
                  <Button className="w-full bg-transparent border border-academic-paper/30 hover:bg-academic-paper/10 text-white font-bold uppercase tracking-widest text-[10px] py-6 transition-all">
                    <FileUp size={16} className="mr-2" /> Import Faculty CSV
                  </Button>
                </div>
              </div>
              <div className="absolute top-0 right-0 w-32 h-32 bg-academic-gold/10 rounded-full -mr-16 -mt-16 blur-2xl"></div>
           </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
