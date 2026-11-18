import { z } from 'zod';

/**
 * Zod schemas for KPI data input validation
 * These schemas validate the dataInput JSON stored in KpiScore model
 */

// ===== SECTION I: Teaching Performance =====

// KPI 1.1: Teaching Workload Completion
export const workloadSchema = z.object({
  rows: z.array(z.any()),
  totalAllotted: z.number().optional(),
  totalConducted: z.number().optional(),
  grandCompletionPct: z.number().optional(),
  calculatedScore: z.number().min(0).max(15),
}).passthrough();

// KPI 1.2: Innovative Teaching Methods
export const innovativeTeachingSchema = z.object({
  rows: z.array(z.any()),
  calculatedScore: z.number().min(0).max(15),
}).passthrough();

// KPI 1.3: Remedial Teaching
export const remedialTeachingSchema = z.object({
  rows: z.array(z.any()).optional(),
  calculatedScore: z.number().min(0).max(10),
}).passthrough();

// KPI 1.4: Examination Duties
export const examinationDutiesSchema = z.object({
  rows: z.array(z.any()).optional(),
  paperSetting: z.number().optional(),
  evaluation: z.number().optional(),
  invigilation: z.number().optional(),
  questionBank: z.boolean().optional(),
  calculatedScore: z.number().min(0).max(10),
}).passthrough();

// KPI 1.5: Student Pass Percentage
export const studentPassSchema = z.object({
  rows: z.array(z.any()).optional(),
  averagePassPct: z.number().optional(),
  calculatedScore: z.number().min(0).max(10),
}).passthrough();

// KPI 1.6: Student Feedback
export const studentFeedbackSchema = z.object({
  rows: z.array(z.any()).optional(),
  overallAvgRating: z.number().min(0).max(5).nullable().optional(), 
  averageRating: z.number().min(0).max(5).nullable().optional(),
  calculatedScore: z.number().min(0).max(10),
}).passthrough();

// KPI 1.7: Course Revision
export const courseRevisionSchema = z.object({
  rows: z.array(z.any()).optional(),
  calculatedScore: z.number().min(0).max(10),
}).passthrough();

// KPI 1.8: Stakeholder Feedback
export const stakeholderFeedbackSchema = z.object({
  rows: z.array(z.any()).optional(),
  studentExit: z.boolean().optional(),
  alumniFeedback: z.boolean().optional(),
  industryFeedback: z.boolean().optional(),
  calculatedScore: z.number().min(0).max(10),
}).passthrough();

// KPI 1.9: Course File Preparation
export const courseFileSchema = z.object({
  rows: z.array(z.any()).optional(),
  completionPct: z.number().min(0).max(100).optional(),
  calculatedScore: z.number().min(0).max(25),
}).passthrough();

// KPI 1.10: Mentor-Mentee
export const mentorMenteeSchema = z.object({
  rows: z.array(z.any()).optional(),
  meetingsHeld: z.boolean().optional(),
  documentation: z.boolean().optional(),
  casesHandled: z.boolean().optional(),
  impactEvidence: z.boolean().optional(),
  calculatedScore: z.number().min(0).max(10),
}).passthrough();

// ===== SECTION II: Research & Innovation =====

// KPI 2.1: Research Papers
export const researchPapersSchema = z.object({
  rows: z.array(z.any()).optional(),
  calculatedScore: z.number().min(0).max(50),
  totalPapers: z.number().min(0).optional(),
}).passthrough();

// KPI 2.2: Books and Conferences
export const booksConferencesSchema = z.object({
  rows: z.array(z.any()).optional(),
  calculatedScore: z.number().min(0).max(50),
}).passthrough();

// KPI 2.3: Funded Projects
export const fundedProjectsSchema = z.object({
  rows: z.array(z.any()).optional(),
  calculatedScore: z.number().min(0).max(50),
}).passthrough();

// KPI 2.4: Consultancy
export const consultancySchema = z.object({
  rows: z.array(z.any()).optional(),
  totalRevenue: z.number().optional(),
  calculatedScore: z.number().min(0).max(50),
}).passthrough();

// KPI 2.5: Student Research
export const studentResearchSchema = z.object({
  rows: z.array(z.any()).optional(),
  calculatedScore: z.number().min(0).max(50),
}).passthrough();

// KPI 2.6: Professional Development
export const professionalDevSchema = z.object({
  rows: z.array(z.any()).optional(),
  calculatedScore: z.number().min(0).max(50),
}).passthrough();

// KPI 2.7: Invited Talks
export const invitedTalksSchema = z.object({
  rows: z.array(z.any()).optional(),
  calculatedScore: z.number().min(0).max(50),
}).passthrough();

// KPI 2.8: Conferences Organised
export const conferencesOrganisedSchema = z.object({
  rows: z.array(z.any()).optional(),
  calculatedScore: z.number().min(0).max(50),
}).passthrough();

