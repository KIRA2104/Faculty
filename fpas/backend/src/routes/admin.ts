import { Router } from 'express';
import { handleRouteError } from '../lib/httpErrors';
import prisma from '../lib/prisma';
import { authenticate, requireRole, AuthRequest } from '../middleware/auth';
import multer from 'multer';
import fs from 'fs';
import { parse } from 'csv-parse/sync';
import { z } from 'zod';
import { Response } from 'express';

import { randomBytes } from 'crypto';
import { tryGenerateAiReport } from '../services/aiReportService';
import { escapeEmailHtml, sendEmail } from '../services/emailService';
import { deleteEvidence } from '../services/evidenceStorage';
import { recalculateAppraisalTotals } from '../services/scoringEngine';
import { hashResetToken } from '../lib/resetToken';

const router = Router();
const upload = multer({ dest: 'uploads/csv/', limits: { fileSize: 2 * 1024 * 1024, files: 1 } });

function parseCycleDate(value: unknown, endOfDay = false): Date | null {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [year, month, day] = value.split('-').map(Number);
  const date = endOfDay
    ? new Date(Date.UTC(year, month - 1, day, 23, 59, 59, 999))
    : new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  return date;
}

// Zod Schema for Row Validation
const FacultyImportRowSchema = z.object({
  employeeId: z.string().min(1, "Employee ID is required"),
  fullName: z.string().min(1, "Full Name is required"),
  email: z.string().email("Invalid email format"),
  designation: z.enum(["Professor", "AssociateProfessor", "AssistantProfessor"]),
  departmentName: z.string().min(1, "Department Name is required"),
  schoolName: z.string().optional(),
  qualification: z.string().optional(),
  phoneNumber: z.string().optional(),
  hod_employee_id: z.string().optional(),
  dean_employee_id: z.string().optional()
});

// Protect all admin routes
router.use(authenticate, requireRole(['ADMIN']));

// --- Faculty Management Routes ---

// GET /api/admin/departments
router.get('/departments', async (req, res) => {
  try {
    const departments = await prisma.department.findMany({
      orderBy: { name: 'asc' },
      include: { school: true }
    });
    res.json(departments);
  } catch (err: any) {
    return handleRouteError(res, err, 'admin route');
  }
});

// GET /api/admin/schools
router.get('/schools', async (req, res) => {
  try {
    const schools = await prisma.school.findMany({
      orderBy: { name: 'asc' },
      include: { departments: true }
    });
    res.json(schools);
  } catch (err: any) {
    return handleRouteError(res, err, 'admin route');
  }
});

// --- CSV Import Workflow ---

// 1. GET /api/admin/faculty/template
router.get('/faculty/template', (req, res) => {
  const headers = "employeeId,fullName,email,designation,departmentName,schoolName,qualification,phoneNumber,hod_employee_id,dean_employee_id\n";
  const sampleData = "EMP001,John Doe,john@university.edu,Professor,Computer Science,School of Engineering,Ph.D,9876543210,,";
  
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="faculty_import_template.csv"');
  res.status(200).send(headers + sampleData);
});

