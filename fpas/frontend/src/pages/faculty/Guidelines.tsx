import { useState } from 'react';
import { DashboardLayout } from '@/components/dashboard/DashboardLayout';
import { cn } from '@/lib/utils';
import {
  LayoutDashboard, History, FileText,
  BookOpen, FlaskConical, Users, ShieldCheck, Star,
  AlertTriangle, CheckCircle2, Info, ChevronDown, ChevronRight, ClipboardList, Upload, Scale
} from 'lucide-react';

const NAV_ITEMS = [
  { label: 'Overview', href: '/faculty/dashboard', icon: LayoutDashboard },
  { label: 'Past Cycles', href: '/faculty/history', icon: History },
  { label: 'Guidelines', href: '/faculty/guidelines', icon: FileText },
];

/* ─── DATA ─────────────────────────────────────────────────────── */
const SECTIONS = [
  {
    id: 'S1', title: 'Section I — Teaching & Learning',
    icon: BookOpen, color: '#1a2744', maxMarks: 125,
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
    icon: FlaskConical, color: '#b8933f', maxMarks: 50,
    description: 'Covers journal publications, conference papers, patents, funded projects, and research supervision.',
    guidelines: [
      { label: 'Journal Publications', rule: 'Only peer-reviewed publications in UGC-CARE, Scopus, or Web of Science indexed journals are eligible. Pre-prints or non-indexed papers are NOT counted.' },
      { label: 'Conference Papers', rule: 'Must be published in proceedings with an ISBN/ISSN. Poster presentations are awarded at 50% of full paper weightage.' },
      { label: 'Patents', rule: 'Filed patents (Indian or international) must have the application number. Only granted patents receive full marks; filed patents receive partial credit.' },
      { label: 'Funded Projects', rule: 'Enter the funding amount in INR. Only extramural funded projects (DST, AICTE, DBT, ICMR, industry) are eligible. Internal seed grants have a separate cap.' },
      { label: 'PhD Supervision', rule: 'Only registered full-time PhD scholars are counted. Co-supervisors receive 50% of the marks. M.Tech thesis supervision has a separate KPI.' },
    ],
    evidence: ['DOI-linked publication printout or acceptance letter', 'Patent application/grant certificate', 'Funding sanction letter', 'Research scholar registration certificate'],
    warnings: ['Self-plagiarised or retracted papers will result in a negative mark adjustment.', 'Publications where you are a corresponding author or first author carry higher weightage.'],
  },
  {
    id: 'S3', title: 'Section III — Outreach & Extension',
    icon: Users, color: '#4a6fa5', maxMarks: 50,
    description: 'Accounts for industry collaboration, consultancy, community engagement, and professional memberships.',
    guidelines: [
      { label: 'Industry Consultancy', rule: 'Paid consultancy with an MOU or work order is eligible. Self-declared or informal consultancy is not valid unless backed by documentation.' },
      { label: 'Community Service', rule: 'Must be co-ordinated through the institutions NSS/ extension wing.Independently organised activities require prior dean / HoD approval.' },
      { label: 'Expert Lectures Given', rule: 'Invited talks at other recognised institutions (NAAC accredited or autonomous) carry full marks. Webinar talks carry 50% of the marks.' },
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
      { label: 'Accreditation Support', rule: 'Active participation in NAAC/NBA documentation tasks carries dedicated marks. Attach the IQAC coordinators endorsement.' },
    ],
    evidence: ['Committee appointment letter', 'Exam duty allotment sheet (CoE issued)', 'Mentee list (signed by HoD)', 'Event report + HoD endorsement', 'IQAC/NBA documentation proof'],
    warnings: ['Duplicate committee memberships (same committee different names) will be counted once only.', 'Roles taken after the cycle close date are not eligible.'],
  },
  {
    id: 'S5', title: 'Section V — Competencies & Personal Qualities',
    icon: Star, color: '#d4a853', maxMarks: 45,
    description: 'This section is exclusively evaluated by your HoD and the Dean. No input or evidence upload is required from the faculty.',
    guidelines: [
      { label: 'No Action Required', rule: 'You do not need to fill out any KPIs or upload any documents for this section. It will be assessed after you submit your appraisal.' },
      { label: 'Assessment Criteria', rule: 'Evaluation is based on professional conduct, leadership, institutional alignment, and interdisciplinary collaboration.' }
    ],
    evidence: [],
    warnings: ['Scores for this section will remain blank until the HoD and Dean complete their reviews.'],
  },
];

