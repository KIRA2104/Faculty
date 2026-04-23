import { Router } from 'express';
import prisma from '../lib/prisma';
import { authenticate } from '../middleware/auth';
import { getGrowthInsights } from '../services/aiReportService';

const router = Router();

router.use(authenticate);

// GET /api/intelligence/appraisal/:appraisalId/insights
// Shared endpoint for Faculty, HoD, and Dean to see growth insights
router.get('/appraisal/:appraisalId/insights', async (req: any, res) => {
  const { appraisalId } = req.params;
  const { id: userId, role } = req.user;

  try {
    const appraisal = await prisma.appraisal.findUnique({
      where: { id: appraisalId },
      include: {
        kpiScores: true,
        faculty: {
          include: {
            department: true
          }
        },
        cycle: true
      }
    });

    if (!appraisal) {
      return res.status(404).json({ error: 'Appraisal record not found' });
    }

    // Permission Check
    let hasAccess = false;
    if (role === 'ADMIN' || role === 'DEAN') {
      // Deans can see everything in their school (for simplicity/prototype, though we could filter school)
      hasAccess = true;
    } else if (role === 'HOD') {
      // HoD can see if faculty belongs to their department
      const hodDept = await prisma.department.findFirst({ where: { hodFacultyId: userId } });
      if (hodDept && appraisal.faculty.departmentId === hodDept.id) {
        hasAccess = true;
      }
    } else {
      // Faculty can only see their own
      if (appraisal.facultyId === userId) {
        hasAccess = true;
      }
    }

    if (!hasAccess) {
      return res.status(403).json({ error: 'Access denied to this performance intelligence block' });
    }

    // If report already generated, return it, otherwise allow generation
    // (In this system, we currently generate on-demand via the button, 
    // which calls the engine via this same logic or helper)
    
    // We return the components needed to display
    res.json({ 
      appraisalId,
      insights: appraisal.aiGrowthInsights ? JSON.parse(appraisal.aiGrowthInsights as string) : null,
      status: appraisal.status,
      facultyName: appraisal.faculty.fullName
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// POST /api/intelligence/appraisal/:appraisalId/refresh
// Manual trigger for intelligence engine
router.post('/appraisal/:appraisalId/refresh', async (req: any, res) => {
  const { appraisalId } = req.params;
  const { id: userId, role } = req.user;

  try {
     const appraisal = await prisma.appraisal.findUnique({
      where: { id: appraisalId },
      include: {
        kpiScores: true,
        faculty: true,
        cycle: true
      }
    });

    if (!appraisal) return res.status(404).json({ error: 'Appraisal record not found' });

    // Permission checks (same as above)
    let hasAccess = false;
    if (role === 'ADMIN' || role === 'DEAN') hasAccess = true;
    else if (role === 'HOD') {
      const hodDept = await prisma.department.findFirst({ where: { hodFacultyId: userId } });
      if (hodDept && appraisal.faculty.departmentId === hodDept.id) hasAccess = true;
    } else if (appraisal.facultyId === userId) hasAccess = true;

    if (!hasAccess) return res.status(403).json({ error: 'Unauthorized to trigger intelligence engine' });

    console.log(`Starting Intelligence Engine for ${appraisal.faculty.fullName}...`);
    
    const insights = await getGrowthInsights(
      appraisal.faculty,
      appraisal,
      appraisal.kpiScores
    );

    // Persist for future fast-loads
    await prisma.appraisal.update({
      where: { id: appraisalId },
      data: {
        aiGrowthInsights: JSON.stringify(insights)
      }
    });

    res.json({ insights });
  } catch (error: any) {
    console.error('Refresh Error:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;