// 2. POST /api/admin/faculty/import-preview
router.post('/faculty/import-preview', upload.single('file'), async (req: any, res: Response) => {
  if (!req.file) return res.status(400).json({ error: 'CSV file required' });

  try {
    const fileContent = fs.readFileSync(req.file.path, 'utf-8');
    const records = parse(fileContent, {
      columns: true,
      skip_empty_lines: true,
      trim: true
    }) as any[];

    if (records.length > 2000) throw new Error('CSV import is limited to 2,000 rows per upload');

    const normalizedRecords = records.map((record) => {
      // Normalize keys
      const normalizedRecord: any = {};
      Object.keys(record).forEach(k => {
        const key = k.toLowerCase().replace(/[\s_]/g, '');
        if (key === 'employeeid' || key === 'id') normalizedRecord.employeeId = record[k];
        else if (key === 'fullname' || key === 'name') normalizedRecord.fullName = record[k];
        else if (key === 'email') normalizedRecord.email = record[k];
        else if (key === 'designation') normalizedRecord.designation = record[k];
        else if (key === 'department' || key === 'departmentname') normalizedRecord.departmentName = record[k];
        else if (key === 'school' || key === 'schoolname') normalizedRecord.schoolName = record[k];
        else if (key === 'qualification') normalizedRecord.qualification = record[k];
        else if (key === 'phone' || key === 'phonenumber') normalizedRecord.phoneNumber = record[k];
        else if (key === 'hodid' || key === 'hodemployeeid') normalizedRecord.hod_employee_id = record[k];
        else if (key === 'deanid' || key === 'deanemployeeid') normalizedRecord.dean_employee_id = record[k];
      });

      return normalizedRecord;
    });
    const departmentNames = [...new Set(normalizedRecords.map((row) => String(row.departmentName || '').trim()).filter(Boolean))];
    const employeeIds = [...new Set(normalizedRecords.map((row) => String(row.employeeId || '').trim()).filter(Boolean))];
    const [departments, existingFaculty] = await Promise.all([
      prisma.department.findMany({ where: { name: { in: departmentNames, mode: 'insensitive' } }, select: { id: true, name: true, school: { select: { name: true } } } }),
      prisma.faculty.findMany({ where: { employeeId: { in: employeeIds } }, select: { employeeId: true } })
    ]);
    const departmentByName = new Map<string, typeof departments>();
    departments.forEach((department) => {
      const key = department.name.toLowerCase();
      departmentByName.set(key, [...(departmentByName.get(key) || []), department]);
    });
    const existingEmployeeIds = new Set(existingFaculty.map((faculty) => faculty.employeeId));

    const previewRows = normalizedRecords.map((normalizedRecord) => {
      const validation = FacultyImportRowSchema.safeParse(normalizedRecord);
      if (!validation.success) {
        return {
          row: normalizedRecord,
          status: 'invalid',
          reason: validation.error.issues.map(e => e.message).join(", ")
        };
      }

      const candidates = departmentByName.get(String(normalizedRecord.departmentName).trim().toLowerCase()) || [];
      const matches = normalizedRecord.schoolName
        ? candidates.filter((department) => department.school.name.toLowerCase() === String(normalizedRecord.schoolName).trim().toLowerCase())
        : candidates;
      if (matches.length === 0) {
        return {
          row: normalizedRecord,
          status: 'invalid',
          reason: `Department '${normalizedRecord.departmentName}' not found`
        };
      }
      if (matches.length > 1) return { row: normalizedRecord, status: 'invalid', reason: `Department '${normalizedRecord.departmentName}' is ambiguous. Include its school name.` };

      return {
        row: normalizedRecord,
        status: existingEmployeeIds.has(String(normalizedRecord.employeeId)) ? 'update' : 'valid'
      };
    });

    res.json({ rows: previewRows });
  } catch (error: any) {
    return handleRouteError(res, error, 'faculty import preview', 'Import preview failed.');
  } finally {
    if (req.file?.path) {
      try { fs.unlinkSync(req.file.path); }
      catch (cleanupError: any) { if (cleanupError?.code !== 'ENOENT') console.error('CSV preview cleanup failed:', cleanupError); }
    }
  }
});

