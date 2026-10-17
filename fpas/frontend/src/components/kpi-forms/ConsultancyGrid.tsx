import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Upload, ChevronLeft, CheckCircle2, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { BaseGridProps } from './types';

// ── Types ─────────────────────────────────────────────────────────────────────
interface ConsultancyRow {
  id: string;
  clientOrg: string;
  type: 'Industry' | 'Government' | 'Academic' | 'NGO' | '';
  nature: 'Consultancy' | 'Corporate Training' | 'Both' | '';
  scope: string;
  revenue: string;
  univAccount: 'Yes' | 'No';
  duration: string;
  proofUploaded: 'Yes' | 'No';
  remarks: string;
}

// ── Constants ─────────────────────────────────────────────────────────────────
const TYPE_OPTIONS = ['Industry', 'Government', 'Academic', 'NGO', ''];
const NATURE_OPTIONS = ['Consultancy', 'Corporate Training', 'Both', ''];

// ── Component ─────────────────────────────────────────────────────────────────
const ConsultancyGrid: React.FC<BaseGridProps> = ({
  initialData,
  onDataChange,
  onAutoSave,
  onClose,
  onNext,
  onPrevious,
  onEvidence,
  isReadOnly
}) => {
  const [rows, setRows] = useState<ConsultancyRow[]>(() => {
    const data = typeof initialData === 'string' ? JSON.parse(initialData || '{}') : initialData;
    if (data?.rows && Array.isArray(data.rows) && data.rows.length > 0) {
      return data.rows;
    }
    return [{
      id: Math.random().toString(36).substr(2, 9),
      clientOrg: '',
      type: '',
      nature: '',
      scope: '',
      revenue: '',
      univAccount: 'Yes',
      duration: '',
      proofUploaded: 'No',
      remarks: ''
    }];
  });

  const [saving, setSaving] = useState(false);

  // Scoring Logic based on Excel Formula
  const calculateRowRevenue = (row: ConsultancyRow): number => {
    if (row.clientOrg.trim() === '') return 0;
    if (row.univAccount === 'No') return 0; // Must be through univ accounts
    
    const amount = parseFloat(row.revenue);
    return isNaN(amount) ? 0 : amount;
  };

  const totalEligibleRevenue = rows.reduce((sum, row) => sum + calculateRowRevenue(row), 0);

  let calculatedScore = 0;
  if (totalEligibleRevenue >= 100000) {
    calculatedScore = 25;
  } else if (totalEligibleRevenue >= 50000) {
    calculatedScore = 15;
  } else if (totalEligibleRevenue > 0) {
    calculatedScore = 10;
  }

  useEffect(() => {
    onDataChange({ rows, totalEligibleRevenue, calculatedScore, totalConsultancies: rows.filter(r => r.clientOrg.trim() !== '').length });
  }, [rows, calculatedScore, totalEligibleRevenue]);

  const addRow = () => {
    if (isReadOnly) return;
    setRows([...rows, {
      id: Math.random().toString(36).substr(2, 9),
      clientOrg: '',
      type: '',
      nature: '',
      scope: '',
      revenue: '',
      univAccount: 'Yes',
      duration: '',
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

  const updateRow = (id: string, field: keyof ConsultancyRow, value: any) => {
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
          <button onClick={onClose} className="p-1 px-2 hover:bg-academic-paper border border-academic-border rounded-sm transition-all text-academic-slate hover:text-academic-dark">
            <ChevronLeft size={16} />
          </button>
          <div>
            <h2 className="font-serif text-lg font-bold text-academic-dark uppercase tracking-wide">KPI 2.4: Consultancy / Corporate Training</h2>
            <p className="text-[9px] text-academic-slate uppercase font-bold tracking-[0.2em] mt-0.5">Consultancy Contribution | Max 25 Marks</p>
          </div>
        </div>

        <div className="flex items-center gap-6 font-serif">
          <div className="text-right border-r border-academic-border pr-6">
            <p className="text-[8px] uppercase font-bold text-academic-slate leading-none">Eligible Consultancy Value</p>
            <p className="text-lg font-mono font-medium text-academic-dark mt-1 italic uppercase tracking-tighter">
               ₹{totalEligibleRevenue.toLocaleString()}
            </p>
          </div>
          <div className="text-right mr-2">
            <p className="text-[8px] uppercase font-bold text-academic-slate leading-none">KPI Marks Validated</p>
            <p className="text-xl font-black text-academic-dark mt-1">
               {calculatedScore} <span className="text-[10px] font-normal text-academic-slate">/ 25</span>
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
          
          <span>CONSULTANCY VALUE ≥ ₹1 Lakh = 25 marks | ≥ ₹50k = 15 marks | {"<"} ₹50k = 10 marks</span>
        </div>
        <div className="flex justify-between items-center text-academic-paper">
          <span className="text-emerald-400 font-bold">Only contributions recorded through the university are eligible for appraisal marks.</span>
          <span>Max Marks CAPPED at 25</span>
        </div>
      </div>

      <div className="overflow-x-auto academic-grid">
        <table className="w-full text-left border-collapse table-fixed min-w-[1200px]">
          <thead>
            <tr className="bg-academic-paper/50 backdrop-blur-sm border-b border-academic-border shadow-sm">
              <th className="px-1 py-3 w-10 text-center text-[9px] font-bold text-academic-slate uppercase border-r border-academic-border">Sr.</th>
              <th className="px-3 py-3 w-56 text-academic-dark font-bold text-xs font-serif text-center border-r border-academic-border">Client Organisation</th>
              <th className="px-2 py-3 w-32 text-[9px] font-bold text-academic-slate border-r border-academic-border text-center">Type<br/>(Industry/Govt/etc)</th>
              <th className="px-2 py-3 w-36 text-[9px] font-bold text-academic-slate border-r border-academic-border text-center">Nature of Work</th>
              <th className="px-3 py-3 w-64 text-[9px] font-bold text-academic-slate border-r border-academic-border text-center">Scope of Work<br/>(Brief)</th>
              <th className="px-2 py-3 w-32 text-[10px] font-bold text-academic-dark bg-academic-gold/10 border-r border-academic-border text-center">Consultancy Value<br/>Recorded (₹)</th>
              <th className="px-2 py-3 w-28 text-[9px] font-bold text-academic-dark bg-academic-gold/10 border-r border-academic-border text-center font-black">Recorded<br/>with University?</th>
              <th className="px-2 py-3 w-32 text-[9px] font-bold text-academic-slate border-r border-academic-border text-center text-xs">Duration<br/>(Start-End)</th>
              <th className="px-2 py-3 w-20 text-academic-slate text-[9px] font-bold text-center border-r border-academic-border leading-tight font-black">Proof<br/>Uploaded</th>
              <th className="px-3 py-3 w-40 text-academic-dark font-serif font-bold italic text-center">Remarks</th>
              <th className="px-1 py-3 w-10"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-academic-border bg-white/60">
            {rows.map((row, index) => {
              const hasAmount = parseFloat(row.revenue) > 0;
              const isDisqualified = hasAmount && row.univAccount === 'No';

              return (
                <tr key={row.id} className="group hover:bg-white transition-all duration-200">
                  <td className="border-r border-academic-border text-center text-[10px] font-mono font-bold text-academic-slate/60 bg-academic-paper/10">{index + 1}</td>
                  
                  <td className="border-r border-academic-border p-0 align-top relative text-center">
                    <textarea
                      disabled={isReadOnly}
                      rows={2}
                      value={row.clientOrg}
                      placeholder="Organization name"
                      onChange={(e) => updateRow(row.id, 'clientOrg', e.target.value)}
                      className="w-full h-full bg-transparent py-2.5 px-3 text-xs font-bold text-academic-dark placeholder:text-academic-slate/30 focus:outline-none focus:bg-academic-paper resize-none absolute inset-0 line-clamp-3 disabled:text-academic-slate text-center"
                      style={{ fontFamily: "'Times New Roman', Times, serif" }}
                    />
                  </td>

                  <td className="border-r border-academic-border p-0">
                    <select
                      disabled={isReadOnly}
                      value={row.type}
                      onChange={(e) => updateRow(row.id, 'type', e.target.value)}
                      className="w-full h-full bg-transparent p-2 text-[10px] font-serif font-bold focus:outline-none focus:bg-academic-paper appearance-none text-center disabled:cursor-default"
                    >
                      {TYPE_OPTIONS.map(opt => <option key={opt} value={opt}>{opt || 'Select...'}</option>)}
                    </select>
                  </td>

                  <td className="border-r border-academic-border p-0">
                    <select
                      disabled={isReadOnly}
                      value={row.nature}
                      onChange={(e) => updateRow(row.id, 'nature', e.target.value)}
                      className="w-full h-full bg-transparent p-2 text-[10px] font-serif uppercase tracking-wider focus:outline-none focus:bg-academic-paper appearance-none text-center disabled:cursor-default"
                    >
                      {NATURE_OPTIONS.map(opt => <option key={opt} value={opt}>{opt || 'Select...'}</option>)}
                    </select>
                  </td>

                  <td className="border-r border-academic-border p-0 align-top relative text-center">
                    <textarea
                      disabled={isReadOnly}
                      rows={2}
                      value={row.scope}
                      placeholder="Brief details..."
                      onChange={(e) => updateRow(row.id, 'scope', e.target.value)}
                      className="w-full h-full bg-transparent py-2.5 px-3 text-[10px] font-serif placeholder:text-academic-slate/30 focus:outline-none focus:bg-academic-paper resize-none absolute inset-0 text-center disabled:text-academic-slate text-xs"
                    />
                  </td>

                  <td className={cn("border-r border-academic-border p-0", isDisqualified ? "bg-red-50" : "bg-academic-gold/5")}>
                    <div className="relative w-full h-full flex items-center">
                      <span className={cn("absolute left-2 font-mono text-[10px]", isDisqualified ? "text-red-400" : "text-academic-slate/50")}>₹</span>
                      <input
                        disabled={isReadOnly}
                        type="number"
                        min="0"
                        value={row.revenue}
                        placeholder="0"
                        onChange={(e) => updateRow(row.id, 'revenue', e.target.value)}
                        className={cn(
                          "w-full h-full bg-transparent p-2.5 pl-6 text-sm text-left font-mono font-bold focus:outline-none disabled:text-academic-slate",
                          isDisqualified ? "text-red-500 line-through decoration-red-500/50" : "text-academic-dark"
                        )}
                        style={{ appearance: 'textfield' }}
                      />
                    </div>
                  </td>

                  <td className={cn("border-r border-academic-border p-0", isDisqualified ? "bg-red-50" : "bg-academic-gold/5")}>
                    <select
                      disabled={isReadOnly}
                      value={row.univAccount}
                      onChange={(e) => updateRow(row.id, 'univAccount', e.target.value)}
                      className={cn(
                        "w-full h-full bg-transparent p-2.5 text-[10px] font-bold text-center appearance-none uppercase tracking-widest focus:outline-none disabled:cursor-default",
                        row.univAccount === 'Yes' ? 'text-green-700' : 'text-red-500'
                      )}
                    >
                      <option value="Yes">Yes</option>
                      <option value="No">No</option>
                    </select>
                  </td>

                  <td className="border-r border-academic-border p-0 text-center">
                    <input
                      disabled={isReadOnly}
                      type="text"
                      value={row.duration}
                      placeholder="e.g. 3 Months"
                      onChange={(e) => updateRow(row.id, 'duration', e.target.value)}
                      className="w-full bg-transparent p-2.5 text-[10px] text-center font-mono focus:outline-none focus:bg-academic-paper disabled:text-academic-slate"
                    />
                  </td>

                  <td className="border-r border-academic-border p-0 text-center font-black uppercase text-xs">
                    <select
                      disabled={isReadOnly}
                      value={row.proofUploaded}
                      onChange={(e) => updateRow(row.id, 'proofUploaded', e.target.value)}
                      className="w-full h-full bg-transparent p-2.5 text-[10px] font-serif font-bold text-center appearance-none focus:outline-none disabled:cursor-default"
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
                      className="w-full h-full bg-transparent py-1.5 px-2 text-[10px] font-serif focus:outline-none absolute inset-0 border-transparent text-center disabled:text-academic-slate italic"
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
      <div className="p-4 border-t border-academic-border flex justify-between items-center bg-academic-paper/50 font-serif">
        <div className="flex items-center gap-6">
          {!isReadOnly && (
            <button
              onClick={addRow}
              className="group flex items-center gap-2 px-6 py-2 bg-white text-academic-dark border border-academic-border shadow-sm font-serif font-bold text-xs hover:bg-[#0d47a1] hover:text-white transition-all active:scale-95 uppercase tracking-widest"
            >
              <Plus size={14} className="group-hover:rotate-90 transition-transform duration-300" />
              Add Consultancy Detail
            </button>
          )}

          <div className="px-4 py-1.5 bg-[#0d47a1] text-white rounded-full text-[9px] font-black uppercase tracking-[0.2em] shadow-lg">
            Impact: Industry Interface
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button className="flex items-center gap-2 px-4 py-2 bg-academic-dark/5 text-academic-dark border border-academic-border rounded-sm text-[10px] font-bold uppercase tracking-widest hover:bg-academic-dark hover:text-white transition-all"
            onClick={onEvidence}>
            <Upload size={12} /> Bulk Evidence
          </button>

          <div className="w-[1px] h-8 bg-academic-border mx-2" />

          {onPrevious && (
            <button
              onClick={onPrevious}
              className="flex items-center gap-2 px-4 py-2 bg-white text-academic-dark border border-academic-border text-[10px] font-bold uppercase tracking-widest hover:bg-academic-paper transition-all"
            >
              <ChevronLeft size={12} /> Previous
            </button>
          )}

          <button 
            onClick={onClose}
            className="flex items-center gap-2 px-4 py-2 bg-white text-academic-dark border border-academic-border text-[10px] font-bold uppercase tracking-widest hover:bg-academic-paper transition-all"
          >
            {isReadOnly ? 'Close' : 'Close Form'}
          </button>

          {onNext && (
            <button
              onClick={onNext}
              className="flex items-center gap-2 px-5 py-2 bg-[#0d47a1] text-white border border-[#0d47a1] text-[10px] font-bold uppercase tracking-widest hover:bg-academic-gold hover:border-academic-gold transition-all shadow-md active:scale-95"
            >
              Next KPI <ChevronRight size={12} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default ConsultancyGrid;
