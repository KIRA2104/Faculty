import { useEffect, useState, useCallback } from 'react';
import axios, { AxiosError } from 'axios';
import { Navigate } from 'react-router-dom';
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
import { BulkEvidenceModal } from '@/components/dashboard/BulkEvidenceModal';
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
  AlertTriangle,
  Upload} from 'lucide-react';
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
  const [noActiveCycle, setNoActiveCycle] = useState(false);
  const [sectionMax, setSectionMax] = useState<SectionMax | null>(null);
  const [loading, setLoading] = useState(true);
  const [kpis, setKpis] = useState<any[]>([]);
  const [expandedKpi, setExpandedKpi] = useState<string | null>(null);
  const { user } = useAuth();

  const [scores, setScores] = useState<Record<string, number>>({});
  const [inputs, setInputs] = useState<Record<string, string>>({});
  const [ ,setRemarks] = useState<Record<string, string>>({});

  const [activeSection, setActiveSection] = useState(1);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [saveError, setSaveError] = useState<string | null>(null);

  // Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [modalState, setModalState] = useState<'confirm' | 'submitting' | 'success' | 'error'>('confirm');
  const [modalError, setModalError] = useState('');

  // Evidence Modal State
  const [evidenceModalOpen, setEvidenceModalOpen] = useState(false);
  const [bulkEvidenceOpen, setBulkEvidenceOpen] = useState(false);
  const [activeEvidenceKpi, setActiveEvidenceKpi] = useState<KpiCode | null>(null);

  // AI Insights are now handled by the FacultyIntelligenceCard component

  useEffect(() => {
    const fetchData = async () => {
      let appraisalRequestCompleted = false;
      try {
        const appraisalRes = await axios.get('/api/faculty/appraisal');
        appraisalRequestCompleted = true;
        if (!appraisalRes.data.appraisal) {
          setNoActiveCycle(true);
          return;
        }
        setNoActiveCycle(false);
        setAppraisal(appraisalRes.data.appraisal);
        if (appraisalRes.data.sectionMax) setSectionMax(appraisalRes.data.sectionMax);

        const kpisRes = await axios.get('/api/config/kpis');

        const mergedKpis = kpisRes.data.map((bk: any) => {
          const localDef = KPI_DATA.find(lk => lk.code === bk.kpiCode);
          return {
            ...localDef,
            ...bk,
            code: bk.kpiCode,
            title: bk.name,
            max: bk.maxMarks,
            section: bk.sectionNumber
          };
        });
        setKpis(mergedKpis.filter((k: any) => k.section <= 4));

        if (appraisalRes.data.appraisal?.kpiScores) {
          const lScores: Record<string, number> = {};
          const lInputs: Record<string, string> = {};
          const lRemarks: Record<string, string> = {};
          appraisalRes.data.appraisal.kpiScores.forEach((k: any) => {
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
        if (!appraisalRequestCompleted && axios.isAxiosError(err) && err.response?.status === 404) {
          setAppraisal(null);
          setNoActiveCycle(true);
          return;
        }
        console.error('Failed to fetch dashboard data', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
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
    const sectionKpis = kpis.filter(k => k.section === section);
    const rawSum = sectionKpis.reduce((acc, k) => acc + (scores[k.code] || 0), 0);
    
    // DYNAMIC RAW MAX: Sum only the active KPIs for this section
    const rawMax = sectionKpis.reduce((acc, k) => acc + (k.max || 0), 0);
    if (rawMax === 0) return 0;
    
    const designationMax = sectionMax ?
      (section === 1 ? sectionMax.s1 : section === 2 ? sectionMax.s2 : section === 3 ? sectionMax.s3 : section === 4 ? sectionMax.s4 : sectionMax.s5) :
      rawMax;

    // SCALING FORMULA: (Raw Score / Dynamic Raw Max) * Designation Weightage
    return Math.round((Math.min(rawSum, rawMax) / rawMax) * designationMax);
  }, [kpis, scores, sectionMax]);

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
      setModalError(err.response?.data?.message || err.response?.data?.error || 'Submission failed.');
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
  if (noActiveCycle) return <Navigate to="/faculty/history" replace />;

  const isDraft = appraisal?.status === 'DRAFT';
  const sectionKpis = kpis.filter(k => k.section === activeSection);
  const sectionTitle = [
    '',
    'I: Teaching Performance',
    'II: Research & Innovation',
    'III: Co-curricular & Outreach',
    'IV: University Contributions',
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
                <div className="relative overflow-hidden rounded-sm border p-6 flex flex-col justify-between bg-white border-academic-border shadow-sm group" style={{ minHeight: 180 }}>
                  {/* Watermark removed */}
                  <div className="flex items-start justify-between relative z-10">
                    <div>
                      <p className="text-[9px] font-black uppercase tracking-[0.2em] text-academic-slate/60 mb-1">Faculty Dossier</p>
                      <p className="text-[10px] font-bold uppercase tracking-widest text-academic-dark">
                        {isSubmitted ? 'MIT-ADT Locked for Review' : 'MIT-ADT Active Appraisal'}
                      </p>
                    </div>
                    <Users size={18} className="text-academic-gold" />
                  </div>

                  <div className="flex items-center gap-5 mt-3">
                    <div className="h-14 w-14 bg-mit-gradient border border-white/10 rounded-sm flex items-center justify-center shrink-0 shadow-lg">
                      <span className="font-sans text-2xl font-black text-white uppercase">
                         {user?.fullName ? user.fullName.charAt(0).toUpperCase() : 'F'}
                      </span>
                    </div>
                    
                    <div className="flex flex-col">
                      <h2 className="font-serif text-lg font-bold text-academic-dark leading-tight line-clamp-1">{user?.fullName || 'Faculty Member'}</h2>
                      <p className="text-[10px] font-bold text-academic-gold tracking-[0.15em] mt-1 uppercase whitespace-nowrap">{user?.designation || 'Faculty'}</p>
                      <p className="text-[10px] text-academic-slate mt-0.5 font-mono tracking-wider">ID: {user?.employeeId || 'N/A'}</p>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-academic-border flex items-end justify-between">
                    <div>
                      <p className="text-[9px] font-black uppercase tracking-[0.2em] text-academic-slate/60 mb-1">Cumulative Assessment</p>
                      <div className="flex items-baseline gap-1">
                        <span className="text-3xl font-black text-academic-dark leading-none">{getGrandTotal()}</span>
                        <span className="text-xs font-bold text-academic-gold">/ 300</span>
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
          <div className="flex flex-col gap-6 border-b border-academic-border pb-8 animate-in fade-in slide-in-from-left-4 duration-500">
            {/* SECTION NAVBAR */}
            <div className="flex flex-wrap lg:flex-nowrap gap-3 items-stretch">
              {[
                { id: 1, label: 'Teaching', icon: BookOpen },
                { id: 2, label: 'Research', icon: FlaskConical },
                { id: 3, label: 'Outreach', icon: Users },
                { id: 4, label: 'Service', icon: Award }
              ].map(section => {
                const currentScore = getSectionTotal(section.id);

                return (
                  <button
                    key={section.id}
                    onClick={() => setActiveSection(section.id)}
                    className={cn(
                      "flex-1 flex flex-col gap-2 p-4 rounded-sm text-[10px] font-bold uppercase tracking-wider transition-all border min-w-[140px] justify-center",
                      activeSection === section.id
                        ? "bg-mit-gradient text-white border-transparent shadow-lg"
                        : "bg-white text-academic-slate border-academic-border hover:bg-academic-paper"
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <section.icon size={14} className={activeSection === section.id ? "text-academic-gold" : ""} />
                      <span>{section.label}</span>
                    </div>
                    <span className={cn(
                      "text-[9px] mt-1 tracking-tight font-medium text-left pl-6",
                      activeSection === section.id ? "text-academic-gold/80" : "text-academic-slate/60"
                    )}>
                      Score: {currentScore} / {sectionMax ? (section.id === 1 ? sectionMax.s1 : section.id === 2 ? sectionMax.s2 : section.id === 3 ? sectionMax.s3 : section.id === 4 ? sectionMax.s4 : sectionMax.s5) : '...'}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* ACTION CENTER */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-academic-paper/30 p-4 rounded-sm border border-academic-border">
              <div className="flex flex-col gap-1">
                <span className="text-[9px] font-black uppercase tracking-[0.2em] text-academic-slate/40">Appraisal Action Center</span>
                <div className="flex items-center gap-4">
                  {saveStatus === 'saving' && <span className="text-[10px] font-bold text-academic-gold uppercase animate-pulse">Syncing with Registry...</span>}
                  {saveStatus === 'saved' && <span className="text-[10px] font-bold text-emerald-600 uppercase">Registry Entry Verified</span>}
                </div>
              </div>
              
              <div className="flex items-center gap-3">
                {isDraft ? (
                  <>
                    <button
                      onClick={() => setBulkEvidenceOpen(true)}
                      className="h-10 px-6 bg-white border border-academic-border text-academic-dark rounded-sm text-[10px] font-bold uppercase tracking-widest shadow-sm flex items-center justify-center gap-2 hover:bg-academic-paper transition-all group"
                    >
                      <Upload size={14} className="text-academic-gold group-hover:scale-110 transition-transform" />
                      Evidence Library
                    </button>
                    <button
                      onClick={handleRequestSubmit}
                      className="h-10 px-8 bg-orange-gradient text-white rounded-sm text-[10px] font-bold uppercase tracking-widest shadow-lg flex items-center justify-center gap-2 transition-all active:scale-95 group"
                    >
                      <Send size={14} className="group-hover:translate-x-1 transition-transform" />
                      Commit Final Submission
                    </button>
                  </>
                ) : (
                  <div className="h-10 px-6 bg-academic-dark/5 border border-dashed border-academic-border rounded-sm flex items-center justify-center gap-2">
                    <CheckCircle2 size={14} className="text-academic-slate/40" />
                    <span className="text-[10px] font-bold text-academic-slate/40 uppercase tracking-widest">Appraisal Dossier Locked</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Dynamic KPI Modal Wrapper - replaces 500+ lines of conditionals */}
        {expandedKpi ? (
          <KpiModalWrapper
            kpiCode={expandedKpi}
            initialData={appraisal?.kpiScores?.find((s: any) => s.kpiCode === expandedKpi)?.dataInput}
            evidenceCount={appraisal?.kpiScores?.find((s: any) => s.kpiCode === expandedKpi)?.evidenceFiles?.length || 0}
            onDataChange={(data: any) => {
              // Update local state for real-time preview (formulas are frontend source of truth)
              const kpi = kpis.find(k => k.code === expandedKpi);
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
              keyExtractor={(k: any) => k.code}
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
                      <span className="text-2xl font-black text-academic-dark">{scores[k.code] || 0}</span>
                      <span className="text-[9px] block font-bold text-academic-gold mt-1 italic">Max: {k.max}</span>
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
            
            {/* OFFICIAL SCALING FORMULA DISPLAY */}
            <div className="mt-6 p-6 border-t border-academic-border bg-white shadow-xl rounded-sm">
                {(() => {
                    const sectionKpis = kpis.filter(k => k.section === activeSection);
                    const dynamicRawMax = sectionKpis.reduce((acc, k) => acc + (k.max || 0), 0);
                    const weightage = sectionMax ? 
                        (activeSection === 1 ? sectionMax.s1 : activeSection === 2 ? sectionMax.s2 : activeSection === 3 ? sectionMax.s3 : activeSection === 4 ? sectionMax.s4 : sectionMax.s5) : 
                        dynamicRawMax;

                    return (
                        <div className="flex justify-between items-end mb-4">
                            <div>
                                <h4 className="text-[10px] font-bold uppercase tracking-widest text-academic-slate/40 mb-2">Metric Derivation</h4>
                                <div className="text-xl font-bold text-academic-dark">
                                    {`=(SUM(Sec${activeSection}_scores) / ${dynamicRawMax}) * ${weightage}`}
                                </div>
                            </div>
                            <div className="text-right">
                                <p className="text-[9px] font-bold uppercase text-academic-gold mb-1">Section {activeSection} Weighted Points</p>
                                <p className="text-4xl font-black text-academic-dark">
                                   {getSectionTotal(activeSection)} <span className="text-base font-normal text-academic-slate italic">/ {weightage}</span>
                                </p>
                            </div>
                        </div>
                    );
                })()}
                <div className="p-3 bg-academic-paper/50 rounded-sm border border-dashed border-academic-border text-[10px] text-academic-slate italic">
                    Note: Your Raw Score is scaled based on your Designation ({appraisal?.faculty?.designation || user?.designation || 'Staff'}) weightage as per institutional appraisal standards.
                </div>
            </div>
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
          kpiTitle={kpis.find(k => k.code === activeEvidenceKpi)?.title || ''}
          appraisalId={appraisal.id}
          existingFiles={appraisal.kpiScores?.find((s: any) => s.kpiCode === activeEvidenceKpi)?.evidenceFiles || []}
          isReadOnly={!isDraft}
          onUploadSuccess={refreshAppraisalFiles}
        />
      )}

      {appraisal && (
        <BulkEvidenceModal
          isOpen={bulkEvidenceOpen}
          onClose={() => setBulkEvidenceOpen(false)}
          appraisal={appraisal}
          onOpenKpiEvidence={(code) => {
            setActiveEvidenceKpi(code);
            setEvidenceModalOpen(true);
          }}
        />
      )}
    </DashboardLayout>
  );
}