// 3. POST /api/admin/faculty/import-confirm
router.post('/faculty/import-confirm', async (req: AuthRequest, res: Response) => {
  const { rows, filename } = req.body;
  if (!rows || !Array.isArray(rows)) return res.status(400).json({ error: 'Valid rows array required' });
  if (rows.length > 2000) return res.status(400).json({ error: 'Faculty import is limited to 2,000 rows per upload.' });

  let successCount = 0;
  let failureCount = 0;
  const errors: any[] = [];

  try {
    const hodMappings = new Map<string, string>(); // departmentId -> hodEmployeeId
    const deanMappings = new Map<string, string>(); // schoolId -> deanEmployeeId

    for (const record of rows) {
      try {
        const { row } = record;
        
        // --- CRITICAL: Server-side Re-validation ---
        const validation = FacultyImportRowSchema.safeParse(row);
        if (!validation.success) {
           throw new Error(`Data corruption: ${validation.error.issues.map(e => e.message).join(", ")}`);
        }

        const matchingDepartments = await prisma.department.findMany({
          where: {
            name: { equals: row.departmentName, mode: 'insensitive' },
            ...(row.schoolName ? { school: { name: { equals: row.schoolName, mode: 'insensitive' } } } : {})
          },
          take: 2,
          select: { id: true, schoolId: true }
        });

        if (matchingDepartments.length === 0) throw new Error(`Department ${row.departmentName} was removed or modified during import`);
        if (matchingDepartments.length > 1) throw new Error(`Department ${row.departmentName} is ambiguous; include the school name.`);
        const dept = matchingDepartments[0];

        // Normalize Designation mapping
        const rawDesig = String(row.designation || '').toLowerCase().trim();
        const designationMap: Record<string, any> = {
          'professor': 'Professor',
          'associate professor': 'AssociateProfessor',
          'assistant professor': 'AssistantProfessor',
          'associateprofessor': 'AssociateProfessor',
          'assistantprofessor': 'AssistantProfessor',
        };
        const normalizedDesignation = designationMap[rawDesig] || row.designation;

        // Upsert Faculty
        await prisma.faculty.upsert({
          where: { employeeId: String(row.employeeId) },
          update: {
            fullName: row.fullName,
            email: row.email,
            designation: normalizedDesignation,
            qualification: row.qualification || '',
            phoneNumber: row.phoneNumber || null,
            departmentId: dept.id
          },
          create: {
            employeeId: String(row.employeeId),
            fullName: row.fullName,
            email: row.email,
            designation: normalizedDesignation,
            qualification: row.qualification || '',
            phoneNumber: row.phoneNumber || null,
            departmentId: dept.id,
            dateOfJoining: new Date(),
            isActive: true
          }
        });

        // Collect Hierarchy Links for Second Pass
        if (row.hod_employee_id) {
          hodMappings.set(dept.id, String(row.hod_employee_id));
        }

        if (row.dean_employee_id && dept.schoolId) {
          deanMappings.set(dept.schoolId, String(row.dean_employee_id));
        }

        successCount++;
      } catch (err: any) {
        failureCount++;
        console.error('Faculty import row failed:', err);
        errors.push({
          employeeId: record.row?.employeeId,
          error: err?.code === 'P2002'
            ? 'Employee ID or email already exists.'
            : 'This row could not be imported because of a server error.'
        });
      }
    }

    // --- Second Pass: Apply Hierarchy Links ---
    for (const [deptId, hodEmpId] of hodMappings.entries()) {
      try {
        const hod = await prisma.faculty.findUnique({ where: { employeeId: hodEmpId } });
        if (hod) {
          await prisma.department.update({
            where: { id: deptId },
            data: { hodFacultyId: hod.id }
          });
        }
      } catch (err) {
        console.error(`Failed to link HOD ${hodEmpId} to department ${deptId}:`, err);
      }
    }

    for (const [schoolId, deanEmpId] of deanMappings.entries()) {
      try {
        const dean = await prisma.faculty.findUnique({ where: { employeeId: deanEmpId } });
        if (dean) {
          await prisma.school.update({
            where: { id: schoolId },
            data: { deanFacultyId: dean.id }
          });
        }
      } catch (err) {
        console.error(`Failed to link Dean ${deanEmpId} to school ${schoolId}:`, err);
      }
    }

    // Audit Log
    await (prisma as any).importLog.create({
      data: {
        filename: filename || 'bulk_import.csv',
        importedBy: req.user!.id,
        successCount,
        failureCount,
        errors: errors.length > 0 ? errors : undefined
      }
    });

    res.json({ 
      message: `Sync complete: ${successCount} entries updated/created, ${failureCount} failed`,
      successCount,
      failureCount,
      errors
    });
  } catch (error: any) {
    return handleRouteError(res, error, 'faculty import confirmation', 'Faculty import failed.');
  }
});

// --- Email Setup Workflow ---

// POST /api/admin/send-setup-emails
router.post('/send-setup-emails', async (req: AuthRequest, res: Response) => {
  const { target, employeeId } = req.body;

  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5180';

  try {
    const where: any = { isActive: true };
    
    if (target === 'single') {
      if (!employeeId) return res.status(400).json({ error: 'Employee ID is required for single dispatch' });
      where.employeeId = employeeId;
    }

    const targetFaculty = await prisma.faculty.findMany({
      where,
      select: { id: true, email: true, fullName: true, employeeId: true }
    });

    if (targetFaculty.length === 0) {
      return res.status(404).json({ error: target === 'single' ? `Faculty with ID ${employeeId} not found or inactive` : 'No active faculty found' });
    }

    let sentCount = 0;
    let failedCount = 0;
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

    for (const faculty of targetFaculty) {
      const token = randomBytes(32).toString('hex');

      await prisma.faculty.update({
        where: { id: faculty.id },
        data: {
          passwordResetTokenHash: hashResetToken(token),
          passwordResetExpiresAt: expiresAt
        }
      });

      const setupLink = `${frontendUrl}/set-password?token=${token}`;
      const safeName = escapeEmailHtml(faculty.fullName);
      const safeEmployeeId = escapeEmailHtml(faculty.employeeId);
      const safeSetupLink = escapeEmailHtml(setupLink);

      try {
        await sendEmail({
          to: faculty.email,
          subject: 'Account Setup: University Personnel Portal',
          text: `Welcome to the Faculty Appraisal System, ${faculty.fullName}. Set your password using this link (expires in 24 hours): ${setupLink}`,
          html: `
            <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; padding: 40px; color: #1e293b;">
              <h2 style="color: #0f172a; font-size: 24px; margin-bottom: 20px;">Welcome to the Faculty Appraisal System, ${safeName}</h2>
              <p style="font-size: 16px; line-height: 1.6; margin-bottom: 24px;">Your faculty appraisal account has been created. Click the button below to set your password:</p>
              <a href="${safeSetupLink}" style="display: inline-block; background-color: #0f172a; color: #ffffff; padding: 14px 28px; text-decoration: none; font-weight: bold; font-size: 14px; text-transform: uppercase; letter-spacing: 1px;">Set Up My Password</a>
              <p style="font-size: 13px; color: #64748b; margin-top: 32px;">This link expires in 24 hours.</p>
              <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 32px 0;" />
              <p style="font-size: 12px; color: #94a3b8;">Employee ID: ${safeEmployeeId}</p>
            </div>
          `
        });
        sentCount++;
      } catch (emailErr: any) {
        failedCount++;
        await prisma.faculty.update({
          where: { id: faculty.id },
          data: { passwordResetTokenHash: null, passwordResetExpiresAt: null }
        });
        console.error('Setup email delivery failed for a faculty record:', emailErr);
      }
    }

    res.status(failedCount === targetFaculty.length ? 502 : 200).json({
      message: `Sent ${sentCount} setup email(s); ${failedCount} failed.`,
      sentCount,
      failedCount
    });
  } catch (error: any) {
    return handleRouteError(res, error, 'setup email dispatch', 'Email dispatch failed.');
  }
});

