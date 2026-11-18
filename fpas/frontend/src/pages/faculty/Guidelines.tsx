import { useState } from 'react';
import { DashboardLayout } from '@/components/dashboard/DashboardLayout';
import {
  LayoutDashboard, History, FileText,
  BookOpen, FlaskConical, Users, ShieldCheck,
  AlertTriangle, CheckCircle2, Info, ChevronDown, ChevronRight, ClipboardList, Upload, Scale
} from 'lucide-react';
import { cn } from '@/lib/utils';

const NAV_ITEMS = [
  { label: 'Overview', href: '/faculty/dashboard', icon: LayoutDashboard },
  { label: 'Past Cycles', href: '/faculty/history', icon: History },
  { label: 'Guidelines', href: '/faculty/guidelines', icon: FileText },
];

/* ─── DATA ─────────────────────────────────────────────────────── */
const SECTIONS = [
  {
    id: 'S1', title: 'Section I — Teaching & Learning',
    icon: BookOpen, color: '#1a2744', maxMarks: 150,
    description: 'Evaluates academic delivery, curriculum design, student feedback scores, and supplementary teaching activities.',
    guidelines: [
      { label: 'Courses Taught', rule: 'Report only courses where you are the officially registered instructor in the department records. Verify UG/PG classification with your HoD before entry.' },
      { label: 'Student Feedback Score', rule: 'Enter the score exactly as reported in the official MIT-ADT feedback system. Do not round, average, or self-estimate the score.' },
      { label: 'Lectures Delivered', rule: 'Count only actual lectures conducted per timetable. Compensatory lectures count only if approved in writing by the HoD.' },
      { label: 'Additional Duties', rule: 'Lab sessions, tutorials, and remedial classes can be claimed separately. Upload the signed duty register as mandatory evidence.' },
      { label: 'Innovation in Teaching', rule: 'MOOC integrations, case-based teaching, or flipped classrooms require a brief write-up and institutional sign-off.' },
    ],
    evidence: ['Timetable allocation sheet', 'Student feedback PDF (official portal export)', 'Duty register (signed by HoD)', 'MOOC completion certificates'],
    warnings: ['Do not include guest lectures as regular teaching load.', 'Feedback scores below 3.0/5.0 may trigger a HoD note — attach context remarks.'],
  },
  {
    id: 'S2', title: 'Section II — Research & Publications',
    icon: FlaskConical, color: '#b8933f', maxMarks: 80,
    description: 'Covers journal publications, conference papers, patents, funded projects, and research supervision.',
    guidelines: [
      { label: 'Journal Publications', rule: 'Only peer-reviewed publications in UGC-CARE, Scopus, or Web of Science indexed journals are eligible. Pre-prints or non-indexed papers are NOT counted.' },
      { label: 'Conference Papers', rule: 'Must be published in proceedings with an ISBN/ISSN. Poster presentations are awarded at 50% of full paper weightage.' },
      { label: 'Patents', rule: 'Filed patents (Indian or international) must have the application number. Only granted patents receive full marks; filed patents receive partial credit.' },
      { label: 'Funded Projects', rule: 'Enter the funding amount in INR. Only extramural funded projects (DST, SERB, DBT, ICMR, industry) are eligible. Internal seed grants have a separate cap.' },
      { label: 'PhD Supervision', rule: 'Only registered full-time PhD scholars are counted. Co-supervisors receive 50% of the marks. M.Tech thesis supervision has a separate KPI.' },
    ],
    evidence: ['DOI-linked publication printout or acceptance letter', 'Patent application/grant certificate', 'Funding sanction letter', 'Research scholar registration certificate'],
    warnings: ['Self-plagiarised or retracted papers will result in a negative mark adjustment.', 'Publications where you are a corresponding author or first author carry higher weightage.'],
  },
  {
    id: 'S3', title: 'Section III — Outreach & Extension',
    icon: Users, color: '#4a6fa5', maxMarks: 40,
    description: 'Accounts for industry collaboration, consultancy, community engagement, and professional memberships.',
    guidelines: [
      { label: 'Industry Consultancy', rule: 'Paid consultancy with an MOU or work order is eligible. Self-declared or informal consultancy is not valid unless backed by documentation.' },
      { label: 'Community Service', rule: 'Must be co-ordinated through the institutions NSS/ extension wing.Independently organised activities require prior dean / HoD approval.' },
      { label: 'Expert Lectures Given', rule: 'Invited talks at other recognised institutions (Accredited or autonomous) carry full marks. Webinar talks carry 50% of the marks.' },
      { label: 'Professional Memberships', rule: 'Life/annual membership of IEEE, ACM, ISTE, CSI, or equivalent bodies are eligible. Upload current-year membership certificate.' },
      { label: 'Editorial or Reviewer', rule: 'Active reviewer roles in indexed journals (minimum 3 reviews in the cycle year) are eligible. Attach reviewer acknowledgement emails.' },
    ],
    evidence: ['MOU / Work order copy', 'NSS participation certificate', 'Invitation letter for expert talk', 'Current-year membership card or certificate', 'Reviewer acknowledgement email'],
    warnings: ['Outreach score is capped at 50 marks regardless of volume of activity.', 'Activities prior to the appraisal cycle start date are not counted.'],
  },
  {
    id: 'S4', title: 'Section IV — Institutional Service',
    icon: ShieldCheck, color: '#6b8cba', maxMarks: 30,
    description: 'Rewards contributions to department governance, committees, administrative responsibilities, and student mentoring.',
    guidelines: [
      { label: 'Committee Membership', rule: 'Only institute-level or department-level officially constituted committees are eligible. Enter your role (chair/member) and the committee name accurately.' },
      { label: 'Examination Duties', rule: 'Invigilation, paper setting, and valuation duties are counted separately. Attach the examination duty report issued by the Controller of Examinations.' },
      {
        label: 'Student Mentoring', rule: 'Formally assigned mentors under the institutes mentoring program can claim this KPI.Upload the signed mentee record for the cycle year.'
      },
      { label: 'Event Coordination', rule: 'Coordinator role for approved institute events (technical fests, seminars, workshops) is eligible. Attach the event report and HoD endorsement.' },
      { label: 'Accreditation Support', rule: 'Active participation in Accreditation documentation tasks carries dedicated marks. Attach the IQAC coordinators endorsement.' },
    ],
    evidence: ['Committee appointment letter', 'Exam duty allotment sheet (CoE issued)', 'Mentee list (signed by HoD)', 'Event report + HoD endorsement', 'Internal Audit documentation proof'],
    warnings: ['Duplicate committee memberships (same committee different names) will be counted once only.', 'Roles taken after the cycle close date are not eligible.'],
  },
];

