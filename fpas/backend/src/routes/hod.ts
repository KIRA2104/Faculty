import { Router } from 'express';
import { handleRouteError } from '../lib/httpErrors';
import { isCycleDeadlinePassed } from '../lib/cycleDates';
import prisma from '../lib/prisma';

import { authenticate, requireRole } from '../middleware/auth';
import { recalculateAppraisalTotals } from '../services/scoringEngine';
import { tryGenerateAiReport, tryGetGrowthInsights } from '../services/aiReportService';
import { readEvidence } from '../services/evidenceStorage';

const router = Router();


router.use(authenticate, requireRole(['HOD']));

const getScopedHodAppraisal = async (appraisalId: string, hodId: string) => {
  return prisma.appraisal.findFirst({
    where: {
      id: appraisalId,
      faculty: {
        department: {
          hodFacultyId: hodId
        }
      }
    },
    include: {
      kpiScores: { include: { evidenceFiles: true } },
      faculty: {
        include: {
          department: true,
          appraisals: {
            where: { status: 'LOCKED', NOT: { id: appraisalId } },
            orderBy: { createdAt: 'desc' },
            take: 2
          }
        }
      },
      cycle: true
    }
  });
};

// GET /api/hod/department/faculty
router.get('/department/faculty', async (req: any, res) => {
  try {
    // Find department where user is HoD and include its associated school to find the Dean
    const dept = await prisma.department.findFirst({ 
       where: { hodFacultyId: req.user.id },
       include: { school: true }
    });
    if (!dept) return res.status(404).json({ error: 'Not an HOD of any department' });

    // Exclude the HoD themselves, and the Dean of the school from this department list
    const excludedIds = [req.user.id];
    if (dept.school?.deanFacultyId) {
      excludedIds.push(dept.school.deanFacultyId);
    }

    const faculty = await prisma.faculty.findMany({
      where: { 
        departmentId: dept.id,
        id: { notIn: excludedIds },
        deanSchools: { none: {} },
        isActive: true
      },
      include: { 
        appraisals: {
          where: { cycle: { status: 'OPEN' } },
          orderBy: { createdAt: 'desc' }
        }
      }
    });

    res.json({ faculty });
  } catch (error: any) {
    return handleRouteError(res, error, 'hod route');
  }
});

// GET /api/hod/appraisal/:appraisalId
router.get('/appraisal/:appraisalId', async (req: any, res) => {
  const { appraisalId } = req.params;
  try {
    const appraisal = await getScopedHodAppraisal(appraisalId, req.user.id);
    if (!appraisal) {
      return res.status(404).json({ error: 'Appraisal record not found in your department' });
    }

    res.json({ appraisal });
  } catch (error: any) {
    return handleRouteError(res, error, 'hod route');
  }
});

// GET /api/hod/appraisal/:appraisalId/insights
router.get('/appraisal/:appraisalId/insights', async (req: any, res) => {
  const { appraisalId } = req.params;
  try {
    const appraisal = await getScopedHodAppraisal(appraisalId, req.user.id);

    if (!appraisal) return res.status(404).json({ error: 'Appraisal not found' });

    const insights = await tryGetGrowthInsights(appraisal.faculty, appraisal, appraisal.kpiScores);
    if (!insights) return res.status(503).json({ error: 'AI growth insights are currently unavailable. Please try again later.' });
    res.json(insights);
  } catch (error: any) {
    console.error('Insights generation error:', error);
    res.status(500).json({ error: 'Failed to generate growth insights' });
  }
});

// PUT /api/hod/appraisal/:appraisalId/kpi/:kpiCode
router.put('/appraisal/:appraisalId/kpi/:kpiCode', async (req: any, res) => {
  const { appraisalId, kpiCode } = req.params;
  const { hodScore, remarks, dataInput } = req.body;
  
  try {
    const appraisal = await getScopedHodAppraisal(appraisalId, req.user.id);
    if (!appraisal) {
      return res.status(404).json({ error: 'Appraisal not found in your department' });
    }
    if (!['SUBMITTED', 'HOD_REVIEW'].includes(appraisal.status)) {
      return res.status(403).json({ error: 'HoD scoring is allowed only during the HoD review stage' });
    }
    if (isCycleDeadlinePassed(appraisal.cycle.hodDeadline)) return res.status(403).json({ error: 'The HoD review deadline has passed' });

    const parsedScore = (hodScore !== undefined && hodScore !== null && hodScore !== "") ? parseFloat(hodScore) : undefined;

    // VALIDATION: Check against maxMarks
    if (parsedScore !== undefined) {
      const kpi = await prisma.kpiMaster.findUnique({ where: { kpiCode } });
      if (!Number.isFinite(parsedScore) || !kpi || parsedScore < 0 || parsedScore > kpi.maxMarks) {
        return res.status(400).json({ error: `Score must be a finite value between 0 and ${kpi?.maxMarks ?? 'the configured maximum'}` });
      }
    }

    await prisma.kpiScore.upsert({
      where: { 
        appraisalId_kpiCode: { appraisalId, kpiCode } 
      },
      update: { 
        hodScore: parsedScore,
        remarks,
        dataInput: dataInput || undefined
      },
      create: {
        appraisalId,
        kpiCode,
        hodScore: parsedScore,
        remarks,
        dataInput: dataInput || {}
      }
    });

    await recalculateAppraisalTotals(appraisalId);
    res.json({ message: 'Score updated and totals recalculated' });
  } catch (error: any) {
    console.error("HOD Update Error:", error);
    return handleRouteError(res, error, 'hod route');
  }
});

