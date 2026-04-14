import React, { useEffect, useState, useMemo } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { DashboardLayout } from '@/components/dashboard/DashboardLayout';
import { MetricTile } from '@/components/dashboard/MetricTile';
import { AcademicLedger } from '@/components/dashboard/AcademicLedger';
import {
  ShieldCheck,
  Users,
  Lock,
  FileCheck,
  LayoutDashboard,
  Activity,
  AlertCircle,
  BarChart3,
  ArrowRight
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

const NAV_ITEMS = [
  { label: 'Intelligence Hub', href: '/dean/dashboard', icon: LayoutDashboard },
  { label: 'Audit Trail', href: '/dean/audit', icon: Activity },
  { label: 'Finalized Marks', href: '/dean/marks', icon: FileCheck },
];

export default function DeanDashboard() {
  const navigate = useNavigate();
  const [facultyList, setFacultyList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [designationFilter, setDesignationFilter] = useState<string>('ALL');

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

  const metrics = useMemo(() => {
    let pending = 0;
    let locked = 0;
    let actionable = 0;

    facultyList.forEach(f => {
      const status = f.appraisals?.[0]?.status;
      if (status === 'DEAN_REVIEW') actionable++;
      else if (['LOCKED', 'DEAN_APPROVED', 'APPROVED'].includes(status)) locked++;
      else if (status) pending++;
    });

    return { total: facultyList.length, pending, locked, actionable };
  }, [facultyList]);

  const filteredFaculty = useMemo(() => {
    if (designationFilter === 'ALL') return facultyList;
    return facultyList.filter(f => f.designation === designationFilter);
  }, [facultyList, designationFilter]);

  if (loading) return <div className="h-screen flex items-center justify-center font-serif italic text-academic-dark">Accessing School Intelligence Hub...</div>;

  return (
    <DashboardLayout navItems={NAV_ITEMS}>
      {/* DEAN HUD */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
        <MetricTile
          label="Total School Faculty"
          value={metrics.total}
          icon={Users}
        />
        <MetricTile
          label="Awaiting Dean Audit"
          value={metrics.actionable}
          icon={AlertCircle}
          trend={metrics.actionable > 0 ? "down" : "neutral"}
        />
        <MetricTile
          label="Finalized & Locked"
          value={metrics.locked}
          icon={Lock}
          trend="up"
        />
        <MetricTile
          label="Conversion Rate"
          value={metrics.total ? `${Math.round((metrics.locked / metrics.total) * 100)}%` : "0%"}
          icon={BarChart3}
        />
      </div>

      {/* ACTIONABLE APPRAISALS LEDGER */}
      <AcademicLedger
        title="Appraisal Approval Ledger"
        actionItem={
          <div className="flex items-center gap-2">
            <span className="text-[10px] uppercase font-bold text-academic-slate tracking-widest">Filter by Role</span>
            <select
              value={designationFilter}
              onChange={e => setDesignationFilter(e.target.value)}
              className="text-xs bg-white border border-academic-border text-academic-dark px-3 mt-1 py-1.5 rounded-sm outline-none focus:border-academic-gold"
            >
              <option value="ALL">All Faculty</option>
              <option value="Professor">Professor</option>
              <option value="AssociateProfessor">Associate Professor</option>
              <option value="AssistantProfessor">Assistant Professor</option>
            </select>
          </div>
        }
        data={filteredFaculty}
        keyExtractor={(f) => f.id}
        columns={[
          {
            header: 'Personnel Identity',
            accessor: (f) => (
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-sm bg-academic-dark text-white flex items-center justify-center text-sm font-serif font-bold border border-academic-gold/30">
                  {f.fullName?.charAt(0)}
                </div>
                <div>
                  <div className="font-serif font-bold text-base leading-tight">{f.fullName}</div>
                  <div className="text-[10px] font-bold text-academic-gold uppercase tracking-wider mt-1">{f.employeeId} — {f.designation}</div>
                </div>
              </div>
            ),
            className: "w-1/3"
          },
          {
            header: 'Dept Path',
            accessor: 'departmentId',
            className: "text-academic-slate lowercase italic"
          },
          {
            header: 'Audit Status',
            accessor: (f) => {
              const status = f.appraisals?.[0]?.status || 'NO DATA';
              const isActionable = status === 'DEAN_REVIEW';
              const isLocked = ['LOCKED', 'DEAN_APPROVED', 'APPROVED'].includes(status);

              return (
                <span className={cn(
                  "px-3 py-1 rounded-sm text-[9px] font-bold uppercase tracking-widest border",
                  isLocked ? "bg-emerald-50 text-emerald-700 border-emerald-200" :
                    isActionable ? "bg-academic-gold text-white border-academic-gold" :
                      "bg-academic-paper text-academic-slate border-academic-border"
                )}>
                  {status.replace('_', ' ')}
                </span>
              );
            }
          },
          {
            header: 'Final Action',
            accessor: (f) => {
              const appraisalId = f.appraisals?.[0]?.id;
              const status = f.appraisals?.[0]?.status;
              const isActionable = status === 'DEAN_REVIEW';

              return (
                <div className="flex justify-end gap-3">
                  <Button
                    variant="link"
                    onClick={() => navigate(`/dean/review/${appraisalId}`)}
                    className="text-[10px] font-bold uppercase tracking-widest text-academic-dark p-0 h-auto hover:text-academic-gold"
                  >
                    View appraisal
                  </Button>
                  {isActionable && (
                    <Button
                      size="sm"
                      onClick={() => approveAndLock(appraisalId)}
                      className="bg-academic-dark hover:bg-academic-gold text-white text-[9px] font-bold uppercase tracking-[0.2em] rounded-sm py-1 h-7"
                    >
                      <Lock size={12} className="mr-2" /> Seal Registry
                    </Button>
                  )}
                </div>
              );
            },
            className: "text-right"
          }
        ]}
      />
    </DashboardLayout>
  );
}
