import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Upload, ChevronLeft, CheckCircle2, ChevronRight } from 'lucide-react';
import { BaseGridProps } from './types';

// ── Types ─────────────────────────────────────────────────────────────────────
interface FeedbackRow {
  id: string;
  courseNameCode: string;
  semester: string;
  studentsEnrolled: number;
  respondents: number;
  averageRating: number;
  proofDescription: string;
  remarks: string;
}

// ── Helpers ───────────────────────────────────────────────────────────────────
const makeEmptyRow = (): FeedbackRow => ({
  id: Math.random().toString(36).substr(2, 9),
  courseNameCode: '',
  semester: 'Sem 1',
  studentsEnrolled: 0,
  respondents: 0,
  averageRating: 0,
  proofDescription: '',
  remarks: '',
});

// =IF(D=0,"",ROUND(E/D*100,1))
const getResponseRate = (row: FeedbackRow): number | null => {
  if (row.studentsEnrolled === 0) return null;
  return Math.round((row.respondents / row.studentsEnrolled) * 1000) / 10;
};

const calcKpiMarks = (avgRating: number | null): number => {
  if (avgRating === null) return 0;
  if (avgRating >= 4.5) return 10;
  if (avgRating >= 4.0) return 8;
  if (avgRating >= 3.5) return 6;
  if (avgRating >= 3.0) return 4;
  return 2;
};

const ratingColor = (r: number | null) => {
  if (r === null) return 'text-academic-slate/30';
  if (r >= 4.5) return 'text-emerald-600';
  if (r >= 4.0) return 'text-academic-gold';
  if (r >= 3.5) return 'text-amber-500';
  return 'text-red-500';
};

