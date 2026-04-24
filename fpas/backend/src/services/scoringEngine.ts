import { KpiMaster, PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export function computeKpiScore(kpi: KpiMaster, input: any): number {
  const config = kpi.formulaConfig as any;
  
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
      kpiScores: true,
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

    // RECOMPUTE: If dataInput exists, redo the marks calculation to ensure logic parity
    if (score.dataInput && typeof score.dataInput === 'object' && Object.keys(score.dataInput).length > 0) {
      score.selfScore = computeKpiScore(kpiMeta, score.dataInput);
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

    let finalVal = score.selfScore || 0;
    if (score.hodScore !== null && score.hodScore !== undefined) finalVal = score.hodScore;
    if (score.deanScore !== null && score.deanScore !== undefined) finalVal = score.deanScore;

    if (score.kpiCode === '5.1') {
      const hodVal = score.hodScore || 0;
      const deanVal = score.deanScore || 0;
      finalVal = Math.round((hodVal + deanVal) / 2);
    }

    return prisma.kpiScore.update({
      where: { id: score.id },
      data: { computedScore: finalVal }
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
