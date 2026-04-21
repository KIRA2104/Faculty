import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Upload, ChevronLeft, CheckCircle2, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

interface FundedProjectRow {
  id: string;
  title: string;
  fundingAgency: string;
  status: 'External Sanctioned' | 'Internal Seed Sanctioned' | 'External Applied' | 'Internal Applied' | '';
  role: 'PI' | 'Co-PI' | '';
  amount: string;
  duration: string;
  proofUploaded: 'Yes' | 'No';
  remarks: string;
}

const AGENCIES = ['DST', 'SERB', 'AICTE', 'UGC', 'CSIR', 'DBT', 'ICMR', 'ISRO', 'MeitY', 'DRDO', 'Industry', 'Internal Seed', 'Other'];
const STATUS_OPTIONS = ['External Sanctioned', 'Internal Seed Sanctioned', 'External Applied', 'Internal Applied', ''];
const ROLES = ['PI', 'Co-PI', ''];

interface FundedProjectsGridProps {
  initialData?: any;
  onDataChange: (data: any) => void;
  onAutoSave?: (data: any) => void;
  onClose?: () => void;
  onNext?: () => void;
}

const FundedProjectsGrid: React.FC<FundedProjectsGridProps> = ({ initialData, onDataChange, onAutoSave, onClose, onNext }) => {
  const [rows, setRows] = useState<FundedProjectRow[]>(() => {
    const data = typeof initialData === 'string' ? JSON.parse(initialData || '{}') : initialData;
    if (data?.rows && Array.isArray(data.rows) && data.rows.length > 0) {
      return data.rows;
    }
    return [{
      id: Math.random().toString(36).substr(2, 9),
      title: '',
      fundingAgency: 'DST',
      status: '',
      role: 'PI',
      amount: '',
      duration: '',
      proofUploaded: 'No',
      remarks: ''
    }];
  });

  const [saving, setSaving] = useState(false);

  // Scoring Logic based on Excel Formula
  // =IF(D8="External Sanctioned",IF(E8="Co-PI",35,50),IF(D8="Internal Seed Sanctioned",IF(E8="Co-PI",17.5,25),IF(D8="External Applied",IF(E8="Co-PI",14,20),IF(D8="Internal Applied",IF(E8="Co-PI",7,10),0))))
  const calculateRowMarks = (row: FundedProjectRow): number => {
    if (row.title.trim() === '') return 0;
    
    const isCoPI = row.role === 'Co-PI';
    switch (row.status) {
      case 'External Sanctioned':
        return isCoPI ? 35 : 50;
      case 'Internal Seed Sanctioned':
        return isCoPI ? 17.5 : 25;
      case 'External Applied':
        return isCoPI ? 14 : 20;
      case 'Internal Applied':
        return isCoPI ? 7 : 10;
      default:
        return 0;
    }
  };

  const scores = rows.map(calculateRowMarks);
  // Important Rule from spreadsheet: "TOTAL (HIGHEST score only, capped at 50)"
  const calculatedScore = scores.length > 0 ? Math.max(0, ...scores) : 0;

  useEffect(() => {
    onDataChange({ rows, calculatedScore, totalProjects: rows.filter(r => r.title.trim() !== '').length });
  }, [rows]);

  const addRow = () => {
    setRows([...rows, {
      id: Math.random().toString(36).substr(2, 9),
      title: '',
      fundingAgency: 'DST',
      status: '',
      role: 'PI',
      amount: '',
      duration: '',
      proofUploaded: 'No',
      remarks: ''
    }]);
  };

  const removeRow = (id: string) => {
    // Only allow removal if it's not the last row
    if (rows.length > 1) {
      setRows(rows.filter(r => r.id !== id));
    }
  };

  const updateRow = (id: string, field: keyof FundedProjectRow, value: any) => {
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
            <h2 className="font-serif text-lg font-bold text-academic-dark uppercase tracking-wide">KPI 2.3: Funded Research Projects</h2>
            <p className="text-[9px] text-academic-slate uppercase font-bold tracking-[0.2em] mt-0.5">Research Funding | Max 50 Marks</p>
          </div>
        </div>

        <div className="flex items-center gap-4 font-serif">
          <div className="text-right mr-4">
            <p className="text-[8px] uppercase font-bold text-academic-slate leading-none">Marks Validated</p>
            <span className="text-[8px] italic text-red-500 font-sans tracking-tight">Takes HIGHEST score; Not Summed!</span>
            <p className="text-xl font-black text-academic-dark mt-1">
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
          <span>NAAC: 3.2.1 (Research funding) | 3.2.2 (Projects per teacher) | 3.1.2 (Seed money)</span>
          <span>External Sanctioned=50 | Int Seed=25 | Ext Applied=20 | Int Applied=10</span>
        </div>
        <div className="flex justify-between items-center text-academic-paper">
          <span className="text-red-400">Co-PI = 70% of PI Score</span>
          <span>TOTAL: HIGHEST score only! (Capped at 50)</span>
        </div>
      </div>

      <div className="overflow-x-auto academic-grid">
        <table className="w-full text-left border-collapse table-fixed min-w-[1200px]">
          <thead>
            <tr className="bg-academic-paper/50 backdrop-blur-sm border-b border-academic-border shadow-sm">
              <th className="px-1 py-3 w-10 text-center text-[9px] font-bold text-academic-slate uppercase border-r border-academic-border">Sr.</th>
              <th className="px-3 py-3 w-64 text-academic-dark font-bold text-xs font-serif text-center border-r border-academic-border">Project Title</th>
              <th className="px-2 py-3 w-36 text-[9px] font-bold text-academic-slate border-r border-academic-border text-center">Funding Agency<br/>(DST/AICTE/etc)</th>
              <th className="px-2 py-3 w-44 text-[9px] font-bold text-academic-slate border-r border-academic-border text-center">Status<br/>(Sanctioned/Applied)</th>
              <th className="px-2 py-3 w-28 text-[9px] font-bold text-academic-slate border-r border-academic-border text-center">Role<br/>(PI/Co-PI)</th>
              <th className="px-2 py-3 w-32 text-[9px] font-bold text-academic-slate border-r border-academic-border text-center">Amount Sanctioned<br/>(₹)</th>
              <th className="px-2 py-3 w-32 text-[9px] font-bold text-academic-slate border-r border-academic-border text-center">Duration<br/>(Start-End)</th>
              <th className="px-2 py-3 w-20 text-[10px] font-bold text-academic-gold uppercase border-r border-academic-border bg-academic-dark text-center">Marks<br/>(Auto)</th>
              <th className="px-2 py-3 w-24 text-academic-slate text-[9px] font-bold text-center border-r border-academic-border">Proof<br/>Uploaded</th>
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
                  
                  <td className="border-r border-academic-border p-0 align-top relative">
                    <textarea
                      rows={2}
                      value={row.title}
                      placeholder="Title of project"
                      onChange={(e) => updateRow(row.id, 'title', e.target.value)}
                      className="w-full h-full bg-transparent py-2.5 px-3 text-xs font-bold text-academic-dark placeholder:text-academic-slate/30 focus:outline-none focus:bg-academic-paper resize-none absolute inset-0 line-clamp-3"
                      style={{ fontFamily: "'Times New Roman', Times, serif" }}
                    />
                  </td>

                  <td className="border-r border-academic-border p-0">
                    <select
                      value={row.fundingAgency}
                      onChange={(e) => updateRow(row.id, 'fundingAgency', e.target.value)}
                      className="w-full h-full bg-transparent p-2 text-[10px] font-bold focus:outline-none focus:bg-academic-paper appearance-none text-center"
                    >
                      <option value="">Select...</option>
                      {AGENCIES.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                    </select>
                  </td>

                  <td className="border-r border-academic-border p-0">
                    <select
                      value={row.status}
                      onChange={(e) => updateRow(row.id, 'status', e.target.value)}
                      className="w-full h-full bg-transparent p-2 text-[10px] uppercase tracking-wider font-bold focus:outline-none focus:bg-academic-paper appearance-none text-center"
                    >
                      {STATUS_OPTIONS.map(opt => <option key={opt} value={opt}>{opt || 'Select...'}</option>)}
                    </select>
                  </td>

                  <td className="border-r border-academic-border p-0">
                    <select
                      value={row.role}
                      onChange={(e) => updateRow(row.id, 'role', e.target.value)}
                      className="w-full h-full bg-transparent p-2.5 text-[10px] font-bold focus:outline-none focus:bg-academic-paper appearance-none text-center"
                    >
                      {ROLES.map(opt => <option key={opt} value={opt}>{opt || 'Select...'}</option>)}
                    </select>
                  </td>

                  <td className="border-r border-academic-border p-0">
                    <div className="relative w-full h-full flex items-center">
                      <span className="absolute left-2 text-academic-slate/50 font-mono text-[10px]">₹</span>
                      <input
                        type="text"
                        value={row.amount}
                        placeholder="0.00"
                        onChange={(e) => updateRow(row.id, 'amount', e.target.value)}
                        className="w-full bg-transparent p-2.5 pl-5 text-[10px] text-left font-mono focus:outline-none focus:bg-academic-paper"
                      />
                    </div>
                  </td>

                  <td className="border-r border-academic-border p-0">
                    <input
                      type="text"
                      value={row.duration}
                      placeholder="e.g. 2024-2026"
                      onChange={(e) => updateRow(row.id, 'duration', e.target.value)}
                      className="w-full bg-transparent p-2.5 text-[10px] text-center font-mono focus:outline-none focus:bg-academic-paper"
                    />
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
            Add Project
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
              Next KPI <ChevronRight size={12} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default FundedProjectsGrid;
