import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Upload, ChevronLeft, CheckCircle2, ChevronRight, GraduationCap, Award, Lightbulb, FileText, IndianRupee } from 'lucide-react';
import { cn } from '@/lib/utils';
import { BaseGridProps } from './types';

// ── Types ─────────────────────────────────────────────────────────────────────
type OutcomeType = 
  | 'Student Patent Filed' 
  | 'Student Paper Published' 
  | 'Hackathon Win (State/National)' 
  | 'Copyright Registered' 
  | 'Seed Funding Received' 
  | '';

interface StudentResearchRow {
  id: string;
  outcomeType: OutcomeType;
  titleDescription: string;
  studentNames: string;
  level: string; // State / National / International
  details: string; // Journal / Patent No. / Hackathon Ref
  guideAppt: 'Yes' | 'No';
  proofUploaded: string;
  remarks: string;
}

// ── Constants ─────────────────────────────────────────────────────────────────
const OUTCOME_MARKS: Record<Exclude<OutcomeType, ''>, number> = {
  'Student Patent Filed': 20,
  'Student Paper Published': 15,
  'Hackathon Win (State/National)': 20,
  'Copyright Registered': 5,
  'Seed Funding Received': 20,
};

const OUTCOME_OPTIONS: OutcomeType[] = [
  'Student Patent Filed',
  'Student Paper Published',
  'Hackathon Win (State/National)',
  'Copyright Registered',
  'Seed Funding Received'
];

const OUTCOME_ICONS: Record<Exclude<OutcomeType, ''>, React.ReactNode> = {
  'Student Patent Filed': <Lightbulb size={12} />,
  'Student Paper Published': <FileText size={12} />,
  'Hackathon Win (State/National)': <Award size={12} />,
  'Copyright Registered': <GraduationCap size={12} />,
  'Seed Funding Received': <IndianRupee size={12} />,
};

