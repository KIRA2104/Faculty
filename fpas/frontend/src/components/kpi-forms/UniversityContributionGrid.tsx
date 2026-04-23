import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Upload, ChevronLeft, CheckCircle2, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { BaseGridProps } from './types';

interface UniversityContribution {
  id: string;
  name: string;
  type: string;
  date: string;
  role: string;
  impact: string;
  proofUploaded: 'Yes' | 'No';
  remarks: string;
}

const CONTRIBUTION_TYPES = [
  'Academic Council',
  'Board of Studies',
  'Finance Committee',
  'Building Committee',
  'Accreditation Committee',
  'Convocation Coordination',
  'University Day',
  'Founders Day',
  'Policy Drafting',
  'Other'
];

const UniversityContributionGrid: React.FC<BaseGridProps> = ({ 
  initialData, 
  onDataChange, 
  onAutoSave, 
  onClose, 
  onNext,
  onPrevious,
  onEvidence,
  isReadOnly 
}) => {
  const [rows, setRows] = useState<UniversityContribution[]>(() => {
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
      impact: '',
      proofUploaded: 'No',
      remarks: ''
    }];
  });

  const [saving, setSaving] = useState(false);

  // Scoring Logic: 4 marks per activity, capped at 8 (Max 2 activities)
  const calculateMarks = () => {
    const activeContributions = rows.filter(r => r.name.trim() !== '').length;
    const total = activeContributions * 4;
    return Math.min(8, total);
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
      impact: '',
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

  const updateRow = (id: string, field: keyof UniversityContribution, value: any) => {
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
            <h2 className="font-serif text-lg font-bold text-academic-dark uppercase tracking-wider leading-tight">KPI 4.1: Contribution to University / Statutory Bodies</h2>
            <p className="text-[9px] text-academic-slate uppercase font-bold tracking-[0.2em] mt-0.5">Academic Governance & Policy | Max 8 Marks</p>
          </div>
        </div>

        <div className="flex items-center gap-4 font-serif text-academic-dark">
          <div className="text-right mr-4 font-sans">
            <p className="text-[8px] uppercase font-bold text-academic-slate leading-none">Marks Validated</p>
            <p className="text-xl font-black text-academic-dark">
               {calculatedScore} <span className="text-[10px] font-normal text-academic-slate">/ 8</span>
            </p>
          </div>
          {!isReadOnly && (
            <button
              onClick={handleManualSave}
              disabled={saving}
              className="flex items-center gap-2 px-4 py-2 bg-[#4a148c] text-white rounded-sm text-[10px] font-bold uppercase tracking-widest hover:bg-[#310e5d] transition-all shadow-md active:scale-95 disabled:opacity-50 font-sans"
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

      <div className="bg-[#4a148c] text-white px-4 py-2 flex flex-col gap-1 text-[9px] tracking-widest font-bold uppercase font-sans shadow-md">
        <div className="flex justify-between items-center opacity-80 text-academic-gold">
          <span>NAAC: 6.1.1 (Wt:10) — Effective Governance & Institutional Strategic Planning</span>
          <span>Academic Council, BoS, Convocation, Finance Committee, Policy Drafting</span>
        </div>
        <div className="flex justify-between items-center text-academic-paper">
          <span className="text-emerald-400 font-black">4 Marks per documented core activity</span>
          <span>Max 8 Marks (2 Activities)</span>
        </div>
      </div>

      <div className="overflow-x-auto academic-grid font-sans">
        <table className="w-full text-left border-collapse table-fixed min-w-[1300px]">
          <thead>
            <tr className="bg-academic-paper/50 backdrop-blur-sm border-b border-academic-border shadow-sm text-center">
              <th className="px-1 py-3 w-10 text-[9px] font-bold text-academic-slate uppercase border-r border-academic-border">Sr.</th>
              <th className="px-3 py-3 w-80 text-academic-dark font-bold text-xs font-serif border-r border-academic-border uppercase tracking-tight">Contribution / Activity Name</th>
              <th className="px-2 py-3 w-44 text-academic-dark font-bold text-[10px] font-serif border-r border-academic-border uppercase tracking-wider">Type</th>
              <th className="px-2 py-3 w-32 text-[9px] font-bold text-academic-slate border-r border-academic-border uppercase">Date(s)</th>
              <th className="px-2 py-3 w-40 text-[9px] font-bold text-academic-slate border-r border-academic-border uppercase tracking-tighter">Details / Role</th>
              <th className="px-3 py-3 w-56 text-academic-dark font-serif font-bold italic border-r border-academic-border uppercase text-[9px]">Beneficiaries / Impact</th>
              <th className="px-2 py-3 w-16 text-[10px] font-bold text-white uppercase border-r border-white/20 bg-[#4a148c] leading-tight">Marks<br/>(Auto)</th>
              <th className="px-2 py-3 w-20 text-academic-slate text-[9px] font-bold border-r border-academic-border uppercase font-serif italic text-center">Proof</th>
              <th className="px-3 py-3 w-48 text-academic-dark font-serif font-bold italic">Remarks</th>
              {!isReadOnly && <th className="px-1 py-3 w-10"></th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-academic-border bg-white/60">
            {rows.map((row, index) => {
              const hasName = row.name.trim() !== '';
              const rowMarks = (index < 2 && hasName) ? 4 : 0;
              return (
                <tr key={row.id} className="group hover:bg-white transition-all duration-200 uppercase tracking-tighter text-[11px]">
                  <td className="border-r border-academic-border text-center text-[10px] font-mono font-bold text-academic-slate/60 bg-academic-paper/10">{index + 1}</td>
                  
                  <td className="border-r border-academic-border p-0 align-top relative">
                    <textarea
                      disabled={isReadOnly}
                      rows={2}
                      value={row.name}
                      placeholder="Name of responsibility or activity..."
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
                      {CONTRIBUTION_TYPES.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                    </select>
                  </td>

                  <td className="border-r border-academic-border p-0 text-center">
                    <input
                      disabled={isReadOnly}
                      type="text"
                      value={row.date}
                      placeholder="DD/MM/YYYY"
                      onChange={(e) => updateRow(row.id, 'date', e.target.value)}
                      className="w-full h-full bg-transparent p-2.5 text-[10px] text-center font-mono focus:outline-none focus:bg-academic-paper uppercase disabled:text-academic-slate"
                    />
                  </td>

                  <td className="border-r border-academic-border p-0 text-center">
                    <input
                      disabled={isReadOnly}
                      type="text"
                      value={row.role}
                      placeholder="Coord / Member"
                      onChange={(e) => updateRow(row.id, 'role', e.target.value)}
                      className="w-full h-full bg-transparent p-2.5 text-[10px] text-center focus:outline-none focus:bg-academic-paper uppercase font-black tracking-tighter disabled:text-academic-slate shadow-inner italic"
                    />
                  </td>

                  <td className="border-r border-academic-border p-0 align-top relative">
                    <textarea
                      disabled={isReadOnly}
                      rows={2}
                      value={row.impact}
                      placeholder="Brief impact or outcome..."
                      onChange={(e) => updateRow(row.id, 'impact', e.target.value)}
                      className="w-full h-full bg-transparent py-2 px-3 text-[10px] font-sans focus:outline-none focus:bg-academic-paper resize-none absolute inset-0 disabled:text-academic-slate font-black italic text-academic-slate/80 leading-relaxed"
                    />
                  </td>

                  <td className="border-r border-academic-border text-center bg-[#4a148c]/5 align-middle">
                     <span className={cn("font-mono text-sm font-black text-[#4a148c]", rowMarks === 0 && 'text-academic-slate/20')}>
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
              className="group flex items-center gap-2 px-6 py-2 bg-white text-academic-dark border border-academic-border shadow-sm font-serif font-bold text-xs hover:bg-[#4a148c] hover:text-white transition-all active:scale-95"
            >
              <Plus size={14} className="group-hover:rotate-90 transition-transform duration-300" />
              Add Contribution
            </button>
          )}
          
          <div className="px-5 py-1.5 bg-[#4a148c] text-white rounded-full text-[9px] font-black uppercase tracking-[0.2em] shadow-lg">
             Registry Entry: Statutory Council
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
              className="flex items-center gap-3 px-5 py-2 bg-[#4a148c] text-white border border-[#4a148c] text-[10px] font-bold uppercase tracking-widest hover:bg-academic-gold hover:border-academic-gold transition-all font-serif shadow-md active:scale-95"
            >
              Next KPI <ChevronRight size={12} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default UniversityContributionGrid;


