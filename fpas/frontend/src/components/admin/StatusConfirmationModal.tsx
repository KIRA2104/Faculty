import { useState } from 'react';
import { 
  AlertTriangle, 
  X, 
  CheckCircle2, 
  Loader2,
  ShieldAlert
} from 'lucide-react';
import { Button } from '../ui/button';
import { cn } from '../../lib/utils';

interface StatusConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void>;
  facultyName: string;
  targetStatus: boolean; // true for Active, false for Inactive
}

export function StatusConfirmationModal({ 
  isOpen, 
  onClose, 
  onConfirm, 
  facultyName, 
  targetStatus 
}: StatusConfirmationModalProps) {
  const [inputValue, setInputValue] = useState('');
  const [loading, setLoading] = useState(false);
  
  const targetKeyword = targetStatus ? 'ACTIVE' : 'DEACTIVE';
  const isMatch = inputValue.trim().toUpperCase() === targetKeyword;

  if (!isOpen) return null;

  const handleConfirm = async () => {
    if (!isMatch) return;
    setLoading(true);
    try {
      await onConfirm();
      onClose();
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
      setInputValue('');
    }
  };

  return (
    <div className="fixed inset-0 bg-academic-dark/95 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
      <div className="bg-white border border-academic-border w-full max-w-md shadow-2xl relative animate-in zoom-in-95 duration-200">
        {/* HEADER */}
        <div className={cn(
          "p-6 border-b border-academic-border flex items-center justify-between",
          targetStatus ? "bg-emerald-50" : "bg-red-50"
        )}>
          <div className="flex items-center gap-3">
            <div className={cn(
              "p-2 rounded-none border",
              targetStatus ? "bg-emerald-100 border-emerald-200 text-emerald-700" : "bg-red-100 border-red-200 text-red-700"
            )}>
              {targetStatus ? <CheckCircle2 size={20} /> : <ShieldAlert size={20} />}
            </div>
            <div>
              <h2 className="font-serif text-xl font-black text-academic-dark italic">
                {targetStatus ? 'Reactivate Profile' : 'Deactivate Profile'}
              </h2>
              <p className="text-[10px] text-academic-slate font-bold uppercase tracking-widest mt-0.5">Administrative Authorization Required</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/50 text-academic-slate transition-colors">
            <X size={20} />
          </button>
        </div>

        {/* CONTENT */}
        <div className="p-8 space-y-6">
          <div className="space-y-3">
            <p className="text-sm text-academic-dark leading-relaxed font-medium">
              You are about to {targetStatus ? 'reactivate' : 'deactivate'} the profile for:
              <span className="block mt-1 font-black text-academic-gold uppercase tracking-tight text-lg italic underline decoration-academic-gold/30">
                {facultyName}
              </span>
            </p>
            <p className="text-xs text-academic-slate/70">
              {targetStatus 
                ? "This will restore full access to the appraisal portal and re-include them in active personnel audits." 
                : "This will revoke access to the appraisal portal and move the profile to the Deactivated Registry."}
            </p>
          </div>

          <div className="bg-academic-paper border border-academic-border p-4 space-y-3">
            <label className="text-[10px] font-black text-academic-slate uppercase tracking-[0.2em] block">
              Type <span className="text-academic-dark font-black underline">{targetKeyword}</span> to confirm
            </label>
            <input 
              type="text" 
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder={`Enter '${targetKeyword}' here...`}
              className="w-full bg-white border border-academic-border p-3 text-sm font-mono text-center tracking-[0.3em] focus:outline-none focus:border-academic-gold focus:ring-1 focus:ring-academic-gold/20 transition-all uppercase"
              autoFocus
            />
          </div>

          <div className="flex flex-col gap-3">
            <Button 
              onClick={handleConfirm}
              disabled={!isMatch || loading}
              className={cn(
                "w-full h-12 rounded-none font-black uppercase tracking-[0.25em] text-[10px] shadow-lg transition-all flex items-center justify-center gap-3",
                isMatch 
                  ? (targetStatus ? "bg-emerald-600 hover:bg-emerald-700 text-white" : "bg-red-600 hover:bg-red-700 text-white")
                  : "bg-academic-paper text-academic-slate border border-academic-border opacity-50 cursor-not-allowed"
              )}
            >
              {loading ? <Loader2 className="animate-spin" size={14} /> : (targetStatus ? <CheckCircle2 size={14} /> : <AlertTriangle size={14} />)}
              {targetStatus ? "Confirm Reactivation" : "Confirm Deactivation"}
            </Button>
            <Button 
              variant="outline" 
              onClick={onClose}
              className="w-full h-12 rounded-none font-bold uppercase tracking-widest text-[10px] border-academic-border text-academic-slate hover:bg-academic-paper transition-all"
            >
              Abeyance / Cancel
            </Button>
          </div>
        </div>
        
        {/* FOOTER DECORATION */}
        <div className="h-1.5 w-full bg-academic-gold opactiy-20"></div>
      </div>
    </div>
  );
}
