import React, { useState, useEffect } from 'react';
import { Plus, Trash2, CheckCircle2, ChevronLeft, ChevronRight, Award, Upload } from 'lucide-react';
import { BaseGridProps } from './types';
import { cn } from '@/lib/utils';

const ACTIVITY_TYPES = [
  'Keynote/Plenary Talk',
  'Invited Expert Lecture',
  'Session Chair',
  'Journal Reviewer',
  'PhD Thesis Examiner',
  'Editorial Board Member'
] as const;

type ActivityType = typeof ACTIVITY_TYPES[number] | '';

interface InvitedTalkRow {
  id: string;
  activityType: ActivityType;
  topicTitle: string;
  eventJournal: string;
  institutionPublisher: string;
  date: string;
  level: string;
  proofUploaded: 'Yes' | 'No';
  remarks: string;
}

// ── Component ─────────────────────────────────────────────────────────────────
const InvitedTalksGrid: React.FC<BaseGridProps> = ({ 
  initialData, 
  onDataChange, 
  onAutoSave, 
  onClose, 
  onNext,
  onPrevious,
  onEvidence,
  isReadOnly 
}) => {
  const [rows, setRows] = useState<InvitedTalkRow[]>(() => {
    const data = typeof initialData === 'string' ? JSON.parse(initialData || '{}') : initialData;
    if (data?.rows && Array.isArray(data.rows) && data.rows.length > 0) {
      return data.rows;
    }
    return [{
      id: Math.random().toString(36).substr(2, 9),
      activityType: '',
      topicTitle: '',
      eventJournal: '',
      institutionPublisher: '',
      date: '',
      level: '',
      proofUploaded: 'No',
      remarks: ''
    }];
  });

  const [saving, setSaving] = useState(false);

  // Scoring Logic based on Excel Formula: =IF(B5<>"", 5, 0)
  // Max 10 activities = 50 Marks
  const calculateRowMarks = (row: InvitedTalkRow): number => {
    if (!row.activityType) return 0;
    return 5;
  };

  const scores = rows.map(calculateRowMarks);
  const totalRaw = scores.reduce((sum, s) => sum + s, 0);
  const calculatedScore = Math.min(50, totalRaw); // CAPPED at 50

  useEffect(() => {
    onDataChange({ rows, calculatedScore, totalTalks: rows.filter(r => r.activityType).length });
  }, [rows, calculatedScore]);

  const addRow = () => {
    if (isReadOnly) return;
    setRows([...rows, {
      id: Math.random().toString(36).substr(2, 9),
      activityType: '',
      topicTitle: '',
      eventJournal: '',
      institutionPublisher: '',
      date: '',
      level: '',
      proofUploaded: 'No',
      remarks: ''
    }]);
  };

  const removeRow = (id: string) => {
    if (isReadOnly) return;
    if (rows.length > 1) {
      setRows(rows.filter(r => r.id !== id));
    }
  };

  const updateRow = (id: string, field: keyof InvitedTalkRow, value: any) => {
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
    <div className="bg-academic-paper border border-academic-border shadow-2xl rounded-sm overflow-hidden animate-in fade-in zoom-in duration-300 min-w-full font-serif text-academic-dark">
      {/* Header */}
      <div className="p-4 border-b border-academic-border bg-white flex justify-between items-center shadow-sm">
        <div className="flex items-center gap-4">
          <button 
            onClick={onClose}
            className="p-1 px-2 hover:bg-academic-paper border border-academic-border rounded-sm transition-all text-academic-slate hover:text-academic-dark"
          >
            <ChevronLeft size={18} />
          </button>
          <div>
            <h2 className="text-xl font-bold uppercase tracking-wide">KPI 2.7: Invited Talk / Expert Lecture / Reviewer</h2>
            <p className="text-[10px] text-academic-slate uppercase font-bold tracking-[0.2em] mt-1">Contribution to Academic Peer Group & Knowledge Sharing</p>
          </div>
        </div>

        <div className="flex items-center gap-6">
          <div className="text-right">
            <p className="text-[9px] uppercase font-bold text-academic-slate leading-none mb-1">Marks Validated</p>
            <p className="text-2xl font-black">{calculatedScore} <span className="text-[12px] font-normal text-academic-slate italic">/ 50</span></p>
          </div>
          {!isReadOnly && (
            <button
              onClick={handleManualSave}
              disabled={saving}
              className="flex items-center gap-2 px-6 py-3 bg-academic-dark text-white rounded-sm text-xs font-bold uppercase tracking-widest hover:bg-[#0d47a1] transition-all shadow-lg active:scale-95 disabled:opacity-50"
            >
              {saving ? <div className="w-3 h-3 border-2 border-white/30 border-t-white animate-spin rounded-full" /> : <CheckCircle2 size={14} />}
              {saving ? 'Syncing...' : 'Commit'}
            </button>
          )}
        </div>
      </div>

      <div className="bg-[#0d47a1] text-white px-5 py-2.5 flex flex-col gap-1.5 text-[10px] tracking-widest font-bold uppercase shadow-sm border-t border-white/10">
        <div className="flex justify-between items-center opacity-90 text-academic-gold italic">
          <span>5 Marks per activity | Max 10 activities = 50 Marks</span>
          <span>INTERNAL DEPT LECTURES = 0</span>
        </div>
        <div className="flex justify-between items-center text-academic-paper font-sans tracking-normal opacity-70">
          <span>Keynote, Invited Lecture, Session Chair, Journal Reviewer, PhD Thesis Examiner, Editorial Board Member</span>
          <span className="font-serif italic font-normal">NAAC 3.1.3 (Wt: 5)</span>
        </div>
      </div>

      {/* Grid */}
      <div className="overflow-x-auto academic-grid">
        <table className="w-full text-left border-collapse table-fixed min-w-[1450px]">
          <thead>
            <tr className="bg-academic-paper/60 border-b border-academic-border shadow-sm">
              <th className="px-1 py-4 w-12 text-center text-[10px] font-bold text-academic-slate uppercase border-r border-academic-border">Sr.</th>
              <th className="px-3 py-4 w-52 text-[11px] font-black uppercase text-center border-r border-academic-border leading-tight">Activity Type<br/>(Dropdown)</th>
              <th className="px-3 py-4 w-60 text-[11px] font-black uppercase text-center border-r border-academic-border">Topic / Title</th>
              <th className="px-3 py-4 w-52 text-[11px] font-black uppercase text-center border-r border-academic-border leading-tight">Event /<br/>Journal Name</th>
              <th className="px-3 py-4 w-56 text-[11px] font-black uppercase text-center border-r border-academic-border leading-tight">Organising Inst. /<br/>Publisher</th>
              <th className="px-3 py-4 w-32 text-[11px] font-black uppercase text-center border-r border-academic-border">Date(s)</th>
              <th className="px-2 py-4 w-32 text-[11px] font-black uppercase text-center border-r border-academic-border leading-tight text-academic-slate">Level<br/>(Intl/Natl/St)</th>
              <th className="px-2 py-4 w-20 text-[11px] font-black uppercase text-white border-r border-white/20 bg-[#0d47a1] text-center leading-tight">Marks<br/>(Auto)</th>
              <th className="px-2 py-4 w-24 text-[10px] font-black uppercase text-center border-r border-academic-border text-academic-slate">Proof<br/>Uploaded</th>
              <th className="px-3 py-4 w-44 text-[11px] font-black italic uppercase text-center">Remarks</th>
              <th className="px-1 py-4 w-12"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-academic-border bg-white/50">
            {rows.map((row, index) => {
              const rowMarks = calculateRowMarks(row);
              return (
                <tr key={row.id} className="group hover:bg-white transition-all duration-300">
                  <td className="border-r border-academic-border text-center text-[11px] font-mono font-bold text-academic-slate/50 bg-academic-paper/10">{index + 1}</td>
                  
                  <td className="border-r border-academic-border p-0">
                    <select
                      disabled={isReadOnly}
                      value={row.activityType}
                      onChange={(e) => updateRow(row.id, 'activityType', e.target.value as any)}
                      className="w-full h-full bg-transparent p-3 text-[11px] font-bold uppercase tracking-tight focus:outline-none focus:bg-academic-paper appearance-none text-center"
                    >
                      <option value="">Select Activity...</option>
                      {ACTIVITY_TYPES.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                    </select>
                  </td>

                  <td className="border-r border-academic-border p-0 align-top">
                    <textarea
                      disabled={isReadOnly}
                      rows={2}
                      value={row.topicTitle}
                      placeholder="Topic of Invited Lecture / Task"
                      onChange={(e) => updateRow(row.id, 'topicTitle', e.target.value)}
                      className="w-full bg-transparent p-3 text-[11px] font-bold text-academic-dark placeholder:text-academic-slate/30 focus:outline-none focus:bg-academic-paper resize-none disabled:text-academic-slate text-center"
                    />
                  </td>

                  <td className="border-r border-academic-border p-0">
                    <textarea
                      disabled={isReadOnly}
                      rows={2}
                      value={row.eventJournal}
                      placeholder="Conference / Journal Name"
                      onChange={(e) => updateRow(row.id, 'eventJournal', e.target.value)}
                      className="w-full bg-transparent p-3 text-[11px] focus:outline-none focus:bg-academic-paper resize-none text-center"
                    />
                  </td>

                  <td className="border-r border-academic-border p-0">
                    <textarea
                      disabled={isReadOnly}
                      rows={2}
                      value={row.institutionPublisher}
                      placeholder="Hosting Body / Publisher"
                      onChange={(e) => updateRow(row.id, 'institutionPublisher', e.target.value)}
                      className="w-full bg-transparent p-3 text-[11px] focus:outline-none focus:bg-academic-paper resize-none text-center"
                    />
                  </td>

                  <td className="border-r border-academic-border p-0">
                    <input
                      disabled={isReadOnly}
                      type="text"
                      value={row.date}
                      placeholder="Date(s)"
                      onChange={(e) => updateRow(row.id, 'date', e.target.value)}
                      className="w-full h-full bg-transparent p-3 text-[11px] text-center font-mono focus:outline-none"
                    />
                  </td>

                  <td className="border-r border-academic-border p-0">
                    <input
                      disabled={isReadOnly}
                      type="text"
                      value={row.level}
                      placeholder="e.g. National"
                      onChange={(e) => updateRow(row.id, 'level', e.target.value)}
                      className="w-full h-full bg-transparent p-3 text-[11px] text-center uppercase tracking-tighter focus:outline-none focus:bg-academic-paper"
                    />
                  </td>

                  <td className="border-r border-academic-border text-center bg-[#0d47a1]/5 align-middle">
                     <span className={cn("font-mono text-base font-black", rowMarks === 0 ? 'text-academic-slate/20' : 'text-[#0d47a1]')}>{rowMarks > 0 ? rowMarks : '-'}</span>
                  </td>

                  <td className="border-r border-academic-border p-0">
                    <select
                      disabled={isReadOnly}
                      value={row.proofUploaded}
                      onChange={(e) => updateRow(row.id, 'proofUploaded', e.target.value)}
                      className="w-full h-full bg-transparent p-3 text-[11px] font-bold text-center appearance-none focus:outline-none"
                    >
                      <option value="Yes">Yes</option>
                      <option value="No">No</option>
                    </select>
                  </td>

                  <td className="border-r border-academic-border p-0">
                    <textarea
                      disabled={isReadOnly}
                      rows={2}
                      value={row.remarks}
                      placeholder="..."
                      onChange={(e) => updateRow(row.id, 'remarks', e.target.value)}
                      className="w-full bg-transparent p-3 text-[11px] italic focus:outline-none focus:bg-academic-paper resize-none text-center"
                    />
                  </td>

                  <td className="text-center align-middle whitespace-nowrap">
                    {!isReadOnly && (
                      <button onClick={() => removeRow(row.id)} className="text-academic-slate/30 hover:text-red-600 transition-colors p-2"><Trash2 size={16} /></button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr className="bg-academic-dark text-academic-paper font-bold uppercase tracking-widest text-[10px]">
              <td colSpan={7} className="px-6 py-4 text-right opacity-60">KPI 2.7 Total Contribution (Capped 50)</td>
              <td className="text-center border-x border-white/10 text-academic-gold text-xl font-black">{calculatedScore}</td>
              <td colSpan={3} className="px-4 opacity-50 italic normal-case tracking-normal pl-6 font-normal underline decoration-academic-gold/30 underline-offset-4">Max 10 activities count</td>
            </tr>
          </tfoot>
        </table>
      </div>

      {/* Footer */}
      <div className="p-5 border-t border-academic-border flex justify-between items-center bg-academic-paper/30">
        <div className="flex items-center gap-6">
          {!isReadOnly && (
            <button
              onClick={addRow}
              className="group flex items-center gap-3 px-8 py-3 bg-white text-academic-dark border border-academic-border shadow-md font-serif font-black text-xs hover:bg-[#0d47a1] hover:text-white transition-all active:scale-95 uppercase tracking-widest"
            >
              <Plus size={16} className="group-hover:rotate-90 transition-transform duration-500" />
              Add Activity
            </button>
          )}

          <div className="px-5 py-2 bg-[#0d47a1] text-white rounded-full text-[10px] font-black uppercase tracking-[0.2em] shadow-lg flex items-center gap-2">
            <Award size={14} className="text-academic-gold" />
            Impact: Peer Recognition
          </div>
        </div>

        <div className="flex items-center gap-4">
          <button className="flex items-center gap-2 px-5 py-3 bg-academic-dark/5 text-academic-dark border border-academic-border rounded-sm text-[11px] font-black uppercase tracking-widest hover:bg-academic-dark hover:text-white transition-all"
            onClick={onEvidence}>
            <Upload size={14} />
            Support Evidence
          </button>

          <div className="w-[1px] h-10 bg-academic-border mx-3" />

          {onPrevious && (
            <button
              onClick={onPrevious}
              className="flex items-center gap-2 px-5 py-3 bg-white text-academic-dark border border-academic-border text-[11px] font-black uppercase tracking-widest hover:bg-academic-paper transition-all"
            >
              <ChevronLeft size={16} /> Previous
            </button>
          )}

          <button 
            onClick={onClose}
            className="flex items-center gap-2 px-5 py-3 bg-white text-academic-dark border border-academic-border text-[11px] font-black uppercase tracking-widest hover:bg-academic-paper transition-all"
          >
            {isReadOnly ? 'Close' : 'Exit Form'}
          </button>
          {onNext && (
            <button
              onClick={onNext}
              className="flex items-center gap-2 px-6 py-3 bg-[#0d47a1] text-white border border-[#0d47a1] text-[11px] font-black uppercase tracking-widest hover:bg-academic-gold hover:border-academic-gold transition-all shadow-xl active:scale-95"
            >
              Next KPI <ChevronRight size={16} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default InvitedTalksGrid;
