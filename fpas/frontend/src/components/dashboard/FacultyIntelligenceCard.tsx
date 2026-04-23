import { useEffect, useState } from 'react';
import axios from 'axios';
import { Sparkles, TrendingUp, Target, AlertCircle, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/context/AuthContext';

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
  status,
  isFaculty = false,
  className 
}: FacultyIntelligenceCardProps) {
  const { user } = useAuth();
  const [insights, setInsights] = useState<Insights | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasStarted, setHasStarted] = useState(false);

  const isDraft = status === 'DRAFT';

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
        <Sparkles className="w-8 h-8 text-academic-slate/30 mb-4" />
        <h3 className="font-serif text-lg font-bold text-academic-slate/50">Intelligence Hub</h3>
        <p className="text-[10px] text-academic-slate/40 uppercase tracking-widest mt-2 font-bold">Select a faculty member from the registry to generate actionable insights</p>
      </div>
    );
  }

  return (
    <div className={cn("bg-white border border-academic-border rounded-sm overflow-hidden flex flex-col h-[350px]", className)}>
      <div className="p-4 border-b border-academic-border bg-academic-dark text-white flex justify-between items-center shrink-0">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Sparkles className="w-4 h-4 text-academic-gold" />
            <h3 className="font-serif text-base font-bold tracking-tight">Faculty Intelligence</h3>
          </div>
          <p className="text-[9px] text-academic-gold/80 uppercase tracking-[0.2em] font-bold">AI Performance Audit — {facultyName}</p>
        </div>
      </div>

      <div className="flex-1 p-5 space-y-6 overflow-y-auto custom-scrollbar">
        {loading ? (
          <div className="h-full flex flex-col items-center justify-center py-12 text-center transition-all animate-in fade-in duration-500">
            <Loader2 className="w-8 h-8 text-academic-gold animate-spin mb-4" />
            <p className="font-serif italic text-academic-dark">Synthesizing appraisal data...</p>
            <p className="text-[9px] text-academic-slate uppercase tracking-widest mt-2">Connecting to Knowledge Engine</p>
          </div>
        ) : error ? (
          <div className="h-full flex flex-col items-center justify-center py-12 text-center">
            <AlertCircle className="w-8 h-8 text-red-400 mb-4" />
            <p className="text-sm text-academic-dark font-medium mb-4">{error}</p>
            <button 
              onClick={handleLaunch}
              className="text-[10px] font-bold text-academic-dark underline underline-offset-4"
            >
              Retry Audit
            </button>
          </div>
        ) : insights ? (
          <>
            <section>
              <div className="flex items-center gap-2 mb-3">
                <TrendingUp className="w-4 h-4 text-academic-dark" />
                <h4 className="text-[11px] font-bold uppercase tracking-widest text-academic-slate">Executive Summary</h4>
              </div>
              <p className="text-sm text-academic-dark leading-relaxed font-medium bg-academic-paper/50 p-4 rounded-sm border border-academic-border/50 italic">
                "{insights.professionalSummary}"
              </p>
            </section>

            <section>
              <div className="flex items-center gap-2 mb-4">
                <Target className="w-4 h-4 text-academic-dark" />
                <h4 className="text-[11px] font-bold uppercase tracking-widest text-academic-slate">Growth Recommendations</h4>
              </div>
              <div className="space-y-4">
                {insights.growthAreas.map((area, idx) => (
                  <div key={idx} className="group relative pl-6 border-l-2 border-academic-gold/30 hover:border-academic-gold transition-colors">
                    <div className="absolute left-[-5px] top-0 w-2 h-2 rounded-full bg-white border-2 border-academic-gold" />
                    <h5 className="text-[10px] font-bold text-academic-gold uppercase tracking-wider mb-1">{area.focus}</h5>
                    <p className="text-sm text-academic-dark font-medium leading-normal">{area.recommendation}</p>
                  </div>
                ))}
              </div>
            </section>
          </>
        ) : (
          <div className="h-full flex flex-col items-center justify-center py-12 text-center transition-all animate-in fade-in duration-500">
            <div className="w-16 h-16 bg-academic-dark/5 rounded-full flex items-center justify-center mb-6 relative">
              <Sparkles className="w-8 h-8 text-academic-gold" />
              <div className="absolute inset-0 rounded-full border border-academic-gold/20 animate-ping" />
            </div>
            <h4 className="font-serif text-lg font-bold text-academic-dark mb-2">Audit Insights Ready</h4>
            <p className="text-[10px] text-academic-slate uppercase tracking-widest mb-8 max-w-[220px] leading-relaxed font-bold">
              Press the engine start to generate a strategic AI performance summary and growth roadmap.
            </p>
            <button 
              onClick={handleLaunch}
              className="group relative bg-academic-dark text-white text-[10px] font-black uppercase tracking-[0.2em] px-10 py-4 hover:bg-academic-dark/95 transition-all shadow-[0_10px_20px_-5px_rgba(15,23,42,0.3)] overflow-hidden"
            >
              <span className="relative z-10 flex items-center gap-3">
                 Launch Intelligence Engine
              </span>
              <div className="absolute inset-0 bg-academic-gold/10 translate-y-full group-hover:translate-y-0 transition-transform duration-300" />
            </button>
          </div>
        )}
      </div>

      <div className="p-4 border-t border-academic-border bg-academic-paper/30 flex justify-between items-center">
        <span className="text-[9px] text-academic-slate font-bold uppercase tracking-widest">Confidence: Optimized</span>
        <button 
          onClick={handleLaunch}
          disabled={loading}
          className={cn(
            "text-[9px] font-bold uppercase tracking-widest transition-colors",
            loading ? "text-academic-slate cursor-wait" : "text-academic-gold hover:text-academic-dark"
          )}
        >
          {loading ? 'Processing...' : 'Refresh Engine'}
        </button>
      </div>
    </div>
  );
}
