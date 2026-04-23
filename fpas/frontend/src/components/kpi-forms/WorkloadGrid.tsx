import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Upload, ChevronLeft, CheckCircle2, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { BaseGridProps } from './types';

interface WorkloadRow {
  id: string;
  semester: string;
  courseName: string;
  lecturesAllotted: number;
  tutorialsAllotted: number;
  practicalsAllotted: number;
  lecturesConducted: number;
  tutorialsConducted: number;
  practicalsConducted: number;
  makeupClasses: number;
  remarks: string;
}

const WorkloadGrid: React.FC<BaseGridProps> = ({ 
  initialData, 
  onDataChange, 
  onAutoSave, 
  onClose, 
  onNext, 
  onPrevious,
  onEvidence,
  isReadOnly 
}) => {
  const [rows, setRows] = useState<WorkloadRow[]>(() => {
    const data = typeof initialData === 'string' ? JSON.parse(initialData || '{}') : initialData;
    if (data?.rows && Array.isArray(data.rows) && data.rows.length > 0) {
      return data.rows;
    }
    return [{
      id: Math.random().toString(36).substr(2, 9),
      semester: 'Sem 1',
      courseName: '',
      lecturesAllotted: 0,
      tutorialsAllotted: 0,
      practicalsAllotted: 0,
      lecturesConducted: 0,
      tutorialsConducted: 0,
      practicalsConducted: 0,
      makeupClasses: 0,
      remarks: ''
    }];
  });

  const [saving, setSaving] = useState(false);

  // Calculate totals
  const totalAllotted = rows.reduce((sum, row) => 
    sum + Number(row.lecturesAllotted || 0) + Number(row.tutorialsAllotted || 0) + Number(row.practicalsAllotted || 0), 0);
  
  const totalConducted = rows.reduce((sum, row) => 
    sum + Number(row.lecturesConducted || 0) + Number(row.tutorialsConducted || 0) + Number(row.practicalsConducted || 0) + Number(row.makeupClasses || 0), 0);

  const grandCompletionPct = totalAllotted > 0 
    ? Math.round((totalConducted / totalAllotted) * 1000) / 10 
    : 0;
  
  // Scoring logic
  const calculatedScore = grandCompletionPct >= 100 ? 15 : 
                         grandCompletionPct >= 90 ? 13 : 
                         grandCompletionPct >= 80 ? 11 : 
                         grandCompletionPct >= 70 ? 8 : 5;

  useEffect(() => {
    onDataChange({ rows, totalAllotted, totalConducted, grandCompletionPct, calculatedScore });
  }, [rows, totalAllotted, totalConducted, grandCompletionPct, calculatedScore]);

  const addRow = () => {
    if (isReadOnly) return;
    const lastRow = rows[rows.length - 1];
    setRows([...rows, {
      id: Math.random().toString(36).substr(2, 9),
      semester: lastRow?.semester || 'Sem 1',
      courseName: '',
      lecturesAllotted: 0,
      tutorialsAllotted: 0,
      practicalsAllotted: 0,
      lecturesConducted: 0,
      tutorialsConducted: 0,
      practicalsConducted: 0,
      makeupClasses: 0,
      remarks: ''
    }]);
  };

  const removeRow = (id: string) => {
    if (isReadOnly) return;
    if (rows.length > 1) {
      setRows(rows.filter(r => r.id !== id));
    }
  };

  const updateRow = (id: string, field: keyof WorkloadRow, value: any) => {
    if (isReadOnly) return;
    let finalValue = value;
    // Cap numeric fields at 50
    if (typeof value === 'number' && field !== 'courseName' && field !== 'remarks' && field !== 'semester') {
      finalValue = Math.min(50, Math.max(0, value));
    }
    setRows(rows.map(r => r.id === id ? { ...r, [field]: finalValue } : r));
  };

  const getRowCompletion = (row: WorkloadRow): number | null => {
    const allotted = Number(row.lecturesAllotted || 0) + Number(row.tutorialsAllotted || 0) + Number(row.practicalsAllotted || 0);
    const conducted = Number(row.lecturesConducted || 0) + Number(row.tutorialsConducted || 0) + Number(row.practicalsConducted || 0) + Number(row.makeupClasses || 0);
    if (allotted === 0) return null;
    return Math.round((conducted / allotted) * 1000) / 10;
  };

  const handleManualSave = async () => {
    if (onAutoSave && !isReadOnly) {
      setSaving(true);
      await onAutoSave({ rows, totalAllotted, totalConducted, grandCompletionPct, calculatedScore });
      setSaving(false);
    }
  };

  return (
    <div className="bg-academic-paper border border-academic-border shadow-2xl rounded-sm overflow-hidden animate-in fade-in zoom-in duration-300">
      {/* Editorial Header */}
      <div className="p-6 border-b border-academic-border bg-white flex justify-between items-center">
        <div className="flex items-center gap-4">
          <button 
            onClick={onClose}
            className="p-2 hover:bg-academic-paper border border-academic-border rounded-sm transition-all text-academic-slate hover:text-academic-dark"
          >
            <ChevronLeft size={20} />
          </button>
          <div>
            <h2 className="font-serif text-2xl font-bold text-academic-dark">KPI 1.1: Academic Registry</h2>
            <p className="text-[10px] text-academic-slate uppercase font-bold tracking-[0.2em] mt-0.5">Teaching Workload & Completion Form</p>
          </div>
        </div>

        <div className="flex items-center gap-4 font-serif">
          <div className="text-right mr-6">
            <p className="text-[10px] uppercase font-bold text-academic-slate leading-none mb-1">Current Weighted Score</p>
            <p className="text-3xl font-black text-academic-dark">
               {calculatedScore} <span className="text-sm font-normal text-academic-slate">/ 15</span>
            </p>
          </div>
          {!isReadOnly && (
            <button
              onClick={handleManualSave}
              disabled={saving}
              className="flex items-center gap-2 px-6 py-3 bg-academic-dark text-white rounded-sm text-xs font-bold uppercase tracking-widest hover:bg-academic-slate transition-all shadow-lg active:scale-95 disabled:opacity-50"
            >
              {saving ? <div className="w-4 h-4 border-2 border-white/30 border-t-white animate-spin rounded-full" /> : <CheckCircle2 size={14} />}
              {saving ? 'Recording...' : 'Commit Draft'}
            </button>
          )}
          {isReadOnly && (
            <div className="px-6 py-3 bg-academic-paper border border-academic-border text-academic-slate rounded-sm text-xs font-bold uppercase tracking-widest">
              Read Only Mode
            </div>
          )}
        </div>
      </div>

      {/* Regulatory Context Banners */}
      <div className="bg-academic-paper border-b border-academic-border">
        <div className="grid grid-cols-1 md:grid-cols-2 text-[9px] font-bold tracking-widest uppercase">
          <div className="bg-academic-dark text-academic-paper px-6 py-2 flex items-center gap-4">
             <span className="opacity-60">Scoring Matrix</span>
             <span className="font-serif normal-case font-medium tracking-normal">100%=15 | 90-99%=13 | 80-89%=11 | 70-79%=8 | &lt;70%=5</span>
          </div>
          <div className="bg-academic-paper border-l border-academic-border text-academic-dark px-6 py-2 flex items-center gap-4 justify-end">
             <span className="font-serif normal-case font-medium tracking-normal">AICTE Norms: Prof=14 hrs/wk, AssocProf=14 hrs/wk, AsstProf=16 hrs/wk</span>
             <span className="opacity-60 text-academic-gold">Faculty Standards</span>
          </div>
        </div>
      </div>

      <div className="overflow-x-auto academic-grid">
        <table className="w-full text-left border-collapse">
          <thead>
            {/* Header Level 1 - Groupings */}
            <tr className="bg-white/90 backdrop-blur-sm border-b border-academic-border shadow-sm">
              <th rowSpan={2} className="border-r border-academic-border px-3 py-3 w-12 text-center text-[9px] font-bold text-academic-slate uppercase bg-academic-paper/30">Ref.</th>
              <th rowSpan={2} className="border-r border-academic-border px-3 py-3 w-28 text-academic-dark font-serif font-bold italic text-xs">Semester</th>
              <th rowSpan={2} className="border-r border-academic-border px-4 py-3 w-auto text-academic-dark font-bold text-sm" style={{ fontFamily: "'Times New Roman', Times, serif" }}>Course Title / Nomenclature</th>
              <th colSpan={3} className="border-r border-academic-border px-2 py-3 text-center text-[9px] font-bold uppercase tracking-[0.2em] text-academic-slate bg-academic-paper/50">Weekly Allotment</th>
              <th colSpan={3} className="border-r border-academic-border px-2 py-3 text-center text-[9px] font-bold uppercase tracking-[0.2em] text-academic-gold bg-academic-dark/5">Conducted Records</th>
              <th rowSpan={2} className="border-r border-academic-border px-2 py-4 w-24 text-center text-[9px] font-bold uppercase tracking-[0.2em] text-academic-slate">Makeup</th>
              <th rowSpan={2} className="border-r border-academic-border px-6 py-4 w-32 text-center text-academic-dark font-serif font-bold italic bg-academic-paper/30">Comp %</th>
              <th rowSpan={2} className="px-6 py-4 min-w-[200px] text-academic-dark font-serif font-bold italic">Faculty Remarks</th>
              {!isReadOnly && <th rowSpan={2} className="px-2 py-4 w-16"></th>}
            </tr>
            {/* Header Level 2 - Subcategories */}
            <tr className="bg-academic-paper text-academic-slate text-[9px] font-bold uppercase tracking-[0.1em] border-b border-academic-border">
              <th className="border-r border-academic-border p-2 text-center min-w-[60px]">Lec</th>
              <th className="border-r border-academic-border p-2 text-center min-w-[60px]">Tut</th>
              <th className="border-r border-academic-border p-2 text-center min-w-[60px]">Prac</th>
              <th className="border-r border-academic-border p-2 text-center min-w-[60px]">Lec</th>
              <th className="border-r border-academic-border p-2 text-center min-w-[60px]">Tut</th>
              <th className="border-r border-academic-border p-2 text-center min-w-[60px]">Prac</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-academic-border bg-white/40">
            {rows.map((row, index) => (
              <tr key={row.id} className="group hover:bg-white transition-all duration-200">
                <td className="border-r border-academic-border text-center text-[10px] font-mono font-bold text-academic-slate/60 bg-academic-paper/10">{index + 1}</td>
                
                <td className="border-r border-academic-border p-0">
                  <select
                    disabled={isReadOnly}
                    value={row.semester}
                    onChange={(e) => updateRow(row.id, 'semester', e.target.value)}
                    className="w-full bg-transparent p-2.5 text-xs font-serif font-bold focus:outline-none focus:bg-academic-paper appearance-none text-center cursor-pointer disabled:cursor-default"
                  >
                    <option>Sem 1</option>
                    <option>Sem 2</option>
                    <option>Summer</option>
                    <option>Annual</option>
                  </select>
                </td>

                <td className="border-r border-academic-border p-0 align-top">
                  <textarea
                    disabled={isReadOnly}
                    rows={1}
                    value={row.courseName}
                    placeholder="Enter Course Nomenclature"
                    onChange={(e) => updateRow(row.id, 'courseName', e.target.value)}
                    className="w-full bg-transparent py-2.5 px-4 text-sm font-medium text-academic-dark placeholder:text-academic-slate/30 focus:outline-none focus:bg-academic-paper resize-none overflow-hidden disabled:text-academic-slate"
                    style={{ 
                      fontFamily: "'Times New Roman', Times, serif"
                    }}
                    onInput={(e) => {
                      const target = e.target as HTMLTextAreaElement;
                      target.style.height = '36px'; // Fixed baseline for single line
                      target.style.height = (target.scrollHeight) + 'px';
                    }}
                    ref={(el) => {
                      if (el) {
                        el.style.height = '36px';
                        el.style.height = el.scrollHeight + 'px';
                      }
                    }}
                  />
                </td>

                <td className="border-r border-academic-border p-0">
                  <input 
                    type="number" 
                    disabled={isReadOnly}
                    min="0" 
                    max="50" 
                    placeholder="0"
                    value={row.lecturesAllotted === 0 ? '' : row.lecturesAllotted} 
                    onChange={(e) => updateRow(row.id, 'lecturesAllotted', e.target.value === '' ? 0 : parseInt(e.target.value) || 0)} 
                    onFocus={(e) => e.target.select()} 
                    className="w-full bg-transparent p-1 text-center text-xs font-bold focus:outline-none focus:bg-academic-paper [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none disabled:text-academic-slate" 
                  />
                </td>
                <td className="border-r border-academic-border p-0">
                  <input 
                    type="number" 
                    disabled={isReadOnly}
                    min="0" 
                    max="50" 
                    placeholder="0"
                    value={row.tutorialsAllotted === 0 ? '' : row.tutorialsAllotted} 
                    onChange={(e) => updateRow(row.id, 'tutorialsAllotted', e.target.value === '' ? 0 : parseInt(e.target.value) || 0)} 
                    onFocus={(e) => e.target.select()} 
                    className="w-full bg-transparent p-1 text-center text-xs font-bold focus:outline-none focus:bg-academic-paper [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none disabled:text-academic-slate" 
                  />
                </td>
                <td className="border-r border-academic-border p-0">
                  <input 
                    type="number" 
                    disabled={isReadOnly}
                    min="0" 
                    max="50" 
                    placeholder="0"
                    value={row.practicalsAllotted === 0 ? '' : row.practicalsAllotted} 
                    onChange={(e) => updateRow(row.id, 'practicalsAllotted', e.target.value === '' ? 0 : parseInt(e.target.value) || 0)} 
                    onFocus={(e) => e.target.select()} 
                    className="w-full bg-transparent p-1 text-center text-xs font-bold focus:outline-none focus:bg-academic-paper [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none disabled:text-academic-slate" 
                  />
                </td>

                <td className="border-r border-academic-border p-0 bg-academic-gold/5">
                  <input 
                    type="number" 
                    disabled={isReadOnly}
                    min="0" 
                    max="50" 
                    placeholder="0"
                    value={row.lecturesConducted === 0 ? '' : row.lecturesConducted} 
                    onChange={(e) => updateRow(row.id, 'lecturesConducted', e.target.value === '' ? 0 : parseInt(e.target.value) || 0)} 
                    onFocus={(e) => e.target.select()} 
                    className="w-full bg-transparent p-1 text-center text-xs font-bold focus:outline-none focus:bg-academic-paper text-academic-gold [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none disabled:opacity-50" 
                  />
                </td>
                <td className="border-r border-academic-border p-0 bg-academic-gold/5">
                  <input 
                    type="number" 
                    disabled={isReadOnly}
                    min="0" 
                    max="50" 
                    placeholder="0"
                    value={row.tutorialsConducted === 0 ? '' : row.tutorialsConducted} 
                    onChange={(e) => updateRow(row.id, 'tutorialsConducted', e.target.value === '' ? 0 : parseInt(e.target.value) || 0)} 
                    onFocus={(e) => e.target.select()} 
                    className="w-full bg-transparent p-1 text-center text-xs font-bold focus:outline-none focus:bg-academic-paper text-academic-gold [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none disabled:opacity-50" 
                  />
                </td>
                <td className="border-r border-academic-border p-0 bg-academic-gold/5">
                  <input 
                    type="number" 
                    disabled={isReadOnly}
                    min="0" 
                    max="50" 
                    placeholder="0"
                    value={row.practicalsConducted === 0 ? '' : row.practicalsConducted} 
                    onChange={(e) => updateRow(row.id, 'practicalsConducted', e.target.value === '' ? 0 : parseInt(e.target.value) || 0)} 
                    onFocus={(e) => e.target.select()} 
                    className="w-full bg-transparent p-2.5 text-center text-xs font-bold focus:outline-none focus:bg-academic-paper text-academic-gold [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none disabled:opacity-50" 
                  />
                </td>

                <td className="border-r border-academic-border p-0 italic underline decoration-academic-gold/30">
                  <input 
                    type="number" 
                    disabled={isReadOnly}
                    min="0" 
                    max="50" 
                    placeholder="0"
                    value={row.makeupClasses === 0 ? '' : row.makeupClasses} 
                    onChange={(e) => updateRow(row.id, 'makeupClasses', e.target.value === '' ? 0 : parseInt(e.target.value) || 0)} 
                    onFocus={(e) => e.target.select()} 
                    className="w-full bg-transparent p-2.5 text-center text-xs font-medium focus:outline-none focus:bg-academic-paper [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none disabled:text-academic-slate" 
                  />
                </td>

                <td className="border-r border-academic-border text-center bg-academic-paper/40">
                  <span className={cn(
                    "font-mono text-xs font-black",
                    getRowCompletion(row) === null ? "text-transparent" :
                    getRowCompletion(row)! >= 100 ? "text-emerald-700" : "text-academic-dark"
                  )}>
                    {getRowCompletion(row) === null ? '' : `${getRowCompletion(row)!.toFixed(1)}%`}
                  </span>
                </td>

                <td className="border-r border-academic-border p-0">
                  <input
                    type="text"
                    disabled={isReadOnly}
                    value={row.remarks}
                    placeholder="Remarks..."
                    onChange={(e) => updateRow(row.id, 'remarks', e.target.value)}
                    className="w-full bg-transparent p-2.5 text-[10px] font-serif focus:outline-none disabled:text-academic-slate"
                  />
                </td>

                {!isReadOnly && (
                  <td className="text-center">
                    <button onClick={() => removeRow(row.id)} className="text-academic-slate/30 hover:text-red-500 transition-colors p-1"><Trash2 size={10} /></button>
                  </td>
                )}
              </tr>
            ))}

            {/* GRAND TOTAL footer */}
            <tr className="bg-academic-dark text-academic-paper font-serif font-bold text-xs">
              <td colSpan={3} className="px-6 py-3 text-right uppercase tracking-[0.3em] text-[9px] opacity-70">Registry Aggregate</td>
              <td colSpan={3} className="text-center border-x border-white/5 opacity-80">{totalAllotted}</td>
              <td colSpan={4} className="text-center border-x border-white/5 text-academic-gold">{totalConducted}</td>
              <td className="text-center bg-white text-academic-dark text-sm font-black italic">
                {grandCompletionPct.toFixed(1)}%
              </td>
              <td colSpan={!isReadOnly ? 2 : 1} className="bg-academic-dark/95"></td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Control Footer */}
      <div className="p-4 bg-academic-paper border-t border-academic-border flex justify-between items-center bg-academic-paper/50">
        <div className="flex items-center gap-6">
          {!isReadOnly && (
            <button
              onClick={addRow}
              className="group flex items-center gap-2 px-6 py-2 bg-white text-academic-dark border border-academic-border shadow-sm font-serif font-bold text-xs hover:bg-academic-dark hover:text-white transition-all active:scale-95"
            >
              <Plus size={14} className="group-hover:rotate-90 transition-transform duration-300" />
              Add Entry
            </button>
          )}
          
          <div className="flex items-center gap-4 border-l border-academic-border pl-6 py-1">
            <div className="flex flex-col">
              <p className="text-[8px] uppercase font-bold text-academic-slate tracking-widest leading-none mb-1">NAAC Benchmark</p>
              <p className="text-[10px] font-serif italic text-academic-dark">Criterion 2.4.1</p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button 
            onClick={onEvidence}
            className="flex items-center gap-2 px-4 py-2 bg-academic-dark/5 text-academic-dark border border-academic-border rounded-sm text-[10px] font-bold uppercase tracking-widest hover:bg-academic-dark hover:text-white transition-all"
          >
            <Upload size={12} />
            Evidence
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

export default WorkloadGrid;
