import { useState, useEffect } from 'react';
import { X, Save, ShieldCheck, User, Info, Edit3 } from 'lucide-react';

interface AuditAdjustmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  kpi: any;
  appraisal: any;
  currentValue: number;
  currentRemarks: string;
  onSave: (score: number, remarks: string) => Promise<void>;
  saving: boolean;
  isDean?: boolean;
}

export function AuditAdjustmentModal({
  isOpen,
  onClose,
  kpi,
  appraisal,
  currentValue,
  currentRemarks,
  onSave,
  saving,
  isDean = true
}: AuditAdjustmentModalProps) {
  const [localScore, setLocalScore] = useState(currentValue);
  const [localRemarks, setLocalRemarks] = useState(currentRemarks);

  useEffect(() => {
    if (isOpen) {
      setLocalScore(currentValue);
      setLocalRemarks(currentRemarks);
    }
  }, [isOpen, currentValue, currentRemarks]);

  if (!isOpen) return null;

  const scoreObj = appraisal?.kpiScores?.find((s: any) => s.kpiCode === kpi.code);
  const selfScore = scoreObj?.selfScore ?? 0;
  const hodScore = scoreObj?.hodScore ?? 0;

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-academic-dark/60 backdrop-blur-md animate-in fade-in duration-300"
        onClick={onClose}
      />

      {/* Modal Content */}
      <div className="relative bg-white w-full max-w-xl shadow-[0_0_100px_rgba(0,0,0,0.5)] border border-academic-gold/20 overflow-hidden animate-in zoom-in-95 fade-in duration-300">
        <div className="absolute top-0 left-0 w-2 h-full bg-mit-gradient z-20"></div>
        
        {/* Header */}
        <div className="bg-white p-10 pb-6 border-b border-academic-border flex justify-between items-start relative">
          <div>
            <div className="flex items-center gap-3 mb-3">
              <span className="font-sans text-[10px] bg-academic-paper border border-academic-border text-academic-gold px-2 py-0.5 font-black uppercase tracking-widest shadow-sm">
                Audit Registry Adjustment
              </span>
              <span className="text-academic-slate/40 text-[10px] font-black uppercase tracking-widest">
                KPI {kpi.code}
              </span>
            </div>
            <h2 className="font-sans text-3xl font-black text-academic-dark uppercase tracking-tighter leading-tight">{kpi.title}</h2>
          </div>
          <button
            onClick={onClose}
            className="text-academic-slate/40 hover:text-academic-dark transition-colors p-2"
          >
            <X size={24} />
          </button>
        </div>

        <div className="p-8 space-y-8">
          {/* Reference Block */}
          {!kpi.code.startsWith('5.') ? (
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-academic-paper p-4 border border-academic-border rounded-sm">
                <div className="flex items-center gap-2 mb-2">
                  <User size={12} className="text-academic-slate" />
                  <span className="text-[10px] font-bold text-academic-slate uppercase tracking-widest">Faculty Claim</span>
                </div>
                <div className="text-3xl font-serif font-black text-academic-dark">{selfScore}</div>
              </div>
              <div className="bg-academic-paper p-4 border border-academic-border rounded-sm">
                <div className="flex items-center gap-2 mb-2">
                  <ShieldCheck size={12} className="text-academic-slate" />
                  <span className="text-[10px] font-bold text-academic-slate uppercase tracking-widest">HoD Verified</span>
                </div>
                <div className="text-3xl font-serif font-black text-academic-dark">{hodScore}</div>
              </div>
            </div>
          ) : (
            <div className="bg-academic-paper p-4 border border-academic-border rounded-sm">
              <div className="flex items-center gap-2 mb-2">
                <ShieldCheck size={12} className="text-academic-slate" />
                <span className="text-[10px] font-bold text-academic-slate uppercase tracking-widest">HoD Verified Rating</span>
              </div>
              <div className="text-3xl font-serif font-black text-academic-dark">{hodScore}</div>
            </div>
          )}

          {/* Adjustment Block */}
          <div className="space-y-4">
            <label className="text-[11px] font-black text-academic-dark uppercase tracking-widest block flex items-center gap-2">
              <Edit3 size={12} className="text-academic-gold" />
              {kpi.code.startsWith('5.') 
                 ? (isDean ? "Dean's Professional Rating" : "HoD's Professional Rating") 
                 : (isDean ? "Dean's Final Adjusted Mark" : "HoD's Verified Mark")}
            </label>
            <div className="relative group">
              <input
                type="number"
                min={0}
                max={kpi.max}
                step={kpi.code.startsWith('5.') ? "1" : "0.5"}
                autoFocus
                className="w-full bg-academic-paper border-2 border-academic-border text-6xl font-sans font-black p-8 rounded-sm focus:outline-none focus:border-academic-gold focus:bg-white transition-all text-center tracking-tighter text-academic-dark"
                value={localScore}
                onChange={(e) => setLocalScore(parseFloat(e.target.value) || 0)}
              />
              <div className="absolute right-8 top-1/2 -translate-y-1/2 text-academic-slate/40 font-black text-xl italic pointer-events-none uppercase tracking-tighter">
                / {kpi.max}
              </div>
            </div>
          </div>

          {/* Remarks Block */}
          <div className="space-y-4">
            <label className="text-[11px] font-black text-academic-dark uppercase tracking-widest block">
              Audit Rationale & Remarks
            </label>
            <textarea
              className="w-full bg-academic-paper border-2 border-academic-border p-5 text-[11px] font-black text-academic-dark uppercase tracking-widest focus:outline-none focus:border-academic-gold focus:bg-white transition-all rounded-sm min-h-[120px] leading-relaxed placeholder:text-academic-slate/30"
              placeholder="PROVIDE FORMAL AUDIT RATIONALE..."
              value={localRemarks}
              onChange={(e) => setLocalRemarks(e.target.value)}
            />
          </div>

          {/* Footnote */}
          {!kpi.code.startsWith('5.') && (
            <div className="flex items-start gap-3 bg-academic-paper p-4 border-l-2 border-academic-gold/30">
              <Info size={14} className="text-academic-gold mt-0.5 shrink-0" />
              <p className="text-[10px] text-academic-slate font-bold uppercase tracking-wider leading-relaxed">
                {isDean 
                  ? "This adjustment will officially override the HoD's verification for the final Academic Aggregate calculation. All changes are logged for audit compliance."
                  : "These marks are subject to final verification by the Dean. All entries are captured in the immutable audit trail."
                }
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="bg-academic-paper p-8 border-t border-academic-border flex justify-end gap-4">
          <button
            onClick={onClose}
            className="px-8 py-3 text-[10px] font-black uppercase tracking-[0.2em] text-academic-slate hover:text-academic-dark transition-colors"
          >
            Abort
          </button>
          <button
            disabled={saving}
            onClick={() => onSave(localScore, localRemarks)}
            className="bg-mit-gradient text-white px-10 py-4 text-[10px] font-black uppercase tracking-[0.25em] rounded-sm hover:opacity-90 transition-all flex items-center gap-3 shadow-2xl disabled:opacity-50"
          >
            {saving ? (
              <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
            ) : (
              <Save size={14} />
            )}
            Commit Adjustment
          </button>
        </div>
      </div>
    </div>
  );
}

