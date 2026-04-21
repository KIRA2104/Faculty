import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Upload, ChevronLeft, CheckCircle2, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

interface InvitedTalksRow {
  id: string;
  activityType: 'Keynote/Plenary Talk' | 'Invited Expert Lecture' | 'Session Chair' | 'Journal Reviewer' | 'PhD Thesis Examiner' | 'Editorial Board Member' | '';
  topic: string;
  event: string;
  institution: string;
  dates: string;
  level: string;
  proofUploaded: 'Yes' | 'No';
  remarks: string;
}

const ACTIVITY_TYPES = [
  'Keynote/Plenary Talk',
  'Invited Expert Lecture',
  'Session Chair',
  'Journal Reviewer',
  'PhD Thesis Examiner',
  'Editorial Board Member',
  ''
] as const;

const LEVELS = ['International', 'National', 'State', 'University', 'NA', ''];

interface InvitedTalksGridProps {
  initialData?: any;
  onDataChange: (data: any) => void;
  onAutoSave?: (data: any) => void;
  onClose?: () => void;
  onNext?: () => void;
}

const InvitedTalksGrid: React.FC<InvitedTalksGridProps> = ({ initialData, onDataChange, onAutoSave, onClose, onNext }) => {
  const [rows, setRows] = useState<InvitedTalksRow[]>(() => {
    const data = typeof initialData === 'string' ? JSON.parse(initialData || '{}') : initialData;
    if (data?.rows && Array.isArray(data.rows) && data.rows.length > 0) {
      return data.rows;
    }
    return [{
      id: Math.random().toString(36).substr(2, 9),
      activityType: '',
      topic: '',
      event: '',
      institution: '',
      dates: '',
      level: 'NA',
      proofUploaded: 'No',
      remarks: ''
    }];
  });

  const [saving, setSaving] = useState(false);

  // Scoring Logic based on Excel Formula
  // =IF(B5<>"",5,0)
  const calculateRowMarks = (row: InvitedTalksRow): number => {
    if (row.activityType.trim() !== '') return 5;
    return 0;
  };

  const scores = rows.map(calculateRowMarks);
  const totalMarks = scores.reduce((sum, s) => sum + s, 0);
  const calculatedScore = Math.min(50, totalMarks); // Max 10 activities = 50

  useEffect(() => {
    onDataChange({ rows, calculatedScore, totalActivities: rows.filter(r => r.activityType.trim() !== '').length });
  }, [rows]);

  const addRow = () => {
    setRows([...rows, {
      id: Math.random().toString(36).substr(2, 9),
      activityType: '',
      topic: '',
      event: '',
      institution: '',
      dates: '',
      level: 'NA',
      proofUploaded: 'No',
      remarks: ''
    }]);
  };

  const removeRow = (id: string) => {
    if (rows.length > 1) {
      setRows(rows.filter(r => r.id !== id));
    }
  };

  const updateRow = (id: string, field: keyof InvitedTalksRow, value: any) => {
    setRows(rows.map(r => r.id === id ? { ...r, [field]: value } : r));
  };

  const handleManualSave = async () => {
    if (onAutoSave) {
      setSaving(true);
      await onAutoSave({ rows, calculatedScore });
      setSaving(false);
    }
  };

  return (
    <div className="bg-academic-paper border border-academic-border shadow-2xl rounded-sm overflow-hidden animate-in fade-in zoom-in duration-300 min-w-full">
      <div className="p-3 border-b border-academic-border bg-white flex justify-between items-center">
        <div className="flex items-center gap-3">
          <button 
            onClick={onClose}
            className="p-1 px-2 hover:bg-academic-paper border border-academic-border rounded-sm transition-all text-academic-slate hover:text-academic-dark"
          >
            <ChevronLeft size={16} />
          </button>
          <div>
            <h2 className="font-serif text-lg font-bold text-academic-dark uppercase tracking-wide">KPI 2.7: Invited Talks / Expert Lectures / Reviewer</h2>
            <p className="text-[9px] text-academic-slate uppercase font-bold tracking-[0.2em] mt-0.5">5 marks per activity | Max 50 Marks</p>
          </div>
        </div>

        <div className="flex items-center gap-4 font-serif">
          <div className="text-right mr-4">
            <p className="text-[8px] uppercase font-bold text-academic-slate leading-none">Marks Validated</p>
            <p className="text-xl font-black text-academic-dark">
               {calculatedScore} <span className="text-[10px] font-normal text-academic-slate">/ 50</span>
            </p>
          </div>
          <button
            onClick={handleManualSave}
            disabled={saving}
            className="flex items-center gap-2 px-4 py-2 bg-academic-dark text-white rounded-sm text-[10px] font-bold uppercase tracking-widest hover:bg-academic-slate transition-all shadow-md active:scale-95 disabled:opacity-50"
          >
            {saving ? <div className="w-3 h-3 border-2 border-white/30 border-t-white animate-spin rounded-full" /> : <CheckCircle2 size={12} />}
            {saving ? 'Saving...' : 'Commit'}
          </button>
        </div>
      </div>

      <div className="bg-academic-dark text-white px-4 py-2 flex flex-col gap-1 text-[9px] tracking-widest font-bold uppercase shadow-sm">
        <div className="flex justify-between items-center opacity-80 text-academic-gold">
          <span>NAAC: 3.1.3 (Wt:5)</span>
          <span>5 Marks Per Activity (Keynote, Invited Lecture, Session Chair, Reviewer, PhD Examiner, Editorial)</span>
        </div>
        <div className="flex justify-between items-center text-academic-paper">
          <span className="text-red-400">Internal dept lectures = 0 marks</span>
          <span>Max 10 activities × 5 = 50 Marks</span>
        </div>
      </div>

      <div className="overflow-x-auto academic-grid">
        <table className="w-full text-left border-collapse table-fixed min-w-[1200px]">
          <thead>
            <tr className="bg-academic-paper/50 backdrop-blur-sm border-b border-academic-border shadow-sm">
              <th className="px-1 py-3 w-10 text-center text-[9px] font-bold text-academic-slate uppercase border-r border-academic-border">Sr.</th>
              <th className="px-2 py-3 w-48 text-academic-dark font-bold text-[10px] font-serif text-center border-r border-academic-border">Activity Type<br/>(Dropdown)</th>
              <th className="px-3 py-3 w-56 text-academic-dark font-bold text-xs font-serif text-center border-r border-academic-border">Topic / Title</th>
              <th className="px-2 py-3 w-44 text-[9px] font-bold text-academic-slate border-r border-academic-border text-center">Event /<br/>Journal Name</th>
              <th className="px-2 py-3 w-40 text-[9px] font-bold text-academic-slate border-r border-academic-border text-center">Organising Institution /<br/>Publisher</th>
              <th className="px-2 py-3 w-28 text-[9px] font-bold text-academic-slate border-r border-academic-border text-center">Date(s)</th>
              <th className="px-2 py-3 w-28 text-[9px] font-bold text-academic-slate border-r border-academic-border text-center">Level<br/>(Intl/Natl/State)</th>
              <th className="px-2 py-3 w-16 text-[10px] font-bold text-academic-gold uppercase border-r border-academic-border bg-academic-dark text-center">Marks<br/>(Auto)</th>
              <th className="px-2 py-3 w-20 text-academic-slate text-[9px] font-bold text-center border-r border-academic-border">Proof<br/>Uploaded</th>
              <th className="px-3 py-3 w-40 text-academic-dark font-serif font-bold italic text-center">Remarks</th>
              <th className="px-1 py-3 w-10"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-academic-border bg-white/60">
            {rows.map((row, index) => {
              const rowMarks = calculateRowMarks(row);
              return (
                <tr key={row.id} className="group hover:bg-white transition-all duration-200">
                  <td className="border-r border-academic-border text-center text-[10px] font-mono font-bold text-academic-slate/60 bg-academic-paper/10">{index + 1}</td>
                  
                  <td className="border-r border-academic-border p-0">
                    <select
                      value={row.activityType}
                      onChange={(e) => updateRow(row.id, 'activityType', e.target.value)}
                      className="w-full h-full bg-transparent p-2 text-[10px] uppercase font-bold tracking-wider focus:outline-none focus:bg-academic-paper appearance-none text-center"
                    >
                      <option value="">Select Activity...</option>
                      {ACTIVITY_TYPES.filter(opt => opt !== '').map(opt => <option key={opt} value={opt}>{opt}</option>)}
                    </select>
                  </td>

                  <td className="border-r border-academic-border p-0 align-top relative">
                    <textarea
                      rows={2}
                      value={row.topic}
                      placeholder="Title of Talk / Lecture"
                      onChange={(e) => updateRow(row.id, 'topic', e.target.value)}
                      className="w-full h-full bg-transparent py-2.5 px-3 text-xs font-bold text-academic-dark placeholder:text-academic-slate/30 focus:outline-none focus:bg-academic-paper resize-none absolute inset-0 line-clamp-3"
                      style={{ fontFamily: "'Times New Roman', Times, serif" }}
                    />
                  </td>

                  <td className="border-r border-academic-border p-0 align-top relative">
                    <textarea
                      rows={2}
                      value={row.event}
                      placeholder="Journal/Event Details"
                      onChange={(e) => updateRow(row.id, 'event', e.target.value)}
                      className="w-full h-full bg-transparent py-2.5 px-3 text-[10px] font-mono placeholder:text-academic-slate/30 focus:outline-none focus:bg-academic-paper resize-none absolute inset-0"
                    />
                  </td>

                  <td className="border-r border-academic-border p-0 align-top relative">
                    <textarea
                      rows={2}
                      value={row.institution}
                      placeholder="Organiser / Publisher"
                      onChange={(e) => updateRow(row.id, 'institution', e.target.value)}
                      className="w-full h-full bg-transparent py-2.5 px-3 text-[10px] font-serif placeholder:text-academic-slate/30 focus:outline-none focus:bg-academic-paper resize-none absolute inset-0"
                    />
                  </td>

                  <td className="border-r border-academic-border p-0">
                    <input
                      type="text"
                      value={row.dates}
                      placeholder="DD/MM/YYYY"
                      onChange={(e) => updateRow(row.id, 'dates', e.target.value)}
                      className="w-full h-full bg-transparent p-2.5 text-[10px] text-center font-mono focus:outline-none focus:bg-academic-paper"
                    />
                  </td>

                  <td className="border-r border-academic-border p-0">
                    <select
                      value={row.level}
                      onChange={(e) => updateRow(row.id, 'level', e.target.value)}
                      className="w-full h-full bg-transparent p-2 text-[10px] font-serif uppercase tracking-wider focus:outline-none focus:bg-academic-paper appearance-none text-center"
                    >
                      {LEVELS.map(opt => <option key={opt} value={opt}>{opt || 'Select...'}</option>)}
                    </select>
                  </td>

                  <td className="border-r border-academic-border text-center bg-academic-dark/5 align-middle">
                     <span className={cn("font-mono text-sm font-black", rowMarks === 0 ? 'text-red-400' : 'text-academic-dark')}>{rowMarks}</span>
                  </td>

                  <td className="border-r border-academic-border p-0">
                    <select
                      value={row.proofUploaded}
                      onChange={(e) => updateRow(row.id, 'proofUploaded', e.target.value)}
                      className="w-full h-full bg-transparent p-2.5 text-[10px] font-serif font-bold text-center appearance-none focus:outline-none"
                    >
                      <option value="Yes">Yes</option>
                      <option value="No">No</option>
                    </select>
                  </td>

                  <td className="border-r border-academic-border p-0 align-top relative">
                    <textarea
                      rows={2}
                      value={row.remarks}
                      placeholder="..."
                      onChange={(e) => updateRow(row.id, 'remarks', e.target.value)}
                      className="w-full h-full bg-transparent py-1.5 px-2 text-[10px] font-serif focus:outline-none absolute inset-0 border-transparent text-center"
                    />
                  </td>

                  <td className="text-center align-middle">
                    <button onClick={() => removeRow(row.id)} className="text-academic-slate/30 hover:text-red-500 transition-colors p-1"><Trash2 size={12} /></button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="p-4 border-t border-academic-border flex justify-between items-center bg-academic-paper/50">
        <div className="flex items-center gap-6">
          <button
            onClick={addRow}
            className="group flex items-center gap-2 px-6 py-2 bg-white text-academic-dark border border-academic-border shadow-sm font-serif font-bold text-xs hover:bg-academic-dark hover:text-white transition-all active:scale-95"
          >
            <Plus size={14} className="group-hover:rotate-90 transition-transform duration-300" />
            Add Activity
          </button>
        </div>

        <div className="flex items-center gap-3">
          <button className="flex items-center gap-2 px-4 py-2 bg-academic-dark/5 text-academic-dark border border-academic-border rounded-sm text-[10px] font-bold uppercase tracking-widest hover:bg-academic-dark hover:text-white transition-all">
            <Upload size={12} />
            Upload Proofs
          </button>
          <button 
            onClick={onClose}
            className="flex items-center gap-2 px-4 py-2 bg-white text-academic-dark border border-academic-border text-[10px] font-bold uppercase tracking-widest hover:bg-red-50 hover:text-red-700 hover:border-red-200 transition-all font-serif"
          >
            Finalize
          </button>
          {onNext && (
            <button
              onClick={onNext}
              className="flex items-center gap-2 px-5 py-2 bg-academic-dark text-white border border-academic-dark text-[10px] font-bold uppercase tracking-widest hover:bg-academic-gold hover:border-academic-gold transition-all font-serif shadow-md active:scale-95"
            >
              Next Section <ChevronRight size={12} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default InvitedTalksGrid;
