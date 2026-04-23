import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Upload, ChevronLeft, CheckCircle2, ChevronRight } from 'lucide-react';
import { BaseGridProps } from './types';

// ── Types ───────────────────────────────────────────────────────────────────
interface ExamDutyRow {
  id: string;
  dutyType: string;
  courseExamName: string;
  examType: string;
  dates: string;
  details: string;
  proofDescription: string;
  remarks: string;
}

// ── Constants ────────────────────────────────────────────────────────────────
const DUTY_TYPES = ['Paper Setting', 'Answer Evaluation', 'Invigilation', 'Question Bank'];
const EXAM_TYPES = ['Internal', 'University'];

// Marks per entry and max entries per type
const DUTY_CONFIG: Record<string, { marks: number; maxCount: number }> = {
  'Paper Setting':     { marks: 3, maxCount: 2 },
  'Answer Evaluation': { marks: 2, maxCount: 2 },
  'Invigilation':      { marks: 1, maxCount: 2 },
  'Question Bank':     { marks: 2, maxCount: 1 },
};

const TOTAL_CAP = 10;

const makeEmptyRow = (): ExamDutyRow => ({
  id: Math.random().toString(36).substr(2, 9),
  dutyType: DUTY_TYPES[0],
  courseExamName: '',
  examType: EXAM_TYPES[0],
  dates: '',
  details: '',
  proofDescription: '',
  remarks: '',
});

