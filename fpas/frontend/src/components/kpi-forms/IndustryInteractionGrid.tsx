import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Upload, ChevronLeft, CheckCircle2, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { BaseGridProps } from './types';

interface IndustryInteraction {
  id: string;
  name: string;
  type: string;
  date: string;
  role: 'Organiser' | 'Coordinator' | 'Participant' | 'Advisor' | 'Mentor' | '';
  beneficiaries: string;
  level: 'Institute' | 'Inter-College' | 'State' | 'National' | 'International' | '';
  proofUploaded: 'Yes' | 'No';
  remarks: string;
}

const INTERACTION_TYPES = [
  'Industrial Visit',
  'Guest Lecture Arranged',
  'Internship Facilitation',
  'Value-Added Course',
  'Certification Programme',
  'Live Project (Industry)',
  'Other'
];

const IndustryInteractionGrid: React.FC<BaseGridProps> = ({ 
  initialData, 
  onDataChange, 
  onAutoSave, 
  onClose, 
  onNext,
  onPrevious,
  onEvidence,
  isReadOnly 
}) => {
  const [rows, setRows] = useState<IndustryInteraction[]>(() => {
    const data = typeof initialData === 'string' ? JSON.parse(initialData || '{}') : initialData;
    if (data?.rows && Array.isArray(data.rows) && data.rows.length > 0) {
      return data.rows;
    }
    return [{
      id: Math.random().toString(36).substr(2, 9),
      name: '',
      type: '',
      date: '',
      role: '',
      beneficiaries: '',
      level: '',
      proofUploaded: 'No',
      remarks: ''
    }];
  });

  const [saving, setSaving] = useState(false);

  // Scoring Logic: 2 marks per activity, capped at 10 (max 5 activities)
  const calculateMarks = () => {
    const activeActivities = rows.filter(r => r.name.trim() !== '').length;
    const total = activeActivities * 2;
    return Math.min(10, total);
  };

  const calculatedScore = calculateMarks();

  useEffect(() => {
    onDataChange({ rows, calculatedScore });
  }, [rows]);

  const addRow = () => {
    if (isReadOnly) return;
    setRows([...rows, {
      id: Math.random().toString(36).substr(2, 9),
      name: '',
      type: '',
      date: '',
      role: '',
      beneficiaries: '',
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

  const updateRow = (id: string, field: keyof IndustryInteraction, value: any) => {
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
    <div className="bg-academic-paper border border-academic-border shadow-2xl rounded-sm overflow-hidden animate-in fade-in zoom-in duration-300 min-w-full font-serif text-sm">
      <div className="p-3 border-b border-academic-border bg-white flex justify-between items-center">
        <div className="flex items-center gap-3 font-sans">
          <button 
            onClick={onClose}
            className="p-1 px-2 hover:bg-academic-paper border border-academic-border rounded-sm transition-all text-academic-slate hover:text-academic-dark"
          >
            <ChevronLeft size={16} />
          </button>
          <div>
            <h2 className="font-serif text-lg font-bold text-academic-dark uppercase tracking-wider leading-tight">KPI 3.4: Industry Interaction</h2>
            <p className="text-[9px] text-academic-slate uppercase font-bold tracking-[0.2em] mt-0.5">Corporate Linkages & Placements | Max 10 Marks</p>
          </div>
        </div>

        <div className="flex items-center gap-4 font-serif text-academic-dark">
          <div className="text-right mr-4 font-sans">
            <p className="text-[8px] uppercase font-bold text-academic-slate leading-none">Marks Validated</p>
            <p className="text-xl font-black text-academic-dark">
               {calculatedScore} <span className="text-[10px] font-normal text-academic-slate">/ 10</span>
            </p>
          </div>
          {!isReadOnly && (
            <button
              onClick={handleManualSave}
              disabled={saving}
              className="flex items-center gap-2 px-4 py-2 bg-[#047857] text-white rounded-sm text-[10px] font-bold uppercase tracking-widest hover:bg-[#065f46] transition-all shadow-md active:scale-95 disabled:opacity-50 font-sans"
            >
              {saving ? <div className="w-3 h-3 border-2 border-white/30 border-t-white animate-spin rounded-full" /> : <CheckCircle2 size={12} />}
              {saving ? 'Saving...' : 'Commit'}
            </button>
          )}
          {isReadOnly && (
            <div className="px-4 py-2 border border-academic-border text-academic-slate rounded-sm text-[10px] font-bold uppercase tracking-widest font-sans">
              Read Only
            </div>
          )}
        </div>
      </div>

      <div className="bg-[#047857] text-white px-4 py-2 flex flex-col gap-1 text-[9px] tracking-widest font-bold uppercase font-sans shadow-md">
        <div className="flex justify-between items-center opacity-80 text-academic-gold">
          <span>NAAC: 3.7.1 (Wt:10), 1.3.2 (Wt:10)</span>
          <span>Visits, Guest Lectures, Internships, Certifications, Live Projects</span>
        </div>
        <div className="flex justify-between items-center text-academic-paper">
          <span className="text-emerald-400 font-black">2 Marks per documented interaction</span>
          <span>Max 10 Marks (5 Interactions)</span>
        </div>
      </div>

      <div className="overflow-x-auto academic-grid font-sans">
        <table className="w-full text-left border-collapse table-fixed min-w-[1300px]">
          <thead>
            <tr className="bg-academic-paper/50 backdrop-blur-sm border-b border-academic-border shadow-sm text-center">
              <th className="px-1 py-3 w-10 text-[9px] font-bold text-academic-slate uppercase border-r border-academic-border">Sr.</th>
              <th className="px-3 py-3 w-72 text-academic-dark font-bold text-xs font-serif border-r border-academic-border uppercase tracking-tight">Company / Interaction Detail</th>
              <th className="px-2 py-3 w-44 text-academic-dark font-bold text-[10px] font-serif border-r border-academic-border uppercase tracking-wider">Type</th>
              <th className="px-2 py-3 w-32 text-[9px] font-bold text-academic-slate border-r border-academic-border">Date(s)</th>
              <th className="px-2 py-3 w-32 text-[9px] font-bold text-academic-slate border-r border-academic-border uppercase">Role</th>
              <th className="px-2 py-3 w-28 text-[9px] font-bold text-academic-slate border-r border-academic-border uppercase tracking-tighter">Beneficiaries</th>
              <th className="px-2 py-3 w-32 text-[9px] font-bold text-academic-slate border-r border-academic-border">Level</th>
              <th className="px-2 py-3 w-16 text-[10px] font-bold text-white uppercase border-r border-white/20 bg-[#047857] leading-tight">Marks<br/>(Auto)</th>
              <th className="px-2 py-3 w-20 text-academic-slate text-[9px] font-bold border-r border-academic-border uppercase font-serif italic text-center">Proof</th>
              <th className="px-3 py-3 w-48 text-academic-dark font-serif font-bold italic">Remarks</th>
              {!isReadOnly && <th className="px-1 py-3 w-10"></th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-academic-border bg-white/60">
            {rows.map((row, index) => {
              const hasName = row.name.trim() !== '';
              const rowMarks = (index < 5 && hasName) ? 2 : 0;
              return (
                <tr key={row.id} className="group hover:bg-white transition-all duration-200 uppercase tracking-tighter text-[11px]">
                  <td className="border-r border-academic-border text-center text-[10px] font-mono font-bold text-academic-slate/60 bg-academic-paper/10">{index + 1}</td>
                  
                  <td className="border-r border-academic-border p-0 align-top relative">
                    <textarea
                      disabled={isReadOnly}
                      rows={2}
                      value={row.name}
                      placeholder="Name of company or event..."
                      onChange={(e) => updateRow(row.id, 'name', e.target.value)}
                      className="w-full h-full bg-transparent py-2.5 px-3 text-xs font-bold text-academic-dark placeholder:text-academic-slate/30 focus:outline-none focus:bg-academic-paper resize-none absolute inset-0 line-clamp-2 disabled:text-academic-slate leading-relaxed shadow-sm"
                      style={{ fontFamily: "'Times New Roman', Times, serif" }}
                    />
                  </td>

                  <td className="border-r border-academic-border p-0">
                    <select
                      disabled={isReadOnly}
                      value={row.type}
                      onChange={(e) => updateRow(row.id, 'type', e.target.value)}
                      className="w-full h-full bg-transparent p-2 text-[10px] text-center font-black uppercase tracking-widest focus:outline-none focus:bg-academic-paper appearance-none disabled:text-academic-slate"
                    >
                      <option value="">Select Type...</option>
                      {INTERACTION_TYPES.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                    </select>
                  </td>

                  <td className="border-r border-academic-border p-0">
                    <input
                      disabled={isReadOnly}
                      type="text"
                      value={row.date}
                      placeholder="DD/MM/YYYY"
                      onChange={(e) => updateRow(row.id, 'date', e.target.value)}
                      className="w-full h-full bg-transparent p-2.5 text-[10px] text-center font-mono focus:outline-none focus:bg-academic-paper uppercase disabled:text-academic-slate"
                    />
                  </td>

                  <td className="border-r border-academic-border p-0 text-center font-black">
                    <select
                      disabled={isReadOnly}
                      value={row.role}
                      onChange={(e) => updateRow(row.id, 'role', e.target.value as any)}
                      className="w-full h-full bg-transparent p-2.5 text-[10px] text-center font-black uppercase tracking-widest focus:outline-none focus:bg-academic-paper appearance-none disabled:text-academic-slate"
                    >
                      <option value="">Select Role...</option>
                      <option value="Organiser">Organiser</option>
                      <option value="Coordinator">Coordinator</option>
                      <option value="Participant">Participant</option>
                      <option value="Advisor">Advisor</option>
                      <option value="Mentor">Mentor</option>
                    </select>
                  </td>

                  <td className="border-r border-academic-border p-0">
                    <input
                      disabled={isReadOnly}
                      type="number"
                      value={row.beneficiaries}
                      placeholder="Count"
                      onChange={(e) => updateRow(row.id, 'beneficiaries', e.target.value)}
                      className="w-full h-full bg-transparent p-2.5 text-[10px] text-center font-mono focus:outline-none focus:bg-academic-paper disabled:text-academic-slate font-black shadow-inner"
                    />
                  </td>

                  <td className="border-r border-academic-border p-0">
                    <select
                      disabled={isReadOnly}
                      value={row.level}
                      onChange={(e) => updateRow(row.id, 'level', e.target.value as any)}
                      className="w-full h-full bg-transparent p-2.5 text-[10px] text-center font-black uppercase focus:outline-none focus:bg-academic-paper appearance-none disabled:text-academic-slate"
                    >
                      <option value="">Select Level...</option>
                      <option value="Institute">Institute</option>
                      <option value="Inter-College">Inter-College</option>
                      <option value="State">State</option>
                      <option value="National">National</option>
                      <option value="International">International</option>
                    </select>
                  </td>

                  <td className="border-r border-academic-border text-center bg-[#047857]/5 align-middle">
                     <span className={cn("font-mono text-sm font-black", rowMarks === 0 ? 'text-academic-slate/20' : 'text-[#047857]')}>
                       {rowMarks > 0 ? rowMarks : '-'}
                     </span>
                  </td>

                  <td className="border-r border-academic-border p-0 text-center">
                    <select
                      disabled={isReadOnly}
                      value={row.proofUploaded}
                      onChange={(e) => updateRow(row.id, 'proofUploaded', e.target.value as any)}
                      className="w-full h-full bg-transparent p-2.5 text-[10px] font-serif font-bold text-center appearance-none focus:outline-none disabled:text-academic-slate"
                    >
                      <option value="Yes">Yes</option>
                      <option value="No">No</option>
                    </select>
                  </td>

                  <td className="border-r border-academic-border p-0 align-top relative text-center leading-relaxed">
                     <textarea
                      disabled={isReadOnly}
                      rows={2}
                      value={row.remarks}
                      placeholder="..."
                      onChange={(e) => updateRow(row.id, 'remarks', e.target.value)}
                      className="w-full h-full bg-transparent py-1.5 px-2 text-[10px] font-serif focus:outline-none absolute inset-0 border-transparent disabled:text-academic-slate italic shadow-inner"
                    />
                  </td>

                  {!isReadOnly && (
                    <td className="text-center align-middle">
                      <button onClick={() => removeRow(row.id)} className="text-academic-slate/30 hover:text-red-500 transition-colors p-1"><Trash2 size={12} /></button>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="p-4 border-t border-academic-border flex justify-between items-center bg-academic-paper/50 font-sans shadow-inner">
        <div className="flex items-center gap-6">
          {!isReadOnly && (
            <button
              onClick={addRow}
              className="group flex items-center gap-2 px-6 py-2 bg-white text-academic-dark border border-academic-border shadow-sm font-serif font-bold text-xs hover:bg-[#047857] hover:text-white transition-all active:scale-95"
            >
              <Plus size={14} className="group-hover:rotate-90 transition-transform duration-300" />
              Add Interaction
            </button>
          )}
          
          <div className="px-4 py-1.5 bg-[#047857] text-white rounded-full text-[9px] font-black uppercase tracking-[0.2em] shadow-lg">
             Registry Entry: Corporate Linkage
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button className="flex items-center gap-2 px-4 py-2 bg-academic-dark/5 text-academic-dark border border-academic-border rounded-sm text-[10px] font-bold uppercase tracking-widest hover:bg-academic-dark hover:text-white transition-all"
            onClick={onEvidence}>
            <Upload size={12} />
            Bulk Evidence
          </button>
          
          <div className="w-[1px] h-8 bg-academic-border mx-2" />

          {onPrevious && (
            <button
              onClick={onPrevious}
              className="flex items-center gap-3 px-4 py-2 bg-white text-academic-dark border border-academic-border text-[10px] font-bold uppercase tracking-widest hover:bg-academic-paper transition-all font-serif"
            >
              <ChevronLeft size={12} /> Previous
            </button>
          )}

          <button 
            onClick={onClose}
            className="flex items-center gap-3 px-4 py-2 bg-white text-academic-dark border border-academic-border text-[10px] font-bold uppercase tracking-widest hover:bg-red-50 hover:text-red-700 hover:border-red-200 transition-all font-serif"
          >
            {isReadOnly ? 'Close' : 'Close Form'}
          </button>
          {onNext && (
            <button
              onClick={onNext}
              className="flex items-center gap-3 px-5 py-2 bg-[#047857] text-white border border-[#047857] text-[10px] font-bold uppercase tracking-widest hover:bg-academic-gold hover:border-academic-gold transition-all font-serif shadow-md active:scale-95"
            >
              Next KPI <ChevronRight size={12} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default IndustryInteractionGrid;


