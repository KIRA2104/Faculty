import { Router } from 'express';
import { handleRouteError } from '../lib/httpErrors';
import { isCycleDeadlinePassed } from '../lib/cycleDates';
import prisma from '../lib/prisma';
import { authenticate, requireRole } from '../middleware/auth';
import multer from 'multer';
import { validateKpiData } from '../schemas/kpiSchemas';
import { computeKpiScore, recalculateAppraisalTotals } from '../services/scoringEngine';
import { tryGetGrowthInsights } from '../services/aiReportService';
import { deleteEvidence, makeEvidenceObjectKey, readEvidence, saveEvidence } from '../services/evidenceStorage';
import { writeAppraisalAudit } from '../services/appraisalAudit';

const router = Router();

const getOpenCycle = async () => {
  const cycles = await prisma.appraisalCycle.findMany({
    where: { status: 'OPEN' },
    orderBy: { startDate: 'desc' },
    take: 2
  });

  if (cycles.length === 0) return null;
  if (cycles.length > 1) {
    throw new Error('Multiple appraisal cycles are OPEN. Please ask an administrator to resolve cycle state.');
  }
  return cycles[0];
};

// Secure file upload configuration
const fileFilter = (req: any, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  const allowedTypes = [
    'application/pdf',
    'image/jpeg',
    'image/png',
    'image/jpg',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  ];

  if (!allowedTypes.includes(file.mimetype)) {
    return cb(new Error('Invalid file type. Only PDF, JPEG, PNG, XLS, and XLSX are allowed.'));
  }
  cb(null, true);
};

const upload = multer({
  storage: multer.memoryStorage(),
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
    files: 3 // Max 3 files per KPI
  }
});

router.use(authenticate, requireRole(['FACULTY', 'HOD', 'DEAN']));

// GET /api/faculty/appraisal
router.get('/appraisal', async (req: any, res) => {
  try {
    const currentCycle = await getOpenCycle();

    let appraisal = await prisma.appraisal.findFirst({
      where: { 
        facultyId: req.user.id,
        cycle: { status: 'OPEN' }
      },
      include: { 
        kpiScores: { include: { evidenceFiles: { select: { id: true, fileName: true, fileType: true, fileSizeKb: true, uploadedAt: true } } } },
        cycle: true
      }
    });

    if (!appraisal) {
      if (!currentCycle) {
        return res.status(404).json({ error: 'No active appraisal cycle found. Please contact your administrator.' });
      }

      appraisal = await prisma.appraisal.create({
        data: {
          facultyId: req.user.id,
          cycleId: currentCycle.id,
          status: 'DRAFT'
        },
        include: { 
          kpiScores: { include: { evidenceFiles: { select: { id: true, fileName: true, fileType: true, fileSizeKb: true, uploadedAt: true } } } },
          cycle: true
        }
      });
    }

    // Fetch designation weights for section max values
    const faculty = await prisma.faculty.findUnique({ where: { id: req.user.id } });
    const weights = await prisma.designationWeight.findUnique({
      where: { designation: faculty?.designation }
    });

    res.json({
      appraisal,
      sectionMax: weights ? {
        s1: weights.s1Max,
        s2: weights.s2Max,
        s3: weights.s3Max,
        s4: weights.s4Max,
        s5: (weights as any).s5Max,
      } : undefined
    });
  } catch (error: any) {
    return handleRouteError(res, error, 'faculty route');
  }
});

// GET /api/faculty/history
router.get('/history', async (req: any, res) => {
  try {
    const historicalAppraisals = await prisma.appraisal.findMany({
      where: { facultyId: req.user.id },
      include: { cycle: true },
      orderBy: { cycle: { academicYear: 'desc' } }
    });
    res.json({ history: historicalAppraisals });
  } catch (error: any) {
    return handleRouteError(res, error, 'faculty route');
  }
});

