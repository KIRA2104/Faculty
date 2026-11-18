import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { randomInt } from 'crypto';
import { existsSync, readFileSync, writeFileSync } from 'fs';
import { join } from 'path';
import prisma from '../src/lib/prisma';

const employeeIds = [
  'HOD001', 'HOD002', 'HOD003', 'HOD004', 'HOD005', 'HOD006', 'HOD007', 'HOD008',
  'FAC002', 'FAC003', 'FAC004', 'FAC005', 'DEAN001'
];
const restorePath = join(__dirname, '../../.temporary-passwords-restore.json');
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%';

function makePassword() {
  const chars = Array.from({ length: 18 }, () => alphabet[randomInt(alphabet.length)]);
  chars[0] = 'ABCDEFGHJKLMNPQRSTUVWXYZ'[randomInt(24)];
  chars[1] = 'abcdefghijkmnopqrstuvwxyz'[randomInt(25)];
  chars[2] = '23456789'[randomInt(8)];
  chars[3] = '!@#$%'[randomInt(5)];
  for (let i = chars.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}

async function apply() {
  if (existsSync(restorePath)) throw new Error('A temporary-password restore record already exists. Restore it before applying another set.');

  const users = await prisma.faculty.findMany({
    where: { employeeId: { in: employeeIds }, isActive: true },
    select: {
      employeeId: true, fullName: true, passwordHash: true,
      passwordResetToken: true, passwordResetExpiresAt: true,
      hodDepartments: { select: { id: true } }, deanSchools: { select: { id: true } }
    }
  });
  const found = new Set(users.map(user => user.employeeId));
  const missing = employeeIds.filter(id => !found.has(id));
  if (missing.length) throw new Error(`These active accounts were not found: ${missing.join(', ')}`);

  for (const user of users) {
    const isHod = user.hodDepartments.length > 0;
    const isDean = user.deanSchools.length > 0;
    if (user.employeeId.startsWith('HOD') && !isHod) throw new Error(`${user.employeeId} is not currently assigned as an HOD.`);
    if (user.employeeId === 'DEAN001' && !isDean) throw new Error('DEAN001 is not currently assigned as a dean.');
    if (user.employeeId.startsWith('FAC') && (isHod || isDean)) throw new Error(`${user.employeeId} is a role account and cannot be treated as a regular faculty account.`);
  }

  const credentials: Array<{ employeeId: string; fullName: string; password: string; newHash: string }> = [];
  for (const user of users) {
    const password = makePassword();
    credentials.push({ employeeId: user.employeeId, fullName: user.fullName, password, newHash: await bcrypt.hash(password, 12) });
  }

  const record = users.map(user => {
    const credential = credentials.find(item => item.employeeId === user.employeeId)!;
    return {
      employeeId: user.employeeId,
      previousHash: user.passwordHash,
      temporaryHash: credential.newHash,
      previousResetToken: user.passwordResetToken,
      previousResetExpiresAt: user.passwordResetExpiresAt?.toISOString() ?? null
    };
  });

  await prisma.$transaction(users.map(user => {
    const credential = credentials.find(item => item.employeeId === user.employeeId)!;
    return prisma.faculty.update({
      where: { employeeId: user.employeeId },
      data: { passwordHash: credential.newHash, tokenVersion: { increment: 1 }, passwordResetToken: null, passwordResetExpiresAt: null }
    });
  }));

  try {
    writeFileSync(restorePath, JSON.stringify(record, null, 2), { mode: 0o600, flag: 'wx' });
  } catch (error) {
    await prisma.$transaction(users.map(user => {
      const old = record.find(item => item.employeeId === user.employeeId)!;
      return prisma.faculty.update({
        where: { employeeId: user.employeeId },
      data: { passwordHash: old.previousHash, tokenVersion: { increment: 1 }, passwordResetToken: old.previousResetToken, passwordResetExpiresAt: old.previousResetExpiresAt ? new Date(old.previousResetExpiresAt) : null }
      });
    }));
    throw error;
  }

  for (const { employeeId, fullName, password } of credentials) console.log(`${employeeId}\t${fullName}\t${password}`);
  console.log(`Restore record saved outside version control at ${restorePath}`);
}

async function restore() {
  if (!existsSync(restorePath)) throw new Error(`No restore record found at ${restorePath}`);
  const record = JSON.parse(readFileSync(restorePath, 'utf8')) as Array<{
    employeeId: string; previousHash: string | null; temporaryHash: string;
    previousResetToken: string | null; previousResetExpiresAt: string | null;
  }>;
  let restored = 0;
  let skipped = 0;
  for (const entry of record) {
    const result = await prisma.faculty.updateMany({
      where: { employeeId: entry.employeeId, passwordHash: entry.temporaryHash },
      data: {
        passwordHash: entry.previousHash,
        tokenVersion: { increment: 1 },
        passwordResetToken: entry.previousResetToken,
        passwordResetExpiresAt: entry.previousResetExpiresAt ? new Date(entry.previousResetExpiresAt) : null
      }
    });
    if (result.count) restored++;
    else skipped++;
  }
  console.log(`Restored ${restored} account(s); skipped ${skipped} account(s) whose password has changed since temporary setup.`);
  console.log(`Restore record retained at ${restorePath}; remove it after confirming the result.`);
}

async function main() {
  const action = process.argv[2];
  if (action === 'apply') await apply();
  else if (action === 'restore') await restore();
  else throw new Error('Usage: npx ts-node prisma/temporary-passwords.ts <apply|restore>');
}

main().catch(error => {
  console.error(error.message || error);
  process.exitCode = 1;
}).finally(async () => {
  await prisma.$disconnect();
});
