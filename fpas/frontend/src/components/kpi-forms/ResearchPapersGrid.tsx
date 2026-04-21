import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Upload, ChevronLeft, CheckCircle2, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ResearchPaperRow {
  id: string;
  paperTitle: string;
  journalName: string;
  issn: string;
  indexing: string;
  quartile: string;
  impactFactor: string;
  authorPosition: '1st' | '2nd' | '3rd' | '4th' | '5th+';
  totalAuthors: number | '';
  doi: string;
  pubDate: string;
  volumeIssue: string;
  mitAdtAffiliation: 'Yes' | 'No';
  predatoryCheck: 'Clean' | 'Flag';
  proofUploaded: 'Yes' | 'No';
  remarks: string;
}

const INDEXING_OPTIONS = ['Scopus', 'WoS (SSCI)', 'WoS (SCIE)', 'UGC-CARE I', 'UGC-CARE II', 'Multiple', 'Other', 'NA'];
const QUARTILE_OPTIONS = ['Q1', 'Q2', 'Q3', 'Q4', 'NA'];
const AUTHOR_POSITIONS = ['1st', '2nd', '3rd', '4th', '5th+'] as const;

interface ResearchPapersGridProps {
  initialData?: any;
  onDataChange: (data: any) => void;
  onAutoSave?: (data: any) => void;
  onClose?: () => void;
  onNext?: () => void;
}