// GET /api/faculty/appraisal/insights
router.get('/appraisal/insights', async (req: any, res) => {
  try {
    const appraisal = await prisma.appraisal.findFirst({
      where: { 
        facultyId: req.user.id,
        cycle: { status: 'OPEN' }
      },
      include: {
        kpiScores: true,
        faculty: true
      }
    });

    if (!appraisal) {
      return res.status(404).json({ error: 'Appraisal not found' });
    }

    const insights = await tryGetGrowthInsights(
      appraisal.faculty,
      appraisal,
      appraisal.kpiScores
    );
    if (!insights) return res.status(503).json({ error: 'AI growth insights are currently unavailable. Please try again later.' });

    res.json({ insights });
  } catch (error: any) {
    console.error('Insights Error:', error);
    return handleRouteError(res, error, 'faculty route');
  }
});

// GET /api/faculty/appraisal/:id
router.get('/appraisal/:id', async (req: any, res) => {
  try {
    const appraisal = await prisma.appraisal.findFirst({
      where: {
        id: req.params.id,
        facultyId: req.user.id
      },
      include: {
        kpiScores: { include: { evidenceFiles: { select: { id: true, fileName: true, fileType: true, fileSizeKb: true, uploadedAt: true } } } },
        faculty: { select: { id: true, employeeId: true, fullName: true, email: true, designation: true, departmentId: true, department: { select: { id: true, name: true, schoolId: true } } } }
      }
    });

    if (!appraisal) return res.status(404).json({ error: 'Appraisal not found or unauthorized' });

    res.json({ appraisal });
  } catch (error: any) {
    return handleRouteError(res, error, 'faculty route');
  }
});

// PUT /api/faculty/appraisal/kpi/:kpiCode
router.put('/appraisal/kpi/:kpiCode', async (req: any, res) => {
  const { kpiCode } = req.params;
  const { dataInput } = req.body;

  try {
    // Validate against schema
    const validation = validateKpiData(kpiCode, dataInput);
    if (validation.success === false) {
      return res.status(400).json({
        error: 'Validation failed',
        details: validation.errors
      });
    }

    const kpi = await prisma.kpiMaster.findUnique({
      where: { kpiCode }
    });

    if (!kpi) {
      return res.status(404).json({ error: 'KPI not found' });
    }

    const faculty = await prisma.faculty.findUnique({ where: { id: req.user.id }, select: { designation: true } });
    if (!faculty || !kpi.targetDesignations.includes(faculty.designation)) {
      return res.status(403).json({ error: 'This KPI does not apply to your designation' });
    }

    const appraisal = await prisma.appraisal.findFirst({
      where: { facultyId: req.user.id, cycle: { status: "OPEN" } },
      include: { cycle: true }
    });

    if (!appraisal) {
      return res.status(404).json({ error: 'Appraisal not found' });
    }

    if (appraisal.status !== 'DRAFT') {
      return res.status(403).json({ error: 'Appraisal is not in DRAFT state' });
    }
    if (isCycleDeadlinePassed(appraisal.cycle.selfDeadline)) return res.status(403).json({ error: 'The self-appraisal deadline has passed' });

    const validatedData = validation.data as Record<string, any>;
    const existingKpiScore = await prisma.kpiScore.findUnique({
      where: { appraisalId_kpiCode: { appraisalId: appraisal.id, kpiCode } },
      include: { evidenceFiles: { select: { id: true } } }
    });
    const computedScore = computeKpiScore(kpi, validatedData, kpiCode === '2.1' ? existingKpiScore?.evidenceFiles.length || 0 : 0);

    await prisma.$transaction(async (tx) => {
      const live = await tx.appraisal.findUnique({ where: { id: appraisal.id }, select: { status: true, cycleId: true } });
      const cycle = live ? await tx.appraisalCycle.findUnique({ where: { id: live.cycleId }, select: { status: true, selfDeadline: true } }) : null;
      if (!live || live.status !== 'DRAFT') throw Object.assign(new Error('Appraisal is no longer editable.'), { statusCode: 403 });
      if (!cycle || cycle.status !== 'OPEN') throw Object.assign(new Error('This appraisal cycle is closed.'), { statusCode: 403 });
      if (isCycleDeadlinePassed(cycle.selfDeadline)) throw Object.assign(new Error('The self-appraisal deadline has passed'), { statusCode: 403 });
      const prior = await tx.kpiScore.findUnique({ where: { appraisalId_kpiCode: { appraisalId: appraisal.id, kpiCode } } });
      await tx.kpiScore.upsert({
        where: { appraisalId_kpiCode: { appraisalId: appraisal.id, kpiCode } },
        update: { dataInput: validation.data, selfScore: computedScore, computedScore },
        create: { appraisalId: appraisal.id, kpiCode, dataInput: validation.data, selfScore: computedScore, computedScore }
      });
      await writeAppraisalAudit({
        appraisalId: appraisal.id, actorId: req.user.id, actorRole: req.user.role, action: 'FACULTY_KPI_UPDATED', kpiCode,
        oldValue: prior ? { dataInput: prior.dataInput } : null,
        newValue: { dataInput: validation.data }
      }, tx);
    }, { isolationLevel: 'Serializable' });

    await recalculateAppraisalTotals(appraisal.id);

    const kpiScore = await prisma.kpiScore.findUnique({ where: { appraisalId_kpiCode: { appraisalId: appraisal.id, kpiCode } } });
    res.json({ kpiScore, computedScore });
  } catch (error: any) {
    console.error('KPI save error:', error);
    return handleRouteError(res, error, 'faculty route');
  }
});

