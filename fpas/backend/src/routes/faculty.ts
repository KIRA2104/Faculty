import { Router } from 'express';
import prisma from '../lib/prisma';
import { authenticate, requireRole } from '../middleware/auth';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { validateKpiData } from '../schemas/kpiSchemas';
import { computeKpiScore, recalculateAppraisalTotals } from '../services/scoringEngine';
import { getGrowthInsights } from '../services/aiReportService';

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
const storage = multer.diskStorage({
  destination: (req: any, file, cb) => {
    // User-specific upload directory with absolute path
    const uploadDir = path.join(process.env.BASE_DIR || process.cwd(), 'uploads', req.user.id);
    fs.mkdirSync(uploadDir, { recursive: true });
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    // Sanitize filename and add cryptographic suffix
    const safeName = file.originalname.replace(/[^a-zA-Z0-9.-]/g, '_');
    const uniqueSuffix = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
    cb(null, `${uniqueSuffix}-${safeName}`);
  }
});

const fileFilter = (req: any, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  const allowedTypes = [
    'application/pdf',
    'image/jpeg',
    'image/png',
    'image/jpg',
  ];

  if (!allowedTypes.includes(file.mimetype)) {
    return cb(new Error('Invalid file type. Only PDF, JPEG, and PNG are allowed.'));
  }
  cb(null, true);
};

const upload = multer({
  storage,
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
        kpiScores: { include: { evidenceFiles: true } },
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
          kpiScores: { include: { evidenceFiles: true } },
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
    res.status(500).json({ error: error.message });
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
    res.status(500).json({ error: error.message });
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

    const insights = await getGrowthInsights(
      appraisal.faculty,
      appraisal,
      appraisal.kpiScores
    );

    res.json({ insights });
  } catch (error: any) {
    console.error('Insights Error:', error);
    res.status(500).json({ error: error.message });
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
        kpiScores: { include: { evidenceFiles: true } },
        faculty: { include: { department: true } }
      }
    });

    if (!appraisal) return res.status(404).json({ error: 'Appraisal not found or unauthorized' });

    res.json({ appraisal });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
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
    if (new Date() > appraisal.cycle.selfDeadline) return res.status(403).json({ error: 'The self-appraisal deadline has passed' });

    const validatedData = validation.data as Record<string, any>;
    const computedScore = computeKpiScore(kpi, validatedData);

    const kpiScore = await prisma.kpiScore.upsert({
      where: {
        appraisalId_kpiCode: {
          appraisalId: appraisal.id,
          kpiCode: kpiCode
        }
      },
      update: {
        dataInput: validation.data,
        selfScore: computedScore,
        computedScore
      },
      create: {
        appraisalId: appraisal.id,
        kpiCode,
        dataInput: validation.data,
        selfScore: computedScore,
        computedScore
      }
    });

    await recalculateAppraisalTotals(appraisal.id);

    res.json({ kpiScore, computedScore });
  } catch (error: any) {
    console.error('KPI save error:', error);
    res.status(500).json({ error: error.message });
  }
});

// POST /api/faculty/appraisal/kpi/:kpiCode/evidence
router.post('/appraisal/kpi/:kpiCode/evidence', upload.single('file'), async (req: any, res) => {
  const { kpiCode } = req.params;
  const file = req.file;

  if (!file) return res.status(400).json({ error: 'File is missing' });

  const rejectUpload = (status: number, error: string) => {
    fs.unlink(file.path, () => undefined);
    return res.status(status).json({ error });
  };

  const header = Buffer.alloc(8);
  const fd = fs.openSync(file.path, 'r');
  const bytesRead = fs.readSync(fd, header, 0, header.length, 0);
  fs.closeSync(fd);
  const signature = header.subarray(0, bytesRead);
  const isPdf = signature.subarray(0, 5).toString() === '%PDF-';
  const isPng = signature.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  const isJpeg = signature[0] === 0xff && signature[1] === 0xd8 && signature[2] === 0xff;
  if (!((file.mimetype === 'application/pdf' && isPdf) || (file.mimetype === 'image/png' && isPng) || ((file.mimetype === 'image/jpeg' || file.mimetype === 'image/jpg') && isJpeg))) {
    return rejectUpload(400, 'File contents do not match an allowed PDF, JPEG, or PNG type');
  }

  try {
    const appraisal = await prisma.appraisal.findFirst({
      where: { facultyId: req.user.id, cycle: { status: "OPEN" } },
      include: { cycle: true }
    });

    if (!appraisal) return rejectUpload(404, 'Appraisal not found');
    if (appraisal.status !== 'DRAFT') {
      return rejectUpload(403, 'Evidence can only be uploaded while the appraisal is in DRAFT');
    }
    if (new Date() > appraisal.cycle.selfDeadline) return rejectUpload(403, 'The self-appraisal deadline has passed');

    // Ensure KPI score record exists (create lazily if not yet saved)
    const kpiScore = await prisma.kpiScore.upsert({
      where: { appraisalId_kpiCode: { appraisalId: appraisal.id, kpiCode } },
      update: {},
      create: {
        appraisalId: appraisal.id,
        kpiCode,
        dataInput: {},
        computedScore: 0
      }
    });

    const evidence = await prisma.evidenceFile.create({
      data: {
        kpiScoreId: kpiScore.id,
        fileName: file.originalname,
        filePath: file.path,
        fileType: file.mimetype,
        fileSizeKb: Math.round(file.size / 1024)
      }
    });

    res.json({ evidence });
  } catch (error: any) {
    fs.unlink(file.path, () => undefined);
    res.status(500).json({ error: error.message });
  }
});

// DELETE /api/faculty/appraisal/kpi/:kpiCode/evidence/:fileId
router.delete('/appraisal/kpi/:kpiCode/evidence/:fileId', async (req: any, res) => {
  const { fileId } = req.params;

  try {
    const evidence = await prisma.evidenceFile.findUnique({
      where: { id: fileId },
      include: { kpiScore: { include: { appraisal: true } } }
    });

    if (!evidence) return res.status(404).json({ error: 'Evidence not found' });
    
    // Authorization check
    if (evidence.kpiScore.appraisal.facultyId !== req.user.id) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    if (evidence.kpiScore.appraisal.status !== 'DRAFT') {
      return res.status(403).json({ error: 'Cannot delete evidence after submission' });
    }

    // Delete from filesystem
    if (fs.existsSync(evidence.filePath)) {
      fs.unlinkSync(evidence.filePath);
    }

    // Delete from DB
    await prisma.evidenceFile.delete({ where: { id: fileId } });

    res.json({ message: 'Evidence deleted' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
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

    if (!fs.existsSync(evidence.filePath)) {
      return res.status(404).json({ error: 'File not found on server' });
    }

    res.set({
      'Content-Type': evidence.fileType,
      'Content-Disposition': 'inline'
    });
    res.sendFile(evidence.filePath);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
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
    include: { kpiScores: { include: { evidenceFiles: true } }, cycle: true }
    });

    if (!appraisal || appraisal.status !== 'DRAFT') {
      return res.status(400).json({ error: 'Appraisal cannot be submitted' });
    }
    if (new Date() > appraisal.cycle.selfDeadline) return res.status(403).json({ error: 'The self-appraisal deadline has passed' });

    const updated = await prisma.appraisal.update({
      where: { id: appraisal.id },
      data: { status: 'SUBMITTED' }
    });

    res.json({ appraisal: updated });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});


export default router;
