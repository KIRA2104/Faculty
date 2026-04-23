import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Upload, ChevronLeft, CheckCircle2, ChevronRight } from 'lucide-react';
import { BaseGridProps } from './types';

interface RemedialSessionRow {
  id: string;
  date: string;
  topicSubject: string;
  sessionType: string;
  durationHours: number;
  studentsAttended: number;
  course: string;
  proofDescription: string;
}

const SESSION_TYPES = [
  'Remedial',
  'Bridge Course',
  'Doubt Clearing',
  'Exam Prep',
  'Value-Added',
];

const MAX_SESSIONS = 5;
const MARKS_PER_SESSION = 2;
const MAX_MARKS = 10;

interface ExtendedBaseGridProps extends BaseGridProps {
  onEvidence?: () => void;
}

const RemedialTeachingGrid: React.FC<ExtendedBaseGridProps> = ({
  initialData,
  onDataChange,
  onAutoSave,
  onClose,
  onNext,
  onPrevious,
  onEvidence,
  isReadOnly
}) => {
  const [rows, setRows] = useState<RemedialSessionRow[]>(() => {
    const data =
      typeof initialData === 'string'
        ? JSON.parse(initialData || '{}')
        : initialData;
    if (data?.rows && Array.isArray(data.rows) && data.rows.length > 0) {
      return data.rows;
    }
    return [
      {
        id: Math.random().toString(36).substr(2, 9),
        date: '',
        topicSubject: '',
        sessionType: SESSION_TYPES[0],
        durationHours: 0,
        studentsAttended: 0,
        course: '',
        proofDescription: '',
      },
    ];
  });

  const [saving, setSaving] = useState(false);

  // Scoring: 2 marks per eligible session (min 1 hr), capped at 5 sessions = 10 marks
  const eligibleSessions = rows.filter(
    (r) => r.topicSubject.trim() !== '' && r.durationHours >= 1
  );
  const scoredCount = Math.min(eligibleSessions.length, MAX_SESSIONS);
  const calculatedScore = scoredCount * MARKS_PER_SESSION;

  useEffect(() => {
    onDataChange({ rows, calculatedScore, eligibleCount: eligibleSessions.length });
  }, [rows, calculatedScore, eligibleSessions.length]);

  const addRow = () => {
    if (isReadOnly || rows.length >= 8) return; 
    setRows([
      ...rows,
      {
        id: Math.random().toString(36).substr(2, 9),
        date: '',
        topicSubject: '',
        sessionType: SESSION_TYPES[0],
        durationHours: 0,
        studentsAttended: 0,
        course: '',
        proofDescription: '',
      },
    ]);
  };

  const removeRow = (id: string) => {
    if (isReadOnly) return;
    if (rows.length > 1) setRows(rows.filter((r) => r.id !== id));
  };

  const updateRow = (id: string, field: keyof RemedialSessionRow, value: any) => {
    if (isReadOnly) return;
    let finalValue = value;
    if (field === 'durationHours' || field === 'studentsAttended') {
      finalValue = Math.max(0, Number(value) || 0);
    }
    setRows(rows.map((r) => (r.id === id ? { ...r, [field]: finalValue } : r)));
  };

  const handleManualSave = async () => {
    if (onAutoSave && !isReadOnly) {
      setSaving(true);
      await onAutoSave({ rows, calculatedScore });
      setSaving(false);
    }
  };

  // Per-row marks: eligible only if topicSubject filled and duration >= 1 hr, and within top-5 cap
  const getRowMarks = (row: RemedialSessionRow, index: number) => {
    const eligible = row.topicSubject.trim() !== '' && row.durationHours >= 1;
    if (!eligible) return 0;
    // Count how many eligible rows come before this one
    const eligibleBefore = rows
      .slice(0, index)
      .filter((r) => r.topicSubject.trim() !== '' && r.durationHours >= 1).length;
    return eligibleBefore < MAX_SESSIONS ? MARKS_PER_SESSION : 0;
  };

  return (
    <div className="bg-academic-paper border border-academic-border shadow-2xl rounded-sm overflow-hidden animate-in fade-in zoom-in duration-300">
      {/* Header */}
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
              KPI 1.3: Extra Teaching / Remedial Classes
            </h2>
            <p className="text-[9px] text-academic-slate uppercase font-bold tracking-[0.2em] mt-0.5">
              Remedial &amp; Value-Added Sessions Registry
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 font-serif">
          <div className="text-right mr-4">
            <p className="text-[8px] uppercase font-bold text-academic-slate leading-none">
              Marks Validated
            </p>
            <p className="text-xl font-black text-academic-dark">
              {calculatedScore}{' '}
              <span className="text-[10px] font-normal text-academic-slate">/ {MAX_MARKS}</span>
            </p>
          </div>
          {!isReadOnly && (
            <button
              onClick={handleManualSave}
              disabled={saving}
              className="flex items-center gap-2 px-4 py-2 bg-academic-dark text-white rounded-sm text-[10px] font-bold uppercase tracking-widest hover:bg-academic-slate transition-all shadow-md active:scale-95 disabled:opacity-50"
            >
              {saving ? (
                <div className="w-3 h-3 border-2 border-white/30 border-t-white animate-spin rounded-full" />
              ) : (
                <CheckCircle2 size={12} />
              )}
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

      {/* Regulatory Context Banners */}
      <div className="bg-academic-paper border-b border-academic-border">
        <div className="grid grid-cols-1 md:grid-cols-2 text-[9px] font-bold tracking-widest uppercase">
          <div className="bg-academic-dark text-academic-paper px-6 py-2 flex items-center gap-4">
            <span className="opacity-60">Scoring Matrix</span>
            <span className="font-serif normal-case font-medium tracking-normal">
              2 Marks / Session (min 1 hr) · Max 5 Sessions = 10 Marks
            </span>
          </div>
          <div className="bg-academic-paper border-l border-academic-border text-academic-dark px-6 py-2 flex items-center gap-4 justify-end">
            <span className="font-serif normal-case font-medium tracking-normal">
              Types: Remedial, Bridge Course, Doubt Clearing, Exam Prep, Value-Added
            </span>
            <span className="opacity-60 text-academic-gold">Appraisal Standard · 2.6.2</span>
          </div>
        </div>
      </div>

      {/* Grid */}
      <div className="overflow-x-auto academic-grid">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-white/90 backdrop-blur-sm border-b border-academic-border shadow-sm">
              <th className="px-2 py-3 w-10 text-center text-[9px] font-bold text-academic-slate uppercase bg-academic-paper/30">
                Sr.
              </th>
              <th className="px-3 py-3 w-28 text-academic-dark font-serif font-bold text-xs">
                Date
              </th>
              <th
                className="px-4 py-3 w-1/4 text-academic-dark font-bold text-sm"
                style={{ fontFamily: "'Times New Roman', Times, serif" }}
              >
                Topic / Subject
              </th>
              <th className="px-3 py-3 w-36 text-academic-dark font-serif font-bold italic text-xs">
                Type
              </th>
              <th className="px-2 py-3 w-20 text-center text-[8px] font-bold uppercase tracking-[0.1em] text-academic-slate">
                Duration (hrs)
              </th>
              <th className="px-2 py-3 w-20 text-center text-[8px] font-bold uppercase tracking-[0.1em] text-academic-slate">
                Students Attended
              </th>
              <th className="px-3 py-3 w-28 text-academic-dark font-serif font-bold text-xs">
                Course
              </th>
              <th className="px-2 py-3 w-16 text-center text-[8px] font-bold uppercase tracking-[0.1em] text-academic-gold bg-academic-dark/5">
                Marks
              </th>
              <th className="px-4 py-3 w-48 text-academic-dark font-serif font-bold italic text-center text-xs">
                Proof Uploaded
              </th>
              {!isReadOnly && <th className="px-1 py-3 w-10" />}
            </tr>
          </thead>
          <tbody className="divide-y divide-academic-border bg-white/40">
            {rows.map((row, index) => (
              <tr key={row.id} className="group hover:bg-white transition-all duration-200">
                <td className="border-r border-academic-border text-center text-[10px] font-mono font-bold text-academic-slate/60 bg-academic-paper/10">
                  {index + 1}
                </td>

                <td className="border-r border-academic-border p-0">
                  <input
                    type="date"
                    disabled={isReadOnly}
                    value={row.date}
                    onChange={(e) => updateRow(row.id, 'date', e.target.value)}
                    className="w-full bg-transparent p-2.5 text-[10px] font-mono focus:outline-none focus:bg-academic-paper disabled:text-academic-slate"
                  />
                </td>

                <td className="border-r border-academic-border p-0 align-top">
                  <textarea
                    disabled={isReadOnly}
                    rows={1}
                    value={row.topicSubject}
                    placeholder="e.g. Laplace Transforms"
                    onChange={(e) => updateRow(row.id, 'topicSubject', e.target.value)}
                    className="w-full bg-transparent py-2.5 px-4 text-sm font-medium text-academic-dark placeholder:text-academic-slate/30 focus:outline-none focus:bg-academic-paper resize-none overflow-hidden disabled:text-academic-slate"
                    style={{ fontFamily: "'Times New Roman', Times, serif" }}
                    onInput={(e) => {
                      const t = e.target as HTMLTextAreaElement;
                      t.style.height = '36px';
                      t.style.height = t.scrollHeight + 'px';
                    }}
                    ref={(el) => {
                      if (el) {
                        el.style.height = '36px';
                        el.style.height = el.scrollHeight + 'px';
                      }
                    }}
                  />
                </td>

                <td className="border-r border-academic-border p-0">
                  <select
                    disabled={isReadOnly}
                    value={row.sessionType}
                    onChange={(e) => updateRow(row.id, 'sessionType', e.target.value)}
                    className="w-full bg-transparent p-2.5 text-xs font-serif font-bold focus:outline-none focus:bg-academic-paper appearance-none cursor-pointer text-academic-dark disabled:cursor-default"
                  >
                    {SESSION_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </td>

                <td className="border-r border-academic-border p-0 leading-none">
                  <input
                    type="number"
                    disabled={isReadOnly}
                    min="0"
                    max="10"
                    step="0.5"
                    placeholder="0"
                    value={row.durationHours === 0 ? '' : row.durationHours}
                    onChange={(e) =>
                      updateRow(
                        row.id,
                        'durationHours',
                        e.target.value === '' ? 0 : parseFloat(e.target.value) || 0
                      )
                    }
                    onFocus={(e) => e.target.select()}
                    className="w-full bg-transparent p-2.5 text-center text-xs font-bold focus:outline-none focus:bg-academic-paper [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none disabled:text-academic-slate"
                  />
                </td>

                <td className="border-r border-academic-border p-0 leading-none">
                  <input
                    type="number"
                    disabled={isReadOnly}
                    min="0"
                    max="500"
                    placeholder="0"
                    value={row.studentsAttended === 0 ? '' : row.studentsAttended}
                    onChange={(e) =>
                      updateRow(
                        row.id,
                        'studentsAttended',
                        e.target.value === '' ? 0 : parseInt(e.target.value) || 0
                      )
                    }
                    onFocus={(e) => e.target.select()}
                    className="w-full bg-transparent p-2.5 text-center text-xs font-bold focus:outline-none focus:bg-academic-paper [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none disabled:text-academic-slate"
                  />
                </td>

                <td className="border-r border-academic-border p-0">
                  <input
                    type="text"
                    disabled={isReadOnly}
                    value={row.course}
                    placeholder="e.g. MA301"
                    onChange={(e) => updateRow(row.id, 'course', e.target.value)}
                    className="w-full bg-transparent p-2.5 text-[10px] font-mono focus:outline-none focus:bg-academic-paper disabled:text-academic-slate"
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
                    placeholder="Schedule / Attendance sheet…"
                    onChange={(e) => updateRow(row.id, 'proofDescription', e.target.value)}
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

      {/* Footer */}
      <div className="p-4 bg-academic-paper border-t border-academic-border flex justify-between items-center bg-academic-paper/50">
        <div className="flex items-center gap-6">
          {!isReadOnly && (
            <button
              onClick={addRow}
              disabled={rows.length >= 8}
              className="group flex items-center gap-2 px-6 py-2 bg-white text-academic-dark border border-academic-border shadow-sm font-serif font-bold text-xs hover:bg-academic-dark hover:text-white transition-all active:scale-95 disabled:opacity-40"
            >
              <Plus size={14} className="group-hover:rotate-90 transition-transform duration-300" />
              Add Session
            </button>
          )}

          <div className="flex items-center gap-4 border-l border-academic-border pl-6 py-1">
            <div className="flex flex-col">
              <p className="text-[8px] uppercase font-bold text-academic-slate tracking-widest leading-none mb-1">
                Eligible Sessions
              </p>
              <p className="text-[10px] font-serif italic text-academic-dark">
                {Math.min(eligibleSessions.length, MAX_SESSIONS)} / {MAX_SESSIONS} counted
              </p>
            </div>
            <div className="flex flex-col border-l border-academic-border pl-4">
              <p className="text-[8px] uppercase font-bold text-academic-slate tracking-widest leading-none mb-1">
                Appraisal Metrics
              </p>
              <p className="text-[10px] font-serif italic text-academic-dark">
                Academic Standard · 2.6.2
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

export default RemedialTeachingGrid;
