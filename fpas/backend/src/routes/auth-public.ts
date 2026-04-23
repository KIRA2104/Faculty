import { Router } from 'express';
import prisma from '../lib/prisma';
import bcrypt from 'bcryptjs';

const router = Router();

// GET /api/auth/validate-token?token=xxx
router.get('/validate-token', async (req, res) => {
  const { token } = req.query;

  if (!token || typeof token !== 'string') {
    return res.status(400).json({ valid: false, reason: 'Token is required' });
  }

  try {
    const faculty = await prisma.faculty.findUnique({
      where: { passwordResetToken: token }
    });

    if (!faculty) {
      return res.status(404).json({ valid: false, reason: 'Invalid token' });
    }

    if (faculty.passwordResetExpiresAt && faculty.passwordResetExpiresAt < new Date()) {
      return res.status(400).json({ valid: false, reason: 'Token has expired' });
    }

    res.json({ valid: true, name: faculty.fullName });
  } catch (err: any) {
    res.status(500).json({ valid: false, reason: err.message });
  }
});

// POST /api/auth/set-password
router.post('/set-password', async (req, res) => {
  const { token, password } = req.body;

  if (!token || !password) {
    return res.status(400).json({ error: 'Token and password are required' });
  }

  if (password.length < 8) {
    return res.status(400).json({ error: 'Password must be at least 8 characters long' });
  }

  try {
    const faculty = await prisma.faculty.findUnique({
      where: { passwordResetToken: token }
    });

    if (!faculty) {
      return res.status(404).json({ error: 'Invalid token' });
    }

    if (faculty.passwordResetExpiresAt && faculty.passwordResetExpiresAt < new Date()) {
      return res.status(400).json({ error: 'Token has expired' });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    await prisma.faculty.update({
      where: { id: faculty.id },
      data: {
        passwordHash,
        passwordResetToken: null,
        passwordResetExpiresAt: null
      }
    });

    res.json({ success: true, message: 'Password set successfully' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
