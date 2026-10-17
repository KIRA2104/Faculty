import React, { useState, useEffect } from 'react';
import { Upload, ChevronLeft, ChevronRight, CheckCircle2, Users, GraduationCap, Building2 } from 'lucide-react';
import { BaseGridProps } from './types';

// ── Types ─────────────────────────────────────────────────────────────────────
interface StakeholderRow {
  id: string;
  type: 'student_exit' | 'alumni' | 'industry';
  label: string;
  icon: React.ReactNode;
  maxMarks: number;
  collected: boolean;
  respondents: number | '';
  responseRatePct: number | '';
  analysisReportPrepared: boolean;
  atrPrepared: boolean;
  proofDescription: string;
  remarks: string;
}

// ── Constants ─────────────────────────────────────────────────────────────────
const MARKS_MAP: Record<StakeholderRow['type'], number> = {
  student_exit: 5,
  alumni: 2.5,
  industry: 2.5,
};
const TOTAL_CAP = 10;

// ── Helpers ───────────────────────────────────────────────────────────────────
const computeScore = (rows: StakeholderRow[]): number => {
  const raw = rows.reduce((sum, r) => sum + (r.collected ? MARKS_MAP[r.type] : 0), 0);
  return Math.min(raw, TOTAL_CAP);
};

const makeDefaultRows = (): StakeholderRow[] => [
  {
    id: 'student_exit',
    type: 'student_exit',
    label: 'Student Exit Survey',
    icon: <GraduationCap size={14} />,
    maxMarks: 5,
    collected: false,
    respondents: '',
    responseRatePct: '',
    analysisReportPrepared: false,
    atrPrepared: false,
    proofDescription: '',
    remarks: '',
  },
  {
    id: 'alumni',
    type: 'alumni',
    label: 'Alumni Feedback',
    icon: <Users size={14} />,
    maxMarks: 2.5,
    collected: false,
    respondents: '',
    responseRatePct: '',
    analysisReportPrepared: false,
    atrPrepared: false,
    proofDescription: '',
    remarks: '',
  },
  {
    id: 'industry',
    type: 'industry',
    label: 'Industry / Employer Feedback',
    icon: <Building2 size={14} />,
    maxMarks: 2.5,
    collected: false,
    respondents: '',
    responseRatePct: '',
    analysisReportPrepared: false,
    atrPrepared: false,
    proofDescription: '',
    remarks: '',
  },
];

