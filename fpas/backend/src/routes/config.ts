import { Router } from 'express';
import { handleRouteError } from '../lib/httpErrors';
import prisma from '../lib/prisma';
import { authenticate, AuthRequest } from '../middleware/auth';

const router = Router();

/**
 * GET /api/config/kpis
 * Returns the list of active KPIs applicable to the user's designation
 */
router.get('/kpis', authenticate, async (req: AuthRequest, res) => {
  try {
    const targetId = (req.query.facultyId as string) || req.user!.id;
    
    const faculty = await prisma.faculty.findUnique({
      where: { id: targetId },
      select: { designation: true, departmentId: true }
    });

    if (!faculty) {
      return res.status(404).json({ error: 'Faculty not found' });
    }

    if (targetId !== req.user!.id && req.user!.role !== 'ADMIN') {
      const canReview = req.user!.role === 'HOD'
        ? await prisma.department.findFirst({ where: { hodFacultyId: req.user!.id, id: faculty.departmentId }, select: { id: true } })
        : req.user!.role === 'DEAN'
          ? await prisma.school.findFirst({ where: { deanFacultyId: req.user!.id, departments: { some: { id: faculty.departmentId } } }, select: { id: true } })
          : null;
      if (!canReview) return res.status(403).json({ error: 'You cannot view KPI configuration for this faculty member' });
    }

    const kpis = await prisma.kpiMaster.findMany({
      where: {
        isActive: true,
        targetDesignations: {
          has: faculty.designation
        }
      }
    });

    // Natural Sort: 1.9 should come before 1.10
    const sortedKpis = kpis.sort((a, b) => {
      const partsA = a.kpiCode.split('.').map(Number);
      const partsB = b.kpiCode.split('.').map(Number);
      
      for (let i = 0; i < Math.max(partsA.length, partsB.length); i++) {
        const valA = partsA[i] || 0;
        const valB = partsB[i] || 0;
        if (valA !== valB) return valA - valB;
      }
      return 0;
    });

    res.json(sortedKpis);
  } catch (error: any) {
    return handleRouteError(res, error, 'config route');
  }
});

export default router;
