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
  BarChart3,
  Search,
  Download
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { MetricTile } from '@/components/dashboard/MetricTile';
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
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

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

    // Filtered list specifically for faculty metrics
    const onlyFaculty = facultyList.filter(f => {
      const isHodByRelation = f.hodDepartments && f.hodDepartments.length > 0;
      const isHodById = f.employeeId?.startsWith('HOD');
      return !isHodByRelation && !isHodById;
    });

    onlyFaculty.forEach(f => {
      const app = f.appraisals?.[0];
      const status = app?.status;
      
      if (status === 'DEAN_REVIEW') actionable++;
      else if (['LOCKED', 'DEAN_APPROVED', 'APPROVED'].includes(status)) locked++;
      else if (status === 'HOD_REVIEW' || status === 'SUBMITTED') awaitingHod++;
      else if (status) pending++;
    });

    return { 
      total: onlyFaculty.length, 
      pending, 
      locked, 
      actionable, 
      awaitingHod,
    };
  }, [facultyList]);

  const handleDownloadCSV = () => {
    const headers = [
      "Faculty Name", "Employee ID", "Department", "Designation", "Status",
      "S1 (Self)", "S2 (Self)", "S3 (Self)", "S4 (Self)",
      "S1 (HOD)", "S2 (HOD)", "S3 (HOD)", "S4 (HOD)", "S5 (HOD)",
      "S1 (Dean)", "S2 (Dean)", "S3 (Dean)", "S4 (Dean)", "S5 (Dean)",
      "Grand Total"
    ];

    const rows = facultyList
      .filter(f => {
        const isHodByRelation = f.hodDepartments && f.hodDepartments.length > 0;
        const isHodById = f.employeeId?.startsWith('HOD');
        return !isHodByRelation && !isHodById;
      })
      .map(f => {
      const app = f.appraisals?.[0];
      const scores = app?.kpiScores || [];

      const getSectionTotal = (section: number, role: 'self' | 'hod' | 'dean') => {
        return scores
          .filter((s: any) => s.kpiCode.startsWith(`${section}.`))
          .reduce((sum: number, s: any) => sum + (s[`${role}Score`] || 0), 0);
      };

      return [
        f.fullName,
        f.employeeId,
        f.department?.name || 'N/A',
        f.designation,
        app?.status || 'N/A',
        getSectionTotal(1, 'self'),
        getSectionTotal(2, 'self'),
        getSectionTotal(3, 'self'),
        getSectionTotal(4, 'self'),
        getSectionTotal(1, 'hod'),
        getSectionTotal(2, 'hod'),
        getSectionTotal(3, 'hod'),
        getSectionTotal(4, 'hod'),
        getSectionTotal(5, 'hod'),
        getSectionTotal(1, 'dean'),
        getSectionTotal(2, 'dean'),
        getSectionTotal(3, 'dean'),
        getSectionTotal(4, 'dean'),
        getSectionTotal(5, 'dean'),
        app?.grandTotal || 0
      ];
    });

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(val => `"${val}"`).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `Faculty_Appraisal_Export_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const filteredFaculty = useMemo(() => {
    let result = [...facultyList];
    
    // EXCLUDE HODs: Both by relation and by ID prefix
    result = result.filter(f => {
      const isHodByRelation = f.hodDepartments && f.hodDepartments.length > 0;
      const isHodById = f.employeeId?.startsWith('HOD');
      return !isHodByRelation && !isHodById;
    });

    // Apply designation filter
    if (designationFilter !== 'ALL') {
      result = result.filter(f => f.designation === designationFilter);
    }

    // Apply search filter
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      result = result.filter(f => 
        (f.fullName || '').toLowerCase().includes(q) || 
        (f.employeeId || '').toLowerCase().includes(q)
      );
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
  }, [facultyList, designationFilter, sortField, searchQuery]);

  const totalPages = Math.ceil(filteredFaculty.length / itemsPerPage);
  const paginatedFaculty = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredFaculty.slice(start, start + itemsPerPage);
  }, [filteredFaculty, currentPage]);

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, designationFilter, sortField]);

  if (loading) return <div className="h-screen flex items-center justify-center font-serif italic text-academic-dark">Accessing School Intelligence Hub...</div>;

  return (
    <DashboardLayout navItems={NAV_ITEMS}>
      {/* COMPACT METRIC BAR */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6 mb-10 relative">
        {/* Watermark removed */}
        <MetricTile 
          label="Total Registry" 
          value={metrics.total} 
          icon={Users} 
          trendData={[15, 20, 18, 25, 30, 28, 35]}
        />
        <MetricTile 
          label="Audit Required" 
          value={metrics.actionable} 
          icon={AlertCircle} 
          trend={metrics.actionable > 0 ? 'down' : 'neutral'}
          trendData={[5, 8, 4, 10, 7, 12, metrics.actionable]}
        />
        <MetricTile 
          label="Finalized" 
          value={metrics.locked} 
          icon={Lock} 
          trend={metrics.locked > (metrics.total / 2) ? 'up' : 'neutral'}
          trendData={[0, 2, 5, 10, 15, 20, metrics.locked]}
        />
        <MetricTile 
          label="Awaiting HOD" 
          value={metrics.awaitingHod} 
          icon={Users} 
          trendData={[10, 12, 11, 15, 13, 16, metrics.awaitingHod]}
        />
        <MetricTile 
          label="Compliance" 
          value={metrics.total ? `${Math.round((metrics.locked / metrics.total) * 100)}%` : "0%"} 
          icon={BarChart3} 
          className="h-full"
        />
      </div>

      <div className="grid grid-cols-1 gap-8 items-start">
        {/* Faculty Registry */}
        <div className="xl:col-span-12">
          <AppraisalForm
            title="MIT-ADT Faculty Appraisal Registry"
            onRowClick={(f) => setSelectedFaculty(f)}
            subtitle="Official School Register for Performance Audits"
            className={cn(selectedFaculty && "border-academic-gold/50 shadow-md")}
            actionItem={
              <div className="flex items-center gap-6">
                <div className="relative flex items-center group">
                  <Search className="absolute left-3 w-3.5 h-3.5 text-academic-slate/40 group-focus-within:text-academic-dark transition-colors" />
                  <input
                    type="text"
                    placeholder="Search by ID or Name..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-9 pr-4 py-2 text-xs bg-academic-paper/50 border border-academic-border rounded-sm outline-none focus:border-academic-dark focus:bg-white w-72 font-medium transition-all"
                  />
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-[10px] uppercase font-black text-academic-slate/60 tracking-widest">Filter</span>
                  <select
                    value={designationFilter}
                    onChange={e => setDesignationFilter(e.target.value)}
                    className="text-[11px] bg-white border border-academic-border text-academic-dark px-3 py-2 rounded-sm outline-none focus:border-academic-dark font-bold cursor-pointer"
                  >
                    <option value="ALL">All Designations</option>
                    <option value="Professor">Professor</option>
                    <option value="AssociateProfessor">Associate Professor</option>
                    <option value="AssistantProfessor">Assistant Professor</option>
                  </select>
                </div>

                <Button 
                  onClick={handleDownloadCSV}
                  className="h-9 px-6 bg-orange-gradient text-white font-black text-[10px] uppercase tracking-[0.2em] rounded-sm shadow-lg shadow-orange-600/20 hover:scale-[1.02] transition-all"
                >
                  <Download size={14} className="mr-2" />
                  Export CSV
                </Button>

                 <div className="flex items-center gap-3">
                  <span className="text-[10px] uppercase font-black text-academic-slate/60 tracking-widest">Sort</span>
                  <select
                    value={sortField}
                    onChange={e => setSortField(e.target.value)}
                    className="text-[11px] font-bold bg-academic-dark text-white px-3 py-2 rounded-sm outline-none focus:ring-2 focus:ring-academic-gold/50 cursor-pointer"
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
            }
            data={paginatedFaculty}
            pagination={{
              currentPage,
              totalPages,
              onPageChange: (p) => setCurrentPage(p)
            }}
            keyExtractor={(f) => f.id}
            columns={[
              {
                header: 'Faculty Member',
                accessor: (f) => (
                  <div className="flex items-center gap-4">
                    <div className={cn(
                      "w-10 h-10 rounded-sm text-xs font-sans font-black border flex items-center justify-center transition-all shadow-sm",
                      selectedFaculty?.id === f.id 
                        ? "bg-mit-gradient text-white border-transparent scale-110 shadow-purple-200" 
                        : "bg-white text-academic-dark border-academic-border group-hover:border-academic-dark"
                    )}>
                      {f.fullName?.charAt(0)}
                    </div>
                    <div>
                      <div className="font-sans font-black text-sm uppercase tracking-tight text-academic-dark leading-tight">{f.fullName}</div>
                      <div className="text-[10px] font-bold text-academic-slate/60 uppercase tracking-widest mt-1">{f.employeeId}</div>
                    </div>
                  </div>
                ),
                className: "w-[25%]"
              },
              {
               header: 'S1',
               accessor: (f) => <span className="font-sans font-black text-academic-dark/80">{f.appraisals?.[0]?.s1Weighted || 0}</span>,
               className: "w-[8%]"
              },
              {
               header: 'S2',
               accessor: (f) => <span className="font-sans font-black text-academic-dark/80">{f.appraisals?.[0]?.s2Weighted || 0}</span>,
               className: "w-[8%]"
              },
              {
               header: 'S3',
               accessor: (f) => <span className="font-sans font-black text-academic-dark/80">{f.appraisals?.[0]?.s3Weighted || 0}</span>,
               className: "w-[8%]"
              },
              {
               header: 'S4',
               accessor: (f) => <span className="font-sans font-black text-academic-dark/80">{f.appraisals?.[0]?.s4Weighted || 0}</span>,
               className: "w-[8%]"
              },
              {
               header: 'S5',
               accessor: (f) => <span className="font-sans font-black text-academic-dark/80">{f.appraisals?.[0]?.s5Weighted || 0}</span>,
               className: "w-[8%]"
              },
              {
                header: 'Score',
                accessor: (f) => (
                  <div className="flex flex-col">
                    <span className="font-sans font-black text-academic-dark text-base">{f.appraisals?.[0]?.grandTotal || 0}</span>
                    {f.appraisals?.[0]?.percentage > 0 && (
                      <div className="w-12 h-1 bg-academic-border rounded-full mt-1 overflow-hidden">
                        <div className="h-full bg-mit-gradient" style={{ width: `${f.appraisals[0].percentage}%` }}></div>
                      </div>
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
                      "inline-flex whitespace-nowrap px-3 py-1 rounded-sm text-[9px] font-black uppercase tracking-[0.15em] border shadow-sm",
                      isLocked ? "bg-emerald-50 text-emerald-700 border-emerald-200" :
                        isActionable ? "bg-orange-50 text-orange-600 border-orange-200" :
                          "bg-academic-paper text-academic-slate/60 border-academic-border"
                    )}>
                      {status.replace('_', ' ')}
                    </span>
                  );
                },
                className: "w-[15%]"
              },
              {
                header: 'Audit Action',
                accessor: (f) => {
                  const appraisalId = f.appraisals?.[0]?.id;
                  const status = f.appraisals?.[0]?.status;
                  const isActionable = status === 'DEAN_REVIEW';

                  return (
                    <div className="flex justify-end gap-3">
                       <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(`/dean/review/${appraisalId}`);
                        }}
                        className="h-8 px-4 text-[10px] font-black uppercase tracking-widest text-academic-dark hover:bg-academic-paper border border-transparent hover:border-academic-border transition-all"
                      >
                        Review
                      </Button>
                      {isActionable && (
                        <Button
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            approveAndLock(appraisalId);
                          }}
                          className="bg-mit-gradient hover:opacity-90 text-white text-[10px] font-black uppercase tracking-widest rounded-sm py-1 h-8 px-4 shadow-md shadow-purple-600/10"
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
