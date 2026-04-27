import { 
  TrendingUp, 
  Target, 
  AlertCircle, 
  Wand2,
  Car,
  Settings} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/context/AuthContext';
import { useEffect, useState } from 'react';
import axios from 'axios';

interface GrowthArea {
  focus: string;
  recommendation: string;
}

interface Insights {
  professionalSummary: string;
  growthAreas: GrowthArea[];
}

interface FacultyIntelligenceCardProps {
  appraisalId: string | null;
  facultyName: string | null;
  status?: string;
  isFaculty?: boolean;
  className?: string;
}

export function FacultyIntelligenceCard({ 
  appraisalId, 
  facultyName, 
  isFaculty = false,
  className 
}: FacultyIntelligenceCardProps) {
  const { user } = useAuth();
  const [insights, setInsights] = useState<Insights | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [, setHasStarted] = useState(false);


  const handleLaunch = async () => {
    if (!appraisalId) return;
    try {
      setLoading(true);
      setError(null);
      setHasStarted(true);
      
      let endpoint = '';
      if (isFaculty) {
        endpoint = '/api/faculty/appraisal/insights';
      } else if (user?.role === 'HOD') {
        endpoint = `/api/hod/appraisal/${appraisalId}/insights`;
      } else {
        endpoint = `/api/dean/appraisal/${appraisalId}/insights`;
      }
      
      const res = await axios.get(endpoint);
      setInsights(res.data.insights || res.data);
    } catch (err) {
      console.error('Failed to fetch AI insights', err);
      setError('Intelligence engine is warming up. Please try again in a moment.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Reset state when appraisalId changes
    setInsights(null);
    setHasStarted(false);
    setError(null);
  }, [appraisalId]);

  if (!appraisalId) {
    return (
      <div className={cn("bg-academic-paper/30 border border-dashed border-academic-border rounded-sm p-12 flex flex-col items-center justify-center text-center", className)}>
        <Wand2 className="w-8 h-8 text-academic-slate/30 mb-4" />
        <h3 className="font-serif text-lg font-bold text-academic-slate/50">Intelligence Hub</h3>
        <p className="text-[10px] text-academic-slate/40 uppercase tracking-widest mt-2 font-bold">Select a faculty member from the registry to generate actionable insights</p>
      </div>
    );
  }

  return (
    <div className={cn("bg-white border border-academic-border rounded-sm overflow-hidden flex flex-col h-[420px]", className)}>
      <div className="p-4 border-b border-academic-border bg-academic-dark text-white flex justify-between items-center shrink-0">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Car size={16} className={cn("text-academic-gold", loading && "animate-bounce")} style={loading ? { animationDuration: '0.2s' } : {}} />
            <h3 className="text-[13px] font-serif italic text-white">Intelligence Engine</h3>
          </div>
          <div className="text-[9px] font-black uppercase tracking-[0.2em] text-white/50">
            AI Performance Audit — {facultyName?.toUpperCase() || 'MR. KAVITA PATIL'}
          </div>
        </div>
      </div>

      <div className="flex-1 p-5 space-y-6 overflow-y-auto overflow-x-hidden custom-scrollbar">
        {loading ? (
          <div className="h-full flex flex-col items-center justify-center py-6 px-6 text-center transition-all animate-in fade-in duration-500">
            <div className="relative mb-6">
              <Car className="w-10 h-10 text-academic-gold animate-bounce" style={{ animationDuration: '0.2s' }} />
              <div className="flex gap-4 justify-center mt-[-8px]">
                <Settings className="w-4 h-4 text-academic-gold animate-spin" />
                <Settings className="w-4 h-4 text-academic-gold animate-spin" />
              </div>
            </div>
            <p className="font-serif italic text-sm text-academic-dark">Tuning the engine...</p>
          </div>
        ) : error ? (
          <div className="h-full flex flex-col items-center justify-center py-6 px-6 text-center">
            <AlertCircle className="w-6 h-6 text-red-400 mb-4" />
            <p className="text-[11px] text-academic-dark font-medium mb-4">{error}</p>
            <button onClick={handleLaunch} className="text-[10px] font-bold text-academic-dark underline underline-offset-4">Retry</button>
          </div>
        ) : insights ? (
          <>
            <section>
              <div className="flex items-center gap-2 mb-2">
                <TrendingUp className="w-3.5 h-3.5 text-academic-dark" />
                <h4 className="text-[10px] font-bold uppercase tracking-widest text-academic-slate">Summary</h4>
              </div>
              <p className="text-[13px] text-academic-dark leading-relaxed font-medium bg-academic-paper/50 p-3 rounded-sm border border-academic-border/50 italic">
                "{insights.professionalSummary}"
              </p>
            </section>

            <section>
              <div className="flex items-center gap-2 mb-3">
                <Target className="w-3.5 h-3.5 text-academic-dark" />
                <h4 className="text-[10px] font-bold uppercase tracking-widest text-academic-slate">Growth</h4>
              </div>
              <div className="space-y-3">
                {insights.growthAreas.map((area, idx) => (
                  <div key={idx} className="group relative pl-4 border-l border-academic-gold/30 hover:border-academic-gold transition-colors">
                    <h5 className="text-[9px] font-bold text-academic-gold uppercase tracking-wider mb-0.5">{area.focus}</h5>
                    <p className="text-[12px] text-academic-dark font-medium leading-tight">{area.recommendation}</p>
                  </div>
                ))}
              </div>
            </section>
          </>
        ) : (
          <div className="h-full flex flex-col items-center justify-center py-6 px-6 text-center transition-all animate-in fade-in duration-500">
            <div className="mb-6 relative group">
              <div className="w-16 h-16 bg-academic-dark/5 rounded-full flex items-center justify-center mb-1 relative z-10">
                <Car className="w-8 h-8 text-academic-gold" />
              </div>
              <div className="flex gap-4 justify-center mt-[-12px] relative z-20">
                <Settings className="w-4 h-4 text-academic-gold/50" />
                <Settings className="w-4 h-4 text-academic-gold/50" />
              </div>
              <div className="absolute inset-0 rounded-full border border-academic-gold/20 animate-ping -z-10" />
            </div>
            <h4 className="font-serif text-xl font-bold text-academic-dark mb-2">Audit Insights Ready</h4>
            <p className="text-[9px] text-academic-slate uppercase tracking-[0.1em] mb-8 max-w-[260px] leading-relaxed font-bold opacity-70">
              Launch the engine to generate a strategic AI performance summary and roadmap.
            </p>
            <button 
              onClick={handleLaunch}
              className="group relative bg-academic-dark text-white text-[10px] font-black uppercase tracking-[0.2em] px-10 h-12 hover:bg-academic-dark/95 transition-all shadow-[0_10px_20px_-5px_rgba(99,25,118,0.4)] overflow-hidden rounded-sm flex items-center justify-center whitespace-nowrap"
            >
              <span className="relative z-10">Generate Report</span>
              <div className="absolute inset-0 bg-academic-gold/10 translate-y-full group-hover:translate-y-0 transition-transform duration-300" />
            </button>
          </div>
        )}
      </div>

      <div className="p-4 border-t border-academic-border bg-academic-paper/30 flex justify-between items-center shrink-0">
        <button 
          onClick={handleLaunch}
          disabled={loading}
          className={cn(
            "text-[9px] font-bold uppercase tracking-widest transition-colors",
            loading ? "text-academic-slate cursor-wait" : "text-academic-gold hover:text-academic-dark"
          )}
        >
          {loading ? 'Processing...' : 'Generate Report'}
        </button>
      </div>
    </div>
  );
}
