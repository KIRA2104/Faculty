const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const fileId = 'bdf2b474-9c59-4573-b09c-90a47db647c1';
  const evidence = await prisma.evidenceFile.findUnique({
    where: { id: fileId },
    include: { kpiScore: { include: { appraisal: true } } }
  });
  console.log(JSON.stringify(evidence, null, 2));
}

main()
  .catch(e => console.error(e))
  .finally(async () => await prisma.$disconnect());