// POST /api/faculty/appraisal/kpi/:kpiCode/evidence
router.post('/appraisal/kpi/:kpiCode/evidence', upload.single('file'), async (req: any, res) => {
  const { kpiCode } = req.params;
  const file = req.file;

  if (!file) return res.status(400).json({ error: 'File is missing' });

  const rejectUpload = (status: number, error: string) => res.status(status).json({ error });

  const signature = file.buffer.subarray(0, 8);
  const isPdf = signature.subarray(0, 5).toString() === '%PDF-';
  const isPng = signature.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  const isJpeg = signature[0] === 0xff && signature[1] === 0xd8 && signature[2] === 0xff;
  const isLegacyExcel = signature.equals(Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]));
  // XLSX files are ZIP containers; verify the ZIP signature in addition to the browser MIME type.
  const isXlsx = signature[0] === 0x50 && signature[1] === 0x4b && [0x03, 0x05, 0x07].includes(signature[2]) && [0x04, 0x06, 0x08].includes(signature[3]);
  const isValidFile =
    (file.mimetype === 'application/pdf' && isPdf) ||
    (file.mimetype === 'image/png' && isPng) ||
    ((file.mimetype === 'image/jpeg' || file.mimetype === 'image/jpg') && isJpeg) ||
    (file.mimetype === 'application/vnd.ms-excel' && isLegacyExcel) ||
    (file.mimetype === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' && isXlsx);
  if (!isValidFile) {
    return rejectUpload(400, 'File contents do not match an allowed PDF, JPEG, PNG, XLS, or XLSX type');
  }

  let storedPath: string | undefined;
  try {
    const appraisal = await prisma.appraisal.findFirst({
      where: { facultyId: req.user.id, cycle: { status: "OPEN" } },
      include: { cycle: true }
    });

    if (!appraisal) return rejectUpload(404, 'Appraisal not found');
    if (appraisal.status !== 'DRAFT') {
      return rejectUpload(403, 'Evidence can only be uploaded while the appraisal is in DRAFT');
    }
    if (isCycleDeadlinePassed(appraisal.cycle.selfDeadline)) return rejectUpload(403, 'The self-appraisal deadline has passed');
    const [kpi, faculty] = await Promise.all([
      prisma.kpiMaster.findUnique({ where: { kpiCode } }),
      prisma.faculty.findUnique({ where: { id: req.user.id }, select: { designation: true } })
    ]);
    if (!kpi || !kpi.isActive || !faculty || !kpi.targetDesignations.includes(faculty.designation)) return rejectUpload(400, 'This KPI is not available for your appraisal.');

    const objectKey = makeEvidenceObjectKey(req.user.id, file.originalname);
    storedPath = await saveEvidence(objectKey, file.buffer, file.mimetype);

    const evidence = await prisma.$transaction(async (tx) => {
      const live = await tx.appraisal.findUnique({ where: { id: appraisal.id }, select: { status: true, cycleId: true } });
      const cycle = live ? await tx.appraisalCycle.findUnique({ where: { id: live.cycleId }, select: { status: true, selfDeadline: true } }) : null;
      if (!live || live.status !== 'DRAFT' || !cycle || cycle.status !== 'OPEN') throw Object.assign(new Error('This appraisal is no longer open for evidence uploads.'), { statusCode: 403 });
      if (isCycleDeadlinePassed(cycle.selfDeadline)) throw Object.assign(new Error('The self-appraisal deadline has passed'), { statusCode: 403 });
      const kpiScore = await tx.kpiScore.upsert({
        where: { appraisalId_kpiCode: { appraisalId: appraisal.id, kpiCode } },
        update: {},
        create: { appraisalId: appraisal.id, kpiCode, dataInput: {}, computedScore: 0 }
      });
      const existingEvidenceCount = await tx.evidenceFile.count({ where: { kpiScoreId: kpiScore.id } });
      if (existingEvidenceCount >= 3) throw Object.assign(new Error('A maximum of three evidence files is allowed per KPI.'), { statusCode: 400 });
      const created = await tx.evidenceFile.create({ data: { kpiScoreId: kpiScore.id, fileName: file.originalname, filePath: storedPath!, fileType: file.mimetype, fileSizeKb: Math.round(file.size / 1024) } });
      await writeAppraisalAudit({ appraisalId: appraisal.id, actorId: req.user.id, actorRole: req.user.role, action: 'EVIDENCE_UPLOADED', kpiCode, newValue: { evidenceId: created.id, fileName: created.fileName, fileSizeKb: created.fileSizeKb } }, tx);
      return created;
    }, { isolationLevel: 'Serializable' });

    if (kpiCode === '2.1') await recalculateAppraisalTotals(appraisal.id);

    res.json({ evidence });
  } catch (error: any) {
    if (storedPath) await deleteEvidence(storedPath).catch((cleanupError) => console.error('Failed to clean up evidence after upload error:', cleanupError));
    return handleRouteError(res, error, 'faculty route');
  }
});

