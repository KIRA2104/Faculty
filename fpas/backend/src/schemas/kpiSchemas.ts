import { z } from 'zod';

/**
 * Zod schemas for KPI data input validation
 * These schemas validate the dataInput JSON stored in KpiScore model
 */

// ===== SECTION I: Teaching Performance =====

// KPI 1.1: Teaching Workload Completion
export const workloadSchema = z.object({
  totalSessions: z.number().min(0),
  conductedSessions: z.number().min(0),
  grandCompletionPct: z.number().min(0).max(100),
  breakdown: z.array(z.object({
    type: z.string(),
    allotted: z.number().min(0),
    conducted: z.number().min(0),
  })).optional(),
});

// KPI 1.2: Innovative Teaching Methods
export const innovativeTeachingSchema = z.object({
  methods: z.array(z.object({
    name: z.string().min(1),
    description: z.string().min(1),
    count: z.number().min(1),
  })),
  calculatedScore: z.number().min(0).max(15),
});

// KPI 1.3: Remedial Teaching
export const remedialTeachingSchema = z.object({
  sessions: z.array(z.object({
    date: z.string(),
    topic: z.string().min(1),
    beneficiaries: z.number().min(1),
  })),
  calculatedScore: z.number().min(0).max(10),
});

// KPI 1.4: Examination Duties
export const examinationDutiesSchema = z.object({
  paperSetting: z.number().min(0).max(2),
  evaluation: z.number().min(0).max(2),
  invigilation: z.number().min(0).max(2),
  questionBank: z.boolean(),
  calculatedScore: z.number().min(0).max(10),
});

// KPI 1.5: Student Pass Percentage
export const studentPassSchema = z.object({
  courses: z.array(z.object({
    code: z.string().min(1),
    name: z.string().min(1),
    passPct: z.number().min(0).max(100),
  })),
  averagePassPct: z.number().min(0).max(100),
  calculatedScore: z.number().min(0).max(10),
});

// KPI 1.6: Student Feedback
export const studentFeedbackSchema = z.object({
  averageRating: z.number().min(0).max(5),
  calculatedScore: z.number().min(0).max(10),
});

// KPI 1.7: Course Revision
export const courseRevisionSchema = z.object({
  courses: z.array(z.object({
    name: z.string().min(1),
    type: z.enum(['revision', 'new']),
    academicYear: z.string(),
  })),
  calculatedScore: z.number().min(0).max(10),
});

// KPI 1.8: Stakeholder Feedback
export const stakeholderFeedbackSchema = z.object({
  studentExit: z.boolean(),
  alumniFeedback: z.boolean(),
  industryFeedback: z.boolean(),
  calculatedScore: z.number().min(0).max(10),
});

// KPI 1.9: Course File Preparation
export const courseFileSchema = z.object({
  completionPct: z.number().min(0).max(100),
  calculatedScore: z.number().min(0).max(25),
});

// KPI 1.10: Mentor-Mentee
export const mentorMenteeSchema = z.object({
  meetingsHeld: z.boolean(),
  documentation: z.boolean(),
  casesHandled: z.boolean(),
  impactEvidence: z.boolean(),
  calculatedScore: z.number().min(0).max(10),
});

// ===== SECTION II: Research & Innovation =====

// KPI 2.1: Research Papers
export const researchPapersSchema = z.object({
  rows: z.array(z.object({
    paperTitle: z.string().min(1, 'Paper title is required'),
    journalName: z.string().min(1, 'Journal name is required'),
    issn: z.string().regex(/^\d{4}-\d{4}$/, 'Invalid ISSN format'),
    indexing: z.enum(['Scopus', 'WoS (SSCI)', 'WoS (SCIE)', 'UGC-CARE I', 'UGC-CARE II', 'Multiple', 'Other', 'NA']),
    quartile: z.enum(['Q1', 'Q2', 'Q3', 'Q4', 'NA']),
    impactFactor: z.string().optional(),
    authorPosition: z.enum(['1st', '2nd', '3rd', '4th', '5th+']),
    totalAuthors: z.number().min(1).optional(),
    doi: z.string().optional(),
    pubDate: z.string().optional(),
    volumeIssue: z.string().optional(),
    mitAdtAffiliation: z.enum(['Yes', 'No']),
    predatoryCheck: z.enum(['Clean', 'Flag']),
    proofUploaded: z.enum(['Yes', 'No']),
    remarks: z.string().optional(),
  })),
  calculatedScore: z.number().min(0).max(50),
  totalPapers: z.number().min(0),
});

// KPI 2.2: Books and Conferences
export const booksConferencesSchema = z.object({
  books: z.array(z.object({
    title: z.string().min(1),
    type: z.enum(['book', 'chapter', 'edited']),
    isbn: z.string().optional(),
    authorPosition: z.enum(['sole', '1st', '2nd', '3rd+']),
  })).optional(),
  conferencePapers: z.array(z.object({
    title: z.string().min(1),
    funded: z.boolean(),
    level: z.enum(['international', 'national']),
  })).optional(),
  calculatedScore: z.number().min(0).max(50),
});

