import { Router } from 'express';
import prisma from '../lib/prisma';

import { authenticate, requireRole } from '../middleware/auth';
import multer from 'multer';
import fs from 'fs';
import { parse } from 'csv-parse/sync';

const router = Router();

const upload = multer({ dest: 'uploads/csv/' });

// Protect all admin routes
router.use(authenticate, requireRole(['ADMIN']));

// POST /api/admin/faculty/import-csv
router.post('/faculty/import-csv', upload.single('file'), async (req: any, res) => {
  if (!req.file) return res.status(400).json({ error: 'CSV file required' });
  
  let recordsCount = 0;
  let skippedCount = 0;
  const errors: string[] = [];
  
  try {
    const fileContent = fs.readFileSync(req.file.path, 'utf-8');
    const records = parse(fileContent, {
      columns: true,
      skip_empty_lines: true,
      trim: true
    }) as any[];
    
    // Process each faculty row
    for (const record of records) {
      // Normalize keys to lowercase for easier mapping
      const row: any = {};
      Object.keys(record).forEach(key => {
        row[key.toLowerCase().replace(/[\s_]/g, '')] = record[key];
      });

      const employeeId = row.employeeid || row.id || record.employee_id;
      if (!employeeId) {
        skippedCount++;
        errors.push(`Row missing employee_id/id column`);
        continue;
      }
      
      const email = row.email || record.email;
      const fullName = row.fullname || row.name || record.full_name;
      const schoolName = row.schoolname || row.school || record.school_name;
      const deptName = row.departmentname || row.department || record.department_name;

      if (!email || !fullName || !deptName) {
        skippedCount++;
        errors.push(`Faculty ${employeeId} missing required info (name, email, or department)`);
        continue;
      }
      
      // Auto create/fetch school
      let schoolId = null;
      if (schoolName) {
        let school = await prisma.school.findFirst({ where: { name: schoolName } });
        if (!school) {
          school = await prisma.school.create({ data: { name: schoolName } });
        }
        schoolId = school.id;
      }

      // Auto create/fetch department
      let department = await prisma.department.findFirst({ 
        where: { 
          name: deptName,
          schoolId: schoolId || undefined
        } 
      });
      if (!department && schoolId) {
        department = await prisma.department.create({ 
          data: { name: deptName, schoolId } 
        });
      }

      if (!department) {
        skippedCount++;
        errors.push(`Faculty ${employeeId}: Could not resolve department/school`);
        continue;
      }
      
      // Map Designation
      let designation: any = 'AssistantProfessor';
      const rawDesig = (row.designation || '').toLowerCase().replace(/\s/g, '');
      if (rawDesig.includes('associate')) designation = 'AssociateProfessor';
      else if (rawDesig.includes('prof')) {
        if (!rawDesig.includes('asst') && !rawDesig.includes('assistant')) designation = 'Professor';
      }

      // Pack anything extra into metadata
      const knownKeys = ['employeeid', 'id', 'fullname', 'name', 'email', 'designation', 'schoolname', 'school', 'departmentname', 'department', 'qualification', 'dateofjoining', 'joiningdate', 'phonenumber', 'phone', 'dateofbirth', 'dob', 'gender', 'specialization', 'experience', 'experienceyears', 'hodemployeeid', 'deanemployeeid'];
      const metadata: any = {};
      Object.keys(record).forEach(originalKey => {
        const normalizedKey = originalKey.toLowerCase().replace(/[\s_]/g, '');
        if (!knownKeys.includes(normalizedKey)) {
          metadata[originalKey] = record[originalKey];
        }
      });
      
      // Upsert Faculty 
      await prisma.faculty.upsert({
        where: { employeeId: String(employeeId) },
        update: {
          fullName,
          email,
          designation,
          qualification: row.qualification || record.qualification || '',
          phoneNumber: row.phonenumber || row.phone || record.phone || null,
          dateOfBirth: (row.dateofbirth || row.dob) ? new Date(row.dateofbirth || row.dob) : null,
          gender: row.gender || null,
          specialization: row.specialization || null,
          experienceYears: (row.experience || row.experienceyears) ? parseFloat(row.experience || row.experienceyears) : null,
          departmentId: department.id,
          metadata
        } as any,
        create: {
          employeeId: String(employeeId),
          fullName,
          email,
          designation,
          qualification: row.qualification || record.qualification || '',
          phoneNumber: row.phonenumber || row.phone || record.phone || null,
          dateOfBirth: (row.dateofbirth || row.dob) ? new Date(row.dateofbirth || row.dob) : null,
          gender: row.gender || null,
          specialization: row.specialization || null,
          experienceYears: (row.experience || row.experienceyears) ? parseFloat(row.experience || row.experienceyears) : null,
          dateOfJoining: (row.dateofjoining || row.joiningdate) ? new Date(row.dateofjoining || row.joiningdate) : new Date(),
          departmentId: department.id,
          metadata
        } as any
      });
      
      recordsCount++;
    }
    
    // Process HOD and Dean links after all faculty are in place
    for (const record of records) {
      const row: any = {};
      Object.keys(record).forEach(key => row[key.toLowerCase().replace(/[\s_]/g, '')] = record[key]);
      
      const employeeId = row.employeeid || row.id || record.employee_id;
      const hodId = row.hodemployeeid || record.hod_employee_id;
      const deanId = row.deanemployeeid || record.dean_employee_id;

      if (hodId) {
        const [faculty, hod] = await Promise.all([
          prisma.faculty.findUnique({ where: { employeeId: String(employeeId) } }),
          prisma.faculty.findUnique({ where: { employeeId: String(hodId) } })
        ]);
        if (faculty && hod) {
          await prisma.department.update({
            where: { id: faculty.departmentId },
            data: { hodFacultyId: hod.id }
          });
        }
      }

      if (deanId) {
        const faculty = await prisma.faculty.findUnique({ 
          where: { employeeId: String(employeeId) },
          include: { department: { include: { school: true } } }
        });
        const dean = await prisma.faculty.findUnique({ where: { employeeId: String(deanId) } });
        if (faculty && dean && faculty.department.school) {
          await prisma.school.update({
            where: { id: faculty.department.school.id },
            data: { deanFacultyId: dean.id }
          });
        }
      }
    }
    
    fs.unlinkSync(req.file.path);
    res.json({ 
      message: `Import completed: ${recordsCount} updated/added, ${skippedCount} skipped.`,
      errors: errors.length > 0 ? errors : undefined
    });
  } catch (error: any) {
    console.error("Import CSV Error:", error);
    res.status(500).json({ error: error.message });
  }
});

