import { useEffect, useState, useMemo } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { DashboardLayout } from '@/components/dashboard/DashboardLayout';
import { AppraisalForm } from '@/components/dashboard/AppraisalForm';
import {
  Users,
  Lock,
  FileCheck,
  LayoutDashboard,
  Activity,
  AlertCircle,
  BarChart3
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
// Intelligence charts removed from compact header


const NAV_ITEMS = [
  { label: 'Faculty Registry', href: '/dean/dashboard', icon: LayoutDashboard },
  { label: 'Audit Trail', href: '/dean/audit', icon: Activity },
  { label: 'Finalized Marks', href: '/dean/marks', icon: FileCheck },
];

export default function DeanDashboard() {
  const navigate = useNavigate();
  const [facultyList, setFacultyList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [designationFilter, setDesignationFilter] = useState<string>('ALL');
  const [sortField, setSortField] = useState<string>('fullName');
  const [selectedFaculty, setSelectedFaculty] = useState<any | null>(null);

  useEffect(() => {
    const fetchSchools = async () => {
      try {
        setLoading(true);
        const res = await axios.get('/api/dean/school/appraisals');
        setFacultyList(res.data.faculty || []);
      } catch (err) {
        console.error('Failed to fetch school appraisals', err);
      } finally {
        setLoading(false);
      }
    };
    fetchSchools();
  }, []);

  const approveAndLock = async (appraisalId: string) => {
    if (!window.confirm("Approve & Lock? This will trigger the AI Report Generator.")) return;
    try {
      await axios.post(`/api/dean/appraisal/${appraisalId}/approve`);
      alert("Appraisal final lock and AI Report initialized.");
      setFacultyList(prev => prev.map(f => {
        if (f.appraisals?.[0]?.id === appraisalId) {
          return { ...f, appraisals: [{ ...f.appraisals[0], status: 'LOCKED' }] };
        }
        return f;
      }));
    } catch (e) {
      alert("Action failed format validation.");
    }
  };


  const [reminding, setReminding] = useState(false);

  const handleRemindHods = async () => {
    try {
      setReminding(true);
      const res = await axios.post('/api/dean/remind-hods');
      alert(res.data.message);
    } catch (error) {
      alert('Failed to send reminders.');
    } finally {
      setReminding(false);
    }
  };

  const metrics = useMemo(() => {
    let pending = 0;
    let locked = 0;
    let actionable = 0;
    let awaitingHod = 0;

    facultyList.forEach(f => {
      const app = f.appraisals?.[0];
      const status = app?.status;
      
      if (status === 'DEAN_REVIEW') actionable++;
      else if (['LOCKED', 'DEAN_APPROVED', 'APPROVED'].includes(status)) locked++;
      else if (status === 'HOD_REVIEW' || status === 'SUBMITTED') awaitingHod++;
      else if (status) pending++;
    });

    return { 
      total: facultyList.length, 
      pending, 
      locked, 
      actionable, 
      awaitingHod,
    };
  }, [facultyList]);

  const filteredFaculty = useMemo(() => {
    let result = [...facultyList];
    
    // Apply designation filter
    if (designationFilter !== 'ALL') {
      result = result.filter(f => f.designation === designationFilter);
    }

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
  }, [facultyList, designationFilter, sortField]);

  if (loading) return <div className="h-screen flex items-center justify-center font-serif italic text-academic-dark">Accessing School Intelligence Hub...</div>;

  return (
    <DashboardLayout navItems={NAV_ITEMS}>
      {/* COMPACT METRIC BAR */}
      <div className="flex flex-wrap items-center gap-4 mb-8 bg-white border border-academic-border p-4 rounded-sm shadow-sm">
        <div className="flex items-center gap-3 pr-6 border-r border-academic-border">
          <div className="p-2 bg-academic-dark/5 rounded-sm">
            <Users className="w-5 h-5 text-academic-dark" />
          </div>
          <div>
            <div className="text-[10px] uppercase font-bold text-academic-slate tracking-widest">Total Registry</div>
            <div className="text-xl font-serif font-bold text-academic-dark">{metrics.total}</div>
          </div>
        </div>

        <div className="flex items-center gap-3 px-6 border-r border-academic-border">
          <div className="p-2 bg-amber-50 rounded-sm">
            <AlertCircle className="w-5 h-5 text-academic-gold" />
          </div>
          <div>
            <div className="text-[10px] uppercase font-bold text-academic-slate tracking-widest">Audit Required</div>
            <div className="text-xl font-serif font-bold text-academic-dark">{metrics.actionable}</div>
          </div>
        </div>

        <div className="flex items-center gap-3 px-6 border-r border-academic-border">
          <div className="p-2 bg-emerald-50 rounded-sm">
            <Lock className="w-5 h-5 text-emerald-600" />
          </div>
          <div>
            <div className="text-[10px] uppercase font-bold text-academic-slate tracking-widest">Finalized</div>
            <div className="text-xl font-serif font-bold text-academic-dark">{metrics.locked}</div>
          </div>
        </div>

        <div className="flex items-center gap-3 px-6 border-r border-academic-border">
          <div className="p-2 bg-indigo-50 rounded-sm">
            <Users className="w-5 h-5 text-indigo-600" />
          </div>
          <div>
            <div className="text-[10px] uppercase font-bold text-academic-slate tracking-widest">Awaiting HOD</div>
            <div className="text-xl font-serif font-bold text-academic-dark">{metrics.awaitingHod}</div>
          </div>
        </div>

        <div className="flex items-center gap-3 px-6">
          <div className="p-2 bg-blue-50 rounded-sm">
            <BarChart3 className="w-5 h-5 text-blue-600" />
          </div>
          <div>
            <div className="text-[10px] uppercase font-bold text-academic-slate tracking-widest">Compliance</div>
            <div className="text-xl font-serif font-bold text-academic-dark">
              {metrics.total ? `${Math.round((metrics.locked / metrics.total) * 100)}%` : "0%"}
            </div>
          </div>
        </div>

        <div className="ml-auto flex items-center gap-4 pl-8 border-l border-academic-border">
           <div className="text-right">
              <div className="text-[9px] uppercase font-bold text-academic-slate tracking-widest mb-1 opacity-60">Action Center</div>
              <Button 
                variant="outline" 
                size="sm"
                className="h-8 border-academic-gold/50 text-academic-gold hover:bg-academic-gold hover:text-white font-bold text-[10px] uppercase tracking-widest rounded-sm"
                onClick={handleRemindHods}
                disabled={reminding}
              >
                <Activity size={14} className={cn("mr-2", reminding && "animate-spin")} />
                {reminding ? "Sending..." : "Remind HODs"}
              </Button>
           </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 items-start">
        {/* Faculty Registry */}
        <div className="xl:col-span-12">
          <AppraisalForm
            title="Faculty Appraisal Registry"
            onRowClick={(f) => setSelectedFaculty(f)}
            subtitle="Official School Register for Performance Audits"
            className={cn(selectedFaculty && "border-academic-gold/50 shadow-md")}
            actionItem={
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] uppercase font-bold text-academic-slate tracking-widest">Filter Role</span>
                  <select
                    value={designationFilter}
                    onChange={e => setDesignationFilter(e.target.value)}
                    className="text-xs bg-white border border-academic-border text-academic-dark px-2 py-1 rounded-sm outline-none focus:border-academic-gold"
                  >
                    <option value="ALL">All Roles</option>
                    <option value="Professor">Professor</option>
                    <option value="AssociateProfessor">Associate Professor</option>
                    <option value="AssistantProfessor">Assistant Professor</option>
                  </select>
                </div>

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
                    <option value="s5Weighted">S5: PROF QUALITY</option>
                  </select>
                </div>
              </div>
            }
            data={filteredFaculty}
            keyExtractor={(f) => f.id}
            columns={[
              {
                header: 'Faculty Member',
                accessor: (f) => (
                  <div className="flex items-center gap-3">
                    <div className={cn(
                      "w-8 h-8 rounded-sm text-xs font-serif font-bold border flex items-center justify-center transition-colors",
                      selectedFaculty?.id === f.id 
                        ? "bg-academic-gold text-white border-academic-gold" 
                        : "bg-academic-paper text-academic-dark border-academic-border"
                    )}>
                      {f.fullName?.charAt(0)}
                    </div>
                    <div>
                      <div className="font-serif font-bold text-sm leading-tight text-academic-dark">{f.fullName}</div>
                      <div className="text-[9px] font-bold text-academic-slate uppercase tracking-tighter mt-0.5">{f.employeeId}</div>
                    </div>
                  </div>
                ),
                className: "w-[20%]"
              },
              {
               header: 'S1',
               accessor: (f) => <span className="font-bold text-academic-dark">{f.appraisals?.[0]?.s1Weighted || 0}</span>,
               className: "w-[8%]"
              },
              {
               header: 'S2',
               accessor: (f) => <span className="font-bold text-academic-dark">{f.appraisals?.[0]?.s2Weighted || 0}</span>,
               className: "w-[8%]"
              },
              {
               header: 'S3',
               accessor: (f) => <span className="font-bold text-academic-dark">{f.appraisals?.[0]?.s3Weighted || 0}</span>,
               className: "w-[8%]"
              },
              {
               header: 'S4',
               accessor: (f) => <span className="font-bold text-academic-dark">{f.appraisals?.[0]?.s4Weighted || 0}</span>,
               className: "w-[8%]"
              },
              {
               header: 'S5',
               accessor: (f) => <span className="font-bold text-academic-dark">{f.appraisals?.[0]?.s5Weighted || 0}</span>,
               className: "w-[8%]"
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
                  const status = f.appraisals?.[0]?.status || 'NO DATA';
                  const isActionable = status === 'DEAN_REVIEW';
                  const isLocked = ['LOCKED', 'DEAN_APPROVED', 'APPROVED'].includes(status);

                  return (
                    <span className={cn(
                      "px-2 py-0.5 rounded-sm text-[8px] font-bold uppercase tracking-widest border",
                      isLocked ? "bg-emerald-50 text-emerald-700 border-emerald-200" :
                        isActionable ? "bg-academic-gold text-white border-academic-gold" :
                          "bg-academic-paper text-academic-slate border-academic-border"
                    )}>
                      {status.replace('_', ' ')}
                    </span>
                  );
                },
                className: "w-[15%]"
              },
              {
                header: 'Action',
                accessor: (f) => {
                  const appraisalId = f.appraisals?.[0]?.id;
                  const status = f.appraisals?.[0]?.status;
                  const isActionable = status === 'DEAN_REVIEW';

                  return (
                    <div className="flex justify-end gap-2">
                       <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(`/dean/review/${appraisalId}`);
                        }}
                        className="h-7 px-2 text-[9px] font-bold uppercase tracking-widest text-academic-dark hover:text-academic-gold"
                      >
                        Audit
                      </Button>
                      {isActionable && (
                        <Button
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            approveAndLock(appraisalId);
                          }}
                          className="bg-academic-dark hover:bg-academic-gold text-white text-[8px] font-bold uppercase tracking-widest rounded-sm py-0.5 h-7"
                        >
                          Seal
                        </Button>
                      )}
                    </div>
                  );
                },
                className: "text-right"
              }
            ]}
          />
        </div>
      </div>
    </DashboardLayout>
  );
}
