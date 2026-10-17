import React from 'react';
import { X, FileText, CheckCircle2, ChevronRight, Search } from 'lucide-react';
import { KPI_DATA } from '../../data/kpiDefinitions';
import { KpiCode } from '../kpi-forms/types';
import { cn } from '@/lib/utils';

interface BulkEvidenceModalProps {
  isOpen: boolean;
  onClose: () => void;
  appraisal: any;
  onOpenKpiEvidence: (kpiCode: KpiCode) => void;
  isReadOnly?: boolean;
}

export function BulkEvidenceModal({
  isOpen,
  onClose,
  appraisal,
  onOpenKpiEvidence,
  isReadOnly = false,
}: BulkEvidenceModalProps) {
  const [searchTerm, setSearchTerm] = React.useState('');

  if (!isOpen) return null;

  const kpiScores = appraisal?.kpiScores || [];
  
  const getFileCount = (code: string) => {
    const score = kpiScores.find((s: any) => s.kpiCode === code);
    return score?.evidenceFiles?.length || 0;
  };

  const filteredKpis = KPI_DATA.filter(k => 
    k.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
    k.code.includes(searchTerm)
  );

  const sections = [1, 2, 3, 4];

  return (
    <div className="fixed inset-0 z-[180] flex items-center justify-center p-4 bg-academic-dark/60 backdrop-blur-sm animate-in fade-in duration-300">
      <div className="bg-[#fcfaf7] w-full max-w-4xl border border-academic-border shadow-2xl rounded-sm overflow-hidden flex flex-col h-[85vh] animate-in zoom-in-95 duration-300">
        
        {/* Header */}
        <div className="p-6 border-b border-academic-border bg-white flex justify-between items-center">
          <div>
            <h2 className="font-serif text-2xl font-bold text-academic-dark">Evidence Library</h2>
            <p className="text-[10px] text-academic-slate uppercase font-bold tracking-[0.2em] mt-1">
              Centralized Proof Repository · All KPI Units
            </p>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="relative group">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-academic-slate group-focus-within:text-academic-gold transition-colors" />
              <input 
                type="text" 
                placeholder="Search KPI..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9 pr-4 py-2 border border-academic-border rounded-sm text-xs focus:outline-none focus:border-academic-gold bg-academic-paper/30 w-64 transition-all"
              />
            </div>
            <button 
              onClick={onClose}
              className="p-2 hover:bg-academic-paper rounded-full transition-colors text-academic-slate"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Legend */}
        <div className="bg-academic-dark text-white px-6 py-2 flex items-center gap-8 text-[9px] font-bold uppercase tracking-widest shadow-inner">
          <div className="flex items-center gap-2">
             <div className="w-2 h-2 rounded-full bg-emerald-500" />
             <span>Evidence Attached</span>
          </div>
          <div className="flex items-center gap-2">
             <div className="w-2 h-2 rounded-full bg-academic-slate/30 border border-white/20" />
             <span>Pending Evidence</span>
          </div>
          <div className="ml-auto opacity-60">
            Total Files: {kpiScores.reduce((acc: number, s: any) => acc + (s.evidenceFiles?.length || 0), 0)}
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6 custom-scrollbar bg-white/50">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {sections.map(sectionNum => {
                const sectionKpis = filteredKpis.filter(k => k.section === sectionNum);
                if (sectionKpis.length === 0) return null;

                return (
                  <div key={sectionNum} className="col-span-1 md:col-span-2 mt-4 first:mt-0">
                    <h3 className="text-xs font-black text-academic-slate uppercase tracking-[0.3em] mb-4 border-l-4 border-academic-gold pl-3 py-1 bg-academic-paper/50">
                      Section {sectionNum}: {[
                        'Teaching', 'Research', 'Outreach', 'Service', 'Other'
                      ][sectionNum - 1]}
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {sectionKpis.map(kpi => {
                        const fileCount = getFileCount(kpi.code);
                        return (
                          <div 
                            key={kpi.code}
                            onClick={() => onOpenKpiEvidence(kpi.code as KpiCode)}
                            className={cn(
                              "group p-3 border rounded-sm transition-all cursor-pointer bg-white flex items-center justify-between",
                              fileCount > 0 ? "border-emerald-100 hover:border-emerald-300" : "border-academic-border hover:border-academic-gold"
                            )}
                          >
                            <div className="flex items-center gap-3 overflow-hidden">
                              <div className={cn(
                                "p-2 rounded-sm shrink-0 transition-colors",
                                fileCount > 0 ? "bg-emerald-50 text-emerald-600" : "bg-academic-paper text-academic-slate group-hover:bg-academic-gold/10"
                              )}>
                                {fileCount > 0 ? <CheckCircle2 size={16} /> : <FileText size={16} />}
                              </div>
                              <div className="overflow-hidden">
                                <div className="flex items-center gap-2">
                                  <span className="font-mono text-[9px] font-bold text-academic-slate">{kpi.code}</span>
                                  <h4 className="text-[11px] font-bold text-academic-dark truncate group-hover:text-academic-gold transition-colors">{kpi.title}</h4>
                                </div>
                                <p className="text-[9px] text-academic-slate italic mt-0.5">
                                  {fileCount} proof document{fileCount !== 1 ? 's' : ''} uploaded
                                </p>
                              </div>
                            </div>
                            
                            <button className="flex items-center gap-1 text-[9px] font-bold uppercase tracking-widest text-academic-slate group-hover:text-academic-gold transition-colors pl-4 shrink-0">
                                {isReadOnly ? 'View' : fileCount > 0 ? 'Manage' : 'Upload'}
                                <ChevronRight size={12} />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-academic-border bg-white flex justify-end">
          <button 
            onClick={onClose}
            className="px-8 py-3 bg-academic-dark text-white text-xs font-bold uppercase tracking-widest hover:bg-academic-slate transition-all shadow-md active:scale-95"
          >
            Close Evidence Library
          </button>
        </div>
      </div>
    </div>
  );
}