// 4. PUT /api/admin/faculty/:id
router.put('/faculty/:id', async (req, res) => {
  const { id } = req.params;
  const { fullName, email, designation, qualification, phoneNumber, departmentId } = req.body;
  
  try {
    const updated = await prisma.faculty.update({
      where: { id },
      data: {
        fullName,
        email,
        designation,
        qualification,
        phoneNumber,
        departmentId
      },
      select: { id: true, employeeId: true, fullName: true, email: true, designation: true, qualification: true, phoneNumber: true, departmentId: true, isActive: true, department: { select: { id: true, name: true, schoolId: true } } }
    });
    res.json(updated);
  } catch (err: any) {
    return handleRouteError(res, err, 'admin route');
  }
});

// 5. PATCH /api/admin/faculty/:id/status
router.patch('/faculty/:id/status', async (req, res) => {
  const { id } = req.params;
  const { isActive } = req.body;
  if (typeof isActive !== 'boolean') return res.status(400).json({ error: 'isActive must be a boolean.' });
  
  try {
    const updated = await prisma.faculty.update({
      where: { id },
      data: { isActive },
      select: { id: true, employeeId: true, fullName: true, isActive: true }
    });
    res.json(updated);
  } catch (err: any) {
    return handleRouteError(res, err, 'admin route');
  }
});

// 5.1 DELETE /api/admin/faculty/:id
router.delete('/faculty/:id', async (req, res) => {
  const { id } = req.params;
  
  try {
    // Check if the faculty is an HOD or Dean
    const deptAsHod = await prisma.department.findFirst({ where: { hodFacultyId: id } });
    const schoolAsDean = await prisma.school.findFirst({ where: { deanFacultyId: id } });

    if (deptAsHod || schoolAsDean) {
      return res.status(400).json({ 
        error: `Cannot delete: This personnel is currently assigned as ${deptAsHod ? 'HOD' : ''}${deptAsHod && schoolAsDean ? ' and ' : ''}${schoolAsDean ? 'Dean' : ''}. Unassign them first.` 
      });
    }

    const appraisals = await prisma.appraisal.findMany({
      where: { facultyId: id },
      include: { kpiScores: { include: { evidenceFiles: { select: { id: true, filePath: true } } } } }
    });
    const evidenceFiles = appraisals.flatMap((appraisal) => appraisal.kpiScores.flatMap((score) => score.evidenceFiles));

    await prisma.$transaction(async (tx) => {
      for (const appraisal of appraisals) {
        for (const score of appraisal.kpiScores) {
          await tx.evidenceFile.deleteMany({ where: { kpiScoreId: score.id } });
        }
        await tx.kpiScore.deleteMany({ where: { appraisalId: appraisal.id } });
      }
      await tx.appraisal.deleteMany({ where: { facultyId: id } });
      await tx.notification.deleteMany({ where: { userId: id } });
      await tx.faculty.delete({ where: { id } });
    });

    await Promise.all(evidenceFiles.map((evidence) => deleteEvidence(evidence.filePath).catch((error) => {
      console.error(`Evidence cleanup failed for ${evidence.id}:`, error);
    })));
    
    res.json({ message: 'Personnel record purged successfully' });
  } catch (err: any) {
    return handleRouteError(res, err, 'faculty deletion', 'Faculty deletion failed.');
  }
});

