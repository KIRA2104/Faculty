export const KPI_DATA = [
  {
    code: '1.1',
    section: 1,
    title: 'Teaching Workload Completion',
    description: 'Percentage of allotted sessions (lectures + tutorials + practicals) actually conducted',
    formulaDesc: '100% = 15 | 90–99% = 13 | 80–89% = 11 | 70–79% = 8 | Below 70% = 5',
    max: 15,
    type: 'SLAB'
  },
  {
    code: '1.2',
    section: 1,
    title: 'Innovative Teaching Methods',
    description: 'Use of student-centred methods: flipped classroom, PBL, case study, ICT tools, simulation, collaborative learning, gamification',
    formulaDesc: '3 marks per unique method (max 5 methods × 3 = 15)',
    max: 15,
    type: 'COUNT_MULTIPLY'
  },
  {
    code: '1.3',
    section: 1,
    title: 'Extra Teaching / Remedial Classes',
    description: 'Additional classes for slow learners, bridge courses, or teaching beyond standard workload',
    formulaDesc: '2 marks per session (max 5 sessions × 2 = 10)',
    max: 10,
    type: 'COUNT_MULTIPLY'
  },
  {
    code: '1.4',
    section: 1,
    title: 'Examination Duties',
    description: 'Paper setting, answer evaluation, invigilation, question bank contribution',
    formulaDesc: 'Paper setting = 3/paper (max 2) | Evaluation = 2/duty (max 2) | Invigilation = 1/slot (max 2) | QB = 2\nSub-scores: 6 + 4 + 2 + 2 = 14 possible → CAPPED at 10',
    max: 10,
    type: 'COMPOSITE_CAPPED'
  },
  {
    code: '1.5',
    section: 1,
    title: 'Student Pass Percentage',
    description: 'Average pass percentage across all courses taught in the academic year',
    formulaDesc: '≥90% = 10 | 80–89% = 8 | 70–79% = 6 | 60–69% = 4 | 50–59% = 2 | <50% = 0',
    max: 10,
    type: 'SLAB'
  },
  {
    code: '1.6',
    section: 1,
    title: 'Student Feedback Score',
    description: 'Average feedback rating from ERP-based student satisfaction survey (scale of 5)',
    formulaDesc: '≥4.5 = 10 | 4.0–4.49 = 8 | 3.5–3.99 = 6 | 3.0–3.49 = 4 | <3.0 = 2',
    max: 10,
    type: 'SLAB'
  },
  {
    code: '1.7',
    section: 1,
    title: 'Course Revision / New Courses',
    description: 'Syllabus revision or introduction of new courses approved by Board of Studies',
    formulaDesc: '5 marks per course (max 2 courses × 5 = 10)',
    max: 10,
    type: 'COUNT_MULTIPLY'
  },
  {
    code: '1.8',
    section: 1,
    title: 'Stakeholder Feedback Collection',
    description: 'Collecting and analysing feedback from: Students (course exit) + Alumni + Industry/Employer',
    formulaDesc: 'Student exit survey = 5 | Alumni feedback = 2.5 | Industry feedback = 2.5\nAll three = 10 | Any two = 7.5 | Any one = 5 | None = 0',
    max: 10,
    type: 'COMPOSITE'
  },
  {
    code: '1.9',
    section: 1,
    title: 'Course File & Lesson Plan Preparation',
    description: 'Timely preparation of: Course Outcomes, lesson plan, PPTs, assignments, lab manuals, previous papers, CO-PO mapping',
    formulaDesc: '100% on time = 25 | 90–99% = 22 | 80–89% = 18 | 70–79% = 14 | 60–69% = 10 | <60% = 5',
    max: 25,
    type: 'SLAB'
  },
  {
    code: '1.10',
    section: 1,
    title: 'Mentor-Mentee Meetings',
    description: 'Regular mentoring of ~20 assigned students covering academic and personal support',
    formulaDesc: 'Four sub-criteria, 2.5 each:\n(a) Meetings held (≥4/sem) = 2.5 | (b) Documentation = 2.5 | (c) Cases handled = 2.5 | (d) Impact evidence = 2.5',
    max: 10,
    type: 'COMPOSITE'
  },
  {
    code: '2.1',
    section: 2,
    title: 'Research Papers (Indexed Journals)',
    description: 'Papers in Scopus / Web of Science / UGC-CARE listed journals',
    formulaDesc: '1st or 2nd author = 25/paper | 3rd or 4th author = 15/paper | 5th+ author = 10/paper\nSum capped at 50',
    max: 50,
    type: 'WEIGHTED_SUM_CAPPED'
  },
  {
    code: '2.2',
    section: 2,
    title: 'Books / Book Chapters / Conference Papers',
    description: 'Books with ISBN, book chapters, edited volumes, funded conference papers',
    formulaDesc: 'Book (sole/1st author, ISBN) = 25 | Book chapter = 15 | Edited volume = 15 | Funded conference paper = 20\nSum capped at 50',
    max: 50,
    type: 'WEIGHTED_SUM_CAPPED'
  },
  {
    code: '2.3',
    section: 2,
    title: 'Funded Research Projects',
    description: 'Research projects with funding from internal (seed) or external (DST, AICTE, UGC, industry) sources',
    formulaDesc: 'External funding sanctioned = 50 | Internal seed sanctioned = 25 | External applied = 20 | Internal applied = 10\nHighest applicable score only (not summed)',
    max: 50,
    type: 'MAX_CATEGORY'
  },
  {
    code: '2.4',
    section: 2,
    title: 'Consultancy / Corporate Training',
    description: 'Revenue from consulting or corporate training for external organisations',
    formulaDesc: 'Revenue ≥ ₹25,000 = 50 | Revenue > ₹0 but < ₹25,000 = 25 | No revenue = 0',
    max: 50,
    type: 'THRESHOLD'
  },
  {
    code: '2.5',
    section: 2,
    title: 'Student Research Outcomes',
    description: 'Outcomes from student projects: patents, papers, hackathon wins, copyrights, seed funding',
    formulaDesc: 'Student patent filed = 20 | Student paper published = 15 | Hackathon win (State/National) = 20 | Copyright = 5 | Seed funding = 20\nSum capped at 50',
    max: 50,
    type: 'WEIGHTED_SUM_CAPPED'
  },
  {
    code: '2.6',
    section: 2,
    title: 'Professional Development (FDP / MOOC / Certification)',
    description: 'Own learning: MOOCs, FDPs (must be ≥5 days), global certifications, refresher/orientation courses',
    formulaDesc: 'MOOC (≥4 weeks) = 25 | FDP (2 weeks) = 20 | FDP (1 week) = 10 | Global cert = 20 | Orientation/Refresher = 25\nSum capped at 50. FDPs under 5 days = 0.',
    max: 50,
    type: 'WEIGHTED_SUM_CAPPED'
  },
  {
    code: '2.7',
    section: 2,
    title: 'Invited Talks / Expert Lectures / Reviewer',
    description: 'Keynote talks, invited lectures, session chair, journal reviewer appointments',
    formulaDesc: '5 marks per activity (max 10 activities = 50)',
    max: 50,
    type: 'COUNT_MULTIPLY'
  },
  {
    code: '2.8',
    section: 2,
    title: 'Conferences / Workshops Organised',
    description: 'Organising (not attending) conferences, workshops, seminars, exhibitions',
    formulaDesc: 'International event = 25 | National event = 20 | University/School event = 10\nSum capped at 50',
    max: 50,
    type: 'WEIGHTED_SUM_CAPPED'
  },
  {
    code: '2.9',
    section: 2,
    title: 'E-Content / Digital Initiatives',
    description: 'E-learning content for SWAYAM/NPTEL/LMS/YouTube; automation tools',
    formulaDesc: 'SWAYAM/NPTEL course = 25 | LMS/YouTube module = 10 | Automation tool = 20\nSum capped at 50',
    max: 50,
    type: 'WEIGHTED_SUM_CAPPED'
  },
  {
    code: '2.10',
    section: 2,
    title: 'Patents / IPR',
    description: 'Patents (filed/published/granted), copyrights, design registrations',
    formulaDesc: 'Patent granted = 25 | Patent published = 10 | Patent filed = 10 | Copyright = 5 | Design registration = 10\nSum capped at 50',
    max: 50,
    type: 'WEIGHTED_SUM_CAPPED'
  },
  {
    code: '2.11',
    section: 2,
    title: 'Industry MoUs & Collaborations',
    description: 'Active MoUs with industry/institutions — must have documented activity with outcomes',
    formulaDesc: 'Per active MoU: Signed MoU = 15 + Activity with outcome = 10 → Total 25/MoU\n2 active MoUs = 50. MoU without activity evidence = 0',
    max: 50,
    type: 'COUNT_MULTIPLY'
  },
  {
    code: '3.1',
    section: 3,
    title: 'Student Co-curricular Activities',
    description: 'Organising technical events, student clubs, hackathons, exhibitions',
    formulaDesc: '2 marks per activity, capped at 10',
    max: 10,
    type: 'COUNT_MULTIPLY'
  },
  {
    code: '3.2',
    section: 3,
    title: 'Extension & Social Outreach',
    description: 'NSS, NCC, community development, outreach programmes',
    formulaDesc: '2 marks per activity, capped at 10',
    max: 10,
    type: 'COUNT_MULTIPLY'
  },
  {
    code: '3.3',
    section: 3,
    title: 'Sports & Cultural Events',
    description: 'Organising or participating in sports/cultural events',
    formulaDesc: '2 marks per activity, capped at 10',
    max: 10,
    type: 'COUNT_MULTIPLY'
  },
  {
    code: '3.4',
    section: 3,
    title: 'Industry Interaction (Capacity Building)',
    description: 'Industrial visits, guest lectures, internship facilitation, value-added courses',
    formulaDesc: '2 marks per activity, capped at 10',
    max: 10,
    type: 'COUNT_MULTIPLY'
  },
  {
    code: '3.5',
    section: 3,
    title: 'Academic / Admin Responsibilities',
    description: 'Programme Head, Exam Head, Internship Coordinator, PBL Coordinator, IQAC member, etc.',
    formulaDesc: 'Head=10, Member=7',
    max: 10,
    type: 'ROLE_BASED'
  },
  {
    code: '4.1',
    section: 4,
    title: 'Contribution to University',
    description: 'University committees, academic council, governing body participation',
    formulaDesc: 'Committee = 8 | Event = 4 | Cap = 8',
    max: 8,
    type: 'COMPOSITE_CAPPED'
  },
  {
    code: '4.2',
    section: 4,
    title: 'Contribution to Institute',
    description: 'Dept. coordination, admissions, newsletter, brochure, alumni work',
    formulaDesc: '4 per activity | Cap = 8',
    max: 8,
    type: 'COMPOSITE_CAPPED'
  },
  {
    code: '4.3',
    section: 4,
    title: 'Contribution to Trust',
    description: 'Trust-level initiatives, strategic planning, policy drafting',
    formulaDesc: '3 per initiative | Cap = 6',
    max: 6,
    type: 'COMPOSITE_CAPPED'
  },
  {
    code: '4.4',
    section: 4,
    title: 'Contribution to Society',
    description: 'Blood donation, awareness drives, gender sensitisation, SDG activities, community service',
    formulaDesc: '4 per activity | Cap = 8',
    max: 8,
    type: 'COMPOSITE_CAPPED'
  },
  {
    code: '5.1',
    section: 5,
    title: 'Flexibility',
    description: 'Willingness to adapt to changes in teaching assignments, schedules, or departmental requirements.',
    formulaDesc: '5=Exceptional, 4=Very Good, 3=Good, 2=Average, 1=Needs Improvement',
    max: 5,
    type: 'RATING'
  },
  {
    code: '5.2',
    section: 5,
    title: 'Responsiveness',
    description: 'Timeliness in responding to communications from students, colleagues, and administration.',
    formulaDesc: '5=Exceptional, 4=Very Good, 3=Good, 2=Average, 1=Needs Improvement',
    max: 5,
    type: 'RATING'
  },
  {
    code: '5.3',
    section: 5,
    title: 'Innovation',
    description: 'Evidence of creative problem-solving and original thinking in academic or admin tasks.',
    formulaDesc: '5=Exceptional, 4=Very Good, 3=Good, 2=Average, 1=Needs Improvement',
    max: 5,
    type: 'RATING'
  },
  {
    code: '5.4',
    section: 5,
    title: 'Initiative & Risk-Taking',
    description: 'Proactively identifying needs and leading new initiatives or experiments.',
    formulaDesc: '5=Exceptional, 4=Very Good, 3=Good, 2=Average, 1=Needs Improvement',
    max: 5,
    type: 'RATING'
  },
  {
    code: '5.5',
    section: 5,
    title: 'Interpersonal Skills',
    description: 'Quality of interactions with students, peers, and non-teaching staff.',
    formulaDesc: '5=Exceptional, 4=Very Good, 3=Good, 2=Average, 1=Needs Improvement',
    max: 5,
    type: 'RATING'
  },
  {
    code: '5.6',
    section: 5,
    title: 'Collaboration',
    description: 'Contribution to team goals and effectiveness in team environments.',
    formulaDesc: '5=Exceptional, 4=Very Good, 3=Good, 2=Average, 1=Needs Improvement',
    max: 5,
    type: 'RATING'
  },
  {
    code: '5.7',
    section: 5,
    title: 'Leadership',
    description: 'Ability to inspire, guide, and support colleagues or students.',
    formulaDesc: '5=Exceptional, 4=Very Good, 3=Good, 2=Average, 1=Needs Improvement',
    max: 5,
    type: 'RATING'
  },
  {
    code: '5.8',
    section: 5,
    title: 'Feedback Seeking',
    description: 'Actively requesting and constructively processing performance feedback.',
    formulaDesc: '5=Exceptional, 4=Very Good, 3=Good, 2=Average, 1=Needs Improvement',
    max: 5,
    type: 'RATING'
  },
  {
    code: '5.9',
    section: 5,
    title: 'Self-Improvement',
    description: 'Tangible efforts to update skills and evolve professionally.',
    formulaDesc: '5=Exceptional, 4=Very Good, 3=Good, 2=Average, 1=Needs Improvement',
    max: 5,
    type: 'RATING'
  }
];
