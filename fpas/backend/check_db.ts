
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function checkAppraisals() {
  const counts = await prisma.appraisal.groupBy({
    by: ['status'],
    _count: { id: true }
  });
  console.log('Appraisal Status Counts:', counts);

  const [facultyCount, schoolCount, departmentCount] = await Promise.all([
    prisma.faculty.count(),
    prisma.school.count(),
    prisma.department.count()
  ]);
  console.log('Registry counts:', { facultyCount, schoolCount, departmentCount });
}

checkAppraisals()
  .catch(e => console.error(e))
  .finally(() => prisma.$disconnect());
