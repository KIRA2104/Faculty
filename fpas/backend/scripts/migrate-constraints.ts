import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('--- Starting Appraisal Constraint Migration ---');

  // 1. Find or Create an Active Cycle
  let activeCycle = await prisma.appraisalCycle.findFirst({
    where: { status: 'OPEN' }
  });

  if (!activeCycle) {
    console.log('No active cycle found. Creating default 2024-25 cycle...');
    const now = new Date();
    const nextMonth = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    
    activeCycle = await prisma.appraisalCycle.create({
      data: {
        academicYear: '2024-25',
        startDate: now,
        selfDeadline: nextMonth,
        hodDeadline: nextMonth,
        deanDeadline: nextMonth,
        status: 'OPEN'
      }
    });
    console.log(`Created Cycle ID: ${activeCycle.id}`);
  } else {
    console.log(`Using existing active cycle: ${activeCycle.academicYear} (ID: ${activeCycle.id})`);
  }

  // 2. Assign all Cycle-less appraisals to this cycle
  const orphanAppraisals = await prisma.appraisal.findMany({
    where: { cycleId: null as any }
  });

  if (orphanAppraisals.length > 0) {
    console.log(`Found ${orphanAppraisals.length} orphan appraisals. Moving to cycle ${activeCycle.academicYear}...`);
    
    const result = await prisma.appraisal.updateMany({
      where: { cycleId: null as any },
      data: { cycleId: activeCycle.id }
    });
    
    console.log(`Successfully updated ${result.count} appraisals.`);
  } else {
    console.log('No orphan appraisals found.');
  }

  console.log('--- Migration Script Completed Successfully ---');
}

main()
  .catch((e) => {
    console.error('Migration Failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
