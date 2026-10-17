import { Router } from 'express';
import prisma from '../lib/prisma';
import { authenticate } from '../middleware/auth';
import { getGrowthInsights } from '../services/aiReportService';

const router = Router();

router.use(authenticate);

async function canViewAppraisal(appraisal: any, userId: string, role: string) {
  if (role === 'ADMIN') return true;
  if (role === 'FACULTY') return appraisal.facultyId === userId;
  if (role === 'HOD') {
    const assignments = await prisma.department.findMany({ where: { hodFacultyId: userId }, select: { id: true } });
    return assignments.some((department) => department.id === appraisal.faculty.departmentId);
  }
  if (role === 'DEAN') {
    const school = await prisma.school.findFirst({ where: { deanFacultyId: userId }, select: { id: true } });
    if (!school) return false;
    const department = await prisma.department.findFirst({ where: { id: appraisal.faculty.departmentId, schoolId: school.id }, select: { id: true } });
    return !!department;
  }
  return false;
}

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
    if (!await canViewAppraisal(appraisal, userId, role)) {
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
    if (!await canViewAppraisal(appraisal, userId, role)) return res.status(403).json({ error: 'Unauthorized to trigger intelligence engine' });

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
