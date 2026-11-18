import { Router } from 'express';
import prisma from '../lib/prisma';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { authenticate, getJwtSecret } from '../middleware/auth';

const router = Router();
const sessionCookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: process.env.NODE_ENV === 'production' ? 'none' as const : 'lax' as const,
  path: '/',
  maxAge: 24 * 60 * 60 * 1000
});
const sessionCookieClearOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: process.env.NODE_ENV === 'production' ? 'none' as const : 'lax' as const,
  path: '/'
});
// POST /api/auth/login — Employee ID + password -> JWT
router.post('/login', async (req, res) => {
  const { employeeId, password } = req.body;
  if (!employeeId || !password) {
    return res.status(400).json({ error: 'Employee ID and password are required' });
  }

  try {
    // 1. Check SystemAdmin table first
    const admin = await (prisma as any).systemAdmin.findUnique({
      where: { username: employeeId }
    });

    if (admin) {
      const adminPasswordHash = process.env.ADMIN_PASSWORD_HASH;
      const configuredHash = admin.passwordHash || adminPasswordHash;
      if (!configuredHash) {
        return res.status(503).json({ error: 'Admin login is not configured. Set ADMIN_PASSWORD_HASH.' });
      }
      const match = await bcrypt.compare(password, configuredHash);
      if (!match) {
        return res.status(401).json({ error: 'Invalid password' });
      }
      const payload = {
        id: admin.id,
        employeeId: admin.username,
        fullName: admin.fullName,
        email: admin.email,
        role: 'ADMIN',
        tokenVersion: admin.tokenVersion
      };
      const token = jwt.sign(payload, getJwtSecret(), {
        expiresIn: 86400
      });
      res.cookie('fpas_session', token, sessionCookieOptions());
      return res.json({ user: payload });
    }

    // 2. Check Faculty table
    const faculty = await prisma.faculty.findUnique({
      where: { employeeId },
      include: {
        hodDepartments: true,
        deanSchools: true
      }
    });

    if (!faculty) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (!faculty.isActive) {
      return res.status(403).json({ error: 'Your account has been deactivated. Please contact the administrator.' });
    }

    if (!faculty.passwordHash) {
      const setupIssued =
        !!faculty.passwordResetTokenHash &&
        !!faculty.passwordResetExpiresAt &&
        faculty.passwordResetExpiresAt > new Date();

      return res.status(403).json({
        error: setupIssued
          ? 'Account setup pending. Please use the password setup link sent by the administrator.'
          : 'Your account is not active yet. Please ask the administrator to send your setup email.'
      });
    }
    const match = await bcrypt.compare(password, faculty.passwordHash);
    if (!match) return res.status(401).json({ error: 'Invalid password' });

    // Determine highest role
    let role: 'FACULTY' | 'HOD' | 'DEAN' | 'ADMIN' = 'FACULTY';
    if (faculty.deanSchools.length > 0) {
      role = 'DEAN';
    } else if (faculty.hodDepartments.length > 0) {
      role = 'HOD';
    }

    const payload = {
      id: faculty.id,
      employeeId: faculty.employeeId,
      fullName: faculty.fullName,
      designation: faculty.designation,
      email: faculty.email,
      departmentId: faculty.departmentId,
      role,
      tokenVersion: faculty.tokenVersion
    };

    const token = jwt.sign(payload, getJwtSecret(), {
      expiresIn: 86400
    });

    res.cookie('fpas_session', token, sessionCookieOptions());
    res.json({ user: payload });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error during login' });
  }
});

router.post('/logout', authenticate, async (req: any, res) => {
  try {
    if (req.user.role === 'ADMIN') {
      await prisma.systemAdmin.update({ where: { id: req.user.id }, data: { tokenVersion: { increment: 1 } } });
    } else {
      await prisma.faculty.update({ where: { id: req.user.id }, data: { tokenVersion: { increment: 1 } } });
    }
    res.clearCookie('fpas_session', sessionCookieClearOptions());
    return res.json({ success: true });
  } catch (error) {
    console.error('Logout failed:', error);
    res.clearCookie('fpas_session', sessionCookieClearOptions());
    return res.status(500).json({ error: 'Could not end the session cleanly.' });
  }
});

// Change the current admin's password. The legacy shared hash is accepted only
// until this account has established its own hash.
router.post('/admin/change-password', authenticate, async (req: any, res) => {
  if (req.user?.role !== 'ADMIN') return res.status(403).json({ error: 'Admin access required' });
  const { currentPassword, newPassword } = req.body || {};
  if (typeof currentPassword !== 'string' || typeof newPassword !== 'string') {
    return res.status(400).json({ error: 'Current and new passwords are required.' });
  }
  if (newPassword.length < 12 || Buffer.byteLength(newPassword, 'utf8') > 72) {
    return res.status(400).json({ error: 'New password must be at least 12 characters and no more than 72 UTF-8 bytes.' });
  }
  try {
    const admin = await prisma.systemAdmin.findUnique({ where: { id: req.user.id } });
    if (!admin) return res.status(401).json({ error: 'Admin account no longer exists.' });
    const currentHash = admin.passwordHash || process.env.ADMIN_PASSWORD_HASH;
    if (!currentHash || !(await bcrypt.compare(currentPassword, currentHash))) {
      return res.status(403).json({ error: 'Current password is incorrect.' });
    }
    const passwordHash = await bcrypt.hash(newPassword, 12);
    await prisma.systemAdmin.update({
      where: { id: admin.id },
      data: { passwordHash, tokenVersion: { increment: 1 } }
    });
    res.clearCookie('fpas_session', sessionCookieClearOptions());
    return res.json({ success: true, message: 'Password updated. Sign in again with the new password.' });
  } catch (error) {
    console.error('Admin password update failed:', error);
    return res.status(500).json({ error: 'Password could not be updated. Please try again later.' });
  }
});

// GET /api/auth/me — Current user profile
router.get('/me', authenticate, async (req: any, res) => {
  try {
    if (req.user.role === 'ADMIN') {
      const admin = await prisma.systemAdmin.findUnique({
        where: { id: req.user.id },
        select: { id: true, username: true, fullName: true, email: true, createdAt: true }
      });
      return res.json({ user: admin, role: req.user.role });
    }

    const faculty = await prisma.faculty.findUnique({
      where: { id: req.user.id },
      select: { id: true, employeeId: true, fullName: true, email: true, departmentId: true, designation: true, qualification: true, dateOfJoining: true, phoneNumber: true, specialization: true, experienceYears: true, isActive: true }
    });
    res.json({ user: faculty, role: req.user.role });
  } catch (error) {
    res.status(500).json({ error: 'Error fetching profile' });
  }
});

export default router;
