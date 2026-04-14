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
  return (
    <div className={cn(
      "bg-white border border-academic-border p-6 rounded-sm shadow-[4px_4px_0px_0px_rgba(226,232,240,1)] hover:shadow-none transition-all duration-300 group",
      className
    )}>
      <div className="flex justify-between items-start mb-4">
        <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-academic-gold">
          {label}
        </span>
        {Icon && (
          <div className="p-2 bg-academic-paper rounded-full group-hover:bg-academic-dark group-hover:text-white transition-colors duration-300">
            <Icon size={16} />
          </div>
        )}
      </div>
      
      <div className="flex items-baseline gap-2">
        <span className="text-4xl font-serif font-black text-academic-dark">
          {value}
        </span>
        {subValue && (
          <span className="text-xs font-medium text-academic-slate">
            {subValue}
          </span>
        )}
      </div>

      {trend && (
        <div className={cn(
          "mt-4 text-[10px] font-bold flex items-center gap-1",
          trend === 'up' ? "text-emerald-600" : trend === 'down' ? "text-rose-600" : "text-academic-slate"
        )}>
          {trend === 'up' ? '↗' : trend === 'down' ? '↘' : '→'}
          <span className="uppercase tracking-wider">
            {trend === 'up' ? 'Above Average' : trend === 'down' ? 'Requires Review' : 'Consistent'}
          </span>
        </div>
      )}
    </div>
  );
};
