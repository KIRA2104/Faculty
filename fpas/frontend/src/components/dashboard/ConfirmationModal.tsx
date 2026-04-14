import React from 'react';
import { cn } from '@/lib/utils';
import { CheckCircle2, AlertCircle, X, Send, ArrowRight } from 'lucide-react';

interface ConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  onSuccessClose?: () => void;
  state: 'confirm' | 'submitting' | 'success' | 'error';
  title?: string;
  description?: string;
  successMessage?: string;
  errorMessage?: string;
  confirmText?: string;
}

export const ConfirmationModal = ({
  isOpen,
  onClose,
  onConfirm,
  onSuccessClose,
  state,
  title,
  description,
  successMessage,
  errorMessage,
  confirmText
}: ConfirmationModalProps) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 drop-shadow-2xl">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-academic-dark/40 backdrop-blur-sm transition-opacity"
        onClick={state !== 'submitting' ? onClose : undefined}
      />

      {/* Modal Container */}
      <div className={cn(
        "relative w-full max-w-md bg-white border border-academic-border rounded-sm shadow-2xl overflow-hidden transform transition-all animate-in fade-in zoom-in duration-300",
        state === 'error' ? 'border-red-200' : 'border-academic-border'
      )}>
        
        {/* Header Decoration */}
        <div className={cn(
          "h-1.5 w-full",
          state === 'success' ? 'bg-emerald-500' : 
          state === 'error' ? 'bg-red-500' : 
          'bg-academic-gold'
        )} />

        <div className="p-8">
          {/* Icons/Status Header */}
          <div className="flex justify-center mb-6">
            {state === 'confirm' && (
              <div className="w-16 h-16 bg-academic-paper border border-academic-gold/30 rounded-full flex items-center justify-center text-academic-gold">
                <Send size={32} />
              </div>
            )}
            {state === 'submitting' && (
              <div className="w-16 h-16 bg-academic-paper border border-academic-dark/10 rounded-full flex items-center justify-center text-academic-dark animate-pulse">
                <Send size={32} className="animate-bounce" />
              </div>
            )}
            {state === 'success' && (
              <div className="w-16 h-16 bg-emerald-50 rounded-full flex items-center justify-center text-emerald-600">
                <CheckCircle2 size={40} />
              </div>
            )}
            {state === 'error' && (
              <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center text-red-600">
                <AlertCircle size={40} />
              </div>
            )}
          </div>

          <div className="text-center space-y-3">
            <h3 className="font-serif text-2xl font-bold text-academic-dark italic">
              {title || (
                state === 'confirm' ? 'Finalise Submission' :
                state === 'submitting' ? 'Syncing with Registry...' :
                state === 'success' ? 'Appraisal Sealed' :
                'Submission Blocked'
              )}
            </h3>
            <p className="text-sm text-academic-slate leading-relaxed px-4">
              {state === 'success' ? (successMessage || 'Appraisal Sealed') : 
               state === 'error' ? (errorMessage || 'An unexpected error occurred.') :
               (description || 'Your academic appraisal will be locked and forwarded.')}
            </p>
          </div>

          <div className="mt-10 flex flex-col gap-3">
            {state === 'confirm' && (
              <>
                <button
                  onClick={onConfirm}
                  className="w-full bg-academic-dark hover:bg-academic-gold text-white font-bold py-4 rounded-sm text-xs uppercase tracking-widest transition-all shadow-lg flex items-center justify-center gap-2"
                >
                  {confirmText || 'Commit to Registry'} <ArrowRight size={14} />
                </button>
                <button
                  onClick={onClose}
                  className="w-full bg-white hover:bg-academic-paper text-academic-slate font-bold py-4 rounded-sm text-xs uppercase tracking-widest transition-all border border-academic-border"
                >
                  Return to Edit
                </button>
              </>
            )}

            {state === 'success' && (
              <button
                onClick={onSuccessClose || onClose}
                className="w-full bg-academic-dark hover:bg-academic-gold text-white font-bold py-4 rounded-sm text-xs uppercase tracking-widest transition-all shadow-lg"
              >
                Go to Dashboard
              </button>
            )}

            {state === 'error' && (
              <button
                onClick={onClose}
                className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-4 rounded-sm text-xs uppercase tracking-widest transition-all"
              >
                Try Again
              </button>
            )}

            {state === 'submitting' && (
              <div className="w-full h-[52px] flex items-center justify-center">
                 <div className="flex gap-1.5">
                    <div className="w-2 h-2 bg-academic-gold rounded-full animate-bounce [animation-delay:-0.3s]"></div>
                    <div className="w-2 h-2 bg-academic-gold rounded-full animate-bounce [animation-delay:-0.15s]"></div>
                    <div className="w-2 h-2 bg-academic-gold rounded-full animate-bounce"></div>
                 </div>
              </div>
            )}
          </div>
        </div>

        {/* Close hint */}
        {state !== 'submitting' && (
          <button 
            onClick={onClose}
            className="absolute top-4 right-4 text-academic-slate hover:text-academic-dark transition-colors"
          >
            <X size={20} />
          </button>
        )}
      </div>
    </div>
  );
};
