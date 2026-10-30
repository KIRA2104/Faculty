import { KpiMaster } from '@prisma/client';
import prisma from '../lib/prisma';

export function computeKpiScore(kpi: KpiMaster, input: any, evidenceCount = 0): number {
  const config = kpi.formulaConfig as any;
  const rows: any[] = Array.isArray(input?.rows) ? input.rows.filter((row: any) => row && typeof row === 'object' && !Array.isArray(row)) : [];
  const number = (value: any) => {
    const parsed = typeof value === 'string' ? Number(value.replace(/,/g, '')) : Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  };
  const hasText = (value: any) => typeof value === 'string' && value.trim() !== '';
  const namedRows = (field: string) => rows.filter((row) => hasText(row[field]));
  const capped = (value: number) => Math.max(0, Math.min(kpi.maxMarks, value));
  const slab = (value: number, thresholds: Array<[number, number]>) => {
    for (const [minimum, score] of thresholds) if (value >= minimum) return score;
    return 0;
  };

  // Recalculate the scores used by the current row-based forms from their raw rows.
  // Never use the browser's `calculatedScore` field as an authoritative value.
  switch (kpi.kpiCode) {
    case '1.1': {
      const allotted = rows.reduce((sum, row) => sum + number(row.lecturesAllotted) + number(row.tutorialsAllotted) + number(row.practicalsAllotted), 0);
      const conducted = rows.reduce((sum, row) => sum + number(row.lecturesConducted) + number(row.tutorialsConducted) + number(row.practicalsConducted) + number(row.makeupClasses), 0);
      const pct = allotted > 0 ? Math.round((conducted / allotted * 100) * 10) / 10 : 0;
      return capped(slab(pct, [[100, 15], [90, 13], [80, 11], [70, 8], [0, 5]]));
    }
    case '1.2': return capped(Math.min(15, new Set(namedRows('methodName').map((row) => row.methodType)).size * 3));
    case '1.3': return capped(Math.min(10, rows.filter((row) => hasText(row.topicSubject) && number(row.durationHours) >= 1).length * 2));
    case '1.4': {
      const dutyRows = namedRows('courseExamName');
      const caps: Record<string, [number, number]> = { 'Paper Setting': [3, 2], 'Answer Evaluation': [2, 2], Invigilation: [1, 2], 'Question Bank': [2, 1] };
      const counts: Record<string, number> = {};
      const total = dutyRows.reduce((sum, row) => {
        const [mark, max] = caps[row.dutyType] || [0, 0];
        const count = counts[row.dutyType] || 0;
        counts[row.dutyType] = count + 1;
        return sum + (count < max ? mark : 0);
      }, 0);
      return capped(Math.min(10, total));
    }
    case '1.5': {
      const valid = rows.filter((row) => hasText(row.courseNameCode) && number(row.studentsAppeared) > 0);
      const avg = valid.length ? Math.round(valid.reduce((sum, row) => sum + Math.round(number(row.studentsPassed) / number(row.studentsAppeared) * 1000) / 10, 0) / valid.length * 10) / 10 : 0;
      return capped(slab(avg, [[90, 10], [80, 8], [70, 6], [60, 4], [50, 2]]));
    }
    case '1.6': {
      const valid = rows.filter((row) => hasText(row.courseNameCode) && number(row.studentsEnrolled) > 0 && number(row.averageRating) > 0);
      if (!valid.length) return 0;
      const avg = Math.round(valid.reduce((sum, row) => sum + number(row.averageRating), 0) / valid.length * 100) / 100;
      return capped(slab(avg, [[4.5, 10], [4, 8], [3.5, 6], [3, 4], [0, 2]]));
    }
    case '1.7': return capped(Math.min(10, rows.filter((row) => hasText(row.courseNameCode) && ['New Course', 'Major Revision (≥30%)'].includes(row.courseType)).length * 5));
    case '1.8': return capped(rows.reduce((sum, row) => sum + (row.collected ? ({ student_exit: 5, alumni: 2.5, industry: 2.5 } as any)[row.type] || 0 : 0), 0));
    case '1.9': {
      const courses = namedRows('courseNameCode');
      if (!courses.length) return 0;
      const marks = courses.map((row) => {
        const required = row.labManual === 'NA' ? 7 : 8;
        const completed = [row.cosDefined, row.lessonPlan, row.pptsNotes, row.assignments, ...(row.labManual !== 'NA' ? [row.labManual] : []), row.previousPapers, row.copoMapping, row.coAttainment].filter((value) => value === 'Yes').length;
        const pct = completed / required * 100;
        return pct === 100 ? 25 : pct >= 90 ? 22 : pct >= 80 ? 18 : pct >= 70 ? 14 : pct >= 60 ? 10 : 5;
      });
      return capped(Number((marks.reduce((a, b) => a + b, 0) / marks.length).toFixed(2)));
    }
    case '1.10': return capped(rows.filter((row) => row.achieved === 'Yes').length * 2.5);
    case '2.1': {
      const authorMarks: Record<string, number> = { '1st': 25, '2nd': 25, '3rd': 15, '4th': 15, '5th+': 10 };
      const eligibleIndexing = new Set(['Scopus', 'WoS (SSCI)', 'WoS (SCIE)', 'UGC-CARE I', 'UGC-CARE II']);
      const eligibleRows = rows.filter((row) => hasText(row.paperTitle) && hasText(row.doi) && row.mitAdtAffiliation === 'Yes' && row.predatoryCheck === 'Clean' && eligibleIndexing.has(row.indexing) && Boolean(authorMarks[row.authorPosition]));
      if (eligibleRows.length === 0 || evidenceCount < eligibleRows.length) return 0;
      return capped(Math.min(50, eligibleRows.reduce((sum, row) => sum + authorMarks[row.authorPosition], 0)));
    }
    case '2.2': return capped(Math.min(50, rows.reduce((sum, row) => {
      if (!hasText(row.title)) return sum;
      return sum + (row.publicationType === 'Book (Sole/1st Author)' ? 25 : ['Book Chapter', 'Edited Volume'].includes(row.publicationType) ? 15 : row.publicationType === 'Funded Conf Paper' ? 20 : 0);
    }, 0)));
    case '2.3': return capped(Math.min(50, rows.reduce((sum, row) => {
      if (!hasText(row.title)) return sum;
      const amount = number(row.amount);
      const base = row.status === 'External Sanctioned' ? amount >= 500000 ? 40 : amount >= 100000 ? 25 : 15 : row.status === 'Internal Seed Sanctioned' ? 15 : row.status === 'External Applied' ? 10 : row.status === 'Internal Applied' ? 5 : 0;
      return sum + (row.role === 'Co-PI' ? Math.round(base * 0.7) : base);
    }, 0)));
    case '2.4': {
      const revenue = rows.reduce((sum, row) => sum + (hasText(row.clientOrg) && row.univAccount !== 'No' ? number(row.revenue) : 0), 0);
      return capped(revenue >= 100000 ? 25 : revenue >= 50000 ? 15 : revenue > 0 ? 10 : 0);
    }
    case '2.5': {
      const weights: Record<string, number> = { 'Student Patent Filed': 20, 'Student Paper Published': 15, 'Hackathon Win (State/National)': 20, 'Copyright Registered': 5, 'Seed Funding Received': 20 };
      return capped(Math.min(50, rows.reduce((sum, row) => sum + (row.guideAppt === 'Yes' ? weights[row.outcomeType] || 0 : 0), 0)));
    }
    case '2.6': {
      const weights: Record<string, number> = { 'MOOC (≥4 weeks)': 25, 'FDP (2 weeks)': 20, 'FDP (1 week)': 10, 'Global Certification': 20, 'Refresher/Orientation': 25 };
      return capped(Math.min(50, rows.reduce((sum, row) => sum + (hasText(row.programmeTitle) ? weights[row.type] || 0 : 0), 0)));
    }
    case '2.7': return capped(Math.min(50, rows.filter((row) => !!row.activityType).length * 5));
    case '2.8': return capped(Math.min(50, rows.reduce((sum, row) => {
      const days = number(row.durationDays);
      return sum + (row.level === 'International' && days >= 2 ? 25 : row.level === 'National' && days >= 2 ? 20 : row.level === 'University/School' && days >= 1 ? 10 : 0);
    }, 0)));
    case '2.9': return capped(Math.min(50, rows.reduce((sum, row) => sum + (row.contentType === 'SWAYAM/NPTEL Course' ? 25 : row.contentType === 'Automation Tool' ? 20 : ['LMS Module', 'YouTube Series'].includes(row.contentType) ? 10 : 0), 0)));
    case '2.10': return capped(Math.min(50, rows.reduce((sum, row) => {
      if (!hasText(row.title) || row.isUniversityAssignee !== 'Yes') return sum;
      return sum + (({ 'Patent Granted': 20, 'Patent Published': 10, 'Patent Filed': 5, Copyright: 5, 'Design Registration': 10 } as any)[row.iprType] || 0);
    }, 0)));
    case '2.11': return capped(Math.min(50, rows.reduce((sum, row) => {
      if (!hasText(row.activities) || !hasText(row.outcomes)) return sum;
      return sum + 10 + (row.signingDate && row.isRegisteredIQAC === 'Yes' ? 15 : 0);
    }, 0)));
    case '3.1': case '3.2': case '3.3': case '3.4': return capped(Math.min(10, namedRows('name').length * 2));
    case '3.5': return capped(rows.reduce((best, row) => hasText(row.name) ? Math.max(best, row.role === 'Head' ? 10 : row.role === 'Member' ? 7 : 0) : best, 0));
    case '4.1': case '4.2': case '4.4': return capped(Math.min(kpi.maxMarks, namedRows('name').length * 4));
    case '4.3': return capped(Math.min(6, namedRows('name').length * 3));
    case '5.1': return 0;
  }
  
  switch (kpi.formulaType) {

    case "SLAB": {
      const val = input[config.inputField] || 0;
      for (const slab of config.slabs) {
        const isMinMatch = val >= slab.min;
        const isMaxMatch = slab.max === undefined || slab.max === null || val <= slab.max;
        if (isMinMatch && isMaxMatch) return slab.score;
      }
      return 0;
    }

    case "COUNT_MULTIPLY": {
      const count = input[config.countField] || 0;
      return Math.min(count * config.multiplier, config.cap);
    }

    case "COMPOSITE": {
      let total = 0;
      for (const comp of config.components) {
        if (input[comp.field] === true || input[comp.field] === "Yes") {
          total += comp.value;
        }
      }
      return total;
    }

    case "COMPOSITE_CAPPED": {
      let total = 0;
      for (const comp of config.components) {
        const val = Math.min(input[comp.field] || 0, comp.max || Infinity);
        total += val * comp.weight;
      }
      return Math.min(total, config.cap);
    }

    case "WEIGHTED_SUM_CAPPED": {
      let total = 0;
      if (config.items && config.weights) {
        // Array of items with type field (e.g., papers, outcomes, programmes)
        const items = input[config.items] || [];
        for (const item of items) {
          const weight = config.weights[item.type] || 0;
          total += weight;
        }
      } else if (config.components) {
        for (const comp of config.components) {
          total += (input[comp.field] || 0) * comp.weight;
        }
      } else if (config.perItemComponents && config.items) {
        // 2.11 MoUs — each MoU has sub-components
        const items = input[config.items] || [];
        for (const item of items) {
          for (const comp of config.perItemComponents) {
            if (item[comp.field] === true || item[comp.field] === "Yes") {
              total += comp.value;
            }
          }
        }
      }
      return Math.min(total, config.cap);
    }

    case "MAX_CATEGORY": {
      // 2.3 Funded Projects — only highest category counts
      let max = 0;
      for (const cat of config.categories) {
        if (input[cat.field]) {
          const score = cat.score * (input.isCoPi ? config.coPiMultiplier : 1);
          max = Math.max(max, score);
        }
      }
      return max;
    }

    case "THRESHOLD": {
      const val = input[config.inputField] || 0;
      for (const t of config.thresholds) {
        if (val >= t.min) return t.score;
      }
      return 0;
    }

    case "ROLE_BASED": {
      // 3.5 Admin Responsibilities — only highest role
      const role = input.highestRole || "None";
      return config.roles[role] || 0;
    }
      
    default:
      return 0;
  }
}

