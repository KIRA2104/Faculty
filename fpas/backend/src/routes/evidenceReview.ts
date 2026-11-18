import { Router } from 'express';
import prisma from '../lib/prisma';
import { authenticate, requireRole } from '../middleware/auth';
import { reviewEvidenceDocument } from '../services/evidenceVerificationService';
import { readEvidence } from '../services/evidenceStorage';

const router = Router();
router.use(authenticate, requireRole(['HOD', 'DEAN']));

router.post('/:fileId/analyze', async (req: any, res) => {
  try {
    const evidence = await prisma.evidenceFile.findUnique({
      where: { id: req.params.fileId },
      include: {
        kpiScore: {
          include: {
            appraisal: {
              include: {
                cycle: { select: { academicYear: true } },
                faculty: { include: { department: { include: { school: true } } } }
              }
            }
          }
        }
      }
    });
    if (!evidence) return res.status(404).json({ error: 'Evidence not found.' });
    const department = evidence.kpiScore.appraisal.faculty.department;
    const allowed = req.user.role === 'HOD'
      ? department.hodFacultyId === req.user.id
      : department.school.deanFacultyId === req.user.id;
    if (!allowed) return res.status(403).json({ error: 'You are not authorized to review this evidence.' });
    if (!['2.1', '2.2'].includes(evidence.kpiScore.kpiCode)) {
      return res.status(400).json({ error: 'AI publication review is currently available for research papers, books, book chapters, and conference papers only.' });
    }
    if (!['application/pdf', 'image/jpeg', 'image/png', 'image/jpg'].includes(evidence.fileType)) {
      return res.status(415).json({ error: 'AI review supports PDF, JPEG, and PNG evidence only.' });
    }
    const fileContents = await readEvidence(evidence.filePath);
    const result = await reviewEvidenceDocument(fileContents, evidence.fileType, {
      kpiCode: evidence.kpiScore.kpiCode,
      facultyName: evidence.kpiScore.appraisal.faculty.fullName,
      appraisalYear: evidence.kpiScore.appraisal.cycle.academicYear,
      submittedDetails: evidence.kpiScore.dataInput
    });
    const saved = await prisma.$transaction(async (tx) => {
      const updated = await tx.evidenceFile.update({
        where: { id: evidence.id },
        data: { aiVerification: result as any, aiVerifiedAt: new Date() },
        select: { aiVerification: true, aiVerifiedAt: true }
      });
      return updated;
    });
    return res.json(saved);
  } catch (error: any) {
    const message = String(error?.message || 'Evidence review failed.');
    const status = message.includes('not configured') ? 503 : 502;
    return res.status(status).json({ error: message });
  }
});

export default router;
