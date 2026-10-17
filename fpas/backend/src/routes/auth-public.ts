import { Router } from 'express';
import prisma from '../lib/prisma';
import bcrypt from 'bcryptjs';
import nodemailer from 'nodemailer';
import { randomBytes } from 'crypto';

const router = Router();

const genericResetMessage = 'If an active faculty account matches that Employee ID, password instructions will be sent to its registered email address.';

// POST /api/auth/forgot-password
router.post('/forgot-password', async (req, res) => {
  const employeeId = typeof req.body?.employeeId === 'string' ? req.body.employeeId.trim() : '';
  if (!employeeId) return res.status(400).json({ error: 'Employee ID is required' });

  try {
    const faculty = await prisma.faculty.findUnique({ where: { employeeId } });
    if (!faculty || !faculty.isActive) return res.json({ message: genericResetMessage });

    const mailUser = process.env.GMAIL_USER;
    const mailPassword = process.env.GMAIL_APP_PASSWORD;
    if (!mailUser || !mailPassword) {
      console.error('Password reset email is not configured. Set GMAIL_USER and GMAIL_APP_PASSWORD.');
      return res.json({ message: genericResetMessage });
    }

    const token = randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000);
    await prisma.faculty.update({
      where: { id: faculty.id },
      data: { passwordResetToken: token, passwordResetExpiresAt: expiresAt }
    });

    const baseUrl = (process.env.FRONTEND_URL || 'http://localhost:5180').split(',')[0].trim().replace(/\/$/, '');
    const setupLink = `${baseUrl}/set-password?token=${token}`;
    const transporter = nodemailer.createTransport({ service: 'gmail', auth: { user: mailUser, pass: mailPassword } });
    await transporter.sendMail({
      from: `"FPAS System" <${mailUser}>`,
      to: faculty.email,
      subject: 'Reset your FPAS password',
      text: `Hello ${faculty.fullName},\n\nUse this link to set a new FPAS password. It expires in one hour and can be used once:\n${setupLink}\n\nIf you did not request this, you can ignore this email.`,
      html: `<p>Hello ${faculty.fullName},</p><p>Use the link below to set a new FPAS password. It expires in one hour and can be used once.</p><p><a href="${setupLink}">Set a new password</a></p><p>If you did not request this, you can ignore this email.</p>`
    });

    return res.json({ message: genericResetMessage });
  } catch (error) {
    console.error('Password reset email dispatch failed:', error);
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
      where: { passwordResetToken: token }
    });

    if (!faculty) {
      return res.status(404).json({ valid: false, reason: 'Invalid token' });
    }

    if (!faculty.passwordResetExpiresAt || faculty.passwordResetExpiresAt <= new Date()) {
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

    if (!faculty.passwordResetExpiresAt || faculty.passwordResetExpiresAt <= new Date()) {
      return res.status(400).json({ error: 'Token has expired' });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const consumed = await prisma.faculty.updateMany({
      where: { id: faculty.id, passwordResetToken: token, passwordResetExpiresAt: { gt: new Date() } },
      data: {
        passwordHash,
        passwordResetToken: null,
        passwordResetExpiresAt: null
      }
    });
    if (consumed.count !== 1) return res.status(400).json({ error: 'Invalid or expired token' });

    res.json({ success: true, message: 'Password set successfully' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