// 6. GET /api/admin/faculty (Must come after specific sub-paths)
router.get('/faculty', async (req: any, res: Response) => {
  try {
    const requestedPage = Number.parseInt(req.query.page as string, 10);
    const requestedLimit = Number.parseInt(req.query.limit as string, 10);
    const page = Number.isFinite(requestedPage) && requestedPage > 0 ? requestedPage : 1;
    const limit = Number.isFinite(requestedLimit) && requestedLimit > 0 ? Math.min(requestedLimit, 100) : 20;
    const search = (req.query.search as string || '').toLowerCase();
    const department = req.query.department as string;
    const school = req.query.school as string;
    const designation = req.query.designation as string;
    const isActiveFilter = String(req.query.isActive) === 'false' ? false : true;

    const skip = (page - 1) * limit;

    // Use explicit AND array for bulletproof filtering
    const conditions: any[] = [{ isActive: isActiveFilter }];

    if (search) {
      conditions.push({
        OR: [
          { fullName: { contains: search, mode: 'insensitive' } },
          { employeeId: { contains: search, mode: 'insensitive' } }
        ]
      });
    }

    if (school && school !== 'all') {
      conditions.push({ department: { schoolId: school } });
    }

    if (department && department !== 'all') {
      conditions.push({ departmentId: department });
    }

    if (designation && designation !== 'all') {
      conditions.push({ designation });
    }

    const where = { AND: conditions };

    const [faculty, total] = await Promise.all([
      prisma.faculty.findMany({
        where,
        skip,
        take: limit,
        select: {
          id: true, employeeId: true, fullName: true, email: true, designation: true, qualification: true,
          phoneNumber: true, departmentId: true, isActive: true,
          department: { select: { id: true, name: true, schoolId: true } },
          hodDepartments: { select: { id: true, name: true } },
          deanSchools: { select: { id: true, name: true } }
        },
        orderBy: { fullName: 'asc' }
      }),
      prisma.faculty.count({ where })
    ]);

    res.json({
      faculty,
      total,
      page,
      totalPages: Math.ceil(total / limit)
    });
  } catch (error: any) {
    return handleRouteError(res, error, 'faculty fetch', 'Faculty records could not be loaded.');
  }
});

// --- Analytics & Support ---

router.get('/analytics', async (req: any, res: Response) => {
  try {
    const { year, departmentId } = req.query;
    const whereClause: any = {};
    if (year) whereClause.cycle = { academicYear: year };
    if (departmentId) whereClause.faculty = { departmentId };

    const totalFaculty = await prisma.faculty.count();

    const totalSubmissions = await prisma.appraisal.count({
      where: { ...whereClause, status: { not: 'DRAFT' } }
    });

    const activeCycle = await prisma.appraisalCycle.findFirst({
      where: { status: 'OPEN' }
    });

    const depts = await prisma.department.findMany({
      include: {
        _count: {
          select: { faculty: true }
        },
        faculty: {
          include: {
            appraisals: { 
              where: year ? { cycle: { academicYear: year as string } } : { cycle: { status: 'OPEN' } }
            }
          }
        }
      }
    });

    const deptStats = depts.map(d => {
      const totalFacultyInDept = d._count.faculty;
      const submissionsInDept = d.faculty.filter(f => f.appraisals.length > 0 && f.appraisals[0].status !== 'DRAFT').length;
      const rate = totalFacultyInDept > 0 ? (submissionsInDept / totalFacultyInDept) * 100 : 0;
      
      const scores = d.faculty.flatMap(f => f.appraisals.map(a => a.grandTotal));
      const avg = scores.length > 0 ? scores.reduce((a, b) => a + b, 0) / scores.length : 0;
      
      return { 
        name: d.name, 
        avgScore: Math.round(avg * 10) / 10,
        submissionRate: Math.round(rate * 10) / 10,
        totalFaculty: totalFacultyInDept,
        totalSubmissions: submissionsInDept
      };
    });

    const statusCounts = await prisma.appraisal.groupBy({
      by: ['status'],
      where: whereClause,
      _count: { id: true }
    });

    const scoreAgg = await prisma.appraisal.aggregate({
      where: { ...whereClause, status: 'APPROVED' },
      _avg: { grandTotal: true },
      _count: { id: true }
    });

    const auditLogs = await (prisma as any).importLog.findMany({
      take: 10,
      orderBy: { createdAt: 'desc' }
    });

    const recentAppraisals = await prisma.appraisal.findMany({
      take: 10,
      orderBy: { updatedAt: 'desc' },
      include: { faculty: { select: { id: true, employeeId: true, fullName: true, designation: true, department: { select: { id: true, name: true } } } } }
    });

    res.json({
      metrics: {
        totalFaculty,
        totalSubmissions,
        avgScore: Math.round((scoreAgg._avg?.grandTotal || 0) * 10) / 10,
        completedAppraisals: scoreAgg._count?.id || 0,
        activeCycleName: activeCycle?.academicYear || "No Active Cycle"
      },
      deptStats,
      statusStats: statusCounts.map(s => ({ status: s.status, count: s._count.id })),
      auditLogs,
      recentAppraisals
    });
  } catch (error: any) {
    return handleRouteError(res, error, 'admin route');
  }
});