// POST /api/admin/cycles
router.post('/cycles', async (req: any, res) => {
  try {
    const { academicYear, startDate, selfDeadline, hodDeadline, deanDeadline } = req.body;
    const cycle = await prisma.appraisalCycle.create({
      data: {
        academicYear,
        startDate: new Date(startDate),
        selfDeadline: new Date(selfDeadline),
        hodDeadline: new Date(hodDeadline),
        deanDeadline: new Date(deanDeadline),
        status: 'OPEN'
      }
    });
    res.json({ cycle });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/admin/kpi-master
router.get('/kpi-master', async (req: any, res) => {
  try {
    const kpis = await prisma.kpiMaster.findMany();
    res.json({ kpis });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// PUT /api/admin/kpi-master/:kpiCode
router.put('/kpi-master/:kpiCode', async (req: any, res) => {
  const { kpiCode } = req.params;
  const { maxMarks, formulaConfig } = req.body;
  try {
    const kpi = await prisma.kpiMaster.update({
      where: { kpiCode },
      data: { maxMarks, formulaConfig }
    });
    res.json({ kpi });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/admin/analytics
router.get('/analytics', async (req: any, res) => {
  try {
    const { year, departmentId } = req.query;

    const whereClause: any = {};
    if (year) whereClause.cycle = { academicYear: year };
    if (departmentId) whereClause.faculty = { departmentId };

    // 1. Metric: Total Faculty count
    const totalFaculty = await prisma.faculty.count({
      where: departmentId ? { departmentId } : {}
    });

    // 2. Metric: Avg Score 
    const scoreAgg = await prisma.appraisal.aggregate({
      where: { ...whereClause, status: { in: ['APPROVED', 'LOCKED'] } },
      _avg: { grandTotal: true },
      _count: { id: true }
    });

    // 3. Chart: Dept Performance (Bar)
    const depts = await prisma.department.findMany({
      include: {
        faculty: {
          include: {
            appraisals: {
              where: year ? { cycle: { academicYear: year } } : {}
            }
          }
        }
      }
    });

    const deptStats = depts.map(d => {
      const scores = d.faculty.flatMap(f => f.appraisals.map(a => a.grandTotal));
      const avg = scores.length > 0 ? scores.reduce((a, b) => a + b, 0) / scores.length : 0;
      return { name: d.name, avgScore: Math.round(avg * 10) / 10 };
    });

    // 4. Chart: Status distribution (Pie)
    const statusCounts = await prisma.appraisal.groupBy({
      by: ['status'],
      where: whereClause,
      _count: { id: true }
    });

    // 5. Chart: Yearly Trend (Line) - Mocked growth for demo if only 1 year exists
    const cycles = await prisma.appraisalCycle.findMany({ orderBy: { academicYear: 'asc' } });
    const trendData = await Promise.all(cycles.map(async (c) => {
      const avg = await prisma.appraisal.aggregate({
        where: { cycleId: c.id, status: { in: ['APPROVED', 'LOCKED'] } },
        _avg: { grandTotal: true }
      });
      return { year: c.academicYear, score: Math.round((avg._avg?.grandTotal || 0) * 10) / 10 };
    }));

    // 6. Recent Appraisals for administrative oversight
    const recentAppraisals = await prisma.appraisal.findMany({
      take: 10,
      orderBy: { updatedAt: 'desc' },
      include: {
        faculty: {
          include: { department: true }
        }
      }
    });

    res.json({
      metrics: {
        totalFaculty,
        avgScore: Math.round((scoreAgg._avg?.grandTotal || 0) * 10) / 10,
        completedAppraisals: scoreAgg._count?.id || 0,
        researchOutput: 145 // Mocked for now based on implementation plan choice c
      },
      deptStats,
      statusStats: statusCounts.map(s => ({ status: s.status, count: s._count.id })),
      trendData,
      recentAppraisals
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// POST /api/admin/appraisal/:appraisalId/reset
router.post('/appraisal/:appraisalId/reset', async (req: any, res) => {
  const { appraisalId } = req.params;
  try {
    const appraisal = await prisma.appraisal.update({
      where: { id: appraisalId },
      data: { 
        status: 'DRAFT',
        // Invalidate AI report as it needs regeneration after re-submission
        aiReportText: null,
        aiGeneratedAt: null
      }
    });
    res.json({ message: 'Appraisal reset to DRAFT status', appraisal });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
