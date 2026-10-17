import { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface MetricTileProps {
  label: string;
  value: string | number;
  subValue?: string;
  icon?: LucideIcon;
  className?: string;
}

export const MetricTile = ({ label, value, subValue, icon: Icon, className }: MetricTileProps) => {
  const normalizedLabel = label.toLowerCase();
  const tone = normalizedLabel.includes('required') || normalizedLabel.includes('awaiting') || normalizedLabel.includes('queue')
    ? 'border-l-rose-700'
    : normalizedLabel.includes('final') || normalizedLabel.includes('completed') || normalizedLabel.includes('compliance')
      ? 'border-l-emerald-700'
      : normalizedLabel.includes('audit') || normalizedLabel.includes('log')
        ? 'border-l-amber-700'
        : 'border-l-academic-dark';

  return (
    <article className={cn(
      'group relative min-h-[144px] overflow-hidden border border-academic-border border-l-[3px] bg-white px-5 py-4 transition-colors hover:bg-academic-paper/40',
      tone,
      className
    )}>
      <div className="flex items-start justify-between gap-3">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-academic-slate">{label}</p>
        {Icon && <Icon aria-hidden="true" size={17} strokeWidth={1.7} className="shrink-0 text-academic-slate/70" />}
      </div>

      <div className="mt-4 flex items-end justify-between gap-4">
        <p className="font-serif text-[40px] leading-none tracking-tight tabular-nums text-academic-dark">{value}</p>
      </div>

      {subValue && <p className="mt-3 border-t border-academic-border pt-2 text-[11px] leading-4 text-academic-slate">{subValue}</p>}
    </article>
  );
};