// KPI 2.3: Funded Projects
export const fundedProjectsSchema = z.object({
  projects: z.array(z.object({
    title: z.string().min(1),
    agency: z.string().min(1),
    amount: z.number().min(0),
    status: z.enum(['sanctioned', 'applied']),
    type: z.enum(['external', 'internal']),
    isCoPi: z.boolean(),
  })),
  calculatedScore: z.number().min(0).max(50),
});

// KPI 2.4: Consultancy
export const consultancySchema = z.object({
  projects: z.array(z.object({
    organization: z.string().min(1),
    title: z.string().min(1),
    revenue: z.number().min(0),
    duration: z.string(),
  })),
  totalRevenue: z.number().min(0),
  calculatedScore: z.number().min(0).max(50),
});

// KPI 2.5: Student Research
export const studentResearchSchema = z.object({
  rows: z.array(z.object({
    id: z.string(),
    studentName: z.string().min(1, 'Student name is required'),
    programme: z.string().min(1, 'Programme is required'),
    projectTitle: z.string().min(1, 'Project title is required'),
    level: z.enum(['PhD', 'Masters', 'Bachelors', 'Other', '']),
    status: z.enum(['Completed', 'Ongoing', '']),
    guideType: z.enum(['Main Guide', 'Co-Guide', '']),
    year: z.string().min(1, 'Year is required'),
    proofUploaded: z.enum(['Yes', 'No']),
    remarks: z.string().optional(),
  })),
  calculatedScore: z.number().min(0).max(25),
});

// KPI 2.6: Professional Development
export const professionalDevSchema = z.object({
  rows: z.array(z.object({
    id: z.string(),
    programmeTitle: z.string().min(1, 'Title is required'),
    duration: z.string().min(1, 'Duration is required'),
    organisedBy: z.string().min(1, 'Organizer is required'),
    level: z.enum(['International', 'National', 'State', 'University', '']),
    proofUploaded: z.enum(['Yes', 'No']),
    remarks: z.string().optional(),
  })),
  calculatedScore: z.number().min(0).max(50),
});

// KPI 2.7: Invited Talks
export const invitedTalksSchema = z.object({
  rows: z.array(z.object({
    id: z.string(),
    topic: z.string().min(1, 'Topic is required'),
    eventTitle: z.string().min(1, 'Event title is required'),
    organisedBy: z.string().min(1, 'Organizer is required'),
    level: z.enum(['International', 'National', 'State', 'University', '']),
    proofUploaded: z.enum(['Yes', 'No']),
    remarks: z.string().optional(),
  })),
  calculatedScore: z.number().min(0).max(50),
});

// KPI 2.8: Conferences Organised
export const conferencesOrganisedSchema = z.object({
  events: z.array(z.object({
    name: z.string().min(1),
    level: z.enum(['international', 'national', 'university']),
    role: z.string().min(1),
    date: z.string(),
  })),
  calculatedScore: z.number().min(0).max(50),
});

// KPI 2.9: E-Content
export const eContentSchema = z.object({
  content: z.array(z.object({
    type: z.enum(['swayam', 'nptel', 'lms', 'youtube', 'automation']),
    title: z.string().min(1),
    url: z.string().url().optional(),
    views: z.number().min(0).optional(),
  })),
  calculatedScore: z.number().min(0).max(50),
});

// KPI 2.10: Patents
export const patentsSchema = z.object({
  patents: z.array(z.object({
    title: z.string().min(1),
    type: z.enum(['granted', 'published', 'filed', 'copyright', 'design']),
    number: z.string().optional(),
    date: z.string(),
  })),
  calculatedScore: z.number().min(0).max(50),
});

// KPI 2.11: MoUs
export const mousSchema = z.object({
  mous: z.array(z.object({
    partnerName: z.string().min(1),
    signedDate: z.string(),
    activities: z.array(z.object({
      description: z.string().min(1),
      outcome: z.string().min(1),
      date: z.string(),
    })),
  })),
  calculatedScore: z.number().min(0).max(50),
});

// ===== SECTION III: Co-curricular & Outreach =====

// KPI 3.1: Co-curricular Activities
export const coCurricularSchema = z.object({
  activities: z.array(z.object({
    name: z.string().min(1),
    type: z.string(),
    date: z.string(),
    participants: z.number().min(1),
  })),
  calculatedScore: z.number().min(0).max(10),
});

// KPI 3.2: Extension Activities
export const extensionActivitiesSchema = z.object({
  activities: z.array(z.object({
    name: z.string().min(1),
    type: z.enum(['nss', 'ncc', 'community', 'outreach']),
    date: z.string(),
    impact: z.string().min(1),
  })),
  calculatedScore: z.number().min(0).max(10),
});

// KPI 3.3: Sports & Cultural
export const sportsCulturalSchema = z.object({
  activities: z.array(z.object({
    name: z.string().min(1),
    type: z.enum(['sports', 'cultural']),
    level: z.enum(['international', 'national', 'state', 'university', 'institute']),
    achievement: z.string().min(1),
  })),
  calculatedScore: z.number().min(0).max(10),
});

