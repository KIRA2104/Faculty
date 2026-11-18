import { Router } from 'express';
import { handleRouteError } from '../lib/httpErrors';
import { isCycleDeadlinePassed } from '../lib/cycleDates';
import prisma from '../lib/prisma';

import { authenticate, requireRole } from '../middleware/auth';
import { tryGenerateAiReport, tryGetGrowthInsights } from '../services/aiReportService';
import { recalculateAppraisalTotals } from '../services/scoringEngine';
import { readEvidence } from '../services/evidenceStorage';
import { writeAppraisalAudit } from '../services/appraisalAudit';
import { validateKpiData } from '../schemas/kpiSchemas';

const router = Router();


router.use(authenticate, requireRole(['DEAN']));

const getScopedDeanAppraisal = async (appraisalId: string, deanId: string) => {
  return prisma.appraisal.findFirst({
    where: {
      id: appraisalId,
      faculty: {
        department: {
          school: {
            deanFacultyId: deanId
          }
        }
      }
    },
    include: {
      kpiScores: { include: { evidenceFiles: { select: { id: true, fileName: true, fileType: true, fileSizeKb: true, uploadedAt: true, aiVerification: true, aiVerifiedAt: true } } } },
      faculty: {
        select: {
          id: true, employeeId: true, fullName: true, email: true, designation: true, departmentId: true,
          department: { select: { id: true, name: true, schoolId: true, school: { select: { id: true, name: true } } } },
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

// GET /api/dean/school/appraisals
router.get('/school/appraisals', async (req: any, res) => {
  try {
    const school = await prisma.school.findFirst({ where: { deanFacultyId: req.user.id } });
    if (!school) return res.status(404).json({ error: 'Not a DEAN of any school' });

    const activeCycle = await prisma.appraisalCycle.findFirst({ where: { status: 'OPEN' }, orderBy: { startDate: 'desc' }, select: { id: true, academicYear: true } });

    const departments = await prisma.department.findMany({ where: { schoolId: school.id } });
    const deptIds = departments.map((d: any) => d.id);

    const faculty = await prisma.faculty.findMany({
      where: { 
        departmentId: { in: deptIds },
        id: { not: req.user.id }, // Exclude the logged-in Dean
        isActive: true
      },
      select: {
        id: true, employeeId: true, fullName: true, email: true, designation: true, departmentId: true, isActive: true,
        department: { select: { id: true, name: true, schoolId: true } },
        hodDepartments: { select: { id: true } },
        appraisals: {
          where: { cycleId: activeCycle?.id || '__no_active_cycle__' },
          orderBy: { createdAt: 'desc' },
          include: { kpiScores: true, cycle: true }
        }
      }
    });

    res.json({ faculty, activeCycle });
  } catch (error: any) {
    return handleRouteError(res, error, 'dean route');
  }
});

// POST /api/dean/remind-hods — Notify all HODs in the school
router.post('/remind-hods', async (req: any, res) => {
  try {
    const school = await prisma.school.findFirst({
      where: { deanFacultyId: req.user.id },
      include: { departments: true }
    });

    if (!school) return res.status(404).json({ error: 'School not found for this Dean' });

    const hodIds = school.departments
      .map(d => d.hodFacultyId)
      .filter((id): id is string => id !== null);

    if (hodIds.length === 0) {
      return res.json({ message: 'No HODs found to notify.' });
    }

    // Create notifications for each HOD
    await prisma.notification.createMany({
      data: hodIds.map(hodId => ({
        userId: hodId,
        message: `DEAN REMINDER: Please prioritize the completion of outstanding appraisal reviews for your department.`,
        type: 'REMINDER'
      }))
    });

    res.json({ message: `Verification reminders sent to ${hodIds.length} Department Heads.` });
  } catch (error: any) {
    console.error('Remind HODs Error:', error);
    return handleRouteError(res, error, 'dean route');
  }
});


// GET /api/dean/audit/reports — Detailed AI reports for all faculty in school
router.get('/audit/reports', async (req: any, res) => {
  try {
    const isAdmin = req.user.role === 'ADMIN';
    const baseStatus: any = isAdmin 
      ? { not: 'DRAFT' } 
      : { in: ['SUBMITTED', 'HOD_REVIEW', 'DEAN_REVIEW', 'LOCKED'] };

    let facultyFilter: any = {};

    if (!isAdmin) {
      const dean = await prisma.faculty.findUnique({
        where: { id: req.user.id },
        include: { deanSchools: true }
      });

      if (!dean || dean.deanSchools.length === 0) {
        return res.status(403).json({ error: 'Not a Dean of any school' });
      }

      const schoolIds = dean.deanSchools.map(s => s.id);
      const departments = await prisma.department.findMany({
        where: { schoolId: { in: schoolIds } }
      });
      const deptIds = departments.map(d => d.id);

      facultyFilter = {
        departmentId: { in: deptIds }
      };
    }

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
        status: baseStatus,
        faculty: facultyFilter
      },
      include: {
        faculty: { select: { id: true, employeeId: true, fullName: true, email: true, designation: true, department: { select: { id: true, name: true } } } },
        cycle: true,
        kpiScores: { include: { evidenceFiles: { select: { id: true, fileName: true, fileType: true, fileSizeKb: true, uploadedAt: true, aiVerification: true, aiVerifiedAt: true } } } }
      },
      orderBy: { updatedAt: 'desc' }
    });

    res.json({ appraisals, activeCycle, selectedCycle, cycles });
  } catch (error: any) {
    console.error('Audit Reports Error:', error);
    return handleRouteError(res, error, 'dean route');
  }
});

// GET /api/dean/appraisal/:appraisalId
router.get('/appraisal/:appraisalId', async (req: any, res) => {
  const { appraisalId } = req.params;
  try {
    const appraisal = await getScopedDeanAppraisal(appraisalId, req.user.id);
    if (!appraisal) {
      return res.status(404).json({ error: 'Appraisal record not found in your school' });
    }
    res.json({ appraisal });
  } catch (error: any) {
    return handleRouteError(res, error, 'dean route');
  }
});

// PUT /api/dean/appraisal/:appraisalId/kpi/:kpiCode
router.put('/appraisal/:appraisalId/kpi/:kpiCode', async (req: any, res) => {
  const { appraisalId, kpiCode } = req.params;
  const { deanScore, remarks, dataInput } = req.body;
  
  try {
    const appraisal = await getScopedDeanAppraisal(appraisalId, req.user.id);
    if (!appraisal) {
      return res.status(404).json({ error: 'Appraisal not found in your school' });
    }

    if (appraisal.status !== 'DEAN_REVIEW') {
      return res.status(403).json({ error: 'Dean scoring is allowed only during Dean review' });
    }
    if (['CLOSED', 'LOCKED'].includes(appraisal.cycle.status)) return res.status(403).json({ error: 'This appraisal cycle is closed and cannot be changed.' });
    if (isCycleDeadlinePassed(appraisal.cycle.deanDeadline)) return res.status(403).json({ error: 'The Dean review deadline has passed' });
    if (dataInput !== undefined && !kpiCode.startsWith('5.')) return res.status(400).json({ error: 'Reviewer changes to faculty KPI claims are not allowed.' });
    if (dataInput !== undefined) {
      const validation = validateKpiData(kpiCode, dataInput);
      if (validation.success === false) return res.status(400).json({ error: 'Invalid reviewer rating data.', details: validation.errors });
    }

    const hasScore = deanScore !== undefined && deanScore !== null && deanScore !== '';
    const parsedScore = hasScore ? Number(deanScore) : undefined;
    if (hasScore && (typeof deanScore !== 'number' && typeof deanScore !== 'string' || typeof deanScore === 'string' && !/^(?:\d+\.?\d*|\.\d+)$/.test(deanScore.trim()))) {
      return res.status(400).json({ error: 'Score must be a valid number.' });
    }
    if (remarks !== undefined && (typeof remarks !== 'string' || remarks.length > 4000)) return res.status(400).json({ error: 'Remarks must be text no longer than 4,000 characters.' });

    if (parsedScore !== undefined) {
      const kpi = await prisma.kpiMaster.findUnique({ where: { kpiCode } });
      if (!Number.isFinite(parsedScore) || !kpi || parsedScore < 0 || parsedScore > kpi.maxMarks) {
        return res.status(400).json({ error: `Score must be a finite value between 0 and ${kpi?.maxMarks ?? 'the configured maximum'}` });
      }
    }

    const prior = appraisal.kpiScores.find((score: any) => score.kpiCode === kpiCode);
    await prisma.$transaction(async (tx) => {
      const live = await tx.appraisal.findUnique({ where: { id: appraisalId }, select: { status: true, cycleId: true } });
      const cycle = live ? await tx.appraisalCycle.findUnique({ where: { id: live.cycleId }, select: { status: true } }) : null;
      if (!live || live.status !== 'DEAN_REVIEW') throw Object.assign(new Error('Appraisal state changed. Refresh and review it again.'), { statusCode: 409 });
      if (!cycle || ['CLOSED', 'LOCKED'].includes(cycle.status)) throw Object.assign(new Error('This appraisal cycle is closed and cannot be changed.'), { statusCode: 403 });
      const saved = await tx.kpiScore.upsert({
        where: { appraisalId_kpiCode: { appraisalId, kpiCode } },
        update: { deanScore: parsedScore, remarks, dataInput: dataInput === undefined ? undefined : dataInput },
        create: { appraisalId, kpiCode, deanScore: parsedScore, remarks, dataInput: dataInput || {} }
      });
      await writeAppraisalAudit({
        appraisalId, actorId: req.user.id, actorRole: 'DEAN', action: 'KPI_REVIEW_UPDATED', kpiCode,
        oldValue: prior ? { score: prior.deanScore, remarks: prior.remarks, ...(kpiCode.startsWith('5.') ? { dataInput: prior.dataInput } : {}) } : null,
        newValue: { score: saved.deanScore, remarks: saved.remarks, ...(kpiCode.startsWith('5.') ? { dataInput: saved.dataInput } : {}) }
      }, tx);
    }, { isolationLevel: 'Serializable' });

    await recalculateAppraisalTotals(appraisalId);
    res.json({ message: 'Dean score updated and totals recalculated' });
  } catch (error: any) {
    console.error("Dean Update Error:", error);
    return handleRouteError(res, error, 'dean route');
  }
});

// POST /api/dean/appraisal/:appraisalId/generate-report — On-demand report generation
router.post('/appraisal/:appraisalId/generate-report', async (req: any, res) => {
  const { appraisalId } = req.params;
  try {
    const appraisal = await getScopedDeanAppraisal(appraisalId, req.user.id);

    if (!appraisal) return res.status(404).json({ error: 'Appraisal not found in your school' });
    if (appraisal.status === 'DRAFT') return res.status(403).json({ error: 'Reports are available after the faculty submits the appraisal.' });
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

    if (!aiText) return res.json({ appraisal, aiReportUnavailable: true });

    const updated = await prisma.$transaction(async (tx) => {
      const result = await tx.appraisal.update({ where: { id: appraisalId }, data: { aiReportText: aiText, aiGeneratedAt: new Date() } });
      await writeAppraisalAudit({ appraisalId, actorId: req.user.id, actorRole: 'DEAN', action: 'AI_REPORT_GENERATED', oldValue: { aiGeneratedAt: appraisal.aiGeneratedAt }, newValue: { aiGeneratedAt: result.aiGeneratedAt } }, tx);
      return result;
    });

    res.json({ appraisal: updated, aiReportUnavailable: !aiText });
  } catch (error: any) {
    console.error("Report Generation Error:", error);
    return handleRouteError(res, error, 'dean route');
  }
});

// GET /api/dean/appraisal/:appraisalId/insights
router.get('/appraisal/:appraisalId/insights', async (req: any, res) => {
  const { appraisalId } = req.params;
  try {
    const appraisal = await getScopedDeanAppraisal(appraisalId, req.user.id);

    if (!appraisal) return res.status(404).json({ error: 'Appraisal not found' });

    // Insights allowed for all statuses to enable proactive review

    const insights = await tryGetGrowthInsights(
      appraisal.faculty,
      appraisal,
      appraisal.kpiScores
    );
    if (!insights) return res.status(503).json({ error: 'AI growth insights are currently unavailable. Please try again later.' });

    res.json(insights);
  } catch (error: any) {
    console.error("Insights Error:", error);
    return handleRouteError(res, error, 'dean route');
  }
});

// POST /api/dean/appraisal/:appraisalId/approve
router.post('/appraisal/:appraisalId/approve', async (req: any, res) => {
  const { appraisalId } = req.params;
  try {
    const appraisalContext = await getScopedDeanAppraisal(appraisalId, req.user.id);
    if (!appraisalContext) {
      return res.status(404).json({ error: 'Appraisal not found in your school' });
    }
    if (appraisalContext.status !== 'DEAN_REVIEW') {
      return res.status(400).json({ error: 'Only appraisals in DEAN_REVIEW can be approved' });
    }
    if (['CLOSED', 'LOCKED'].includes(appraisalContext.cycle.status)) return res.status(403).json({ error: 'This appraisal cycle is closed and cannot be changed.' });
    if (isCycleDeadlinePassed(appraisalContext.cycle.deanDeadline)) return res.status(403).json({ error: 'The Dean review deadline has passed' });

    // 0. Final sync
    await recalculateAppraisalTotals(appraisalId);
    
    // Build the final report before locking, so an AI outage cannot leave a locked record without a report.
    const appraisal = await getScopedDeanAppraisal(appraisalId, req.user.id);
    if (!appraisal) return res.status(404).json({ error: 'Appraisal not found in your school' });

    const weights = await prisma.designationWeight.findUnique({
      where: { designation: appraisal.faculty.designation }
    }) || { s1Max: 125, s2Max: 50, s3Max: 50, s4Max: 30, s5Max: 45 };

    // 2. Trigger Final Metric-Dense AI Report
    const aiText = await tryGenerateAiReport(
      appraisal.faculty, 
      appraisal, 
      appraisal.kpiScores,
      appraisal.faculty.appraisals,
      weights
    );
    
    // 3. Save Final AI Text to DB
    const finalAppraisal = await prisma.$transaction(async (tx) => {
      const cycle = await tx.appraisalCycle.findUnique({ where: { id: appraisal.cycleId }, select: { status: true } });
      if (!cycle || ['CLOSED', 'LOCKED'].includes(cycle.status)) throw Object.assign(new Error('This appraisal cycle is closed and cannot be changed.'), { statusCode: 403 });
      const lockResult = await tx.appraisal.updateMany({ where: { id: appraisalId, status: 'DEAN_REVIEW' }, data: { status: 'LOCKED', aiReportText: aiText ?? undefined, aiGeneratedAt: aiText ? new Date() : undefined } });
      if (lockResult.count !== 1) throw Object.assign(new Error('Appraisal state changed during approval. Refresh and review it again.'), { statusCode: 409 });
      await writeAppraisalAudit({ appraisalId, actorId: req.user.id, actorRole: 'DEAN', action: 'APPROVED_AND_LOCKED', oldValue: { status: 'DEAN_REVIEW' }, newValue: { status: 'LOCKED' } }, tx);
      return tx.appraisal.findUnique({ where: { id: appraisalId } });
    }, { isolationLevel: 'Serializable' });

    res.json({ appraisal: finalAppraisal, aiReportUnavailable: !aiText });
  } catch (error: any) {
    return handleRouteError(res, error, 'dean route');
  }
});

// POST /api/dean/appraisal/:appraisalId/reset
router.post('/appraisal/:appraisalId/reset', async (req: any, res) => {
  const { appraisalId } = req.params;
  try {
    const appraisal = await getScopedDeanAppraisal(appraisalId, req.user.id);
    if (!appraisal) return res.status(403).json({ error: 'Unauthorized: Appraisal not in your school domain' });
    if (appraisal.status !== 'DEAN_REVIEW') return res.status(400).json({ error: 'Only an appraisal in Dean review can be returned to draft' });
    if (['CLOSED', 'LOCKED'].includes(appraisal.cycle.status)) return res.status(403).json({ error: 'This appraisal cycle is closed and cannot be changed.' });

    const updated = await prisma.$transaction(async (tx) => {
      const changed = await tx.appraisal.updateMany({ where: { id: appraisalId, status: 'DEAN_REVIEW', cycle: { status: { notIn: ['CLOSED', 'LOCKED'] } } }, data: { status: 'DRAFT', aiReportText: null, aiGeneratedAt: null } });
      if (changed.count !== 1) throw Object.assign(new Error('Appraisal state changed or its cycle was closed.'), { statusCode: 409 });
      await writeAppraisalAudit({ appraisalId, actorId: req.user.id, actorRole: 'DEAN', action: 'RETURNED_TO_DRAFT', oldValue: { status: 'DEAN_REVIEW' }, newValue: { status: 'DRAFT' } }, tx);
      return tx.appraisal.findUniqueOrThrow({ where: { id: appraisalId } });
    }, { isolationLevel: 'Serializable' });

    res.json({ message: 'Appraisal reset to DRAFT by Dean', appraisal: updated });
  } catch (error: any) {
    return handleRouteError(res, error, 'dean route');
  }
});


// GET /api/dean/appraisal/evidence/:fileId
router.get('/appraisal/evidence/:fileId', async (req: any, res) => {
  const { fileId } = req.params;
  try {
    const evidence = await prisma.evidenceFile.findUnique({
      where: { id: fileId },
      include: { kpiScore: { include: { appraisal: { include: { faculty: { include: { department: true } } } } } } }
    });

    if (!evidence) return res.status(404).json({ error: 'Evidence not found' });

    // Check Dean authority (same school)
    const school = await prisma.school.findFirst({ where: { deanFacultyId: req.user.id } });
    if (!school || evidence.kpiScore.appraisal.faculty.department.schoolId !== school.id) {
      return res.status(403).json({ error: 'Unauthorized: Not in your school' });
    }

    const isSpreadsheet = ['application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'].includes(evidence.fileType);
    res.set({
      'Content-Type': evidence.fileType,
      'Content-Disposition': isSpreadsheet ? `attachment; filename*=UTF-8''${encodeURIComponent(evidence.fileName)}` : 'inline',
      'X-Content-Type-Options': 'nosniff'
    });
    res.send(await readEvidence(evidence.filePath));
  } catch (error: any) {
    return handleRouteError(res, error, 'dean route');
  }
});

export default router;
