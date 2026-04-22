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
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-academic-dark/60 backdrop-blur-md animate-in fade-in duration-300"
        onClick={onClose}
      />

      {/* Modal Content */}
      <div className="relative bg-white w-full max-w-xl rounded-sm shadow-2xl border border-academic-gold/30 overflow-hidden animate-in zoom-in-95 fade-in duration-300">
        {/* Header */}
        <div className="bg-academic-dark text-white p-6 border-b border-academic-gold/20 flex justify-between items-start">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="font-mono text-[10px] bg-academic-gold text-academic-dark px-2 py-0.5 font-black uppercase tracking-widest">
                Audit Registry Adjustment
              </span>
              <span className="text-academic-paper/40 text-[10px] font-bold uppercase tracking-widest">
                KPI {kpi.code}
              </span>
            </div>
            <h2 className="font-serif text-2xl font-bold italic tracking-tight">{kpi.title}</h2>
          </div>
          <button
            onClick={onClose}
            className="text-white/40 hover:text-white transition-colors p-2"
          >
            <X size={20} />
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
            <label className="text-[11px] font-bold text-academic-dark uppercase tracking-widest block flex items-center gap-2">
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
                className="w-full bg-white border-2 border-academic-dark text-5xl font-serif font-black p-6 rounded-sm focus:outline-none focus:ring-4 focus:ring-academic-gold/10 transition-all text-center"
                value={localScore}
                onChange={(e) => setLocalScore(parseFloat(e.target.value) || 0)}
              />
              <div className="absolute right-6 top-1/2 -translate-y-1/2 text-academic-paper font-black text-xl italic pointer-events-none">
                / {kpi.max}
              </div>
            </div>
          </div>

          {/* Remarks Block */}
          <div className="space-y-4">
            <label className="text-[11px] font-bold text-academic-dark uppercase tracking-widest block">
              Audit Rationale & Remarks
            </label>
            <textarea
              className="w-full bg-academic-paper border border-academic-border p-4 text-sm text-academic-dark focus:outline-none focus:border-academic-gold transition-all rounded-sm min-h-[100px] font-medium leading-relaxed"
              placeholder="Provide a reason for this adjustment..."
              value={localRemarks}
              onChange={(e) => setLocalRemarks(e.target.value)}
            />
          </div>

          {/* Footnote */}
          {!kpi.code.startsWith('5.') && (
            <div className="flex items-start gap-2 text-[10px] text-academic-slate italic opacity-70 leading-normal">
              <Info size={12} className="mt-0.5 shrink-0" />
              <span>
                {isDean 
                  ? "This adjustment will officially override the HoD's verification for the final Academic Aggregate calculation. All changes are logged for audit compliance."
                  : "These marks are subject to final verification by the Dean. All entries are captured in the immutable audit trail."
                }
              </span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="bg-academic-paper p-6 border-t border-academic-border flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-6 py-2.5 text-xs font-bold uppercase tracking-widest text-academic-slate hover:text-academic-dark transition-colors"
          >
            Cancel
          </button>
          <button
            disabled={saving}
            onClick={() => onSave(localScore, localRemarks)}
            className="bg-academic-dark text-white px-8 py-2.5 text-xs font-bold uppercase tracking-widest rounded-sm hover:bg-black transition-all flex items-center gap-2 shadow-lg disabled:opacity-50"
          >
            {saving ? (
              <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
            ) : (
              <Save size={14} />
            )}
            Save Adjustment
          </button>
        </div>
      </div>
    </div>
  );
}