// ── Component ─────────────────────────────────────────────────────────────────
const StudentResearchGrid: React.FC<BaseGridProps> = ({ 
  initialData, 
  onDataChange, 
  onAutoSave, 
  onClose, 
  onNext,
  onPrevious,
  onEvidence,
  isReadOnly 
}) => {
  const [rows, setRows] = useState<StudentResearchRow[]>(() => {
    const data = typeof initialData === 'string' ? JSON.parse(initialData || '{}') : initialData;
    if (data?.rows && Array.isArray(data.rows) && data.rows.length > 0) {
      return data.rows;
    }
    return [{
      id: Math.random().toString(36).substr(2, 9),
      outcomeType: '',
      titleDescription: '',
      studentNames: '',
      level: 'National',
      details: '',
      guideAppt: 'No',
      proofUploaded: '',
      remarks: ''
    }];
  });

  const [saving, setSaving] = useState(false);

  // Scoring Logic: Per Spreadsheet Formula
  // =IF(GuideAppt<>"Yes", 0, IF(Outcome="Patent", 20, ...)) CAPPED at 50
  const calculateRowMarks = (row: StudentResearchRow): number => {
    if (row.guideAppt !== 'Yes' || !row.outcomeType) return 0;
    return OUTCOME_MARKS[row.outcomeType as Exclude<OutcomeType, ''>] || 0;
  };

  const scores = rows.map(calculateRowMarks);
  const totalRaw = scores.reduce((sum, s) => sum + s, 0);
  const calculatedScore = Math.min(50, totalRaw); // CAPPED at 50

  useEffect(() => {
    onDataChange({ rows, calculatedScore });
  }, [rows, calculatedScore]);

  const addRow = () => {
    if (isReadOnly) return;
    setRows([...rows, {
      id: Math.random().toString(36).substr(2, 9),
      outcomeType: '',
      titleDescription: '',
      studentNames: '',
      level: 'National',
      details: '',
      guideAppt: 'No',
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

  const updateRow = (id: string, field: keyof StudentResearchRow, value: any) => {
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

  return (
    <div className="bg-academic-paper border border-academic-border shadow-2xl rounded-sm overflow-hidden animate-in fade-in zoom-in duration-300 min-w-full">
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
            <h2 className="font-serif text-lg font-bold text-academic-dark uppercase tracking-wide">KPI 2.5: Student Research Outcomes</h2>
            <p className="text-[9px] text-academic-slate uppercase font-bold tracking-[0.2em] mt-0.5">Patents / Papers / Hackathons / Copyrights | Max 50 Marks</p>
          </div>
        </div>

        <div className="flex items-center gap-4 font-serif">
          <div className="text-right mr-4">
            <p className="text-[8px] uppercase font-bold text-academic-slate leading-none">Marks Validated</p>
            <p className="text-xl font-black text-academic-dark">
               {calculatedScore} <span className="text-[10px] font-normal text-academic-slate">/ 50</span>
            </p>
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

      {/* Scoring Legend */}
      <div className="bg-[#0d47a1] text-white px-4 py-2 flex flex-col gap-1 text-[9px] tracking-widest font-bold uppercase shadow-sm font-sans">
        <div className="flex justify-between items-center opacity-80 text-academic-gold">
          <span>Patent: 20 | Paper: 15 | Hackathon: 20 | Copyright: 5 | Seed: 20</span>
          <span>NAAC: 3.4.2, 3.3.1</span>
        </div>
        <div className="flex justify-between items-center text-academic-paper">
          <span className="text-emerald-400 font-bold">Faculty must be a documented guide for marks to be awarded.</span>
          <span>Sum CAPPED at 50 Marks</span>
        </div>
      </div>

      {/* Grid */}
      <div className="overflow-x-auto academic-grid">
        <table className="w-full text-left border-collapse table-fixed min-w-[1300px]">
          <thead>
            <tr className="bg-academic-paper/50 backdrop-blur-sm border-b border-academic-border shadow-sm text-center">
              <th className="px-1 py-3 w-10 text-[9px] font-bold text-academic-slate uppercase border-r border-academic-border text-center">Sr.</th>
              <th className="px-3 py-3 w-44 text-academic-dark font-bold text-xs font-serif border-r border-academic-border uppercase tracking-tight">Outcome Type</th>
              <th className="px-3 py-3 w-60 text-academic-dark font-bold text-xs font-serif border-r border-academic-border uppercase tracking-tight">Title / Description</th>
              <th className="px-3 py-3 w-44 text-academic-dark font-bold text-xs font-serif border-r border-academic-border uppercase tracking-tight">Student Name(s)</th>
              <th className="px-2 py-3 w-28 text-[9px] font-bold text-academic-slate border-r border-academic-border">Level</th>
              <th className="px-2 py-3 w-40 text-[9px] font-bold text-academic-slate border-r border-academic-border">Details (Journal/Patent/Hackathon)</th>
              <th className="px-2 py-3 w-24 text-[9px] font-bold text-academic-slate border-r border-academic-border">Guide Appt?</th>
              <th className="px-2 py-3 w-16 text-[10px] font-bold text-white uppercase border-r border-white/20 bg-[#0d47a1]">Marks<br/>(Auto)</th>
              <th className="px-2 py-3 w-24 text-academic-slate text-[9px] font-bold border-r border-academic-border">Proof<br/>Uploaded</th>
              <th className="px-3 py-3 w-40 text-academic-dark font-serif font-bold italic">Remarks</th>
              <th className="px-1 py-3 w-10"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-academic-border bg-white/60">
            {rows.map((row, index) => {
              const rowMarks = calculateRowMarks(row);
              return (
                <tr key={row.id} className="group hover:bg-white transition-all duration-200">
                  <td className="border-r border-academic-border text-center text-[10px] font-mono font-bold text-academic-slate/60 bg-academic-paper/10">{index + 1}</td>
                  
                  {/* Outcome Type */}
                  <td className="border-r border-academic-border p-0">
                    <select
                      disabled={isReadOnly}
                      value={row.outcomeType}
                      onChange={(e) => updateRow(row.id, 'outcomeType', e.target.value)}
                      className="w-full h-full bg-transparent p-2 text-[10px] font-serif font-black focus:outline-none focus:bg-academic-paper appearance-none text-center disabled:cursor-default"
                    >
                      <option value="">Select Outcome...</option>
                      {OUTCOME_OPTIONS.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                    </select>
                  </td>

                  {/* Title / Description */}
                  <td className="border-r border-academic-border p-0 align-top relative">
                    <textarea
                      disabled={isReadOnly}
                      rows={2}
                      value={row.titleDescription}
                      placeholder="Title of project/paper..."
                      onChange={(e) => updateRow(row.id, 'titleDescription', e.target.value)}
                      className="w-full h-full bg-transparent py-2 px-3 text-xs font-serif focus:outline-none focus:bg-academic-paper resize-none absolute inset-0 disabled:text-academic-slate"
                    />
                  </td>

                  {/* Student Names */}
                  <td className="border-r border-academic-border p-0 align-top relative">
                    <textarea
                      disabled={isReadOnly}
                      rows={2}
                      value={row.studentNames}
                      placeholder="Student Names..."
                      onChange={(e) => updateRow(row.id, 'studentNames', e.target.value)}
                      className="w-full h-full bg-transparent py-2 px-3 text-xs font-serif focus:outline-none focus:bg-academic-paper resize-none absolute inset-0 disabled:text-academic-slate"
                    />
                  </td>

                  {/* Level */}
                  <td className="border-r border-academic-border p-0">
                    <select
                      disabled={isReadOnly}
                      value={row.level}
                      onChange={(e) => updateRow(row.id, 'level', e.target.value)}
                      className="w-full h-full bg-transparent p-2 text-[10px] font-serif font-bold appearance-none text-center focus:outline-none"
                    >
                      <option value="State">State</option>
                      <option value="National">National</option>
                      <option value="International">International</option>
                    </select>
                  </td>

                  {/* Details */}
                  <td className="border-r border-academic-border p-0 align-top relative">
                    <textarea
                      disabled={isReadOnly}
                      rows={2}
                      value={row.details}
                      placeholder="ISSN/DOI/Reg No..."
                      onChange={(e) => updateRow(row.id, 'details', e.target.value)}
                      className="w-full h-full bg-transparent py-2 px-3 text-[10px] font-serif focus:outline-none focus:bg-academic-paper resize-none absolute inset-0 text-center disabled:text-academic-slate"
                    />
                  </td>

                  {/* Guide Appointment */}
                  <td className="border-r border-academic-border p-0 text-center">
                    <select
                      disabled={isReadOnly}
                      value={row.guideAppt}
                      onChange={(e) => updateRow(row.id, 'guideAppt', e.target.value)}
                      className={cn(
                        "w-full h-full bg-transparent p-2 text-xs font-serif font-black appearance-none focus:outline-none",
                        row.guideAppt === 'Yes' ? 'text-green-700' : 'text-red-600'
                      )}
                    >
                      <option value="Yes">Yes</option>
                      <option value="No">No</option>
                    </select>
                  </td>

                  {/* Marks */}
                  <td className="border-r border-academic-border text-center bg-[#0d47a1]/5 align-middle">
                     <span className={cn("font-mono text-sm font-black", rowMarks === 0 ? 'text-academic-slate/30' : 'text-[#0d47a1]')}>
                       {rowMarks > 0 ? rowMarks : '-'}
                     </span>
                  </td>

                  {/* Proof Uploaded */}
                  <td className="border-r border-academic-border p-0 align-top relative">
                    <textarea
                      disabled={isReadOnly}
                      rows={1}
                      value={row.proofUploaded}
                      placeholder="Ref Link/ID"
                      onChange={(e) => updateRow(row.id, 'proofUploaded', e.target.value)}
                      className="w-full h-full bg-transparent py-2 px-2 text-[10px] font-serif focus:outline-none text-center absolute inset-0 disabled:text-academic-slate"
                    />
                  </td>

                  {/* Remarks */}
                  <td className="border-r border-academic-border p-0 align-top relative">
                    <textarea
                      disabled={isReadOnly}
                      rows={1}
                      value={row.remarks}
                      placeholder="..."
                      onChange={(e) => updateRow(row.id, 'remarks', e.target.value)}
                      className="w-full h-full bg-transparent py-2 px-2 text-[10px] font-serif focus:outline-none text-center absolute inset-0 disabled:text-academic-slate"
                    />
                  </td>

                  {/* Delete */}
                  <td className="text-center align-middle">
                    {!isReadOnly && (
                      <button onClick={() => removeRow(row.id)} className="text-academic-slate/30 hover:text-red-500 transition-colors p-1">
                        <Trash2 size={12} />
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Footer / Actions */}
      <div className="p-4 border-t border-academic-border flex justify-between items-center bg-academic-paper/50">
        <div className="flex items-center gap-6">
          {!isReadOnly && (
            <button
              onClick={addRow}
              className="group flex items-center gap-2 px-6 py-2 bg-white text-academic-dark border border-academic-border shadow-sm font-serif font-bold text-xs hover:bg-[#0d47a1] hover:text-white transition-all active:scale-95"
            >
              <Plus size={14} className="group-hover:rotate-90 transition-transform duration-300" />
              Add Record
            </button>
          )}

          <div className="flex items-center gap-3">
             <div className="p-1 px-3 bg-academic-dark text-white rounded-full text-[9px] font-black uppercase tracking-widest shadow-md">
               Total Raw Marks: {totalRaw}
             </div>
             {totalRaw > 50 && (
               <div className="p-1 px-3 bg-red-600 text-white rounded-full text-[9px] font-black uppercase tracking-widest animate-pulse">
                 Capped at 50
               </div>
             )}
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button className="flex items-center gap-2 px-4 py-2 bg-academic-dark/5 text-academic-dark border border-academic-border rounded-sm text-[10px] font-bold uppercase tracking-widest hover:bg-academic-dark hover:text-white transition-all"
            onClick={onEvidence}>
            <Upload size={12} /> Review Proofs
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
              className="flex items-center gap-2 px-5 py-2 bg-[#0d47a1] text-white border border-[#0d47a1] text-[10px] font-bold uppercase tracking-widest hover:bg-academic-gold hover:border-academic-gold transition-all font-serif shadow-md active:scale-95"
            >
              Next KPI <ChevronRight size={12} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default StudentResearchGrid;
