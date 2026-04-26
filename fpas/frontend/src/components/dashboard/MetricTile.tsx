import { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface MetricTileProps {
  label: string;
  value: string | number;
  subValue?: string;
  icon?: LucideIcon;
  trend?: 'up' | 'down' | 'neutral';
  className?: string;
}

export const MetricTile = ({ 
  label, 
  value, 
  subValue, 
  icon: Icon, 
  trend,
  className 
}: MetricTileProps) => {
  const getThemeColor = () => {
    const l = label.toLowerCase();
    if (l.includes('faculty') || l.includes('registry')) return 'text-indigo-600 bg-indigo-50';
    if (l.includes('audit') || l.includes('required')) return 'text-amber-600 bg-amber-50';
    if (l.includes('finalized') || l.includes('locked')) return 'text-emerald-600 bg-emerald-50';
    if (l.includes('awaiting') || l.includes('hod')) return 'text-blue-600 bg-blue-50';
    return 'text-academic-gold bg-academic-paper';
  };

  const theme = getThemeColor();

  return (
    <div className={cn(
      "bg-glass p-6 rounded-xl transition-all duration-500 group relative overflow-hidden hover:-translate-y-1 hover:shadow-xl",
      className
    )}>
      {/* Subtle background decoration */}
      <div className="absolute -right-4 -top-4 w-24 h-24 bg-gradient-to-br from-academic-gold/5 to-transparent rounded-full blur-2xl group-hover:from-academic-gold/10 transition-all duration-500"></div>
      
      <div className="flex justify-between items-start mb-6 relative z-10">
        <div className="flex flex-col">
          <span className="text-[9px] font-black uppercase tracking-[0.25em] text-academic-slate mb-1">
            {label}
          </span>
          <div className="h-0.5 w-8 bg-academic-gold/30 group-hover:w-12 transition-all duration-500"></div>
        </div>
        {Icon && (
          <div className={cn(
            "p-2.5 rounded-lg transition-all duration-500 group-hover:scale-110 group-hover:rotate-3",
            theme
          )}>
            <Icon size={18} />
          </div>
        )}
      </div>
      
      <div className="flex items-baseline gap-2 relative z-10">
        <span className="text-3xl font-serif font-black text-academic-dark tracking-tight">
          {value}
        </span>
        {subValue && (
          <span className="text-xs font-bold text-academic-slate opacity-60">
            {subValue}
          </span>
        )}
      </div>

      {trend && (
        <div className={cn(
          "mt-5 text-[10px] font-bold flex items-center gap-1.5 py-1 px-2.5 rounded-full w-fit",
          trend === 'up' ? "bg-emerald-50 text-emerald-600" : trend === 'down' ? "bg-rose-50 text-rose-600" : "bg-academic-paper text-academic-slate"
        )}>
          <span className="text-sm leading-none">{trend === 'up' ? '↗' : trend === 'down' ? '↘' : '→'}</span>
          <span className="uppercase tracking-widest text-[8px]">
            {trend === 'up' ? 'Above Average' : trend === 'down' ? 'Requires Review' : 'Consistent'}
          </span>
        </div>
      )}
    </div>
  );
};
