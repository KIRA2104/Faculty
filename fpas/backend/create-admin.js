const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  try {
    const admin = await prisma.systemAdmin.create({
      data: {
        username: 'admin',
        fullName: 'System Administrator',
        email: 'admin@university.ac.in',
      }
    });
    console.log('Created SystemAdmin:', admin);
  } catch (err) {
    if (err.code === 'P2002') {
      console.log('Admin already exists.');
    } else {
      console.error('Error:', err.message);
      process.exit(1);
    }
  } finally {
    await prisma.$disconnect();
  }
}
main();
