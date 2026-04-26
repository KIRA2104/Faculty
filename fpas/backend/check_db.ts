
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function checkAppraisals() {
  const counts = await prisma.appraisal.groupBy({
    by: ['status'],
    _count: { id: true }
  });
  console.log('Appraisal Status Counts:', counts);

  const samples = await prisma.appraisal.findMany({
    take: 5,
    include: { faculty: { include: { department: true } } }
  });
  console.log('Sample Appraisals:', JSON.stringify(samples, null, 2));

  const schools = await prisma.school.findMany({
    include: { departments: true }
  });
  console.log('Schools and Departments:', JSON.stringify(schools, null, 2));
}

checkAppraisals()
  .catch(e => console.error(e))
  .finally(() => prisma.$disconnect());
