import React from 'react';
import { DashboardLayout } from '@/components/dashboard/DashboardLayout';
import { 
  BookOpen, 
  Target, 
  Zap, 
  ShieldCheck, 
  HelpCircle, 
  MessageSquare,
  FileText,
  FlaskConical,
  Users,
  Award
} from 'lucide-react';

const FAQ_DATA = [
  {
    category: "Appraisal Structure",
    icon: BookOpen,
    questions: [
      {
        q: "What is the new 5-section model?",
        a: "The system is built on five core academic sections: Section I (Teaching, 125 pts), Section II (Research, 50 pts), Section III (Outreach, 50 pts), Section IV (Service, 30 pts), and Section V (Professional Qualities, 45 pts). Each section is weighted according to institutional requirements."
      },
      {
        q: "How is my final score calculated?",
        a: "Raw scores from each section are scaled against institutional benchmarks for your specific designation (Professor, Associate, or Assistant) to produce weighted scores. The sum of these weighted scores out of 300 determines your Performance Band."
      }
    ]
  },
  {
    category: "AI & Insights",
    icon: Zap,
    questions: [
      {
        q: "What are 'Growth Insights'?",
        a: "Growth Insights are AI-generated recommendations based on your KPI data. They identify specific areas where you can improve your academic profile, such as increasing high-impact research or enhancing student feedback."
      },
      {
        q: "Who can see the AI report?",
        a: "Your performance report is visible to you, your Head of Department, and the Dean. It serves as a data-driven basis for professional development discussions."
      }
    ]
  },
  {
    category: "Evidence & Audit",
    icon: ShieldCheck,
    questions: [
      {
        q: "What count as valid evidence?",
        a: "Acceptable proof includes high-quality PDF scans of certificates, published papers, official appointment letters, or verified URLs. Each KPI has specific proof requirements listed in the Guidelines."
      },
      {
        q: "Can the HOD change my score?",
        a: "Yes. During the audit phase, the HOD and Dean can override self-claimed scores if the provided evidence is insufficient or does not meet institutional standards."
      }
    ]
  }
];

export default function HelpCenter() {
  return (
    <DashboardLayout navItems={[]}>
      <div className="max-w-4xl mx-auto py-12 px-6">
        {/* HEADER */}
        <div className="text-center mb-20">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-academic-dark text-white rounded-sm mb-8 shadow-2xl border-2 border-academic-gold/30">
            <HelpCircle size={40} className="text-academic-gold" />
          </div>
          <h1 className="font-serif text-5xl font-bold text-academic-dark italic mb-4">Registry Help Center</h1>
          <p className="text-academic-slate font-medium uppercase tracking-[0.4em] text-xs">Knowledge Base · Support · Guidelines</p>
        </div>

        {/* QUICK ACCESS GRID */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-20">
          {[
            { label: 'Teaching', icon: FileText, color: 'bg-blue-50 text-blue-700 border-blue-100' },
            { label: 'Research', icon: FlaskConical, color: 'bg-indigo-50 text-indigo-700 border-indigo-100' },
            { label: 'Outreach', icon: Users, color: 'bg-emerald-50 text-emerald-700 border-emerald-100' },
            { label: 'Service', icon: Award, color: 'bg-amber-50 text-amber-700 border-amber-100' },
            { label: 'Professional', icon: ShieldCheck, color: 'bg-academic-gold/5 text-academic-gold border-academic-gold/10' }
          ].map((item) => (
            <div key={item.label} className={`p-6 border rounded-sm transition-all hover:shadow-lg flex flex-col items-center text-center group cursor-help ${item.color}`}>
              <item.icon size={24} className="mb-4 transform group-hover:scale-110 transition-transform" />
              <span className="text-[10px] font-black uppercase tracking-widest">{item.label}</span>
            </div>
          ))}
        </div>

        {/* FAQ SECTIONS */}
        <div className="space-y-16 mb-20">
          {FAQ_DATA.map((section) => (
            <div key={section.category}>
              <div className="flex items-center gap-3 mb-8 pb-4 border-b border-academic-border">
                <div className="p-2 bg-academic-dark text-academic-gold rounded-sm">
                   <section.icon size={18} />
                </div>
                <h2 className="font-serif text-2xl font-bold text-academic-dark">{section.category}</h2>
              </div>
              <div className="space-y-8">
                {section.questions.map((faq, idx) => (
                  <div key={idx} className="group">
                    <h3 className="font-serif text-lg font-bold text-academic-dark mb-3 group-hover:text-academic-gold transition-colors">
                      {faq.q}
                    </h3>
                    <p className="text-sm text-academic-slate leading-relaxed border-l-2 border-academic-paper pl-6 italic">
                      {faq.a}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* SUPPORT FOOTEER */}
        <div className="bg-academic-dark text-white p-12 rounded-sm relative overflow-hidden shadow-2xl border border-academic-gold/20">
          <div className="relative z-10 flex flex-col md:flex-row justify-between items-center gap-10">
            <div>
              <h2 className="font-serif text-3xl font-bold italic mb-4">Still need assistance?</h2>
              <p className="text-academic-paper/50 text-xs font-bold uppercase tracking-widest leading-loose max-w-md">
                Our academic registry team is available for technical support and appraisal policy clarifications.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-4 w-full md:w-auto">
              <a 
                href="mailto:registry.support@mit.local" 
                className="flex items-center justify-center gap-3 px-8 py-4 bg-academic-gold text-academic-dark text-[10px] font-black uppercase tracking-widest hover:bg-white transition-all rounded-sm"
              >
                <MessageSquare size={14} /> Contact Registry
              </a>
              <button className="flex items-center justify-center gap-3 px-8 py-4 bg-white/10 text-white text-[10px] font-black uppercase tracking-widest hover:bg-white/20 transition-all rounded-sm border border-white/10">
                <Target size={14} /> Open Support Ticket
              </button>
            </div>
          </div>
          {/* Background Decoration */}
          <div className="absolute -right-20 -bottom-20 w-80 h-80 bg-academic-gold/10 rounded-full blur-[100px]" />
        </div>
      </div>
    </DashboardLayout>
  );
}
