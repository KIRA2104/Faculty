import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select';
import { Filter } from 'lucide-react';

interface ExecutiveFiltersProps {
  years: string[];
  departments: { id: string, name: string }[];
  selectedYear: string;
  selectedDept: string;
  onYearChange: (value: string) => void;
  onDeptChange: (value: string) => void;
}

export function ExecutiveFilters({ 
  years, 
  departments, 
  selectedYear, 
  selectedDept, 
  onYearChange, 
  onDeptChange 
}: ExecutiveFiltersProps) {
  return (
    <div className="flex flex-wrap items-center gap-4 bg-white p-4 border border-academic-border rounded-sm shadow-sm">
      <div className="flex items-center gap-2 text-academic-slate mr-2">
        <Filter size={14} className="text-academic-gold" />
        <span className="text-[10px] font-bold uppercase tracking-widest">Global Audit Filters</span>
      </div>

      <div className="flex items-center gap-3">
        <span className="text-[10px] font-bold text-academic-slate uppercase">Year</span>
        <Select value={selectedYear} onValueChange={onYearChange}>
          <SelectTrigger className="w-[140px] h-9 text-xs font-bold border-academic-border focus:ring-academic-gold">
            <SelectValue placeholder="Academic Year" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Cycles</SelectItem>
            {years.map(y => (
              <SelectItem key={y} value={y}>{y}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex items-center gap-3">
        <span className="text-[10px] font-bold text-academic-slate uppercase">Department</span>
        <Select value={selectedDept} onValueChange={onDeptChange}>
          <SelectTrigger className="w-[200px] h-9 text-xs font-bold border-academic-border focus:ring-academic-gold">
            <SelectValue placeholder="All Departments" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Departments</SelectItem>
            {departments.map(d => (
              <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="ml-auto flex items-center gap-4">
        <div className="flex items-center gap-1.5 px-3 py-1 bg-academic-paper border border-academic-border rounded-full">
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></div>
          <span className="text-[9px] font-black text-academic-dark uppercase tracking-wider italic">Live Registry Feed</span>
        </div>
      </div>
    </div>
  );
}