// KPI 2.9: E-Content
export const eContentSchema = z.object({
  rows: z.array(z.any()).optional(),
  calculatedScore: z.number().min(0).max(50),
}).passthrough();

// KPI 2.10: Patents
export const patentsSchema = z.object({
  rows: z.array(z.any()).optional(),
  calculatedScore: z.number().min(0).max(50),
}).passthrough();

// KPI 2.11: MoUs
export const mousSchema = z.object({
  rows: z.array(z.any()).optional(),
  calculatedScore: z.number().min(0).max(50),
}).passthrough();

// ===== SECTION III: Co-curricular & Outreach =====

// KPI 3.1: Co-curricular Activities
export const coCurricularSchema = z.object({
  rows: z.array(z.any()).optional(),
  calculatedScore: z.number().min(0).max(10),
}).passthrough();

// KPI 3.2: Extension Activities
export const extensionActivitiesSchema = z.object({
  rows: z.array(z.any()).optional(),
  calculatedScore: z.number().min(0).max(10),
}).passthrough();

// KPI 3.3: Sports & Cultural
export const sportsCulturalSchema = z.object({
  rows: z.array(z.any()).optional(),
  calculatedScore: z.number().min(0).max(10),
}).passthrough();

// KPI 3.4: Industry Interaction
export const industryInteractionSchema = z.object({
  rows: z.array(z.any()).optional(),
  calculatedScore: z.number().min(0).max(10),
}).passthrough();

// KPI 3.5: Admin Responsibilities
export const adminResponsibilitiesSchema = z.object({
  rows: z.array(z.any()).optional(),
  highestRole: z.enum(['None', 'Head', 'Member']).optional(),
  calculatedScore: z.number().min(0).max(10),
}).passthrough();

// ===== SECTION IV: University Contributions =====

// KPI 4.1: University Contribution
export const universityContributionSchema = z.object({
  rows: z.array(z.any()).optional(),
  calculatedScore: z.number().min(0).max(8),
}).passthrough();

// KPI 4.2: Institute Contribution
export const instituteContributionSchema = z.object({
  rows: z.array(z.any()).optional(),
  calculatedScore: z.number().min(0).max(8),
}).passthrough();

// KPI 4.3: Trust Contribution
export const trustContributionSchema = z.object({
  rows: z.array(z.any()).optional(),
  calculatedScore: z.number().min(0).max(6),
}).passthrough();

// KPI 4.4: Society Contribution
export const societyContributionSchema = z.object({
  rows: z.array(z.any()).optional(),
  calculatedScore: z.number().min(0).max(8),
}).passthrough();

// ===== SECTION V: Qualities (Rating-based) =====

// KPI 5.1-5.9: Qualities
export const qualitiesRatingSchema = z.object({
  rating: z.number().min(1).max(5).optional(),
  remarks: z.string().optional(),
}).passthrough();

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
    const errors: string[] = [];
    const inspect = (value: unknown, path: string, depth = 0): void => {
      if (depth > 10) { errors.push(`${path}: nesting is too deep`); return; }
      if (typeof value === 'string') {
        if (value.length > 5000) errors.push(`${path}: text is too long`);
      } else if (typeof value === 'number') {
        if (!Number.isFinite(value) || value < 0) errors.push(`${path}: must be a finite non-negative number`);
      } else if (Array.isArray(value)) {
        if (value.length > 200) errors.push(`${path}: too many entries`);
        value.slice(0, 200).forEach((item, index) => inspect(item, `${path}[${index}]`, depth + 1));
      } else if (value && typeof value === 'object') {
        for (const [key, nested] of Object.entries(value)) inspect(nested, path ? `${path}.${key}` : key, depth + 1);
      }
    };
    inspect(result.data, 'data');

    const rows = (result.data as any)?.rows;
    if (Array.isArray(rows)) {
      rows.forEach((row: any, index: number) => {
        if (!row || typeof row !== 'object' || Array.isArray(row)) {
          errors.push(`rows[${index}]: each entry must be an object`);
          return;
        }
        if (kpiCode === '1.5') {
          const appeared = Number(String(row.studentsAppeared ?? '').replace(/,/g, ''));
          const passed = Number(String(row.studentsPassed ?? '').replace(/,/g, ''));
          if (Number.isFinite(appeared) && Number.isFinite(passed) && passed > appeared) {
            errors.push(`rows[${index}]: students passed cannot exceed students appeared`);
          }
        }
        if (kpiCode === '1.6') {
          const rating = Number(String(row.averageRating ?? '').replace(/,/g, ''));
          if (Number.isFinite(rating) && rating > 5) errors.push(`rows[${index}]: average rating cannot exceed 5`);
        }
      });
    }

    if (errors.length) return { success: false, errors: [...new Set(errors)].slice(0, 30) };
    return { success: true, data: result.data };
  } else {
    const errors = result.error.issues.map(e => `${e.path.join('.')}: ${e.message}`);
    return { success: false, errors };
  }
}
