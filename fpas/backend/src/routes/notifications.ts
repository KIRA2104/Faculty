import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';

const router = Router();
const prisma = new PrismaClient();

/**
 * GET /api/notifications
 * Returns real-time notifications derived from recent appraisal activity.
 * Queries the 20 most recently updated appraisals and maps their status to
 * human-readable notification messages.
 */
router.get('/', async (req: Request, res: Response) => {
  try {
    const recent = await prisma.appraisal.findMany({
      take: 20,
      orderBy: { updatedAt: 'desc' },
      select: {
        id: true,
        status: true,
        updatedAt: true,
        aiGeneratedAt: true,
        aiReportText: true,
        performanceBand: true,
        faculty: { select: { fullName: true, designation: true } },
        cycle: { select: { academicYear: true } },
      },
    });

    const now = Date.now();

    const formatTime = (date: Date): string => {
      const diffMs = now - new Date(date).getTime();
      const diffMin = Math.floor(diffMs / 60000);
      if (diffMin < 1) return 'Just now';
      if (diffMin < 60) return `${diffMin} min ago`;
      const diffHr = Math.floor(diffMin / 60);
      if (diffHr < 24) return `${diffHr} hr${diffHr > 1 ? 's' : ''} ago`;
      const diffDay = Math.floor(diffHr / 24);
      return `${diffDay} day${diffDay > 1 ? 's' : ''} ago`;
    };

    const STATUS_META: Record<string, { type: string; label: string }> = {
      SUBMITTED:   { type: 'submit', label: 'submitted their self-appraisal' },
      HOD_REVIEW:  { type: 'review', label: 'appraisal is under HoD review' },
      DEAN_REVIEW: { type: 'forward', label: 'appraisal forwarded to Dean' },
      APPROVED:    { type: 'approve', label: 'appraisal approved by Dean' },
      LOCKED:      { type: 'lock', label: 'appraisal locked and archived' },
      DRAFT:       { type: 'draft', label: 'appraisal is in draft' },
    };

    const notifications: any[] = [];

    recent.forEach((appraisal) => {
      const name = appraisal.faculty.fullName;
      const year = appraisal.cycle.academicYear;
      const meta = STATUS_META[appraisal.status] || { type: 'info', label: 'status updated' };

      // Primary status notification
      notifications.push({
        id: `${appraisal.id}-status`,
        type: meta.type,
        message: `${name} — ${meta.label} (AY ${year})`,
        time: formatTime(appraisal.updatedAt),
        timestamp: appraisal.updatedAt,
        read: false,
      });

      // Secondary: AI report generated
      if (appraisal.aiGeneratedAt && appraisal.aiReportText) {
        notifications.push({
          id: `${appraisal.id}-ai`,
          type: 'report',
          message: `AI audit report generated for ${name} (AY ${year})`,
          time: formatTime(appraisal.aiGeneratedAt),
          timestamp: appraisal.aiGeneratedAt,
          read: false,
        });
      }
    });

    // Sort by timestamp descending, keep top 15
    notifications.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    const topNotifications = notifications.slice(0, 15);

    res.json({ notifications: topNotifications });
  } catch (error) {
    console.error('Notifications error:', error);
    res.status(500).json({ error: 'Failed to fetch notifications' });
  }
});

export default router;
