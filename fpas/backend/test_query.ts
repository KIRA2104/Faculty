
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function testAuditReports() {
  try {
    // Simulate John Dean
    const user = await prisma.faculty.findFirst({
      where: { fullName: { contains: 'John Dean' } }
    });

    if (!user) {
       console.log('User not found');
       return;
    }

    const isAdmin = false; // John Dean is a Dean
    let whereClause: any = { 
      status: isAdmin ? { not: 'DRAFT' } : { in: ['SUBMITTED', 'HOD_REVIEW', 'DEAN_REVIEW', 'LOCKED'] }
    };

    if (!isAdmin) {
      const dean = await prisma.faculty.findUnique({
        where: { id: user.id },
        include: { deanSchools: true }
      });

      if (!dean || dean.deanSchools.length === 0) {
        console.log('Not a Dean');
        return;
      }

      const schoolIds = dean.deanSchools.map(s => s.id);
      const departments = await prisma.department.findMany({
        where: { schoolId: { in: schoolIds } }
      });
      const deptIds = departments.map(d => d.id);

      whereClause.faculty = {
        departmentId: { in: deptIds }
      };
    }

    console.log('Where Clause:', JSON.stringify(whereClause, null, 2));

    const appraisals = await prisma.appraisal.findMany({
      where: whereClause,
      include: {
        faculty: { include: { department: true } },
        cycle: true,
        kpiScores: true
      },
      orderBy: { updatedAt: 'desc' }
    });

    console.log('Success! Found appraisals:', appraisals.length);
  } catch (error: any) {
    console.error('FAILED with error:', error);
  }
}

testAuditReports()
  .catch(e => console.error(e))
  .finally(() => prisma.$disconnect());
