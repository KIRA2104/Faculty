import React, { useState, useEffect } from 'react';
import { Upload, ChevronLeft, CheckCircle2, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

interface MentorMenteeRow {
  id: string;
  title: string;
  description: string;
  achieved: 'Yes' | 'No';
  evidenceDesc: string;
  proofUploaded: string;
}

const DEFAULT_ROWS: MentorMenteeRow[] = [
  {
    id: 'A',
    title: 'Meetings Held (≥4/Sem)',
    description: 'Min 4 meetings per semester with agenda, attendance & minutes documented',
    achieved: 'No',
    evidenceDesc: '',
    proofUploaded: ''
  },
  {
    id: 'B',
    title: 'Documentation',
    description: 'Mentee record file: academic tracking, attendance monitoring, parent interaction log',
    achieved: 'No',
    evidenceDesc: '',
    proofUploaded: ''
  },
  {
    id: 'C',
    title: 'Cases Handled',
    description: 'Interventions in academic difficulties, attendance issues, counselling referrals',
    achieved: 'No',
    evidenceDesc: '',
    proofUploaded: ''
  },
  {
    id: 'D',
    title: 'Impact Evidence',
    description: 'Before-after performance comparison, attendance improvement data, mentee feedback',
    achieved: 'No',
    evidenceDesc: '',
    proofUploaded: ''
  }
];

interface MentorMenteeGridProps {
  initialData?: any;
  onDataChange: (data: any) => void;
  onAutoSave?: (data: any) => void;
  onClose?: () => void;
  onNext?: () => void;
}

const MentorMenteeGrid: React.FC<MentorMenteeGridProps> = ({ initialData, onDataChange, onAutoSave, onClose, onNext }) => {
  const [rows, setRows] = useState<MentorMenteeRow[]>(() => {
    const data = typeof initialData === 'string' ? JSON.parse(initialData || '{}') : initialData;
    if (data?.rows && Array.isArray(data.rows) && data.rows.length === 4) {
      return data.rows;
    }
    return DEFAULT_ROWS;
  });

  const [saving, setSaving] = useState(false);

  // Scoring Logic: Each 'Yes' gives 2.5 marks
  const calculateRowMarks = (achieved: string) => {
    return achieved === 'Yes' ? 2.5 : 0;
  };

  const calculatedScore = rows.reduce((sum, row) => sum + calculateRowMarks(row.achieved), 0);

  useEffect(() => {
    onDataChange({ rows, calculatedScore });
  }, [rows]);

  const updateRow = (id: string, field: keyof MentorMenteeRow, value: any) => {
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
            <h2 className="font-serif text-lg font-bold text-academic-dark uppercase tracking-wide">KPI 1.10: Mentor-Mentee Meetings</h2>
            <p className="text-[9px] text-academic-slate uppercase font-bold tracking-[0.2em] mt-0.5">Student Support & Progression | Max 10 Marks</p>
          </div>
        </div>

        <div className="flex items-center gap-4 font-serif">
          <div className="text-right mr-4">
            <p className="text-[8px] uppercase font-bold text-academic-slate leading-none">Marks Validated</p>
            <p className="text-xl font-black text-academic-dark">
               {calculatedScore} <span className="text-[10px] font-normal text-academic-slate">/ 10</span>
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

      <div className="bg-academic-dark text-white px-4 py-1.5 flex justify-between items-center text-[9px] tracking-widest font-bold uppercase shadow-sm">
        <div className="flex gap-4">
          <span className="opacity-80 text-academic-gold">4 Sub-Criteria × 2.5 marks each = 10 | NAAC 2.3.2</span>
        </div>
        <div className="text-right">
          <span className="text-academic-paper opacity-90">Each is binary (Yes/No)</span>
        </div>
      </div>

      <div className="overflow-x-auto academic-grid">
        <table className="w-full text-left border-collapse table-fixed min-w-[1000px]">
          <thead>
            <tr className="bg-academic-paper/50 backdrop-blur-sm border-b border-academic-border shadow-sm">
              <th className="px-2 py-3 w-10 text-center text-[9px] font-bold text-academic-slate uppercase border-r border-academic-border">Sr.</th>
              <th className="px-4 py-3 w-48 text-academic-dark font-bold text-xs font-serif text-left border-r border-academic-border">Sub-Criterion</th>
              <th className="px-4 py-3 w-96 text-[10px] font-bold text-academic-slate border-r border-academic-border text-left">Description</th>
              <th className="px-2 py-3 w-28 text-[9px] font-bold text-academic-dark bg-academic-gold/10 border-r border-academic-border text-center">Achieved?<br/>(Yes/No)</th>
              <th className="px-3 py-3 w-64 text-academic-slate text-[9px] font-bold text-left border-r border-academic-border">Evidence Description</th>
              <th className="px-2 py-3 w-20 text-[10px] font-bold text-academic-gold uppercase border-r border-academic-border bg-academic-dark text-center leading-tight">Marks<br/>(Auto)</th>
              <th className="px-3 py-3 w-48 text-academic-dark font-serif font-bold text-left">Proof<br/>Uploaded</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-academic-border bg-white/60">
            {rows.map((row) => (
              <tr key={row.id} className="group hover:bg-white transition-all duration-200">
                <td className="border-r border-academic-border text-center text-[10px] font-mono font-bold text-academic-slate/60 bg-academic-paper/10">
                  {row.id}
                </td>
                
                <td className="border-r border-academic-border px-4 py-3 align-middle bg-academic-paper/20">
                  <span className="text-sm font-bold text-academic-dark" style={{ fontFamily: "'Times New Roman', Times, serif" }}>{row.title}</span>
                </td>

                <td className="border-r border-academic-border px-4 py-3 align-middle">
                  <span className="text-xs text-academic-slate leading-relaxed">{row.description}</span>
                </td>

                <td className="border-r border-academic-border p-0 bg-academic-gold/5 align-middle">
                  <select
                    value={row.achieved}
                    onChange={(e) => updateRow(row.id, 'achieved', e.target.value)}
                    className={cn(
                      "w-full h-full bg-transparent p-3 text-xs font-serif font-bold text-center appearance-none cursor-pointer focus:outline-none focus:bg-academic-paper",
                      row.achieved === 'Yes' ? 'text-green-700' : 'text-red-600'
                    )}
                  >
                    <option value="Yes">Yes</option>
                    <option value="No">No</option>
                  </select>
                </td>

                <td className="border-r border-academic-border p-0 align-top relative">
                  <textarea
                    rows={2}
                    value={row.evidenceDesc}
                    placeholder="Describe evidence..."
                    onChange={(e) => updateRow(row.id, 'evidenceDesc', e.target.value)}
                    className="w-full h-full bg-transparent py-2.5 px-3 text-[10px] font-serif focus:outline-none absolute inset-0 resize-none"
                  />
                </td>

                <td className="border-r border-academic-border text-center bg-academic-dark/5 align-middle">
                  <span className="font-mono text-sm font-black text-academic-dark">
                    {calculateRowMarks(row.achieved).toFixed(1)}
                  </span>
                </td>

                <td className="border-r border-academic-border p-0 align-top relative">
                  <textarea
                    rows={2}
                    value={row.proofUploaded}
                    placeholder="Link/Ref"
                    onChange={(e) => updateRow(row.id, 'proofUploaded', e.target.value)}
                    className="w-full h-full bg-transparent py-2.5 px-3 text-[10px] font-serif focus:outline-none absolute inset-0 resize-none"
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="p-4 border-t border-academic-border flex justify-between items-center bg-academic-paper/50">
        <div className="flex items-center gap-6">
          <div className="flex flex-col">
            <p className="text-[8px] uppercase font-bold text-academic-slate tracking-widest leading-none mb-1">Evidence Required</p>
            <p className="text-[10px] font-serif italic text-academic-dark">Meeting register + ERP entries + Parent log + Impact analysis</p>
          </div>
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

export default MentorMenteeGrid;
