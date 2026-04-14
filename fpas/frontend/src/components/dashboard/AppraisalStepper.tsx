import { cn } from '@/lib/utils';
import { Check, Clock, ShieldCheck, FileText, UserCheck } from 'lucide-react';

type AppraisalStatus = 'DRAFT' | 'SUBMITTED' | 'HOD_REVIEW' | 'DEAN_REVIEW' | 'APPROVED' | 'LOCKED';

interface AppraisalStepperProps {
  currentStatus: AppraisalStatus;
  className?: string;
}

const STEPS = [
  { status: 'DRAFT', label: 'Drafting', icon: FileText },
  { status: 'SUBMITTED', label: 'Submitted', icon: Check },
  { status: 'HOD_REVIEW', label: 'HOD Review', icon: UserCheck },
  { status: 'DEAN_REVIEW', label: 'Dean Audit', icon: ShieldCheck },
  { status: 'APPROVED', label: 'Finalized', icon: Clock },
];

export const AppraisalStepper = ({ currentStatus, className }: AppraisalStepperProps) => {
  const currentStepIndex = STEPS.findIndex(s => s.status === currentStatus);
  const isFinalized = currentStatus === 'APPROVED' || currentStatus === 'LOCKED';
  
  return (
    <div className={cn("w-full bg-white border border-academic-border p-8 rounded-sm", className)}>
      <div className="flex justify-between items-center mb-10">
        <h3 className="font-serif text-lg font-bold text-academic-dark">Lifecycle Tracking</h3>
        <span className="text-[10px] font-bold text-academic-gold uppercase tracking-widest">Appraisal Status</span>
      </div>

      <div className="relative flex justify-between items-start">
        {/* Progress Line */}
        <div className="absolute top-5 left-0 w-full h-[2px] bg-slate-100 -z-0" />
        <div 
          className="absolute top-5 left-0 h-[2px] bg-academic-dark transition-all duration-1000 -z-0" 
          style={{ width: `${(Math.max(0, currentStepIndex) / (STEPS.length - 1)) * 100}%` }}
        />

        {STEPS.map((step, idx) => {
          const Icon = step.icon;
          const isCompleted = idx < currentStepIndex || isFinalized;
          const isActive = idx === currentStepIndex && !isFinalized;
          
          return (
            <div key={step.status} className="flex flex-col items-center relative z-10 bg-white px-2">
              <div className={cn(
                "w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all duration-500",
                isCompleted ? "bg-academic-dark border-academic-dark text-white" : 
                isActive ? "bg-white border-academic-dark text-academic-dark shadow-[0_0_0_4px_rgba(26,43,75,0.1)]" : 
                "bg-white border-slate-100 text-slate-300"
              )}>
                <Icon size={18} />
              </div>
              <div className="mt-4 text-center">
                <span className={cn(
                  "block text-[10px] font-bold uppercase tracking-wider",
                  isActive || isCompleted ? "text-academic-dark" : "text-slate-400"
                )}>
                  {step.label}
                </span>
                {isActive && (
                  <span className="block text-[8px] font-bold text-academic-gold uppercase mt-1 animate-pulse">
                    Current Phase
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
