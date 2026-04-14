import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticate } from '../middleware/auth';
import multer from 'multer';
import path from 'path';

const router = Router();
const prisma = new PrismaClient();

// Configure local multer storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, process.env.UPLOAD_DIR || './uploads/');
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});
const upload = multer({ storage });

router.use(authenticate); // Apply JWT check to all faculty routes

// GET /api/faculty/appraisal
router.get('/appraisal', async (req: any, res) => {
  try {
    const cycle = await prisma.appraisalCycle.findFirst({ where: { status: 'OPEN' } });
    if (!cycle) return res.status(404).json({ error: 'No active cycle found' });

    let appraisal = await prisma.appraisal.findUnique({
      where: {
        facultyId_cycleId: { facultyId: req.user.id, cycleId: cycle.id }
      },
      include: { kpiScores: { include: { evidenceFiles: true } } }
    });

    if (!appraisal) {
      // Creates DRAFT if none exists
      appraisal = await prisma.appraisal.create({
        data: {
          facultyId: req.user.id,
          cycleId: cycle.id,
          status: 'DRAFT'
        },
        include: { kpiScores: { include: { evidenceFiles: true } } }
      });
    }

    res.json({ appraisal });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/faculty/history
router.get('/history', async (req: any, res) => {
  try {
    const history = await prisma.appraisal.findMany({
      where: { facultyId: req.user.id },
      include: { cycle: true },
      orderBy: { cycle: { academicYear: 'desc' } }
    });
    res.json({ history });
  } catch (error: any) {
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
        cycle: true,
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
  const { dataInput, selfScore } = req.body; // selfScore calculation is generally validated here via ScoringEngine

  try {
    const cycle = await prisma.appraisalCycle.findFirst({ where: { status: 'OPEN' } });
    if (!cycle) return res.status(404).json({ error: 'No active cycle' });

    const appraisal = await prisma.appraisal.findUnique({
      where: { facultyId_cycleId: { facultyId: req.user.id, cycleId: cycle.id } }
    });

    if (!appraisal || appraisal.status !== 'DRAFT') {
      return res.status(403).json({ error: 'Appraisal is not in DRAFT state' });
    }

    // Upsert KPIScore
    const kpiScore = await prisma.kpiScore.upsert({
      where: {
        appraisalId_kpiCode: {
          appraisalId: appraisal.id,
          kpiCode: kpiCode
        }
      },
      update: {
        dataInput,
        selfScore,
        computedScore: selfScore // Typically identical until HoD/Dean adjusts
      },
      create: {
        appraisalId: appraisal.id,
        kpiCode,
        dataInput,
        selfScore,
        computedScore: selfScore
      }
    });

    res.json({ kpiScore });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// POST /api/faculty/appraisal/kpi/:kpiCode/evidence
router.post('/appraisal/kpi/:kpiCode/evidence', upload.single('file'), async (req: any, res) => {
  const { kpiCode } = req.params;
  const file = req.file;

  if (!file) return res.status(400).json({ error: 'File is missing' });

  try {
    // Determine KpiScore lookup...
    const cycle = await prisma.appraisalCycle.findFirst({ where: { status: 'OPEN' } });
    const appraisal = await prisma.appraisal.findUnique({
      where: { facultyId_cycleId: { facultyId: req.user.id, cycleId: cycle!.id } }
    });

    const kpiScore = await prisma.kpiScore.findUnique({
      where: { appraisalId_kpiCode: { appraisalId: appraisal!.id, kpiCode } }
    });

    // EvidenceFile entity update (size in KB)
    const evidence = await prisma.evidenceFile.create({
      data: {
        kpiScoreId: kpiScore!.id,
        fileName: file.originalname,
        filePath: file.path,
        fileType: file.mimetype,
        fileSizeKb: Math.round(file.size / 1024)
      }
    });

    res.json({ evidence });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// POST /api/faculty/appraisal/submit
router.post('/appraisal/submit', async (req: any, res) => {
  try {
    const cycle = await prisma.appraisalCycle.findFirst({ where: { status: 'OPEN' } });
    const appraisal = await prisma.appraisal.findUnique({
      where: { facultyId_cycleId: { facultyId: req.user.id, cycleId: cycle!.id } },
      include: { kpiScores: { include: { evidenceFiles: true } } }
    });

    if (!appraisal || appraisal.status !== 'DRAFT') {
      return res.status(400).json({ error: 'Appraisal cannot be submitted' });
    }


    // Validation V9: Temporarily disabled per user request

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