// --- Appraisal Cycle Management ---

// GET /api/admin/cycles
router.get('/cycles', async (req, res) => {
  try {
    const cycles = await prisma.appraisalCycle.findMany({
      orderBy: { academicYear: 'desc' }
    });
    res.json({ cycles });
  } catch (error: any) {
    return handleRouteError(res, error, 'admin route');
  }
});

// PATCH /api/admin/cycles/:id/status
router.patch('/cycles/:id/status', async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  try {
    const allowedStatuses = ['OPEN', 'REVIEW', 'CLOSED', 'LOCKED'];
    if (!allowedStatuses.includes(status)) return res.status(400).json({ error: 'Invalid cycle status' });
    const updated = await prisma.$transaction(async (tx) => {
      const cycle = await tx.appraisalCycle.findUnique({ where: { id } });
      if (!cycle) throw Object.assign(new Error('Cycle not found'), { statusCode: 404 });
      if (['CLOSED', 'LOCKED'].includes(cycle.status)) throw Object.assign(new Error('A closed appraisal cycle cannot be reconfigured.'), { statusCode: 403 });
      if (status === 'OPEN') {
        const otherOpen = await tx.appraisalCycle.findFirst({ where: { status: 'OPEN', id: { not: id } } });
        if (otherOpen) throw Object.assign(new Error(`Cycle ${otherOpen.academicYear} is already OPEN`), { statusCode: 409 });
      }
      return tx.appraisalCycle.update({ where: { id }, data: { status } });
    }, { isolationLevel: 'Serializable' });
    res.json({ cycle: updated });
  } catch (error: any) {
    return handleRouteError(res, error, 'appraisal cycle status update', 'Cycle status could not be updated.');
  }
});

router.patch('/cycles/:id', async (req, res) => {
  const { id } = req.params;
  const { academicYear, startDate, selfDeadline, hodDeadline, deanDeadline } = req.body;
  const dates = {
    startDate: parseCycleDate(startDate),
    selfDeadline: parseCycleDate(selfDeadline, true),
    hodDeadline: parseCycleDate(hodDeadline, true),
    deanDeadline: parseCycleDate(deanDeadline, true)
  };

  if (typeof academicYear !== 'string' || !academicYear.trim()) {
    return res.status(400).json({ error: 'Academic year is required' });
  }
  if (Object.values(dates).some((date) => !date)) {
    return res.status(400).json({ error: 'Enter valid cycle dates' });
  }
  const [parsedStart, parsedSelf, parsedHod, parsedDean] = [dates.startDate!, dates.selfDeadline!, dates.hodDeadline!, dates.deanDeadline!];
  const cycleDates = {
    startDate: parsedStart,
    selfDeadline: parsedSelf,
    hodDeadline: parsedHod,
    deanDeadline: parsedDean
  };
  if (!(parsedStart <= parsedSelf && parsedSelf <= parsedHod && parsedHod <= parsedDean)) {
    return res.status(400).json({ error: 'Cycle dates must be in chronological order' });
  }

  try {
    const updated = await prisma.$transaction(async (tx) => {
      const cycle = await tx.appraisalCycle.findUnique({ where: { id } });
      if (!cycle) throw Object.assign(new Error('Cycle not found'), { statusCode: 404 });
      if (['CLOSED', 'LOCKED'].includes(cycle.status)) throw Object.assign(new Error('A closed appraisal cycle cannot be reconfigured.'), { statusCode: 403 });
      const duplicateYear = await tx.appraisalCycle.findFirst({
        where: { academicYear: academicYear.trim(), id: { not: id } }
      });
      if (duplicateYear) throw Object.assign(new Error(`Academic year ${academicYear.trim()} already exists.`), { statusCode: 409 });
      return tx.appraisalCycle.update({
        where: { id },
        data: { academicYear: academicYear.trim(), ...cycleDates }
      });
    }, { isolationLevel: 'Serializable' });
    res.json({ cycle: updated });
  } catch (error: any) {
    return handleRouteError(res, error, 'appraisal cycle configuration update', 'Cycle configuration could not be updated.');
  }
});

