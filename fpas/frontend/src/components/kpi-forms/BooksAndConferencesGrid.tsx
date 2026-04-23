import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Upload, ChevronLeft, CheckCircle2, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { BaseGridProps } from './types';

// ── Types ─────────────────────────────────────────────────────────────────────
interface BooksConferencesRow {
  id: string;
  title: string;
  publicationType: 'Book (Sole/1st Author)' | 'Book Chapter' | 'Edited Volume' | 'Funded Conf Paper' | '';
  publisher: string;
  isbn: string;
  authorRole: string;
  year: string;
  indexed: string;
  pagesChapter: string;
  conferenceName: string;
  fundingSource: string;
  proofUploaded: 'Yes' | 'No';
  remarks: string;
}

// ── Constants ─────────────────────────────────────────────────────────────────
const PUBLICATION_TYPES = ['Book (Sole/1st Author)', 'Book Chapter', 'Edited Volume', 'Funded Conf Paper', ''];
const INDEXING_OPTIONS = ['Scopus', 'WoS', 'DBLP', 'Multiple', 'No'];

// ── Component ─────────────────────────────────────────────────────────────────
const BooksAndConferencesGrid: React.FC<BaseGridProps> = ({
  initialData,
  onDataChange,
  onAutoSave,
  onClose,
  onNext,
  onPrevious,
  onEvidence,
  isReadOnly
}) => {
  const [rows, setRows] = useState<BooksConferencesRow[]>(() => {
    const data = typeof initialData === 'string' ? JSON.parse(initialData || '{}') : initialData;
    if (data?.rows && Array.isArray(data.rows) && data.rows.length > 0) {
      return data.rows;
    }
    return [{
      id: Math.random().toString(36).substr(2, 9),
      title: '',
      publicationType: '',
      publisher: '',
      isbn: '',
      authorRole: '',
      year: '',
      indexed: 'No',
      pagesChapter: '',
      conferenceName: '',
      fundingSource: '',
      proofUploaded: 'No',
      remarks: ''
    }];
  });

  const [saving, setSaving] = useState(false);

  // Scoring Logic based on Excel Formula
  const calculateRowMarks = (row: BooksConferencesRow): number => {
    if (row.title.trim() === '') return 0;
    
    switch (row.publicationType) {
      case 'Book (Sole/1st Author)':
        return 25;
      case 'Book Chapter':
      case 'Edited Volume':
        return 15;
      case 'Funded Conf Paper':
        return 20;
      default:
        return 0;
    }
  };

  const scores = rows.map(calculateRowMarks);
  const totalMarks = scores.reduce((sum, s) => sum + s, 0);
  const calculatedScore = Math.min(50, totalMarks); // CAPPED at 50

  useEffect(() => {
    onDataChange({ rows, calculatedScore, totalItems: rows.filter(r => r.title.trim() !== '').length });
  }, [rows, calculatedScore]);

  const addRow = () => {
    if (isReadOnly) return;
    setRows([...rows, {
      id: Math.random().toString(36).substr(2, 9),
      title: '',
      publicationType: '',
      publisher: '',
      isbn: '',
      authorRole: '',
      year: '',
      indexed: 'No',
      pagesChapter: '',
      conferenceName: '',
      fundingSource: '',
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

  const updateRow = (id: string, field: keyof BooksConferencesRow, value: any) => {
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
            <h2 className="font-serif text-lg font-bold text-academic-dark uppercase tracking-wide">KPI 2.2: Books / Chapters / Conferences</h2>
            <p className="text-[9px] text-academic-slate uppercase font-bold tracking-[0.2em] mt-0.5">Research Publications | Max 50 Marks</p>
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
          <span>NAAC: 3.4.5 (Books & Chapters per teacher) | 3.4.4 (Research papers in UGC CARE for conf papers)</span>
          <span>Book = 25 | Chapter/Edited Vol = 15 | Funded Conf = 20</span>
        </div>
        <div className="flex justify-between items-center text-academic-paper">
          <span className="text-emerald-400 font-bold">Vanity/self-published = 0 | Proof: Cover page + ISBN + Publisher cert + Indexing</span>
          <span>Sum CAPPED at 50 Marks</span>
        </div>
      </div>

      <div className="overflow-x-auto academic-grid">
        <table className="w-full text-left border-collapse table-fixed min-w-[1600px]">
          <thead>
            <tr className="bg-academic-paper/50 backdrop-blur-sm border-b border-academic-border shadow-sm">
              <th className="px-1 py-3 w-8 text-center text-[9px] font-bold text-academic-slate uppercase border-r border-academic-border">Sr.</th>
              <th className="px-3 py-3 w-48 text-academic-dark font-bold text-xs font-serif text-center border-r border-academic-border">Title</th>
              <th className="px-2 py-3 w-32 text-[9px] font-bold text-academic-slate border-r border-academic-border text-center">Type<br/>(Book/Chapter/...)</th>
              <th className="px-2 py-3 w-32 text-[9px] font-bold text-academic-slate border-r border-academic-border text-center">Publisher</th>
              <th className="px-2 py-3 w-28 text-[9px] font-bold text-academic-slate border-r border-academic-border text-center">ISBN / ISSN</th>
              <th className="px-2 py-3 w-24 text-[9px] font-bold text-academic-slate border-r border-academic-border text-center">Author/<br/>Editor Role</th>
              <th className="px-2 py-3 w-16 text-[9px] font-bold text-academic-slate border-r border-academic-border text-center">Year</th>
              <th className="px-2 py-3 w-24 text-[9px] font-bold text-academic-slate border-r border-academic-border text-center">Indexed?<br/>(Scopus/WoS)</th>
              <th className="px-2 py-3 w-20 text-[9px] font-bold text-academic-slate border-r border-academic-border text-center">Pages /<br/>Chapter No.</th>
              <th className="px-2 py-3 w-32 text-[9px] font-bold text-academic-slate border-r border-academic-border text-center">Conference Name<br/>(if conf paper)</th>
              <th className="px-2 py-3 w-28 text-[9px] font-bold text-academic-slate border-r border-academic-border text-center">Funding Source<br/>(if conf paper)</th>
              <th className="px-2 py-3 w-16 text-[10px] font-bold text-white uppercase border-r border-white/20 bg-[#0d47a1] text-center leading-tight">Marks<br/>(Auto)</th>
              <th className="px-2 py-3 w-20 text-academic-slate text-[9px] font-bold text-center border-r border-academic-border leading-tight">Proof<br/>Uploaded</th>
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
                      value={row.title}
                      placeholder="Publication Title"
                      onChange={(e) => updateRow(row.id, 'title', e.target.value)}
                      className="w-full h-full bg-transparent py-2.5 px-3 text-xs font-bold text-academic-dark placeholder:text-academic-slate/30 focus:outline-none focus:bg-academic-paper resize-none absolute inset-0 line-clamp-3 disabled:text-academic-slate"
                      style={{ fontFamily: "'Times New Roman', Times, serif" }}
                    />
                  </td>

                  <td className="border-r border-academic-border p-0">
                    <select
                      disabled={isReadOnly}
                      value={row.publicationType}
                      onChange={(e) => updateRow(row.id, 'publicationType', e.target.value)}
                      className="w-full h-full bg-transparent p-2 text-[10px] font-serif font-bold focus:outline-none focus:bg-academic-paper appearance-none text-center disabled:cursor-default"
                    >
                      {PUBLICATION_TYPES.map(opt => <option key={opt} value={opt}>{opt || 'Select...'}</option>)}
                    </select>
                  </td>

                  <td className="border-r border-academic-border p-0 align-top relative text-center">
                    <textarea
                      disabled={isReadOnly}
                      rows={1}
                      value={row.publisher}
                      placeholder="..."
                      onChange={(e) => updateRow(row.id, 'publisher', e.target.value)}
                      className="w-full h-full bg-transparent py-2.5 px-3 text-xs text-academic-dark placeholder:text-academic-slate/30 focus:outline-none focus:bg-academic-paper resize-none absolute inset-0 text-center disabled:text-academic-slate"
                      style={{ fontFamily: "'Times New Roman', Times, serif" }}
                    />
                  </td>

                  <td className="border-r border-academic-border p-0">
                    <input
                      disabled={isReadOnly}
                      type="text"
                      value={row.isbn}
                      placeholder="ISBN..."
                      onChange={(e) => updateRow(row.id, 'isbn', e.target.value)}
                      className="w-full bg-transparent p-2.5 text-[10px] text-center font-mono focus:outline-none focus:bg-academic-paper disabled:text-academic-slate"
                    />
                  </td>

                  <td className="border-r border-academic-border p-0">
                    <input
                      disabled={isReadOnly}
                      type="text"
                      value={row.authorRole}
                      placeholder="e.g. 1st Author"
                      onChange={(e) => updateRow(row.id, 'authorRole', e.target.value)}
                      className="w-full bg-transparent p-2.5 text-[10px] text-center font-mono focus:outline-none focus:bg-academic-paper disabled:text-academic-slate"
                    />
                  </td>

                  <td className="border-r border-academic-border p-0">
                    <input
                      disabled={isReadOnly}
                      type="text"
                      value={row.year}
                      placeholder="YYYY"
                      onChange={(e) => updateRow(row.id, 'year', e.target.value)}
                      className="w-full bg-transparent p-2.5 text-[10px] text-center font-mono focus:outline-none focus:bg-academic-paper disabled:text-academic-slate"
                    />
                  </td>

                  <td className="border-r border-academic-border p-0">
                    <select
                      disabled={isReadOnly}
                      value={row.indexed}
                      onChange={(e) => updateRow(row.id, 'indexed', e.target.value)}
                      className="w-full bg-transparent p-2 text-[10px] font-serif font-bold focus:outline-none focus:bg-academic-paper appearance-none text-center disabled:cursor-default"
                    >
                      {INDEXING_OPTIONS.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                    </select>
                  </td>

                  <td className="border-r border-academic-border p-0">
                    <input
                      disabled={isReadOnly}
                      type="text"
                      value={row.pagesChapter}
                      placeholder="pp. / No."
                      onChange={(e) => updateRow(row.id, 'pagesChapter', e.target.value)}
                      className="w-full bg-transparent p-2.5 text-[10px] text-center font-mono focus:outline-none focus:bg-academic-paper disabled:text-academic-slate"
                    />
                  </td>

                  <td className="border-r border-academic-border p-0 align-top relative text-center">
                    <textarea
                      disabled={isReadOnly}
                      rows={2}
                      value={row.conferenceName}
                      placeholder="Conf Name"
                      onChange={(e) => updateRow(row.id, 'conferenceName', e.target.value)}
                      className="w-full h-full bg-transparent py-2.5 px-3 text-[10px] text-center font-serif placeholder:text-academic-slate/30 focus:outline-none focus:bg-academic-paper resize-none absolute inset-0 disabled:text-academic-slate"
                    />
                  </td>

                  <td className="border-r border-academic-border p-0 align-top relative text-center">
                    <textarea
                      disabled={isReadOnly}
                      rows={2}
                      value={row.fundingSource}
                      placeholder="Funding"
                      onChange={(e) => updateRow(row.id, 'fundingSource', e.target.value)}
                      className="w-full h-full bg-transparent py-2.5 px-3 text-[10px] text-center font-serif placeholder:text-academic-slate/30 focus:outline-none focus:bg-academic-paper resize-none absolute inset-0 disabled:text-academic-slate"
                    />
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
              Add Publication
            </button>
          )}

          <div className="px-4 py-1.5 bg-[#0d47a1] text-white rounded-full text-[9px] font-black uppercase tracking-[0.2em] shadow-lg">
            Impact: Scholarly Authorship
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

export default BooksAndConferencesGrid;
