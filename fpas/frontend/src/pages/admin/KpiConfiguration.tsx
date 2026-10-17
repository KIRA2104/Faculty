import { useState, useEffect } from 'react';
import axios from 'axios';
import { DashboardLayout } from '../../components/dashboard/DashboardLayout';
import { 
  Edit3, 
  X,
  Loader2,
  Lock,
  Unlock,
  AlertCircle,
  Layers,
  Search
} from 'lucide-react';
import { Button } from '../../components/ui/button';
import { cn } from '../../lib/utils';
import { ADMIN_NAV_ITEMS } from '@/constants/navigation';


// --- Types ---
interface KPI {
  kpiCode: string;
  sectionNumber: number;
  name: string;
  description: string;
  maxMarks: number;
  formulaType: string;
  formulaConfig: any;
  isActive: boolean;
  targetDesignations: string[];
}

const DESIGNATIONS = ['Professor', 'AssociateProfessor', 'AssistantProfessor'];

export default function KpiConfiguration() {
  const [kpis, setKpis] = useState<KPI[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingKpi, setEditingKpi] = useState<KPI | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);
  const [search, setSearch] = useState('');

  // Fetch Data
  useEffect(() => {
    const fetchKpis = async () => {
      try {
        setLoading(true);
        const res = await axios.get('/api/admin/kpi-master');
        setKpis(res.data.kpis);
      } catch (err) {
        console.error('Failed to fetch KPI master', err);
      } finally {
        setLoading(false);
      }
    };
    fetchKpis();
  }, []);

  // --- Handlers ---
  const handleUpdateKpi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingKpi) return;
    setIsUpdating(true);
    try {
      const res = await axios.put(`/api/admin/kpi-master/${editingKpi.kpiCode}`, editingKpi);
      setKpis(prev => prev.map(item => item.kpiCode === res.data.kpi.kpiCode ? res.data.kpi : item));
      setEditingKpi(null);
    } catch (err) {
      alert("Failed to update KPI configuration");
    } finally {
      setIsUpdating(false);
    }
  };

  const toggleTargetDesignation = (desig: string) => {
    if (!editingKpi) return;
    const current = editingKpi.targetDesignations || [];
    const updated = current.includes(desig)
      ? current.filter(d => d !== desig)
      : [...current, desig];
    setEditingKpi({ ...editingKpi, targetDesignations: updated });
  };

  const filteredKpis = kpis.filter(k => 
    k.name.toLowerCase().includes(search.toLowerCase()) || 
    k.kpiCode.includes(search)
  ).sort((a, b) => {
    // Sort by Section then by Code
    if (a.sectionNumber !== b.sectionNumber) return a.sectionNumber - b.sectionNumber;
    return a.kpiCode.localeCompare(b.kpiCode, undefined, { numeric: true });
  });

  return (
    <DashboardLayout navItems={ADMIN_NAV_ITEMS}>

      {/* HEADER SECTION */}
      <div className="bg-white border-b border-academic-border mb-8 sticky top-0 z-10 shadow-sm">
        <div className="px-8 py-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div>
            <div className="flex items-center gap-3 mb-2 relative">
              {/* Watermark removed */}
              <div className="bg-mit-gradient p-2 rounded-sm shadow-lg relative z-10">
                <Layers className="text-white w-5 h-5" />
              </div>
              <h1 className="text-2xl font-black text-academic-dark uppercase tracking-tight relative z-10">
                KPI <span className="text-academic-gold">Configuration</span>
              </h1>
            </div>
            <p className="text-[10px] font-bold text-academic-slate uppercase tracking-widest flex items-center gap-2">
              <span className="w-8 h-[1px] bg-academic-gold/30"></span>
              Institutional Scoring & Weightage Master
            </p>
          </div>

          <div className="flex items-center gap-4 w-full md:w-auto">
            <div className="relative flex-1 md:w-80 group">
              <input 
                type="text" 
                placeholder="SEARCH APPRAISAL CRITERIA..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full bg-academic-paper border-2 border-academic-border px-6 py-3.5 text-[11px] font-black uppercase tracking-widest text-academic-dark focus:border-academic-gold outline-none transition-all placeholder:text-academic-slate/40 group-hover:border-academic-slate/30"
              />
              <Search className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-academic-slate/40 group-focus-within:text-academic-gold transition-colors" />
            </div>
            <div className="bg-academic-paper border-2 border-academic-border px-4 py-3 text-center min-w-[120px]">
              <div className="text-[9px] font-black uppercase tracking-widest text-academic-slate/60 mb-1">Metrics</div>
              <div className="text-lg font-black text-academic-dark leading-none">{kpis.length}</div>
            </div>
          </div>
        </div>
      </div>

      {/* KPI GRID */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 px-8 mb-12">
        {loading ? (
          Array(6).fill(0).map((_, i) => (
            <div key={i} className="h-64 bg-white border border-academic-border animate-pulse shadow-sm"></div>
          ))
        ) : filteredKpis.map((kpi) => (
          <div 
            key={kpi.kpiCode} 
            className={cn(
              "group bg-white border transition-all duration-500 hover:shadow-2xl relative flex flex-col",
              kpi.isActive ? "border-academic-border" : "border-red-100 opacity-75 grayscale-[0.5]"
            )}
          >
            {/* KPI Header */}
            <div className={cn(
              "p-6 border-b flex justify-between items-start transition-colors",
              kpi.isActive ? "bg-academic-paper group-hover:bg-white" : "bg-red-50"
            )}>
              <div className="flex flex-col">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-[10px] font-black uppercase text-academic-gold tracking-[0.2em] bg-white border border-academic-border px-2 py-0.5 rounded-sm shadow-sm">
                    SEC {kpi.sectionNumber}
                  </span>
                  <span className="text-[10px] font-black uppercase text-academic-slate/60 tracking-[0.2em]">
                    ID: {kpi.kpiCode}
                  </span>
                </div>
                <h3 className="font-sans text-xl font-black text-academic-dark leading-tight group-hover:text-academic-gold transition-colors uppercase tracking-tight">
                  {kpi.name}
                </h3>
              </div>
              <div className="flex flex-col items-end">
                <span className="text-2xl font-black text-academic-dark leading-none tracking-tighter">{kpi.maxMarks}</span>
                <span className="text-[9px] font-black uppercase text-academic-slate/40 tracking-widest mt-1">Weightage</span>
              </div>
            </div>

            {/* KPI Body */}
            <div className="p-6 flex-1 space-y-6">
              <p className="text-[11px] text-academic-slate/70 font-bold leading-relaxed line-clamp-3 min-h-[3rem] uppercase tracking-tight">
                {kpi.description || "NO INSTITUTIONAL DESCRIPTION REGISTERED FOR THIS METRIC."}
              </p>
              
              <div className="flex flex-wrap gap-1.5">
                {DESIGNATIONS.map(d => (
                  <span 
                    key={d} 
                    className={cn(
                      "text-[9px] font-black uppercase tracking-widest px-2.5 py-1.5 border rounded-sm transition-all",
                      kpi.targetDesignations?.includes(d) 
                        ? "bg-academic-dark text-white border-academic-dark shadow-md" 
                        : "bg-academic-paper text-academic-slate/40 border-academic-border"
                    )}
                  >
                    {d.replace(/([A-Z])/g, ' $1').trim()}
                  </span>
                ))}
              </div>
            </div>

            {/* KPI Footer / Actions */}
            <div className="p-4 bg-academic-paper/30 border-t border-academic-border flex justify-between items-center">
              <div className="flex items-center gap-2.5">
                <div className={cn(
                  "w-2 h-2 rounded-full",
                  kpi.isActive ? "bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.4)]" : "bg-red-500"
                )}></div>
                <span className={cn(
                  "text-[9px] font-black uppercase tracking-[0.25em]",
                  kpi.isActive ? "text-emerald-700" : "text-red-700"
                )}>{kpi.isActive ? 'ACTIVE CRITERION' : 'DISABLED'}</span>
              </div>
              
              <button 
                onClick={() => setEditingKpi(kpi)}
                className="flex items-center gap-2 px-5 py-2.5 bg-white border border-academic-border text-academic-dark text-[10px] font-black uppercase tracking-widest hover:border-academic-gold hover:text-academic-gold transition-all shadow-sm active:scale-95 group/btn"
              >
                <Edit3 size={12} className="group-hover/btn:rotate-12 transition-transform" /> TUNE PARAMETERS
              </button>
            </div>
            
            {!kpi.isActive && (
              <div className="absolute top-4 right-4 bg-red-600 text-white p-1.5 rounded-sm shadow-xl animate-pulse">
                <Lock size={12} />
              </div>
            )}
          </div>
        ))}
      </div>

      {/* EMPTY STATE */}
      {!loading && filteredKpis.length === 0 && (
        <div className="bg-white border border-academic-border p-20 text-center shadow-xl">
          <AlertCircle size={48} className="text-academic-slate/20 mx-auto mb-4" />
          <h2 className="font-serif text-2xl font-bold text-academic-dark italic">No matching KPIs found</h2>
          <p className="text-academic-slate text-sm mt-2">Try adjusting your search query or nomenclatures.</p>
        </div>
      )}

      {/* EDIT MODAL */}
      {editingKpi && (
        <div className="fixed inset-0 bg-academic-dark/90 backdrop-blur-md z-[60] flex items-center justify-center p-4">
          <div className="bg-white border border-academic-border w-full max-w-2xl shadow-[0_0_100px_rgba(0,0,0,0.5)] relative animate-in zoom-in-95 duration-300 flex flex-col max-h-[90vh]">
            <div className="p-10 border-b border-academic-border flex items-center justify-between bg-white">
              <div>
                <div className="flex items-center gap-3 mb-2">
                  <div className="bg-mit-gradient w-2 h-8"></div>
                  <h2 className="font-sans text-3xl font-black text-academic-dark uppercase tracking-tighter leading-none">Parameter <span className="text-academic-gold">Tuning</span></h2>
                </div>
                <p className="text-[10px] text-academic-slate font-black uppercase tracking-[0.3em] mt-3">Appraisal Criterion — KPI {editingKpi.kpiCode}</p>
              </div>
              <button 
                onClick={() => setEditingKpi(null)} 
                className="p-3 hover:bg-academic-paper rounded-sm text-academic-slate transition-colors border border-academic-border"
              >
                <X size={24} />
              </button>
            </div>
            
            <form onSubmit={handleUpdateKpi} className="flex-1 overflow-y-auto p-10 space-y-10">
              <div className="grid grid-cols-2 gap-8">
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-academic-slate">Metric Nomenclature</label>
                  <input 
                    className="w-full bg-academic-paper border-2 border-academic-border px-4 py-3.5 text-sm font-black uppercase tracking-tight text-academic-dark focus:border-academic-gold outline-none transition-all"
                    value={editingKpi.name}
                    onChange={(e) => setEditingKpi({...editingKpi, name: e.target.value})}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-academic-slate">Maximum Score (Weight)</label>
                  <input 
                    type="number"
                    className="w-full bg-academic-paper border-2 border-academic-border px-4 py-3.5 text-sm font-black tracking-tight text-academic-dark focus:border-academic-gold outline-none transition-all"
                    value={editingKpi.maxMarks}
                    onChange={(e) => setEditingKpi({...editingKpi, maxMarks: Number(e.target.value)})}
                  />
                </div>
              </div>

              <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-academic-slate">Criterion Description</label>
                <textarea 
                  className="w-full bg-academic-paper border-2 border-academic-border px-4 py-3.5 text-sm font-bold text-academic-dark focus:border-academic-gold outline-none transition-all min-h-[100px] resize-none"
                  value={editingKpi.description || ''}
                  onChange={(e) => setEditingKpi({...editingKpi, description: e.target.value})}
                />
              </div>

              <div className="space-y-4">
                <label className="text-[10px] font-black uppercase tracking-widest text-academic-slate block mb-4">Targeted Personnel Designations</label>
                <div className="flex flex-wrap gap-3">
                  {DESIGNATIONS.map(d => (
                    <button
                      type="button"
                      key={d}
                      onClick={() => toggleTargetDesignation(d)}
                      className={cn(
                        "px-6 py-3 border-2 text-[10px] font-black uppercase tracking-[0.2em] transition-all",
                        editingKpi.targetDesignations?.includes(d)
                          ? "bg-academic-dark text-white border-academic-dark shadow-xl"
                          : "bg-white text-academic-slate border-academic-border opacity-50 hover:opacity-100"
                      )}
                    >
                      {d.replace(/([A-Z])/g, ' $1').trim()}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-6 border-t border-academic-border flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <span className="text-[10px] font-black uppercase tracking-widest text-academic-slate">Criterion Status:</span>
                  <button
                    type="button"
                    onClick={() => setEditingKpi({...editingKpi, isActive: !editingKpi.isActive})}
                    className={cn(
                      "flex items-center gap-2 px-4 py-2 border-2 transition-all",
                      editingKpi.isActive 
                        ? "bg-emerald-50 border-emerald-500 text-emerald-700" 
                        : "bg-red-50 border-red-500 text-red-700"
                    )}
                  >
                    {editingKpi.isActive ? <Unlock size={14} /> : <Lock size={14} />}
                    <span className="text-[10px] font-black uppercase tracking-widest">{editingKpi.isActive ? 'ACTIVE' : 'DISABLED'}</span>
                  </button>
                </div>

                <div className="flex items-center gap-4">
                  <button 
                    type="button"
                    onClick={() => setEditingKpi(null)}
                    className="px-8 py-4 text-[10px] font-black uppercase tracking-widest text-academic-slate hover:text-academic-dark transition-colors"
                  >
                    Cancel
                  </button>
                  <Button 
                    type="submit"
                    disabled={isUpdating}
                    onClick={handleUpdateKpi}
                    className="bg-mit-gradient hover:bg-mit-gradient h-auto px-10 py-4 text-[11px] font-black uppercase tracking-[0.3em] text-white shadow-[0_10px_20px_rgba(99,25,118,0.3)] hover:shadow-[0_15px_30px_rgba(99,25,118,0.4)] transition-all hover:-translate-y-1 active:translate-y-0"
                  >
                    {isUpdating ? (
                      <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Committing...</>
                    ) : (
                      'COMMIT CHANGES'
                    )}
                  </Button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
