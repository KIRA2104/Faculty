import React, { useState } from 'react';
import { CheckCircle2, ShieldCheck, UserCheck, Info } from 'lucide-react';
import { cn } from '@/lib/utils';
import { BaseGridProps } from './types';

const TRAITS = [
  "Flexibility",
  "Responsiveness",
  "Innovation",
  "Initiative & Risk-Taking",
  "Interpersonal Skills",
  "Collaboration",
  "Leadership",
  "Feedback Seeking",
  "Self-Improvement"
];

interface RatingData {
  hodRatings: number[];
  deanRatings: number[];
  hodScore?: number;
  deanScore?: number;
  selfScore?: number;
}

const ProfessionalQualitiesGrid: React.FC<BaseGridProps<RatingData>> = ({ 
  initialData, 
  onDataChange, 
  onAutoSave, 
  onClose, 
  isReadOnly 
}) => {
  const [ratings, setRatings] = useState<RatingData>(() => {
    try {
      const parsed = typeof initialData === 'string' 
        ? JSON.parse(initialData || '{}') 
        : (initialData || {});
      return {
        hodRatings:  parsed?.hodRatings  || Array(9).fill(0),
        deanRatings: parsed?.deanRatings || Array(9).fill(0)
      };
    } catch (e) {
      console.error("Failed to parse rating data", e);
      return { 
        hodRatings: Array(9).fill(0), 
        deanRatings: Array(9).fill(0) 
      };
    }
  });

  const [saving, setSaving] = useState(false);

  const hodTotal = ratings.hodRatings.reduce((a, b) => a + b, 0);
  const deanTotal = ratings.deanRatings.reduce((a, b) => a + b, 0);
  const averageTotal = Math.round((hodTotal + deanTotal) / 2);

  const isDeanMode = window.location.pathname.startsWith('/dean');
  const canEditHod  = !isDeanMode && !isReadOnly;
  const canEditDean = isDeanMode  && !isReadOnly;

  const handleRatingChange = (type: 'hod' | 'dean', index: number, value: number) => {
    const newRatings = { ...ratings };
    if (type === 'hod') {
      newRatings.hodRatings[index] = value;
    } else {
      newRatings.deanRatings[index] = value;
    }
    setRatings(newRatings);
    onDataChange(newRatings);
  };

  const handleCommit = async () => {
    if (!onAutoSave) return;
    setSaving(true);
    // When committing, we tell the backend to update the auditor scores directly
    // This grid is special because it updates hodScore/deanScore from internally calculated totals
    await onAutoSave({
      ...ratings,
      selfScore: 0,
      hodScore: hodTotal,
      deanScore: deanTotal
    });
    setSaving(false);
  };

  return (
    <div className="bg-white shadow-[0_0_100px_rgba(0,0,0,0.1)] rounded-sm overflow-hidden animate-in fade-in zoom-in duration-300 min-w-full font-sans border-2 border-academic-border">
      <div className="p-10 bg-mit-gradient border-b border-white/10 flex justify-between items-center">
        <div className="flex items-center gap-6">
          <div className="w-16 h-16 bg-white/10 border border-white/20 flex items-center justify-center rounded-sm">
             <ShieldCheck size={32} className="text-white" />
          </div>
          <div>
            <div className="flex items-center gap-3 mb-1">
              <span className="text-[10px] font-black text-academic-gold bg-white/10 px-3 py-1 uppercase tracking-widest rounded-sm border border-white/10">Parametric Verification</span>
              <span className="text-white/40 text-[10px] font-bold uppercase tracking-tighter">ID: KPI-5.1</span>
            </div>
            <h2 className="text-3xl font-black text-white uppercase tracking-tight leading-none">Professional Attributes</h2>
            <p className="text-white/60 text-[10px] font-black uppercase tracking-[0.3em] mt-3">Personnel Residency & Behavioral Assessment Framework</p>
          </div>
        </div>

        <div className="flex items-center gap-10">
          <div className="flex gap-10 items-center">
            <div className="text-right border-r border-white/10 pr-10">
              <p className="text-[8px] uppercase font-black text-white/40 tracking-widest mb-2">HoD Total</p>
              <p className="text-4xl font-black text-white tracking-tighter">{hodTotal} <span className="text-xs text-white/20">/ 45</span></p>
            </div>
            <div className="text-right border-r border-white/10 pr-10">
              <p className="text-[8px] uppercase font-black text-white/40 tracking-widest mb-2">Dean Total</p>
              <p className="text-4xl font-black text-white tracking-tighter">{deanTotal} <span className="text-xs text-white/20">/ 45</span></p>
            </div>
            <div className="text-right">
              <p className="text-[8px] uppercase font-black text-academic-gold tracking-widest mb-2 italic">Audit Index</p>
              <p className="text-5xl font-black text-academic-gold tracking-tighter">{averageTotal} <span className="text-[10px] text-white/20 font-normal">/ 45</span></p>
            </div>
          </div>
        </div>
      </div>

      <div className="p-16 bg-academic-paper/30">
        <div className="max-w-5xl mx-auto bg-white border-2 border-academic-border shadow-2xl overflow-hidden rounded-sm">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-academic-dark font-sans">
                <th className="px-10 py-6 text-[10px] font-black uppercase tracking-[0.25em] text-white/40 w-1/2">Attribute Metric</th>
                <th className="px-6 py-6 text-[10px] font-black uppercase tracking-[0.25em] text-white/40 text-center border-l border-white/5">
                  <div className="flex flex-col items-center gap-2">
                    <UserCheck size={16} className="text-white" />
                    <span>HOD Rating</span>
                  </div>
                </th>
                <th className="px-6 py-6 text-[10px] font-black uppercase tracking-[0.25em] text-white/40 text-center border-l border-white/5">
                  <div className="flex flex-col items-center gap-2">
                    <ShieldCheck size={16} className="text-academic-gold" />
                    <span>Dean Rating</span>
                  </div>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-academic-border">
              {TRAITS.map((trait, idx) => (
                <tr key={trait} className="hover:bg-academic-paper transition-all group/row">
                  <td className="px-10 py-8">
                    <div className="flex items-center gap-6">
                      <span className="text-xs font-black text-academic-slate/20 group-hover/row:text-academic-gold transition-colors font-mono">0{idx + 1}</span>
                      <span className="text-xl font-black text-academic-dark uppercase tracking-tight">{trait}</span>
                    </div>
                  </td>
                  <td className="px-6 py-8 text-center border-l border-academic-border bg-academic-paper/30">
                    <div className="flex justify-center gap-2">
                      {[1, 2, 3, 4, 5].map(num => {
                        const active = ratings.hodRatings[idx] === num;
                        return (
                          <button
                            key={num}
                            onClick={() => canEditHod && handleRatingChange('hod', idx, num)}
                            disabled={!canEditHod}
                            className={cn(
                              "w-10 h-10 text-xs font-black transition-all border-2 relative overflow-hidden",
                              active 
                                ? "bg-academic-dark text-white border-academic-dark shadow-lg scale-110 z-10" 
                                : "bg-white text-academic-slate border-academic-border hover:border-academic-dark",
                              !canEditHod && "opacity-40 grayscale"
                            )}
                          >
                            {num}
                          </button>
                        );
                      })}
                    </div>
                  </td>
                  <td className="px-6 py-8 text-center border-l border-academic-border bg-white">
                    <div className="flex justify-center gap-2">
                      {[1, 2, 3, 4, 5].map(num => {
                        const active = ratings.deanRatings[idx] === num;
                        return (
                          <button
                            key={num}
                            onClick={() => canEditDean && handleRatingChange('dean', idx, num)}
                            disabled={!canEditDean}
                            className={cn(
                              "w-10 h-10 text-xs font-black transition-all border-2 relative overflow-hidden",
                              active 
                                ? "bg-academic-gold text-white border-academic-gold shadow-lg scale-110 z-10" 
                                : "bg-white text-academic-slate border-academic-border hover:border-academic-gold",
                              !canEditDean && "opacity-40 grayscale"
                            )}
                          >
                            {num}
                          </button>
                        );
                      })}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="max-w-5xl mx-auto mt-12 flex justify-between items-center gap-10">
          <div className="flex items-start gap-4 p-6 bg-white border border-academic-border rounded-sm shadow-sm italic text-[11px] text-academic-slate flex-1">
             <Info size={20} className="text-academic-gold shrink-0" />
             <p className="leading-relaxed font-bold uppercase tracking-widest">
               Verification Protocol: Auditor must assign weight based on residency compliance and verified trait evidence. <span className="text-academic-dark underline">Faculty self-submissions are prohibited for Section V.</span>
             </p>
          </div>

          {(canEditHod || canEditDean) && (
            <button 
              onClick={handleCommit} 
              disabled={saving} 
              className="flex items-center gap-4 px-12 py-5 bg-orange-gradient text-white font-black uppercase tracking-[0.2em] text-xs hover:opacity-90 transition-all shadow-[0_20px_40px_rgba(243,112,33,0.3)] active:scale-95 disabled:opacity-50 shrink-0"
            >
              {saving ? <div className="w-4 h-4 border-2 border-white/30 border-t-white animate-spin rounded-full" /> : <CheckCircle2 size={16} />}
              {saving ? 'Synchronizing Registry...' : 'Finalize Audit Values'}
            </button>
          )}
        </div>
      </div>

      <div className="p-8 border-t border-academic-border flex justify-between items-center bg-white px-16">
        <div className="flex items-center gap-4">
           <div className="w-3 h-3 bg-academic-gold rounded-full animate-pulse"></div>
           <span className="text-[10px] font-black text-academic-slate uppercase tracking-widest">System ready for registry update</span>
        </div>
        <button onClick={onClose} className="text-academic-dark font-black text-[10px] uppercase tracking-[0.2em] border-b-2 border-academic-dark hover:text-academic-gold hover:border-academic-gold transition-all pb-1">
          Return to Registry Overview
        </button>
      </div>
    </div>
  );
};

export default ProfessionalQualitiesGrid;
