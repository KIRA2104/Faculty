import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Upload, ChevronLeft, CheckCircle2, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { BaseGridProps } from './types';

// ── Types ─────────────────────────────────────────────────────────────────────
interface MoU {
  id: string;
  partner: string;
  type: 'Industry' | 'Government' | 'Academic' | 'NGO' | '';
  signingDate: string;
  validity: string;
  activities: string;
  outcomes: string;
  isRegisteredIQAC: 'Yes' | 'No';
  proofUploaded: 'Yes' | 'No';
  remarks: string;
}

const ORG_TYPES = ['Industry' , 'Government' , 'Academic' , 'NGO' , ''] as const;

// ── Component ─────────────────────────────────────────────────────────────────
const MoUsGrid: React.FC<BaseGridProps> = ({ 
  initialData, 
  onDataChange, 
  onAutoSave, 
  onClose, 
  onNext,
  onPrevious,
  onEvidence,
  isReadOnly 
}) => {
  const [rows, setRows] = useState<MoU[]>(() => {
    const data = typeof initialData === 'string' ? JSON.parse(initialData || '{}') : initialData;
    if (data?.rows && Array.isArray(data.rows) && data.rows.length > 0) {
      return data.rows;
    }
    return [{
      id: Math.random().toString(36).substr(2, 9),
      partner: '',
      type: '',
      signingDate: '',
      validity: '',
      activities: '',
      outcomes: '',
      isRegisteredIQAC: 'No',
      proofUploaded: 'No',
      remarks: ''
    }];
  });

  const [saving, setSaving] = useState(false);

  // Scoring Logic based on Excel Formula & constraints:
  // Per Active MoU: Signed = 15 + Activity with Outcome = 10 = 25/MoU
  // MoU without activity = 0
  const calculateRowMarks = (row: MoU) => {
    const hasActivityAndOutcome = row.activities.trim() !== '' && row.outcomes.trim() !== '';
    
    if (!hasActivityAndOutcome) return { signed: 0, activity: 0, total: 0 };
    
    const activityMarks = 10;
    const signedMarks = (row.signingDate !== '' && row.isRegisteredIQAC === 'Yes') ? 15 : 0;
    
    return {
      signed: signedMarks,
      activity: activityMarks,
      total: signedMarks + activityMarks
    };
  };

  const rowScores = rows.map(calculateRowMarks);
  const totalMarks = rowScores.reduce((sum, s) => sum + s.total, 0);
  const calculatedScore = Math.min(50, totalMarks); // CAPPED at 50 (Max 2 active MoUs)

  useEffect(() => {
    onDataChange({ rows, calculatedScore });
  }, [rows]);

  const addRow = () => {
    if (isReadOnly) return;
    setRows([...rows, {
      id: Math.random().toString(36).substr(2, 9),
      partner: '',
      type: '',
      signingDate: '',
      validity: '',
      activities: '',
      outcomes: '',
      isRegisteredIQAC: 'No',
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

  const updateRow = (id: string, field: keyof MoU, value: any) => {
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
            <h2 className="font-serif text-lg font-bold text-academic-dark uppercase tracking-wide">KPI 2.11: Industry MoUs & Collaborations</h2>
            <p className="text-[9px] text-academic-slate uppercase font-bold tracking-[0.2em] mt-0.5">25 per active mou (15 signed + 10 activity/outcome) | Max 50 Marks</p>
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

      <div className="bg-[#0d47a1] text-white px-4 py-2 flex flex-col gap-1 text-[9px] tracking-widest font-bold uppercase shadow-sm font-sans">
        <div className="flex justify-between items-center opacity-80 text-academic-gold">
          <span>NAAC: 3.5.1 (Wt:20), Functional MoUs (Wt:10) | External Relations</span>
          <span>Per Active MoU: Signed = 15 | Activity with Outcome = 10 | Total = 25/MoU</span>
        </div>
        <div className="flex justify-between items-center text-academic-paper border-t border-white/10 pt-1 mt-1">
          <span className="text-emerald-400 font-bold uppercase tracking-widest">MoU without activity/outcome = 0 Marks</span>
          <span>Max 2 active MoUs = 50 Marks</span>
        </div>
      </div>

      {/* Grid */}
      <div className="overflow-x-auto academic-grid">
        <table className="w-full text-left border-collapse table-fixed min-w-[1400px]">
          <thead>
            <tr className="bg-academic-paper/50 backdrop-blur-sm border-b border-academic-border shadow-sm">
              <th className="px-1 py-3 w-10 text-center text-[9px] font-bold text-academic-slate uppercase border-r border-academic-border">Sr.</th>
              <th className="px-3 py-3 w-48 text-academic-dark font-bold text-xs font-serif text-center border-r border-academic-border">Partner Organisation</th>
              <th className="px-2 py-3 w-28 text-academic-dark font-bold text-[10px] font-serif text-center border-r border-academic-border">Type</th>
              <th className="px-2 py-3 w-28 text-[9px] font-bold text-academic-slate border-r border-academic-border text-center">MoU Signing<br/>Date</th>
              <th className="px-2 py-3 w-28 text-[9px] font-bold text-academic-slate border-r border-academic-border text-center">Validity<br/>Period</th>
              <th className="px-3 py-3 w-64 text-academic-dark/60 font-bold text-[9px] uppercase border-r border-academic-border text-center">Activities Conducted<br/>(describe)</th>
              <th className="px-3 py-3 w-64 text-academic-dark/60 font-bold text-[9px] uppercase border-r border-academic-border text-center">Outcomes<br/>(Placements/Revenue/etc)</th>
              <th className="px-2 py-3 w-20 text-[8px] font-bold text-academic-slate border-r border-academic-border text-center uppercase">Registered<br/>with IQAC?</th>
               <th className="px-2 py-3 w-20 text-[8px] font-bold text-white uppercase border-r border-white/20 bg-[#0d47a1]/80 text-center leading-tight">MoU Signed<br/>(15 if Yes)</th>
              <th className="px-2 py-3 w-20 text-[8px] font-bold text-white uppercase border-r border-white/20 bg-[#0d47a1]/80 text-center leading-tight">Activity+<br/>Outcome</th>
              <th className="px-2 py-3 w-16 text-[10px] font-bold text-white uppercase border-r border-white/20 bg-[#0d47a1] text-center">Total<br/>(Auto)</th>
              <th className="px-2 py-3 w-18 text-academic-slate text-[9px] font-bold text-center border-r border-academic-border">Proof</th>
              <th className="px-3 py-3 w-40 text-academic-dark font-serif font-bold italic text-center">Remarks</th>
              <th className="px-1 py-3 w-10"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-academic-border bg-white/60">
            {rows.map((row, index) => {
              const { signed, activity, total } = calculateRowMarks(row);
              return (
                <tr key={row.id} className="group hover:bg-white transition-all duration-200">
                  <td className="border-r border-academic-border text-center text-[10px] font-mono font-bold text-academic-slate/60 bg-academic-paper/10">{index + 1}</td>
                  
                  <td className="border-r border-academic-border p-0 align-top relative">
                    <textarea
                      disabled={isReadOnly}
                      rows={2}
                      value={row.partner}
                      placeholder="Organization Name"
                      onChange={(e) => updateRow(row.id, 'partner', e.target.value)}
                      className="w-full h-full bg-transparent py-2.5 px-3 text-xs font-bold text-academic-dark placeholder:text-academic-slate/30 focus:outline-none focus:bg-academic-paper resize-none absolute inset-0 line-clamp-3 disabled:text-academic-slate"
                      style={{ fontFamily: "'Times New Roman', Times, serif" }}
                    />
                  </td>

                  <td className="border-r border-academic-border p-0">
                    <select
                      disabled={isReadOnly}
                      value={row.type}
                      onChange={(e) => updateRow(row.id, 'type', e.target.value)}
                      className="w-full h-full bg-transparent p-2 text-[10px] font-bold uppercase tracking-wider focus:outline-none focus:bg-academic-paper appearance-none text-center disabled:cursor-default"
                    >
                      {ORG_TYPES.map(opt => <option key={opt} value={opt}>{opt || 'Select...'}</option>)}
                    </select>
                  </td>

                  <td className="border-r border-academic-border p-0">
                    <input
                      disabled={isReadOnly}
                      type="text"
                      value={row.signingDate}
                      placeholder="DD/MM/YYYY"
                      onChange={(e) => updateRow(row.id, 'signingDate', e.target.value)}
                      className="w-full h-full bg-transparent p-2.5 text-[10px] text-center font-mono focus:outline-none focus:bg-academic-paper disabled:text-academic-slate"
                    />
                  </td>

                  <td className="border-r border-academic-border p-0 text-center">
                    <input
                      disabled={isReadOnly}
                      type="text"
                      value={row.validity}
                      placeholder="Period"
                      onChange={(e) => updateRow(row.id, 'validity', e.target.value)}
                      className="w-full h-full bg-transparent p-2.5 text-[10px] text-center font-mono focus:outline-none focus:bg-academic-paper disabled:text-academic-slate"
                    />
                  </td>

                  <td className="border-r border-academic-border p-0 align-top relative">
                    <textarea
                      disabled={isReadOnly}
                      rows={3}
                      value={row.activities}
                      placeholder="What was done?"
                      onChange={(e) => updateRow(row.id, 'activities', e.target.value)}
                      className="w-full h-full bg-transparent py-2.5 px-3 text-[10px] font-serif placeholder:text-academic-slate/30 focus:outline-none focus:bg-academic-paper resize-none absolute inset-0 disabled:text-academic-slate"
                    />
                  </td>

                  <td className="border-r border-academic-border p-0 align-top relative">
                    <textarea
                      disabled={isReadOnly}
                      rows={3}
                      value={row.outcomes}
                      placeholder="Result/Benefit"
                      onChange={(e) => updateRow(row.id, 'outcomes', e.target.value)}
                      className="w-full h-full bg-transparent py-2.5 px-3 text-[10px] font-serif placeholder:text-academic-slate/30 focus:outline-none focus:bg-academic-paper resize-none absolute inset-0 disabled:text-academic-slate"
                    />
                  </td>

                  <td className="border-r border-academic-border p-0 text-center">
                    <select
                      disabled={isReadOnly}
                      value={row.isRegisteredIQAC}
                      onChange={(e) => updateRow(row.id, 'isRegisteredIQAC', e.target.value)}
                      className={cn(
                        "w-full h-full bg-transparent p-2 text-[10px] font-bold text-center appearance-none focus:outline-none disabled:cursor-default",
                        row.isRegisteredIQAC === 'No' ? 'text-red-400' : 'text-emerald-600'
                      )}
                    >
                      <option value="Yes">Yes</option>
                      <option value="No">No</option>
                    </select>
                  </td>

                  <td className="border-r border-academic-border text-center bg-[#0d47a1]/5 align-middle">
                     <span className={cn("font-mono text-[11px] font-black", signed === 0 ? 'text-academic-slate/30' : 'text-[#0d47a1]')}>{signed > 0 ? signed : '-'}</span>
                  </td>

                  <td className="border-r border-academic-border text-center bg-[#0d47a1]/5 align-middle">
                     <span className={cn("font-mono text-[11px] font-black", activity === 0 ? 'text-academic-slate/30' : 'text-[#0d47a1]')}>{activity > 0 ? activity : '-'}</span>
                  </td>

                  <td className="border-r border-academic-border text-center bg-[#0d47a1] align-middle">
                     <span className={cn("font-mono text-sm font-black", total === 0 ? 'text-white/20' : 'text-academic-gold')}>{total > 0 ? total : '-'}</span>
                  </td>

                  <td className="border-r border-academic-border p-0 text-center">
                    <select
                      disabled={isReadOnly}
                      value={row.proofUploaded}
                      onChange={(e) => updateRow(row.id, 'proofUploaded', e.target.value)}
                      className="w-full h-full bg-transparent p-2 text-[10px] font-serif font-bold text-center appearance-none focus:outline-none disabled:cursor-default"
                    >
                      <option value="Yes">Yes</option>
                      <option value="No">No</option>
                    </select>
                  </td>

                  <td className="border-r border-academic-border p-0 align-top relative text-center">
                     <textarea
                      disabled={isReadOnly}
                      rows={2}
                      value={row.remarks}
                      placeholder="..."
                      onChange={(e) => updateRow(row.id, 'remarks', e.target.value)}
                      className="w-full h-full bg-transparent py-1.5 px-2 text-[10px] font-serif focus:outline-none absolute inset-0 border-transparent disabled:text-academic-slate"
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

      {/* Footer */}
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

          <div className="px-4 py-1.5 bg-[#0d47a1] text-white rounded-full text-[9px] font-black uppercase tracking-[0.2em] shadow-lg">
            Impact: Strategic Alliances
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

export default MoUsGrid;
