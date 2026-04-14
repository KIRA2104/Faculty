import React, { useEffect, useState, useMemo } from 'react';
import axios from 'axios';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { KPI_DATA } from '../../data/kpiDefinitions';
import { DashboardLayout } from '@/components/dashboard/DashboardLayout';
import { AcademicLedger } from '@/components/dashboard/AcademicLedger';
import {
  FileText,
  FlaskConical,
  Users,
  Award,
  ArrowLeft,
  Send,
  Eye,
  Save,
  Edit3,
  Sparkles,
  X,
  CheckCircle2
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { ConfirmationModal } from '@/components/dashboard/ConfirmationModal';
import { AuditAdjustmentModal } from '@/components/dashboard/AuditAdjustmentModal';

export default function AuditorReviewPortal() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const isDeanMode = location.pathname.startsWith('/dean');
  const roleLabel = isDeanMode ? 'Dean' : 'HOD';
  const apiBase = isDeanMode ? '/api/dean' : '/api/hod';

  const [appraisal, setAppraisal] = useState<any>(null);
  const [faculty, setFaculty] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const [activeSection, setActiveSection] = useState(1);
  const [localScores, setLocalScores] = useState<Record<string, number>>({});
  const [localRemarks, setLocalRemarks] = useState<Record<string, string>>({});
  const [savingKpi, setSavingKpi] = useState<string | null>(null);

  // Workflow Modal State
  const [modalState, setModalState] = useState<'idle' | 'confirm' | 'submitting' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');

  const [adjustmentKpi, setAdjustmentKpi] = useState<any>(null);
  const [adjustmentSaving, setAdjustmentSaving] = useState(false);

  // AI Report State
  const [showAiReport, setShowAiReport] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        // GET /api/hod/appraisal/:id or /api/dean/appraisal/:id
        const res = await axios.get(`${apiBase}/appraisal/${id}`);
        const app = res.data.appraisal;
        setAppraisal(app);
        setFaculty(app.faculty);

        // Initialize local state for scores
        const scores: Record<string, number> = {};
        const remarks: Record<string, string> = {};
        app.kpiScores.forEach((k: any) => {
          scores[k.kpiCode] = isDeanMode ? (k.deanScore ?? k.hodScore ?? k.selfScore) : (k.hodScore ?? k.selfScore);
          remarks[k.kpiCode] = k.remarks || '';
        });
        setLocalScores(scores);
        setLocalRemarks(remarks);
      } catch (err) {
        console.error('Failed to fetch appraisal', err);
      } finally {
        setLoading(false);
      }
    };
    if (id) fetchData();
  }, [id, apiBase, isDeanMode]);

  const saveKPI = async (code: string) => {
    setSavingKpi(code);
    try {
      const payload = isDeanMode
        ? { deanScore: localScores[code], remarks: localRemarks[code] }
        : { hodScore: localScores[code], remarks: localRemarks[code] };

      await axios.put(`${apiBase}/appraisal/${id}/kpi/${code}`, payload);

      // Refetch to get updated grand total
      const res = await axios.get(`${apiBase}/appraisal/${id}`);
      setAppraisal(res.data.appraisal);
    } catch (e) {
      console.error('Failed saving score', e);
    } finally {
      setSavingKpi(null);
    }
  };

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

  const handleFinalCommit = async () => {
    setModalState('submitting');
    try {
      const endpoint = isDeanMode ? `${apiBase}/appraisal/${id}/approve` : `${apiBase}/appraisal/${id}/forward`;
      await axios.post(endpoint);
      setModalState('success');
    } catch (e: any) {
      setErrorMessage(e.response?.data?.error || "Workflow transition failed.");
      setModalState('error');
    }
  };

  if (loading) return <div className="h-screen flex items-center justify-center font-serif italic text-academic-dark">Accessing Personnel Record...</div>;

  const sectionKpis = KPI_DATA.filter(k => k.section === activeSection);
  const sectionTitle = [
    '',
    'I: Teaching Audit',
    'II: Research Audit',
    'III: Outreach Audit',
    'IV: Service Audit',
    'V: Professional Quality Assessment'
  ][activeSection];

  const isEditable = isDeanMode
    ? appraisal?.status === 'DEAN_REVIEW'
    : appraisal?.status === 'HOD_REVIEW' || appraisal?.status === 'SUBMITTED';

  const navItems = [
    { label: `Back to ${roleLabel} Dash`, href: isDeanMode ? '/dean/dashboard' : '/hod/dashboard', icon: ArrowLeft },
  ];

  return (
    <DashboardLayout navItems={navItems}>
      {/* HUD: PERSONNEL IDENTITY */}
      <div className="bg-academic-dark text-white p-8 rounded-sm mb-10 relative overflow-hidden shadow-2xl border border-academic-gold/20">
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
          <div>
            <div className="flex items-center gap-3 mb-4">
              <span className="bg-academic-gold text-academic-dark px-2 py-0.5 rounded-sm text-[10px] font-bold uppercase tracking-widest">
                {roleLabel} Audit Mode
              </span>
              <span className="text-academic-paper/60 text-[10px] font-bold uppercase tracking-widest">
                Status: {appraisal?.status?.replace('_', ' ')}
              </span>
            </div>
            <h1 className="font-serif text-4xl md:text-5xl font-bold italic">{faculty?.fullName}</h1>
            <p className="text-academic-paper/80 font-bold text-xs uppercase tracking-widest mt-2">
              {faculty?.designation} • {faculty?.employeeId} • {faculty?.department?.name}
            </p>
          </div>

          <div className="flex items-end gap-8 bg-black/20 p-6 rounded-sm border border-white/5 backdrop-blur-sm">
            <div className="text-right border-r border-white/10 pr-8">
              <span className="text-academic-paper/60 text-[10px] font-bold uppercase tracking-widest block mb-1">Current Calculated Score</span>
              <span className="text-4xl font-serif font-black text-academic-gold tracking-tighter">
                {appraisal?.grandTotal}
                <span className="text-sm font-normal text-academic-paper/40 ml-1">/ 300</span>
              </span>
            </div>
            <div className="flex items-center gap-4">
              {isDeanMode && appraisal?.aiReportText && (
                <Button
                  variant="outline"
                  className="bg-academic-gold/20 border-academic-gold/50 text-white hover:bg-academic-gold hover:text-academic-dark font-bold animate-pulse hover:animate-none"
                  onClick={() => setShowAiReport(true)}
                >
                  <Sparkles size={16} className="mr-2" />
                  View AI Audit
                </Button>
              )}
              <Button
                variant="outline"
                className="border-white/20 text-white hover:bg-white/10"
                onClick={() => navigate(isDeanMode ? '/dean/dashboard' : '/hod/dashboard')}
              >
                Exit Audit
              </Button>
              <Button
                disabled={!isEditable}
                className="bg-academic-gold text-academic-dark hover:bg-academic-gold/90 font-bold"
                onClick={handleRequestSubmit}
              >
                <Send size={16} className="mr-2" />
                {isDeanMode ? 'Finalize & Lock Registry' : 'Forward to Dean'}
              </Button>
            </div>
          </div>
        </div>
        <div className="absolute top-0 right-0 w-96 h-96 bg-academic-gold/10 rounded-full -mr-32 -mt-32 blur-[100px]"></div>
      </div>

      {/* AI AUDIT SLIDE-OVER PANEL */}
      {showAiReport && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="absolute inset-0 bg-academic-dark/40 backdrop-blur-sm animate-in fade-in duration-300"
            onClick={() => setShowAiReport(false)}
          />
          <div className="relative w-full max-w-2xl bg-white h-full shadow-2xl border-l border-academic-gold/30 flex flex-col animate-in slide-in-from-right duration-500 overflow-hidden">
            <div className="bg-academic-dark p-6 flex justify-between items-center border-b border-academic-gold/30">
              <div>
                <h2 className="text-xl font-serif text-white italic">Automated Performance Analysis</h2>
                <p className="text-academic-gold/80 text-[10px] uppercase tracking-widest mt-1">Generated by Intelligence Engine v2.5</p>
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
      <div className="flex flex-wrap gap-4 border-b border-academic-border pb-6 mb-8 overflow-x-auto">
        {[
          { id: 1, label: 'Section I', icon: FileText },
          { id: 2, label: 'Section II', icon: FlaskConical },
          { id: 3, label: 'Section III', icon: Users },
          { id: 4, label: 'Section IV', icon: Award },
          { id: 5, label: 'Section V', icon: CheckCircle2 }
        ].map(section => (
          <button
            key={section.id}
            onClick={() => setActiveSection(section.id)}
            className={cn(
              "flex items-center gap-3 px-6 py-4 rounded-sm text-xs font-bold uppercase tracking-wider transition-all border",
              activeSection === section.id
                ? "bg-academic-dark text-white border-academic-dark shadow-xl"
                : "bg-white text-academic-slate border-academic-border hover:bg-academic-paper shadow-sm"
            )}
          >
            <section.icon size={14} />
            {section.label}
          </button>
        ))}
      </div>

      {/* DYNAMIC AUDIT TABLE */}
      <div className="animate-in fade-in slide-in-from-bottom-4 duration-700">
        <AcademicLedger
          title={sectionTitle}
          data={sectionKpis}
          keyExtractor={(k) => k.code}
          columns={activeSection === 5 ? [
            {
              header: 'Trait Identity',
              accessor: (k) => (
                <div className="max-w-md">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-mono text-[10px] bg-academic-paper px-1.5 py-0.5 border border-academic-border font-bold">{k.code}</span>
                    <span className="font-serif font-bold text-base text-academic-dark">{k.title}</span>
                  </div>
                  <p className="text-xs text-academic-slate leading-relaxed line-clamp-2">{k.description}</p>
                </div>
              ),
              className: "w-[40%]"
            },
            {
              header: 'HoD Rating (1-5)',
              accessor: (k) => {
                const scoreObj = appraisal?.kpiScores?.find((s: any) => s.kpiCode === k.code);
                const isHoDMe = !isDeanMode;
                return (
                  <div className="flex flex-col items-center gap-1">
                    <input
                      type="number" min={1} max={5}
                      disabled={!isHoDMe || !isEditable}
                      className={cn(
                        "w-16 text-center font-serif font-black text-xl p-2 rounded-sm border outline-none transition-all",
                        !isHoDMe ? "bg-academic-paper text-academic-slate border-academic-border cursor-not-allowed" :
                          "bg-white text-academic-dark border-academic-border focus:border-academic-dark"
                      )}
                      value={isHoDMe ? (localScores[k.code] ?? 0) : (scoreObj?.hodScore ?? 0)}
                      onChange={(e) => isHoDMe && setLocalScores(p => ({ ...p, [k.code]: parseFloat(e.target.value) || 0 }))}
                      onBlur={() => isHoDMe && isEditable && saveKPI(k.code)}
                    />
                    <span className="text-[7px] font-bold text-academic-slate uppercase tracking-tighter italic">Scale 1–5</span>
                  </div>
                );
              },
              className: "w-[120px]"
            },
            ...(isDeanMode ? [
              {
                header: 'Dean Rating (1-5)',
                accessor: (k: any) => {
                  const scoreObj = appraisal?.kpiScores?.find((s: any) => s.kpiCode === k.code);
                  const isDeanMe = isDeanMode;
                  const scoreVal = isDeanMe ? (localScores[k.code] ?? 0) : (scoreObj?.deanScore ?? 0);

                  if (isDeanMe && isEditable) {
                    return (
                      <div className="flex flex-col items-center gap-1">
                        <input
                          type="number" min={1} max={5}
                          step="1"
                          className="w-16 text-center font-serif font-black text-xl p-2 rounded-sm border bg-white text-academic-dark border-academic-border focus:border-academic-dark outline-none transition-all"
                          value={scoreVal}
                          onChange={(e) => setLocalScores(p => ({ ...p, [k.code]: parseFloat(e.target.value) || 0 }))}
                          onBlur={() => isEditable && saveKPI(k.code)}
                        />
                        <span className="text-[7px] font-bold text-academic-slate uppercase tracking-tighter italic">Scale 1–5</span>
                        {savingKpi === k.code && (
                          <div className="w-3 h-3 border border-academic-gold border-t-transparent rounded-full animate-spin mt-1" />
                        )}
                      </div>
                    );
                  }

                  return (
                    <div className="flex flex-col items-center gap-1">
                      <div className="w-16 text-center font-serif font-black text-xl p-2 rounded-sm border bg-academic-paper text-academic-slate border-academic-border cursor-not-allowed">
                        {scoreVal}
                      </div>
                      <span className="text-[7px] font-bold text-academic-slate uppercase tracking-tighter italic">Dean Input</span>
                    </div>
                  );
                },
                className: "w-[120px]"
              },
              {
                header: 'Auditor Consensus',
                accessor: (k: any) => {
                  const scoreObj = appraisal?.kpiScores?.find((s: any) => s.kpiCode === k.code);
                  const h = (!isDeanMode ? (localScores[k.code] ?? 0) : (scoreObj?.hodScore ?? 0));
                  const d = (isDeanMode ? (localScores[k.code] ?? 0) : (scoreObj?.deanScore ?? 0));
                  const avg = Math.round((h + d) / 2);
                  return (
                    <div className="text-center">
                      <div className="text-2xl font-serif font-black text-academic-gold">
                        {avg}
                      </div>
                      <span className="text-[8px] font-bold text-academic-gold uppercase tracking-widest italic">Averaged</span>
                    </div>
                  );
                },
                className: "w-[120px]"
              }
            ] : []),
            {
              header: 'Remarks',
              accessor: (k) => (
                <textarea
                  placeholder="Personnel observations..."
                  disabled={!isEditable}
                  className="w-full bg-academic-paper border border-academic-border p-3 text-[11px] text-academic-dark focus:outline-none focus:border-academic-gold transition-all resize-none rounded-sm min-h-[60px]"
                  value={localRemarks[k.code] || ''}
                  onChange={(e) => setLocalRemarks(p => ({ ...p, [k.code]: e.target.value }))}
                  onBlur={() => isEditable && saveKPI(k.code)}
                />
              ),
              className: "min-w-[150px]"
            }
          ] : [
            {
              header: 'KPI Identity',
              accessor: (k) => (
                <div className="max-w-md">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-mono text-[10px] bg-academic-paper px-1.5 py-0.5 border border-academic-border font-bold">{k.code}</span>
                    <span className="font-serif font-bold text-base text-academic-dark">{k.title}</span>
                  </div>
                  <p className="text-xs text-academic-slate leading-relaxed line-clamp-2">{k.description}</p>
                </div>
              ),
              className: "w-[40%]"
            },
            {
              header: 'Faculty Self-Claim',
              accessor: (k) => {
                const scoreObj = appraisal?.kpiScores?.find((s: any) => s.kpiCode === k.code);
                return (
                  <div className="text-center group">
                    <div className="text-2xl font-serif font-black text-academic-slate/60 group-hover:text-academic-dark transition-colors">
                      {scoreObj?.selfScore || 0}
                    </div>
                    <button className="text-[9px] font-bold text-academic-gold bg-academic-paper border border-academic-border px-2 py-0.5 rounded-sm mt-1 uppercase opacity-0 group-hover:opacity-100 transition-all flex items-center mx-auto">
                      <Eye size={8} className="mr-1" /> Appraisal
                    </button>
                  </div>
                );
              },
              className: "w-[120px]"
            },
            {
              header: activeSection === 5 ? `${roleLabel} Rating (1-5)` : `${roleLabel} Audit`,
              accessor: (k) => {
                const scoreObj = appraisal?.kpiScores?.find((s: any) => s.kpiCode === k.code);
                const isOverridden = isDeanMode ? scoreObj?.deanScore !== null : scoreObj?.hodScore !== null;
                const scoreVal = localScores[k.code] ?? 0;
                const isSection5 = k.code.startsWith('5.');

                if (isDeanMode && isEditable && !isSection5) {
                  return (
                    <button
                      onClick={() => setAdjustmentKpi(k)}
                      className={cn(
                        "group relative flex flex-col items-center gap-1 p-2 rounded-sm border transition-all w-24 mx-auto shadow-sm",
                        isOverridden ? "bg-academic-gold/5 border-academic-gold" : "bg-white border-academic-border hover:border-academic-gold"
                      )}
                    >
                      <div className={cn(
                        "text-3xl font-serif font-black",
                        isOverridden ? "text-academic-gold" : "text-academic-dark"
                      )}>{scoreVal}</div>
                      <span className="text-[7px] font-bold text-academic-gold opacity-0 group-hover:opacity-100 uppercase tracking-widest transition-all">Click to Audit</span>
                      <Edit3 size={10} className="absolute top-1 right-1 text-academic-gold/20 group-hover:text-academic-gold transition-colors" />
                    </button>
                  );
                }

                return (
                  <div className="flex flex-col items-center gap-2">
                    <div className="relative group">
                      <input
                        type="number"
                        min={0}
                        max={k.max}
                        step={isSection5 ? "1" : "0.5"}
                        disabled={!isEditable}
                        className={cn(
                          "w-20 text-center font-serif font-black text-xl p-2 rounded-sm border outline-none transition-all",
                          !isEditable ? "bg-academic-paper text-academic-slate border-academic-border cursor-not-allowed" :
                            isOverridden ? "bg-academic-gold/5 text-academic-gold border-academic-gold ring-1 ring-academic-gold/20" :
                              "bg-white text-academic-dark border-academic-border focus:border-academic-dark"
                        )}
                        value={scoreVal}
                        onChange={(e) => setLocalScores(p => ({ ...p, [k.code]: parseFloat(e.target.value) || 0 }))}
                        onBlur={() => isEditable && saveKPI(k.code)}
                      />
                      {savingKpi === k.code && (
                        <div className="absolute inset-0 bg-white/80 flex items-center justify-center">
                          <div className="w-4 h-4 border-2 border-academic-gold border-t-transparent rounded-full animate-spin"></div>
                        </div>
                      )}
                    </div>
                    {isOverridden && (
                      <span className="text-[8px] font-bold text-academic-gold uppercase tracking-tighter">
                        {isSection5 ? "Auditor Rated" : "Auditor Adjusted"}
                      </span>
                    )}
                  </div>
                );
              },
              className: "w-[150px]"
            },
            {
              header: 'Remarks / Observations',
              accessor: (k) => (
                <div className="relative">
                  <textarea
                    placeholder="Provide audit rationale..."
                    disabled={!isEditable}
                    className="w-full bg-academic-paper border border-academic-border p-3 text-[11px] text-academic-dark focus:outline-none focus:border-academic-gold transition-all resize-none rounded-sm min-h-[60px]"
                    value={localRemarks[k.code] || ''}
                    onChange={(e) => setLocalRemarks(p => ({ ...p, [k.code]: e.target.value }))}
                    onBlur={() => isEditable && saveKPI(k.code)}
                  />
                  {!isEditable && <div className="absolute inset-0 bg-transparent cursor-not-allowed"></div>}
                </div>
              ),
              className: "min-w-[200px]"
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
        title={isDeanMode ? "Finalize Academic Audit?" : "Forward to Dean?"}
        description={isDeanMode
          ? "This action will permanently lock the registry for this candidate and generate the final AI performance report. You cannot undo this."
          : "The current appraisal and verified scores will be forwarded to the Dean for final validation and registry lock."
        }
        successMessage={isDeanMode
          ? "Audit Finalized. Registry entry has been successfully locked."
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
    </DashboardLayout>
  );
}
