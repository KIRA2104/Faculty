import dotenv from 'dotenv';
import { spawnSync } from 'child_process';
import path from 'path';
import { Prisma } from '@prisma/client';
import prisma from '../src/lib/prisma';

dotenv.config();
dotenv.config({ path: '.env.neon-storage' });
if (!process.env.DIRECT_URL && process.env.DATABASE_URL_UNPOOLED) {
  process.env.DIRECT_URL = process.env.DATABASE_URL_UNPOOLED;
}

const baselineMigration = '20260422122921_add_notification_model';
const requiredTables = [
  'Faculty', 'School', 'Department', 'AppraisalCycle', 'Appraisal', 'KpiScore',
  'EvidenceFile', 'KpiMaster', 'DesignationWeight', 'SystemAdmin', 'Notification'
];
const requiredColumns: Record<string, string[]> = {
  Faculty: ['id', 'employeeId', 'departmentId'],
  Department: ['id', 'schoolId'],
  AppraisalCycle: ['id', 'academicYear'],
  Appraisal: ['id', 'facultyId', 'cycleId'],
  KpiScore: ['id', 'appraisalId', 'kpiCode'],
  EvidenceFile: ['id', 'kpiScoreId', 'filePath'],
  KpiMaster: ['kpiCode', 'formulaConfig'],
  DesignationWeight: ['designation', 's1Max'],
  SystemAdmin: ['id', 'username'],
  Notification: ['id', 'userId']
};

function runPrisma(args: string[]) {
  const cli = path.resolve(process.cwd(), 'node_modules/prisma/build/index.js');
  const result = spawnSync(process.execPath, [cli, ...args], { stdio: 'inherit', env: process.env });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`Prisma ${args.join(' ')} failed with exit code ${result.status}.`);
}

async function deployMigrations() {
  const [state] = await prisma.$queryRaw<Array<{ facultyExists: boolean; migrationTableExists: boolean }>>`
    SELECT
      to_regclass('public."Faculty"') IS NOT NULL AS "facultyExists",
      to_regclass('public."_prisma_migrations"') IS NOT NULL AS "migrationTableExists"
  `;

  if (state.facultyExists && !state.migrationTableExists) {
    const tables = await prisma.$queryRaw<Array<{ table_name: string }>>`
      SELECT table_name FROM information_schema.tables
      WHERE table_schema = 'public' AND table_name IN (${Prisma.join(requiredTables)})
    `;
    const presentTables = new Set(tables.map(({ table_name }) => table_name));
    const missingTables = requiredTables.filter((table) => !presentTables.has(table));
    const columns = await prisma.$queryRaw<Array<{ table_name: string; column_name: string }>>`
      SELECT table_name, column_name FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name IN (${Prisma.join(Object.keys(requiredColumns))})
    `;
    const presentColumns = new Set(columns.map(({ table_name, column_name }) => `${table_name}.${column_name}`));
    const missingColumns = Object.entries(requiredColumns).flatMap(([table, names]) =>
      names.filter((name) => !presentColumns.has(`${table}.${name}`)).map((name) => `${table}.${name}`)
    );
    if (missingTables.length || missingColumns.length) {
      throw new Error(`Existing database does not match the expected baseline. Missing tables: ${missingTables.join(', ') || 'none'}; missing columns: ${missingColumns.join(', ') || 'none'}.`);
    }

    console.log('Existing FPAS schema found without migration history; marking only the initial schema migration as applied.');
    runPrisma(['migrate', 'resolve', '--applied', baselineMigration]);
  }

  runPrisma(['migrate', 'deploy']);
}

deployMigrations()
  .catch((error) => {
    console.error('Database migration deployment failed:', error instanceof Error ? error.message : 'unknown error');
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
