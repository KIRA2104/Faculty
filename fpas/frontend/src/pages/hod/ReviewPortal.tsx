import { useEffect, useState } from 'react';
import axios from 'axios';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { KPI_DATA } from '../../data/kpiDefinitions';
import { DashboardLayout } from '@/components/dashboard/DashboardLayout';
import { AppraisalForm } from '@/components/dashboard/AppraisalForm';
import {
  FileText,
  FlaskConical,
  Users,
  Award,
  ArrowLeft,
  Send,
  Eye,
  Edit3,
  Wand2,
  X,
  CheckCircle2,
  Shield,
  ClipboardCheck,
  Activity
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { ConfirmationModal } from '@/components/dashboard/ConfirmationModal';
import { AuditAdjustmentModal } from '@/components/dashboard/AuditAdjustmentModal';
import { KpiModalWrapper } from '@/components/kpi-forms/KpiModalWrapper';
import { getNextKpiCode, getPreviousKpiCode, KpiCode } from '@/components/kpi-forms/types';
import { EvidenceUploadModal } from '@/components/dashboard/EvidenceUploadModal';
import { BulkEvidenceModal } from '@/components/dashboard/BulkEvidenceModal';
import { SimpleNoticeModal } from '@/components/ui/SimpleNoticeModal';

export default function AuditorReviewPortal() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const isDeanMode = location.pathname.startsWith('/dean');
  const roleLabel = isDeanMode ? 'Dean' : 'HOD';
  const apiBase = isDeanMode ? '/api/dean' : '/api/hod';

  const [appraisal, setAppraisal] = useState<any>(null);
  const [faculty, setFaculty] = useState<any>(null);
  const [kpis, setKpis] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [activeSection, setActiveSection] = useState(1);
  const [localScores, setLocalScores] = useState<Record<string, number>>({});
  const [localRemarks, setLocalRemarks] = useState<Record<string, string>>({});

  // Workflow Modal State
  const [modalState, setModalState] = useState<'idle' | 'confirm' | 'submitting' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');

  const [adjustmentKpi, setAdjustmentKpi] = useState<any>(null);
  const [adjustmentSaving, setAdjustmentSaving] = useState(false);

  // AI Report State
  const [showAiReport, setShowAiReport] = useState(false);

  // Full Ledger View State
  const [selectedKpiForLedger, setSelectedKpiForLedger] = useState<any>(null);

  // Evidence Modal State
  const [evidenceModalOpen, setEvidenceModalOpen] = useState(false);
  const [bulkEvidenceOpen, setBulkEvidenceOpen] = useState(false);
  const [activeEvidenceKpi, setActiveEvidenceKpi] = useState<KpiCode | null>(null);
  const [aiGenerating, setAiGenerating] = useState(false);
  const [notice, setNotice] = useState<{ title: string; message: string } | null>(null);

  const handleNextKpi = () => {
    if (selectedKpiForLedger) {
      const nextCode = getNextKpiCode(selectedKpiForLedger.code as KpiCode);
      if (nextCode) {
        const nextKpi = kpis.find(k => k.code === nextCode);
        if (nextKpi) setSelectedKpiForLedger(nextKpi);
      }
    }
  };

  const handlePreviousKpi = () => {
    if (selectedKpiForLedger) {
      const prevCode = getPreviousKpiCode(selectedKpiForLedger.code as KpiCode);
      if (prevCode) {
        const prevKpi = kpis.find(k => k.code === prevCode);
        if (prevKpi) setSelectedKpiForLedger(prevKpi);
      }
    }
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const res = await axios.get(`${apiBase}/appraisal/${id}`);
        const app = res.data.appraisal;
        if (!app) {
          setAppraisal(null);
          setLoading(false);
          return;
        }

        // Fetch valid KPIs for this specific faculty's designation
        const kpisRes = await axios.get(`/api/config/kpis`, { 
          params: { facultyId: app.faculty.id } 
        });
        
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
        setKpis(mergedKpis);
        setAppraisal(app);
        setFaculty(app.faculty);

        // Initialize local state for scores
        const scores: Record<string, number> = {};
        const remarks: Record<string, string> = {};
        if (app.kpiScores) {
          app.kpiScores.forEach((k: any) => {
            if (k.kpiCode === '5.1') {
              scores[k.kpiCode] = Math.round(((k.hodScore || 0) + (k.deanScore || 0)) / 2);
            } else {
              scores[k.kpiCode] = isDeanMode ? (k.deanScore ?? k.hodScore ?? k.selfScore) : (k.hodScore ?? k.selfScore);
            }
            remarks[k.kpiCode] = k.remarks || '';
          });
        }
        setLocalScores(scores);
        setLocalRemarks(remarks);
      } catch (err) {
        console.error('Failed to fetch appraisal', err);
        setAppraisal(null);
      } finally {
        setLoading(false);
      }
    };
    if (id) fetchData();

    // Poll periodically while healthy; back off when the API/database is unavailable.
    let stopped = false;
    let retryDelay = 30000;
    let pollTimeout: ReturnType<typeof setTimeout>;
    const poll = async () => {
      try {
        const res = await axios.get(`${apiBase}/appraisal/${id}`);
        retryDelay = 30000;
        if (res.data.appraisal) {
          setAppraisal(res.data.appraisal);
        }
      } catch (err) {
        retryDelay = Math.min(retryDelay * 2, 120000);
        console.warn(`Appraisal refresh failed; retrying in ${Math.round(retryDelay / 1000)}s.`, err);
      }
      if (!stopped) {
        pollTimeout = setTimeout(poll, retryDelay);
      }
    };
    if (id) pollTimeout = setTimeout(poll, retryDelay);

    return () => {
      stopped = true;
      if (pollTimeout) clearTimeout(pollTimeout);
    };
  }, [id, apiBase, isDeanMode]);


  const handleAdjustmentSave = async (score: number, remarks: string) => {
    if (!adjustmentKpi) return;
    setAdjustmentSaving(true);
    const code = adjustmentKpi.code;

    // Update local state temporarily
    setLocalScores(p => ({ ...p, [code]: score }));
    setLocalRemarks(p => ({ ...p, [code]: remarks }));

    try {
      await axios.put(`${apiBase}/appraisal/${id}/kpi/${code}`, {
        deanScore: score,
        remarks: remarks
      });
      const res = await axios.get(`${apiBase}/appraisal/${id}`);
      setAppraisal(res.data.appraisal);
      setAdjustmentKpi(null);
    } catch (e) {
      console.error("Adjustment failed", e);
    } finally {
      setAdjustmentSaving(false);
    }
  };

  const handleRequestSubmit = () => {
    setModalState('confirm');
  };

  const handleTriggerAiAudit = async () => {
    try {
      setAiGenerating(true);
      const res = await axios.post(`${apiBase}/appraisal/${id}/generate-report`);
      setAppraisal(res.data.appraisal);
      if (res.data.aiReportUnavailable) {
        setNotice({
          title: 'AI Report Unavailable',
          message: 'The appraisal review is saved, but the AI report service is currently unavailable. You can continue reviewing and try again later.'
        });
        return;
      }
      setShowAiReport(true);
    } catch (err: any) {
      console.error("Failed to generate AI report", err);
      const serverError = err?.response?.data?.error;
      setNotice({
        title: 'Could Not Generate AI Report',
        message: serverError
          ? `${serverError} Your appraisal data is unchanged.`
          : 'Could not generate the AI report. Your appraisal data is unchanged.'
      });
    } finally {
      setAiGenerating(false);
    }
  };

  const handleFinalCommit = async () => {
    setModalState('submitting');
    try {
      const endpoint = isDeanMode ? `${apiBase}/appraisal/${id}/approve` : `${apiBase}/appraisal/${id}/forward`;
      const result = await axios.post(endpoint);
      setModalState('success');
      if (result.data.aiReportUnavailable) {
        setNotice({
          title: 'AI Report Unavailable',
          message: isDeanMode
            ? 'The appraisal was approved and locked. The AI report service is unavailable, so no report was added.'
            : 'The appraisal was forwarded successfully. The AI report service is unavailable; the Dean can continue without an AI report.'
        });
      }
    } catch (e: any) {
      setErrorMessage(e.response?.data?.error || "Workflow transition failed.");
      setModalState('error');
    }
  };

  if (loading) return <div className="h-screen flex items-center justify-center font-serif italic text-academic-dark">Accessing Personnel Record...</div>;

  if (!appraisal) {
    return (
      <DashboardLayout navItems={[{ label: `Back to ${roleLabel} Dash`, href: isDeanMode ? '/dean/dashboard' : '/hod/dashboard', icon: ArrowLeft }]}>
        <div className="h-[60vh] flex flex-col items-center justify-center bg-white border border-academic-border rounded-sm shadow-sm p-12 text-center">
          <div className="w-16 h-16 bg-red-50 text-red-500 rounded-full flex items-center justify-center mb-6 border border-red-100">
            <X size={32} />
          </div>
          <h2 className="font-serif text-3xl font-bold text-academic-dark italic mb-2">Record Not Found</h2>
          <p className="text-academic-slate max-w-md mx-auto mb-8">
            The appraisal record you are trying to review was not found. It may have been archived.
          </p>
          <Button 
            onClick={() => navigate(isDeanMode ? '/dean/dashboard' : '/hod/dashboard')}
            className="bg-academic-dark text-white font-bold"
          >
            <ArrowLeft className="mr-2" size={16} /> Return to Dashboard
          </Button>
        </div>
      </DashboardLayout>
    );
  }

  const sectionKpis = kpis.filter(k => k.section === activeSection);
  const sectionTitle = [
    '',
    'I: Teaching Review',
    'II: Research Review',
    'III: Outreach Review',
    'IV: Service Review',
    'V: Professional Quality Assessment'
  ][activeSection];

  const isEditable = isDeanMode
    ? appraisal?.status === 'DEAN_REVIEW'
    : appraisal?.status === 'HOD_REVIEW' || appraisal?.status === 'SUBMITTED';

  const navItems = [
    { label: `Return to ${roleLabel} Dash`, href: isDeanMode ? '/dean/dashboard' : '/hod/dashboard', icon: Shield },
  ];

  return (
    <DashboardLayout navItems={navItems}>
      {/* HUD: PERSONNEL IDENTITY */}
      <div className="bg-mit-gradient text-white p-10 shadow-[0_0_50px_rgba(99,25,118,0.3)] mb-10 relative overflow-hidden group">
        {/* Logo removed */}
        <div className="absolute top-0 right-0 w-1/2 h-full bg-white/5 skew-x-[-20deg] translate-x-20 group-hover:translate-x-16 transition-transform duration-1000"></div>
        <div className="relative z-10 flex flex-wrap justify-between items-center gap-6">
          <div className="max-w-full">
            <div className="flex items-center gap-3 mb-6">
              <span className="bg-white/10 backdrop-blur-md border border-white/20 text-white px-3 py-1 text-[9px] font-black uppercase tracking-[0.2em] shadow-xl">
                {roleLabel} Review
              </span>
              <div className="flex items-center gap-2">
                <div className={cn("w-2 h-2 rounded-full animate-pulse", appraisal?.status === 'LOCKED' ? "bg-emerald-400" : "bg-academic-gold")}></div>
                <span className="text-white/60 text-[9px] font-black uppercase tracking-[0.2em]">
                  Appraisal Status: {appraisal?.status?.replace('_', ' ')}
                </span>
              </div>
            </div>
            <h1 className="font-sans text-4xl md:text-6xl font-black uppercase tracking-tighter leading-none mb-4 break-words">{faculty?.fullName}</h1>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
              <span className="text-academic-gold font-black text-[11px] uppercase tracking-[0.2em]">{faculty?.designation}</span>
              <span className="text-white/40 font-black text-[11px] uppercase tracking-[0.2em]">{faculty?.employeeId}</span>
              <span className="text-white/80 font-black text-[11px] uppercase tracking-[0.2em]">{faculty?.department?.name}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 bg-black/20 p-2 rounded-sm border border-white/10 backdrop-blur-md max-w-full">
            <div className="px-5 py-2 sm:border-r border-white/10 text-right whitespace-nowrap">
              <span className="text-white/60 text-[8px] font-black uppercase tracking-[0.2em] block mb-1">Current Appraisal Score</span>
              <span className="text-4xl font-sans font-black text-white tracking-tighter">
                {appraisal?.grandTotal}
                <span className="text-sm font-normal text-white/40 ml-1">/ 300</span>
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-3 px-2">
              <button
                onClick={() => setBulkEvidenceOpen(true)}
                className="h-10 flex items-center gap-2 px-5 bg-white/10 border border-white/20 text-white hover:bg-white hover:text-academic-dark transition-all font-bold uppercase tracking-widest text-[10px] rounded-sm whitespace-nowrap shrink-0 group"
              >
                <ClipboardCheck size={14} className="text-academic-gold shrink-0" />
                Evidence
              </button>
              <button
                  disabled={aiGenerating}
                  className={cn(
                    "relative h-10 flex items-center gap-2 px-5 transition-all font-bold uppercase tracking-widest text-[10px] rounded-sm whitespace-nowrap shrink-0 group overflow-hidden",
                    appraisal?.aiReportText 
                      ? "bg-white text-academic-dark border border-academic-gold/30 hover:bg-academic-paper" 
                      : "bg-academic-gold text-white border-transparent hover:opacity-90 shadow-lg shadow-academic-gold/20"
                  )}
                  onClick={appraisal?.aiReportText ? () => setShowAiReport(true) : handleTriggerAiAudit}
                >
                  {aiGenerating ? (
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 border-2 border-academic-gold border-t-transparent rounded-full animate-spin shrink-0"></div>
                      Generating...
                    </div>
                  ) : (
                    <>
                      <Wand2 size={14} className={cn("shrink-0 transition-transform group-hover:scale-110", appraisal?.aiReportText ? "text-academic-gold" : "text-white")} />
                      {appraisal?.aiReportText ? 'View Appraisal Summary' : 'Generate Appraisal Summary'}
                      {!appraisal?.aiReportText && (
                        <div className="absolute inset-0 bg-white/20 animate-pulse pointer-events-none"></div>
                      )}
                    </>
                  )}
                </button>

                {appraisal?.aiReportText && (
                  <button
                    disabled={aiGenerating}
                    onClick={handleTriggerAiAudit}
                    className="h-10 w-10 flex items-center justify-center shrink-0 bg-white/5 border border-white/10 text-white/40 hover:text-academic-gold hover:border-academic-gold/30 transition-all rounded-sm"
                    title="Regenerate Report"
                  >
                    <Activity size={14} className={aiGenerating ? "animate-spin" : ""} />
                  </button>
                )}
              <Button
                disabled={!isEditable}
                className="bg-orange-gradient text-white hover:opacity-90 font-black h-10 px-6 text-[10px] uppercase tracking-widest shadow-xl transition-all border-none rounded-sm whitespace-nowrap shrink-0"
                onClick={handleRequestSubmit}
              >
                <Send size={14} className="mr-2 shrink-0" />
                {isDeanMode ? 'Finalize Appraisal' : 'Forward to Dean'}
              </Button>
            </div>
          </div>
        </div>
        <div className="absolute top-0 right-0 w-96 h-96 bg-white/5 rounded-full -mr-32 -mt-32 blur-[100px]"></div>
      </div>

      {/* AI AUDIT SLIDE-OVER PANEL */}
      {showAiReport && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="absolute inset-0 bg-academic-dark/40 backdrop-blur-sm animate-in fade-in duration-300"
            onClick={() => setShowAiReport(false)}
          />
          <div className="relative w-full max-w-2xl bg-white h-full shadow-2xl border-l border-academic-gold/30 flex flex-col animate-in slide-in-from-right duration-500 overflow-hidden">
            <div className="bg-mit-gradient p-6 flex justify-between items-center border-b border-white/10">
              <div>
                <h2 className="text-xl font-sans font-black text-white uppercase tracking-tight">Automated Performance Analysis</h2>
                <p className="text-white/60 text-[10px] font-bold uppercase tracking-widest mt-1">Generated by Intelligence Engine v2.5</p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setShowAiReport(false)}
                className="text-white hover:bg-white/10"
              >
                <X size={20} />
              </Button>
            </div>

            <div className="flex-1 overflow-y-auto p-10 bg-academic-paper/30">
              <div className="bg-white p-8 border border-academic-border rounded-sm shadow-sm">
                <div className="prose prose-sm max-w-none">
                  {appraisal?.aiReportText?.split('\n').map((line: string, i: number) => {
                    if (line.trim().startsWith('#')) {
                      return <h4 key={i} className="text-academic-dark font-serif italic text-lg mt-6 mb-3 border-b border-academic-border pb-1">{line.replace(/#/g, '').trim()}</h4>;
                    }
                    if (line.trim().startsWith('-') || line.trim().startsWith('*')) {
                      return (
                        <div key={i} className="flex gap-2 mb-2 ml-2">
                          <div className="w-1 h-1 rounded-full bg-academic-gold mt-2 shrink-0" />
                          <p className="text-academic-slate text-xs leading-relaxed">{line.substring(1).trim()}</p>
                        </div>
                      );
                    }
                    if (line.trim().length === 0) return <div key={i} className="h-2" />;
                    return <p key={i} className="text-academic-slate text-xs leading-relaxed mb-3">{line.trim()}</p>;
                  })}
                </div>
              </div>
            </div>

            <div className="p-4 bg-academic-paper border-t border-academic-border text-center">
              <p className="text-[10px] text-academic-slate italic">
                Note: This analysis is based on validated KPIs and historical trends. Dean's manual adjustments will override the baseline metrics.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* SECTION SELECTOR */}
      <div className="flex flex-wrap gap-4 border-b border-academic-border pb-8 mb-10 overflow-x-auto">
        {[
          { id: 1, label: 'Section I: Teaching', icon: FileText },
          { id: 2, label: 'Section II: Research', icon: FlaskConical },
          { id: 3, label: 'Section III: Outreach', icon: Users },
          { id: 4, label: 'Section IV: Service', icon: Award },
          { id: 5, label: 'Section V: Professional', icon: CheckCircle2 }
        ].map(section => {
          const score = appraisal?.[`s${section.id}Weighted`] || 0;
          const isActive = activeSection === section.id;
          return (
            <button
              key={section.id}
              onClick={() => setActiveSection(section.id)}
              className={cn(
                "flex-1 flex items-center justify-between px-6 py-5 rounded-sm text-[10px] font-black uppercase tracking-[0.2em] transition-all border-2 relative overflow-hidden group min-w-[200px]",
                isActive
                  ? "bg-white border-academic-gold text-academic-dark shadow-[0_10px_30px_rgba(243,112,33,0.1)]"
                  : "bg-academic-paper border-academic-border text-academic-slate/60 hover:border-academic-slate/30 hover:bg-white"
              )}
            >
              <div className="flex items-center gap-4 relative z-10">
                <section.icon size={18} className={cn(isActive ? "text-academic-gold" : "text-academic-slate/40")} />
                <div className="flex flex-col items-start">
                  <span className="block mb-0.5">{section.label}</span>
                  <div className="flex items-center gap-2">
                    <div className={cn("w-1 h-1 rounded-full", isActive ? "bg-academic-gold" : "bg-academic-slate/30")}></div>
                    <span className={cn(
                      "text-[9px] tracking-tight font-sans font-black",
                      isActive ? "text-academic-dark" : "text-academic-slate/40"
                    )}>
                      {score} <span className="opacity-40">MARKS</span>
                    </span>
                  </div>
                </div>
              </div>
              {isActive && (
                <div className="absolute bottom-0 left-0 w-full h-1 bg-academic-gold"></div>
              )}
            </button>
          );
        })}
      </div>

      {/* APPRAISAL REVIEW TABLE */}
      <div className="animate-in fade-in slide-in-from-bottom-4 duration-700">
        <AppraisalForm
          title={sectionTitle}
          data={sectionKpis}
          keyExtractor={(k: any) => k.code}
          columns={[
            {
              header: 'KPI Identity',
              accessor: (k) => (
                <div className="max-w-md py-2">
                  <div className="flex items-center gap-3 mb-2">
                    <span className="font-sans text-[10px] bg-academic-paper border border-academic-border text-academic-dark px-2 py-0.5 font-black uppercase tracking-widest shadow-sm">
                      {k.code}
                    </span>
                    <span className="font-sans font-black text-base text-academic-dark uppercase tracking-tighter">{k.title}</span>
                  </div>
                  <p className="text-[10px] text-academic-slate/60 font-bold uppercase tracking-wider leading-relaxed line-clamp-2 group-hover:line-clamp-none transition-all duration-500">
                    {k.description}
                  </p>
                </div>
              ),
              className: "w-[40%]"
            },
            {
              header: 'Faculty Self-Claim',
              accessor: (k) => {
                const scoreObj = appraisal?.kpiScores?.find((s: any) => s.kpiCode === k.code);
                const isSection5 = k.code.startsWith('5.');

                if (isSection5) {
                  return (
                    <div className="text-center opacity-30">
                      <div className="text-xl font-sans font-black text-academic-slate italic tracking-tighter uppercase leading-none">
                        N/A
                      </div>
                      <p className="text-[7px] text-academic-slate font-black uppercase mt-1 tracking-widest">Reviewer Only</p>
                    </div>
                  );
                }

                return (
                  <div className="text-center group">
                    <div className="text-4xl font-sans font-black text-academic-slate/30 group-hover:text-academic-dark transition-colors tracking-tighter leading-none mb-3">
                      {scoreObj?.selfScore || 0}
                    </div>
                    <button 
                      onClick={() => setSelectedKpiForLedger(k)}
                      className="text-[8px] font-black text-academic-gold bg-academic-paper border border-academic-border px-3 py-1.5 mt-1 uppercase opacity-0 group-hover:opacity-100 transition-all flex items-center mx-auto hover:bg-academic-gold hover:text-white shadow-sm tracking-[0.2em]"
                    >
                      <Eye size={10} className="mr-1.5" /> View Appraisal
                    </button>
                  </div>
                );
              },
              className: "w-[15%] text-center"
            },
            {
              header: 'Review Assessment',
              accessor: (k) => {
                const scoreObj = appraisal?.kpiScores?.find((s: any) => s.kpiCode === k.code);
                const isOverridden = isDeanMode ? scoreObj?.deanScore !== null : scoreObj?.hodScore !== null;
                const scoreVal = localScores[k.code] ?? 0;
                const remarks = localRemarks[k.code] ?? '';

                return (
                  <div className="flex items-center justify-between gap-10 pl-10 border-l border-academic-border group/audit">
                    <div className="flex-1 flex flex-col gap-2">
                      <div className="flex items-baseline gap-2">
                        <span className={cn(
                          "text-4xl font-sans font-black tracking-tighter leading-none",
                          isOverridden ? "text-academic-gold" : "text-academic-dark"
                        )}>
                          {scoreVal}
                        </span>
                        <span className="text-[10px] text-academic-slate/30 font-black uppercase tracking-tighter">/ {k.max}</span>
                      </div>
                      {remarks ? (
                        <p className="text-[9px] text-academic-slate/60 font-bold uppercase tracking-widest leading-relaxed line-clamp-1 italic">
                          "{remarks}"
                        </p>
                      ) : (
                        <p className="text-[9px] text-academic-slate/20 font-black uppercase tracking-[0.25em]">
                          No Review Notes Added
                        </p>
                      )}
                    </div>
                    
                    <button
                      onClick={() => setAdjustmentKpi(k)}
                      disabled={!isEditable}
                      className={cn(
                        "w-14 h-14 transition-all border-2 flex flex-col items-center justify-center group/btn shadow-xl relative overflow-hidden",
                        isEditable 
                          ? "bg-white border-academic-border hover:border-academic-gold text-academic-dark hover:text-white" 
                          : "opacity-20 cursor-not-allowed border-academic-border"
                      )}
                    >
                      {isEditable && (
                        <div className="absolute inset-0 bg-academic-gold translate-y-full group-hover/btn:translate-y-0 transition-transform duration-300 z-0"></div>
                      )}
                      <Edit3 size={18} className="relative z-10 transition-transform group-hover/btn:scale-110" />
                      <span className="text-[7px] font-black uppercase tracking-widest relative z-10 mt-1 opacity-40 group-hover/btn:opacity-100">Review</span>
                    </button>
                  </div>
                );
              },
              className: "w-[45%]"
            }
          ]}
        />
      </div>

      {/* FOOTER: CALCULATION LEGEND */}
      <div className="mt-10 p-6 bg-academic-paper border border-academic-border rounded-sm flex flex-col md:flex-row justify-between items-center gap-6">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-academic-gold rounded-full"></div>
            <span className="text-[10px] font-bold text-academic-slate uppercase tracking-widest">Adjusted by {roleLabel}</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-academic-slate/40 rounded-full"></div>
            <span className="text-[10px] font-bold text-academic-slate uppercase tracking-widest">Original Self-Claim</span>
          </div>
        </div>
        <p className="text-[10px] text-academic-slate italic max-w-sm text-right">
          Note: Changes to marks are auto-saved on text field blur. These adjustments directly propagate to the Weighted Section Totals and the Grand Academic Aggregate.
        </p>
      </div>

      <ConfirmationModal
        isOpen={modalState !== 'idle'}
        onClose={() => setModalState('idle')}
        state={modalState as 'confirm' | 'submitting' | 'success' | 'error'}
        onConfirm={handleFinalCommit}
        onSuccessClose={() => navigate(isDeanMode ? '/dean/dashboard' : '/hod/dashboard')}
        title={isDeanMode ? "Finalize Appraisal?" : "Forward to Dean?"}
        description={isDeanMode
          ? "This action will finalize this faculty appraisal and generate the performance summary. You cannot undo this."
          : "The current appraisal and verified scores will be forwarded to the Dean for final review."
        }
        successMessage={isDeanMode
          ? "Appraisal finalized successfully."
          : "Appraisal Forwarded. Oversight has been transferred to the Dean."
        }
        errorMessage={errorMessage}
        confirmText={isDeanMode ? "Apply Final Lock" : "Proceed to Forward"}
      />

      <AuditAdjustmentModal
        isOpen={!!adjustmentKpi}
        onClose={() => setAdjustmentKpi(null)}
        kpi={adjustmentKpi}
        appraisal={appraisal}
        currentValue={adjustmentKpi ? (localScores[adjustmentKpi.code] || 0) : 0}
        currentRemarks={adjustmentKpi ? (localRemarks[adjustmentKpi.code] || '') : ''}
        onSave={handleAdjustmentSave}
        saving={adjustmentSaving}
        isDean={isDeanMode}
      />

      {/* FULL APPRAISAL RECORD VIEW (READ-ONLY) */}
      {selectedKpiForLedger && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
          <div 
            className="absolute inset-0 bg-academic-dark/80 backdrop-blur-xl animate-in fade-in duration-300"
            onClick={() => setSelectedKpiForLedger(null)}
          />
          <div className="relative w-full max-w-6xl h-[90vh] bg-white rounded-sm shadow-2xl border border-academic-gold/30 overflow-hidden flex flex-col animate-in zoom-in-95 duration-300">
            {/* Modal Header */}
            <div className="bg-mit-gradient p-6 border-b border-white/10 flex justify-between items-center shrink-0">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-white/10 border border-white/20 flex items-center justify-center rounded-sm">
                  <span className="font-sans font-black text-xl text-white">{selectedKpiForLedger.code}</span>
                </div>
                <div>
                  <div className="flex items-center gap-2 mb-0.5">
                    <span className="text-[10px] font-black text-academic-gold uppercase tracking-widest">Appraisal Record</span>
                    <span className="text-white/40 text-[10px] uppercase font-bold tracking-tighter">• Read Only Perspective</span>
                  </div>
                  <h3 className="text-white font-sans text-2xl font-black uppercase tracking-tight">{selectedKpiForLedger.title}</h3>
                </div>
              </div>
              <button 
                onClick={() => setSelectedKpiForLedger(null)}
                className="text-white/40 hover:text-white transition-colors p-2"
              >
                <X size={24} />
              </button>
            </div>

            {/* Modal Body: The Specialized Grid */}
            <div className="flex-1 overflow-y-auto bg-academic-paper/30 p-1">
              <KpiModalWrapper
                kpiCode={selectedKpiForLedger.code}
                initialData={appraisal?.kpiScores?.find((s: any) => s.kpiCode === selectedKpiForLedger.code)?.dataInput}
                evidenceCount={appraisal?.kpiScores?.find((s: any) => s.kpiCode === selectedKpiForLedger.code)?.evidenceFiles?.length || 0}
                isReadOnly={!(isEditable && selectedKpiForLedger.code.startsWith('5.'))}
                onClose={() => setSelectedKpiForLedger(null)}
                onNext={handleNextKpi}
                onPrevious={handlePreviousKpi}
                onEvidence={() => {
                  setActiveEvidenceKpi(selectedKpiForLedger.code as KpiCode);
                  setEvidenceModalOpen(true);
                }}
                onAutoSave={async (data: any) => {
                  if (selectedKpiForLedger.code.startsWith('5.')) {
                    // Section 5 special save
                    await axios.put(`${apiBase}/appraisal/${id}/kpi/${selectedKpiForLedger.code}`, {
                      dataInput: data,
                      hodScore: data.hodScore,
                      deanScore: data.deanScore
                    });
                    const res = await axios.get(`${apiBase}/appraisal/${id}`);
                    setAppraisal(res.data.appraisal);
                    // Update local scores
                    const k = res.data.appraisal.kpiScores.find((s: any) => s.kpiCode === selectedKpiForLedger.code);
                    setLocalScores(prev => ({ ...prev, [selectedKpiForLedger.code]: isDeanMode ? (k.deanScore ?? k.hodScore) : k.hodScore }));
                  }
                }}
                onDataChange={() => {}} 
              />
            </div>

            {/* Modal Footer */}
            <div className="bg-academic-paper p-4 border-t border-academic-border flex justify-between items-center text-academic-slate italic text-[10px] shrink-0">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-academic-gold animate-pulse" />
                <span>Evidence uploads are disabled during the review phase.</span>
              </div>
              <button
                onClick={() => setSelectedKpiForLedger(null)}
                className="bg-mit-gradient text-white px-8 py-2 text-[10px] font-black uppercase tracking-widest rounded-sm hover:opacity-90 transition-all shadow-lg"
              >
                Close Record
              </button>
            </div>
          </div>
        </div>
      )}

      {activeEvidenceKpi && appraisal && (
        <EvidenceUploadModal
          isOpen={evidenceModalOpen}
          onClose={() => setEvidenceModalOpen(false)}
          kpiCode={activeEvidenceKpi}
          kpiTitle={kpis.find(k => k.code === activeEvidenceKpi)?.title || ''}
          appraisalId={appraisal.id}
          existingFiles={appraisal.kpiScores?.find((s: any) => s.kpiCode === activeEvidenceKpi)?.evidenceFiles || []}
          isReadOnly={true}
        />
      )}

      {appraisal && (
        <BulkEvidenceModal
          isOpen={bulkEvidenceOpen}
          onClose={() => setBulkEvidenceOpen(false)}
          appraisal={appraisal}
          isReadOnly={true}
          onOpenKpiEvidence={(code) => {
            setActiveEvidenceKpi(code);
            setEvidenceModalOpen(true);
          }}
        />
      )}

      <SimpleNoticeModal
        isOpen={Boolean(notice)}
        title={notice?.title}
        message={notice?.message || ''}
        onClose={() => setNotice(null)}
      />
    </DashboardLayout>
  );
}
