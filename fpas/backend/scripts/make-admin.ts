import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const username = process.argv[2];
  const fullName = process.argv[3] || 'System Administrator';
  const email = process.argv[4] || `${username}@system.local`;

  if (!username) {
    console.error('Please provide a username: npx ts-node scripts/make-admin.ts <username> [fullName] [email]');
    process.exit(1);
  }

  try {
    const admin = await prisma.systemAdmin.upsert({
      where: { username },
      update: {
        fullName,
        email
      },
      create: {
        username,
        fullName,
        email
      }
    });
    console.log(`Successfully created/updated System Admin: ${admin.fullName} (Username: ${admin.username})`);
    console.log(`Login Credentials:`);
    console.log(`  ID/Username: ${admin.username}`);
    console.log(`  Password:    ${admin.username} (Demo logic: password = username)`);
  } catch (error: any) {
    console.error(`Error: Could not create admin. ${error.message}`);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main();