const ResearchPapersGrid: React.FC<ResearchPapersGridProps> = ({ initialData, onDataChange, onAutoSave, onClose, onNext }) => {
  const [rows, setRows] = useState<ResearchPaperRow[]>(() => {
    const data = typeof initialData === 'string' ? JSON.parse(initialData || '{}') : initialData;
    if (data?.rows && Array.isArray(data.rows) && data.rows.length > 0) {
      return data.rows;
    }
    return [{
      id: Math.random().toString(36).substr(2, 9),
      paperTitle: '',
      journalName: '',
      issn: '',
      indexing: 'Scopus',
      quartile: 'Q1',
      impactFactor: '',
      authorPosition: '1st',
      totalAuthors: '',
      doi: '',
      pubDate: '',
      volumeIssue: '',
      mitAdtAffiliation: 'Yes',
      predatoryCheck: 'Clean',
      proofUploaded: 'No',
      remarks: ''
    }];
  });

  const [saving, setSaving] = useState(false);

  // Scoring Logic based on Excel Formula
  const calculateRowMarks = (row: ResearchPaperRow): number => {
    if (row.paperTitle.trim() === '') return 0;
    if (row.mitAdtAffiliation === 'No' || row.predatoryCheck === 'Flag') return 0;
    
    switch (row.authorPosition) {
      case '1st':
      case '2nd':
        return 25;
      case '3rd':
      case '4th':
        return 15;
      case '5th+':
        return 10;
      default:
        return 0;
    }
  };

  const scores = rows.map(calculateRowMarks);
  const totalMarks = scores.reduce((sum, s) => sum + s, 0);
  const calculatedScore = Math.min(50, totalMarks); // CAPPED at 50

  useEffect(() => {
    onDataChange({ rows, calculatedScore, totalPapers: rows.filter(r => r.paperTitle.trim() !== '').length });
  }, [rows]);

  const addRow = () => {
    setRows([...rows, {
      id: Math.random().toString(36).substr(2, 9),
      paperTitle: '',
      journalName: '',
      issn: '',
      indexing: 'Scopus',
      quartile: 'Q1',
      impactFactor: '',
      authorPosition: '1st',
      totalAuthors: '',
      doi: '',
      pubDate: '',
      volumeIssue: '',
      mitAdtAffiliation: 'Yes',
      predatoryCheck: 'Clean',
      proofUploaded: 'No',
      remarks: ''
    }]);
  };

  const removeRow = (id: string) => {
    if (rows.length > 1) {
      setRows(rows.filter(r => r.id !== id));
    }
  };

  const updateRow = (id: string, field: keyof ResearchPaperRow, value: any) => {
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
            <h2 className="font-serif text-lg font-bold text-academic-dark uppercase tracking-wide">KPI 2.1: Research Papers (Indexed Journals)</h2>
            <p className="text-[9px] text-academic-slate uppercase font-bold tracking-[0.2em] mt-0.5">Research & Publications | Max 50 Marks</p>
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
          <span>NAAC: 3.4.4 (Papers in UGC CARE) | 3.4.7 (Citation Index) | 3.4.8 (h-index)</span>
          <span>1st/2nd Author = 25 | 3rd/4th = 15 | 5th+ = 10</span>
        </div>
        <div className="flex justify-between items-center text-academic-paper">
          <span className="text-red-400">Predatory/Clone journal = ZERO | MIT-ADT affiliation mandatory | 'Accepted in press' = 0</span>
          <span>Sum CAPPED at 50</span>
        </div>
      </div>

      <div className="overflow-x-auto academic-grid">
        <table className="w-full text-left border-collapse table-fixed min-w-[1800px]">
          <thead>
            <tr className="bg-academic-paper/50 backdrop-blur-sm border-b border-academic-border shadow-sm">
              <th className="px-1 py-3 w-8 text-center text-[9px] font-bold text-academic-slate uppercase border-r border-academic-border">Sr.</th>
              <th className="px-3 py-3 w-48 text-academic-dark font-bold text-xs font-serif text-center border-r border-academic-border">Paper Title</th>
              <th className="px-3 py-3 w-32 text-academic-dark font-bold text-xs font-serif text-center border-r border-academic-border">Journal Name</th>
              <th className="px-2 py-3 w-20 text-[9px] font-bold text-academic-slate border-r border-academic-border text-center">ISSN<br/>(Print/Online)</th>
              <th className="px-2 py-3 w-28 text-[9px] font-bold text-academic-slate border-r border-academic-border text-center">Indexing (Scopus/<br/>WoS/UGC-CARE)</th>
              <th className="px-2 py-3 w-16 text-[9px] font-bold text-academic-slate border-r border-academic-border text-center">Quartile<br/>(Q1-Q4)</th>
              <th className="px-2 py-3 w-20 text-[9px] font-bold text-academic-slate border-r border-academic-border text-center">Impact Factor<br/>/ CiteScore</th>
              <th className="px-2 py-3 w-24 text-[9px] font-bold text-academic-slate border-r border-academic-border text-center">Author Position<br/>(1st/2nd/3rd...)</th>
              <th className="px-2 py-3 w-16 text-[9px] font-bold text-academic-slate border-r border-academic-border text-center">Total<br/>Authors</th>
              <th className="px-2 py-3 w-28 text-[9px] font-bold text-academic-slate border-r border-academic-border text-center">DOI</th>
              <th className="px-2 py-3 w-20 text-[9px] font-bold text-academic-slate border-r border-academic-border text-center">Pub. Date<br/>(Month-Year)</th>
              <th className="px-2 py-3 w-16 text-[9px] font-bold text-academic-slate border-r border-academic-border text-center">Volume /<br/>Issue</th>
              <th className="px-2 py-3 w-20 text-[9px] font-bold text-academic-dark bg-academic-gold/10 border-r border-academic-border text-center">MIT-ADT<br/>Affiliation</th>
              <th className="px-2 py-3 w-20 text-[9px] font-bold text-academic-dark bg-academic-gold/10 border-r border-academic-border text-center">Predatory<br/>Check</th>
              <th className="px-2 py-3 w-16 text-[10px] font-bold text-academic-gold uppercase border-r border-academic-border bg-academic-dark text-center">Marks<br/>(Auto)</th>
              <th className="px-2 py-3 w-20 text-academic-slate text-[9px] font-bold text-center border-r border-academic-border">Proof<br/>Uploaded</th>
              <th className="px-3 py-3 w-32 text-academic-dark font-serif font-bold italic text-center">Remarks</th>
              <th className="px-1 py-3 w-8"></th>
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
                      value={row.paperTitle}
                      placeholder="Title of the paper"
                      onChange={(e) => updateRow(row.id, 'paperTitle', e.target.value)}
                      className="w-full h-full bg-transparent py-2.5 px-3 text-xs font-bold text-academic-dark placeholder:text-academic-slate/30 focus:outline-none focus:bg-academic-paper resize-none absolute inset-0 line-clamp-3"
                      style={{ fontFamily: "'Times New Roman', Times, serif" }}
                    />
                  </td>

                  <td className="border-r border-academic-border p-0 align-top relative">
                    <textarea
                      rows={2}
                      value={row.journalName}
                      placeholder="Journal name"
                      onChange={(e) => updateRow(row.id, 'journalName', e.target.value)}
                      className="w-full h-full bg-transparent py-2.5 px-3 text-xs text-academic-dark placeholder:text-academic-slate/30 focus:outline-none focus:bg-academic-paper resize-none absolute inset-0"
                      style={{ fontFamily: "'Times New Roman', Times, serif" }}
                    />
                  </td>

                  <td className="border-r border-academic-border p-0">
                    <input
                      type="text"
                      value={row.issn}
                      placeholder="1234-567X"
                      onChange={(e) => updateRow(row.id, 'issn', e.target.value)}
                      className="w-full bg-transparent p-2.5 text-[10px] text-center font-mono focus:outline-none focus:bg-academic-paper"
                    />
                  </td>

                  <td className="border-r border-academic-border p-0">
                    <select
                      value={row.indexing}
                      onChange={(e) => updateRow(row.id, 'indexing', e.target.value)}
                      className="w-full bg-transparent p-2 text-[10px] font-serif font-bold focus:outline-none focus:bg-academic-paper appearance-none text-center"
                    >
                      {INDEXING_OPTIONS.map(opt => <option key={opt}>{opt}</option>)}
                    </select>
                  </td>

                  <td className="border-r border-academic-border p-0">
                    <select
                      value={row.quartile}
                      onChange={(e) => updateRow(row.id, 'quartile', e.target.value)}
                      className="w-full bg-transparent p-2 text-[10px] font-serif font-bold focus:outline-none focus:bg-academic-paper appearance-none text-center"
                    >
                      {QUARTILE_OPTIONS.map(opt => <option key={opt}>{opt}</option>)}
                    </select>
                  </td>

                  <td className="border-r border-academic-border p-0">
                    <input
                      type="text"
                      value={row.impactFactor}
                      placeholder="e.g. 2.5"
                      onChange={(e) => updateRow(row.id, 'impactFactor', e.target.value)}
                      className="w-full bg-transparent p-2.5 text-[10px] text-center font-mono focus:outline-none focus:bg-academic-paper"
                    />
                  </td>

                  <td className="border-r border-academic-border p-0">
                    <select
                      value={row.authorPosition}
                      onChange={(e) => updateRow(row.id, 'authorPosition', e.target.value)}
                      className="w-full bg-transparent p-2 text-[10px] font-serif font-bold text-academic-dark focus:outline-none focus:bg-academic-paper appearance-none text-center"
                    >
                      {AUTHOR_POSITIONS.map(opt => <option key={opt}>{opt}</option>)}
                    </select>
                  </td>

                  <td className="border-r border-academic-border p-0">
                    <input
                      type="number"
                      min="1"
                      value={row.totalAuthors}
                      placeholder="Count"
                      onChange={(e) => updateRow(row.id, 'totalAuthors', e.target.value)}
                      className="w-full bg-transparent p-2.5 text-[10px] text-center font-mono focus:outline-none focus:bg-academic-paper [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                    />
                  </td>

                  <td className="border-r border-academic-border p-0">
                    <input
                      type="text"
                      value={row.doi}
                      placeholder="10.1234/..."
                      onChange={(e) => updateRow(row.id, 'doi', e.target.value)}
                      className="w-full bg-transparent p-2.5 text-[9px] text-center font-mono focus:outline-none focus:bg-academic-paper text-blue-600 underline"
                    />
                  </td>

                  <td className="border-r border-academic-border p-0">
                    <input
                      type="text"
                      value={row.pubDate}
                      placeholder="MM-YYYY"
                      onChange={(e) => updateRow(row.id, 'pubDate', e.target.value)}
                      className="w-full bg-transparent p-2.5 text-[10px] text-center font-mono focus:outline-none focus:bg-academic-paper"
                    />
                  </td>

                  <td className="border-r border-academic-border p-0">
                    <input
                      type="text"
                      value={row.volumeIssue}
                      placeholder="Vol 1, Is 2"
                      onChange={(e) => updateRow(row.id, 'volumeIssue', e.target.value)}
                      className="w-full bg-transparent p-2.5 text-[10px] text-center font-serif focus:outline-none focus:bg-academic-paper"
                    />
                  </td>

                  <td className="border-r border-academic-border p-0 bg-academic-gold/5">
                    <select
                      value={row.mitAdtAffiliation}
                      onChange={(e) => updateRow(row.id, 'mitAdtAffiliation', e.target.value)}
                      className={cn("w-full h-full bg-transparent p-2.5 text-xs font-serif font-bold text-center appearance-none focus:outline-none", row.mitAdtAffiliation === 'Yes' ? 'text-green-700' : 'text-red-500')}
                    >
                      <option value="Yes">Yes</option>
                      <option value="No">No</option>
                    </select>
                  </td>

                  <td className="border-r border-academic-border p-0 bg-academic-gold/5">
                    <select
                      value={row.predatoryCheck}
                      onChange={(e) => updateRow(row.id, 'predatoryCheck', e.target.value)}
                      className={cn("w-full h-full bg-transparent p-2.5 text-[10px] font-bold text-center appearance-none uppercase tracking-widest focus:outline-none", row.predatoryCheck === 'Clean' ? 'text-green-700' : 'text-red-500')}
                    >
                      <option value="Clean">Clean</option>
                      <option value="Flag">Flag</option>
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
            Add Paper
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

export default ResearchPapersGrid;