const GENERAL_RULES = [
  { icon: ClipboardList, title: 'Complete all mandatory fields', body: 'Every KPI row must have at least a data entry. Rows left blank will default to zero marks and cannot be updated after the submission deadline.' },
  { icon: Upload, title: 'Upload supporting evidence', body: 'Evidence files must be in PDF, JPG, PNG, XLS, or XLSX format and under 5 MB each. Files uploaded after the self-appraisal submission lock will not be accepted.' },
  { icon: Scale, title: 'Accuracy & Integrity', body: 'All entries are cross-verified by the HoD against department records. Misrepresentation of data is a serious academic misconduct and may result in disciplinary action.' },
  { icon: AlertTriangle, title: 'Submission deadline is final', body: 'Once submitted, your appraisal is locked for self-editing. The HoD will then review and may adjust scores. Request corrections through your HoD in writing only.' },
  { icon: Info, title: 'Scoring methodology', body: 'Scores are weighted per your designation (Professor / Associate Professor / Assistant Professor). The same KPI activity may carry different marks for different designations — refer to the KPI master document.' },
  { icon: CheckCircle2, title: 'Save frequently', body: 'Use the "Save Draft" button regularly. The system does not auto-save. An unsaved session that times out cannot be recovered.' },
];

/* ─── COMPONENT ─────────────────────────────────────────────────── */
export default function FacultyGuidelines() {
  const [expanded, setExpanded] = useState<string | null>('S1');

  return (
    <DashboardLayout navItems={NAV_ITEMS}>

      {/* PAGE HEADER */}
      <div className="mb-12 animate-in fade-in slide-in-from-left-4 duration-700">
        <p className="text-[10px] font-black uppercase tracking-[0.3em] text-academic-slate/60 mb-3">Institutional Policy — Appraisal Framework</p>
        <h1 className="font-sans text-4xl md:text-5xl font-black uppercase tracking-tighter leading-none text-academic-dark mb-6">Appraisal Guidelines</h1>
        <p className="text-academic-slate text-sm max-w-2xl font-medium leading-relaxed">
          Comprehensive procedural standards for the MIT-ADT Faculty Appraisal System. Each section defines entry rules, evidence requirements, and review-ready submission steps.
        </p>
      </div>

      {/* GENERAL RULES GRID */}
      <div className="mb-14">
        <div className="flex items-center gap-4 mb-8">
          <h2 className="font-sans text-xl font-black uppercase tracking-tighter text-academic-dark">General Protocols</h2>
          <div className="h-0.5 grow bg-academic-border" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {GENERAL_RULES.map(({ icon: Icon, title, body }) => (
            <div key={title} className="bg-white border border-academic-border rounded-sm p-6 flex gap-5 hover:border-academic-dark transition-all shadow-sm">
              <div className="w-10 h-10 bg-mit-gradient rounded-sm flex items-center justify-center shrink-0 shadow-md shadow-purple-600/10">
                <Icon size={18} className="text-white" />
              </div>
              <div>
                <p className="text-[11px] font-black uppercase tracking-widest text-academic-dark mb-2">{title}</p>
                <p className="text-[12px] text-academic-slate leading-relaxed font-medium">{body}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* SECTION-WISE GUIDELINES — ACCORDION */}
      <div className="mb-14">
        <div className="flex items-center gap-4 mb-8">
          <h2 className="font-sans text-xl font-black uppercase tracking-tighter text-academic-dark">Sectional Directives</h2>
          <div className="h-0.5 grow bg-academic-border" />
        </div>
        <div className="space-y-4">
          {SECTIONS.map((sec) => {
            const Icon = sec.icon;
            const isOpen = expanded === sec.id;
            return (
              <div key={sec.id} className={cn(
                "bg-white border transition-all duration-300 rounded-sm overflow-hidden",
                isOpen ? "border-academic-dark shadow-xl" : "border-academic-border hover:border-academic-dark/40 shadow-sm"
              )}>
                {/* ACCORDION HEADER */}
                <button
                  onClick={() => setExpanded(isOpen ? null : sec.id)}
                  className={cn(
                    "w-full flex items-center justify-between px-8 py-6 transition-colors",
                    isOpen ? "bg-academic-dark text-white" : "hover:bg-academic-paper/50"
                  )}
                >
                  <div className="flex items-center gap-6">
                    <div className={cn(
                      "w-12 h-12 rounded-sm flex items-center justify-center shrink-0 shadow-sm transition-all",
                      isOpen ? "bg-white/10" : "bg-academic-paper"
                    )}>
                      <Icon size={20} className={cn(isOpen ? "text-white" : "text-academic-dark")} />
                    </div>
                    <div className="text-left">
                      <p className={cn("text-base font-black uppercase tracking-tight", isOpen ? "text-white" : "text-academic-dark")}>{sec.title}</p>
                      <p className={cn("text-[10px] font-bold uppercase tracking-[0.2em] mt-1.5", isOpen ? "text-white/60" : "text-academic-slate/60")}>Maximum Score: {sec.maxMarks} Marks — {sec.guidelines.length} Requirements</p>
                    </div>
                  </div>
                  {isOpen ? <ChevronDown size={16} className="text-academic-slate" /> : <ChevronRight size={16} className="text-academic-slate" />}
                </button>

                {/* ACCORDION BODY */}
                {isOpen && (
                  <div className="border-t border-academic-border px-6 py-6 space-y-6 animate-in fade-in duration-200">
                    {/* Description */}
                    <p className="text-sm text-academic-slate leading-relaxed">{sec.description}</p>

                    {/* KPI Rules */}
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-academic-gold mb-3">KPI Entry Rules</p>
                      <div className="space-y-3">
                        {sec.guidelines.map(g => (
                          <div key={g.label} className="flex gap-3">
                            <div className="mt-1 w-4 h-4 rounded-full flex items-center justify-center shrink-0" style={{ backgroundColor: sec.color }}>
                              <span className="text-white text-[8px] font-bold">✓</span>
                            </div>
                            <div>
                              <p className="text-xs font-bold text-academic-dark">{g.label}</p>
                              <p className="text-[11px] text-academic-slate leading-relaxed mt-0.5">{g.rule}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Required Evidence */}
                    <div className="bg-academic-paper/40 rounded-sm p-4 border border-academic-border">
                      <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-academic-dark mb-3 flex items-center gap-2">
                        <Upload size={11} /> Required Evidence Documents
                      </p>
                      <ul className="space-y-1.5">
                        {sec.evidence.map(e => (
                          <li key={e} className="flex items-center gap-2 text-[11px] text-academic-slate">
                            <span className="w-1.5 h-1.5 rounded-full bg-academic-gold shrink-0" />
                            {e}
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Warnings */}
                    <div className="space-y-2">
                      {sec.warnings.map(w => (
                        <div key={w} className="flex items-start gap-2 bg-amber-50 border border-amber-200 rounded-sm px-4 py-3">
                          <AlertTriangle size={13} className="text-amber-600 mt-0.5 shrink-0" />
                          <p className="text-[11px] text-amber-800 leading-relaxed">{w}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* SCORING BAND TABLE */}
      <div className="bg-white border border-academic-border rounded-sm overflow-hidden mb-14 shadow-xl">
        <div className="bg-mit-gradient px-8 py-6">
          <p className="text-[10px] font-black uppercase tracking-[0.3em] text-white/70 mb-1">Appraisal Submission Details</p>
          <h3 className="text-xl font-black uppercase tracking-tighter text-white">Performance Band Matrix</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-academic-paper border-b border-academic-border">
                {['Performance Band', 'Score Range', 'Institutional Percentage', 'Executive Interpretation'].map(h => (
                  <th key={h} className="text-left px-8 py-4 text-[10px] font-black uppercase tracking-widest text-academic-slate/60">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-academic-border">
              {[
                { band: 'Outstanding', range: '270 – 300', pct: '90% – 100%', interp: 'Exceptional contribution across all sections', color: '#631976' },
                { band: 'Excellent', range: '240 – 269', pct: '80% – 89%', interp: 'Consistently high performance with minor gaps', color: '#631976' },
                { band: 'Very Good', range: '210 – 239', pct: '70% – 79%', interp: 'Strong performer; targeted improvements expected', color: '#631976' },
                { band: 'Good', range: '180 – 209', pct: '60% – 69%', interp: 'Meets expectations; specific KPI uplift recommended', color: '#F37021' },
                { band: 'Satisfactory', range: '150 – 179', pct: '50% – 59%', interp: 'Adequate performance with notable gaps', color: '#F37021' },
                { band: 'Needs Improvement', range: 'Below 150', pct: '< 50%', interp: 'Significant underperformance; PIP may be initiated', color: '#dc2626' },
              ].map(row => (
                <tr key={row.band} className="hover:bg-academic-paper/30 transition-colors">
                  <td className="px-8 py-4">
                    <span className="text-[11px] font-black uppercase tracking-widest" style={{ color: row.color }}>{row.band}</span>
                  </td>
                  <td className="px-8 py-4 text-[12px] text-academic-dark font-black tracking-tight">{row.range}</td>
                  <td className="px-8 py-4 text-[11px] text-academic-slate font-bold">{row.pct}</td>
                  <td className="px-8 py-4 text-[11px] text-academic-slate/80 font-medium leading-relaxed">{row.interp}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* FOOTER NOTE */}
      <div className="bg-mit-gradient rounded-sm p-10 text-center shadow-xl shadow-purple-600/10">
        <h4 className="text-white font-sans font-black uppercase tracking-tighter text-xl mb-3">Institutional Support Hub</h4>
        <p className="text-white/70 text-xs font-medium max-w-xl mx-auto leading-relaxed uppercase tracking-widest">
          Direct all procedural inquiries to the Internal Quality Assurance Cell (IQAC). Administrative overrides require formal Dean authorization.
        </p>
      </div>

    </DashboardLayout>
  );
}
