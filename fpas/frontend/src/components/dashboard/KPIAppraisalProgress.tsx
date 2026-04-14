import React from 'react';
import { cn } from '@/lib/utils';
import { CheckCircle2, Circle, ListFilter } from 'lucide-react';
import { KPI_DATA } from '../../data/kpiDefinitions';

interface KPIAppraisalProgressProps {
  appraisal: any;
  inputs: Record<string, string>;
  className?: string;
}

export const KPIAppraisalProgress = ({ appraisal, inputs, className }: KPIAppraisalProgressProps) => {
  const facultyKpis = KPI_DATA.filter(k => k.section <= 4);
  const totalKpis = facultyKpis.length;
  const completedKpis = facultyKpis.filter(k => inputs[k.code] && inputs[k.code] !== '').length;
  const progressPercent = Math.round((completedKpis / totalKpis) * 100);

  // Evidence tracking: Find KPIs with scores but no evidence
  const missingEvidenceKpis = facultyKpis.filter(k => {
    const kpiScore = appraisal?.kpiScores?.find((s: any) => s.kpiCode === k.code);
    return kpiScore && kpiScore.selfScore > 0 && (!kpiScore.evidenceFiles || kpiScore.evidenceFiles.length === 0);
  });

  const sections = [
    { id: 1, label: 'Teaching' },
    { id: 2, label: 'Research' },
    { id: 3, label: 'Outreach' },
    { id: 4, label: 'Service' },
  ];

  return (
    <div className={cn("bg-white border border-academic-border p-8 rounded-sm shadow-sm h-full flex flex-col", className)}>
      <div className="flex justify-between items-center mb-8">
        <div>
          <h3 className="font-serif text-xl font-bold text-academic-dark">KPI Completion</h3>
          <p className="text-[10px] text-academic-slate font-bold uppercase tracking-widest mt-1">Status of mandatory KPI inputs</p>
        </div>
        <div className="text-right">
          <span className="text-3xl font-serif font-black text-academic-dark">{completedKpis}</span>
          <span className="text-xs text-academic-slate font-bold ml-1">/ {totalKpis}</span>
        </div>
      </div>

      <div className="flex-1 space-y-6">
        <div className="relative h-2 bg-academic-paper rounded-full overflow-hidden border border-academic-border">
          <div
            className="absolute top-0 left-0 h-full bg-academic-dark transition-all duration-1000"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          {sections.map(section => {
            const sectionKpis = facultyKpis.filter(k => k.section === section.id);
            const sectionCompleted = sectionKpis.filter(k => inputs[k.code] && inputs[k.code] !== '').length;
            const isDone = sectionCompleted === sectionKpis.length;

            return (
              <div key={section.id} className="p-4 bg-academic-paper border border-academic-border rounded-sm">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-[10px] font-bold text-academic-dark uppercase tracking-wider">{section.label}</span>
                  {isDone ? <CheckCircle2 size={12} className="text-emerald-600" /> : <Circle size={12} className="text-academic-slate/30" />}
                </div>
                <div className="flex items-end justify-between">
                  <span className="text-lg font-serif font-bold text-academic-dark">{sectionCompleted} / {sectionKpis.length}</span>
                  <span className="text-[9px] font-bold text-academic-slate uppercase">{Math.round((sectionCompleted / sectionKpis.length) * 100)}%</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

    </div>
  );
};