// POST /api/hod/appraisal/:appraisalId/forward
router.post('/appraisal/:appraisalId/forward', async (req: any, res) => {
  const { appraisalId } = req.params;
  try {
    const initialAppraisal = await getScopedHodAppraisal(appraisalId, req.user.id);
    if (!initialAppraisal) return res.status(404).json({ error: 'Appraisal not found in your department' });
    if (!['SUBMITTED', 'HOD_REVIEW'].includes(initialAppraisal.status)) {
      return res.status(400).json({ error: 'Only submitted appraisals can be forwarded to the Dean' });
    }
    if (isCycleDeadlinePassed(initialAppraisal.cycle.hodDeadline)) return res.status(403).json({ error: 'The HoD review deadline has passed' });

    // Recalculate, then reload so the report uses the persisted totals and scores.
    await recalculateAppraisalTotals(appraisalId);
    const appraisal = await getScopedHodAppraisal(appraisalId, req.user.id);
    if (!appraisal) return res.status(404).json({ error: 'Appraisal not found in your department' });

    // 3. Robust weight lookup
    const weights = await prisma.designationWeight.findUnique({
      where: { designation: appraisal.faculty.designation }
    }) || { s1Max: 125, s2Max: 50, s3Max: 50, s4Max: 30, s5Max: 45 };

    // 4. Generate Metric-Dense AI Audit Report
    const aiText = await tryGenerateAiReport(
      appraisal.faculty, 
      appraisal, 
      appraisal.kpiScores,
      appraisal.faculty.appraisals, 
      weights
    );

    // 5. Update status and save AI report
    const updated = await prisma.appraisal.update({
      where: { id: appraisalId },
      data: {
        status: 'DEAN_REVIEW',
        aiReportText: aiText,
        aiGeneratedAt: aiText ? new Date() : undefined
      }
    });

    res.json({ appraisal: updated, aiReportUnavailable: !aiText });
  } catch (error: any) {
    console.error("HOD Forward Error:", error);
    return handleRouteError(res, error, 'hod route');
  }
});

// GET /api/hod/audit/reports
router.get('/audit/reports', async (req: any, res) => {
  try {
    const dept = await prisma.department.findFirst({ 
       where: { hodFacultyId: req.user.id }
    });
    if (!dept) return res.status(404).json({ error: 'Not an HOD' });

    const [activeCycle, cycles] = await Promise.all([prisma.appraisalCycle.findFirst({
      where: { status: 'OPEN' },
      orderBy: { startDate: 'desc' },
      select: { id: true, academicYear: true }
    }), prisma.appraisalCycle.findMany({
      orderBy: { startDate: 'desc' },
      select: { id: true, academicYear: true }
    })]);
    const requestedCycleId = typeof req.query.cycleId === 'string' ? req.query.cycleId : activeCycle?.id;
    const selectedCycle = cycles.find((cycle) => cycle.id === requestedCycleId) || null;
    if (req.query.cycleId && !selectedCycle) return res.status(400).json({ error: 'Invalid appraisal cycle' });
    if (!selectedCycle) return res.json({ appraisals: [], activeCycle, selectedCycle: null, cycles });

    const appraisals = await prisma.appraisal.findMany({
      where: { 
        cycleId: selectedCycle.id,
        faculty: { 
          departmentId: dept.id
        },
        status: { not: 'DRAFT' } // Show everything that started the workflow
      },
      include: {
        faculty: { include: { department: true } },
        cycle: true
      },
      orderBy: { createdAt: 'desc' }
    });

    res.json({ appraisals, activeCycle, selectedCycle, cycles });
  } catch (error: any) {
    return handleRouteError(res, error, 'hod route');
  }
});

// POST /api/hod/appraisal/:appraisalId/generate-report
router.post('/appraisal/:appraisalId/generate-report', async (req: any, res) => {
  const { appraisalId } = req.params;
  try {
    const appraisal = await getScopedHodAppraisal(appraisalId, req.user.id);

    if (!appraisal) return res.status(404).json({ error: 'Appraisal not found in your department' });

    const weights = await prisma.designationWeight.findUnique({
      where: { designation: appraisal.faculty.designation }
    }) || { s1Max: 125, s2Max: 50, s3Max: 50, s4Max: 30, s5Max: 45 };

    const aiText = await tryGenerateAiReport(
      appraisal.faculty, 
      appraisal, 
      appraisal.kpiScores,
      appraisal.faculty.appraisals,
      weights
    );

    const updated = await prisma.appraisal.update({
      where: { id: appraisalId },
      data: {
        aiReportText: aiText,
        aiGeneratedAt: aiText ? new Date() : undefined
      }
    });

    res.json({ appraisal: updated, aiReportUnavailable: !aiText });
  } catch (error: any) {
    console.error("AI Report Generation Error:", error);
    return handleRouteError(res, error, 'hod route');
  }
});

// GET /api/hod/appraisal/evidence/:fileId
router.get('/appraisal/evidence/:fileId', async (req: any, res) => {
  const { fileId } = req.params;
  try {
    const evidence = await prisma.evidenceFile.findUnique({
      where: { id: fileId },
      include: { kpiScore: { include: { appraisal: { include: { faculty: true } } } } }
    });

    if (!evidence) return res.status(404).json({ error: 'Evidence not found' });

    // Check HOD authority (where they are recorded as HoD for this department)
    const dept = await prisma.department.findFirst({
      where: { 
        id: evidence.kpiScore.appraisal.faculty.departmentId,
        hodFacultyId: req.user.id
      }
    });

    if (!dept) {
      return res.status(403).json({ error: 'Unauthorized: Not in your department and strictly not the HoD for this faculty member.' });
    }

    res.set({
      'Content-Type': evidence.fileType,
      'Content-Disposition': 'inline'
    });
    res.send(await readEvidence(evidence.filePath));
  } catch (error: any) {
    return handleRouteError(res, error, 'hod route');
  }
});

export default router;