// ── Component ─────────────────────────────────────────────────────────────────
const StakeholderFeedbackGrid: React.FC<BaseGridProps> = ({
  initialData,
  onDataChange,
  onAutoSave,
  onClose,
  onNext,
  onPrevious,
  onEvidence,
  isReadOnly
}) => {
  const [rows, setRows] = useState<StakeholderRow[]>(() => {
    const data = typeof initialData === 'string' ? JSON.parse(initialData || '{}') : initialData;
    if (data?.rows && Array.isArray(data.rows) && data.rows.length === 3) {
      // Rehydrate icons (can't serialize JSX)
      return makeDefaultRows().map((def) => {
        const saved = data.rows.find((r: any) => r.id === def.id);
        return saved ? { ...def, ...saved, icon: def.icon } : def;
      });
    }
    return makeDefaultRows();
  });
  const [saving, setSaving] = useState(false);

  const calculatedScore = computeScore(rows);
  const collectedCount = rows.filter(r => r.collected).length;

  useEffect(() => {
    // Sanitize rows for any background processing/auto-saving in parent
    const serializableRows = rows.map(({ icon: _icon, label: _label, ...rest }) => rest);
    onDataChange({ rows: serializableRows, calculatedScore });
  }, [rows, calculatedScore]);

  const updateRow = (id: string, field: keyof StakeholderRow, value: any) => {
    if (isReadOnly) return;
    setRows(prev => prev.map(r => r.id === id ? { ...r, [field]: value } : r));
  };

  const handleManualSave = async () => {
    if (onAutoSave && !isReadOnly) {
      setSaving(true);
      // Strip circular React components (icons) before saving to JSON
      const serializableRows = rows.map(({ icon: _icon, label: _label, ...rest }) => rest);
      await onAutoSave({ rows: serializableRows, calculatedScore });
      setSaving(false);
    }
  };

  const scoreBadge = () => {
    if (collectedCount === 3) return { label: 'All 3 Collected — Full Marks', color: '#16a34a', bg: '#f0fdf4' };
    if (collectedCount === 2) return { label: 'Any 2 — 7.5 Marks', color: '#d97706', bg: '#fffbeb' };
    if (collectedCount === 1) return { label: 'Any 1 — 5 Marks', color: '#9333ea', bg: '#faf5ff' };
    return { label: 'None Collected — 0 Marks', color: '#dc2626', bg: '#fef2f2' };
  };
  const badge = scoreBadge();

  return (
    <div className="bg-academic-paper border border-academic-border shadow-2xl rounded-sm overflow-hidden animate-in fade-in zoom-in duration-300">
      {/* Header */}
      <div className="p-3 border-b border-academic-border bg-white flex justify-between items-center">
        <div className="flex items-center gap-3">
          <button onClick={onClose} className="p-1 px-2 hover:bg-academic-paper border border-academic-border rounded-sm transition-all text-academic-slate hover:text-academic-dark">
            <ChevronLeft size={16} />
          </button>
          <div>
            <h2 className="font-serif text-lg font-bold text-academic-dark">KPI 1.8: Stakeholder Feedback Collection</h2>
            <p className="text-[9px] text-academic-slate uppercase font-bold tracking-[0.2em] mt-0.5">Student Exit + Alumni + Industry · Survey Standards · Wt:10</p>
          </div>
        </div>
        <div className="flex items-center gap-4 font-serif">
          <div className="text-right mr-4">
            <p className="text-[8px] uppercase font-bold text-academic-slate leading-none">Marks Validated</p>
            <p className="text-xl font-black text-academic-dark">{calculatedScore} <span className="text-[10px] font-normal text-academic-slate">/ {TOTAL_CAP}</span></p>
          </div>
          {!isReadOnly && (
            <button
              onClick={handleManualSave}
              disabled={saving}
              className="flex items-center gap-2 px-4 py-2 bg-academic-dark text-white rounded-sm text-[10px] font-bold uppercase tracking-widest hover:bg-academic-slate transition-all shadow-md active:scale-95 disabled:opacity-50"
            >
              {saving
                ? <div className="w-3 h-3 border-2 border-white/30 border-t-white animate-spin rounded-full" />
                : <CheckCircle2 size={12} />}
              {saving ? 'Saving...' : 'Commit'}
            </button>
          )}
          {isReadOnly && (
            <div className="px-4 py-2 border border-academic-border text-academic-slate rounded-sm text-[10px] font-bold uppercase tracking-widest">
              Read Only
            </div>
          )}
        </div>
      </div>

      {/* Scoring Banner */}
      <div className="bg-academic-paper border-b border-academic-border">
        <div className="grid grid-cols-2 text-[9px] font-bold tracking-widest uppercase">
          <div className="bg-academic-dark text-academic-paper px-6 py-2 flex items-center gap-4">
            <span className="opacity-60">Scoring Matrix</span>
            <span className="font-serif normal-case font-medium tracking-normal">Student Exit = 5 · Alumni = 2.5 · Industry = 2.5</span>
          </div>
          <div className="bg-academic-paper border-l border-academic-border text-academic-dark px-6 py-2 flex items-center gap-4 justify-end">
            <span className="font-serif normal-case font-medium tracking-normal">All 3 = 10 · Any 2 = 7.5 · Any 1 = 5 · None = 0</span>
            <span className="opacity-60 text-academic-gold">Survey Metrics</span>
          </div>
        </div>
      </div>

      {/* Status Badge */}
      <div
        className="px-6 py-2 flex items-center gap-3 border-b border-academic-border text-[10px] font-bold font-serif"
        style={{ background: badge.bg, color: badge.color }}
      >
        <span className="text-base font-black">{calculatedScore}</span>
        <span>{badge.label}</span>
      </div>

      {/* Grid */}
      <div className="overflow-x-auto academic-grid">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-white/90 border-b border-academic-border shadow-sm">
              <th className="px-2 py-3 w-8 text-center text-[9px] font-bold text-academic-slate uppercase bg-academic-paper/30">Sr.</th>
              <th className="px-4 py-3 w-52 text-academic-dark font-bold text-sm" style={{ fontFamily: "'Times New Roman', Times, serif" }}>Stakeholder Type</th>
              <th className="px-3 py-3 w-28 text-center text-[8px] font-bold uppercase tracking-[0.1em] text-academic-slate">Collected? (Yes/No)</th>
              <th className="px-3 py-3 w-28 text-center text-[8px] font-bold uppercase tracking-[0.1em] text-academic-slate">No. of Respondents</th>
              <th className="px-3 py-3 w-24 text-center text-[8px] font-bold uppercase tracking-[0.1em] text-academic-slate">Response Rate %</th>
              <th className="px-3 py-3 w-32 text-center text-[8px] font-bold uppercase tracking-[0.1em] text-academic-slate">Analysis Report Prepared?</th>
              <th className="px-3 py-3 w-28 text-center text-[8px] font-bold uppercase tracking-[0.1em] text-academic-slate">ATR Prepared?</th>
              <th className="px-2 py-3 w-16 text-center text-[8px] font-bold uppercase tracking-[0.1em] text-academic-gold bg-academic-dark/5">Marks (Auto)</th>
              <th className="px-4 py-3 w-40 text-academic-dark font-serif font-bold italic text-center text-xs">Proof Uploaded</th>
              <th className="px-4 py-3 w-36 text-academic-dark font-serif font-bold italic text-xs">Remarks</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-academic-border bg-white/40">
            {rows.map((row, index) => {
              const rowMarks = row.collected ? MARKS_MAP[row.type] : 0;
              return (
                <tr key={row.id} className="group hover:bg-white transition-all duration-200">
                  <td className="border-r border-academic-border text-center text-[10px] font-mono font-bold text-academic-slate/60 bg-academic-paper/10">{index + 1}</td>
                  <td className="border-r border-academic-border px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span className="text-academic-gold">{row.icon}</span>
                      <span className="font-serif font-bold text-sm text-academic-dark" style={{ fontFamily: "'Times New Roman', Times, serif" }}>{row.label}</span>
                    </div>
                    <p className="text-[9px] text-academic-slate mt-0.5">Max: {row.maxMarks} marks</p>
                  </td>
                  <td className="border-r border-academic-border p-0 text-center">
                    <select
                      disabled={isReadOnly}
                      value={row.collected ? 'Yes' : 'No'}
                      onChange={e => updateRow(row.id, 'collected', e.target.value === 'Yes')}
                      className="w-full bg-transparent p-2.5 text-xs font-serif font-bold focus:outline-none focus:bg-academic-paper appearance-none cursor-pointer text-academic-dark text-center disabled:cursor-default"
                    >
                      <option>No</option><option>Yes</option>
                    </select>
                  </td>
                  <td className="border-r border-academic-border p-0">
                    <input
                      disabled={isReadOnly}
                      type="number" min="0" placeholder="0"
                      value={row.respondents}
                      onChange={e => updateRow(row.id, 'respondents', e.target.value === '' ? '' : parseInt(e.target.value) || 0)}
                      onFocus={e => e.target.select()}
                      className="w-full bg-transparent p-2.5 text-center text-xs font-bold focus:outline-none focus:bg-academic-paper [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none disabled:text-academic-slate"
                    />
                  </td>
                  <td className="border-r border-academic-border p-0">
                    <input
                      disabled={isReadOnly}
                      type="number" min="0" max="100" placeholder="0"
                      value={row.responseRatePct}
                      onChange={e => {
                        const v = e.target.value === '' ? '' : Math.min(100, Math.max(0, parseInt(e.target.value) || 0));
                        updateRow(row.id, 'responseRatePct', v);
                      }}
                      onFocus={e => e.target.select()}
                      className="w-full bg-transparent p-2.5 text-center text-xs font-bold focus:outline-none focus:bg-academic-paper [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none disabled:text-academic-slate"
                    />
                  </td>
                  <td className="border-r border-academic-border p-0 text-center">
                    <select
                      disabled={isReadOnly}
                      value={row.analysisReportPrepared ? 'Yes' : 'No'}
                      onChange={e => updateRow(row.id, 'analysisReportPrepared', e.target.value === 'Yes')}
                      className="w-full bg-transparent p-2.5 text-xs font-serif font-bold focus:outline-none focus:bg-academic-paper appearance-none cursor-pointer text-academic-dark text-center disabled:cursor-default"
                    >
                      <option>No</option><option>Yes</option>
                    </select>
                  </td>
                  <td className="border-r border-academic-border p-0 text-center">
                    <select
                      disabled={isReadOnly}
                      value={row.atrPrepared ? 'Yes' : 'No'}
                      onChange={e => updateRow(row.id, 'atrPrepared', e.target.value === 'Yes')}
                      className="w-full bg-transparent p-2.5 text-xs font-serif font-bold focus:outline-none focus:bg-academic-paper appearance-none cursor-pointer text-academic-dark text-center disabled:cursor-default"
                    >
                      <option>No</option><option>Yes</option>
                    </select>
                  </td>
                  <td className="border-r border-academic-border text-center bg-academic-dark/5">
                    <span className="font-mono text-[11px] font-black" style={{ color: rowMarks > 0 ? '#b45309' : '#94a3b8' }}>{rowMarks}</span>
                  </td>
                  <td className="border-r border-academic-border p-0">
                    <input
                      disabled={isReadOnly}
                      type="text" value={row.proofDescription}
                      placeholder="Questionnaire / Analysis report…"
                      onChange={e => updateRow(row.id, 'proofDescription', e.target.value)}
                      className="w-full bg-transparent p-2.5 text-[9px] font-serif focus:outline-none focus:bg-academic-paper disabled:text-academic-slate"
                    />
                  </td>
                  <td className="border-r border-academic-border p-0">
                    <input
                      disabled={isReadOnly}
                      type="text" value={row.remarks} placeholder="Remarks…"
                      onChange={e => updateRow(row.id, 'remarks', e.target.value)}
                      className="w-full bg-transparent p-2.5 text-[9px] font-serif focus:outline-none focus:bg-academic-paper disabled:text-academic-slate"
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr className="bg-academic-dark text-academic-paper font-serif font-bold">
              <td colSpan={7} className="px-6 py-3 text-right text-[10px] uppercase tracking-[0.3em] opacity-70">KPI 1.8 Total (Max 10)</td>
              <td className="text-center border-x border-white/10 text-academic-gold text-lg font-black">{calculatedScore}</td>
              <td colSpan={2} className="px-4 text-[9px] opacity-60 italic">{collectedCount} / 3 stakeholders · Survey Targets</td>
            </tr>
          </tfoot>
        </table>
      </div>

      {/* Footer */}
      <div className="p-4 bg-academic-paper border-t border-academic-border flex justify-between items-center">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-4 py-1">
            <div className="flex flex-col">
              <p className="text-[8px] uppercase font-bold text-academic-slate tracking-widest leading-none mb-0.5">Stakeholders Collected</p>
              <p className="text-[10px] font-serif italic text-academic-dark">{collectedCount} / 3 · {calculatedScore} marks earned</p>
            </div>
            <div className="flex flex-col border-l border-academic-border pl-4">
              <p className="text-[8px] uppercase font-bold text-academic-slate tracking-widest leading-none mb-0.5">Evidence Required</p>
              <p className="text-[10px] font-serif italic text-academic-dark">Questionnaire + Analysis Report + ATR + BoS Minutes</p>
            </div>
            <div className="flex flex-col border-l border-academic-border pl-4">
              <p className="text-[8px] uppercase font-bold text-academic-slate tracking-widest leading-none mb-0.5">Appraisal Metric</p>
              <p className="text-[10px] font-serif italic text-academic-dark">Academic Standard · QIM · Wt:10</p>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button className="flex items-center gap-2 px-4 py-2 bg-academic-dark/5 text-academic-dark border border-academic-border rounded-sm text-[10px] font-bold uppercase tracking-widest hover:bg-academic-dark hover:text-white transition-all"
            onClick={onEvidence}>
            <Upload size={12} /> Evidence
          </button>

          <div className="w-[1px] h-8 bg-academic-border mx-2" />

          {onPrevious && (
            <button
              onClick={onPrevious}
              className="flex items-center gap-2 px-4 py-2 bg-white text-academic-dark border border-academic-border text-[10px] font-bold uppercase tracking-widest hover:bg-academic-paper transition-all font-serif"
            >
              <ChevronLeft size={12} /> Previous
            </button>
          )}

          <button
            onClick={onClose}
            className="flex items-center gap-2 px-4 py-2 bg-white text-academic-dark border border-academic-border text-[10px] font-bold uppercase tracking-widest hover:bg-academic-paper transition-all font-serif"
          >
            {isReadOnly ? 'Close' : 'Close Form'}
          </button>

          {onNext && (
            <button
              onClick={onNext}
              className="flex items-center gap-2 px-5 py-2 bg-academic-dark text-white border border-academic-dark text-[10px] font-bold uppercase tracking-widest hover:bg-academic-gold hover:border-academic-gold transition-all font-serif shadow-md active:scale-95"
            >
              Next KPI <ChevronRight size={12} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default StakeholderFeedbackGrid;
