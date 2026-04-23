import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Upload, ChevronLeft, CheckCircle2, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { BaseGridProps } from './types';

// ── Types ─────────────────────────────────────────────────────────────────────
interface CourseFileRow {
  id: string;
  courseNameCode: string;
  cosDefined: 'Yes' | 'No';
  lessonPlan: 'Yes' | 'No';
  pptsNotes: 'Yes' | 'No';
  assignments: 'Yes' | 'No';
  labManual: 'Yes' | 'No' | 'NA';
  previousPapers: 'Yes' | 'No';
  copoMapping: 'Yes' | 'No';
  coAttainment: 'Yes' | 'No';
  allOnLms: 'Yes' | 'No';
  submittedOnTime: 'Yes' | 'No';
  proofUploaded: string;
  remarks: string;
}

// ── Component ─────────────────────────────────────────────────────────────────
const CourseFileGrid: React.FC<BaseGridProps & { onEvidence?: () => void }> = ({
  initialData,
  onDataChange,
  onAutoSave,
  onClose,
  onNext,
  onPrevious,
  onEvidence,
  isReadOnly
}) => {
  const [rows, setRows] = useState<CourseFileRow[]>(() => {
    const data = typeof initialData === 'string' ? JSON.parse(initialData || '{}') : initialData;
    if (data?.rows && Array.isArray(data.rows) && data.rows.length > 0) {
      return data.rows;
    }
    return [{
      id: Math.random().toString(36).substr(2, 9),
      courseNameCode: '',
      cosDefined: 'No',
      lessonPlan: 'No',
      pptsNotes: 'No',
      assignments: 'No',
      labManual: 'NA',
      previousPapers: 'No',
      copoMapping: 'No',
      coAttainment: 'No',
      allOnLms: 'No',
      submittedOnTime: 'No',
      proofUploaded: '',
      remarks: ''
    }];
  });

  const [saving, setSaving] = useState(false);

  // Scoring Logic based on Excel Formula
  const calculateRowMarks = (row: CourseFileRow) => {
    const requiredTotal = row.labManual === 'NA' ? 7 : 8;
    const completed = [
      row.cosDefined,
      row.lessonPlan,
      row.pptsNotes,
      row.assignments,
      ...(row.labManual !== 'NA' ? [row.labManual] : []),
      row.previousPapers,
      row.copoMapping,
      row.coAttainment
    ].filter(v => v === 'Yes').length;

    const percentage = (completed / requiredTotal) * 100;

    let marks = 0;
    if (percentage === 100) marks = 25;
    else if (percentage >= 90) marks = 22;
    else if (percentage >= 80) marks = 18;
    else if (percentage >= 70) marks = 14;
    else if (percentage >= 60) marks = 10;
    else marks = 5;

    return { completed, requiredTotal, percentage, marks };
  };

  const scores = rows.filter(r => r.courseNameCode.trim() !== '').map(calculateRowMarks);
  const totalMarks = scores.reduce((sum, s) => sum + s.marks, 0);
  const calculatedScore = scores.length > 0 ? Number((totalMarks / scores.length).toFixed(2)) : 0;

  useEffect(() => {
    onDataChange({ rows, calculatedScore, coursesCount: scores.length });
  }, [rows, calculatedScore, scores.length]);

  const addRow = () => {
    if (isReadOnly) return;
    setRows([...rows, {
      id: Math.random().toString(36).substr(2, 9),
      courseNameCode: '',
      cosDefined: 'No',
      lessonPlan: 'No',
      pptsNotes: 'No',
      assignments: 'No',
      labManual: 'NA',
      previousPapers: 'No',
      copoMapping: 'No',
      coAttainment: 'No',
      allOnLms: 'No',
      submittedOnTime: 'No',
      proofUploaded: '',
      remarks: ''
    }]);
  };

  const removeRow = (id: string) => {
    if (isReadOnly) return;
    if (rows.length > 1) {
      setRows(rows.filter(r => r.id !== id));
    }
  };

  const updateRow = (id: string, field: keyof CourseFileRow, value: any) => {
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

  const renderSelect = (row: CourseFileRow, field: keyof CourseFileRow, isNAAllowed = false) => (
    <select
      disabled={isReadOnly}
      value={row[field] as string}
      onChange={(e) => updateRow(row.id, field, e.target.value)}
      className={cn(
        "w-full bg-transparent p-1.5 text-xs font-serif font-bold focus:outline-none focus:bg-academic-paper appearance-none cursor-pointer text-center disabled:cursor-default",
        row[field] === 'Yes' ? 'text-green-700' : row[field] === 'NA' ? 'text-academic-slate' : 'text-red-600'
      )}
    >
      <option value="Yes">Yes</option>
      <option value="No">No</option>
      {isNAAllowed && <option value="NA">NA</option>}
    </select>
  );

  return (
    <div className="bg-academic-paper border border-academic-border shadow-2xl rounded-sm overflow-hidden animate-in fade-in zoom-in duration-300 min-w-full">
      {/* Header */}
      <div className="p-3 border-b border-academic-border bg-white flex justify-between items-center">
        <div className="flex items-center gap-3">
          <button onClick={onClose} className="p-1 px-2 hover:bg-academic-paper border border-academic-border rounded-sm transition-all text-academic-slate hover:text-academic-dark">
            <ChevronLeft size={16} />
          </button>
          <div>
            <h2 className="font-serif text-lg font-bold text-academic-dark uppercase tracking-wide">KPI 1.9: Course File & Lesson Plan Preparation</h2>
            <p className="text-[9px] text-academic-slate uppercase font-bold tracking-[0.2em] mt-0.5">Academic Compliance & Preparation | Max 25 Marks</p>
          </div>
        </div>

        <div className="flex items-center gap-4 font-serif">
          <div className="text-right mr-4">
            <p className="text-[8px] uppercase font-bold text-academic-slate leading-none">Marks Validated</p>
            <p className="text-xl font-black text-academic-dark">{calculatedScore} <span className="text-[10px] font-normal text-academic-slate">/ 25</span></p>
          </div>
          {!isReadOnly && (
            <button
              onClick={handleManualSave}
              disabled={saving}
              className="flex items-center gap-2 px-4 py-2 bg-academic-dark text-white rounded-sm text-[10px] font-bold uppercase tracking-widest hover:bg-academic-slate transition-all shadow-md active:scale-95 disabled:opacity-50"
            >
              {saving ? <div className="w-3 h-3 border-2 border-white/30 border-t-white animate-spin rounded-full" /> : <CheckCircle2 size={12} />}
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

      <div className="bg-academic-dark text-white px-4 py-1.5 flex justify-between items-center text-[9px] tracking-widest font-bold uppercase shadow-sm">
        <div className="flex gap-4">
          <span className="opacity-80 text-academic-gold">Appraisal Standard, 2.5.1</span>
        </div>
        <div className="text-right">
          <span className="text-academic-paper opacity-90">100%=25 | 90-99%=22 | 80-89%=18 | 70-79%=14 | 60-69%=10 | &lt;60%=5</span>
        </div>
      </div>

      <div className="overflow-x-auto academic-grid">
        <table className="w-full text-left border-collapse table-fixed min-w-[1400px]">
          <thead>
            <tr className="bg-academic-paper/50 backdrop-blur-sm border-b border-academic-border shadow-sm">
              <th className="px-2 py-3 w-8 text-center text-[9px] font-bold text-academic-slate uppercase border-r border-academic-border">Sr.</th>
              <th className="px-3 py-3 w-40 text-academic-dark font-bold text-xs font-serif text-center border-r border-academic-border leading-tight">Course Name<br/>& Code</th>
              <th className="px-1 py-3 w-14 text-[9px] font-bold text-academic-slate border-r border-academic-border text-center leading-tight">COs<br/>Def?</th>
              <th className="px-1 py-3 w-14 text-[9px] font-bold text-academic-slate border-r border-academic-border text-center leading-tight">Lesson<br/>Plan?</th>
              <th className="px-1 py-3 w-16 text-[9px] font-bold text-academic-slate border-r border-academic-border text-center leading-tight">PPTs/<br/>Notes?</th>
              <th className="px-1 py-3 w-16 text-[9px] font-bold text-academic-slate border-r border-academic-border text-center leading-tight">Assign.<br/>(&ge;2)?</th>
              <th className="px-1 py-3 w-14 text-[9px] font-bold text-academic-slate border-r border-academic-border text-center leading-tight">Lab<br/>Man?</th>
              <th className="px-1 py-3 w-16 text-[9px] font-bold text-academic-slate border-r border-academic-border text-center leading-tight">Prev.<br/>Papers?</th>
              <th className="px-1 py-3 w-16 text-[9px] font-bold text-academic-slate border-r border-academic-border text-center leading-tight">CO-PO<br/>Map?</th>
              <th className="px-1 py-3 w-16 text-[9px] font-bold text-academic-slate border-r border-academic-border text-center leading-tight">CO<br/>Attain?</th>
              <th className="px-1 py-3 w-14 text-[9px] font-bold text-academic-dark bg-academic-gold/10 border-r border-academic-border text-center">LMS?</th>
              <th className="px-1 py-3 w-14 text-[9px] font-bold text-academic-dark bg-academic-gold/10 border-r border-academic-border text-center">On Time?</th>
              <th className="px-1 py-3 w-16 text-[9px] font-bold text-academic-gold uppercase border-r border-academic-border bg-academic-dark text-center leading-tight">Comp.</th>
              <th className="px-2 py-3 w-24 text-academic-slate text-[9px] font-bold text-center border-r border-academic-border leading-tight">Proof<br/>Uploaded</th>
              <th className="px-3 py-3 w-24 text-academic-dark font-serif font-bold italic text-center">Remarks</th>
              <th className="px-1 py-3 w-8"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-academic-border bg-white/60">
            {rows.map((row, index) => {
              const { completed, requiredTotal, percentage } = calculateRowMarks(row);
              return (
                <tr key={row.id} className="group hover:bg-white transition-all duration-200">
                  <td className="border-r border-academic-border text-center text-[10px] font-mono font-bold text-academic-slate/60 bg-academic-paper/10">{index + 1}</td>
                  <td className="border-r border-academic-border p-0 align-top relative">
                    <textarea
                      disabled={isReadOnly}
                      rows={2}
                      value={row.courseNameCode}
                      placeholder="e.g. CS101"
                      onChange={(e) => updateRow(row.id, 'courseNameCode', e.target.value)}
                      className="w-full h-full bg-transparent py-1.5 px-3 text-xs font-bold text-academic-dark placeholder:text-academic-slate/30 focus:outline-none focus:bg-academic-paper resize-none absolute inset-0 text-center disabled:text-academic-slate"
                      style={{ fontFamily: "'Times New Roman', Times, serif" }}
                    />
                  </td>
                  <td className="border-r border-academic-border p-0">{renderSelect(row, 'cosDefined')}</td>
                  <td className="border-r border-academic-border p-0">{renderSelect(row, 'lessonPlan')}</td>
                  <td className="border-r border-academic-border p-0">{renderSelect(row, 'pptsNotes')}</td>
                  <td className="border-r border-academic-border p-0">{renderSelect(row, 'assignments')}</td>
                  <td className="border-r border-academic-border p-0 bg-academic-paper/30">{renderSelect(row, 'labManual', true)}</td>
                  <td className="border-r border-academic-border p-0">{renderSelect(row, 'previousPapers')}</td>
                  <td className="border-r border-academic-border p-0">{renderSelect(row, 'copoMapping')}</td>
                  <td className="border-r border-academic-border p-0">{renderSelect(row, 'coAttainment')}</td>
                  <td className="border-r border-academic-border p-0 bg-academic-gold/5">{renderSelect(row, 'allOnLms')}</td>
                  <td className="border-r border-academic-border p-0 bg-academic-gold/5">{renderSelect(row, 'submittedOnTime')}</td>
                  <td className="border-r border-academic-border text-center bg-academic-dark/5 align-middle">
                    <div className="flex flex-col items-center justify-center p-1">
                      <span className="font-mono text-sm font-black text-academic-dark">{completed}</span>
                      <span className="text-[8px] font-bold text-academic-slate">/ {requiredTotal} ({Math.round(percentage)}%)</span>
                    </div>
                  </td>
                  <td className="border-r border-academic-border p-0 align-top relative">
                    <textarea
                      disabled={isReadOnly}
                      rows={2}
                      value={row.proofUploaded}
                      placeholder="Link/Ref"
                      onChange={(e) => updateRow(row.id, 'proofUploaded', e.target.value)}
                      className="w-full h-full bg-transparent py-1.5 px-2 text-[9px] font-serif focus:outline-none absolute inset-0 text-center disabled:text-academic-slate"
                    />
                  </td>
                  <td className="border-r border-academic-border p-0 align-top relative text-center">
                    <textarea
                      disabled={isReadOnly}
                      rows={2}
                      value={row.remarks}
                      placeholder="..."
                      onChange={(e) => updateRow(row.id, 'remarks', e.target.value)}
                      className="w-full h-full bg-transparent py-1.5 px-2 text-[10px] font-serif focus:outline-none absolute inset-0 border-transparent text-center disabled:text-academic-slate"
                    />
                  </td>
                  <td className="text-center align-middle">
                    {!isReadOnly && (
                      <button onClick={() => removeRow(row.id)} className="text-academic-slate/30 hover:text-red-500 transition-colors p-1"><Trash2 size={12} /></button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="p-4 border-t border-academic-border flex justify-between items-center bg-academic-paper/50">
        <div className="flex items-center gap-6">
          {!isReadOnly && (
            <button
              onClick={addRow}
              className="group flex items-center gap-2 px-6 py-2 bg-white text-academic-dark border border-academic-border shadow-sm font-serif font-bold text-xs hover:bg-academic-dark hover:text-white transition-all active:scale-95"
            >
              <Plus size={14} className="group-hover:rotate-90 transition-transform duration-300" />
              Add Course
            </button>
          )}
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

export default CourseFileGrid;
