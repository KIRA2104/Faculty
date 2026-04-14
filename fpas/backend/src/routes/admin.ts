import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticate } from '../middleware/auth';
import multer from 'multer';
import fs from 'fs';

const router = Router();
const prisma = new PrismaClient();
const upload = multer({ dest: 'uploads/csv/' });

// Basic CSV parsing utility for admin processing
function parseCSV(filePath: string): any[] {
  const content = fs.readFileSync(filePath, 'utf-8');
  const lines = content.split('\n').filter(l => l.trim() !== '');
  if (lines.length < 2) return [];
  
  const headers = lines[0].split(',').map(h => h.trim());
  const results = [];
  
  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split(',').map(v => v.trim());
    const obj: any = {};
    headers.forEach((h, index) => {
      obj[h] = values[index];
    });
    results.push(obj);
  }
  return results;
}

// POST /api/admin/faculty/import-csv
router.post('/faculty/import-csv', upload.single('file'), async (req: any, res) => {
  if (!req.file) return res.status(400).json({ error: 'CSV file required' });
  
  let recordsCount = 0;
  
  try {
    const records = parseCSV(req.file.path);
    
    // Process each faculty
    for (const record of records) {
      if (!record.employee_id) continue;
      
      // Auto create school
      let school = await prisma.school.findFirst({ where: { name: record.school_name }});
      if (!school && record.school_name) {
        school = await prisma.school.create({ data: { name: record.school_name } });
      }

      // Auto create department
      let department = await prisma.department.findFirst({ where: { name: record.department_name }});
      if (!department && record.department_name && school) {
        department = await prisma.department.create({ 
          data: { name: record.department_name, schoolId: school.id } 
        });
      }

      if (!department) continue;
      
      // Parse dates
      let dateOfJoining = new Date();
      if (record.date_of_joining) {
        dateOfJoining = new Date(record.date_of_joining);
      }
      
      // Upsert Faculty (Using employee_id as default primary login structure mapping)
      const faculty = await prisma.faculty.upsert({
        where: { employeeId: record.employee_id },
        update: {
          fullName: record.full_name,
          email: record.email,
          designation: record.designation === 'Associate Professor' ? 'AssociateProfessor' 
                       : (record.designation === 'Assistant Professor' ? 'AssistantProfessor' : 'Professor'),
          qualification: record.qualification || '',
          departmentId: department.id
        },
        create: {
          employeeId: record.employee_id,
          fullName: record.full_name,
          email: record.email,
          designation: record.designation === 'Associate Professor' ? 'AssociateProfessor' 
                       : (record.designation === 'Assistant Professor' ? 'AssistantProfessor' : 'Professor'),
          qualification: record.qualification || '',
          dateOfJoining,
          departmentId: department.id
        }
      });
      
      recordsCount++;
    }
    
    // Re-sweep to process HoD and Dean Links
    for (const record of records) {
      if (!record.employee_id) continue;
      
      const self = await prisma.faculty.findUnique({ where: { employeeId: record.employee_id }});
      if (!self) continue;

      if (record.hod_employee_id) {
         const hod = await prisma.faculty.findUnique({ where: { employeeId: record.hod_employee_id }});
         if (hod) {
            await prisma.department.updateMany({
              where: { id: self.departmentId },
              data: { hodFacultyId: hod.id }
            });
         }
      }

      if (record.dean_employee_id) {
         const dean = await prisma.faculty.findUnique({ where: { employeeId: record.dean_employee_id }});
         const d = await prisma.department.findUnique({ where: { id: self.departmentId }, include: { school: true }});
         if (dean && d) {
            await prisma.school.update({
              where: { id: d.school.id },
              data: { deanFacultyId: dean.id }
            });
         }
      }
    }
    
    // Clean up file
    fs.unlinkSync(req.file.path);
    
    res.json({ message: `Successfully imported ${recordsCount} faculty records.` });
  } catch (error: any) {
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

    res.json({
      metrics: {
        totalFaculty,
        avgScore: Math.round((scoreAgg._avg?.grandTotal || 0) * 10) / 10,
        completedAppraisals: scoreAgg._count?.id || 0,
        researchOutput: 145 // Mocked for now based on implementation plan choice c
      },
      deptStats,
      statusStats: statusCounts.map(s => ({ status: s.status, count: s._count.id })),
      trendData
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
