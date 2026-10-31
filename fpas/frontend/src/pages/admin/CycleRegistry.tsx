import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { DashboardLayout } from '../../components/dashboard/DashboardLayout';
import { 
  Calendar, 
  Plus, 
  Search, 
  Clock, 
  ShieldCheck, 
  AlertCircle,
  Edit3,
  CheckCircle2,
  Database
} from 'lucide-react';
import { Button } from '../../components/ui/button';
import { cn } from '../../lib/utils';
import { ADMIN_NAV_ITEMS } from '@/constants/navigation';
import { CreateCycleModal } from '@/components/dashboard/CreateCycleModal';
import { format } from 'date-fns';

interface Cycle {
  id: string;
  academicYear: string;
  startDate: string;
  selfDeadline: string;
  hodDeadline: string;
  deanDeadline: string;
  status: 'OPEN' | 'REVIEW' | 'CLOSED' | 'LOCKED';
}

export default function CycleRegistry() {
  const [cycles, setCycles] = useState<Cycle[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [cycleToEdit, setCycleToEdit] = useState<Cycle | null>(null);

  const fetchCycles = useCallback(async () => {
    try {
      setLoading(true);
      const res = await axios.get('/api/admin/cycles');
      setCycles(res.data.cycles);
    } catch (err) {
      console.error('Failed to fetch appraisal cycles', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCycles();
  }, [fetchCycles]);

  const filteredCycles = cycles.filter(c => 
    c.academicYear.toLowerCase().includes(search.toLowerCase())
  );
  const isDeadlinePassed = (value: string) => {
    const deadline = new Date(value);
    const endOfDayUtc = Date.UTC(deadline.getUTCFullYear(), deadline.getUTCMonth(), deadline.getUTCDate(), 23, 59, 59, 999);
    return Date.now() > endOfDayUtc;
  };

  return (
    <DashboardLayout navItems={ADMIN_NAV_ITEMS}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-in fade-in duration-700">
        
        {/* HEADER */}
        <div className="mb-12 flex flex-col md:flex-row md:items-end justify-between gap-8 border-b border-academic-border pb-10">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.4em] text-academic-slate/40 mb-3 italic">University Intelligence Hub — Temporal Governance</p>
            <h1 className="font-sans text-5xl font-black text-academic-dark uppercase tracking-tighter leading-none">Appraisal Cycles</h1>
            <div className="flex items-center gap-4 mt-6">
              <span className="flex items-center gap-2 px-3 py-1 bg-academic-paper border border-academic-border rounded-sm text-[9px] font-black uppercase tracking-widest text-academic-dark">
                <Database size={12} className="text-academic-dark/40" /> Active Master Record
              </span>
            </div>
          </div>

          <Button 
            onClick={() => setIsModalOpen(true)}
            className="bg-mit-gradient hover:opacity-90 text-white font-black uppercase tracking-[0.2em] text-[10px] h-14 px-10 rounded-sm shadow-xl transition-all duration-500 flex items-center gap-3 border-none active:scale-95"
          >
            <Plus size={18} /> Initialize New Cycle
          </Button>
        </div>

        {/* SEARCH & FILTERS */}
        <div className="bg-white border border-academic-border p-6 mb-10 flex flex-wrap items-center justify-between gap-6 shadow-xl rounded-sm group hover:border-academic-dark transition-all duration-500">
          <div className="flex flex-1 min-w-[400px] items-center relative">
            <Search className="absolute left-4 text-academic-slate/30 group-focus-within:text-academic-dark transition-colors" size={18} />
            <input 
              type="text" 
              placeholder="Filter cycles by Academic Year..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-12 pr-6 py-4 bg-academic-paper/40 border border-academic-border focus:border-academic-dark focus:bg-white focus:outline-none text-sm font-black uppercase tracking-tight text-academic-dark transition-all placeholder:text-academic-slate/40 rounded-sm"
            />
          </div>
        </div>

        {/* REGISTRY LIST */}
        <div className="space-y-6">
          {loading ? (
            Array(3).fill(0).map((_, i) => (
              <div key={i} className="h-40 bg-white border border-academic-border animate-pulse shadow-sm rounded-sm"></div>
            ))
          ) : filteredCycles.length === 0 ? (
            <div className="bg-white border border-academic-border p-20 text-center shadow-xl rounded-sm">
              <Calendar size={48} className="text-academic-slate/20 mx-auto mb-4" />
              <h2 className="font-serif text-2xl font-bold text-academic-dark italic">No cycles registered</h2>
              <p className="text-academic-slate text-xs uppercase tracking-widest font-bold mt-2">Initialize your first appraisal cycle to begin data collection.</p>
            </div>
          ) : (
            filteredCycles.map((cycle) => (
              <div key={cycle.id} className="bg-white border border-academic-border hover:border-academic-dark transition-all duration-500 shadow-lg hover:shadow-2xl rounded-sm overflow-hidden group">
                <div className="flex flex-col lg:flex-row">
                  {/* Left Section: Identity */}
                  <div className="p-8 lg:w-1/4 border-b lg:border-b-0 lg:border-r border-academic-border bg-academic-paper/20 group-hover:bg-white transition-colors">
                    <div className="text-[10px] font-black uppercase tracking-widest text-academic-slate/60 mb-2">Academic Year</div>
                    <div className="text-3xl font-black text-academic-dark uppercase tracking-tighter mb-4">{cycle.academicYear}</div>
                    {!['CLOSED', 'LOCKED'].includes(cycle.status) && isDeadlinePassed(cycle.selfDeadline) && (
                      <div className="mt-3 flex items-start gap-2 text-[10px] font-bold leading-relaxed text-amber-800">
                        <AlertCircle size={13} className="mt-0.5 shrink-0" />
                        Faculty submissions closed · deadline passed
                      </div>
                    )}
                  </div>

                  {/* Middle Section: Deadlines */}
                  <div className="p-8 flex-1 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 bg-white">
                    <div className="space-y-1">
                      <div className="text-[9px] font-black uppercase tracking-widest text-academic-slate/60 flex items-center gap-2">
                        <Clock size={10} /> COMMENCEMENT
                      </div>
                      <div className="text-sm font-black text-academic-dark">{format(new Date(cycle.startDate), 'dd MMM yyyy')}</div>
                    </div>
                    <div className="space-y-1">
                      <div className="text-[9px] font-black uppercase tracking-widest text-academic-slate/60 flex items-center gap-2">
                        <AlertCircle size={10} className="text-academic-gold" /> SELF-APPRAISAL
                      </div>
                      <div className={cn('text-sm font-black', isDeadlinePassed(cycle.selfDeadline) ? 'text-amber-800' : 'text-academic-dark')}>{format(new Date(cycle.selfDeadline), 'dd MMM yyyy')}</div>
                    </div>
                    <div className="space-y-1">
                      <div className="text-[9px] font-black uppercase tracking-widest text-academic-slate/60 flex items-center gap-2">
                        <ShieldCheck size={10} className="text-academic-gold" /> HOD REVIEW
                      </div>
                      <div className="text-sm font-black text-academic-dark">{format(new Date(cycle.hodDeadline), 'dd MMM yyyy')}</div>
                    </div>
                    <div className="space-y-1">
                      <div className="text-[9px] font-black uppercase tracking-widest text-academic-slate/60 flex items-center gap-2">
                        <CheckCircle2 size={10} className="text-academic-gold" /> DEAN APPROVAL
                      </div>
                      <div className="text-sm font-black text-academic-dark">{format(new Date(cycle.deanDeadline), 'dd MMM yyyy')}</div>
                    </div>
                  </div>

                  {/* Right Section: Control */}
                  <div className="p-8 lg:w-1/5 border-t lg:border-t-0 lg:border-l border-academic-border bg-academic-paper/10 flex flex-col justify-center">
                    <button
                      disabled={['CLOSED', 'LOCKED'].includes(cycle.status)}
                      title={['CLOSED', 'LOCKED'].includes(cycle.status) ? 'Configuration is locked after cycle closure' : undefined}
                      onClick={() => { setCycleToEdit(cycle); setIsModalOpen(true); }}
                      className="flex items-center justify-center gap-2 w-full py-2.5 border border-academic-border text-[9px] font-black uppercase tracking-widest text-academic-slate hover:text-academic-dark hover:bg-white transition-all disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-academic-slate"
                    >
                      <Edit3 size={12} /> Edit Configuration
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <CreateCycleModal 
        isOpen={isModalOpen}
        cycle={cycleToEdit}
        onClose={() => { setIsModalOpen(false); setCycleToEdit(null); }}
        onSuccess={() => { setCycleToEdit(null); void fetchCycles(); }}
      />
    </DashboardLayout>
  );
}
