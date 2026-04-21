import { useEffect, useState } from 'react';
import axios from 'axios';
import { useAuth } from '@/context/AuthContext';
import { KPI_DATA } from '../../data/kpiDefinitions';
import { DashboardLayout } from '@/components/dashboard/DashboardLayout';
import { MetricTile } from '@/components/dashboard/MetricTile';
import { KPIAppraisalProgress } from '@/components/dashboard/KPIAppraisalProgress';
import { AcademicLedger } from '@/components/dashboard/AcademicLedger';
import { ConfirmationModal } from '@/components/dashboard/ConfirmationModal';
import WorkloadGrid from '@/components/kpi-forms/WorkloadGrid';
import InnovativeTeachingGrid from '@/components/kpi-forms/InnovativeTeachingGrid';
import RemedialTeachingGrid from '@/components/kpi-forms/RemedialTeachingGrid';
import ExaminationDutiesGrid from '@/components/kpi-forms/ExaminationDutiesGrid';
import StudentPassGrid from '@/components/kpi-forms/StudentPassGrid';
import StudentFeedbackGrid from '@/components/kpi-forms/StudentFeedbackGrid';
import CourseRevisionGrid from '@/components/kpi-forms/CourseRevisionGrid';
import StakeholderFeedbackGrid from '@/components/kpi-forms/StakeholderFeedbackGrid';
import CourseFileGrid from '@/components/kpi-forms/CourseFileGrid';
import MentorMenteeGrid from '@/components/kpi-forms/MentorMenteeGrid';
import ResearchPapersGrid from '@/components/kpi-forms/ResearchPapersGrid';
import BooksAndConferencesGrid from '@/components/kpi-forms/BooksAndConferencesGrid';
import FundedProjectsGrid from '@/components/kpi-forms/FundedProjectsGrid';
import ConsultancyGrid from '@/components/kpi-forms/ConsultancyGrid';
import StudentResearchGrid from '@/components/kpi-forms/StudentResearchGrid';
import ProfessionalDevGrid from '@/components/kpi-forms/ProfessionalDevGrid';
import InvitedTalksGrid from '@/components/kpi-forms/InvitedTalksGrid';
import ConferencesOrganisedGrid from '@/components/kpi-forms/ConferencesOrganisedGrid';
import EContentGrid from '@/components/kpi-forms/EContentGrid';
import PatentsGrid from '@/components/kpi-forms/PatentsGrid';
import MoUsGrid from '@/components/kpi-forms/MoUsGrid';
import CoCurricularActivitiesGrid from '@/components/kpi-forms/CoCurricularActivitiesGrid';
import ExtensionActivitiesGrid from '@/components/kpi-forms/ExtensionActivitiesGrid';
import SportsCulturalGrid from '@/components/kpi-forms/SportsCulturalGrid';
import IndustryInteractionGrid from '@/components/kpi-forms/IndustryInteractionGrid';
import AdminResponsibilitiesGrid from '@/components/kpi-forms/AdminResponsibilitiesGrid';
import UniversityContributionGrid from '@/components/kpi-forms/UniversityContributionGrid';
import InstituteContributionGrid from '@/components/kpi-forms/InstituteContributionGrid';
import TrustContributionGrid from '@/components/kpi-forms/TrustContributionGrid';
import SocietyContributionGrid from '@/components/kpi-forms/SocietyContributionGrid';
import {
  BookOpen,
  FlaskConical,
  Users,
  Award,
  LayoutDashboard,
  History,
  FileText,
  Save,
  Send,
  CalendarClock,
  CheckCircle2,
  AlertTriangle,
  Flame
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

const NAV_ITEMS = [
  { label: 'Overview', href: '/faculty/dashboard', icon: LayoutDashboard },
  { label: 'Past Cycles', href: '/faculty/history', icon: History },
  { label: 'Guidelines', href: '/faculty/guidelines', icon: FileText },
];

export default function FacultyDashboard() {
  const [appraisal, setAppraisal] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [expandedKpi, setExpandedKpi] = useState<string | null>(null);
  useAuth();

  const [scores, setScores] = useState<Record<string, number>>({});
  const [inputs, setInputs] = useState<Record<string, string>>({});
  const [remarks, setRemarks] = useState<Record<string, string>>({});

  const [activeSection, setActiveSection] = useState(1);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');

  // Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [modalState, setModalState] = useState<'confirm' | 'submitting' | 'success' | 'error'>('confirm');
  const [modalError, setModalError] = useState('');

  useEffect(() => {
    const fetchAppraisal = async () => {
      try {
        const res = await axios.get('/api/faculty/appraisal');
        setAppraisal(res.data.appraisal);
        if (res.data.appraisal?.kpiScores) {
          const lScores: Record<string, number> = {};
          const lInputs: Record<string, string> = {};
          const lRemarks: Record<string, string> = {};
          res.data.appraisal.kpiScores.forEach((k: any) => {
            lScores[k.kpiCode] = k.selfScore || 0;
            const di = typeof k.dataInput === 'string' ? JSON.parse(k.dataInput || '{}') : k.dataInput;
            lInputs[k.kpiCode] = di?.value || (di?.rows ? `${di.rows.length} course(s)` : '');
            lRemarks[k.kpiCode] = k.remarks || '';
          });
          setScores(lScores);
          setInputs(lInputs);
          setRemarks(lRemarks);
        }
      } catch (err) {
        console.error('Failed to fetch appraisal data', err);
      } finally {
        setLoading(false);
      }
    };
    fetchAppraisal();
  }, []);

  const getSectionTotal = (section: number) => {
    const sectionKpis = KPI_DATA.filter(k => k.section === section);
    const sum = sectionKpis.reduce((acc, k) => acc + (scores[k.code] || 0), 0);
    const max = [0, 125, 50, 50, 30][section];
    return Math.min(sum, max);
  };

  const getGrandTotal = () => {
    return getSectionTotal(1) + getSectionTotal(2) + getSectionTotal(3) + getSectionTotal(4);
  };

  const handleInputChange = (code: string, value: string, max: number) => {
    setInputs(prev => ({ ...prev, [code]: value }));
    let numVal = parseFloat(value);
    if (isNaN(numVal)) numVal = 0;

    let computedScore = 0;
    const kpi = KPI_DATA.find(k => k.code === code);
    if (!kpi) return;

    // Scoring logic (simplified engine for UI feedback)
    if (kpi.type === 'SLAB' && code === '1.1') {
      if (numVal >= 100) computedScore = 15;
      else if (numVal >= 90) computedScore = 13;
      else if (numVal >= 80) computedScore = 11;
      else if (numVal >= 70) computedScore = 8;
      else computedScore = 5;
    } else if (kpi.type === 'COUNT_MULTIPLY') {
      let multiplier = 2;
      if (code === '1.2') multiplier = 3;
      if (code === '1.7') multiplier = 5;
      if (kpi.section === 2) multiplier = 5;
      computedScore = Math.min(numVal * multiplier, max);
    } else {
      computedScore = Math.min(numVal, max);
    }

    setScores(prev => ({ ...prev, [code]: computedScore }));
  };

  const saveKpiData = async (code: string) => {
    try {
      setSaveStatus('saving');
      await axios.put(`/api/faculty/appraisal/kpi/${code}`, {
        dataInput: { value: inputs[code] },
        selfScore: scores[code],
        remarks: remarks[code]
      });
      setSaveStatus('saved');
      setTimeout(() => setSaveStatus('idle'), 2000);
    } catch (e) {
      console.error('Error saving KPI data');
      setSaveStatus('idle');
    }
  };

  const handleRequestSubmit = () => {
    setModalState('confirm');
    setModalOpen(true);
  };

  const handleFinalCommit = async () => {
    try {
      setModalState('submitting');
      await axios.post('/api/faculty/appraisal/submit');
      setAppraisal((prev: any) => ({ ...prev, status: 'SUBMITTED' }));
      setModalState('success');
    } catch (err: any) {
      setModalState('error');
      setModalError(err.response?.data?.error || 'Submission failed.');
    }
  };

  const handleRowClick = (k: any) => {
    if ([
      '1.1','1.2','1.3','1.4','1.5','1.6','1.7','1.8','1.9','1.10',
      '2.1','2.2','2.3','2.4','2.5','2.6','2.7','2.8','2.9','2.10','2.11'
    ].includes(k.code)) {
      setExpandedKpi(k.code);
    }
  };

  if (loading) return <div className="h-screen flex items-center justify-center font-serif italic text-academic-dark">Accessing Registry...</div>;

  const isDraft = appraisal?.status === 'DRAFT';
  const sectionKpis = KPI_DATA.filter(k => k.section === activeSection);
  const sectionTitle = [
    '',
    'I: Teaching Performance',
    'II: Research & Innovation',
    'III: Co-curricular & Outreach',
    'IV: University Contributions'
  ][activeSection];

  return (
    <DashboardLayout navItems={NAV_ITEMS}>
      {/* HUD AREA */}
      {!expandedKpi && (
        <div className="flex flex-col lg:flex-row gap-8 mb-10 animate-in fade-in slide-in-from-top-4 duration-500">
          <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-6">
            <MetricTile
              label="Current Appraisal Total"
              value={getGrandTotal()}
              subValue="/ 300"
              icon={Award}
              trend="neutral"
            />
            {/* DEADLINE PULSE CARD */}
            {(() => {
              const deadline = appraisal?.cycle?.selfDeadline ? new Date(appraisal.cycle.selfDeadline) : null;
              const start = appraisal?.cycle?.startDate ? new Date(appraisal.cycle.startDate) : null;
              const now = new Date();
              const daysLeft = deadline ? Math.ceil((deadline.getTime() - now.getTime()) / 86400000) : null;
              const totalDays = (deadline && start) ? Math.ceil((deadline.getTime() - start.getTime()) / 86400000) : null;
              const elapsed = (daysLeft !== null && totalDays !== null) ? Math.max(0, Math.min(100, ((totalDays - daysLeft) / totalDays) * 100)) : 0;
              const isSubmitted = ['SUBMITTED','HOD_REVIEW','DEAN_REVIEW','APPROVED','LOCKED'].includes(appraisal?.status);

              const urgency = isSubmitted
                ? { color: '#16a34a', bg: 'bg-emerald-50', border: 'border-emerald-200', label: 'Submitted', Icon: CheckCircle2 }
                : daysLeft === null
                ? { color: '#6b7280', bg: 'bg-gray-50', border: 'border-gray-200', label: 'No Cycle', Icon: CalendarClock }
                : daysLeft <= 3
                ? { color: '#dc2626', bg: 'bg-red-50', border: 'border-red-200', label: 'Critical', Icon: Flame }
                : daysLeft <= 10
                ? { color: '#d97706', bg: 'bg-amber-50', border: 'border-amber-200', label: 'Urgent', Icon: AlertTriangle }
                : { color: '#1a2744', bg: 'bg-academic-paper', border: 'border-academic-border', label: 'On Track', Icon: CalendarClock };

              const { color, bg, border, label, Icon } = urgency;
              const radius = 38;
              const circumference = 2 * Math.PI * radius;
              const dash = circumference * (elapsed / 100);

              return (
                <div className={cn('relative overflow-hidden rounded-sm border p-6 flex flex-col justify-between', bg, border)} style={{ minHeight: 180 }}>
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-academic-slate/60 mb-1">Submission Deadline</p>
                      <p className="text-[10px] font-bold uppercase tracking-widest" style={{ color }}>{label}</p>
                    </div>
                    <Icon size={18} style={{ color }} />
                  </div>

                  <div className="flex items-center gap-6 mt-4">
                    {/* Ring clock */}
                    <svg width="90" height="90" viewBox="0 0 90 90" className="shrink-0">
                      <circle cx="45" cy="45" r={radius} fill="none" stroke="#e8e0d4" strokeWidth="6" />
                      <circle
                        cx="45" cy="45" r={radius} fill="none"
                        stroke={color} strokeWidth="6"
                        strokeDasharray={`${dash} ${circumference}`}
                        strokeLinecap="round"
                        transform="rotate(-90 45 45)"
                        style={{ transition: 'stroke-dasharray 1s ease' }}
                      />
                      {isSubmitted ? (
                        <text x="45" y="51" textAnchor="middle" fontSize="11" fontWeight="800" fill={color} fontFamily="serif">✓</text>
                      ) : (
                        <>
                          <text x="45" y="47" textAnchor="middle" fontSize="16" fontWeight="800" fill={color} fontFamily="serif">{daysLeft ?? '—'}</text>
                          <text x="45" y="60" textAnchor="middle" fontSize="8" fill="#6b7280" letterSpacing="0.05em">DAYS</text>
                        </>
                      )}
                    </svg>

                    <div className="flex flex-col gap-1">
                      {isSubmitted ? (
                        <p className="text-xs font-semibold text-emerald-700">Appraisal submitted.<br/>Awaiting HoD review.</p>
                      ) : deadline ? (
                        <>
                          <p className="text-xs font-semibold text-academic-dark">Due {deadline.toLocaleDateString(undefined, { dateStyle: 'medium' })}</p>
                          <p className="text-[10px] text-academic-slate">{Math.round(elapsed)}% of window elapsed</p>
                          {daysLeft !== null && daysLeft <= 5 && <p className="text-[10px] font-bold" style={{ color }}>⚡ Submit before deadline!</p>}
                        </>
                      ) : (
                        <p className="text-xs text-academic-slate italic">No active cycle found.</p>
                      )}
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>
          <div className="w-full lg:w-[400px]">
            <KPIAppraisalProgress appraisal={appraisal} inputs={inputs} />
          </div>
        </div>
      )}

      {/* SECTION NAV & TABLE */}
      <div className="space-y-8">
        {!expandedKpi && (
          <div className="flex flex-wrap gap-4 border-b border-academic-border pb-6 animate-in fade-in slide-in-from-left-4 duration-500">
            {[
              { id: 1, label: 'Section I: Teaching', icon: BookOpen },
              { id: 2, label: 'Section II: Research', icon: FlaskConical },
              { id: 3, label: 'Section III: Outreach', icon: Users },
              { id: 4, label: 'Section IV: Service', icon: Award }
            ].map(section => (
              <button
                key={section.id}
                onClick={() => setActiveSection(section.id)}
                className={cn(
                  "flex items-center gap-3 px-6 py-3 rounded-sm text-xs font-bold uppercase tracking-wider transition-all border",
                  activeSection === section.id
                    ? "bg-academic-dark text-white border-academic-dark shadow-md"
                    : "bg-white text-academic-slate border-academic-border hover:bg-academic-paper"
                )}
              >
                <section.icon size={14} />
                {section.label}
              </button>
            ))}

            <div className="ml-auto flex items-center gap-4">
              {saveStatus === 'saving' && <span className="text-[10px] font-bold text-academic-gold uppercase animate-pulse">Syncing...</span>}
              {saveStatus === 'saved' && <span className="text-[10px] font-bold text-emerald-600 uppercase">Registry Updated</span>}
              {isDraft && (
                <button
                  onClick={handleRequestSubmit}
                  className="bg-academic-gold hover:bg-academic-dark text-white px-6 py-3 rounded-sm text-xs font-bold uppercase tracking-widest shadow-lg flex items-center gap-2 transition-all active:scale-95"
                >
                  <Send size={14} /> Final Submission
                </button>
              )}
            </div>
          </div>
        )}

        {expandedKpi === '1.1' ? (
          <div className="animate-in slide-in-from-bottom-8 duration-500">
            <WorkloadGrid 
              initialData={appraisal?.kpiScores?.find((s: any) => s.kpiCode === '1.1')?.dataInput}
              onDataChange={(data) => {
                const computedScore = data.grandCompletionPct >= 100 ? 15 : 
                                    data.grandCompletionPct >= 90 ? 13 : 
                                    data.grandCompletionPct >= 80 ? 11 : 
                                    data.grandCompletionPct >= 70 ? 8 : 5;
                setScores(prev => ({ ...prev, '1.1': computedScore }));
              }}
              onAutoSave={async (data) => {
                const computedScore = data.grandCompletionPct >= 100 ? 15 : 
                                    data.grandCompletionPct >= 90 ? 13 : 
                                    data.grandCompletionPct >= 80 ? 11 : 
                                    data.grandCompletionPct >= 70 ? 8 : 5;
                setSaveStatus('saving');
                await axios.put(`/api/faculty/appraisal/kpi/1.1`, {
                  dataInput: data,
                  selfScore: computedScore
                });
                setSaveStatus('saved');
                setTimeout(() => setSaveStatus('idle'), 2000);
              } }
              onClose={() => setExpandedKpi(null)}
              onNext={() => setExpandedKpi('1.2')}
            />
          </div>
        ) : expandedKpi === '1.2' ? (
          <div className="animate-in slide-in-from-bottom-8 duration-500">
            <InnovativeTeachingGrid 
              initialData={appraisal?.kpiScores?.find((s: any) => s.kpiCode === '1.2')?.dataInput}
              onDataChange={(data) => {
                setScores(prev => ({ ...prev, '1.2': data.calculatedScore }));
              }}
              onAutoSave={async (data) => {
                setSaveStatus('saving');
                await axios.put(`/api/faculty/appraisal/kpi/1.2`, {
                  dataInput: data,
                  selfScore: data.calculatedScore
                });
                setSaveStatus('saved');
                setTimeout(() => setSaveStatus('idle'), 2000);
              } }
              onClose={() => setExpandedKpi(null)}
              onNext={() => setExpandedKpi('1.3')}
            />
          </div>
        ) : expandedKpi === '1.3' ? (
          <div className="animate-in slide-in-from-bottom-8 duration-500">
            <RemedialTeachingGrid
              initialData={appraisal?.kpiScores?.find((s: any) => s.kpiCode === '1.3')?.dataInput}
              onDataChange={(data) => {
                setScores(prev => ({ ...prev, '1.3': data.calculatedScore }));
              }}
              onAutoSave={async (data) => {
                setSaveStatus('saving');
                await axios.put(`/api/faculty/appraisal/kpi/1.3`, {
                  dataInput: data,
                  selfScore: data.calculatedScore
                });
                setSaveStatus('saved');
                setTimeout(() => setSaveStatus('idle'), 2000);
              }}
              onClose={() => setExpandedKpi(null)}
              onNext={() => setExpandedKpi('1.4')}
            />
          </div>
        ) : expandedKpi === '1.4' ? (
          <div className="animate-in slide-in-from-bottom-8 duration-500">
            <ExaminationDutiesGrid
              initialData={appraisal?.kpiScores?.find((s: any) => s.kpiCode === '1.4')?.dataInput}
              onDataChange={(data) => {
                setScores(prev => ({ ...prev, '1.4': data.calculatedScore }));
              }}
              onAutoSave={async (data) => {
                setSaveStatus('saving');
                await axios.put(`/api/faculty/appraisal/kpi/1.4`, {
                  dataInput: data,
                  selfScore: data.calculatedScore
                });
                setSaveStatus('saved');
                setTimeout(() => setSaveStatus('idle'), 2000);
              }}
              onClose={() => setExpandedKpi(null)}
              onNext={() => setExpandedKpi('1.5')}
            />
          </div>
        ) : expandedKpi === '1.5' ? (
          <div className="animate-in slide-in-from-bottom-8 duration-500">
            <StudentPassGrid
              initialData={appraisal?.kpiScores?.find((s: any) => s.kpiCode === '1.5')?.dataInput}
              onDataChange={(data) => {
                setScores(prev => ({ ...prev, '1.5': data.calculatedScore }));
              }}
              onAutoSave={async (data) => {
                setSaveStatus('saving');
                await axios.put(`/api/faculty/appraisal/kpi/1.5`, {
                  dataInput: data,
                  selfScore: data.calculatedScore
                });
                setSaveStatus('saved');
                setTimeout(() => setSaveStatus('idle'), 2000);
              }}
              onClose={() => setExpandedKpi(null)}
              onNext={() => setExpandedKpi('1.6')}
            />
          </div>
        ) : expandedKpi === '1.6' ? (
          <div className="animate-in slide-in-from-bottom-8 duration-500">
            <StudentFeedbackGrid
              initialData={appraisal?.kpiScores?.find((s: any) => s.kpiCode === '1.6')?.dataInput}
              onDataChange={(data) => { setScores(prev => ({ ...prev, '1.6': data.calculatedScore })); }}
              onAutoSave={async (data) => {
                setSaveStatus('saving');
                await axios.put(`/api/faculty/appraisal/kpi/1.6`, { dataInput: data, selfScore: data.calculatedScore });
                setSaveStatus('saved');
                setTimeout(() => setSaveStatus('idle'), 2000);
              }}
              onClose={() => setExpandedKpi(null)}
              onNext={() => setExpandedKpi('1.7')}
            />
          </div>
        ) : expandedKpi === '1.7' ? (
          <div className="animate-in slide-in-from-bottom-8 duration-500">
            <CourseRevisionGrid
              initialData={appraisal?.kpiScores?.find((s: any) => s.kpiCode === '1.7')?.dataInput}
              onDataChange={(data) => { setScores(prev => ({ ...prev, '1.7': data.calculatedScore })); }}
              onAutoSave={async (data) => {
                setSaveStatus('saving');
                await axios.put(`/api/faculty/appraisal/kpi/1.7`, { dataInput: data, selfScore: data.calculatedScore });
                setSaveStatus('saved');
                setTimeout(() => setSaveStatus('idle'), 2000);
              }}
              onClose={() => setExpandedKpi(null)}
              onNext={() => setExpandedKpi('1.8')}
            />
          </div>
        ) : expandedKpi === '1.8' ? (
          <div className="animate-in slide-in-from-bottom-8 duration-500">
            <StakeholderFeedbackGrid
              initialData={appraisal?.kpiScores?.find((s: any) => s.kpiCode === '1.8')?.dataInput}
              onDataChange={(data) => { setScores(prev => ({ ...prev, '1.8': data.calculatedScore })); }}
              onAutoSave={async (data) => {
                setSaveStatus('saving');
                await axios.put(`/api/faculty/appraisal/kpi/1.8`, { dataInput: data, selfScore: data.calculatedScore });
                setSaveStatus('saved');
                setTimeout(() => setSaveStatus('idle'), 2000);
              }}
              onClose={() => setExpandedKpi(null)}
              onNext={() => setExpandedKpi('1.9')}
            />
          </div>
        ) : expandedKpi === '1.9' ? (
          <div className="animate-in slide-in-from-bottom-8 duration-500">
            <CourseFileGrid
              initialData={appraisal?.kpiScores?.find((s: any) => s.kpiCode === '1.9')?.dataInput}
              onDataChange={(data) => { setScores(prev => ({ ...prev, '1.9': data.calculatedScore })); }}
              onAutoSave={async (data) => {
                setSaveStatus('saving');
                await axios.put(`/api/faculty/appraisal/kpi/1.9`, { dataInput: data, selfScore: data.calculatedScore });
                setSaveStatus('saved');
                setTimeout(() => setSaveStatus('idle'), 2000);
              }}
              onClose={() => setExpandedKpi(null)}
              // Assuming 1.10 is next, or null if it's the last of the section
              onNext={() => setExpandedKpi('1.10')}
            />
          </div>
        ) : expandedKpi === '1.10' ? (
          <div className="animate-in slide-in-from-bottom-8 duration-500">
            <MentorMenteeGrid
              initialData={appraisal?.kpiScores?.find((s: any) => s.kpiCode === '1.10')?.dataInput}
              onDataChange={(data) => { setScores(prev => ({ ...prev, '1.10': data.calculatedScore })); }}
              onAutoSave={async (data) => {
                setSaveStatus('saving');
                await axios.put(`/api/faculty/appraisal/kpi/1.10`, { dataInput: data, selfScore: data.calculatedScore });
                setSaveStatus('saved');
                setTimeout(() => setSaveStatus('idle'), 2000);
              }}
              onClose={() => setExpandedKpi(null)}
              // End of section I, jump to section II
              onNext={() => setExpandedKpi('2.1')}
            />
          </div>
        ) : expandedKpi === '2.1' ? (
          <div className="animate-in slide-in-from-bottom-8 duration-500">
            <ResearchPapersGrid
              initialData={appraisal?.kpiScores?.find((s: any) => s.kpiCode === '2.1')?.dataInput}
              onDataChange={(data) => { setScores(prev => ({ ...prev, '2.1': data.calculatedScore })); }}
              onAutoSave={async (data) => {
                setSaveStatus('saving');
                await axios.put(`/api/faculty/appraisal/kpi/2.1`, { dataInput: data, selfScore: data.calculatedScore });
                setSaveStatus('saved');
                setTimeout(() => setSaveStatus('idle'), 2000);
              }}
              onClose={() => setExpandedKpi(null)}
              // Switch to 2.2 logically
              onNext={() => setExpandedKpi('2.2')}
            />
          </div>
        ) : expandedKpi === '2.2' ? (
          <div className="animate-in slide-in-from-bottom-8 duration-500">
            <BooksAndConferencesGrid
              initialData={appraisal?.kpiScores?.find((s: any) => s.kpiCode === '2.2')?.dataInput}
              onDataChange={(data) => { setScores(prev => ({ ...prev, '2.2': data.calculatedScore })); }}
              onAutoSave={async (data) => {
                setSaveStatus('saving');
                await axios.put(`/api/faculty/appraisal/kpi/2.2`, { dataInput: data, selfScore: data.calculatedScore });
                setSaveStatus('saved');
                setTimeout(() => setSaveStatus('idle'), 2000);
              }}
              onClose={() => setExpandedKpi(null)}
              // Switch to 2.3 logically
              onNext={() => setExpandedKpi('2.3')}
            />
          </div>
        ) : expandedKpi === '2.3' ? (
          <div className="animate-in slide-in-from-bottom-8 duration-500">
            <FundedProjectsGrid
              initialData={appraisal?.kpiScores?.find((s: any) => s.kpiCode === '2.3')?.dataInput}
              onDataChange={(data) => { setScores(prev => ({ ...prev, '2.3': data.calculatedScore })); }}
              onAutoSave={async (data) => {
                setSaveStatus('saving');
                await axios.put(`/api/faculty/appraisal/kpi/2.3`, { dataInput: data, selfScore: data.calculatedScore });
                setSaveStatus('saved');
                setTimeout(() => setSaveStatus('idle'), 2000);
              }}
              onClose={() => setExpandedKpi(null)}
              // Switch to 2.4 logically
              onNext={() => setExpandedKpi('2.4')}
            />
          </div>
        ) : expandedKpi === '2.4' ? (
          <div className="animate-in slide-in-from-bottom-8 duration-500">
            <ConsultancyGrid
              initialData={appraisal?.kpiScores?.find((s: any) => s.kpiCode === '2.4')?.dataInput}
              onDataChange={(data) => { setScores(prev => ({ ...prev, '2.4': data.calculatedScore })); }}
              onAutoSave={async (data) => {
                setSaveStatus('saving');
                await axios.put(`/api/faculty/appraisal/kpi/2.4`, { dataInput: data, selfScore: data.calculatedScore });
                setSaveStatus('saved');
                setTimeout(() => setSaveStatus('idle'), 2000);
              }}
              onClose={() => setExpandedKpi(null)}
              // End of section II logically passes to 2.5? Wait, is 2.5 still in section 2?
              // The earlier comment "End of section II" in 2.4 was because I thought 2.4 was the end.
              onNext={() => setExpandedKpi('2.5')}
            />
          </div>
        ) : expandedKpi === '2.5' ? (
          <div className="animate-in slide-in-from-bottom-8 duration-500">
            <StudentResearchGrid
              initialData={appraisal?.kpiScores?.find((s: any) => s.kpiCode === '2.5')?.dataInput}
              onDataChange={(data) => { setScores(prev => ({ ...prev, '2.5': data.calculatedScore })); }}
              onAutoSave={async (data) => {
                setSaveStatus('saving');
                await axios.put(`/api/faculty/appraisal/kpi/2.5`, { dataInput: data, selfScore: data.calculatedScore });
                setSaveStatus('saved');
                setTimeout(() => setSaveStatus('idle'), 2000);
              }}
              onClose={() => setExpandedKpi(null)}
              onNext={() => setExpandedKpi('2.6')}
            />
          </div>
        ) : expandedKpi === '2.6' ? (
          <div className="animate-in slide-in-from-bottom-8 duration-500">
            <ProfessionalDevGrid
              initialData={appraisal?.kpiScores?.find((s: any) => s.kpiCode === '2.6')?.dataInput}
              onDataChange={(data) => { setScores(prev => ({ ...prev, '2.6': data.calculatedScore })); }}
              onAutoSave={async (data) => {
                setSaveStatus('saving');
                await axios.put(`/api/faculty/appraisal/kpi/2.6`, { dataInput: data, selfScore: data.calculatedScore });
                setSaveStatus('saved');
                setTimeout(() => setSaveStatus('idle'), 2000);
              }}
              onClose={() => setExpandedKpi(null)}
              // Still in Section II
              onNext={() => setExpandedKpi('2.7')}
            />
          </div>
        ) : expandedKpi === '2.7' ? (
          <div className="animate-in slide-in-from-bottom-8 duration-500">
            <InvitedTalksGrid
              initialData={appraisal?.kpiScores?.find((s: any) => s.kpiCode === '2.7')?.dataInput}
              onDataChange={(data) => { setScores(prev => ({ ...prev, '2.7': data.calculatedScore })); }}
              onAutoSave={async (data) => {
                setSaveStatus('saving');
                await axios.put(`/api/faculty/appraisal/kpi/2.7`, { dataInput: data, selfScore: data.calculatedScore });
                setSaveStatus('saved');
                setTimeout(() => setSaveStatus('idle'), 2000);
              }}
              onClose={() => setExpandedKpi(null)}
              // Still in Section II
              onNext={() => setExpandedKpi('2.8')}
            />
          </div>
        ) : expandedKpi === '2.8' ? (
          <div className="animate-in slide-in-from-bottom-8 duration-500">
            <ConferencesOrganisedGrid
              initialData={appraisal?.kpiScores?.find((s: any) => s.kpiCode === '2.8')?.dataInput}
              onDataChange={(data) => { setScores(prev => ({ ...prev, '2.8': data.calculatedScore })); }}
              onAutoSave={async (data) => {
                setSaveStatus('saving');
                await axios.put(`/api/faculty/appraisal/kpi/2.8`, { dataInput: data, selfScore: data.calculatedScore });
                setSaveStatus('saved');
                setTimeout(() => setSaveStatus('idle'), 2000);
              }}
              onClose={() => setExpandedKpi(null)}
              // Still in Section II
              onNext={() => setExpandedKpi('2.9')}
            />
          </div>
        ) : expandedKpi === '2.9' ? (
          <div className="animate-in slide-in-from-bottom-8 duration-500">
            <EContentGrid
              initialData={appraisal?.kpiScores?.find((s: any) => s.kpiCode === '2.9')?.dataInput}
              onDataChange={(data) => { setScores(prev => ({ ...prev, '2.9': data.calculatedScore })); }}
              onAutoSave={async (data) => {
                setSaveStatus('saving');
                await axios.put(`/api/faculty/appraisal/kpi/2.9`, { dataInput: data, selfScore: data.calculatedScore });
                setSaveStatus('saved');
                setTimeout(() => setSaveStatus('idle'), 2000);
              }}
              onClose={() => setExpandedKpi(null)}
              // Still in Section II
              onNext={() => setExpandedKpi('2.11')}
            />
          </div>
        ) : expandedKpi === '2.10' ? (
          <div className="animate-in slide-in-from-bottom-8 duration-500">
            <PatentsGrid
              initialData={appraisal?.kpiScores?.find((s: any) => s.kpiCode === '2.10')?.dataInput}
              onDataChange={(data) => { setScores(prev => ({ ...prev, '2.10': data.calculatedScore })); }}
              onAutoSave={async (data) => {
                setSaveStatus('saving');
                await axios.put(`/api/faculty/appraisal/kpi/2.10`, { dataInput: data, selfScore: data.calculatedScore });
                setSaveStatus('saved');
                setTimeout(() => setSaveStatus('idle'), 2000);
              }}
              onClose={() => setExpandedKpi(null)}
              // Still in Section II
              onNext={() => setExpandedKpi('2.11')}
            />
          </div>
        ) : expandedKpi === '2.11' ? (
          <div className="animate-in slide-in-from-bottom-8 duration-500">
            <MoUsGrid
              initialData={appraisal?.kpiScores?.find((s: any) => s.kpiCode === '2.11')?.dataInput}
              onDataChange={(data) => { setScores(prev => ({ ...prev, '2.11': data.calculatedScore })); }}
              onAutoSave={async (data) => {
                setSaveStatus('saving');
                await axios.put(`/api/faculty/appraisal/kpi/2.11`, { dataInput: data, selfScore: data.calculatedScore });
                setSaveStatus('saved');
                setTimeout(() => setSaveStatus('idle'), 2000);
              }}
              onClose={() => setExpandedKpi(null)}
              // End of Section II -> Section III
              onNext={() => setExpandedKpi('3.1')}
            />
          </div>
        ) : expandedKpi === '3.1' ? (
          <div className="animate-in slide-in-from-bottom-8 duration-500">
            <CoCurricularActivitiesGrid
              initialData={appraisal?.kpiScores?.find((s: any) => s.kpiCode === '3.1')?.dataInput}
              onDataChange={(data) => { setScores(prev => ({ ...prev, '3.1': data.calculatedScore })); }}
              onAutoSave={async (data) => {
                setSaveStatus('saving');
                await axios.put(`/api/faculty/appraisal/kpi/3.1`, { dataInput: data, selfScore: data.calculatedScore });
                setSaveStatus('saved');
                setTimeout(() => setSaveStatus('idle'), 2000);
              }}
              onClose={() => setExpandedKpi(null)}
              // Section III continues
              onNext={() => setExpandedKpi('3.2')}
            />
          </div>
        ) : expandedKpi === '3.2' ? (
          <div className="animate-in slide-in-from-bottom-8 duration-500">
            <ExtensionActivitiesGrid
              initialData={appraisal?.kpiScores?.find((s: any) => s.kpiCode === '3.2')?.dataInput}
              onDataChange={(data) => { setScores(prev => ({ ...prev, '3.2': data.calculatedScore })); }}
              onAutoSave={async (data) => {
                setSaveStatus('saving');
                await axios.put(`/api/faculty/appraisal/kpi/3.2`, { dataInput: data, selfScore: data.calculatedScore });
                setSaveStatus('saved');
                setTimeout(() => setSaveStatus('idle'), 2000);
              }}
              onClose={() => setExpandedKpi(null)}
              // Section III continues
              onNext={() => setExpandedKpi('3.3')}
            />
          </div>
        ) : expandedKpi === '3.3' ? (
          <div className="animate-in slide-in-from-bottom-8 duration-500">
            <SportsCulturalGrid
              initialData={appraisal?.kpiScores?.find((s: any) => s.kpiCode === '3.3')?.dataInput}
              onDataChange={(data) => { setScores(prev => ({ ...prev, '3.3': data.calculatedScore })); }}
              onAutoSave={async (data) => {
                setSaveStatus('saving');
                await axios.put(`/api/faculty/appraisal/kpi/3.3`, { dataInput: data, selfScore: data.calculatedScore });
                setSaveStatus('saved');
                setTimeout(() => setSaveStatus('idle'), 2000);
              }}
              onClose={() => setExpandedKpi(null)}
              // Section III continues
              onNext={() => setExpandedKpi('3.4')}
            />
          </div>
        ) : expandedKpi === '3.4' ? (
          <div className="animate-in slide-in-from-bottom-8 duration-500">
            <IndustryInteractionGrid
              initialData={appraisal?.kpiScores?.find((s: any) => s.kpiCode === '3.4')?.dataInput}
              onDataChange={(data) => { setScores(prev => ({ ...prev, '3.4': data.calculatedScore })); }}
              onAutoSave={async (data) => {
                setSaveStatus('saving');
                await axios.put(`/api/faculty/appraisal/kpi/3.4`, { dataInput: data, selfScore: data.calculatedScore });
                setSaveStatus('saved');
                setTimeout(() => setSaveStatus('idle'), 2000);
              }}
              onClose={() => setExpandedKpi(null)}
              // Section III continues
              onNext={() => setExpandedKpi('3.5')}
            />
          </div>
        ) : expandedKpi === '3.5' ? (
          <div className="animate-in slide-in-from-bottom-8 duration-500">
            <AdminResponsibilitiesGrid
              initialData={appraisal?.kpiScores?.find((s: any) => s.kpiCode === '3.5')?.dataInput}
              onDataChange={(data) => { setScores(prev => ({ ...prev, '3.5': data.calculatedScore })); }}
              onAutoSave={async (data) => {
                setSaveStatus('saving');
                await axios.put(`/api/faculty/appraisal/kpi/3.5`, { dataInput: data, selfScore: data.calculatedScore });
                setSaveStatus('saved');
                setTimeout(() => setSaveStatus('idle'), 2000);
              }}
              onClose={() => setExpandedKpi(null)}
              // Section III transitions to Section IV
              onNext={() => setExpandedKpi('4.1')}
            />
          </div>
        ) : expandedKpi === '4.1' ? (
          <div className="animate-in slide-in-from-bottom-8 duration-500">
            <UniversityContributionGrid
              initialData={appraisal?.kpiScores?.find((s: any) => s.kpiCode === '4.1')?.dataInput}
              onDataChange={(data) => { setScores(prev => ({ ...prev, '4.1': data.calculatedScore })); }}
              onAutoSave={async (data) => {
                setSaveStatus('saving');
                await axios.put(`/api/faculty/appraisal/kpi/4.1`, { dataInput: data, selfScore: data.calculatedScore });
                setSaveStatus('saved');
                setTimeout(() => setSaveStatus('idle'), 2000);
              }}
              onClose={() => setExpandedKpi(null)}
              // Section IV continues
              onNext={() => setExpandedKpi('4.2')}
            />
          </div>
        ) : expandedKpi === '4.2' ? (
          <div className="animate-in slide-in-from-bottom-8 duration-500">
            <InstituteContributionGrid
              initialData={appraisal?.kpiScores?.find((s: any) => s.kpiCode === '4.2')?.dataInput}
              onDataChange={(data) => { setScores(prev => ({ ...prev, '4.2': data.calculatedScore })); }}
              onAutoSave={async (data) => {
                setSaveStatus('saving');
                await axios.put(`/api/faculty/appraisal/kpi/4.2`, { dataInput: data, selfScore: data.calculatedScore });
                setSaveStatus('saved');
                setTimeout(() => setSaveStatus('idle'), 2000);
              }}
              onClose={() => setExpandedKpi(null)}
              // Section IV continues
              onNext={() => setExpandedKpi('4.3')}
            />
          </div>
        ) : expandedKpi === '4.3' ? (
          <div className="animate-in slide-in-from-bottom-8 duration-500">
            <TrustContributionGrid
              initialData={appraisal?.kpiScores?.find((s: any) => s.kpiCode === '4.3')?.dataInput}
              onDataChange={(data) => { setScores(prev => ({ ...prev, '4.3': data.calculatedScore })); }}
              onAutoSave={async (data) => {
                setSaveStatus('saving');
                await axios.put(`/api/faculty/appraisal/kpi/4.3`, { dataInput: data, selfScore: data.calculatedScore });
                setSaveStatus('saved');
                setTimeout(() => setSaveStatus('idle'), 2000);
              }}
              onClose={() => setExpandedKpi(null)}
              // Section IV continues
              onNext={() => setExpandedKpi('4.4')}
            />
          </div>
        ) : expandedKpi === '4.4' ? (
          <div className="animate-in slide-in-from-bottom-8 duration-500">
            <SocietyContributionGrid
              initialData={appraisal?.kpiScores?.find((s: any) => s.kpiCode === '4.4')?.dataInput}
              onDataChange={(data) => { setScores(prev => ({ ...prev, '4.4': data.calculatedScore })); }}
              onAutoSave={async (data) => {
                setSaveStatus('saving');
                await axios.put(`/api/faculty/appraisal/kpi/4.4`, { dataInput: data, selfScore: data.calculatedScore });
                setSaveStatus('saved');
                setTimeout(() => setSaveStatus('idle'), 2000);
              }}
              onClose={() => setExpandedKpi(null)}
              // Section IV continues
              onNext={() => setExpandedKpi('4.5')}
            />
          </div>
        ) : (
          <div className="animate-in fade-in duration-700">
            <AcademicLedger
              title={sectionTitle}
              data={sectionKpis}
              keyExtractor={(k) => k.code}
              onRowClick={handleRowClick}
              columns={[
                {
                  header: 'KPI Description',
                  accessor: (k) => (
                    <div className="max-w-md">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-mono text-[10px] bg-academic-paper px-1.5 py-0.5 border border-academic-border">{k.code}</span>
                        <span className="font-serif font-bold text-base">{k.title}</span>
                      </div>
                      <p className="text-xs text-academic-slate leading-relaxed">{k.description}</p>
                    </div>
                  ),
                  className: "w-1/2"
                },
                {
                  header: 'Your Input',
                  accessor: (k) => (
                    <div className="px-4">
                      {k.code === '1.1' ? (
                        <button 
                          onClick={(e) => { e.stopPropagation(); setExpandedKpi('1.1'); }}
                          className="w-full h-10 bg-academic-dark text-white text-[10px] font-bold uppercase tracking-widest rounded-sm hover:bg-academic-slate transition-all"
                        >
                          Open Ledger
                        </button>
                      ) : k.code === '1.2' ? (
                        <button
                          onClick={(e) => { e.stopPropagation(); setExpandedKpi('1.2'); }}
                          className="w-full h-10 bg-academic-dark text-white text-[10px] font-bold uppercase tracking-widest rounded-sm hover:bg-academic-slate transition-all"
                        >
                          Open Ledger
                        </button>
                      ) : k.code === '1.3' ? (
                        <button
                          onClick={(e) => { e.stopPropagation(); setExpandedKpi('1.3'); }}
                          className="w-full h-10 bg-academic-dark text-white text-[10px] font-bold uppercase tracking-widest rounded-sm hover:bg-academic-slate transition-all"
                        >
                          Open Ledger
                        </button>
                      ) : k.code === '1.4' ? (
                        <button
                          onClick={(e) => { e.stopPropagation(); setExpandedKpi('1.4'); }}
                          className="w-full h-10 bg-academic-dark text-white text-[10px] font-bold uppercase tracking-widest rounded-sm hover:bg-academic-slate transition-all"
                        >
                          Open Ledger
                        </button>
                      ) : k.code === '1.5' ? (
                        <button
                          onClick={(e) => { e.stopPropagation(); setExpandedKpi('1.5'); }}
                          className="w-full h-10 bg-academic-dark text-white text-[10px] font-bold uppercase tracking-widest rounded-sm hover:bg-academic-slate transition-all"
                        >
                          Open Ledger
                        </button>
                      ) : k.code === '1.6' ? (
                        <button
                          onClick={(e) => { e.stopPropagation(); setExpandedKpi('1.6'); }}
                          className="w-full h-10 bg-academic-dark text-white text-[10px] font-bold uppercase tracking-widest rounded-sm hover:bg-academic-slate transition-all"
                        >
                          Open Ledger
                        </button>
                      ) : k.code === '1.7' ? (
                        <button
                          onClick={(e) => { e.stopPropagation(); setExpandedKpi('1.7'); }}
                          className="w-full h-10 bg-academic-dark text-white text-[10px] font-bold uppercase tracking-widest rounded-sm hover:bg-academic-slate transition-all"
                        >
                          Open Ledger
                        </button>
                      ) : k.code === '1.8' ? (
                        <button
                          onClick={(e) => { e.stopPropagation(); setExpandedKpi('1.8'); }}
                          className="w-full h-10 bg-academic-dark text-white text-[10px] font-bold uppercase tracking-widest rounded-sm hover:bg-academic-slate transition-all"
                        >
                          Open Ledger
                        </button>
                      ) : k.code === '1.9' ? (
                        <button
                          onClick={(e) => { e.stopPropagation(); setExpandedKpi('1.9'); }}
                          className="w-full h-10 bg-academic-dark text-white text-[10px] font-bold uppercase tracking-widest rounded-sm hover:bg-academic-slate transition-all"
                        >
                          Open Ledger
                        </button>
                      ) : k.code === '1.10' ? (
                        <button
                          onClick={(e) => { e.stopPropagation(); setExpandedKpi('1.10'); }}
                          className="w-full h-10 bg-academic-dark text-white text-[10px] font-bold uppercase tracking-widest rounded-sm hover:bg-academic-slate transition-all"
                        >
                          Open Ledger
                        </button>
                      ) : k.code === '2.1' ? (
                        <button
                          onClick={(e) => { e.stopPropagation(); setExpandedKpi('2.1'); }}
                          className="w-full h-10 bg-academic-dark text-white text-[10px] font-bold uppercase tracking-widest rounded-sm hover:bg-academic-slate transition-all"
                        >
                          Open Ledger
                        </button>
                      ) : k.code === '2.2' ? (
                        <button
                          onClick={(e) => { e.stopPropagation(); setExpandedKpi('2.2'); }}
                          className="w-full h-10 bg-academic-dark text-white text-[10px] font-bold uppercase tracking-widest rounded-sm hover:bg-academic-slate transition-all"
                        >
                          Open Ledger
                        </button>
                      ) : k.code === '2.3' ? (
                        <button
                          onClick={(e) => { e.stopPropagation(); setExpandedKpi('2.3'); }}
                          className="w-full h-10 bg-academic-dark text-white text-[10px] font-bold uppercase tracking-widest rounded-sm hover:bg-academic-slate transition-all"
                        >
                          Open Ledger
                        </button>
                      ) : k.code === '2.4' ? (
                        <button
                          onClick={(e) => { e.stopPropagation(); setExpandedKpi('2.4'); }}
                          className="w-full h-10 bg-academic-dark text-white text-[10px] font-bold uppercase tracking-widest rounded-sm hover:bg-academic-slate transition-all"
                        >
                          Open Ledger
                        </button>
                      ) : k.code === '2.5' ? (
                        <button
                          onClick={(e) => { e.stopPropagation(); setExpandedKpi('2.5'); }}
                          className="w-full h-10 bg-academic-dark text-white text-[10px] font-bold uppercase tracking-widest rounded-sm hover:bg-academic-slate transition-all"
                        >
                          Open Ledger
                        </button>
                      ) : k.code === '2.6' ? (
                        <button
                          onClick={(e) => { e.stopPropagation(); setExpandedKpi('2.6'); }}
                          className="w-full h-10 bg-academic-dark text-white text-[10px] font-bold uppercase tracking-widest rounded-sm hover:bg-academic-slate transition-all"
                        >
                          Open Ledger
                        </button>
                      ) : k.code === '2.7' ? (
                        <button
                          onClick={(e) => { e.stopPropagation(); setExpandedKpi('2.7'); }}
                          className="w-full h-10 bg-academic-dark text-white text-[10px] font-bold uppercase tracking-widest rounded-sm hover:bg-academic-slate transition-all"
                        >
                          Open Ledger
                        </button>
                      ) : k.code === '2.8' ? (
                        <button
                          onClick={(e) => { e.stopPropagation(); setExpandedKpi('2.8'); }}
                          className="w-full h-10 bg-academic-dark text-white text-[10px] font-bold uppercase tracking-widest rounded-sm hover:bg-academic-slate transition-all"
                        >
                          Open Ledger
                        </button>
                      ) : k.code === '2.9' ? (
                        <button
                          onClick={(e) => { e.stopPropagation(); setExpandedKpi('2.9'); }}
                          className="w-full h-10 bg-academic-dark text-white text-[10px] font-bold uppercase tracking-widest rounded-sm hover:bg-academic-slate transition-all"
                        >
                          Open Ledger
                        </button>
                      ) : k.code === '2.10' ? (
                        <button
                          onClick={(e) => { e.stopPropagation(); setExpandedKpi('2.10'); }}
                          className="w-full h-10 bg-academic-dark text-white text-[10px] font-bold uppercase tracking-widest rounded-sm hover:bg-academic-slate transition-all"
                        >
                          Open Ledger
                        </button>
                      ) : k.code === '2.11' ? (
                        <button
                          onClick={(e) => { e.stopPropagation(); setExpandedKpi('2.11'); }}
                          className="w-full h-10 bg-academic-dark text-white text-[10px] font-bold uppercase tracking-widest rounded-sm hover:bg-academic-slate transition-all"
                        >
                          Open Ledger
                        </button>
                      ) : k.code === '3.1' ? (
                        <button
                          onClick={(e) => { e.stopPropagation(); setExpandedKpi('3.1'); }}
                          className="w-full h-10 bg-academic-dark text-white text-[10px] font-bold uppercase tracking-widest rounded-sm hover:bg-academic-slate transition-all"
                        >
                          Open Ledger
                        </button>
                      ) : k.code === '3.2' ? (
                        <button
                          onClick={(e) => { e.stopPropagation(); setExpandedKpi('3.2'); }}
                          className="w-full h-10 bg-academic-dark text-white text-[10px] font-bold uppercase tracking-widest rounded-sm hover:bg-academic-slate transition-all"
                        >
                          Open Ledger
                        </button>
                      ) : k.code === '3.3' ? (
                        <button
                          onClick={(e) => { e.stopPropagation(); setExpandedKpi('3.3'); }}
                          className="w-full h-10 bg-academic-dark text-white text-[10px] font-bold uppercase tracking-widest rounded-sm hover:bg-academic-slate transition-all"
                        >
                          Open Ledger
                        </button>
                      ) : k.code === '3.4' ? (
                        <button
                          onClick={(e) => { e.stopPropagation(); setExpandedKpi('3.4'); }}
                          className="w-full h-10 bg-academic-dark text-white text-[10px] font-bold uppercase tracking-widest rounded-sm hover:bg-academic-slate transition-all"
                        >
                          Open Ledger
                        </button>
                      ) : k.code === '3.5' ? (
                        <button
                          onClick={(e) => { e.stopPropagation(); setExpandedKpi('3.5'); }}
                          className="w-full h-10 bg-academic-dark text-white text-[10px] font-bold uppercase tracking-widest rounded-sm hover:bg-academic-slate transition-all"
                        >
                          Open Ledger
                        </button>
                      ) : k.code === '4.1' ? (
                        <button
                          onClick={(e) => { e.stopPropagation(); setExpandedKpi('4.1'); }}
                          className="w-full h-10 bg-academic-dark text-white text-[10px] font-bold uppercase tracking-widest rounded-sm hover:bg-academic-slate transition-all"
                        >
                          Open Ledger
                        </button>
                      ) : k.code === '4.2' ? (
                        <button
                          onClick={(e) => { e.stopPropagation(); setExpandedKpi('4.2'); }}
                          className="w-full h-10 bg-academic-dark text-white text-[10px] font-bold uppercase tracking-widest rounded-sm hover:bg-academic-slate transition-all"
                        >
                          Open Ledger
                        </button>
                      ) : k.code === '4.3' ? (
                        <button
                          onClick={(e) => { e.stopPropagation(); setExpandedKpi('4.3'); }}
                          className="w-full h-10 bg-academic-dark text-white text-[10px] font-bold uppercase tracking-widest rounded-sm hover:bg-academic-slate transition-all"
                        >
                          Open Ledger
                        </button>
                      ) : k.code === '4.4' ? (
                        <button
                          onClick={(e) => { e.stopPropagation(); setExpandedKpi('4.4'); }}
                          className="w-full h-10 bg-academic-dark text-white text-[10px] font-bold uppercase tracking-widest rounded-sm hover:bg-academic-slate transition-all"
                        >
                          Open Ledger
                        </button>
                      ) : (
                        <Input
                          disabled={!isDraft}
                          className="h-10 text-center font-bold border-academic-border focus:ring-academic-dark"
                          value={inputs[k.code] || ''}
                          onChange={(e) => handleInputChange(k.code, e.target.value, k.max)}
                          onBlur={() => saveKpiData(k.code)}
                        />
                      )}
                      <p className="text-[9px] text-center mt-2 text-academic-slate italic">{k.formulaDesc}</p>
                    </div>
                  ),
                  className: "w-[150px]"
                },
                {
                  header: 'Self Score',
                  accessor: (k) => (
                    <div className="text-center">
                      <span className="text-2xl font-serif font-black text-academic-dark">{scores[k.code] || 0}</span>
                      <span className="text-[9px] block font-bold text-academic-slate mt-1 italic">Max: {k.max}</span>
                    </div>
                  ),
                  className: "w-[100px]"
                },
                {
                  header: 'Supporting Evidence',
                  accessor: () => (
                    <button disabled={!isDraft} className="text-[10px] font-bold uppercase tracking-wider text-academic-gold hover:text-academic-dark flex items-center gap-1">
                      📎 Upload Proof
                    </button>
                  ),
                  className: "w-[150px]"
                }
              ]}
            />
          </div>
        )}
      </div>

      <ConfirmationModal
        isOpen={modalOpen}
        state={modalState as any}
        onClose={() => setModalOpen(false)}
        onConfirm={handleFinalCommit}
        errorMessage={modalError}
      />
    </DashboardLayout>
  );
}