// DELETE /api/faculty/appraisal/kpi/:kpiCode/evidence/:fileId
router.delete('/appraisal/kpi/:kpiCode/evidence/:fileId', async (req: any, res) => {
  const { fileId } = req.params;

  try {
    const evidence = await prisma.evidenceFile.findUnique({
      where: { id: fileId },
      include: { kpiScore: { include: { appraisal: { include: { cycle: true } } } } }
    });

    if (!evidence) return res.status(404).json({ error: 'Evidence not found' });
    
    // Authorization check
    if (evidence.kpiScore.appraisal.facultyId !== req.user.id) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    if (evidence.kpiScore.appraisal.status !== 'DRAFT') {
      return res.status(403).json({ error: 'Cannot delete evidence after submission' });
    }
    if (['CLOSED', 'LOCKED'].includes(evidence.kpiScore.appraisal.cycle.status) || isCycleDeadlinePassed(evidence.kpiScore.appraisal.cycle.selfDeadline)) {
      return res.status(403).json({ error: 'This appraisal cycle is closed for evidence changes.' });
    }

    await prisma.$transaction(async (tx) => {
      const live = await tx.appraisal.findUnique({ where: { id: evidence.kpiScore.appraisalId }, select: { status: true, cycle: { select: { status: true, selfDeadline: true } } } });
      if (!live || live.status !== 'DRAFT' || live.cycle.status !== 'OPEN' || isCycleDeadlinePassed(live.cycle.selfDeadline)) throw Object.assign(new Error('This appraisal cycle is closed for evidence changes.'), { statusCode: 403 });
      await tx.evidenceFile.delete({ where: { id: fileId } });
      await writeAppraisalAudit({ appraisalId: evidence.kpiScore.appraisalId, actorId: req.user.id, actorRole: req.user.role, action: 'EVIDENCE_DELETED', kpiCode: evidence.kpiScore.kpiCode, oldValue: { evidenceId: evidence.id, fileName: evidence.fileName } }, tx);
    }, { isolationLevel: 'Serializable' });
    await deleteEvidence(evidence.filePath);

    if (evidence.kpiScore.kpiCode === '2.1') await recalculateAppraisalTotals(evidence.kpiScore.appraisalId);

    res.json({ message: 'Evidence deleted' });
  } catch (error: any) {
    return handleRouteError(res, error, 'faculty route');
  }
});