// KPI 3.4: Industry Interaction
export const industryInteractionSchema = z.object({
  activities: z.array(z.object({
    type: z.enum(['visit', 'guest_lecture', 'internship', 'vac']),
    partnerName: z.string().min(1),
    date: z.string(),
    participants: z.number().min(1),
  })),
  calculatedScore: z.number().min(0).max(10),
});

// KPI 3.5: Admin Responsibilities
export const adminResponsibilitiesSchema = z.object({
  highestRole: z.enum(['None', 'Head', 'Member']),
  roles: z.array(z.object({
    name: z.string().min(1),
    role: z.enum(['Head', 'Member']),
    academicYear: z.string(),
  })),
  calculatedScore: z.number().min(0).max(10),
});

// ===== SECTION IV: University Contributions =====

// KPI 4.1: University Contribution
export const universityContributionSchema = z.object({
  committees: z.array(z.object({
    name: z.string().min(1),
    type: z.enum(['committee', 'event']),
    role: z.string().min(1),
  })),
  calculatedScore: z.number().min(0).max(8),
});

// KPI 4.2: Institute Contribution
export const instituteContributionSchema = z.object({
  activities: z.array(z.object({
    type: z.enum(['coordination', 'admissions', 'newsletter', 'brochure', 'alumni']),
    description: z.string().min(1),
  })),
  calculatedScore: z.number().min(0).max(8),
});

// KPI 4.3: Trust Contribution
export const trustContributionSchema = z.object({
  initiatives: z.array(z.object({
    title: z.string().min(1),
    description: z.string().min(1),
    impact: z.string().optional(),
  })),
  calculatedScore: z.number().min(0).max(6),
});

// KPI 4.4: Society Contribution
export const societyContributionSchema = z.object({
  activities: z.array(z.object({
    type: z.enum(['blood_donation', 'awareness', 'gender', 'sdg', 'community']),
    title: z.string().min(1),
    date: z.string(),
    beneficiaries: z.number().min(1),
  })),
  calculatedScore: z.number().min(0).max(8),
});

// ===== SECTION V: Qualities (Rating-based) =====

// KPI 5.1-5.9: Qualities
export const qualitiesRatingSchema = z.object({
  rating: z.number().min(1).max(5),
  remarks: z.string().optional(),
});

// ===== Schema Map for lookup by KPI code =====

export const KPI_SCHEMAS: Record<string, z.ZodSchema> = {
  '1.1': workloadSchema,
  '1.2': innovativeTeachingSchema,
  '1.3': remedialTeachingSchema,
  '1.4': examinationDutiesSchema,
  '1.5': studentPassSchema,
  '1.6': studentFeedbackSchema,
  '1.7': courseRevisionSchema,
  '1.8': stakeholderFeedbackSchema,
  '1.9': courseFileSchema,
  '1.10': mentorMenteeSchema,
  '2.1': researchPapersSchema,
  '2.2': booksConferencesSchema,
  '2.3': fundedProjectsSchema,
  '2.4': consultancySchema,
  '2.5': studentResearchSchema,
  '2.6': professionalDevSchema,
  '2.7': invitedTalksSchema,
  '2.8': conferencesOrganisedSchema,
  '2.9': eContentSchema,
  '2.10': patentsSchema,
  '2.11': mousSchema,
  '3.1': coCurricularSchema,
  '3.2': extensionActivitiesSchema,
  '3.3': sportsCulturalSchema,
  '3.4': industryInteractionSchema,
  '3.5': adminResponsibilitiesSchema,
  '4.1': universityContributionSchema,
  '4.2': instituteContributionSchema,
  '4.3': trustContributionSchema,
  '4.4': societyContributionSchema,
  '5.1': qualitiesRatingSchema,
  '5.2': qualitiesRatingSchema,
  '5.3': qualitiesRatingSchema,
  '5.4': qualitiesRatingSchema,
  '5.5': qualitiesRatingSchema,
  '5.6': qualitiesRatingSchema,
  '5.7': qualitiesRatingSchema,
  '5.8': qualitiesRatingSchema,
  '5.9': qualitiesRatingSchema,
};

/**
 * Validate KPI data input against schema
 * @param kpiCode - The KPI code (e.g., '1.1', '2.1')
 * @param data - The dataInput JSON to validate
 * @returns { success: true, data: validatedData } | { success: false, errors: string[] }
 */
export function validateKpiData(kpiCode: string, data: any): { success: true; data: any } | { success: false; errors: string[] } {
  const schema = KPI_SCHEMAS[kpiCode];

  if (!schema) {
    return { success: false, errors: [`No validation schema found for KPI ${kpiCode}`] };
  }

  const result = schema.safeParse(data);

  if (result.success) {
    return { success: true, data: result.data };
  } else {
    const errors = result.error.issues.map(e => `${e.path.join('.')}: ${e.message}`);
    return { success: false, errors };
  }
}
