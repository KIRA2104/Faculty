import dotenv from 'dotenv';
import fs from 'fs/promises';
import { PrismaClient } from '@prisma/client';
import { deleteEvidence, makeEvidenceObjectKey, saveEvidence } from '../src/services/evidenceStorage';

dotenv.config();
dotenv.config({ path: '.env.neon-storage' });
const prisma = new PrismaClient();

async function migrateEvidence() {
  const records = await prisma.evidenceFile.findMany({
    where: { NOT: { filePath: { startsWith: 's3://' } } },
    include: { kpiScore: { include: { appraisal: { select: { facultyId: true } } } } }
  });
  let migrated = 0;
  let failed = 0;

  for (const record of records) {
    let newPath: string | undefined;
    try {
      const contents = await fs.readFile(record.filePath);
      const key = makeEvidenceObjectKey(record.kpiScore.appraisal.facultyId, record.fileName);
      newPath = await saveEvidence(key, contents, record.fileType);
      if (!newPath.startsWith('s3://')) throw new Error('Object storage credentials are missing.');
      await prisma.evidenceFile.update({ where: { id: record.id }, data: { filePath: newPath } });
      migrated++;
    } catch (error) {
      if (newPath) await deleteEvidence(newPath).catch(() => undefined);
      failed++;
      console.error(`Could not migrate evidence record ${record.id}:`, error instanceof Error ? error.message : 'unknown error');
    }
  }

  console.log(`Evidence migration finished: ${migrated} migrated, ${failed} failed, ${records.length} total.`);
  if (failed > 0) process.exitCode = 1;
}

migrateEvidence()
  .catch((error) => {
    console.error('Evidence migration could not run:', error instanceof Error ? error.message : 'unknown error');
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