// ── Component ────────────────────────────────────────────────────────────────
const ExaminationDutiesGrid: React.FC<BaseGridProps> = ({
  initialData,
  onDataChange,
  onAutoSave,
  onClose,
  onNext,
  onPrevious,
  onEvidence,
  isReadOnly
}) => {
  const [rows, setRows] = useState<ExamDutyRow[]>(() => {
    const data = typeof initialData === 'string' ? JSON.parse(initialData || '{}') : initialData;
    if (data?.rows && Array.isArray(data.rows) && data.rows.length > 0) return data.rows;
    return [makeEmptyRow()];
  });

  const [saving, setSaving] = useState(false);

  // ── Scoring ─────────────────────────────────────────────────────────────────
  // Per row: eligible only if courseExamName is filled
  // Per type: only count up to maxCount entries → rest get 0
  // Total: capped at TOTAL_CAP
  const getRowMarks = (row: ExamDutyRow, index: number): number => {
    if (row.courseExamName.trim() === '') return 0;
    const cfg = DUTY_CONFIG[row.dutyType];
    if (!cfg) return 0;
    // How many eligible rows of the same duty type come before this row?
    const countBefore = rows
      .slice(0, index)
      .filter(r => r.dutyType === row.dutyType && r.courseExamName.trim() !== '').length;
    return countBefore < cfg.maxCount ? cfg.marks : 0;
  };

  const rawTotal = rows.reduce((sum, row, idx) => sum + getRowMarks(row, idx), 0);
  const calculatedScore = Math.min(rawTotal, TOTAL_CAP);

  useEffect(() => {
    onDataChange({ rows, calculatedScore, rawTotal });
  }, [rows, calculatedScore, rawTotal]);

  // ── Helpers ──────────────────────────────────────────────────────────────────
  const addRow = () => {
    if (isReadOnly || rows.length >= 10) return;
    setRows([...rows, makeEmptyRow()]);
  };

  const removeRow = (id: string) => {
    if (isReadOnly) return;
    if (rows.length > 1) setRows(rows.filter(r => r.id !== id));
  };

  const updateRow = (id: string, field: keyof ExamDutyRow, value: string) => {
    if (isReadOnly) return;
    setRows(rows.map(r => r.id === id ? { ...r, [field]: value } : r));
  };

  const handleManualSave = async () => {
    if (onAutoSave && !isReadOnly) {
      setSaving(true);
      await onAutoSave({ rows, calculatedScore });
      setSaving(false);
    }
  };

  // ── Breakdown for footer ─────────────────────────────────────────────────────
  const breakdown = Object.entries(DUTY_CONFIG).map(([type, cfg]) => {
    const eligible = rows.filter(r => r.dutyType === type && r.courseExamName.trim() !== '');
    const counted = Math.min(eligible.length, cfg.maxCount);
    return { type, score: counted * cfg.marks, max: cfg.maxCount * cfg.marks };
  });

  // ── Render ───────────────────────────────────────────────────────────────────
  return (
    <div className="bg-academic-paper border border-academic-border shadow-2xl rounded-sm overflow-hidden animate-in fade-in zoom-in duration-300">

      {/* ── Header ── */}
      <div className="p-3 border-b border-academic-border bg-white flex justify-between items-center">
        <div className="flex items-center gap-3">
          <button
            onClick={onClose}
            className="p-1 px-2 hover:bg-academic-paper border border-academic-border rounded-sm transition-all text-academic-slate hover:text-academic-dark"
          >
            <ChevronLeft size={16} />
          </button>
          <div>
            <h2 className="font-serif text-lg font-bold text-academic-dark">
              KPI 1.4: Examination Duties
            </h2>
            <p className="text-[9px] text-academic-slate uppercase font-bold tracking-[0.2em] mt-0.5">
              Paper Setting · Evaluation · Invigilation · Question Bank
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 font-serif">
          <div className="text-right mr-4">
            <p className="text-[8px] uppercase font-bold text-academic-slate leading-none">Marks Validated</p>
            <p className="text-xl font-black text-academic-dark">
              {calculatedScore}{' '}
              <span className="text-[10px] font-normal text-academic-slate">/ {TOTAL_CAP}</span>
            </p>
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

      {/* ── Scoring Banners ── */}
      <div className="bg-academic-paper border-b border-academic-border">
        <div className="grid grid-cols-1 md:grid-cols-2 text-[9px] font-bold tracking-widest uppercase">
          <div className="bg-academic-dark text-academic-paper px-6 py-2 flex items-center gap-4">
            <span className="opacity-60">Scoring Matrix</span>
            <span className="font-serif normal-case font-medium tracking-normal">
              Paper Setting=3/paper (max 2) · Evaluation=2/duty (max 2) · Invigilation=1/slot (max 2) · QB=2 (flat)
            </span>
          </div>
          <div className="bg-academic-paper border-l border-academic-border text-academic-dark px-6 py-2 flex items-center gap-4 justify-end">
            <span className="font-serif normal-case font-medium tracking-normal">
              Max possible 14 → CAPPED at 10
            </span>
            <span className="opacity-60 text-academic-gold">Appraisal Standard</span>
          </div>
        </div>
      </div>

      {/* ── Grid ── */}
      <div className="overflow-x-auto academic-grid">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-white/90 backdrop-blur-sm border-b border-academic-border shadow-sm">
              <th className="px-2 py-3 w-10 text-center text-[9px] font-bold text-academic-slate uppercase bg-academic-paper/30">Sr.</th>
              <th className="px-3 py-3 w-36 text-academic-dark font-serif font-bold italic text-xs">Duty Type</th>
              <th className="px-4 py-3 w-1/4 text-academic-dark font-bold text-sm" style={{ fontFamily: "'Times New Roman', Times, serif" }}>Course / Exam Name</th>
              <th className="px-3 py-3 w-28 text-academic-dark font-serif font-bold italic text-xs">Exam Type</th>
              <th className="px-3 py-3 w-28 text-academic-dark font-serif font-bold text-xs">Date(s)</th>
              <th className="px-4 py-3 w-1/5 text-academic-dark font-serif font-bold italic text-xs">Details (Scripts / Slot / QB items)</th>
              <th className="px-2 py-3 w-16 text-center text-[8px] font-bold uppercase tracking-[0.1em] text-academic-gold bg-academic-dark/5">Sub-Score</th>
              <th className="px-4 py-3 w-40 text-academic-dark font-serif font-bold italic text-center text-xs">Proof Uploaded</th>
              <th className="px-4 py-3 w-36 text-academic-dark font-serif font-bold italic text-xs">Remarks</th>
              {!isReadOnly && <th className="px-1 py-3 w-10" />}
            </tr>
          </thead>
          <tbody className="divide-y divide-academic-border bg-white/40">
            {rows.map((row, index) => (
              <tr key={row.id} className="group hover:bg-white transition-all duration-200">
                {/* Sr. */}
                <td className="border-r border-academic-border text-center text-[10px] font-mono font-bold text-academic-slate/60 bg-academic-paper/10">
                  {index + 1}
                </td>

                <td className="border-r border-academic-border p-0">
                  <select
                    disabled={isReadOnly}
                    value={row.dutyType}
                    onChange={e => updateRow(row.id, 'dutyType', e.target.value)}
                    className="w-full bg-transparent p-2.5 text-xs font-serif font-bold focus:outline-none focus:bg-academic-paper appearance-none cursor-pointer text-academic-dark disabled:cursor-default"
                  >
                    {DUTY_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </td>

                <td className="border-r border-academic-border p-0 align-top">
                  <textarea
                    disabled={isReadOnly}
                    rows={1}
                    value={row.courseExamName}
                    placeholder="e.g. Engineering Mathematics III"
                    onChange={e => updateRow(row.id, 'courseExamName', e.target.value)}
                    className="w-full bg-transparent py-2.5 px-4 text-sm font-medium text-academic-dark placeholder:text-academic-slate/30 focus:outline-none focus:bg-academic-paper resize-none overflow-hidden disabled:text-academic-slate"
                    style={{ fontFamily: "'Times New Roman', Times, serif" }}
                    onInput={e => {
                      const t = e.target as HTMLTextAreaElement;
                      t.style.height = '36px';
                      t.style.height = t.scrollHeight + 'px';
                    }}
                    ref={el => {
                      if (el) { el.style.height = '36px'; el.style.height = el.scrollHeight + 'px'; }
                    }}
                  />
                </td>

                <td className="border-r border-academic-border p-0">
                  <select
                    disabled={isReadOnly}
                    value={row.examType}
                    onChange={e => updateRow(row.id, 'examType', e.target.value)}
                    className="w-full bg-transparent p-2.5 text-xs font-serif font-bold focus:outline-none focus:bg-academic-paper appearance-none cursor-pointer text-academic-dark disabled:cursor-default"
                  >
                    {EXAM_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </td>

                <td className="border-r border-academic-border p-0">
                  <input
                    type="date"
                    disabled={isReadOnly}
                    value={row.dates}
                    onChange={e => updateRow(row.id, 'dates', e.target.value)}
                    className="w-full bg-transparent p-2.5 text-[10px] font-mono focus:outline-none focus:bg-academic-paper disabled:text-academic-slate"
                  />
                </td>

                <td className="border-r border-academic-border p-0">
                  <input
                    type="text"
                    disabled={isReadOnly}
                    value={row.details}
                    placeholder="e.g. 42 scripts / Slot A / 20 MCQs"
                    onChange={e => updateRow(row.id, 'details', e.target.value)}
                    className="w-full bg-transparent p-2.5 text-[10px] font-serif focus:outline-none focus:bg-academic-paper disabled:text-academic-slate"
                  />
                </td>

                <td className="border-r border-academic-border text-center bg-academic-dark/5">
                  <span className="font-mono text-[10px] font-black text-academic-gold">
                    {getRowMarks(row, index)}
                  </span>
                </td>

                <td className="border-r border-academic-border p-0">
                  <input
                    type="text"
                    disabled={isReadOnly}
                    value={row.proofDescription}
                    placeholder="Exam cell appt. / Evaluation order…"
                    onChange={e => updateRow(row.id, 'proofDescription', e.target.value)}
                    className="w-full bg-transparent p-2.5 text-[9px] font-serif focus:outline-none disabled:text-academic-slate"
                  />
                </td>

                <td className="border-r border-academic-border p-0">
                  <input
                    type="text"
                    disabled={isReadOnly}
                    value={row.remarks}
                    placeholder="Remarks…"
                    onChange={e => updateRow(row.id, 'remarks', e.target.value)}
                    className="w-full bg-transparent p-2.5 text-[9px] font-serif focus:outline-none disabled:text-academic-slate"
                  />
                </td>

                {!isReadOnly && (
                  <td className="text-center">
                    <button
                      onClick={() => removeRow(row.id)}
                      className="text-academic-slate/30 hover:text-red-500 transition-colors p-1"
                    >
                      <Trash2 size={10} />
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* ── Footer ── */}
      <div className="p-4 bg-academic-paper border-t border-academic-border flex justify-between items-center bg-academic-paper/50">
        <div className="flex items-center gap-6">
          {!isReadOnly && (
            <button
              onClick={addRow}
              disabled={rows.length >= 10}
              className="group flex items-center gap-2 px-6 py-2 bg-white text-academic-dark border border-academic-border shadow-sm font-serif font-bold text-xs hover:bg-academic-dark hover:text-white transition-all active:scale-95 disabled:opacity-40"
            >
              <Plus size={14} className="group-hover:rotate-90 transition-transform duration-300" />
              Add Entry
            </button>
          )}

          {/* Breakdown chips */}
          <div className="flex items-center gap-3 border-l border-academic-border pl-6">
            {breakdown.map(b => (
              <div key={b.type} className="flex flex-col items-center">
                <p className="text-[8px] uppercase font-bold text-academic-slate tracking-widest leading-none mb-0.5">
                  {b.type === 'Answer Evaluation' ? 'Evaluation' : b.type}
                </p>
                <p className="text-[10px] font-serif font-black text-academic-dark">
                  {b.score}
                  <span className="font-normal text-academic-slate">/{b.max}</span>
                </p>
              </div>
            ))}
            <div className="flex flex-col items-center border-l border-academic-border pl-3">
              <p className="text-[8px] uppercase font-bold text-academic-gold tracking-widest leading-none mb-0.5">Total</p>
              <p className="text-[10px] font-serif font-black text-academic-gold">
                {calculatedScore}<span className="font-normal text-academic-slate">/10</span>
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button 
            onClick={onEvidence}
            className="flex items-center gap-2 px-4 py-2 bg-academic-dark/5 text-academic-dark border border-academic-border rounded-sm text-[10px] font-bold uppercase tracking-widest hover:bg-academic-dark hover:text-white transition-all"
          >
            <Upload size={12} />
            Evidence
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

export default ExaminationDutiesGrid;
