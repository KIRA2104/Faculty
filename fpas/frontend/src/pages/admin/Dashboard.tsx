import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { DashboardLayout } from '@/components/dashboard/DashboardLayout';
import { MetricTile } from '@/components/dashboard/MetricTile';
import { 
  DepartmentBarChart, 
  StatusPieChart
} from '@/components/dashboard/ExecutiveCharts';
import { ExecutiveFilters } from '@/components/dashboard/ExecutiveFilters';
import { 
  CheckCircle2,
  BarChart3,
  Settings2,
  FileUp,
  Clock,
  ShieldCheck,
  Calendar,
  Database,
  ArrowRight,
  ClipboardList,
  Activity,
  Plus,
  Users,
  TrendingUp,
  LayoutDashboard,
  Trophy,
  AlertCircle
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { ADMIN_NAV_ITEMS } from '@/constants/navigation';
import { CreateCycleModal } from '@/components/dashboard/CreateCycleModal';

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

type DashboardTab = 'operational' | 'approval' | 'analytics' | 'admin';

export default function Dashboard() {
  const [activeTab, setActiveTab] = useState<DashboardTab>('operational');
  const [data, setData] = useState<any>(null);
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [depts, setDepts] = useState<any[]>([]);
  const [schools, setSchools] = useState<any[]>([]);
  const [selectedYear, setSelectedYear] = useState('all');
  const [selectedSchool, setSelectedSchool] = useState('all');
  const [selectedDept, setSelectedDept] = useState('all');
  const [isCycleModalOpen, setIsCycleModalOpen] = useState(false);

  const fetchData = async () => {
    try {
      setLoading(true);
      const response = await axios.get('/api/admin/analytics', {
        params: { 
          year: selectedYear === 'all' ? undefined : selectedYear,
          schoolId: selectedSchool === 'all' ? undefined : selectedSchool,
          departmentId: selectedDept === 'all' ? undefined : selectedDept
        }
      });
      setData(response.data);
    } catch (error) {
      console.error('Failed to fetch analytics', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [selectedYear, selectedSchool, selectedDept]);

  useEffect(() => {
    const fetchFilterData = async () => {
      try {
        const [deptsRes, schoolsRes] = await Promise.all([
          axios.get('/api/admin/departments'),
          axios.get('/api/admin/schools')
        ]);
        setDepts(deptsRes.data);
        setSchools(schoolsRes.data);
      } catch (error) {
        console.error('Error fetching filter data:', error);
      }
    };
    fetchFilterData();
  }, []);

  if (loading && !data) {
    return (
      <DashboardLayout navItems={ADMIN_NAV_ITEMS}>
        <div className="flex items-center justify-center h-[60vh]">
          <div className="flex flex-col items-center gap-4">
            <div className="w-12 h-12 border-4 border-academic-gold border-t-transparent rounded-full animate-spin"></div>
            <p className="text-[11px] font-black uppercase tracking-widest text-academic-dark">Accessing Command Data...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  const TabButton = ({ id, label, icon: Icon }: { id: DashboardTab, label: string, icon: any }) => (
    <button
      onClick={() => setActiveTab(id)}
      className={cn(
        "flex items-center gap-3 px-8 py-4 text-[10px] font-black uppercase tracking-[0.2em] transition-all relative border-b-2",
        activeTab === id 
          ? "border-academic-gold text-academic-dark bg-academic-paper/50" 
          : "border-transparent text-academic-slate hover:text-academic-dark hover:bg-academic-paper/30"
      )}
    >
      <Icon size={16} className={activeTab === id ? "text-academic-gold" : "text-academic-slate/40"} />
      {label}
      {activeTab === id && (
        <span className="absolute -top-1 -right-1 w-2 h-2 bg-academic-gold rounded-full animate-pulse" />
      )}
    </button>
  );

  return (
    <DashboardLayout navItems={ADMIN_NAV_ITEMS}>
      <div className="space-y-10 animate-in fade-in duration-700">
        
        {/* HEADER SECTION */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <div className="text-[11px] font-black text-academic-dark uppercase tracking-[0.25em] mb-1">MIT-ADT Institutional Status</div>
            <h1 className="text-4xl font-serif text-academic-dark italic">MIT-ADT Command Center</h1>
          </div>
          <div className="flex items-center gap-4">
             <div className="px-5 py-3 bg-academic-paper border border-academic-border rounded-sm">
                <div className="text-[9px] font-black text-academic-slate/60 uppercase tracking-widest mb-1">Active Cycle</div>
                <div className="text-sm font-black text-academic-dark uppercase tracking-tight">{data?.metrics?.activeCycleName || 'N/A'}</div>
             </div>
             <Button 
               onClick={() => setIsCycleModalOpen(true)}
               className="bg-academic-dark hover:bg-black text-white text-[10px] font-black uppercase tracking-widest px-6 h-12 rounded-sm shadow-xl transition-all active:scale-95"
             >
                <Plus size={14} className="mr-2" /> New Cycle
             </Button>
          </div>
        </div>

        {/* ENTERPRISE TABS */}
        <div className="bg-white border border-academic-border rounded-sm shadow-sm overflow-hidden">
          <div className="flex border-b border-academic-border bg-academic-paper/30">
            <TabButton id="operational" label="Operational" icon={Activity} />
            <TabButton id="approval" label="Approval Queue" icon={CheckCircle2} />
            <TabButton id="analytics" label="Intelligence" icon={BarChart3} />
            <TabButton id="admin" label="Administration" icon={Settings2} />
          </div>
          
          <div className="p-8 bg-white min-h-[600px]">
            {activeTab === 'operational' && (
              <div className="space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-500">
                {/* FILTERS */}
                <ExecutiveFilters 
                  years={['2023-24', '2024-25', '2025-26']} 
                  schools={schools}
                  departments={depts}
                  selectedYear={selectedYear}
                  selectedSchool={selectedSchool}
                  selectedDept={selectedDept}
                  onYearChange={setSelectedYear}
                  onSchoolChange={(val) => {
                    setSelectedSchool(val);
                    setSelectedDept('all');
                  }}
                  onDeptChange={setSelectedDept}
                />

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  <MetricTile
                    label="System Users"
                    value={data?.metrics?.totalFaculty || 0}
                    subValue="+4 New This Week"
                    trend="up"
                    icon={Users}
                    trendData={[100, 105, 108, 110, 115, 118, 122]}
                  />
                  <MetricTile
                    label="Submission Rate"
                    value={`${Math.round(((data?.metrics?.totalSubmissions || 0) / (data?.metrics?.totalFaculty || 1)) * 100)}%`}
                    subValue={`${data?.metrics?.totalSubmissions || 0} Total Forms`}
                    trend="up"
                    icon={ClipboardList}
                    trendData={[45, 50, 52, 60, 68, 72, 75]}
                  />
                  <MetricTile
                    label="Average Score"
                    value={data?.metrics?.avgScore || 0}
                    subValue="Institutional Avg"
                    trend="up"
                    icon={TrendingUp}
                    trendData={[180, 195, 210, 205, 215, 220, 225]}
                  />
                  <MetricTile
                    label="Verified Logs"
                    value={data?.auditLogs?.length || 0}
                    subValue="Recent System Actions"
                    trend="neutral"
                    icon={Activity}
                    trendData={[10, 25, 40, 15, 30, 20, 12]}
                  />
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
                  <div className="lg:col-span-2">
                    <div className="bg-white border border-academic-border rounded-sm p-8 h-full">
                      <div className="flex items-center justify-between mb-8">
                        <div>
                          <h3 className="text-sm font-black text-academic-dark uppercase tracking-widest">Departmental Submission Progress</h3>
                          <p className="text-[11px] text-academic-slate font-medium mt-1">Real-time status across academic schools</p>
                        </div>
                        <TrendingUp size={20} className="text-academic-gold" />
                      </div>
                      <div className="h-[400px]">
                        <DepartmentBarChart 
                          data={data?.deptStats || []} 
                          label="Submission Rate (%)"
                          valueKey="submissionRate"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="bg-academic-dark text-white rounded-sm p-8 flex flex-col">
                    <div className="flex items-center justify-between mb-8 border-b border-white/10 pb-6">
                      <div>
                        <h3 className="text-sm font-black uppercase tracking-[0.2em] text-academic-gold">Appraisal Feed</h3>
                        <p className="text-[9px] text-white/40 uppercase font-bold tracking-widest mt-1">Recent Faculty Submissions</p>
                      </div>
                      <Activity size={18} className="text-white/40" />
                    </div>
                    <div className="flex-1 space-y-4">
                      {data?.recentAppraisals?.slice(0, 5).map((app: any, i: number) => (
                        <div key={i} className="flex items-center gap-4 p-3 bg-white/5 rounded-sm border border-white/5 hover:border-white/20 transition-all">
                          <div className="w-8 h-8 rounded-full bg-academic-gold/20 flex items-center justify-center text-academic-gold font-black text-[10px]">
                            {app.faculty.fullName.charAt(0)}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="text-[10px] font-black text-white truncate uppercase">{app.faculty.fullName}</div>
                            <div className="text-[9px] text-white/40 uppercase font-bold tracking-tighter">Score: {app.grandTotal?.toFixed(1) || '0.0'}</div>
                          </div>
                          <div className="text-[8px] font-black text-academic-gold border border-academic-gold/20 px-2 py-0.5 rounded-full">
                            {app.status}
                          </div>
                        </div>
                      ))}
                    </div>
                    <button 
                      onClick={() => setActiveTab('approval')}
                      className="mt-8 w-full bg-white/5 hover:bg-white/10 text-white border border-white/10 text-[10px] font-black uppercase tracking-widest h-12 rounded-sm transition-all flex items-center justify-center gap-2"
                    >
                      Open Approval Queue
                    </button>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'approval' && (
              <div className="space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-500">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="bg-academic-paper border border-academic-border p-6 rounded-sm">
                    <div className="flex items-center gap-3 mb-4">
                      <Clock size={18} className="text-amber-500" />
                      <h4 className="text-[10px] font-black uppercase tracking-widest text-academic-dark">Pending HOD</h4>
                    </div>
                    <div className="text-3xl font-serif text-academic-dark">
                      {data?.statusStats?.find((s: any) => s.status === 'HOD_REVIEW')?.count || 0}
                    </div>
                    <div className="text-[10px] text-academic-slate mt-2 italic">Awaiting departmental verification</div>
                  </div>
                  <div className="bg-academic-paper border border-academic-border p-6 rounded-sm">
                    <div className="flex items-center gap-3 mb-4">
                      <ShieldCheck size={18} className="text-blue-500" />
                      <h4 className="text-[10px] font-black uppercase tracking-widest text-academic-dark">Pending Dean</h4>
                    </div>
                    <div className="text-3xl font-serif text-academic-dark">
                      {data?.statusStats?.find((s: any) => s.status === 'DEAN_REVIEW')?.count || 0}
                    </div>
                    <div className="text-[10px] text-academic-slate mt-2 italic">In academic review pipeline</div>
                  </div>
                  <div className="bg-academic-paper border border-academic-border p-6 rounded-sm">
                    <div className="flex items-center gap-3 mb-4">
                      <CheckCircle2 size={18} className="text-emerald-500" />
                      <h4 className="text-[10px] font-black uppercase tracking-widest text-academic-dark">Finalized</h4>
                    </div>
                    <div className="text-3xl font-serif text-academic-dark">
                      {data?.statusStats?.find((s: any) => s.status === 'APPROVED')?.count || 0}
                    </div>
                    <div className="text-[10px] text-academic-slate mt-2 italic">Institutional audit ready</div>
                  </div>
                </div>

                <div className="bg-white border border-academic-border rounded-sm overflow-hidden">
                  <div className="p-6 border-b border-academic-border flex items-center justify-between bg-academic-paper/20">
                    <h3 className="text-[11px] font-black uppercase tracking-widest text-academic-dark">Critical Review Queue</h3>
                    <Button variant="ghost" className="text-[10px] font-black uppercase tracking-widest text-academic-gold h-auto p-0">View All Queue</Button>
                  </div>
                  <div className="divide-y divide-academic-border">
                    {data?.recentAppraisals?.slice(0, 6).map((appraisal: AppraisalRecord) => (
                      <div key={appraisal.id} className="p-6 hover:bg-academic-paper/30 transition-colors flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div className="w-10 h-10 rounded-full bg-academic-dark text-white flex items-center justify-center font-black text-xs">
                            {appraisal.faculty.fullName.charAt(0)}
                          </div>
                          <div>
                            <div className="text-sm font-black text-academic-dark uppercase tracking-tight">{appraisal.faculty.fullName}</div>
                            <div className="text-[10px] text-academic-slate font-medium">{appraisal.faculty.department.name}</div>
                          </div>
                        </div>
                        <div className="flex items-center gap-8">
                          <div className="text-right">
                             <div className="text-[9px] font-black text-academic-slate uppercase tracking-widest mb-1">Score</div>
                             <div className="text-sm font-black text-academic-dark">{appraisal.grandTotal?.toFixed(1) || '0.0'}</div>
                          </div>
                          <div className={cn(
                            "px-4 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest border",
                            appraisal.status === 'SUBMITTED' ? "bg-amber-50 text-amber-600 border-amber-200" :
                            appraisal.status === 'HOD_REVIEW' ? "bg-blue-50 text-blue-600 border-blue-200" :
                            "bg-emerald-50 text-emerald-600 border-emerald-200"
                          )}>
                            {appraisal.status.replace('_', ' ')}
                          </div>
                          <Button size="icon" variant="ghost" className="text-academic-gold hover:bg-academic-paper">
                            <ArrowRight size={18} />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'analytics' && (
              <div className="space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-500">
                <div className="bg-academic-dark p-12 text-white rounded-sm relative overflow-hidden">
                   <div className="relative z-10">
                      <div className="text-[10px] font-black uppercase tracking-[0.3em] opacity-60 mb-4">Intelligence Briefing</div>
                      <h2 className="text-4xl font-serif italic mb-6">Institutional Performance Insight</h2>
                      <p className="text-sm text-white/70 max-w-2xl leading-relaxed font-light">
                        The current appraisal cycle is trending towards a 14% increase in academic research output. 
                        Engineering and Sciences show high alignment with institutional KPIs, while interdisciplinary 
                        modules are seeing rapid adoption across the 2024-25 timeframe.
                      </p>
                   </div>
                   <Activity className="absolute -bottom-20 -right-20 text-white/5" size={400} />
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
                  <div className="bg-white border border-academic-border rounded-sm p-8">
                    <div className="flex items-center justify-between mb-8">
                      <h3 className="text-sm font-black text-academic-dark uppercase tracking-widest flex items-center gap-3">
                        <Trophy size={18} className="text-academic-gold" />
                        Top Performing Faculty
                      </h3>
                    </div>
                    <div className="space-y-6">
                      {data?.recentAppraisals?.sort((a: any, b: any) => b.grandTotal - a.grandTotal).slice(0, 5).map((app: any, i: number) => (
                        <div key={app.id} className="flex items-center justify-between p-4 bg-academic-paper/40 rounded-sm border border-academic-border/50">
                          <div className="flex items-center gap-4">
                            <span className="text-lg font-serif italic text-academic-gold">#{i+1}</span>
                            <div>
                              <div className="text-[11px] font-black text-academic-dark uppercase tracking-tight">{app.faculty.fullName}</div>
                              <div className="text-[9px] text-academic-slate uppercase">{app.faculty.department.name}</div>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="text-lg font-black text-academic-dark">{app.grandTotal?.toFixed(1) || '0.0'}</div>
                            <div className="text-[8px] font-black text-emerald-600 uppercase">Excellent</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="bg-white border border-academic-border rounded-sm p-8">
                    <h3 className="text-sm font-black text-academic-dark uppercase tracking-widest mb-8">Appraisal Distribution</h3>
                    <div className="h-[350px] flex items-center justify-center">
                      <StatusPieChart data={data?.statusStats || []} />
                    </div>
                    <div className="grid grid-cols-2 gap-4 mt-8">
                       <div className="p-4 bg-academic-paper border border-academic-border text-center">
                          <div className="text-[9px] font-black text-academic-slate uppercase tracking-widest mb-1">Avg Score</div>
                          <div className="text-2xl font-serif text-academic-dark italic">{data?.metrics?.avgScore || 0}</div>
                       </div>
                       <div className="p-4 bg-academic-paper border border-academic-border text-center">
                          <div className="text-[9px] font-black text-academic-slate uppercase tracking-widest mb-1">Total Verified</div>
                          <div className="text-2xl font-serif text-academic-dark italic">{data?.metrics?.completedAppraisals || 0}</div>
                       </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'admin' && (
              <div className="space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-500">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  <div className="p-6 bg-emerald-50 border border-emerald-100 rounded-sm">
                    <div className="flex items-center gap-3 mb-4">
                      <ShieldCheck size={18} className="text-emerald-500" />
                      <h4 className="text-[10px] font-black uppercase tracking-widest text-emerald-700">System Integrity</h4>
                    </div>
                    <div className="text-lg font-black text-emerald-800">OPERATIONAL</div>
                    <div className="text-[10px] text-emerald-600 mt-1 uppercase font-bold">API Latency: 42ms</div>
                  </div>
                  <div className="p-6 bg-amber-50 border border-amber-100 rounded-sm">
                    <div className="flex items-center gap-3 mb-4">
                      <AlertCircle size={18} className="text-amber-500" />
                      <h4 className="text-[10px] font-black uppercase tracking-widest text-amber-700">Audit Status</h4>
                    </div>
                    <div className="text-lg font-black text-amber-800">REQUIRED</div>
                    <div className="text-[10px] text-amber-600 mt-1 uppercase font-bold">14 Records Pending</div>
                  </div>
                  <div className="p-6 bg-purple-50 border border-purple-100 rounded-sm">
                    <div className="flex items-center gap-3 mb-4">
                      <LayoutDashboard size={18} className="text-purple-500" />
                      <h4 className="text-[10px] font-black uppercase tracking-widest text-purple-700">Module Access</h4>
                    </div>
                    <div className="text-lg font-black text-purple-800">UNRESTRICTED</div>
                    <div className="text-[10px] text-purple-600 mt-1 uppercase font-bold">Admin Tier Access</div>
                  </div>
                </div>

                <div className="bg-academic-paper/50 border border-academic-border p-10 rounded-sm">
                  <h3 className="text-sm font-black text-academic-dark uppercase tracking-[0.2em] mb-10 text-center">Command Shortcuts</h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    {[
                      { icon: Users, label: "Personnel Registry", href: "/admin/faculty", desc: "Manage faculty records and access" },
                      { icon: Calendar, label: "Cycle Governance", href: "/admin/cycles", desc: "Configure appraisal timelines" },
                      { icon: Database, label: "KPI Logic Master", href: "/admin/kpi-master", desc: "Tune scoring parameters" },
                    ].map((link, i) => (
                      <a 
                        key={i} 
                        href={link.href}
                        className="flex flex-col items-center gap-6 p-10 bg-white border border-academic-border hover:border-academic-gold hover:shadow-2xl transition-all group relative overflow-hidden"
                      >
                        <div className="absolute top-0 left-0 w-1 h-full bg-academic-gold scale-y-0 group-hover:scale-y-100 transition-transform origin-top duration-500"></div>
                        <div className="p-5 bg-academic-paper rounded-full group-hover:bg-academic-gold/10 transition-colors">
                          <link.icon size={32} className="text-academic-dark group-hover:text-academic-gold transition-colors" />
                        </div>
                        <div className="text-center">
                          <span className="block text-xs font-black uppercase tracking-[0.2em] text-academic-dark mb-2">{link.label}</span>
                          <span className="block text-[9px] font-bold uppercase tracking-widest text-academic-slate/60">{link.desc}</span>
                        </div>
                      </a>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        <CreateCycleModal 
          isOpen={isCycleModalOpen} 
          onClose={() => setIsCycleModalOpen(false)}
          onSuccess={fetchData}
        />
      </div>
    </DashboardLayout>
  );
}
