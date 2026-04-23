import { useEffect, useState, useCallback } from 'react';
import axios, { AxiosError } from 'axios';
import { useAuth } from '@/context/AuthContext';
import { KPI_DATA } from '../../data/kpiDefinitions';
import { DashboardLayout } from '@/components/dashboard/DashboardLayout';

import { KPIAppraisalProgress } from '@/components/dashboard/KPIAppraisalProgress';
import { AppraisalForm } from '@/components/dashboard/AppraisalForm';
import { ConfirmationModal } from '@/components/dashboard/ConfirmationModal';
import { KpiModalWrapper } from '@/components/kpi-forms/KpiModalWrapper';
import { getNextKpiCode, getPreviousKpiCode, KpiCode } from '@/components/kpi-forms/types';
import { FacultyIntelligenceCard } from '@/components/dashboard/FacultyIntelligenceCard';
import { EvidenceUploadModal } from '@/components/dashboard/EvidenceUploadModal';
import {
  BookOpen,
  FlaskConical,
  Users,
  Award,
  LayoutDashboard,
  History,
  FileText,
  Send,
  CheckCircle2,
  AlertTriangle} from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  Chart as ChartJS,
  RadialLinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend,
} from 'chart.js';
import { Radar } from 'react-chartjs-2';

ChartJS.register(
  RadialLinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend
);

const NAV_ITEMS = [
  { label: 'Overview', href: '/faculty/dashboard', icon: LayoutDashboard },
  { label: 'Past Cycles', href: '/faculty/history', icon: History },
  { label: 'Guidelines', href: '/faculty/guidelines', icon: FileText },
];

interface SectionMax {
  s1: number;
  s2: number;
  s3: number;
  s4: number;
  s5: number;
}