const GENERAL_RULES = [
  { icon: ClipboardList, title: 'Complete all mandatory fields', body: 'Every KPI row must have at least a data entry. Rows left blank will default to zero marks and cannot be updated after the submission deadline.' },
  { icon: Upload, title: 'Upload supporting evidence', body: 'Evidence files must be in PDF, JPG, or PNG format and under 5 MB each. Files uploaded after the self-appraisal submission lock will not be accepted.' },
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
      <div className="mb-10">
        <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-academic-gold mb-2">Faculty Appraisal System · MIT-ADT University</p>
        <h1 className="font-serif text-4xl italic text-academic-dark mb-3">Appraisal Guidelines</h1>
        <p className="text-academic-slate text-sm max-w-2xl leading-relaxed">
          Read these guidelines carefully before filling your self-appraisal form. Each section explains what data to enter, what evidence is required, and what to avoid to ensure an accurate, audit-ready submission.
        </p>
      </div>

      {/* GENERAL RULES GRID */}
      <div className="mb-10">
        <h2 className="font-serif text-lg italic text-academic-dark mb-5 flex items-center gap-3">
          <span className="h-[2px] w-6 bg-academic-gold inline-block" /> General Rules
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {GENERAL_RULES.map(({ icon: Icon, title, body }) => (
            <div key={title} className="bg-white border border-academic-border rounded-sm p-5 flex gap-4">
              <div className="mt-0.5 w-8 h-8 bg-academic-paper rounded-sm flex items-center justify-center shrink-0">
                <Icon size={16} className="text-academic-gold" />
              </div>
              <div>
                <p className="text-xs font-bold text-academic-dark mb-1">{title}</p>
                <p className="text-[11px] text-academic-slate leading-relaxed">{body}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* SECTION-WISE GUIDELINES — ACCORDION */}
      <div className="mb-10">
        <h2 className="font-serif text-lg italic text-academic-dark mb-5 flex items-center gap-3">
          <span className="h-[2px] w-6 bg-academic-gold inline-block" /> Section-Wise Instructions
        </h2>
        <div className="space-y-3">
          {SECTIONS.map((sec) => {
            const Icon = sec.icon;
            const isOpen = expanded === sec.id;
            return (
              <div key={sec.id} className="bg-white border border-academic-border rounded-sm overflow-hidden">
                {/* ACCORDION HEADER */}
                <button
                  onClick={() => setExpanded(isOpen ? null : sec.id)}
                  className="w-full flex items-center justify-between px-6 py-4 hover:bg-academic-paper/50 transition-colors"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-8 h-8 rounded-sm flex items-center justify-center shrink-0" style={{ backgroundColor: sec.color + '18' }}>
                      <Icon size={16} style={{ color: sec.color }} />
                    </div>
                    <div className="text-left">
                      <p className="text-sm font-bold text-academic-dark">{sec.title}</p>
                      <p className="text-[10px] text-academic-slate mt-0.5">Max Marks: {sec.maxMarks} · {sec.guidelines.length} KPI rules</p>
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
      <div className="bg-white border border-academic-border rounded-sm overflow-hidden mb-10">
        <div className="bg-academic-dark px-6 py-4">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-academic-gold">Performance Band Reference</p>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-academic-paper border-b border-academic-border">
              {['Band', 'Score Range', 'Percentage', 'Interpretation'].map(h => (
                <th key={h} className="text-left px-6 py-3 text-[10px] font-bold uppercase tracking-widest text-academic-slate">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-academic-border">
            {[
              { band: 'Outstanding', range: '270 – 300', pct: '90% – 100%', interp: 'Exceptional contribution across all sections', color: '#16a34a' },
              { band: 'Excellent', range: '240 – 269', pct: '80% – 89%', interp: 'Consistently high performance with minor gaps', color: '#2563eb' },
              { band: 'Very Good', range: '210 – 239', pct: '70% – 79%', interp: 'Strong performer; targeted improvements expected', color: '#1a2744' },
              { band: 'Good', range: '180 – 209', pct: '60% – 69%', interp: 'Meets expectations; specific KPI uplift recommended', color: '#b8933f' },
              { band: 'Satisfactory', range: '150 – 179', pct: '50% – 59%', interp: 'Adequate performance with notable gaps', color: '#d97706' },
              { band: 'Needs Improvement', range: 'Below 150', pct: '< 50%', interp: 'Significant underperformance; PIP may be initiated', color: '#dc2626' },
            ].map(row => (
              <tr key={row.band} className="hover:bg-academic-paper/30 transition-colors">
                <td className="px-6 py-3">
                  <span className="text-[11px] font-bold" style={{ color: row.color }}>{row.band}</span>
                </td>
                <td className="px-6 py-3 text-[11px] text-academic-dark font-mono">{row.range}</td>
                <td className="px-6 py-3 text-[11px] text-academic-slate">{row.pct}</td>
                <td className="px-6 py-3 text-[11px] text-academic-slate">{row.interp}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* FOOTER NOTE */}
      <div className="bg-academic-dark rounded-sm p-6 text-center">
        <p className="text-white font-serif italic text-sm mb-1">Questions about your appraisal?</p>
        <p className="text-academic-gold/70 text-[11px]">Contact your HoD or the IQAC office. Do not make changes to submitted appraisals without written approval.</p>
      </div>

    </DashboardLayout>
  );
}
