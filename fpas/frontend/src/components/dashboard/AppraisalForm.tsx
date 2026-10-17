import { type ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface Column<T> {
  header: string;
  accessor: keyof T | ((item: T) => ReactNode);
  className?: string;
}

interface AppraisalFormProps<T> {
  title: string;
  subtitle?: string;
  data: T[];
  columns: Column<T>[];
  keyExtractor: (item: T) => string;
  className?: string;
  onRowClick?: (item: T) => void;
  actionItem?: ReactNode;
  pagination?: {
    currentPage: number;
    totalPages: number;
    onPageChange: (page: number) => void;
  };
  density?: 'default' | 'compact';
}

export function AppraisalForm<T>({ 
  title, 
  subtitle,
  data, 
  columns, 
  keyExtractor,
  className,
  onRowClick,
  actionItem,
  pagination,
  density = 'default'
}: AppraisalFormProps<T>) {
  const compact = density === 'compact';
  return (
    <div className={cn("bg-white border border-academic-border rounded-sm overflow-hidden shadow-sm", className)}>
      <div className={cn(
        'border-b border-academic-border bg-gradient-to-r from-academic-paper/50 to-white',
        compact ? 'px-6 py-5' : 'px-8 py-7 flex flex-wrap justify-between items-end gap-6'
      )}>
        <div className={cn('flex justify-between gap-4', compact ? 'items-start' : 'items-end')}>
          <div>
            <h3 className={cn(
              'font-sans text-academic-dark leading-tight',
              compact ? 'text-xl font-bold tracking-tight' : 'text-2xl font-black uppercase tracking-tighter'
            )}>{title}</h3>
            {subtitle && <p className={cn(
              'text-academic-slate/70 mt-1.5',
              compact ? 'text-xs' : 'text-[10px] font-black uppercase tracking-[0.3em]'
            )}>{subtitle}</p>}
          </div>
          <div className={cn(
            'items-center gap-2 px-3 py-1.5 bg-mit-gradient/5 rounded-sm border border-purple-100/50 group/badge',
            compact ? 'hidden sm:flex shrink-0' : 'hidden sm:flex'
          )}>
            <div className="w-1.5 h-1.5 rounded-full bg-mit-gradient animate-pulse"></div>
            <span className="text-[9px] font-black text-academic-dark uppercase tracking-[0.16em]">Verified Appraisal Records</span>
          </div>
        </div>
        {actionItem && <div className={cn(compact && 'mt-4 border-t border-academic-border pt-4')}>{actionItem}</div>}
      </div>
      
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-academic-border bg-academic-paper/50">
              {columns.map((col, idx) => (
                <th 
                  key={idx} 
                  className={cn(
                    compact ? 'px-6 py-3.5' : 'px-8 py-5',
                    'text-[10px] font-black uppercase tracking-[0.2em] text-academic-slate/60',
                    col.className
                  )}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-academic-border/60">
            {data.length > 0 ? (
              data.map((item) => (
                <tr 
                  key={keyExtractor(item)}
                  onClick={() => onRowClick?.(item)}
                  className={cn(
                    "hover:bg-academic-paper/30 transition-all duration-300 group/row",
                    onRowClick && "cursor-pointer"
                  )}
                >
                  {columns.map((col, idx) => (
                    <td 
                      key={idx} 
                      className={cn(compact ? 'px-6 py-4' : 'px-8 py-6', 'text-[13px] font-bold text-academic-dark transition-all', col.className)}
                    >
                      {typeof col.accessor === 'function' 
                        ? col.accessor(item) 
                        : (item[col.accessor] as ReactNode)}
                    </td>
                  ))}
                </tr>
              ))
            ) : (
              <tr>
                <td 
                  colSpan={columns.length} 
                  className="px-6 py-12 text-center text-sm italic text-academic-slate"
                >
                  No records found matching your current filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      
      <div className={cn('border-t border-academic-border bg-academic-paper/50 flex flex-wrap justify-between items-center gap-4', compact ? 'px-6 py-4' : 'px-8 py-6')}>
        <p className="text-[10px] text-academic-slate/60 font-black uppercase tracking-[0.2em]">
          {pagination ? `Page ${pagination.currentPage} of ${pagination.totalPages}` : 'All appraisal records shown'}
        </p>
        
        {pagination && pagination.totalPages > 1 && (
          <div className="flex items-center gap-4">
            <button
              onClick={() => pagination.onPageChange(pagination.currentPage - 1)}
              disabled={pagination.currentPage === 1}
              className="px-5 py-2.5 text-[10px] font-black uppercase tracking-widest border border-academic-border rounded-sm disabled:opacity-30 hover:bg-white transition-all text-academic-dark shadow-sm bg-white/50 active:scale-95"
            >
              Previous
            </button>
            <button
              onClick={() => pagination.onPageChange(pagination.currentPage + 1)}
              disabled={pagination.currentPage === pagination.totalPages}
              className="px-6 py-2.5 text-[10px] font-black uppercase tracking-[0.15em] bg-mit-gradient text-white rounded-sm disabled:opacity-30 hover:shadow-lg hover:shadow-purple-600/20 transition-all shadow-md active:scale-95"
            >
              Next Page
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
