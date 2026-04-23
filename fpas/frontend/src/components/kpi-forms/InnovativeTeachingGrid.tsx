import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Upload, ChevronLeft, CheckCircle2, ChevronRight } from 'lucide-react';

import { BaseGridProps } from './types';

interface InnovativeMethodRow {
  id: string;
  methodName: string;
  methodType: string;
  courses: string;
  semester: string;
  sessions: number;
  studentsBenefited: number;
  proofDescription: string;
}

const METHOD_TYPES = [
  'Flipped Classroom',
  'PBL (Project-Based)',
  'Case Study',
  'ICT Tools (LMS/VR/AR)',
  'Gamification',
  'Collaborative Learning',
  'Experiential Learning',
  'Blended/Hybrid',
  'Simulation'
];

const InnovativeTeachingGrid: React.FC<BaseGridProps> = ({ 
  initialData, 
  onDataChange, 
  onAutoSave, 
  onClose, 
  onNext,
  onPrevious,
  onEvidence,
  isReadOnly 
}) => {
  const [rows, setRows] = useState<InnovativeMethodRow[]>(() => {
    const data = typeof initialData === 'string' ? JSON.parse(initialData || '{}') : initialData;
    if (data?.rows && Array.isArray(data.rows) && data.rows.length > 0) {
      return data.rows;
    }
    return [{
      id: Math.random().toString(36).substr(2, 9),
      methodName: '',
      methodType: METHOD_TYPES[0],
      courses: '',
      semester: 'Sem 1',
      sessions: 0,
      studentsBenefited: 0,
      proofDescription: ''
    }];
  });

  const [saving, setSaving] = useState(false);

  // Scoring Logic: 3 marks per UNIQUE method type, capped at 15
  const uniqueTypes = new Set(rows.filter(r => r.methodName.trim() !== '').map(r => r.methodType));
  const calculatedScore = Math.min(15, uniqueTypes.size * 3);

  useEffect(() => {
    onDataChange({ rows, calculatedScore, uniqueTypesCount: uniqueTypes.size });
  }, [rows, calculatedScore, uniqueTypes.size]);

  const addRow = () => {
    if (isReadOnly) return;
    setRows([...rows, {
      id: Math.random().toString(36).substr(2, 9),
      methodName: '',
      methodType: METHOD_TYPES[0],
      courses: '',
      semester: 'Sem 1',
      sessions: 0,
      studentsBenefited: 0,
      proofDescription: ''
    }]);
  };

  const removeRow = (id: string) => {
    if (isReadOnly) return;
    if (rows.length > 1) {
      setRows(rows.filter(r => r.id !== id));
    }
  };

  const updateRow = (id: string, field: keyof InnovativeMethodRow, value: any) => {
    if (isReadOnly) return;
    let finalValue = value;
    if (typeof value === 'number') {
      finalValue = Math.min(500, Math.max(0, value)); // Sessions/Students can be higher than 50
    }
    setRows(rows.map(r => r.id === id ? { ...r, [field]: finalValue } : r));
  };

  const handleManualSave = async () => {
    if (onAutoSave && !isReadOnly) {
      setSaving(true);
      await onAutoSave({ rows, calculatedScore });
      setSaving(false);
    }
  };

  return (
    <div className="bg-academic-paper border border-academic-border shadow-2xl rounded-sm overflow-hidden animate-in fade-in zoom-in duration-300">
      {/* Editorial Header */}
      <div className="p-3 border-b border-academic-border bg-white flex justify-between items-center">
        <div className="flex items-center gap-3">
          <button 
            onClick={onClose}
            className="p-1 px-2 hover:bg-academic-paper border border-academic-border rounded-sm transition-all text-academic-slate hover:text-academic-dark"
          >
            <ChevronLeft size={16} />
          </button>
          <div>
            <h2 className="font-serif text-lg font-bold text-academic-dark">KPI 1.2: Innovative Pedagogy Registry</h2>
            <p className="text-[9px] text-academic-slate uppercase font-bold tracking-[0.2em] mt-0.5">Teaching-Learning Process & Methodologies</p>
          </div>
        </div>

        <div className="flex items-center gap-4 font-serif">
          <div className="text-right mr-4">
            <p className="text-[8px] uppercase font-bold text-academic-slate leading-none">Marks Validated</p>
            <p className="text-xl font-black text-academic-dark">
               {calculatedScore} <span className="text-[10px] font-normal text-academic-slate">/ 15</span>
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

      {/* Regulatory Context Banners */}
      <div className="bg-academic-paper border-b border-academic-border">
        <div className="grid grid-cols-1 md:grid-cols-2 text-[9px] font-bold tracking-widest uppercase">
          <div className="bg-academic-dark text-academic-paper px-6 py-2 flex items-center gap-4">
             <span className="opacity-60">Scoring Matrix</span>
             <span className="font-serif normal-case font-medium tracking-normal">3 Marks per Unique Type (Max 5 Types = 15 Marks)</span>
          </div>
          <div className="bg-academic-paper border-l border-academic-border text-academic-dark px-6 py-2 flex items-center gap-4 justify-end">
             <span className="font-serif normal-case font-medium tracking-normal">Eligible: PBL, Flipped, Case Study, ICT Tools, Gamification, Simulation</span>
             <span className="opacity-60 text-academic-gold">Appraisal Standards</span>
          </div>
        </div>
      </div>

      <div className="overflow-x-auto academic-grid">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-white/90 backdrop-blur-sm border-b border-academic-border shadow-sm">
              <th className="px-2 py-3 w-10 text-center text-[9px] font-bold text-academic-slate uppercase bg-academic-paper/30">Sr.</th>
              <th className="px-4 py-3 w-1/3 text-academic-dark font-bold text-sm" style={{ fontFamily: "'Times New Roman', Times, serif" }}>Method Name</th>
              <th className="px-3 py-3 w-40 text-academic-dark font-serif font-bold italic text-xs">Method Type</th>
              <th className="px-3 py-3 w-32 text-academic-dark font-serif font-bold text-xs">Course(s)</th>
              <th className="px-2 py-3 w-20 text-academic-dark font-serif font-bold text-center text-[10px]">Sem</th>
              <th className="px-2 py-3 w-16 text-center text-[8px] font-bold uppercase tracking-[0.1em] text-academic-slate">Sessions</th>
              <th className="px-2 py-3 w-16 text-center text-[8px] font-bold uppercase tracking-[0.1em] text-academic-slate">Students Benefited</th>
              <th className="px-2 py-3 w-16 text-center text-[8px] font-bold uppercase tracking-[0.1em] text-academic-gold bg-academic-dark/5">Marks</th>
              <th className="px-4 py-3 w-64 text-academic-dark font-serif font-bold italic text-center text-xs">Proof / LMS Description</th>
              {!isReadOnly && <th className="px-1 py-3 w-10"></th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-academic-border bg-white/40">
            {rows.map((row, index) => (
              <tr key={row.id} className="group hover:bg-white transition-all duration-200">
                <td className="border-r border-academic-border text-center text-[10px] font-mono font-bold text-academic-slate/60 bg-academic-paper/10">{index + 1}</td>
                
                <td className="border-r border-academic-border p-0 align-top">
                  <textarea
                    disabled={isReadOnly}
                    rows={1}
                    value={row.methodName}
                    placeholder="e.g. VR Prep"
                    onChange={(e) => updateRow(row.id, 'methodName', e.target.value)}
                    className="w-full bg-transparent py-2.5 px-4 text-sm font-medium text-academic-dark placeholder:text-academic-slate/30 focus:outline-none focus:bg-academic-paper resize-none overflow-hidden disabled:text-academic-slate"
                    style={{ 
                      fontFamily: "'Times New Roman', Times, serif"
                    }}
                    onInput={(e) => {
                      const target = e.target as HTMLTextAreaElement;
                      target.style.height = '36px';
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
                  <select
                    disabled={isReadOnly}
                    value={row.methodType}
                    onChange={(e) => updateRow(row.id, 'methodType', e.target.value)}
                    className="w-full bg-transparent p-2.5 text-xs font-serif font-bold focus:outline-none focus:bg-academic-paper appearance-none cursor-pointer text-academic-dark disabled:cursor-default"
                  >
                    {METHOD_TYPES.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </td>

                <td className="border-r border-academic-border p-0">
                  <input
                    type="text"
                    disabled={isReadOnly}
                    value={row.courses}
                    placeholder="Codes"
                    onChange={(e) => updateRow(row.id, 'courses', e.target.value)}
                    className="w-full bg-transparent p-2.5 text-[10px] font-mono focus:outline-none focus:bg-academic-paper disabled:text-academic-slate"
                  />
                </td>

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
                  </select>
                </td>

                <td className="border-r border-academic-border p-0 leading-none">
                  <input 
                    type="number" 
                    disabled={isReadOnly}
                    min="0" 
                    max="500" 
                    placeholder="0"
                    value={row.sessions === 0 ? '' : row.sessions} 
                    onChange={(e) => updateRow(row.id, 'sessions', e.target.value === '' ? 0 : parseInt(e.target.value) || 0)} 
                    onFocus={(e) => e.target.select()} 
                    className="w-full bg-transparent p-2.5 text-center text-xs font-bold focus:outline-none focus:bg-academic-paper [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none disabled:text-academic-slate" 
                  />
                </td>

                <td className="border-r border-academic-border p-0 leading-none">
                  <input 
                    type="number" 
                    disabled={isReadOnly}
                    min="0" 
                    max="1000" 
                    placeholder="0"
                    value={row.studentsBenefited === 0 ? '' : row.studentsBenefited} 
                    onChange={(e) => updateRow(row.id, 'studentsBenefited', e.target.value === '' ? 0 : parseInt(e.target.value) || 0)} 
                    onFocus={(e) => e.target.select()} 
                    className="w-full bg-transparent p-2.5 text-center text-xs font-bold focus:outline-none focus:bg-academic-paper [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none disabled:text-academic-slate" 
                  />
                </td>

                <td className="border-r border-academic-border text-center bg-academic-dark/5">
                  <span className="font-mono text-[10px] font-black text-academic-gold">
                    {rows.findIndex(r => r.methodType === row.methodType && r.methodName.trim() !== '') === index ? 3 : 0}
                  </span>
                </td>

                <td className="border-r border-academic-border p-0">
                  <input
                    type="text"
                    disabled={isReadOnly}
                    value={row.proofDescription}
                    placeholder="Evidence link..."
                    onChange={(e) => updateRow(row.id, 'proofDescription', e.target.value)}
                    className="w-full bg-transparent p-2.5 text-[9px] font-serif focus:outline-none disabled:text-academic-slate"
                  />
                </td>

                {!isReadOnly && (
                  <td className="text-center">
                    <button onClick={() => removeRow(row.id)} className="text-academic-slate/30 hover:text-red-500 transition-colors p-1"><Trash2 size={10} /></button>
                  </td>
                )}
              </tr>
            ))}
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
              <p className="text-[8px] uppercase font-bold text-academic-slate tracking-widest leading-none mb-1">Appraisal Metrics</p>
              <p className="text-[10px] font-serif italic text-academic-dark">Academic Standard</p>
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

export default InnovativeTeachingGrid;