router.post('/cycles', async (req: any, res: Response) => {
  try {
    const { academicYear, startDate, selfDeadline, hodDeadline, deanDeadline } = req.body;

    const parsedStartDate = parseCycleDate(startDate);
    const parsedSelfDeadline = parseCycleDate(selfDeadline, true);
    const parsedHodDeadline = parseCycleDate(hodDeadline, true);
    const parsedDeanDeadline = parseCycleDate(deanDeadline, true);

    if (
      [parsedStartDate, parsedSelfDeadline, parsedHodDeadline, parsedDeanDeadline].some((date) => !date)
    ) {
      return res.status(400).json({ error: 'All cycle dates must be valid dates' });
    }

    const validStartDate = parsedStartDate!;
    const validSelfDeadline = parsedSelfDeadline!;
    const validHodDeadline = parsedHodDeadline!;
    const validDeanDeadline = parsedDeanDeadline!;

    if (!(validStartDate <= validSelfDeadline && validSelfDeadline <= validHodDeadline && validHodDeadline <= validDeanDeadline)) {
      return res.status(400).json({ error: 'Cycle dates must be in chronological order' });
    }

    const [existingOpenCycle, duplicateYearCycle] = await Promise.all([
      prisma.appraisalCycle.findFirst({ where: { status: 'OPEN' } }),
      prisma.appraisalCycle.findFirst({ where: { academicYear } })
    ]);

    if (existingOpenCycle) {
      return res.status(400).json({ error: `Cycle ${existingOpenCycle.academicYear} is already OPEN. Close it before creating a new one.` });
    }

    if (duplicateYearCycle) {
      return res.status(400).json({ error: `Academic year ${academicYear} already exists.` });
    }

    const cycle = await prisma.$transaction(async (tx) => {
      const open = await tx.appraisalCycle.findFirst({ where: { status: 'OPEN' } });
      if (open) throw Object.assign(new Error(`Cycle ${open.academicYear} is already OPEN. Close it before creating a new one.`), { statusCode: 409 });
      const duplicate = await tx.appraisalCycle.findFirst({ where: { academicYear } });
      if (duplicate) throw Object.assign(new Error(`Academic year ${academicYear} already exists.`), { statusCode: 409 });
      return tx.appraisalCycle.create({
      data: {
        academicYear,
        startDate: validStartDate,
        selfDeadline: validSelfDeadline,
        hodDeadline: validHodDeadline,
        deanDeadline: validDeanDeadline,
        status: 'OPEN'
      }
      });
    }, { isolationLevel: 'Serializable' });
    res.json({ cycle });
  } catch (error: any) {
    return handleRouteError(res, error, 'appraisal cycle creation', 'Appraisal cycle could not be created.');
  }
});

router.get('/kpi-master', async (req: any, res: Response) => {
  try {
    const kpis = await prisma.kpiMaster.findMany();
    res.json({ kpis });
  } catch (error: any) {
    return handleRouteError(res, error, 'admin route');
  }
});

router.put('/kpi-master/:kpiCode', async (req: any, res: Response) => {
  const { kpiCode } = req.params;
  const { maxMarks, name, description, isActive, targetDesignations } = req.body;
  const allowedDesignations = new Set(['Professor', 'AssociateProfessor', 'AssistantProfessor']);
  if (maxMarks !== undefined && (!Number.isFinite(Number(maxMarks)) || Number(maxMarks) < 0 || Number(maxMarks) > 300)) {
    return res.status(400).json({ error: 'Maximum marks must be a number between 0 and 300.' });
  }
  if (targetDesignations !== undefined && (!Array.isArray(targetDesignations) || targetDesignations.some((value: unknown) => typeof value !== 'string' || !allowedDesignations.has(value)))) {
    return res.status(400).json({ error: 'Target designations contain an unsupported value.' });
  }
  try {
    const kpi = await prisma.kpiMaster.update({
      where: { kpiCode },
      data: { 
        maxMarks: maxMarks === undefined ? undefined : Number(maxMarks),
        name,
        description,
        isActive,
        targetDesignations
      }
    });
    const affectedScores = await prisma.kpiScore.findMany({
      where: {
        kpiCode,
        appraisal: {
          status: { not: 'LOCKED' },
          cycle: { status: { notIn: ['CLOSED', 'LOCKED'] } }
        }
      },
      select: { appraisalId: true },
      distinct: ['appraisalId']
    });
    await Promise.all(affectedScores.map(({ appraisalId }) => recalculateAppraisalTotals(appraisalId)));
    res.json({ kpi });
  } catch (error: any) {
    return handleRouteError(res, error, 'admin route');
  }
});

