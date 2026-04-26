
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function checkSchools() {
  const johnDean = await prisma.faculty.findFirst({
    where: { fullName: { contains: 'John Dean' } },
    include: { deanSchools: true }
  });
  console.log('John Dean Schools:', johnDean?.deanSchools.map(s => s.name));

  const fatima = await prisma.faculty.findFirst({
    where: { fullName: { contains: 'Fatima Gaikwad' } },
    include: { department: { include: { school: true } } }
  });
  console.log('Fatima School:', fatima?.department.school.name);

  const kavita = await prisma.faculty.findFirst({
    where: { fullName: { contains: 'Kavita Patil' } },
    include: { department: { include: { school: true } } }
  });
  console.log('Kavita School:', kavita?.department.school.name);
  
  const alex = await prisma.faculty.findFirst({
    where: { fullName: { contains: 'Alex Faculty' } },
    include: { department: { include: { school: true } } }
  });
  console.log('Alex School:', alex?.department.school.name);
}

checkSchools()
  .catch(e => console.error(e))
  .finally(() => prisma.$disconnect());
