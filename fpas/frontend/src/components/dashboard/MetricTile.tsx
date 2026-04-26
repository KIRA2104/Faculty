import { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Sparkline } from './ExecutiveCharts';

interface MetricTileProps {
  label: string;
  value: string | number;
  subValue?: string;
  icon?: LucideIcon;
  trend?: 'up' | 'down' | 'neutral';
  trendData?: number[];
  className?: string;
}

export const MetricTile = ({ 
  label, 
  value, 
  subValue, 
  icon: Icon, 
  trend,
  trendData,
  className 
}: MetricTileProps) => {
  const getThemeStyles = () => {
    const l = label.toLowerCase();
    if (l.includes('faculty') || l.includes('registry')) return {
      icon: 'text-indigo-600 bg-indigo-50 border-indigo-100',
      glow: 'from-indigo-500/10 to-transparent',
      chart: '#4F46E5'
    };
    if (l.includes('audit') || l.includes('required')) return {
      icon: 'text-amber-600 bg-amber-50 border-amber-100',
      glow: 'from-amber-500/10 to-transparent',
      chart: '#D97706'
    };
    if (l.includes('finalized') || l.includes('locked')) return {
      icon: 'text-emerald-600 bg-emerald-50 border-emerald-100',
      glow: 'from-emerald-500/10 to-transparent',
      chart: '#10B981'
    };
    if (l.includes('awaiting') || l.includes('hod')) return {
      icon: 'text-rose-600 bg-rose-50 border-rose-100',
      glow: 'from-rose-500/10 to-transparent',
      chart: '#E11D48'
    };
    if (l.includes('compliance') || l.includes('rate')) return {
      icon: 'text-blue-600 bg-blue-50 border-blue-100',
      glow: 'from-blue-500/10 to-transparent',
      chart: '#2563EB'
    };
    return {
      icon: 'text-academic-dark bg-academic-paper border-academic-border',
      glow: 'from-academic-gold/5 to-transparent',
      chart: '#D97706'
    };
  };

  const theme = getThemeStyles();

  return (
    <div className={cn(
      "bg-white p-7 rounded-sm border border-academic-border/60 transition-all duration-700 group relative overflow-hidden hover:-translate-y-2 hover:shadow-[0_20px_50px_rgba(0,0,0,0.08)] hover:border-academic-gold/20",
      className
    )}>
      {/* Pulse effect for actionable items */}
      {trend === 'down' && (
        <div className="absolute top-0 right-0 p-2">
          <div className="w-2 h-2 bg-rose-500 rounded-full animate-ping"></div>
        </div>
      )}

      {/* Premium Background Mesh */}
      <div className={cn(
        "absolute -right-20 -top-20 w-64 h-64 bg-gradient-to-br blur-[80px] opacity-0 group-hover:opacity-100 transition-opacity duration-1000 pointer-events-none",
        theme.glow
      )}></div>
      
      <div className="flex justify-between items-start mb-6 relative z-10">
        <div className="flex flex-col">
          <span className="text-[9px] font-black uppercase tracking-[0.3em] text-academic-slate/50 mb-2 group-hover:text-academic-dark transition-colors duration-500">
            {label}
          </span>
          <div className="h-[2px] w-4 bg-academic-gold/30 group-hover:w-12 group-hover:bg-academic-gold transition-all duration-700 rounded-full"></div>
        </div>
        {Icon && (
          <div className={cn(
            "p-3 rounded-sm border transition-all duration-700 group-hover:scale-110 group-hover:shadow-md",
            theme.icon
          )}>
            <Icon size={18} />
          </div>
        )}
      </div>
      
      <div className="flex items-end justify-between gap-4 relative z-10">
        <div className="flex items-baseline gap-2">
          <span className="text-5xl font-serif italic text-academic-dark tracking-tighter group-hover:scale-[1.02] transition-transform duration-500 origin-left">
            {value}
          </span>
          {subValue && (
            <span className="text-xs font-black text-academic-slate opacity-40 uppercase tracking-widest">
              {subValue}
            </span>
          )}
        </div>
        
        {trendData && (
          <div className="w-24 opacity-40 group-hover:opacity-100 transition-opacity duration-700 mb-2">
            <Sparkline data={trendData} color={theme.chart} />
          </div>
        )}
      </div>

      {trend && !trendData && (
        <div className={cn(
          "mt-6 text-[9px] font-black flex items-center gap-2 py-1.5 px-3 rounded-full w-fit border transition-all duration-500",
          trend === 'up' ? "bg-emerald-50/50 text-emerald-600 border-emerald-100" : 
          trend === 'down' ? "bg-rose-50/50 text-rose-600 border-rose-100" : 
          "bg-academic-paper text-academic-slate border-academic-border"
        )}>
          <span className="text-xs leading-none">{trend === 'up' ? '↗' : trend === 'down' ? '↘' : '→'}</span>
          <span className="uppercase tracking-[0.15em]">
            {trend === 'up' ? 'Above Average' : trend === 'down' ? 'Action Required' : 'Consistent'}
          </span>
        </div>
      )}

      {/* Subtle bottom progress bar for percentage values */}
      {(typeof value === 'string' && value.endsWith('%')) && (
        <div className="absolute bottom-0 left-0 right-0 h-[3px] bg-academic-paper">
          <div 
            className="h-full bg-academic-gold transition-all duration-1000 ease-out" 
            style={{ width: value }}
          />
        </div>
      )}
    </div>
  );
};
