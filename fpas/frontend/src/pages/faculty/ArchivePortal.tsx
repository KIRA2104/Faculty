import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useParams, useNavigate } from 'react-router-dom';
import { KPI_DATA } from '../../data/kpiDefinitions';
import { DashboardLayout } from '@/components/dashboard/DashboardLayout';
import { AcademicLedger } from '@/components/dashboard/AcademicLedger';
import { 
  ArrowLeft, 
  FileText, 
  FlaskConical, 
  Users, 
  Award,
  ShieldCheck,
  Eye,
  Menu
} from 'lucide-react';
import { cn } from '@/lib/utils';

export default function ArchivePortal() {
  const { id } = useParams();
  const navigate = useNavigate();
  
  const [appraisal, setAppraisal] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeSection, setActiveSection] = useState(1);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await axios.get(`/api/faculty/appraisal/${id}`);
        setAppraisal(res.data.appraisal);
      } catch (err) {
        console.error('Failed to fetch archive', err);
        navigate('/faculty/history');
      } finally {
        setLoading(false);
      }
    };
    if (id) fetchData();
  }, [id, navigate]);

  if (loading) return <div className="h-screen flex items-center justify-center font-serif italic text-academic-dark">Retrieving Archive...</div>;

  const sectionKpis = KPI_DATA.filter(k => k.section === activeSection);
  const sectionTitle = [
    '',
    'I: Teaching Record',
    'II: Research Archive',
    'III: Outreach Performance',
    'IV: Service History',
    'V: Final Quality Assessment'
  ][activeSection];

  const canSeeSectionV = appraisal?.status === 'LOCKED' || appraisal?.status === 'APPROVED';

  return (
    <DashboardLayout navItems={[{ label: 'Back to History', href: '/faculty/history', icon: ArrowLeft }]}>
      {/* ARCHIVE HUD */}
      <div className="bg-academic-dark text-white p-10 rounded-sm mb-12 relative overflow-hidden border border-academic-gold/20 shadow-2xl">
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-6">
            <div className="bg-academic-gold text-academic-dark px-3 py-1 rounded-sm text-[10px] font-bold uppercase tracking-[0.2em] flex items-center gap-2">
              <ShieldCheck size={12} /> Registry Archive
            </div>
            <span className="text-academic-paper/40 text-[10px] font-bold uppercase tracking-widest">
              Appraisal ID: {appraisal?.id.slice(0, 8)}
            </span>
          </div>

          <div className="flex flex-col lg:flex-row justify-between items-start lg:items-end gap-10">
            <div>
              <p className="text-academic-gold font-serif italic text-xl mb-1">{appraisal?.cycle.academicYear} Academic Year</p>
              <h1 className="font-serif text-5xl font-bold tracking-tight italic">Historic Record</h1>
              <p className="text-academic-paper/60 font-bold text-xs uppercase tracking-[0.3em] mt-3">
                Finalized Performance Data for {appraisal?.faculty?.fullName}
              </p>
            </div>

            <div className="flex items-center gap-10 bg-black/30 p-8 border border-white/5 rounded-sm backdrop-blur-md">
              <div className="text-center">
                <p className="text-academic-paper/40 text-[9px] font-bold uppercase tracking-widest mb-2">Final Cumulative Score</p>
                <p className="text-5xl font-serif font-black text-academic-gold tracking-tighter">
                  {appraisal?.grandTotal}
                  <span className="text-sm font-normal text-academic-paper/30 ml-2">/ 300</span>
                </p>
              </div>
              <div className="w-[1px] h-12 bg-white/10" />
              <div className="text-center">
                <p className="text-academic-paper/40 text-[9px] font-bold uppercase tracking-widest mb-2">Performance Band</p>
                <p className="text-xl font-serif font-bold italic text-white uppercase tracking-tight">
                  {appraisal?.performanceBand || 'N/A'}
                </p>
              </div>
            </div>
          </div>
        </div>
        {/* Background Decoration */}
        <div className="absolute -right-20 -bottom-20 w-80 h-80 bg-academic-gold/5 rounded-full blur-[120px]" />
      </div>

      {/* SECTION NAV */}
      <div className="flex flex-wrap gap-4 border-b border-academic-border pb-6 mb-10 overflow-x-auto">
        {[
          { id: 1, label: 'Section I', icon: FileText },
          { id: 2, label: 'Section II', icon: FlaskConical },
          { id: 3, label: 'Section III', icon: Users },
          { id: 4, label: 'Section IV', icon: Award },
          ...(canSeeSectionV ? [{ id: 5, label: 'Section V', icon: ShieldCheck }] : [])
        ].map(section => (
          <button
            key={section.id}
            onClick={() => setActiveSection(section.id)}
            className={cn(
              "flex items-center gap-3 px-8 py-4 rounded-sm text-[10px] font-bold uppercase tracking-widest transition-all border",
              activeSection === section.id
                ? "bg-academic-dark text-white border-academic-dark shadow-xl"
                : "bg-white text-academic-slate border-academic-border hover:bg-academic-paper shadow-sm"
            )}
          >
            <section.icon size={14} />
            {section.label}
          </button>
        ))}
      </div>

      {/* ARCHIVE LEDGER */}
      <div className="mb-20">
        <AcademicLedger
          title={sectionTitle}
          data={sectionKpis}
          keyExtractor={(k) => k.code}
          columns={[
            {
              header: 'KPI Identity',
              accessor: (k) => (
                <div className="max-w-md">
                   <div className="flex items-center gap-2 mb-1">
                    <span className="font-mono text-[10px] bg-academic-paper px-1.5 py-0.5 border border-academic-border">{k.code}</span>
                    <span className="font-serif font-bold text-base text-academic-dark">{k.title}</span>
                  </div>
                  <p className="text-xs text-academic-slate leading-relaxed line-clamp-2">{k.description}</p>
                </div>
              ),
              className: "w-[40%]"
            },
            {
              header: 'Self Claim',
              accessor: (k) => {
                const scoreObj = appraisal?.kpiScores?.find((s:any) => s.kpiCode === k.code);
                return (
                  <div className="text-center">
                    <span className="text-2xl font-serif font-black text-academic-slate/50">
                      {scoreObj?.selfScore || 0}
                    </span>
                  </div>
                );
              },
              className: "w-[120px]"
            },
            {
              header: 'Verified Score',
              accessor: (k) => {
                const scoreObj = appraisal?.kpiScores?.find((s:any) => s.kpiCode === k.code);
                const finalScore = scoreObj?.deanScore ?? scoreObj?.hodScore ?? scoreObj?.selfScore ?? 0;
                const isOverridden = scoreObj?.deanScore !== null || scoreObj?.hodScore !== null;
                
                return (
                  <div className="text-center">
                    <div className={cn(
                      "text-2xl font-serif font-black",
                      isOverridden ? "text-academic-gold" : "text-academic-dark"
                    )}>
                      {finalScore}
                    </div>
                    {isOverridden && (
                      <span className="text-[8px] font-bold text-academic-gold uppercase tracking-tighter">
                        Auditor Adjusted
                      </span>
                    )}
                  </div>
                );
              },
              className: "w-[150px]"
            },
            {
              header: 'Archive Observations',
              accessor: (k) => {
                const scoreObj = appraisal?.kpiScores?.find((s:any) => s.kpiCode === k.code);
                return (
                  <div className="bg-academic-paper border border-academic-border/50 p-4 rounded-sm min-h-[60px] relative overflow-hidden">
                     <p className="text-[11px] text-academic-slate leading-relaxed italic relative z-10">
                       {scoreObj?.remarks || "No registry observations recorded for this item."}
                     </p>
                     <div className="absolute top-0 right-0 p-1 opacity-10">
                       <FileText size={40} />
                     </div>
                  </div>
                );
              },
              className: "min-w-[200px]"
            }
          ]}
        />
      </div>

    </DashboardLayout>
  );
}