export function computeScaledScore(rawScore: number, sectionRawMax: number, designationSectionMax: number): number {
  return Math.round((rawScore / sectionRawMax) * designationSectionMax);
}

export function getPerformanceBand(grandTotal: number): string {
  if (grandTotal >= 270) return "Outstanding";
  if (grandTotal >= 240) return "Very Good";
  if (grandTotal >= 210) return "Good";
  if (grandTotal >= 150) return "Satisfactory";
  return "Below Par";
}

export async function recalculateAppraisalTotals(appraisalId: string) {
  const appraisal = await prisma.appraisal.findUnique({
    where: { id: appraisalId },
    include: { 
      kpiScores: { include: { evidenceFiles: true } },
      faculty: true
    }
  });

  if (!appraisal) return;

  // Robust designation lookup
  let weights = await prisma.designationWeight.findUnique({
    where: { designation: appraisal.faculty.designation }
  });

  // Fallback 1: Try exact match if previous was maybe transformed
  if (!weights) {
    const allWeights = await prisma.designationWeight.findMany();
    weights = allWeights.find(w => 
      w.designation.toLowerCase().replace(/\s/g, '') === 
      appraisal.faculty.designation.toLowerCase().replace(/\s/g, '')
    ) || null;
  }

  if (!weights) {
    console.error(`[ScoringEngine] CRITICAL: No weights found for designation "${appraisal.faculty.designation}" on appraisal ${appraisalId}`);
    return;
  }

  const kpis = await prisma.kpiMaster.findMany();
  
  let s1Raw = 0; let s2Raw = 0; let s3Raw = 0; let s4Raw = 0; let s5Raw = 0;

  // 1. Recompute and Sum Raw Totals
  
  for (const score of appraisal.kpiScores) {
    const kpiMeta = kpis.find(k => k.kpiCode === score.kpiCode);
    if (!kpiMeta) {
      console.warn(`[ScoringEngine] KPI ${score.kpiCode} not found in master`);
      continue;
    }

    const eligibleForKpi = kpiMeta.targetDesignations.includes(appraisal.faculty.designation);
    if (!eligibleForKpi) {
      score.selfScore = 0;
      continue;
    }

    // RECOMPUTE: If dataInput exists, redo the marks calculation to ensure logic parity
    if (score.dataInput && typeof score.dataInput === 'object' && Object.keys(score.dataInput).length > 0) {
      score.selfScore = computeKpiScore(kpiMeta, score.dataInput, score.kpiCode === '2.1' ? score.evidenceFiles.length : 0);
    }

    let finalVal = score.selfScore || 0;
    // HOD/Dean overrides still take precedence if they exist
    if (score.hodScore !== null && score.hodScore !== undefined) finalVal = score.hodScore;
    if (score.deanScore !== null && score.deanScore !== undefined) finalVal = score.deanScore;

    // Skip section 5 here, handled separately
    if (kpiMeta.sectionNumber === 5) continue;

    if (kpiMeta.sectionNumber === 1) {
      s1Raw += finalVal;
    } else if (kpiMeta.sectionNumber === 2) {
      s2Raw += finalVal;
    } else if (kpiMeta.sectionNumber === 3) {
      s3Raw += finalVal;
    } else if (kpiMeta.sectionNumber === 4) {
      s4Raw += finalVal;
    }
  }

  // Calculate Section 5 Raw Score: 
  // If both HOD and Dean have scored, average it. If only one, use that one.
  const s5Kpi = appraisal.kpiScores.find(s => s.kpiCode === '5.1');
  if (s5Kpi) {
    const h = s5Kpi.hodScore;
    const d = s5Kpi.deanScore;
    
    if (h !== null && h !== undefined && d !== null && d !== undefined) {
      s5Raw = Math.round((h + d) / 2);
    } else {
      s5Raw = (h !== null && h !== undefined) ? h : (d !== null && d !== undefined ? d : 0);
    }
    console.log(`[ScoringEngine] S5 calculated: ${s5Raw} (HoD: ${h}, Dean: ${d})`);
  }

  // 2. Fire Async Updates for Computed Scores
  const updatePromises = appraisal.kpiScores.map(async (score) => {
    const kpiMeta = kpis.find(k => k.kpiCode === score.kpiCode);
    if (!kpiMeta) return;

    if (!kpiMeta.targetDesignations.includes(appraisal.faculty.designation)) {
      return prisma.kpiScore.update({ where: { id: score.id }, data: { selfScore: 0, computedScore: 0 } });
    }

    let finalVal = score.selfScore || 0;
    if (score.hodScore !== null && score.hodScore !== undefined) finalVal = score.hodScore;
    if (score.deanScore !== null && score.deanScore !== undefined) finalVal = score.deanScore;

    if (score.kpiCode === '5.1') {
      const h = score.hodScore;
      const d = score.deanScore;
      finalVal = h !== null && h !== undefined && d !== null && d !== undefined
        ? Math.round((h + d) / 2)
        : h !== null && h !== undefined ? h : d ?? 0;
    }

    return prisma.kpiScore.update({
      where: { id: score.id },
      data: { selfScore: score.selfScore, computedScore: finalVal }
    });
  });

  await Promise.all(updatePromises);

  // 3. Scale and Update Appraisal
  // Capping raw totals at the institutional "Raw Max" before scaling
  // S1: 125, S2: 550, S3: 50, S4: 30 (As per official Excel Formulas)
  const s1Weighted = computeScaledScore(Math.min(s1Raw, 125), 125, weights.s1Max);
  const s2Weighted = computeScaledScore(Math.min(s2Raw, 550), 550, weights.s2Max);
  const s3Weighted = computeScaledScore(Math.min(s3Raw, 50),  50,  weights.s3Max);
  const s4Weighted = computeScaledScore(Math.min(s4Raw, 30),  30,  weights.s4Max);
  const s5Weighted = computeScaledScore(Math.min(s5Raw, 45),  45,  (weights as any).s5Max);

  const grandTotal = s1Weighted + s2Weighted + s3Weighted + s4Weighted + s5Weighted;
  const percentage = (grandTotal / 300) * 100;
  const band = getPerformanceBand(grandTotal);

  await prisma.appraisal.update({
    where: { id: appraisalId },
    data: {
      s1Raw, s2Raw, s3Raw, s4Raw, s5Raw,
      s1Weighted, s2Weighted, s3Weighted, s4Weighted, s5Weighted,
      grandTotal,
      percentage,
      performanceBand: band
    } as any
  });
}
