
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function checkSchools() {
  const [schoolCount, departmentCount, assignedDeans, assignedHods] = await Promise.all([
    prisma.school.count(),
    prisma.department.count(),
    prisma.school.count({ where: { deanFacultyId: { not: null } } }),
    prisma.department.count({ where: { hodFacultyId: { not: null } } })
  ]);
  console.log('Hierarchy counts:', { schoolCount, departmentCount, assignedDeans, assignedHods });
}

checkSchools()
  .catch(e => console.error(e))
  .finally(() => prisma.$disconnect());
