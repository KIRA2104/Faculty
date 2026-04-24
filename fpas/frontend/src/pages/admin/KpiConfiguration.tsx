import { useState, useEffect } from 'react';
import axios from 'axios';
import { DashboardLayout } from '../../components/dashboard/DashboardLayout';
import { 
  Users, 
  Settings,
  Edit3, 
  CheckCircle2, 
  X,
  Loader2,
  Lock,
  Unlock,
  AlertCircle,
  FileText
} from 'lucide-react';
import { Button } from '../../components/ui/button';
import { cn } from '../../lib/utils';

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

const NAV_ITEMS = [
  { label: 'Executive Intelligence', href: '/admin/dashboard', icon: Users },
  { label: 'Personnel Audit', href: '/admin/faculty', icon: Users },
  { label: 'Cycle Registry', href: '/admin/cycles', icon: Users },
  { label: 'KPI configuration', href: '/admin/kpi-master', icon: Settings },
];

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
    <DashboardLayout navItems={NAV_ITEMS}>
      {/* HEADER SECTION */}
      <div className="mb-8 animate-in fade-in slide-in-from-left-4 duration-700">
        <h1 className="font-serif text-4xl font-black text-academic-dark italic tracking-tight">KPI Configuration Ecosystem</h1>
        <p className="text-academic-slate text-[10px] font-bold uppercase tracking-[0.25em] mt-3 flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-academic-gold animate-pulse"></span> Dynamic Metric Management & Regulatory Control
        </p>
      </div>

      {/* FILTER BAR */}
      <div className="bg-white border border-academic-border p-4 mb-8 flex items-center gap-4 shadow-sm">
        <div className="flex-1 relative">
          <input 
            type="text" 
            placeholder="Search KPIs by code or nomenclature..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-4 pr-4 py-2 bg-academic-paper/30 border border-academic-border focus:border-academic-gold focus:outline-none text-sm font-medium text-academic-dark transition-all font-serif italic"
          />
        </div>
        <div className="text-[10px] font-black uppercase text-academic-slate tracking-widest px-4">
          Total Metrics: <span className="text-academic-dark">{kpis.length}</span>
        </div>
      </div>

      {/* KPI GRID */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {loading ? (
          Array(6).fill(0).map((_, i) => (
            <div key={i} className="h-48 bg-white border border-academic-border animate-pulse shadow-sm"></div>
          ))
        ) : filteredKpis.map((kpi) => (
          <div 
            key={kpi.kpiCode} 
            className={cn(
              "group bg-white border transition-all duration-300 hover:shadow-xl relative flex flex-col",
              kpi.isActive ? "border-academic-border" : "border-red-100 opacity-75 grayscale-[0.5]"
            )}
          >
            {/* KPI Header */}
            <div className={cn(
              "p-4 border-b flex justify-between items-start",
              kpi.isActive ? "bg-academic-paper border-academic-border" : "bg-red-50 border-red-100"
            )}>
              <div className="flex flex-col">
                <span className="text-[10px] font-black uppercase text-academic-slate tracking-widest mb-1">
                  Section {kpi.sectionNumber} — KPI {kpi.kpiCode}
                </span>
                <h3 className="font-serif text-lg font-bold text-academic-dark leading-tight group-hover:text-academic-gold transition-colors">
                  {kpi.name}
                </h3>
              </div>
              <div className="flex flex-col items-end">
                <span className="text-lg font-black text-academic-dark leading-none">{kpi.maxMarks}</span>
                <span className="text-[8px] font-bold uppercase text-academic-slate tracking-tighter">Max Marks</span>
              </div>
            </div>

            {/* KPI Body */}
            <div className="p-4 flex-1 space-y-4">
              <p className="text-xs text-academic-slate font-serif italic line-clamp-2 min-h-[2.5rem]">
                {kpi.description || "No registry description provided for this metric."}
              </p>
              
              <div className="flex flex-wrap gap-1">
                {DESIGNATIONS.map(d => (
                  <span 
                    key={d} 
                    className={cn(
                      "text-[8px] font-black uppercase tracking-tighter px-2 py-0.5 border",
                      kpi.targetDesignations?.includes(d) 
                        ? "bg-academic-dark text-white border-academic-dark" 
                        : "bg-white text-academic-slate border-academic-border opacity-30"
                    )}
                  >
                    {d.replace(/([A-Z])/g, ' $1').trim()}
                  </span>
                ))}
              </div>
            </div>

            {/* KPI Footer / Actions */}
            <div className="p-3 bg-academic-paper/50 border-t border-academic-border flex justify-between items-center">
              <div className="flex items-center gap-2">
                <div className={cn(
                  "w-1.5 h-1.5 rounded-full",
                  kpi.isActive ? "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]" : "bg-red-500"
                )}></div>
                <span className={cn(
                  "text-[8px] font-black uppercase tracking-[0.2em]",
                  kpi.isActive ? "text-emerald-700" : "text-red-700"
                )}>{kpi.isActive ? 'Valid Metric' : 'Disabled'}</span>
              </div>
              
              <button 
                onClick={() => setEditingKpi(kpi)}
                className="flex items-center gap-2 px-3 py-1.5 bg-white border border-academic-border text-academic-dark text-[10px] font-bold uppercase tracking-widest hover:bg-academic-dark hover:text-white transition-all shadow-sm active:scale-95"
              >
                <Edit3 size={12} /> Configure
              </button>
            </div>
            
            {!kpi.isActive && (
              <div className="absolute top-2 right-2 bg-red-600 text-white p-1 rounded-sm shadow-lg">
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
        <div className="fixed inset-0 bg-academic-dark/95 backdrop-blur-sm z-[60] flex items-center justify-center p-4">
          <div className="bg-white border border-academic-border w-full max-w-2xl shadow-2xl relative animate-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]">
            <div className="p-6 border-b border-academic-border flex items-center justify-between bg-academic-paper">
              <div>
                <h2 className="font-serif text-2xl font-black text-academic-dark italic">Regulatory Metric Tuning</h2>
                <p className="text-[10px] text-academic-slate font-bold uppercase tracking-widest mt-1">Personnel Ledger Control — KPI {editingKpi.kpiCode}</p>
              </div>
              <button onClick={() => setEditingKpi(null)} className="p-2 hover:bg-white text-academic-slate">
                <X size={20} />
              </button>
            </div>
            
            <form onSubmit={handleUpdateKpi} className="flex-1 overflow-y-auto p-8 space-y-8">
              {/* Basic Meta */}
              <div className="space-y-4">
                <div className="flex items-center gap-3 border-b border-academic-border/30 pb-2">
                  <FileText size={16} className="text-academic-gold" />
                  <h3 className="text-[10px] font-black uppercase tracking-widest text-academic-slate">Identification & Content</h3>
                </div>
                
                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[9px] font-black text-academic-slate uppercase tracking-widest italic">KPI Nomenclature (Display Name)</label>
                    <input 
                      type="text" 
                      value={editingKpi.name}
                      onChange={(e) => setEditingKpi({...editingKpi, name: e.target.value})}
                      className="w-full bg-academic-paper/30 border border-academic-border p-3 text-sm font-medium focus:outline-none focus:border-academic-gold font-serif"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[9px] font-black text-academic-slate uppercase tracking-widest italic">Maximum Weightage Marks</label>
                    <input 
                      type="number" 
                      value={editingKpi.maxMarks}
                      onChange={(e) => setEditingKpi({...editingKpi, maxMarks: parseFloat(e.target.value)})}
                      className="w-full bg-academic-paper/30 border border-academic-border p-3 text-sm font-black focus:outline-none focus:border-academic-gold text-academic-dark"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[9px] font-black text-academic-slate uppercase tracking-widest italic text-academic-gold">Ledger Guidance / Detailed Description</label>
                  <textarea 
                    value={editingKpi.description || ''}
                    onChange={(e) => setEditingKpi({...editingKpi, description: e.target.value})}
                    rows={3}
                    className="w-full bg-academic-paper/30 border border-academic-border p-4 text-xs font-serif italic text-academic-dark focus:outline-none focus:border-academic-gold resize-none"
                    placeholder="Provide guidance to faculty on how to fill this KPI..."
                  />
                </div>
              </div>

              {/* Assignments */}
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-academic-border/30 pb-2">
                  <div className="flex items-center gap-3">
                    <Users size={16} className="text-academic-gold" />
                    <h3 className="text-[10px] font-black uppercase tracking-widest text-academic-slate">Visibility & Role Assignment</h3>
                  </div>
                </div>
                
                <div className="bg-academic-paper p-6 border border-academic-border/50">
                  <p className="text-[10x] font-serif italic text-academic-slate mb-4 border-l-2 border-academic-gold pl-4">
                    Selected designations will be required to fill this metric in their Academic Ledger.
                  </p>
                  <div className="flex flex-col gap-3">
                    {DESIGNATIONS.map(d => (
                      <label key={d} className="flex items-center gap-3 cursor-pointer group">
                        <div 
                          onClick={() => toggleTargetDesignation(d)}
                          className={cn(
                            "w-5 h-5 border flex items-center justify-center transition-all",
                            editingKpi.targetDesignations?.includes(d) 
                              ? "bg-academic-dark border-academic-dark text-white" 
                              : "bg-white border-academic-border group-hover:border-academic-gold"
                          )}
                        >
                          {editingKpi.targetDesignations?.includes(d) && <CheckCircle2 size={12} />}
                        </div>
                        <span className={cn(
                          "text-xs font-bold font-serif transition-colors",
                          editingKpi.targetDesignations?.includes(d) ? "text-academic-dark" : "text-academic-slate group-hover:text-academic-gold"
                        )}>
                          {d.replace(/([A-Z])/g, ' $1').trim()}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>

              {/* Status Toggle */}
              <div className="pt-4 border-t border-academic-border flex items-center justify-between bg-academic-paper/30 p-4">
                <div>
                  <h4 className="text-xs font-black text-academic-dark uppercase tracking-widest">Active Validity</h4>
                  <p className="text-[10px] text-academic-slate italic font-serif">Temporarily disable this KPI university-wide</p>
                </div>
                <button 
                  type="button"
                  onClick={() => setEditingKpi({...editingKpi, isActive: !editingKpi.isActive})}
                  className={cn(
                    "flex items-center gap-2 px-6 py-2 border transition-all text-[10px] font-black uppercase tracking-[0.2em] shadow-sm",
                    editingKpi.isActive 
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200" 
                      : "bg-red-50 text-red-700 border-red-200"
                  )}
                >
                  {editingKpi.isActive ? <Unlock size={14} /> : <Lock size={14} />}
                  {editingKpi.isActive ? "Publicly Accessible" : "Archived / Hidden"}
                </button>
              </div>
            </form>

            <div className="p-6 border-t border-academic-border flex justify-end gap-4 bg-academic-paper">
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => setEditingKpi(null)}
                className="rounded-none font-bold uppercase tracking-widest text-[10px] h-12 px-8"
              >
                Discard
              </Button>
              <Button 
                onClick={handleUpdateKpi}
                disabled={isUpdating}
                className="bg-academic-dark text-white rounded-none font-bold uppercase tracking-widest text-[10px] h-12 px-10 shadow-lg flex items-center gap-2"
              >
                {isUpdating ? <Loader2 className="animate-spin" size={14} /> : <Settings size={14} />}
                Update Schema
              </Button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
