import { Router } from 'express';
import prisma from '../lib/prisma';

import { authenticate, requireRole } from '../middleware/auth';
import { recalculateAppraisalTotals } from '../services/scoringEngine';
import { generateAiReport, getGrowthInsights } from '../services/aiReportService';

const router = Router();


router.use(authenticate, requireRole(['HOD']));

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
    res.status(500).json({ error: error.message });
  }
});

// GET /api/hod/appraisal/:appraisalId
router.get('/appraisal/:appraisalId', async (req: any, res) => {
  const { appraisalId } = req.params;
  try {
    const appraisal = await prisma.appraisal.findUnique({
      where: { id: appraisalId },
      include: { 
        kpiScores: { include: { evidenceFiles: true } },
        faculty: true 
      }
    });
    if (!appraisal) {
      return res.status(404).json({ error: 'Appraisal record not found' });
    }
    res.json({ appraisal });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/hod/appraisal/:appraisalId/insights
router.get('/appraisal/:appraisalId/insights', async (req: any, res) => {
  const { appraisalId } = req.params;
  try {
    const appraisal = await prisma.appraisal.findUnique({
      where: { id: appraisalId },
      include: { 
        faculty: true, 
        kpiScores: true 
      }
    });

    if (!appraisal) return res.status(404).json({ error: 'Appraisal not found' });
    
    // Check HOD authority (same department)
    if (appraisal.faculty.departmentId !== req.user.departmentId) {
      return res.status(403).json({ error: 'Unauthorized: Not in your department' });
    }
    
    const insights = await getGrowthInsights(appraisal.faculty, appraisal, appraisal.kpiScores);
    res.json(insights);
  } catch (error: any) {
    console.error('Insights generation error:', error);
    res.status(500).json({ error: 'Failed to generate growth insights' });
  }
});

// PUT /api/hod/appraisal/:appraisalId/kpi/:kpiCode
router.put('/appraisal/:appraisalId/kpi/:kpiCode', async (req: any, res) => {
  const { appraisalId, kpiCode } = req.params;
  const { hodScore, deanScore, remarks, dataInput } = req.body;
  
  try {
    const parsedScore = (hodScore !== undefined && hodScore !== null && hodScore !== "") ? parseFloat(hodScore) : undefined;

    // VALIDATION: Check against maxMarks
    if (parsedScore !== undefined) {
      const kpi = await prisma.kpiMaster.findUnique({ where: { kpiCode } });
      if (kpi && (parsedScore < 0 || parsedScore > kpi.maxMarks)) {
        return res.status(400).json({ error: `Score must be between 0 and ${kpi.maxMarks}` });
      }
    }

    await prisma.kpiScore.upsert({
      where: { 
        appraisalId_kpiCode: { appraisalId, kpiCode } 
      },
      update: { 
        hodScore: parsedScore,
        deanScore: deanScore !== undefined ? parseFloat(deanScore) : undefined,
        remarks,
        dataInput: dataInput || undefined
      },
      create: {
        appraisalId,
        kpiCode,
        hodScore: parsedScore,
        deanScore: deanScore !== undefined ? parseFloat(deanScore) : undefined,
        remarks,
        dataInput: dataInput || {}
      }
    });

    await recalculateAppraisalTotals(appraisalId);
    res.json({ message: 'Score updated and totals recalculated' });
  } catch (error: any) {
    console.error("HOD Update Error:", error);
    res.status(500).json({ error: error.message });
  }
});

// POST /api/hod/appraisal/:appraisalId/forward
router.post('/appraisal/:appraisalId/forward', async (req: any, res) => {
  const { appraisalId } = req.params;
  try {
    // 1. Sync totals
    await recalculateAppraisalTotals(appraisalId);

    // 2. Fetch full context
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

    // 3. Robust weight lookup
    const weights = await prisma.designationWeight.findUnique({
      where: { designation: appraisal.faculty.designation }
    }) || { s1Max: 125, s2Max: 50, s3Max: 50, s4Max: 30, s5Max: 45 };

    // 4. Generate Metric-Dense AI Audit Report
    const aiText = await generateAiReport(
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
        aiGeneratedAt: new Date()
      }
    });

    res.json({ appraisal: updated });
  } catch (error: any) {
    console.error("HOD Forward Error:", error);
    res.status(500).json({ error: error.message });
  }
});

// GET /api/hod/audit/reports
router.get('/audit/reports', async (req: any, res) => {
  try {
    const dept = await prisma.department.findFirst({ 
       where: { hodFacultyId: req.user.id }
    });
    if (!dept) return res.status(404).json({ error: 'Not an HOD' });

    const appraisals = await prisma.appraisal.findMany({
      where: { 
        faculty: { 
          departmentId: dept.id,
          isActive: true
        },
        status: { not: 'DRAFT' } // Show everything that started the workflow
      },
      include: {
        faculty: { include: { department: true } },
        cycle: true
      },
      orderBy: { createdAt: 'desc' }
    });

    res.json({ appraisals });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// POST /api/hod/appraisal/:appraisalId/generate-report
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
    }) || { s1Max: 125, s2Max: 50, s3Max: 50, s4Max: 30, s5Max: 45 };

    const aiText = await generateAiReport(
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
        aiGeneratedAt: new Date()
      }
    });

    res.json({ appraisal: updated });
  } catch (error: any) {
    console.error("AI Report Generation Error:", error);
    res.status(500).json({ error: error.message });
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
    res.sendFile(evidence.filePath);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
