import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function cleanOldS5() {
  console.log('Cleaning old Section 5 KPIs...');
  // Delete scores first to avoid FK errors
  await prisma.kpiScore.deleteMany({
    where: {
      kpiCode: { in: ['5.2', '5.3', '5.4', '5.5'] }
    }
  });
  // Delete master records
  await prisma.kpiMaster.deleteMany({
    where: {
      kpiCode: { in: ['5.2', '5.3', '5.4', '5.5'] }
    }
  });
  console.log('Clean complete.');
}

cleanOldS5().catch(console.error);
