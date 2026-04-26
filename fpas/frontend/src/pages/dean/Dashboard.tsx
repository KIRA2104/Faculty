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
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter(f => 
        f.fullName?.toLowerCase().includes(q) || 
        f.employeeId?.toLowerCase().includes(q)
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
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6 mb-10">
        <MetricTile 
          label="Total Registry" 
          value={metrics.total} 
          icon={Users} 
        />
        <MetricTile 
          label="Audit Required" 
          value={metrics.actionable} 
          icon={AlertCircle} 
          trend={metrics.actionable > 0 ? 'down' : 'neutral'}
        />
        <MetricTile 
          label="Finalized" 
          value={metrics.locked} 
          icon={Lock} 
          trend={metrics.locked > (metrics.total / 2) ? 'up' : 'neutral'}
        />
        <MetricTile 
          label="Awaiting HOD" 
          value={metrics.awaitingHod} 
          icon={Users} 
        />
        <div className="relative group">
          <MetricTile 
            label="Compliance" 
            value={metrics.total ? `${Math.round((metrics.locked / metrics.total) * 100)}%` : "0%"} 
            icon={BarChart3} 
            className="h-full"
          />
          <div className="absolute right-4 bottom-4 opacity-0 group-hover:opacity-100 transition-opacity">
            <Button 
              variant="outline" 
              size="sm"
              className="h-7 border-academic-gold/50 text-academic-gold hover:bg-academic-gold hover:text-white font-bold text-[8px] uppercase tracking-widest rounded-sm"
              onClick={handleRemindHods}
              disabled={reminding}
            >
              <Activity size={10} className={cn("mr-1.5", reminding && "animate-spin")} />
              {reminding ? "Wait..." : "Remind HODs"}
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
              <div className="flex items-center gap-6">
                <div className="relative flex items-center">
                  <Search className="absolute left-3 w-3 h-3 text-academic-slate" />
                  <input
                    type="text"
                    placeholder="Search EMP ID or Name..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-8 pr-4 py-1.5 text-xs bg-white border border-academic-border rounded-sm outline-none focus:border-academic-gold w-64 font-medium transition-all"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-[10px] uppercase font-bold text-academic-slate tracking-widest">Filter Role</span>
                  <select
                    value={designationFilter}
                    onChange={e => setDesignationFilter(e.target.value)}
                    className="text-xs bg-white border border-academic-border text-academic-dark px-3 py-1.5 rounded-sm outline-none focus:border-academic-gold font-bold"
                  >
                    <option value="ALL">All Roles</option>
                    <option value="Professor">Professor</option>
                    <option value="AssociateProfessor">Associate Professor</option>
                    <option value="AssistantProfessor">Assistant Professor</option>
                  </select>
                </div>

                <Button 
                  variant="outline"
                  size="sm"
                  onClick={handleDownloadCSV}
                  className="h-8 border-academic-gold/50 text-academic-gold hover:bg-academic-gold hover:text-white font-bold text-[9px] uppercase tracking-widest rounded-sm"
                >
                  <Download size={12} className="mr-2" />
                  Export CSV
                </Button>

                 <div className="flex items-center gap-2">
                  <span className="text-[10px] uppercase font-bold text-academic-slate tracking-widest">Sort By</span>
                  <select
                    value={sortField}
                    onChange={e => setSortField(e.target.value)}
                    className="text-xs font-bold bg-white border border-academic-border text-academic-gold px-3 py-1.5 rounded-sm outline-none focus:border-academic-gold"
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
