import React, { useState, useEffect } from 'react';
import { ChevronLeft, CheckCircle2, ShieldCheck, UserCheck, Info } from 'lucide-react';
import { cn } from '@/lib/utils';
import { BaseGridProps } from './types';
import axios from 'axios';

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
  kpiCode,
  initialData, 
  onDataChange, 
  onAutoSave, 
  onClose, 
  isReadOnly 
}) => {
  // Determine role based on URL or context if possible, but let's use a simpler check for now
  // In a real app, this would come from an AuthContext
  const [userRole, setUserRole] = useState<'FACULTY' | 'HOD' | 'DEAN'>('FACULTY');
  
  useEffect(() => {
    const checkRole = async () => {
      try {
        const res = await axios.get('/api/auth/me');
        setUserRole(res.data.user.role);
      } catch (e) {
        console.error("Role check failed");
      }
    };
    checkRole();
  }, []);

  const [ratings, setRatings] = useState<RatingData>(() => {
    const parsed = typeof initialData === 'string' ? JSON.parse(initialData || '{}') : initialData;
    return {
      hodRatings: parsed?.hodRatings || Array(9).fill(0),
      deanRatings: parsed?.deanRatings || Array(9).fill(0)
    };
  });

  const [saving, setSaving] = useState(false);

  const hodTotal = ratings.hodRatings.reduce((a, b) => a + b, 0);
  const deanTotal = ratings.deanRatings.reduce((a, b) => a + b, 0);
  const averageTotal = Math.round((hodTotal + deanTotal) / 2);

  const canEditHod = userRole === 'HOD' && !isReadOnly;
  const canEditDean = userRole === 'DEAN' && !isReadOnly;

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
    <div className="bg-academic-paper border border-academic-border shadow-2xl rounded-sm overflow-hidden animate-in fade-in zoom-in duration-300 min-w-full font-serif text-sm">
      <div className="p-3 border-b border-academic-border bg-white flex justify-between items-center">
        <div className="flex items-center gap-3 font-sans">
          <button onClick={onClose} className="p-1 px-2 hover:bg-academic-paper border border-academic-border rounded-sm transition-all text-academic-slate hover:text-academic-dark">
            <ChevronLeft size={16} />
          </button>
          <div>
            <h2 className="font-serif text-lg font-bold text-academic-dark uppercase tracking-wider leading-tight">KPI 5.1: Professional Attributes</h2>
            <p className="text-[9px] text-academic-slate uppercase font-bold tracking-[0.2em] mt-0.5">Section V: Institutional residency & Behavioral Traits</p>
          </div>
        </div>

        <div className="flex items-center gap-8 font-sans">
          <div className="flex gap-6 items-center">
            <div className="text-right border-r border-academic-border pr-6">
              <p className="text-[8px] uppercase font-bold text-academic-slate leading-none mb-1">HoD Aggregate</p>
              <p className="text-xl font-black text-academic-dark">{hodTotal} <span className="text-xs text-academic-paper">/ 45</span></p>
            </div>
            <div className="text-right border-r border-academic-border pr-6">
              <p className="text-[8px] uppercase font-bold text-academic-slate leading-none mb-1">Dean Aggregate</p>
              <p className="text-xl font-black text-academic-dark">{deanTotal} <span className="text-xs text-academic-paper">/ 45</span></p>
            </div>
            <div className="text-right">
              <p className="text-[8px] uppercase font-bold text-academic-gold leading-none mb-1 italic">Verified Section Score</p>
              <p className="text-2xl font-black text-academic-gold">{averageTotal} <span className="text-[10px] font-normal text-academic-slate">/ 45</span></p>
            </div>
          </div>
          
          {(canEditHod || canEditDean) && (
            <button 
              onClick={handleCommit} 
              disabled={saving} 
              className="flex items-center gap-2 px-6 py-2.5 bg-[#1a2744] text-white rounded-sm text-[10px] font-bold uppercase tracking-widest hover:bg-[#0d1424] transition-all shadow-md active:scale-95 disabled:opacity-50"
            >
              {saving ? <div className="w-3 h-3 border-2 border-white/30 border-t-white animate-spin rounded-full" /> : <CheckCircle2 size={12} />}
              {saving ? 'Saving...' : 'Commit Ratings'}
            </button>
          )}
        </div>
      </div>

      <div className="p-8 bg-white/60 min-h-[400px]">
        <div className="max-w-4xl mx-auto bg-white border border-academic-border shadow-sm rounded-sm">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-academic-paper/50 font-sans border-b border-academic-border">
                <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-academic-slate w-1/2">Attribute Description</th>
                <th className="px-4 py-4 text-[10px] font-bold uppercase tracking-widest text-academic-slate text-center">
                  <div className="flex flex-col items-center gap-1">
                    <UserCheck size={14} className="text-academic-dark" />
                    <span>HoD Rating</span>
                  </div>
                </th>
                <th className="px-4 py-4 text-[10px] font-bold uppercase tracking-widest text-academic-slate text-center">
                  <div className="flex flex-col items-center gap-1">
                    <ShieldCheck size={14} className="text-academic-gold" />
                    <span>Dean Rating</span>
                  </div>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-academic-border">
              {TRAITS.map((trait, idx) => (
                <tr key={trait} className="hover:bg-academic-paper/20 transition-colors">
                  <td className="px-6 py-4 font-serif font-bold text-academic-dark">{trait}</td>
                  <td className="px-4 py-4 text-center">
                    <div className="flex justify-center gap-1">
                      {[1, 2, 3, 4, 5].map(num => {
                        const active = ratings.hodRatings[idx] === num;
                        return (
                          <button
                            key={num}
                            onClick={() => canEditHod && handleRatingChange('hod', idx, num)}
                            disabled={!canEditHod}
                            className={cn(
                              "w-7 h-7 rounded-sm text-[10px] font-bold transition-all border",
                              active ? "bg-academic-dark text-white border-academic-dark shadow-md" : "bg-white text-academic-slate border-academic-border",
                              canEditHod ? "hover:border-academic-dark cursor-pointer" : "cursor-default"
                            )}
                          >
                            {num}
                          </button>
                        );
                      })}
                    </div>
                  </td>
                  <td className="px-4 py-4 text-center">
                    <div className="flex justify-center gap-1">
                      {[1, 2, 3, 4, 5].map(num => {
                        const active = ratings.deanRatings[idx] === num;
                        return (
                          <button
                            key={num}
                            onClick={() => canEditDean && handleRatingChange('dean', idx, num)}
                            disabled={!canEditDean}
                            className={cn(
                              "w-7 h-7 rounded-sm text-[10px] font-bold transition-all border",
                              active ? "bg-academic-gold text-white border-academic-gold shadow-md" : "bg-white text-academic-slate border-academic-border",
                              canEditDean ? "hover:border-academic-gold cursor-pointer" : "cursor-default"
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

        <div className="max-w-4xl mx-auto mt-8 p-4 bg-blue-50 border border-blue-100 flex items-start gap-3 rounded-sm italic text-[11px] text-blue-800">
          <Info size={16} className="shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-bold uppercase tracking-wider">Scoring Rubric:</p>
            <p>5=Exceptional, 4=Very Good, 3=Good, 2=Average, 1=Needs Improvement.</p>
            <p className="opacity-70 mt-2">Note: Section V is exclusive for Auditor verification. Faculty self-scores are not applicable.</p>
          </div>
        </div>
      </div>

      <div className="p-4 border-t border-academic-border flex justify-end items-center bg-academic-paper/50 font-sans shadow-inner gap-4">
        <button onClick={onClose} className="flex items-center gap-3 px-6 py-2 bg-white text-academic-dark border border-academic-border text-[10px] font-bold uppercase tracking-widest hover:bg-red-50 hover:text-red-700 transition-all">
          Close Registry Detail
        </button>
      </div>
    </div>
  );
};

export default ProfessionalQualitiesGrid;