router.post('/appraisal/:appraisalId/reset', async (req: any, res: Response) => {
  const { appraisalId } = req.params;
  try {
    const appraisal = await prisma.$transaction(async (tx) => {
      const current = await tx.appraisal.findUnique({ where: { id: appraisalId }, include: { cycle: { select: { status: true } } } });
      if (!current) throw Object.assign(new Error('Appraisal not found'), { statusCode: 404 });
      if (['CLOSED', 'LOCKED'].includes(current.cycle.status)) throw Object.assign(new Error('A closed appraisal cycle cannot be reset.'), { statusCode: 403 });
      const updated = await tx.appraisal.update({ where: { id: appraisalId }, data: { status: 'DRAFT', aiReportText: null, aiGeneratedAt: null } });
      await tx.appraisalAuditLog.create({ data: { appraisalId, actorId: req.user.id, actorRole: 'ADMIN', action: 'ADMIN_RESET', oldValue: { status: current.status }, newValue: { status: 'DRAFT' } } });
      return updated;
    });
    res.json({ message: 'Appraisal reset to DRAFT status', appraisal });
  } catch (error: any) {
    return handleRouteError(res, error, 'admin route');
  }
});

router.get('/appraisal/:appraisalId/audit', async (req: any, res: Response) => {
  try {
    const appraisal = await prisma.appraisal.findUnique({ where: { id: req.params.appraisalId }, select: { id: true } });
    if (!appraisal) return res.status(404).json({ error: 'Appraisal not found' });
    const events = await prisma.appraisalAuditLog.findMany({ where: { appraisalId: appraisal.id }, orderBy: { createdAt: 'desc' }, take: 100 });
    return res.json({ events });
  } catch (error: any) {
    return handleRouteError(res, error, 'admin appraisal audit');
  }
});

router.get('/logs', async (req: any, res: Response) => {
  try {
    const logs = await prisma.importLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100
    });
    res.json({ logs });
  } catch (error: any) {
    return handleRouteError(res, error, 'admin route');
  }
});

router.get('/audit/reports', async (_req: any, res: Response) => {
  try {
    const appraisals = await prisma.appraisal.findMany({
      where: { status: { not: 'DRAFT' } },
      include: { faculty: { select: { id: true, employeeId: true, fullName: true, email: true, designation: true, department: { select: { id: true, name: true } } } }, cycle: true },
      orderBy: { updatedAt: 'desc' }
    });
    res.json({ appraisals });
  } catch (error: any) {
    return handleRouteError(res, error, 'admin route');
  }
});

router.post('/appraisal/:appraisalId/generate-report', async (req: any, res: Response) => {
  try {
    const appraisal = await prisma.appraisal.findUnique({
      where: { id: req.params.appraisalId },
      include: { faculty: { include: { department: true, appraisals: { where: { status: 'LOCKED' }, orderBy: { createdAt: 'desc' }, take: 2 } } }, cycle: true, kpiScores: true }
    });
    if (!appraisal) return res.status(404).json({ error: 'Appraisal not found' });
    if (appraisal.status === 'DRAFT') return res.status(403).json({ error: 'Reports are available after the faculty submits the appraisal.' });
    const weights = await prisma.designationWeight.findUnique({ where: { designation: appraisal.faculty.designation } });
    const report = await tryGenerateAiReport(appraisal.faculty, appraisal, appraisal.kpiScores, appraisal.faculty.appraisals, weights);
    if (!report) return res.status(503).json({ error: 'AI report generation is currently unavailable. Please try again later.' });
    const updated = await prisma.$transaction(async (tx) => {
      const result = await tx.appraisal.update({ where: { id: appraisal.id }, data: { aiReportText: report, aiGeneratedAt: new Date() } });
      await tx.appraisalAuditLog.create({ data: { appraisalId: appraisal.id, actorId: req.user.id, actorRole: 'ADMIN', action: 'AI_REPORT_GENERATED', oldValue: { aiGeneratedAt: appraisal.aiGeneratedAt }, newValue: { aiGeneratedAt: result.aiGeneratedAt } } });
      return result;
    });
    res.json({ appraisal: updated });
  } catch (error: any) {
    console.error('Gemini report persistence failed:', error);
    res.status(500).json({ error: 'The AI report could not be saved. Please try again later.' });
  }
});

export default router;
