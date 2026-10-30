import { Router } from 'express';
import prisma from '../lib/prisma';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { authenticate, getJwtSecret } from '../middleware/auth';

const router = Router();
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
      if (!adminPasswordHash) {
        return res.status(503).json({ error: 'Admin login is not configured. Set ADMIN_PASSWORD_HASH.' });
      }
      const match = await bcrypt.compare(password, adminPasswordHash);
      if (!match) {
        return res.status(401).json({ error: 'Invalid password' });
      }
      const payload = {
        id: admin.id,
        employeeId: admin.username,
        fullName: admin.fullName,
        email: admin.email,
        role: 'ADMIN'
      };
      const token = jwt.sign(payload, getJwtSecret(), {
        expiresIn: 86400
      });
      return res.json({ token, user: payload });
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
      role
    };

    const token = jwt.sign(payload, getJwtSecret(), {
      expiresIn: 86400
    });

    res.json({ token, user: payload });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error during login' });
  }
});

// GET /api/auth/me — Current user profile
router.get('/me', authenticate, async (req: any, res) => {
  try {
    if (req.user.role === 'ADMIN') {
      const admin = await (prisma as any).systemAdmin.findUnique({
        where: { id: req.user.id }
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