export default function FacultyDashboard() {
  const [appraisal, setAppraisal] = useState<any>(null);
  const [sectionMax, setSectionMax] = useState<SectionMax | null>(null);
  const [loading, setLoading] = useState(true);
  const [expandedKpi, setExpandedKpi] = useState<string | null>(null);
  const { user } = useAuth();

  const [scores, setScores] = useState<Record<string, number>>({});
  const [inputs, setInputs] = useState<Record<string, string>>({});
  const [remarks, setRemarks] = useState<Record<string, string>>({});

  const [activeSection, setActiveSection] = useState(1);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [saveError, setSaveError] = useState<string | null>(null);

  // Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [modalState, setModalState] = useState<'confirm' | 'submitting' | 'success' | 'error'>('confirm');
  const [modalError, setModalError] = useState('');

  // Evidence Modal State
  const [evidenceModalOpen, setEvidenceModalOpen] = useState(false);
  const [activeEvidenceKpi, setActiveEvidenceKpi] = useState<KpiCode | null>(null);

  // AI Insights are now handled by the FacultyIntelligenceCard component

  useEffect(() => {
    const fetchAppraisal = async () => {
      try {
        const res = await axios.get('/api/faculty/appraisal');
        setAppraisal(res.data.appraisal);
        if (res.data.sectionMax) {
          setSectionMax(res.data.sectionMax);
        }
        if (res.data.appraisal?.kpiScores) {
          const lScores: Record<string, number> = {};
          const lInputs: Record<string, string> = {};
          const lRemarks: Record<string, string> = {};
          res.data.appraisal.kpiScores.forEach((k: any) => {
            lScores[k.kpiCode] = k.selfScore || 0;
            const di = typeof k.dataInput === 'string' ? JSON.parse(k.dataInput || '{}') : k.dataInput;
            lInputs[k.kpiCode] = di?.value || (di?.rows ? `${di.rows.length} entry(s)` : '');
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

  const refreshAppraisalFiles = async () => {
    try {
      const res = await axios.get('/api/faculty/appraisal');
      setAppraisal(res.data.appraisal);
    } catch (err) {
      console.error('Failed to refresh files', err);
    }
  };

  const getSectionTotal = useCallback((section: number): number => {
    const sectionKpis = KPI_DATA.filter(k => k.section === section);
    const sum = sectionKpis.reduce((acc, k) => acc + (scores[k.code] || 0), 0);
    const max = sectionMax ?
      (section === 1 ? sectionMax.s1 : section === 2 ? sectionMax.s2 : section === 3 ? sectionMax.s3 : section === 4 ? sectionMax.s4 : sectionMax.s5) :
      [0, 125, 50, 50, 30][section];
    return Math.min(sum, max);
  }, [scores, sectionMax]);

  const getGrandTotal = useCallback(() => {
    return getSectionTotal(1) + getSectionTotal(2) + getSectionTotal(3) + getSectionTotal(4);
  }, [getSectionTotal]);

  // Optimistic update with rollback on error
  const handleKpiSave = useCallback(async (kpiCode: string, data: any) => {
    const previousScore = scores[kpiCode];
    const previousInputs = { ...inputs };

    // Optimistic update - show immediate feedback
    setScores(prev => ({ ...prev, [kpiCode]: data.calculatedScore }));
    setInputs(prev => ({ ...prev, [kpiCode]: `${data.rows?.length || 0} entry(s)` }));
    setSaveStatus('saving');
    setSaveError(null);

    try {
      const res = await axios.put(`/api/faculty/appraisal/kpi/${kpiCode}`, {
        dataInput: data,
        selfScore: data.calculatedScore,
      });

      // Use server-returned computedScore
      const finalScore = res.data.computedScore !== undefined ? res.data.computedScore : data.calculatedScore;
      
      setScores(prev => ({ ...prev, [kpiCode]: finalScore }));
      
      // Update inputs string for the side progress tracker
      const displayValue = data.rows ? `${data.rows.length} entry(s)` : (data.value || 'Completed');
      setInputs(prev => ({ ...prev, [kpiCode]: displayValue }));

      // Deep update of the appraisal object to ensure modal re-opens with latest data
      setAppraisal((prev: any) => {
        if (!prev) return prev;
        const newKpiScores = [...(prev.kpiScores || [])];
        const index = newKpiScores.findIndex((s: any) => s.kpiCode === kpiCode);
        
        if (index !== -1) {
          newKpiScores[index] = { 
            ...newKpiScores[index], 
            dataInput: data, 
            selfScore: finalScore 
          };
        } else {
          newKpiScores.push({ 
            kpiCode, 
            dataInput: data, 
            selfScore: finalScore,
            evidenceFiles: [] 
          });
        }
        
        return { ...prev, kpiScores: newKpiScores };
      });
      
      setSaveStatus('saved');
      setSaveError(null);

      // Clear success message after 2 seconds
      setTimeout(() => setSaveStatus('idle'), 2000);
    } catch (error) {
      // Rollback on failure
      setScores(prev => ({ ...prev, [kpiCode]: previousScore }));
      setInputs(previousInputs);
      setSaveStatus('error');
      setSaveError(error instanceof AxiosError ? error.response?.data?.error || 'Save failed' : 'Save failed');

      // Clear error after 5 seconds
      setTimeout(() => {
        setSaveStatus('idle');
        setSaveError(null);
      }, 5000);

      console.error('KPI save error:', error);
    }
  }, [scores, inputs]);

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
      '2.1','2.2','2.3','2.4','2.5','2.6','2.7','2.8','2.9','2.10','2.11',
      '3.1','3.2','3.3','3.4','3.5',
      '4.1','4.2','4.3','4.4'
    ].includes(k.code)) {
      setExpandedKpi(k.code);
    }
  };

  const handleNextKpi = () => {
    if (expandedKpi) {
      const next = getNextKpiCode(expandedKpi as KpiCode);
      if (next) setExpandedKpi(next);
    }
  };

  const handlePreviousKpi = () => {
    if (expandedKpi) {
      const prev = getPreviousKpiCode(expandedKpi as KpiCode);
      if (prev) setExpandedKpi(prev);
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
      {/* Toast Notifications */}
      {saveStatus === 'saved' && (
        <div className="fixed top-4 right-4 z-50 animate-in fade-in slide-in-from-top-4 duration-300">
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-sm shadow-lg flex items-center gap-3">
            <CheckCircle2 size={18} />
            <span className="text-xs font-bold uppercase tracking-wider">KPI saved successfully</span>
          </div>
        </div>
      )}
      {saveStatus === 'error' && saveError && (
        <div className="fixed top-4 right-4 z-50 animate-in fade-in slide-in-from-top-4 duration-300">
          <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-sm shadow-lg flex items-center gap-3">
            <AlertTriangle size={18} />
            <span className="text-xs font-bold uppercase tracking-wider">{saveError}</span>
          </div>
        </div>
      )}

      {/* HUD AREA */}
      {!expandedKpi && (
        <div className="flex flex-col lg:flex-row gap-8 mb-10 animate-in fade-in slide-in-from-top-4 duration-500">
          <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* COMBINED PROFILE & TOTAL SCORE */}
            {(() => {
              const isSubmitted = ['SUBMITTED','HOD_REVIEW','DEAN_REVIEW','APPROVED','LOCKED'].includes(appraisal?.status);

              return (
                <div className="relative overflow-hidden rounded-sm border p-6 flex flex-col justify-between bg-white border-[#e8e0d4] shadow-sm" style={{ minHeight: 180 }}>
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-academic-slate/60 mb-1">Faculty Profile</p>
                      <p className="text-[10px] font-bold uppercase tracking-widest text-[#1a2744]">
                        {isSubmitted ? 'Locked for Review' : 'Active Appraisal'}
                      </p>
                    </div>
                    <Users size={18} className="text-[#8a8174]" />
                  </div>

                  <div className="flex items-center gap-5 mt-3">
                    <div className="h-14 w-14 bg-[#f8f5f0] border border-[#e8e0d4] rounded-full flex items-center justify-center shrink-0">
                      <span className="font-serif text-2xl font-bold text-academic-dark">
                         {user?.fullName ? user.fullName.charAt(0).toUpperCase() : 'F'}
                      </span>
                    </div>
                    
                    <div className="flex flex-col">
                      <h2 className="font-serif text-lg font-bold text-academic-dark leading-tight line-clamp-1">{user?.fullName || 'Faculty Member'}</h2>
                      <p className="text-[10px] font-bold text-academic-gold tracking-[0.15em] mt-1 uppercase">{user?.designation || 'Faculty'}</p>
                      <p className="text-[10px] text-academic-slate mt-0.5 font-mono tracking-wider">ID: {user?.employeeId || 'N/A'}</p>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-[#e8e0d4] flex items-end justify-between">
                    <div>
                      <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-academic-slate/60 mb-1">Current Appraisal Total</p>
                      <div className="flex items-baseline gap-1">
                        <span className="font-serif text-3xl font-bold text-academic-dark leading-none">{getGrandTotal()}</span>
                        <span className="text-xs font-bold text-academic-slate">/ 300</span>
                      </div>
                    </div>
                    <Award size={24} className="text-academic-gold opacity-50 mb-1" />
                  </div>
                </div>
              );
            })()}

            {/* AI GROWTH INSIGHTS - Always visible to allow on-demand insights */}
            <FacultyIntelligenceCard 
              appraisalId={appraisal?.id || null} 
              facultyName={user?.fullName || null}
              status={appraisal?.status}
              isFaculty={true}
              className="min-h-[180px]"
            />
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

        {/* Dynamic KPI Modal Wrapper - replaces 500+ lines of conditionals */}
        {expandedKpi ? (
          <KpiModalWrapper
            kpiCode={expandedKpi}
            initialData={appraisal?.kpiScores?.find((s: any) => s.kpiCode === expandedKpi)?.dataInput}
            onDataChange={(data: any) => {
              // Update local state for real-time preview (formulas are frontend source of truth)
              const kpi = KPI_DATA.find(k => k.code === expandedKpi);
              if (kpi) {
                setScores(prev => ({ ...prev, [expandedKpi]: data.calculatedScore }));
              }
            }}
            onAutoSave={(data: any) => handleKpiSave(expandedKpi, data)}
            onClose={() => setExpandedKpi(null)}
            onNext={handleNextKpi}
            onPrevious={handlePreviousKpi}
            onEvidence={() => {
              setActiveEvidenceKpi(expandedKpi as KpiCode);
              setEvidenceModalOpen(true);
            }}
            isReadOnly={!isDraft}
          />
        ) : (
          <div className="animate-in fade-in duration-700">
            <AppraisalForm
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
                      <button
                        onClick={(e) => { e.stopPropagation(); setExpandedKpi(k.code); }}
                        className="w-full h-10 bg-academic-dark text-white text-[10px] font-bold uppercase tracking-widest rounded-sm hover:bg-academic-slate transition-all"
                      >
                        Open Form
                      </button>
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
                  accessor: (k) => (
                    <button 
                      disabled={!isDraft} 
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveEvidenceKpi(k.code as KpiCode);
                        setEvidenceModalOpen(true);
                      }}
                      className="text-[10px] font-bold uppercase tracking-wider text-academic-gold hover:text-academic-dark flex items-center gap-1 disabled:opacity-50"
                    >
                      Upload Proof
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

      {activeEvidenceKpi && appraisal && (
        <EvidenceUploadModal
          isOpen={evidenceModalOpen}
          onClose={() => setEvidenceModalOpen(false)}
          kpiCode={activeEvidenceKpi}
          kpiTitle={KPI_DATA.find(k => k.code === activeEvidenceKpi)?.title || ''}
          appraisalId={appraisal.id}
          existingFiles={appraisal.kpiScores?.find((s: any) => s.kpiCode === activeEvidenceKpi)?.evidenceFiles || []}
          isReadOnly={!isDraft}
          onUploadSuccess={refreshAppraisalFiles}
        />
      )}
    </DashboardLayout>
  );
}
