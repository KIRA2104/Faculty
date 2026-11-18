import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import prisma from '../lib/prisma';

// Extend generic Request to include user
export interface AuthRequest extends Request {
  user?: {
    id: string;
    employeeId: string;
    departmentId?: string;
    designation?: string;
    fullName?: string;
    email?: string;
    role: 'FACULTY' | 'HOD' | 'DEAN' | 'ADMIN';
    tokenVersion?: number;
  };
}

export const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET is required');
  }
  return secret;
};

export const authenticate = async (req: AuthRequest, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  let token = "";

  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.split(' ')[1];
  }
  if (!token) {
    const sessionCookie = req.headers.cookie?.split(';').map((item) => item.trim()).find((item) => item.startsWith('fpas_session='));
    if (sessionCookie) {
      try { token = decodeURIComponent(sessionCookie.slice('fpas_session='.length)); }
      catch { token = ''; }
    }
  }

  if (!token) {
    return res.status(401).json({ error: 'Unauthorized: No token provided' });
  }

  let decoded: AuthRequest['user'];
  try {
    decoded = jwt.verify(token, getJwtSecret()) as AuthRequest['user'];
    if (!decoded?.id || !decoded.role) {
      return res.status(401).json({ error: 'Unauthorized: Invalid token' });
    }
  } catch {
    return res.status(401).json({ error: 'Unauthorized: Invalid token' });
  }

  try {
    if (decoded.role === 'ADMIN') {
      const admin = await prisma.systemAdmin.findUnique({ where: { id: decoded.id }, select: { id: true, tokenVersion: true } });
      if (!admin) return res.status(401).json({ error: 'Unauthorized: Account no longer exists' });
      if ((decoded.tokenVersion ?? 0) !== admin.tokenVersion) return res.status(401).json({ error: 'Unauthorized: Session expired. Please sign in again.' });
    } else {
      const faculty = await prisma.faculty.findUnique({
        where: { id: decoded.id },
        select: { id: true, employeeId: true, departmentId: true, designation: true, fullName: true, email: true, isActive: true, tokenVersion: true, hodDepartments: true, deanSchools: true }
      });
      if (!faculty || !faculty.isActive) return res.status(401).json({ error: 'Unauthorized: Account is inactive or no longer exists' });
      if ((decoded.tokenVersion ?? 0) !== faculty.tokenVersion) return res.status(401).json({ error: 'Unauthorized: Session expired. Please sign in again.' });
      decoded.employeeId = faculty.employeeId;
      decoded.departmentId = faculty.departmentId;
      decoded.designation = faculty.designation;
      decoded.fullName = faculty.fullName;
      decoded.email = faculty.email;
      decoded.role = faculty.deanSchools.length ? 'DEAN' : faculty.hodDepartments.length ? 'HOD' : 'FACULTY';
    }
    req.user = decoded;
    next();
  } catch (err) {
    console.error('Authentication account lookup failed:', err);
    return res.status(500).json({ error: 'Authentication service is temporarily unavailable' });
  }
};

export const requireRole = (allowedRoles: string[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Forbidden: Insufficient privileges' });
    }
    next();
  };
};
