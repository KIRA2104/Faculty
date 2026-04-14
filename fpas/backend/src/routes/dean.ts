import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticate, requireRole } from '../middleware/auth';
import { generateAiReport } from '../services/aiReportService';
import { recalculateAppraisalTotals } from '../services/scoringEngine';

const router = Router();
const prisma = new PrismaClient();

router.use(authenticate, requireRole(['DEAN']));

// GET /api/dean/school/appraisals
router.get('/school/appraisals', async (req: any, res) => {
  try {
    const school = await prisma.school.findFirst({ where: { deanFacultyId: req.user.id } });
    if (!school) return res.status(404).json({ error: 'Not a DEAN of any school' });

    const departments = await prisma.department.findMany({ where: { schoolId: school.id } });
    const deptIds = departments.map((d: any) => d.id);

    const faculty = await prisma.faculty.findMany({
      where: { 
        departmentId: { in: deptIds },
        id: { not: req.user.id } // Exclude the Dean from their own audit list
      },
      include: { appraisals: true }
    });

    res.json({ faculty });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/dean/audit/reports — Detailed AI reports for all faculty in school
router.get('/audit/reports', async (req: any, res) => {
  try {
    const school = await prisma.school.findFirst({ where: { deanFacultyId: req.user.id } });
    if (!school) return res.status(404).json({ error: 'Not a DEAN of any school' });

    const departments = await prisma.department.findMany({ where: { schoolId: school.id } });
    const deptIds = departments.map((d: any) => d.id);

    const appraisals = await prisma.appraisal.findMany({
      where: { 
        faculty: { departmentId: { in: deptIds } },
        status: { in: ['DEAN_REVIEW', 'LOCKED'] }
      },
      include: {
        faculty: { include: { department: true } },
        cycle: true
      },
      orderBy: { updatedAt: 'desc' }
    });

    res.json({ appraisals });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/dean/appraisal/:appraisalId
router.get('/appraisal/:appraisalId', async (req: any, res) => {
  const { appraisalId } = req.params;
  try {
    const appraisal = await prisma.appraisal.findUnique({
      where: { id: appraisalId },
      include: { 
        kpiScores: true,
        faculty: { include: { department: true } },
        cycle: true
      }
    });
    res.json({ appraisal });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// PUT /api/dean/appraisal/:appraisalId/kpi/:kpiCode
router.put('/appraisal/:appraisalId/kpi/:kpiCode', async (req: any, res) => {
  const { appraisalId, kpiCode } = req.params;
  const { deanScore, remarks } = req.body;
  
  try {
    const parsedScore = (deanScore !== undefined && deanScore !== null && deanScore !== "") ? parseFloat(deanScore) : undefined;

    await prisma.kpiScore.upsert({
      where: { 
        appraisalId_kpiCode: { appraisalId, kpiCode } 
      },
      update: { 
        deanScore: parsedScore,
        remarks
      },
      create: {
        appraisalId,
        kpiCode,
        deanScore: parsedScore,
        remarks,
        dataInput: {}
      }
    });

    await recalculateAppraisalTotals(appraisalId);
    res.json({ message: 'Dean score updated and totals recalculated' });
  } catch (error: any) {
    console.error("Dean Update Error:", error);
    res.status(500).json({ error: error.message });
  }
});

// POST /api/dean/appraisal/:appraisalId/generate-report — On-demand report generation
router.post('/appraisal/:appraisalId/generate-report', async (req: any, res) => {
  const { appraisalId } = req.params;
  try {
    const appraisal = await prisma.appraisal.findUnique({
      where: { id: appraisalId },
      include: {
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
        kpiScores: true,
        cycle: true
      }
    });

    if (!appraisal) return res.status(404).json({ error: 'Appraisal not found' });

    const weights = await prisma.designationWeight.findUnique({
      where: { designation: appraisal.faculty.designation }
    });

    const aiText = await generateAiReport(
      appraisal.faculty,
      appraisal,
      appraisal.kpiScores,
      appraisal.faculty.appraisals,
      weights
    );

    const updated = await prisma.appraisal.update({
      where: { id: appraisalId },
      data: { aiReportText: aiText, aiGeneratedAt: new Date() }
    });

    res.json({ appraisal: updated });
  } catch (error: any) {
    console.error("Report Generation Error:", error);
    res.status(500).json({ error: error.message });
  }
});

// POST /api/dean/appraisal/:appraisalId/approve
router.post('/appraisal/:appraisalId/approve', async (req: any, res) => {
  const { appraisalId } = req.params;
  try {
    // 0. Final sync
    await recalculateAppraisalTotals(appraisalId);
    
    // 1. Mark as Locked & Fetch context for Final AI Audit
    const appraisal = await prisma.appraisal.update({
      where: { id: appraisalId },
      data: { status: 'LOCKED' },
      include: {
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
        cycle: true,
        kpiScores: true
      }
    });

    const weights = await prisma.designationWeight.findUnique({
      where: { designation: appraisal.faculty.designation }
    });

    // 2. Trigger Final Metric-Dense AI Report
    const aiText = await generateAiReport(
      appraisal.faculty, 
      appraisal, 
      appraisal.kpiScores,
      appraisal.faculty.appraisals,
      weights
    );
    
    // 3. Save Final AI Text to DB
    const finalAppraisal = await prisma.appraisal.update({
      where: { id: appraisalId },
      data: { 
        aiReportText: aiText,
        aiGeneratedAt: new Date()
      }
    });

    res.json({ appraisal: finalAppraisal });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
