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
  schools: { id: string, name: string }[];
  departments: { id: string, name: string, schoolId: string }[];
  selectedYear: string;
  selectedSchool: string;
  selectedDept: string;
  onYearChange: (value: string) => void;
  onSchoolChange: (value: string) => void;
  onDeptChange: (value: string) => void;
}

export function ExecutiveFilters({ 
  years, 
  schools,
  departments, 
  selectedYear, 
  selectedSchool,
  selectedDept, 
  onYearChange, 
  onSchoolChange,
  onDeptChange 
}: ExecutiveFiltersProps) {
  return (
    <div className="flex flex-wrap items-center gap-4 bg-white p-4 border border-academic-border rounded-sm shadow-xl">
      <div className="flex items-center gap-2 text-academic-dark mr-1 border-r border-academic-border pr-4">
        <Filter size={14} className="text-academic-dark" />
        <span className="text-[9px] font-black uppercase tracking-[0.1em] whitespace-nowrap">Command Filters</span>
      </div>

      <div className="flex items-center gap-3">
        <span className="text-[9px] font-black text-academic-slate/60 uppercase tracking-widest whitespace-nowrap">Cycle</span>
        <Select value={selectedYear} onValueChange={onYearChange}>
          <SelectTrigger className="w-[130px] h-9 text-[10px] font-black uppercase tracking-wider border-academic-border bg-academic-paper/50 focus:ring-academic-dark rounded-sm transition-all hover:bg-white">
            <SelectValue placeholder="Year" />
          </SelectTrigger>
          <SelectContent className="rounded-sm border-academic-border">
            <SelectItem value="all" className="text-[10px] font-black uppercase tracking-wider">All Cycles</SelectItem>
            {years.map(y => (
              <SelectItem key={y} value={y} className="text-[10px] font-black uppercase tracking-wider">{y}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex items-center gap-3">
        <span className="text-[9px] font-black text-academic-slate/60 uppercase tracking-widest whitespace-nowrap">School</span>
        <Select value={selectedSchool} onValueChange={onSchoolChange}>
          <SelectTrigger className="w-[170px] h-9 text-[10px] font-black uppercase tracking-wider border-academic-border bg-academic-paper/50 focus:ring-academic-dark rounded-sm transition-all hover:bg-white">
            <SelectValue placeholder="All Schools" />
          </SelectTrigger>
          <SelectContent className="rounded-sm border-academic-border">
            <SelectItem value="all" className="text-[10px] font-black uppercase tracking-wider">All Schools</SelectItem>
            {schools.map(s => (
              <SelectItem key={s.id} value={s.id} className="text-[10px] font-black uppercase tracking-wider">{s.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {selectedSchool !== 'all' && (
        <div className="flex items-center gap-3 animate-in fade-in slide-in-from-left-2 duration-300">
          <span className="text-[9px] font-black text-academic-slate/60 uppercase tracking-widest whitespace-nowrap">Dept</span>
          <Select value={selectedDept} onValueChange={onDeptChange}>
            <SelectTrigger className="w-[200px] h-9 text-[10px] font-black uppercase tracking-wider border-academic-border bg-academic-paper/50 focus:ring-academic-dark rounded-sm transition-all hover:bg-white">
              <SelectValue placeholder="All Depts" />
            </SelectTrigger>
            <SelectContent className="rounded-sm border-academic-border">
              <SelectItem value="all" className="text-[10px] font-black uppercase tracking-wider">All Depts</SelectItem>
              {departments
                .filter(d => d.schoolId === selectedSchool)
                .map(d => (
                  <SelectItem key={d.id} value={d.id} className="text-[10px] font-black uppercase tracking-wider">{d.name}</SelectItem>
                ))
              }
            </SelectContent>
          </Select>
        </div>
      )}

    </div>
  );
}
