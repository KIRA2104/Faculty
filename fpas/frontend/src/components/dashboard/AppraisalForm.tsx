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
      <div className="p-6 border-b border-academic-border flex justify-between items-center bg-academic-paper/30">
        <div>
          <h3 className="font-serif text-lg font-bold text-academic-dark">{title}</h3>
          {subtitle && <p className="text-[10px] text-academic-slate mt-1 font-medium">{subtitle}</p>}
        </div>
        <div className="flex items-center gap-6">
          {actionItem}
          <span className="text-[10px] font-bold text-academic-gold uppercase tracking-[0.2em] hidden sm:inline">Personnel Record</span>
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
                    "px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-academic-slate",
                    col.className
                  )}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-academic-border">
            {data.length > 0 ? (
              data.map((item) => (
                <tr 
                  key={keyExtractor(item)}
                  onClick={() => onRowClick?.(item)}
                  className={cn(
                    "hover:bg-academic-paper transition-colors duration-200",
                    onRowClick && "cursor-pointer"
                  )}
                >
                  {columns.map((col, idx) => (
                    <td 
                      key={idx} 
                      className={cn("px-6 py-5 text-sm font-medium text-academic-dark", col.className)}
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
      
      <div className="p-4 border-t border-academic-border bg-academic-paper/30 flex justify-between items-center">
        <p className="text-[10px] text-academic-slate font-bold uppercase tracking-tighter">
          {pagination ? `Showing Page ${pagination.currentPage} of ${pagination.totalPages}` : 'End of Register'}
        </p>
        
        {pagination && pagination.totalPages > 1 && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => pagination.onPageChange(pagination.currentPage - 1)}
              disabled={pagination.currentPage === 1}
              className="px-3 py-1 text-[10px] font-bold uppercase tracking-widest border border-academic-border rounded-sm disabled:opacity-30 hover:bg-academic-paper transition-colors text-academic-dark"
            >
              Previous
            </button>
            <button
              onClick={() => pagination.onPageChange(pagination.currentPage + 1)}
              disabled={pagination.currentPage === pagination.totalPages}
              className="px-3 py-1 text-[10px] font-bold uppercase tracking-widest bg-academic-dark text-white rounded-sm disabled:opacity-30 hover:bg-academic-gold transition-colors"
            >
              Next
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
