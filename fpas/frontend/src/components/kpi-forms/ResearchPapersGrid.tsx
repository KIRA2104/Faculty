import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Upload, CheckCircle2, ChevronRight, ChevronLeft } from 'lucide-react';
import { cn } from '@/lib/utils';
import { BaseGridProps } from './types';

// ── Types ─────────────────────────────────────────────────────────────────────
export interface ResearchPaperRow {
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
  paperUrl: string;
  pubDate: string;
  volumeIssue: string;
  mitAdtAffiliation: 'Yes' | 'No';
  predatoryCheck: 'Clean' | 'Flag';
  proofUploaded: 'Yes' | 'No';
  remarks: string;
}

// ── Constants ─────────────────────────────────────────────────────────────────
const INDEXING_OPTIONS = ['Scopus', 'WoS (SSCI)', 'WoS (SCIE)', 'UGC-CARE I', 'UGC-CARE II', 'Multiple', 'Other', 'NA'];
const QUARTILE_OPTIONS = ['Q1', 'Q2', 'Q3', 'Q4', 'NA'];
const AUTHOR_POSITIONS = ['1st', '2nd', '3rd', '4th', '5th+'] as const;

// ── Component ─────────────────────────────────────────────────────────────────
const ResearchPapersGrid: React.FC<BaseGridProps> = ({
  initialData,
  onDataChange,
  onAutoSave,
  onClose,
  onNext,
  onPrevious,
  onEvidence,
  evidenceCount = 0,
  isReadOnly
}) => {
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
      paperUrl: '',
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
  const eligibleRows = rows.filter((row) => Boolean(row.paperTitle.trim() && row.doi.trim() && row.mitAdtAffiliation === 'Yes' && row.predatoryCheck === 'Clean' && ['Scopus', 'WoS (SSCI)', 'WoS (SCIE)', 'UGC-CARE I', 'UGC-CARE II'].includes(row.indexing) && row.authorPosition));
  const evidenceReady = evidenceCount >= eligibleRows.length;
  const calculateRowMarks = (row: ResearchPaperRow): number => {
    if (!evidenceReady) return 0;
    if (!row.paperTitle.trim() || !row.doi.trim() || row.proofUploaded !== 'Yes') return 0;
    if (row.mitAdtAffiliation !== 'Yes' || row.predatoryCheck !== 'Clean') return 0;
    if (!['Scopus', 'WoS (SSCI)', 'WoS (SCIE)', 'UGC-CARE I', 'UGC-CARE II'].includes(row.indexing)) return 0;
    return ({ '1st': 25, '2nd': 25, '3rd': 15, '4th': 15, '5th+': 10 } as Record<string, number>)[row.authorPosition] || 0;
  };

  const scores = rows.map(calculateRowMarks);
  const totalMarks = scores.reduce((sum, s) => sum + s, 0);
  const calculatedScore = Math.min(50, totalMarks); // CAPPED at 50

  useEffect(() => {
    onDataChange({ rows, calculatedScore, totalPapers: rows.filter(r => r.paperTitle.trim() !== '').length });
  }, [rows, calculatedScore, evidenceCount]);

  const addRow = () => {
    if (isReadOnly) return;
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
      paperUrl: '',
      pubDate: '',
      volumeIssue: '',
      mitAdtAffiliation: 'Yes',
      predatoryCheck: 'Clean',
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

  const updateRow = (id: string, field: keyof ResearchPaperRow, value: any) => {
    if (isReadOnly) return;
    setRows(rows.map(r => r.id === id ? { ...r, [field]: value } : r));
  };

  const handleManualSave = async () => {
    if (onAutoSave && !isReadOnly) {
      setSaving(true);
      await onAutoSave({ rows, calculatedScore, totalPapers: rows.filter(r => r.paperTitle.trim() !== '').length });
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
            <h2 className="font-serif text-lg font-bold text-academic-dark uppercase tracking-wide">KPI 2.1: Research Papers (Indexed Journals)</h2>
            <p className="text-[9px] text-academic-slate uppercase font-bold tracking-[0.2em] mt-0.5">Research & Publications | Max 50 Marks</p>
          </div>
        </div>

        <div className="flex items-center gap-4 font-serif">
          <div className="text-right mr-4">
            <p className="text-[8px] uppercase font-bold text-academic-slate leading-none">Marks Validated</p>
            <p className="text-xl font-black text-academic-dark">{calculatedScore} <span className="text-[10px] font-normal text-academic-slate">/ 50</span></p>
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

      <div className="bg-[#0d47a1] text-white px-4 py-2 flex flex-col gap-1 text-[9px] tracking-widest font-bold uppercase shadow-sm">
        <div className="flex justify-between items-center opacity-80 text-academic-gold">
          
          <span>1st/2nd author = 25 | 3rd/4th = 15 | 5th+ = 10 (per indexed paper)</span>
        </div>
        <div className="flex justify-between items-center text-academic-paper">
          <span className="text-emerald-400 font-bold">Predatory/Clone journal = ZERO | MIT-ADT affiliation mandatory | 'Accepted in press' = 0</span>
          <span>Sum CAPPED at 50 Marks</span>
        </div>
        {eligibleRows.length > evidenceCount && (
          <p className="normal-case tracking-normal font-medium text-white/90">
            Upload proof for each eligible paper ({evidenceCount}/{eligibleRows.length} file{eligibleRows.length === 1 ? '' : 's'} attached) to include its marks.
          </p>
        )}
      </div>

      {/* Grid */}
      <div className="overflow-x-auto academic-grid">
        <table className="w-full text-left border-collapse table-fixed min-w-[2050px]">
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
              <th className="px-2 py-3 w-56 text-[9px] font-bold text-academic-slate border-r border-academic-border text-center">Paper / Publisher Link <span className="normal-case font-medium">(optional)</span></th>
              <th className="px-2 py-3 w-20 text-[9px] font-bold text-academic-slate border-r border-academic-border text-center">Pub. Date<br/>(Month-Year)</th>
              <th className="px-2 py-3 w-16 text-[9px] font-bold text-academic-slate border-r border-academic-border text-center">Volume /<br/>Issue</th>
              <th className="px-2 py-3 w-20 text-[9px] font-bold text-academic-dark bg-academic-gold/10 border-r border-academic-border text-center">MIT-ADT<br/>Affiliation</th>
              <th className="px-2 py-3 w-20 text-[9px] font-bold text-academic-dark bg-academic-gold/10 border-r border-academic-border text-center">Predatory<br/>Check</th>
              <th className="px-2 py-3 w-16 text-[10px] font-bold text-white uppercase border-r border-white/20 bg-[#0d47a1] text-center">Marks<br/>(Auto)</th>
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
                      disabled={isReadOnly}
                      rows={2}
                      value={row.paperTitle}
                      placeholder="Title of the paper"
                      onChange={(e) => updateRow(row.id, 'paperTitle', e.target.value)}
                      className="w-full h-full bg-transparent py-2.5 px-3 text-xs font-bold text-academic-dark placeholder:text-academic-slate/30 focus:outline-none focus:bg-academic-paper resize-none absolute inset-0 line-clamp-3 disabled:text-academic-slate"
                      style={{ fontFamily: "'Times New Roman', Times, serif" }}
                    />
                  </td>

                  <td className="border-r border-academic-border p-0 align-top relative">
                    <textarea
                      disabled={isReadOnly}
                      rows={2}
                      value={row.journalName}
                      placeholder="Journal name"
                      onChange={(e) => updateRow(row.id, 'journalName', e.target.value)}
                      className="w-full h-full bg-transparent py-2.5 px-3 text-xs text-academic-dark placeholder:text-academic-slate/30 focus:outline-none focus:bg-academic-paper resize-none absolute inset-0 disabled:text-academic-slate"
                      style={{ fontFamily: "'Times New Roman', Times, serif" }}
                    />
                  </td>

                  <td className="border-r border-academic-border p-0">
                    <input
                      disabled={isReadOnly}
                      type="text"
                      value={row.issn}
                      placeholder="1234-567X"
                      onChange={(e) => updateRow(row.id, 'issn', e.target.value)}
                      className="w-full bg-transparent p-2.5 text-[10px] text-center font-mono focus:outline-none focus:bg-academic-paper disabled:text-academic-slate"
                    />
                  </td>

                  <td className="border-r border-academic-border p-0">
                    <select
                      disabled={isReadOnly}
                      value={row.indexing}
                      onChange={(e) => updateRow(row.id, 'indexing', e.target.value)}
                      className="w-full bg-transparent p-2 text-[10px] font-serif font-bold focus:outline-none focus:bg-academic-paper appearance-none text-center disabled:cursor-default"
                    >
                      {INDEXING_OPTIONS.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                    </select>
                  </td>

                  <td className="border-r border-academic-border p-0">
                    <select
                      disabled={isReadOnly}
                      value={row.quartile}
                      onChange={(e) => updateRow(row.id, 'quartile', e.target.value)}
                      className="w-full bg-transparent p-2 text-[10px] font-serif font-bold focus:outline-none focus:bg-academic-paper appearance-none text-center disabled:cursor-default"
                    >
                      {QUARTILE_OPTIONS.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                    </select>
                  </td>

                  <td className="border-r border-academic-border p-0">
                    <input
                      disabled={isReadOnly}
                      type="text"
                      value={row.impactFactor}
                      placeholder="e.g. 2.5"
                      onChange={(e) => updateRow(row.id, 'impactFactor', e.target.value)}
                      className="w-full bg-transparent p-2.5 text-[10px] text-center font-mono focus:outline-none focus:bg-academic-paper disabled:text-academic-slate"
                    />
                  </td>

                  <td className="border-r border-academic-border p-0">
                    <select
                      disabled={isReadOnly}
                      value={row.authorPosition}
                      onChange={(e) => updateRow(row.id, 'authorPosition', e.target.value)}
                      className="w-full bg-transparent p-2 text-[10px] font-serif font-bold text-academic-dark focus:outline-none focus:bg-academic-paper appearance-none text-center disabled:cursor-default"
                    >
                      {AUTHOR_POSITIONS.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                    </select>
                  </td>

                  <td className="border-r border-academic-border p-0">
                    <input
                      disabled={isReadOnly}
                      type="number"
                      min="1"
                      value={row.totalAuthors}
                      placeholder="Count"
                      onChange={(e) => updateRow(row.id, 'totalAuthors', e.target.value)}
                      className="w-full bg-transparent p-2.5 text-[10px] text-center font-mono focus:outline-none focus:bg-academic-paper [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none disabled:text-academic-slate"
                    />
                  </td>

                  <td className="border-r border-academic-border p-0">
                    <input
                      disabled={isReadOnly}
                      type="text"
                      value={row.doi}
                      placeholder="10.1234/..."
                      onChange={(e) => updateRow(row.id, 'doi', e.target.value)}
                      className="w-full bg-transparent p-2.5 text-[9px] text-center font-mono focus:outline-none focus:bg-academic-paper text-blue-600 underline disabled:text-academic-slate"
                    />
                  </td>

                  <td className="border-r border-academic-border p-0">
                    <input
                      disabled={isReadOnly}
                      type="url"
                      value={row.paperUrl || ''}
                      placeholder="https://publisher.org/paper..."
                      onChange={(e) => updateRow(row.id, 'paperUrl', e.target.value)}
                      className="w-full bg-transparent p-2.5 text-[9px] text-center font-mono focus:outline-none focus:bg-academic-paper text-blue-600 disabled:text-academic-slate"
                      aria-label={`Optional paper or publisher link for ${row.paperTitle || `paper ${index + 1}`}`}
                    />
                  </td>

                  <td className="border-r border-academic-border p-0">
                    <input
                      disabled={isReadOnly}
                      type="text"
                      value={row.pubDate}
                      placeholder="MM-YYYY"
                      onChange={(e) => updateRow(row.id, 'pubDate', e.target.value)}
                      className="w-full bg-transparent p-2.5 text-[10px] text-center font-mono focus:outline-none focus:bg-academic-paper disabled:text-academic-slate"
                    />
                  </td>

                  <td className="border-r border-academic-border p-0">
                    <input
                      disabled={isReadOnly}
                      type="text"
                      value={row.volumeIssue}
                      placeholder="Vol 1, Is 2"
                      onChange={(e) => updateRow(row.id, 'volumeIssue', e.target.value)}
                      className="w-full bg-transparent p-2.5 text-[10px] text-center font-serif focus:outline-none focus:bg-academic-paper disabled:text-academic-slate"
                    />
                  </td>

                  <td className="border-r border-academic-border p-0 bg-academic-gold/5">
                    <select
                      disabled={isReadOnly}
                      value={row.mitAdtAffiliation}
                      onChange={(e) => updateRow(row.id, 'mitAdtAffiliation', e.target.value)}
                      className={cn("w-full h-full bg-transparent p-2.5 text-xs font-serif font-bold text-center appearance-none focus:outline-none disabled:cursor-default", row.mitAdtAffiliation === 'Yes' ? 'text-green-700' : 'text-red-500')}
                    >
                      <option value="Yes">Yes</option>
                      <option value="No">No</option>
                    </select>
                  </td>

                  <td className="border-r border-academic-border p-0 bg-academic-gold/5">
                    <select
                      disabled={isReadOnly}
                      value={row.predatoryCheck}
                      onChange={(e) => updateRow(row.id, 'predatoryCheck', e.target.value)}
                      className={cn("w-full h-full bg-transparent p-2.5 text-[10px] font-bold text-center appearance-none uppercase tracking-widest focus:outline-none disabled:cursor-default", row.predatoryCheck === 'Clean' ? 'text-green-700' : 'text-red-500')}
                    >
                      <option value="Clean">Clean</option>
                      <option value="Flag">Flag</option>
                    </select>
                  </td>

                  <td className="border-r border-academic-border text-center bg-[#0d47a1]/5 align-middle">
                     <span className={cn("font-mono text-sm font-black", rowMarks === 0 ? 'text-academic-slate/30' : 'text-[#0d47a1]')}>{rowMarks > 0 ? rowMarks : '-'}</span>
                  </td>

                  <td className="border-r border-academic-border p-0">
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
                      className="w-full h-full bg-transparent py-1.5 px-2 text-[10px] font-serif focus:outline-none absolute inset-0 border-transparent text-center disabled:text-academic-slate"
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
              Add Paper
            </button>
          )}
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

export default ResearchPapersGrid;
