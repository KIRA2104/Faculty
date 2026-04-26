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
  pagination
}: AppraisalFormProps<T>) {
  return (
    <div className={cn("bg-white border border-academic-border rounded-sm overflow-hidden shadow-sm", className)}>
      <div className="px-8 py-7 border-b border-academic-border flex flex-wrap justify-between items-end gap-6 bg-gradient-to-r from-academic-paper/50 to-white">
        <div>
          <h3 className="font-sans text-2xl font-black text-academic-dark uppercase tracking-tighter leading-none">{title}</h3>
          {subtitle && <p className="text-[10px] text-academic-slate/60 mt-2 font-black uppercase tracking-[0.3em]">{subtitle}</p>}
        </div>
        <div className="flex items-center gap-6">
          {actionItem}
          <div className="hidden sm:flex items-center gap-2 px-4 py-1.5 bg-mit-gradient/5 rounded-sm border border-purple-100/50 group/badge">
            <div className="w-1.5 h-1.5 rounded-full bg-mit-gradient animate-pulse"></div>
            <span className="text-[10px] font-black text-academic-dark uppercase tracking-[0.2em]">Verified Registry</span>
          </div>
        </div>
      </div>
      
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-academic-border bg-academic-paper/50">
              {columns.map((col, idx) => (
                <th 
                  key={idx} 
                  className={cn(
                    "px-8 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-academic-slate/60",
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
                      className={cn("px-8 py-6 text-[13px] font-bold text-academic-dark transition-all", col.className)}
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
      
      <div className="px-8 py-6 border-t border-academic-border bg-academic-paper/50 flex flex-wrap justify-between items-center gap-4">
        <p className="text-[10px] text-academic-slate/60 font-black uppercase tracking-[0.2em]">
          {pagination ? `Page ${pagination.currentPage} of ${pagination.totalPages}` : 'Registry Complete'}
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