// ── Component ─────────────────────────────────────────────────────────────────
const StudentFeedbackGrid: React.FC<BaseGridProps> = ({
  initialData,
  onDataChange,
  onAutoSave,
  onClose,
  onNext,
  onPrevious,
  onEvidence,
  isReadOnly
}) => {
  const [rows, setRows] = useState<FeedbackRow[]>(() => {
    const data = typeof initialData === 'string' ? JSON.parse(initialData || '{}') : initialData;
    if (data?.rows && Array.isArray(data.rows) && data.rows.length > 0) return data.rows;
    return [makeEmptyRow()];
  });
  const [saving, setSaving] = useState(false);

  const validRows = rows.filter(r => r.courseNameCode.trim() !== '' && r.studentsEnrolled > 0 && r.averageRating > 0);
  const overallAvgRating: number | null = validRows.length > 0
    ? Math.round(validRows.reduce((sum, r) => sum + r.averageRating, 0) / validRows.length * 100) / 100
    : null;
  const calculatedScore = calcKpiMarks(overallAvgRating);

  useEffect(() => {
    onDataChange({ rows, overallAvgRating, calculatedScore });
  }, [rows, overallAvgRating, calculatedScore]);

  const addRow = () => {
    if (isReadOnly || rows.length >= 10) return;
    setRows([...rows, makeEmptyRow()]);
  };

  const removeRow = (id: string) => {
    if (isReadOnly) return;
    if (rows.length > 1) setRows(rows.filter(r => r.id !== id));
  };

  const updateRow = (id: string, field: keyof FeedbackRow, value: any) => {
    if (isReadOnly) return;
    let v = value;
    if (['studentsEnrolled', 'respondents'].includes(field as string)) v = Math.max(0, Number(value) || 0);
    if (field === 'averageRating') v = Math.min(5, Math.max(0, Number(value) || 0));
    setRows(rows.map(r => r.id === id ? { ...r, [field]: v } : r));
  };

  const handleManualSave = async () => {
    if (onAutoSave && !isReadOnly) {
      setSaving(true);
      await onAutoSave({ rows, overallAvgRating, calculatedScore });
      setSaving(false);
    }
  };

  const slabLabel = (r: number | null) => {
    if (r === null) return '—';
    if (r >= 4.5) return '≥4.5 / 5';
    if (r >= 4.0) return '4.0–4.49';
    if (r >= 3.5) return '3.5–3.99';
    if (r >= 3.0) return '3.0–3.49';
    return '<3.0';
  };

  return (
    <div className="bg-academic-paper border border-academic-border shadow-2xl rounded-sm overflow-hidden animate-in fade-in zoom-in duration-300">
      {/* Header */}
      <div className="p-3 border-b border-academic-border bg-white flex justify-between items-center">
        <div className="flex items-center gap-3">
          <button onClick={onClose} className="p-1 px-2 hover:bg-academic-paper border border-academic-border rounded-sm transition-all text-academic-slate hover:text-academic-dark">
            <ChevronLeft size={16} />
          </button>
          <div>
            <h2 className="font-serif text-lg font-bold text-academic-dark">KPI 1.6: Student Feedback Score</h2>
            <p className="text-[9px] text-academic-slate uppercase font-bold tracking-[0.2em] mt-0.5">ERP-based · Min 70% response rate · Out of 5</p>
          </div>
        </div>
        <div className="flex items-center gap-4 font-serif">
          <div className="text-right mr-4">
            <p className="text-[8px] uppercase font-bold text-academic-slate leading-none">Marks Validated</p>
            <p className="text-xl font-black text-academic-dark">{calculatedScore} <span className="text-[10px] font-normal text-academic-slate">/ 10</span></p>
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

      {/* Banners */}
      <div className="bg-academic-paper border-b border-academic-border">
        <div className="grid grid-cols-1 md:grid-cols-2 text-[9px] font-bold tracking-widest uppercase">
          <div className="bg-academic-dark text-academic-paper px-6 py-2 flex items-center gap-4">
            <span className="opacity-60">Scoring Slab</span>
            <span className="font-serif normal-case font-medium tracking-normal">≥4.5=10 · 4.0–4.49=8 · 3.5–3.99=6 · 3.0–3.49=4 · &lt;3.0=2</span>
          </div>
          <div className="bg-academic-paper border-l border-academic-border text-academic-dark px-6 py-2 flex items-center gap-4 justify-end">
            <span className="font-serif normal-case font-medium tracking-normal">Must be ERP-based · Min 70% response rate per course</span>
            <span className="opacity-60 text-academic-gold">Appraisal Standard</span>
          </div>
        </div>
      </div>

      {/* Grid */}
      <div className="overflow-x-auto academic-grid">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-white/90 border-b border-academic-border shadow-sm">
              <th className="px-2 py-3 w-10 text-center text-[9px] font-bold text-academic-slate uppercase bg-academic-paper/30">Sr.</th>
              <th className="px-4 py-3 w-1/4 text-academic-dark font-bold text-sm" style={{ fontFamily: "'Times New Roman', Times, serif" }}>Course Name & Code</th>
              <th className="px-3 py-3 w-24 text-academic-dark font-serif font-bold italic text-xs">Semester</th>
              <th className="px-2 py-3 w-20 text-center text-[8px] font-bold uppercase tracking-[0.1em] text-academic-slate">Students Enrolled</th>
              <th className="px-2 py-3 w-20 text-center text-[8px] font-bold uppercase tracking-[0.1em] text-academic-slate">Respondents</th>
              <th className="px-2 py-3 w-20 text-center text-[8px] font-bold uppercase tracking-[0.1em] text-academic-gold bg-academic-dark/5">Response Rate % (Auto)</th>
              <th className="px-2 py-3 w-24 text-center text-[8px] font-bold uppercase tracking-[0.1em] text-academic-slate">Avg Rating (out of 5)</th>
              <th className="px-4 py-3 w-40 text-academic-dark font-serif font-bold italic text-center text-xs">Proof Uploaded</th>
              <th className="px-4 py-3 w-36 text-academic-dark font-serif font-bold italic text-xs">Remarks</th>
              {!isReadOnly && <th className="px-1 py-3 w-10" />}
            </tr>
          </thead>
          <tbody className="divide-y divide-academic-border bg-white/40">
            {rows.map((row, index) => {
              const rr = getResponseRate(row);
              const rrOk = rr !== null && rr >= 70;
              return (
                <tr key={row.id} className="group hover:bg-white transition-all duration-200">
                  <td className="border-r border-academic-border text-center text-[10px] font-mono font-bold text-academic-slate/60 bg-academic-paper/10">{index + 1}</td>
                  <td className="border-r border-academic-border p-0 align-top">
                    <textarea
                      disabled={isReadOnly}
                      rows={1}
                      value={row.courseNameCode}
                      placeholder="e.g. Data Structures (CS201)"
                      onChange={e => updateRow(row.id, 'courseNameCode', e.target.value)}
                      className="w-full bg-transparent py-2.5 px-4 text-sm font-medium text-academic-dark placeholder:text-academic-slate/30 focus:outline-none focus:bg-academic-paper resize-none overflow-hidden disabled:text-academic-slate"
                      style={{ fontFamily: "'Times New Roman', Times, serif" }}
                      onInput={e => { const t = e.target as HTMLTextAreaElement; t.style.height='36px'; t.style.height=t.scrollHeight+'px'; }}
                      ref={el => { if(el){el.style.height='36px';el.style.height=el.scrollHeight+'px';} }}
                    />
                  </td>
                  <td className="border-r border-academic-border p-0">
                    <select
                      disabled={isReadOnly}
                      value={row.semester}
                      onChange={e => updateRow(row.id, 'semester', e.target.value)}
                      className="w-full bg-transparent p-2.5 text-xs font-serif font-bold focus:outline-none focus:bg-academic-paper appearance-none cursor-pointer text-academic-dark disabled:cursor-default"
                    >
                      <option>Sem 1</option><option>Sem 2</option><option>Summer</option><option>Annual</option>
                    </select>
                  </td>
                  <td className="border-r border-academic-border p-0 leading-none">
                    <input
                      disabled={isReadOnly}
                      type="number" min="0" max="500" placeholder="0"
                      value={row.studentsEnrolled === 0 ? '' : row.studentsEnrolled}
                      onChange={e => updateRow(row.id, 'studentsEnrolled', e.target.value===''?0:parseInt(e.target.value)||0)}
                      onFocus={e => e.target.select()}
                      className="w-full bg-transparent p-2.5 text-center text-xs font-bold focus:outline-none focus:bg-academic-paper [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none disabled:text-academic-slate"
                    />
                  </td>
                  <td className="border-r border-academic-border p-0 leading-none">
                    <input
                      disabled={isReadOnly}
                      type="number" min="0" max="500" placeholder="0"
                      value={row.respondents === 0 ? '' : row.respondents}
                      onChange={e => updateRow(row.id, 'respondents', e.target.value===''?0:parseInt(e.target.value)||0)}
                      onFocus={e => e.target.select()}
                      className="w-full bg-transparent p-2.5 text-center text-xs font-bold focus:outline-none focus:bg-academic-paper [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none disabled:text-academic-slate"
                    />
                  </td>
                  <td className="border-r border-academic-border text-center bg-academic-dark/5">
                    <div className="flex flex-col items-center">
                      <span className={`font-mono text-[11px] font-black ${rr===null?'text-academic-slate/30':rrOk?'text-emerald-600':'text-red-500'}`}>
                        {rr===null?'—':`${rr}%`}
                      </span>
                      {rr!==null && !rrOk && <span className="text-[7px] text-red-400 font-bold">Below 70%</span>}
                    </div>
                  </td>
                  <td className="border-r border-academic-border p-0 leading-none">
                    <input
                      disabled={isReadOnly}
                      type="number" min="0" max="5" step="0.1" placeholder="0.0"
                      value={row.averageRating === 0 ? '' : row.averageRating}
                      onChange={e => updateRow(row.id, 'averageRating', e.target.value===''?0:parseFloat(e.target.value)||0)}
                      onFocus={e => e.target.select()}
                      className={`w-full bg-transparent p-2.5 text-center text-xs font-bold focus:outline-none focus:bg-academic-paper [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none ${ratingColor(row.averageRating||null)} disabled:text-academic-slate`}
                    />
                  </td>
                  <td className="border-r border-academic-border p-0">
                    <input
                      disabled={isReadOnly}
                      type="text" value={row.proofDescription}
                      placeholder="ERP screenshot / report…"
                      onChange={e => updateRow(row.id, 'proofDescription', e.target.value)}
                      className="w-full bg-transparent p-2.5 text-[9px] font-serif focus:outline-none disabled:text-academic-slate"
                    />
                  </td>
                  <td className="border-r border-academic-border p-0">
                    <input
                      disabled={isReadOnly}
                      type="text" value={row.remarks} placeholder="Remarks…"
                      onChange={e => updateRow(row.id, 'remarks', e.target.value)}
                      className="w-full bg-transparent p-2.5 text-[9px] font-serif focus:outline-none disabled:text-academic-slate"
                    />
                  </td>
                  {!isReadOnly && (
                    <td className="text-center">
                      <button onClick={() => removeRow(row.id)} className="text-academic-slate/30 hover:text-red-500 transition-colors p-1"><Trash2 size={10} /></button>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-academic-border bg-academic-paper/60">
              <td colSpan={6} className="px-6 py-2.5 text-right text-[10px] font-bold uppercase tracking-[0.2em] text-academic-slate">Overall Average Rating</td>
              <td className="text-center bg-academic-dark/5 border-x border-academic-border py-2.5">
                <span className={`font-mono text-sm font-black ${ratingColor(overallAvgRating)}`}>{overallAvgRating===null?'—':overallAvgRating.toFixed(2)}</span>
              </td>
              <td colSpan={3} className="px-4 py-2.5 text-[9px] text-academic-slate italic">{overallAvgRating!==null && `Slab: ${slabLabel(overallAvgRating)}`}</td>
            </tr>
            <tr className="bg-academic-dark text-academic-paper font-serif font-bold">
              <td colSpan={6} className="px-6 py-3 text-right text-[10px] uppercase tracking-[0.3em] opacity-70">KPI 1.6 Marks</td>
              <td className="text-center border-x border-white/10 text-academic-gold text-lg font-black">{calculatedScore}</td>
              <td colSpan={3} className="px-4 text-[9px] opacity-60 italic">/ 10 · Appraisal Standard</td>
            </tr>
          </tfoot>
        </table>
      </div>

      {/* Footer */}
      <div className="p-4 bg-academic-paper border-t border-academic-border flex justify-between items-center bg-academic-paper/50">
        <div className="flex items-center gap-6">
          {!isReadOnly && (
            <button
              onClick={addRow}
              disabled={rows.length >= 10}
              className="group flex items-center gap-2 px-6 py-2 bg-white text-academic-dark border border-academic-border shadow-sm font-serif font-bold text-xs hover:bg-academic-dark hover:text-white transition-all active:scale-95 disabled:opacity-40"
            >
              <Plus size={14} className="group-hover:rotate-90 transition-transform duration-300" /> Add Course
            </button>
          )}
          <div className="flex items-center gap-4 border-l border-academic-border pl-6 py-1">
            <div className="flex flex-col">
              <p className="text-[8px] uppercase font-bold text-academic-slate tracking-widest leading-none mb-0.5">Valid Courses</p>
              <p className="text-[10px] font-serif italic text-academic-dark">{validRows.length} of {rows.length} counted</p>
            </div>
            <div className="flex flex-col border-l border-academic-border pl-4">
              <p className="text-[8px] uppercase font-bold text-academic-slate tracking-widest leading-none mb-0.5">Appraisal Metrics</p>
              <p className="text-[10px] font-serif italic text-academic-dark">Academic Standard · 1.4.1</p>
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

export default StudentFeedbackGrid;
