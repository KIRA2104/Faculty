import { Router, Response } from 'express';
import prisma from '../lib/prisma';
import { authenticate, AuthRequest } from '../middleware/auth';

const router = Router();

/**
 * GET /api/notifications
 * Returns combined notifications: 
 * 1. Persistent messages from the database table (specifically for the logged-in user)
 * 2. Real-time activity feed derived from recent appraisal status changes.
 */
router.get('/', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    const role = req.user?.role;
    if (!userId) return res.status(401).json({ error: 'Auth required' });

    // 1. Fetch persistent messages specifically for the user
    let clearedAt = new Date(0);
    if (role === 'ADMIN') {
      const admin = await prisma.systemAdmin.findUnique({ where: { id: userId }, select: { notificationsClearedAt: true } });
      clearedAt = admin?.notificationsClearedAt || new Date(0);
    } else {
      const user = await prisma.faculty.findUnique({
        where: { id: userId },
        select: { notificationsClearedAt: true }
      });
      clearedAt = user?.notificationsClearedAt || new Date(0);
    }

    const dbNotifications = await prisma.notification.findMany({
      where: { 
        userId,
        createdAt: { gt: clearedAt }
      },
      orderBy: { createdAt: 'desc' },
      take: 20
    });

    // 2. Fetch derived activity feed (after they were last cleared)
    const activityWhere: any = {
      updatedAt: { gt: clearedAt }
    };

    if (role === 'FACULTY') {
      activityWhere.facultyId = userId;
    } else if (role === 'HOD') {
      const managedDepartments = await prisma.department.findMany({
        where: { hodFacultyId: userId },
        select: { id: true }
      });
      activityWhere.faculty = { departmentId: { in: managedDepartments.map((department) => department.id) } };
    } else if (role === 'DEAN') {
      const school = await prisma.school.findFirst({
        where: { deanFacultyId: userId },
        select: { id: true }
      });
      activityWhere.faculty = school
        ? { department: { schoolId: school.id } }
        : { id: '__none__' };
    }

    const recent = await prisma.appraisal.findMany({
      where: activityWhere,
      take: 15,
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

    // Add DB notifications
    dbNotifications.forEach(n => {
      notifications.push({
        id: n.id,
        type: n.type.toLowerCase(),
        message: n.message,
        time: formatTime(n.createdAt),
        timestamp: n.createdAt,
        read: n.read,
        persistent: true
      });
    });

    // Add Activity Feed
    recent.forEach((appraisal) => {
      const name = appraisal.faculty.fullName;
      const year = appraisal.cycle?.academicYear || 'Current';
      const meta = STATUS_META[appraisal.status] || { type: 'info', label: 'status updated' };

      notifications.push({
        id: `${appraisal.id}-status`,
        type: meta.type,
        message: `${name} — ${meta.label} (AY ${year})`,
        time: formatTime(appraisal.updatedAt),
        timestamp: appraisal.updatedAt,
        read: false,
      });

      if (appraisal.aiGeneratedAt && appraisal.aiReportText && new Date(appraisal.aiGeneratedAt) > clearedAt) {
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

    // Sort by timestamp descending
    notifications.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    
    res.json({ notifications: notifications.slice(0, 15) });
  } catch (error) {
    console.error('Notifications error:', error);
    res.status(500).json({ error: 'Failed to fetch notifications' });
  }
});

/**
 * POST /api/notifications/clear
 * Clears all notifications for the user by updating the clearedAt timestamp.
 */
router.post('/clear', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ error: 'Auth required' });

    if (req.user.role === 'ADMIN') {
      await prisma.systemAdmin.update({ where: { id: userId }, data: { notificationsClearedAt: new Date() } });
    } else {
      await prisma.faculty.update({
        where: { id: userId },
        data: { notificationsClearedAt: new Date() }
      });
    }

    // Optional: Also delete physical db notifications to clean up
    await prisma.notification.deleteMany({
      where: { userId }
    });

    res.json({ success: true });
  } catch (error) {
    console.error('Failed to clear notifications:', error);
    res.status(500).json({ error: 'Failed to clear notifications' });
  }
});

/**
 * PUT /api/notifications/:id/read
 * Mark a specific persistent notification as read.
 */
router.put('/:id/read', authenticate, async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  try {
    await prisma.notification.updateMany({
      where: { 
        id, 
        userId: req.user?.id 
      },
      data: { read: true }
    });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Failed to mark notification as read' });
  }
});

export default router;