// GET /api/faculty/appraisal/evidence/:fileId
router.get('/appraisal/evidence/:fileId', async (req: any, res) => {
  const { fileId } = req.params;

  try {
    const evidence = await prisma.evidenceFile.findUnique({
      where: { id: fileId },
      include: { kpiScore: { include: { appraisal: true } } }
    });

    if (!evidence) return res.status(404).json({ error: 'Evidence not found' });

    // Faculty can view their own
    if (evidence.kpiScore.appraisal.facultyId !== req.user.id) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    const isSpreadsheet = ['application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'].includes(evidence.fileType);
    res.set({
      'Content-Type': evidence.fileType,
      'Content-Disposition': isSpreadsheet ? `attachment; filename*=UTF-8''${encodeURIComponent(evidence.fileName)}` : 'inline',
      'X-Content-Type-Options': 'nosniff'
    });
    res.send(await readEvidence(evidence.filePath));
  } catch (error: any) {
    return handleRouteError(res, error, 'faculty route');
  }
});

// POST /api/faculty/appraisal/submit
router.post('/appraisal/submit', async (req: any, res) => {
  try {
    const cycle = await getOpenCycle();
    if (!cycle) {
      return res.status(404).json({ error: 'No active appraisal cycle found. Please contact your administrator.' });
    }

    const appraisal = await prisma.appraisal.findFirst({
      where: { 
        facultyId: req.user.id,
        cycleId: cycle.id
      },
    include: { kpiScores: { include: { evidenceFiles: { select: { id: true, fileName: true, fileType: true, fileSizeKb: true, uploadedAt: true } } } }, cycle: true }
    });

    if (!appraisal || appraisal.status !== 'DRAFT') {
      return res.status(400).json({ error: 'Appraisal cannot be submitted' });
    }
    if (isCycleDeadlinePassed(appraisal.cycle.selfDeadline)) return res.status(403).json({ error: 'The self-appraisal deadline has passed' });

    const updated = await prisma.$transaction(async (tx) => {
      const live = await tx.appraisal.findUnique({ where: { id: appraisal.id }, select: { status: true, cycleId: true } });
      const liveCycle = live ? await tx.appraisalCycle.findUnique({ where: { id: live.cycleId }, select: { status: true, selfDeadline: true } }) : null;
      if (!live || live.status !== 'DRAFT' || !liveCycle || liveCycle.status !== 'OPEN') throw Object.assign(new Error('The appraisal cycle is closed or the appraisal is no longer editable.'), { statusCode: 403 });
      if (isCycleDeadlinePassed(liveCycle.selfDeadline)) throw Object.assign(new Error('The self-appraisal deadline has passed'), { statusCode: 403 });
      const result = await tx.appraisal.updateMany({ where: { id: appraisal.id, status: 'DRAFT' }, data: { status: 'SUBMITTED' } });
      if (result.count !== 1) throw Object.assign(new Error('Appraisal state changed. Refresh and try again.'), { statusCode: 409 });
      await writeAppraisalAudit({ appraisalId: appraisal.id, actorId: req.user.id, actorRole: req.user.role, action: 'FACULTY_SUBMITTED', oldValue: { status: 'DRAFT' }, newValue: { status: 'SUBMITTED' } }, tx);
      return tx.appraisal.findUniqueOrThrow({ where: { id: appraisal.id } });
    }, { isolationLevel: 'Serializable' });

    res.json({ appraisal: updated });
  } catch (error: any) {
    return handleRouteError(res, error, 'faculty route');
  }
});


export default router;
