import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useAuth } from '@/context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { DashboardLayout } from '@/components/dashboard/DashboardLayout';
import { MetricTile } from '@/components/dashboard/MetricTile';
import { AcademicLedger } from '@/components/dashboard/AcademicLedger';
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
  { label: 'Dept Overview', href: '/hod/dashboard', icon: LayoutDashboard },
  { label: 'Analytics', href: '/hod/analytics', icon: BarChart3 },
  { label: 'Configuration', href: '/hod/settings', icon: Settings },
];

export default function HodDashboard() {
  const [facultyList, setFacultyList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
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
  }, []);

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

      {/* PERSONNEL LEDGER */}
      <AcademicLedger 
        title="Faculty Personnel Ledger"
        data={facultyList}
        keyExtractor={(f) => f.id}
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
            className: "w-1/3"
          },
          {
            header: 'Designation',
            accessor: 'designation',
            className: "text-academic-slate"
          },
          {
            header: 'Workflow Status',
            accessor: (f) => {
              const status = f.appraisals?.[0]?.status || 'NOT STARTED';
              const isSubmitted = status === 'SUBMITTED' || status === 'HOD_REVIEW';
              const isDone = ['DEAN_REVIEW', 'APPROVED', 'LOCKED'].includes(status);
              
              return (
                <span className={cn(
                  "px-3 py-1 rounded-full text-[9px] font-bold uppercase tracking-widest border",
                  isDone ? "bg-emerald-50 text-emerald-700 border-emerald-200" :
                  isSubmitted ? "bg-academic-dark text-white border-academic-dark" :
                  "bg-academic-paper text-academic-slate border-academic-border"
                )}>
                  {status}
                </span>
              );
            }
          },
          {
            header: 'Audit Action',
            accessor: (f) => {
              const appraisalId = f.appraisals?.[0]?.id;
              const status = f.appraisals?.[0]?.status;
              const canReview = status === 'SUBMITTED' || status === 'HOD_REVIEW' || status === 'DRAFT';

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
