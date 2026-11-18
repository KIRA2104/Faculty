import { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import { DashboardLayout } from '@/components/dashboard/DashboardLayout';
import { AppraisalForm } from '@/components/dashboard/AppraisalForm';
import { BulkEvidenceModal } from '@/components/dashboard/BulkEvidenceModal';
import { EvidenceUploadModal } from '@/components/dashboard/EvidenceUploadModal';
import { SimpleNoticeModal } from '@/components/ui/SimpleNoticeModal';
import { KPI_DATA } from '@/data/kpiDefinitions';
import { KpiCode } from '@/components/kpi-forms/types';
import {
  Activity,
  LayoutDashboard,
  FileCheck,
  Eye,
  ArrowLeft,
  Calendar,
  ShieldCheck,
  TrendingUp,
  Wand2,
  Loader2,
  Download,
  BarChart3,
  Settings,
  Users
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/context/AuthContext';

const DEAN_NAV = [
  { label: 'Faculty Appraisals', href: '/dean/dashboard', icon: LayoutDashboard },
  { label: 'Appraisal Reports', href: '/dean/audit', icon: Activity },
  { label: 'Finalized Marks', href: '/dean/marks', icon: FileCheck },
];

const HOD_NAV = [
  { label: 'Faculty Registry', href: '/hod/dashboard', icon: LayoutDashboard },
  { label: 'Analytics', href: '/hod/analytics', icon: BarChart3 },
  { label: 'Configuration', href: '/hod/settings', icon: Settings },
];

const ADMIN_NAV = [
  { label: 'Command Hub', href: '/admin/dashboard', icon: LayoutDashboard },
  { label: 'System Audit', href: '/admin/audit', icon: Activity },
  { label: 'Personnel', href: '/admin/faculty', icon: Users },
];

export default function AuditTrail() {
  const { user } = useAuth();
  
  const isDean = user?.role === 'DEAN';
  const isAdmin = user?.role === 'ADMIN';
  const apiBase = isAdmin ? '/api/admin' : isDean ? '/api/dean' : '/api/hod';
  const navItems = isAdmin ? ADMIN_NAV : isDean ? DEAN_NAV : HOD_NAV;

  const [reports, setReports] = useState<any[]>([]);
  const [activeCycleYear, setActiveCycleYear] = useState<string | null>(null);
  const [cycles, setCycles] = useState<Array<{ id: string; academicYear: string }>>([]);
  const [selectedCycleId, setSelectedCycleId] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedReport, setSelectedReport] = useState<any | null>(null);
  const [generatingId, setGeneratingId] = useState<string | null>(null);
  const [evidenceLibraryOpen, setEvidenceLibraryOpen] = useState(false);
  const [activeEvidenceKpi, setActiveEvidenceKpi] = useState<KpiCode | null>(null);
  const [notice, setNotice] = useState<{ title: string; message: string } | null>(null);

  const fetchReports = useCallback(async (cycleId?: string) => {
    try {
      setLoading(true);
      const res = await axios.get(`${apiBase}/audit/reports`, { params: cycleId ? { cycleId } : undefined });
      setReports(res.data.appraisals || []);
      setCycles(res.data.cycles || []);
      setActiveCycleYear(res.data.activeCycle?.academicYear || null);
      setSelectedCycleId(res.data.selectedCycle?.id || '');
    } catch (err) {
      console.error('Failed to fetch audit reports', err);
    } finally {
      setLoading(false);
    }
  }, [apiBase]);

  useEffect(() => {
    void fetchReports();
  }, [fetchReports]);

  const generateReport = async (appraisalId: string) => {
    setGeneratingId(appraisalId);
    try {
      const reportResult = await axios.post(`${apiBase}/appraisal/${appraisalId}/generate-report`);
      await fetchReports(selectedCycleId || undefined);
      if (reportResult.data.aiReportUnavailable) {
        setNotice({
          title: 'AI Report Unavailable',
          message: 'The appraisal is unchanged. The AI report service is currently unavailable; please try again later.'
        });
      }
    } catch (err: any) {
      console.error('Report generation failed', err);
      const serverError = err?.response?.data?.error;
      setNotice({
        title: 'Could Not Generate AI Report',
        message: serverError || 'Could not generate the AI report. Please try again later.'
      });
    } finally {
      setGeneratingId(null);
    }
  };

  const selectedCycleYear = cycles.find((cycle) => cycle.id === selectedCycleId)?.academicYear || activeCycleYear;

  const printReport = (report: any) => {
    const escapeHtml = (value: unknown) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]!));
    const safeNumber = (value: unknown) => Number.isFinite(Number(value)) ? Number(value) : 0;
    const sections = [
      { label: 'Teaching & Learning', score: safeNumber(report.s1Weighted), max: 150 },
      { label: 'Research & Publications', score: safeNumber(report.s2Weighted), max: 80 },
      { label: 'Outreach & Extension', score: safeNumber(report.s3Weighted), max: 40 },
      { label: 'Institutional Service', score: safeNumber(report.s4Weighted), max: 30 },
    ];

    const reportLines = (report.aiReportText || '').split('\n').map((line: string) => {
      if (line.trim().startsWith('#')) return `<h3 style="font-family:serif;font-style:italic;font-size:16px;color:#1a2744;border-bottom:1px solid #d4b896;padding-bottom:6px;margin-top:24px">${escapeHtml(line.replace(/#/g, '').trim())}</h3>`;
      if (line.trim().startsWith('-') || line.trim().startsWith('*')) return `<p style="margin:4px 0 4px 16px;color:#4a5568;font-size:12px">• ${escapeHtml(line.substring(1).trim())}</p>`;
      if (!line.trim()) return '<div style="height:8px"></div>';
      return `<p style="color:#4a5568;font-size:12px;line-height:1.7;margin-bottom:8px">${escapeHtml(line.trim())}</p>`;
    }).join('');

    const barsHtml = sections.map(s => {
      const pct = Math.round(Math.min((s.score / s.max) * 100, 100));
      return `
        <div style="margin-bottom:12px">
          <div style="display:flex;justify-content:space-between;margin-bottom:4px">
            <span style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;color:#1a2744">${s.label}</span>
            <span style="font-size:10px;color:#b8933f;font-weight:700">${s.score}/${s.max} (${pct}%)</span>
          </div>
          <div style="height:6px;background:#e8e0d4;border-radius:3px">
            <div style="height:100%;width:${pct}%;background:#1a2744;border-radius:3px"></div>
          </div>
        </div>`;
    }).join('');

    const grandTotal = safeNumber(report.grandTotal);
    const overallPct = Math.max(0, Math.min(100, Math.round((grandTotal / 300) * 100)));
    const facultyName = escapeHtml(report.faculty?.fullName);
    const employeeId = escapeHtml(report.faculty?.employeeId);
    const academicYear = escapeHtml(report.cycle?.academicYear || 'Current');
    const performanceBand = escapeHtml(report.performanceBand);
    const reportId = escapeHtml(report.id);

    const win = window.open('', '_blank');
    if (!win) return;
    win.document.write(`
      <!DOCTYPE html><html><head>
      <title>Faculty Appraisal Report – ${facultyName}</title>
      <style>
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { font-family: Arial, sans-serif; color: #1a2744; background: white; }
        @page { size: A4; margin: 20mm; }
        @media print { .no-print { display: none !important; } }
      </style>
      </head><body>
      <!-- Header -->
      <div style="background:#1a2744;color:white;padding:24px 32px;margin-bottom:0">
        <div style="font-size:10px;letter-spacing:0.2em;text-transform:uppercase;color:#b8933f;margin-bottom:6px">MIT-ADT University · Faculty Performance Appraisal System</div>
        <h1 style="font-size:24px;font-style:italic;font-family:serif;margin-bottom:4px">Faculty Performance Report</h1>
        <p style="font-size:11px;color:rgba(255,255,255,0.7);letter-spacing:0.1em">${facultyName} — ${employeeId} | AY ${academicYear}</p>
      </div>

      <!-- Summary strip -->
      <div style="background:#f5f0e8;padding:12px 32px;border-bottom:2px solid #d4b896;display:flex;justify-content:space-between;align-items:center">
        <span style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.1em">Grand Total: ${grandTotal}/300 (${overallPct}%)</span>
        <span style="font-size:11px;font-weight:700;color:#b8933f;text-transform:uppercase;letter-spacing:0.1em">${performanceBand}</span>
        <span style="font-size:10px;color:#666">Generated: ${report.aiGeneratedAt ? new Date(report.aiGeneratedAt).toLocaleDateString() : 'N/A'}</span>
      </div>

      <!-- Section Scores -->
      <div style="padding:24px 32px;border-bottom:1px solid #e8e0d4">
        <p style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.2em;color:#b8933f;margin-bottom:16px">Section Utilization</p>
        ${barsHtml}
        <!-- Overall -->
        <div style="margin-top:16px;padding-top:12px;border-top:1px solid #e8e0d4">
          <div style="display:flex;justify-content:space-between;margin-bottom:4px">
            <span style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.05em">Overall Performance</span>
            <span style="font-size:11px;font-weight:700;color:#b8933f">${grandTotal}/300</span>
          </div>
          <div style="height:8px;background:#e8e0d4;border-radius:4px">
            <div style="height:100%;width:${overallPct}%;background:linear-gradient(90deg,#1a2744,#b8933f);border-radius:4px"></div>
          </div>
        </div>
      </div>

      <!-- AI Report Text -->
      <div style="padding:24px 32px">
        <p style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.2em;color:#b8933f;margin-bottom:16px">AI Performance Analysis</p>
        ${reportLines}
      </div>

      <!-- Footer -->
      <div style="padding:12px 32px;border-top:1px solid #e8e0d4;text-align:center;font-size:9px;color:#999;text-transform:uppercase;letter-spacing:0.1em">
        MIT-ADT University · Faculty Appraisal System · Confidential · Appraisal Record ID: ${reportId}
      </div>

      <div class="no-print" style="text-align:center;padding:20px">
        <button onclick="window.print();" style="background:#1a2744;color:white;border:none;padding:10px 28px;font-size:13px;cursor:pointer;border-radius:4px">Print / Save as PDF</button>
      </div>
      </body></html>`);
    win.document.close();
    setTimeout(() => win.print(), 500);
  };

  if (loading) return <div className="h-screen flex items-center justify-center font-sans font-bold uppercase tracking-widest text-academic-dark">Loading faculty review records...</div>;

  return (
    <DashboardLayout navItems={navItems}>
      {selectedReport ? (
        <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="relative overflow-hidden mb-8 border-b border-academic-border/30 pb-10">
            {/* Watermark removed */}
            <Button
              variant="ghost"
              onClick={() => setSelectedReport(null)}
              className="mb-6 group text-academic-slate hover:text-academic-dark p-0 relative z-10"
            >
              <ArrowLeft size={16} className="mr-2 group-hover:-translate-x-1 transition-transform" />
              Return to Reports
            </Button>
          </div>

          <div className="bg-white border border-academic-gold/20 rounded-sm shadow-xl overflow-hidden mb-10">
            <div className="bg-mit-gradient p-8 border-b border-white/10">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                  <h1 className="text-3xl font-sans font-black text-white uppercase tracking-tighter leading-none">Faculty Appraisal Review</h1>
                  <p className="text-white/60 text-xs font-bold uppercase tracking-[0.2em] mt-3">
                    {selectedReport.faculty.fullName} — {selectedReport.faculty.employeeId}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  {isDean && (
                    <Button
                      onClick={() => setEvidenceLibraryOpen(true)}
                      className="bg-white/10 text-white hover:bg-white/20 font-black text-[10px] uppercase tracking-widest border border-white/20 h-10 px-5"
                    >
                      <FileCheck size={14} className="mr-2" /> Review Evidence
                    </Button>
                  )}
                  <Button
                    onClick={() => printReport(selectedReport)}
                    className="bg-orange-gradient text-white hover:opacity-90 font-black text-[10px] uppercase tracking-widest border-none h-10 px-6 shadow-lg"
                  >
                    <Download size={14} className="mr-2" /> Download Report
                  </Button>
                  <div className="flex items-center gap-3 bg-white/5 p-3 rounded-sm border border-white/10">
                    <Calendar size={18} className="text-academic-gold" />
                    <div className="text-right">
                      <p className="text-white/40 text-[10px] uppercase font-bold tracking-tighter">Generated On</p>
                      <p className="text-white text-xs font-serif italic">
                        {new Date(selectedReport.aiGeneratedAt).toLocaleDateString(undefined, { dateStyle: 'long' })}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* DATA VISUALIZATION PANEL */}
            <div className="border-b border-academic-border bg-academic-paper/20 p-8">
              <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-10 items-center">

                {/* PERFORMANCE COMPASS – SVG Radar Chart */}
                <div className="flex flex-col items-center">
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-academic-gold mb-4">Performance Compass</p>
                  {(() => {
                    const r = selectedReport;
                    const cx = 130, cy = 130, radius = 100;
                    const sections = [
                      { label: 'Teaching', value: r.s1Weighted, max: 150 },
                      { label: 'Research', value: r.s2Weighted, max: 80 },
                      { label: 'Outreach', value: r.s3Weighted, max: 40 },
                      { label: 'Service', value: r.s4Weighted, max: 30 },
                    ];
                    const angleStep = (2 * Math.PI) / sections.length;
                    const toXY = (angle: number, r: number) => ({
                      x: cx + r * Math.sin(angle),
                      y: cy - r * Math.cos(angle)
                    });
                    // Grid rings
                    const rings = [0.25, 0.5, 0.75, 1.0];
                    const gridPolygons = rings.map(pct => {
                      const pts = sections.map((_, i) => {
                        const p = toXY(i * angleStep, radius * pct);
                        return `${p.x},${p.y}`;
                      });
                      return pts.join(' ');
                    });
                    // Data polygon
                    const dataPoints = sections.map((s, i) => {
                      const pct = Math.min(s.value / s.max, 1);
                      const p = toXY(i * angleStep, radius * pct);
                      return `${p.x},${p.y}`;
                    });
                    return (
                      <svg width="260" height="260" viewBox="0 0 260 260">
                        {/* Grid rings */}
                        {gridPolygons.map((pts, i) => (
                          <polygon key={i} points={pts} fill="none" stroke="#d4b896" strokeOpacity={0.3} strokeWidth="1" />
                        ))}
                        {/* Axis lines */}
                        {sections.map((_, i) => {
                          const p = toXY(i * angleStep, radius);
                          return <line key={i} x1={cx} y1={cy} x2={p.x} y2={p.y} stroke="#d4b896" strokeOpacity={0.3} strokeWidth="1" />;
                        })}
                        {/* Data area */}
                        <polygon points={dataPoints.join(' ')} fill="#F37021" fillOpacity={0.2} stroke="#F37021" strokeWidth="2" />
                        {/* Data dots */}
                        {sections.map((s, i) => {
                          const pct = Math.min(s.value / s.max, 1);
                          const p = toXY(i * angleStep, radius * pct);
                          return <circle key={i} cx={p.x} cy={p.y} r="4" fill="#F37021" stroke="white" strokeWidth="1.5" />;
                        })}
                        {/* Labels */}
                        {sections.map((s, i) => {
                          const p = toXY(i * angleStep, radius + 22);
                          return (
                            <text key={i} x={p.x} y={p.y} textAnchor="middle" dominantBaseline="middle"
                              fontSize="9" fontWeight="700" fill="#1a2744" letterSpacing="0.05em"
                              style={{ textTransform: 'uppercase' }}>
                              {s.label}
                            </text>
                          );
                        })}
                        {/* Centre score */}
                        <text x={cx} y={cy - 8} textAnchor="middle" fontSize="24" fontWeight="900" fill="#631976" fontFamily="sans-serif">{selectedReport.grandTotal}</text>
                        <text x={cx} y={cy + 12} textAnchor="middle" fontSize="9" fontWeight="800" fill="#6b7280" letterSpacing="0.2em" style={{ textTransform: 'uppercase' }}>Aggregate</text>
                      </svg>
                    );
                  })()}
                </div>

                {/* SECTION SCORE BARS */}
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-academic-gold mb-5">Section Utilization</p>
                  {[
                    { label: 'I · Teaching & Learning', value: selectedReport.s1Weighted, max: 150, color: '#631976' },
                    { label: 'II · Research & Publications', value: selectedReport.s2Weighted, max: 80, color: '#F37021' },
                    { label: 'III · Outreach & Extension', value: selectedReport.s3Weighted, max: 40, color: '#9333ea' },
                    { label: 'IV · Institutional Service', value: selectedReport.s4Weighted, max: 30, color: '#f97316' },
                  ].map((s, i) => {
                    const pct = Math.round(Math.min((s.value / s.max) * 100, 100));
                    return (
                      <div key={i} className="mb-4">
                        <div className="flex justify-between items-baseline mb-1">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-academic-dark">{s.label}</span>
                          <span className="text-[10px] font-bold text-academic-slate">{s.value}/{s.max} <span className="text-academic-gold">({pct}%)</span></span>
                        </div>
                        <div className="h-2 bg-academic-border rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-700"
                            style={{ width: `${pct}%`, backgroundColor: s.color }}
                          />
                        </div>
                      </div>
                    );
                  })}

                  {/* Grand Total Gauge */}
                  <div className="mt-6 pt-4 border-t border-academic-border">
                    <div className="flex justify-between items-baseline mb-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-academic-dark">Overall Score</span>
                      <span className="text-sm font-bold text-academic-gold">{selectedReport.grandTotal}/300 · {selectedReport.performanceBand}</span>
                    </div>
                    <div className="h-3 bg-academic-border rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${Math.round((selectedReport.grandTotal / 300) * 100)}%`,
                          background: 'linear-gradient(90deg, #631976, #F37021)'
                        }}
                      />
                    </div>
                  </div>
                </div>

              </div>
            </div>

            {/* AI TEXT REPORT */}
            <div className="p-10 max-w-4xl mx-auto">
              <div className="prose prose-slate max-w-none">
                {selectedReport.aiReportText?.split('\n').map((line: string, i: number) => {
                  if (line.trim().startsWith('#')) {
                    return <h3 key={i} className="text-academic-dark font-sans font-black uppercase tracking-tight text-xl mt-8 mb-4 border-b border-academic-border pb-2">{line.replace(/#/g, '').trim()}</h3>;
                  }
                  if (line.trim().startsWith('-') || line.trim().startsWith('*')) {
                    return <div key={i} className="flex gap-3 mb-2 ml-4">
                      <div className="w-1.5 h-1.5 rounded-full bg-academic-gold mt-2 shrink-0" />
                      <p className="text-academic-slate text-sm leading-relaxed">{line.substring(1).trim()}</p>
                    </div>;
                  }
                  if (line.trim().length === 0) return <div key={i} className="h-4" />;
                  return <p key={i} className="text-academic-slate text-sm leading-relaxed mb-4">{line.trim()}</p>;
                })}
              </div>
            </div>

            <div className="bg-academic-paper p-6 border-t border-academic-border flex justify-between items-center italic text-[10px] text-academic-slate uppercase tracking-widest">
              <span>Appraisal Record ID: {selectedReport.id}</span>
              <span className="flex items-center gap-2">
                <ShieldCheck size={14} className="text-academic-gold" /> Appraisal Review Framework V2.5
              </span>
            </div>
          </div>
        </div>
      ) : (
        <div className="relative overflow-hidden">
          {/* Watermark removed */}
          <AppraisalForm
            title={isAdmin ? 'System Activity Log' : 'Faculty Appraisal Reports'}
            subtitle={isAdmin
              ? 'System-wide performance intelligence and AI-generated faculty analysis.'
              : selectedCycleYear
                ? `Showing appraisal records for the ${selectedCycleId === cycles.find((cycle) => cycle.academicYear === activeCycleYear)?.id ? 'active ' : ''}${selectedCycleYear} cycle. New-cycle records appear after faculty submit their appraisals.`
                : 'There is no active appraisal cycle. Historical reports are available in finalized appraisal records.'}
            actionItem={!isAdmin && cycles.length > 0 ? (
              <label className="flex items-center gap-3 text-[9px] font-black uppercase tracking-[0.18em] text-academic-slate">
                Report cycle
                <select
                  value={selectedCycleId}
                  disabled={loading}
                  onChange={(event) => void fetchReports(event.target.value || undefined)}
                  className="min-w-36 border border-academic-border bg-white px-3 py-2 text-[10px] font-bold tracking-normal text-academic-dark focus:border-academic-dark focus:outline-none"
                >
                  {cycles.map((cycle) => (
                    <option key={cycle.id} value={cycle.id}>
                      {cycle.academicYear}{cycle.id === cycles.find((item) => item.academicYear === activeCycleYear)?.id ? ' (Active)' : ''}
                    </option>
                  ))}
                </select>
              </label>
            ) : undefined}
            data={reports}
            keyExtractor={(r) => r.id}
            columns={[
              {
                header: 'Faculty Profile',
                accessor: (r) => (
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 relative rounded-sm bg-academic-paper border border-academic-border flex items-center justify-center text-academic-dark font-serif italic font-bold">
                      {r.faculty.fullName?.charAt(0)}
                      <div className="absolute -top-1 -right-1 w-3 h-3 bg-academic-gold/20 rounded-full" />
                    </div>
                    <div className="flex flex-col">
                      <div className="font-sans font-black text-academic-dark uppercase tracking-tight">{r.faculty.fullName}</div>
                      <div className="text-[9px] text-academic-slate/60 uppercase tracking-widest font-bold mt-1 whitespace-nowrap">
                        {r.faculty.department?.name || 'School Faculty'} — {r.faculty.designation}
                      </div>
                    </div>
                  </div>
                ),
                className: "w-1/3"
              },
              {
                header: 'Appraisal Year',
                accessor: (r) => (
                  <div className="flex items-center gap-2 text-academic-slate text-xs italic">
                    <Calendar size={14} /> {r.cycle?.academicYear}
                  </div>
                )
              },
              {
                header: 'Performance Band',
                accessor: (r) => (
                  <div className="flex items-center gap-2">
                    <TrendingUp size={14} className="text-academic-gold" />
                    <span className="text-[10px] font-bold uppercase tracking-widest text-academic-dark">
                      {r.performanceBand || 'Pending Review'}
                    </span>
                  </div>
                )
              },
              {
                header: 'Report Status',
                accessor: (r) => (
                  r.aiReportText
                    ? <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-sm bg-emerald-50 text-emerald-700 border border-emerald-200 text-[9px] font-bold uppercase tracking-widest">
                      <ShieldCheck size={10} /> Report Ready
                    </span>
                    : <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-sm bg-amber-50 text-amber-700 border border-amber-200 text-[9px] font-bold uppercase tracking-widest">
                      Pending Generation
                    </span>
                )
              },
              {
                header: 'Actions',
                accessor: (r) => (
                  <div className="flex justify-end gap-2">
                    {r.aiReportText && (
                      <Button
                        size="sm"
                        onClick={() => setSelectedReport(r)}
                        className="bg-academic-paper hover:bg-academic-dark hover:text-white text-academic-dark border border-academic-dark/10 shadow-none text-[9px] font-bold uppercase tracking-widest h-7"
                      >
                        <Eye size={12} className="mr-2" /> View Analysis
                      </Button>
                    )}
                    <Button
                      size="sm"
                      disabled={generatingId === r.id}
                      onClick={() => generateReport(r.id)}
                      className="bg-mit-gradient hover:opacity-90 text-white text-[9px] font-black uppercase tracking-widest h-7 border-none shadow-md"
                    >
                      {generatingId === r.id
                        ? <><Loader2 size={12} className="mr-2 animate-spin" /> Analyzing...</>
                        : <><Wand2 size={12} className="mr-2" /> {r.aiReportText ? 'Regenerate' : 'Generate Analysis'}</>}
                    </Button>
                  </div>
                ),
                className: "text-right"
              }
            ]}
          />
        </div>
      )}
      {isDean && selectedReport && (
        <>
          <BulkEvidenceModal
            isOpen={evidenceLibraryOpen}
            onClose={() => setEvidenceLibraryOpen(false)}
            appraisal={selectedReport}
            isReadOnly
            onOpenKpiEvidence={(code) => {
              setActiveEvidenceKpi(code);
              setEvidenceLibraryOpen(false);
            }}
          />
          {activeEvidenceKpi && (
            <EvidenceUploadModal
              isOpen
              onClose={() => setActiveEvidenceKpi(null)}
              kpiCode={activeEvidenceKpi}
              kpiTitle={KPI_DATA.find((kpi) => kpi.code === activeEvidenceKpi)?.title || ''}
              appraisalId={selectedReport.id}
              existingFiles={selectedReport.kpiScores?.find((score: any) => score.kpiCode === activeEvidenceKpi)?.evidenceFiles || []}
              isReadOnly
            />
          )}
        </>
      )}
      <SimpleNoticeModal
        isOpen={Boolean(notice)}
        title={notice?.title}
        message={notice?.message || ''}
        onClose={() => setNotice(null)}
      />
    </DashboardLayout>
  );
}
