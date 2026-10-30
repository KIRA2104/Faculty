
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function testAuditReports() {
  try {
    const employeeId = process.argv[2]?.trim();
    if (!employeeId) throw new Error('Usage: npx ts-node test_query.ts <dean-employee-id>');
    const dean = await prisma.faculty.findUnique({
      where: { employeeId },
      include: { deanSchools: true }
    });
    if (!dean || dean.deanSchools.length === 0) throw new Error('Selected account is not assigned as a Dean.');
    const departmentIds = (await prisma.department.findMany({
      where: { schoolId: { in: dean.deanSchools.map((school) => school.id) } },
      select: { id: true }
    })).map((department) => department.id);
    const count = await prisma.appraisal.count({
      where: {
        status: { in: ['SUBMITTED', 'HOD_REVIEW', 'DEAN_REVIEW', 'LOCKED'] },
        faculty: { departmentId: { in: departmentIds } }
      }
    });

    console.log('Scoped audit-report count:', count);
  } catch (error: any) {
    console.error('FAILED with error:', error);
  }
}

testAuditReports()
  .catch(e => console.error(e))
  .finally(() => prisma.$disconnect());
