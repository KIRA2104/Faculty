import { Router } from 'express';
import prisma from '../lib/prisma';
import bcrypt from 'bcryptjs';
import { randomBytes } from 'crypto';
import { escapeEmailHtml, sendEmail } from '../services/emailService';
import { hashResetToken } from '../lib/resetToken';

const router = Router();

const genericResetMessage = 'If an active faculty account matches that Employee ID, password instructions will be sent to its registered email address.';

// POST /api/auth/forgot-password
router.post('/forgot-password', async (req, res) => {
  const employeeId = typeof req.body?.employeeId === 'string' ? req.body.employeeId.trim() : '';
  if (!employeeId) return res.status(400).json({ error: 'Employee ID is required' });
  let issuedToken: string | undefined;
  let issuedForFaculty: string | undefined;

  try {
    const faculty = await prisma.faculty.findUnique({ where: { employeeId } });
    if (!faculty || !faculty.isActive) return res.json({ message: genericResetMessage });

    const token = randomBytes(32).toString('hex');
    issuedToken = token;
    issuedForFaculty = faculty.id;
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000);
    await prisma.faculty.update({
      where: { id: faculty.id },
      data: { passwordResetTokenHash: hashResetToken(token), passwordResetExpiresAt: expiresAt }
    });

    const baseUrl = (process.env.FRONTEND_URL || 'http://localhost:5180').split(',')[0].trim().replace(/\/$/, '');
    const setupLink = `${baseUrl}/set-password?token=${token}`;
    const safeName = escapeEmailHtml(faculty.fullName);
    const safeSetupLink = escapeEmailHtml(setupLink);
    await sendEmail({
      to: faculty.email,
      subject: 'Reset your FPAS password',
      text: `Hello ${faculty.fullName},\n\nUse this link to set a new FPAS password. It expires in one hour and can be used once:\n${setupLink}\n\nIf you did not request this, you can ignore this email.`,
      html: `<p>Hello ${safeName},</p><p>Use the link below to set a new FPAS password. It expires in one hour and can be used once.</p><p><a href="${safeSetupLink}">Set a new password</a></p><p>If you did not request this, you can ignore this email.</p>`
    });

    return res.json({ message: genericResetMessage });
  } catch (error) {
    console.error('Password reset email dispatch failed:', error);
    if (issuedToken && issuedForFaculty) {
      await prisma.faculty.updateMany({
        where: { id: issuedForFaculty, passwordResetTokenHash: hashResetToken(issuedToken) },
        data: { passwordResetTokenHash: null, passwordResetExpiresAt: null }
      }).catch((cleanupError) => console.error('Failed to invalidate undelivered password reset token:', cleanupError));
    }
    return res.json({ message: genericResetMessage });
  }
});

// GET /api/auth/validate-token?token=xxx
router.get('/validate-token', async (req, res) => {
  const { token } = req.query;

  if (!token || typeof token !== 'string') {
    return res.status(400).json({ valid: false, reason: 'Token is required' });
  }

  try {
    const faculty = await prisma.faculty.findUnique({
      where: { passwordResetTokenHash: hashResetToken(token) }
    });

    if (!faculty) {
      return res.status(404).json({ valid: false, reason: 'Invalid token' });
    }

    if (!faculty.passwordResetExpiresAt || faculty.passwordResetExpiresAt <= new Date()) {
      return res.status(400).json({ valid: false, reason: 'Token has expired' });
    }

    res.json({ valid: true, name: faculty.fullName });
  } catch (err: any) {
    console.error('Reset token validation failed:', err);
    res.status(500).json({ valid: false, reason: 'Unable to validate the reset token.' });
  }
});

// POST /api/auth/set-password
router.post('/set-password', async (req, res) => {
  const token = req.body?.token;
  const password = req.body?.password;

  if (typeof token !== 'string' || typeof password !== 'string' || !token || !password) {
    return res.status(400).json({ error: 'Token and password are required' });
  }

  if (password.length < 8) {
    return res.status(400).json({ error: 'Password must be at least 8 characters long' });
  }
  if (Buffer.byteLength(password, 'utf8') > 72) {
    return res.status(400).json({ error: 'Password must be no more than 72 UTF-8 bytes' });
  }

  try {
    const faculty = await prisma.faculty.findUnique({
      where: { passwordResetTokenHash: hashResetToken(token) }
    });

    if (!faculty) {
      return res.status(404).json({ error: 'Invalid token' });
    }

    if (!faculty.passwordResetExpiresAt || faculty.passwordResetExpiresAt <= new Date()) {
      return res.status(400).json({ error: 'Token has expired' });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const consumed = await prisma.faculty.updateMany({
      where: { id: faculty.id, passwordResetTokenHash: hashResetToken(token), passwordResetExpiresAt: { gt: new Date() } },
      data: {
        passwordHash,
        tokenVersion: { increment: 1 },
        passwordResetTokenHash: null,
        passwordResetExpiresAt: null
      }
    });
    if (consumed.count !== 1) return res.status(400).json({ error: 'Invalid or expired token' });

    res.json({ success: true, message: 'Password set successfully' });
  } catch (err: any) {
    console.error('Password reset failed:', err);
    res.status(500).json({ error: 'Password could not be updated. Please try again later.' });
  }
});

export default router;
