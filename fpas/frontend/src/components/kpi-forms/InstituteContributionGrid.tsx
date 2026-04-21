import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Upload, ChevronLeft, CheckCircle2, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

interface InstituteContribution {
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
  'Admissions Counselling',
  'Newsletter/Magazine',
  'Brochure/Marketing',
  'Alumni Connect Event',
  'Lab Development',
  'Department Annual Report',
  'Website/Social Media',
  'Other'
];

interface InstituteContributionGridProps {
  initialData?: any;
  onDataChange: (data: any) => void;
  onAutoSave?: (data: any) => void;
  onClose?: () => void;
  onNext?: () => void;
}

const InstituteContributionGrid: React.FC<InstituteContributionGridProps> = ({ initialData, onDataChange, onAutoSave, onClose, onNext }) => {
  const [rows, setRows] = useState<InstituteContribution[]>(() => {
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
    if (rows.length > 1) {
      setRows(rows.filter(r => r.id !== id));
    }
  };

  const updateRow = (id: string, field: keyof InstituteContribution, value: any) => {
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
    <div className="bg-academic-paper border border-academic-border shadow-2xl rounded-sm overflow-hidden animate-in fade-in zoom-in duration-300 min-w-full font-serif">
      <div className="p-3 border-b border-academic-border bg-white flex justify-between items-center">
        <div className="flex items-center gap-3 font-sans">
          <button 
            onClick={onClose}
            className="p-1 px-2 hover:bg-academic-paper border border-academic-border rounded-sm transition-all text-academic-slate hover:text-academic-dark"
          >
            <ChevronLeft size={16} />
          </button>
          <div>
            <h2 className="font-serif text-lg font-bold text-academic-dark uppercase tracking-wide leading-tight">KPI 4.2: Contribution to Institute / Department</h2>
            <p className="text-[9px] text-academic-slate uppercase font-bold tracking-[0.2em] mt-0.5">4 marks per activity | Capped at 8 Marks</p>
          </div>
        </div>

        <div className="flex items-center gap-4 font-serif">
          <div className="text-right mr-4 font-sans">
            <p className="text-[8px] uppercase font-bold text-academic-slate leading-none">Marks Validated</p>
            <p className="text-xl font-black text-academic-dark">
               {calculatedScore} <span className="text-[10px] font-normal text-academic-slate">/ 8</span>
            </p>
          </div>
          <button
            onClick={handleManualSave}
            disabled={saving}
            className="flex items-center gap-2 px-4 py-2 bg-academic-dark text-white rounded-sm text-[10px] font-bold uppercase tracking-widest hover:bg-academic-slate transition-all shadow-md active:scale-95 disabled:opacity-50 font-sans"
          >
            {saving ? <div className="w-3 h-3 border-2 border-white/30 border-t-white animate-spin rounded-full" /> : <CheckCircle2 size={12} />}
            {saving ? 'Saving...' : 'Commit'}
          </button>
        </div>
      </div>

      <div className="bg-[#1a237e] text-white px-4 py-2 flex flex-col gap-1 text-[9px] tracking-widest font-bold uppercase shadow-sm font-sans">
        <div className="flex justify-between items-center opacity-80 text-academic-gold">
          <span>NAAC: 5.4.1 (Wt:5) — Alumni Association & Outreach</span>
          <span>Admissions, Newsletter, Lab Development, Dept Reports</span>
        </div>
        <div className="flex justify-between items-center text-academic-paper">
          <span className="text-emerald-400">4 Marks per documented core activity</span>
          <span>Max 8 Marks</span>
        </div>
      </div>

      <div className="overflow-x-auto academic-grid">
        <table className="w-full text-left border-collapse table-fixed min-w-[1200px]">
          <thead>
            <tr className="bg-academic-paper/50 backdrop-blur-sm border-b border-academic-border shadow-sm text-center">
              <th className="px-1 py-3 w-10 text-[9px] font-bold text-academic-slate uppercase border-r border-academic-border font-sans">Sr.</th>
              <th className="px-3 py-3 w-72 text-academic-dark font-bold text-xs border-r border-academic-border">Contribution / Activity Name</th>
              <th className="px-2 py-3 w-44 text-academic-dark font-bold text-[10px] border-r border-academic-border uppercase tracking-wider font-sans">Type</th>
              <th className="px-2 py-3 w-32 text-[9px] font-bold text-academic-slate border-r border-academic-border font-sans">Date(s)</th>
              <th className="px-2 py-3 w-40 text-[9px] font-bold text-academic-slate border-r border-academic-border">Details / Role</th>
              <th className="px-3 py-3 w-56 text-academic-dark font-bold italic border-r border-academic-border uppercase text-[9px]">Beneficiaries / Impact</th>
              <th className="px-2 py-3 w-16 text-[10px] font-bold text-white uppercase border-r border-white/20 bg-[#1a237e] font-sans leading-tight">Marks<br/>(Auto)</th>
              <th className="px-2 py-3 w-20 text-academic-slate text-[9px] font-bold border-r border-academic-border font-sans">Proof</th>
              <th className="px-3 py-3 w-48 text-academic-dark font-bold italic text-center">Remarks</th>
              <th className="px-1 py-3 w-10"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-academic-border bg-white/60">
            {rows.map((row, index) => {
              const hasName = row.name.trim() !== '';
              const rowMarks = (index < 2 && hasName) ? 4 : 0;
              return (
                <tr key={row.id} className="group hover:bg-white transition-all duration-200">
                  <td className="border-r border-academic-border text-center text-[10px] font-mono font-bold text-academic-slate/60 bg-academic-paper/10">{index + 1}</td>
                  
                  <td className="border-r border-academic-border p-0 align-top relative">
                    <textarea
                      rows={2}
                      value={row.name}
                      placeholder="Admission counselling, Lab dev, Newsletter etc..."
                      onChange={(e) => updateRow(row.id, 'name', e.target.value)}
                      className="w-full h-full bg-transparent py-2.5 px-3 text-xs font-bold text-academic-dark placeholder:text-academic-slate/30 focus:outline-none focus:bg-academic-paper resize-none absolute inset-0 line-clamp-2"
                    />
                  </td>

                  <td className="border-r border-academic-border p-0 font-sans">
                    <select
                      value={row.type}
                      onChange={(e) => updateRow(row.id, 'type', e.target.value)}
                      className="w-full h-full bg-transparent p-2 text-[10px] text-center font-black uppercase tracking-widest focus:outline-none focus:bg-academic-paper appearance-none"
                    >
                      <option value="">Select Type...</option>
                      {CONTRIBUTION_TYPES.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                    </select>
                  </td>

                  <td className="border-r border-academic-border p-0 font-sans text-center align-middle">
                    <input
                      type="text"
                      value={row.date}
                      placeholder="Term/Dates"
                      onChange={(e) => updateRow(row.id, 'date', e.target.value)}
                      className="w-full h-full bg-transparent p-2.5 text-[10px] text-center font-mono focus:outline-none focus:bg-academic-paper uppercase tracking-tighter"
                    />
                  </td>

                  <td className="border-r border-academic-border p-0">
                    <input
                      type="text"
                      value={row.role}
                      placeholder="Role played..."
                      onChange={(e) => updateRow(row.id, 'role', e.target.value)}
                      className="w-full h-full bg-transparent p-2.5 text-[10px] text-center focus:outline-none focus:bg-academic-paper italic font-bold tracking-tight bg-academic-paper/5"
                    />
                  </td>

                  <td className="border-r border-academic-border p-0 align-top relative">
                    <textarea
                      rows={2}
                      value={row.impact}
                      placeholder="Impact on dept/inst..."
                      onChange={(e) => updateRow(row.id, 'impact', e.target.value)}
                      className="w-full h-full bg-transparent py-2 px-3 text-[10px] font-sans focus:outline-none focus:bg-academic-paper resize-none absolute inset-0"
                    />
                  </td>

                  <td className="border-r border-academic-border text-center bg-[#1a237e]/5 align-middle font-sans">
                     <span className={cn("font-mono text-sm font-black", rowMarks === 0 ? 'text-academic-slate/20' : 'text-[#1a237e]')}>
                       {rowMarks > 0 ? rowMarks : '-'}
                     </span>
                  </td>

                  <td className="border-r border-academic-border p-0 text-center font-sans">
                    <select
                      value={row.proofUploaded}
                      onChange={(e) => updateRow(row.id, 'proofUploaded', e.target.value as any)}
                      className="w-full h-full bg-transparent p-2.5 text-[10px] font-bold text-center appearance-none focus:outline-none"
                    >
                      <option value="Yes">Yes</option>
                      <option value="No">No</option>
                    </select>
                  </td>

                  <td className="border-r border-academic-border p-0 align-top relative text-center">
                     <textarea
                      rows={2}
                      value={row.remarks}
                      placeholder="..."
                      onChange={(e) => updateRow(row.id, 'remarks', e.target.value)}
                      className="w-full h-full bg-transparent py-1.5 px-2 text-[10px] focus:outline-none absolute inset-0 border-transparent italic"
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

      <div className="p-4 border-t border-academic-border flex justify-between items-center bg-academic-paper/50 font-sans">
        <div className="flex items-center gap-6">
          <button
            onClick={addRow}
            className="group flex items-center gap-2 px-6 py-2 bg-white text-academic-dark border border-academic-border shadow-sm font-serif font-bold text-xs hover:bg-[#1a237e] hover:text-white transition-all active:scale-95"
          >
            <Plus size={14} className="group-hover:rotate-90 transition-transform duration-300" />
            Add Contribution
          </button>
          
          <div className="px-4 py-1.5 bg-[#1a237e] text-white rounded-full text-[9px] font-black uppercase tracking-[0.2em] shadow-lg">
            Impact: Internal Growth & Visibility
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button className="flex items-center gap-2 px-4 py-2 bg-academic-dark/5 text-academic-dark border border-academic-border rounded-sm text-[10px] font-bold uppercase tracking-widest hover:bg-academic-dark hover:text-white transition-all">
            <Upload size={12} />
            Upload Evidence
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
              className="flex items-center gap-2 px-5 py-2 bg-[#1a237e] text-white border border-[#1a237e] text-[10px] font-bold uppercase tracking-widest hover:bg-academic-gold hover:border-academic-gold transition-all font-serif shadow-md active:scale-95"
            >
              Next KPI <ChevronRight size={12} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default InstituteContributionGrid;
