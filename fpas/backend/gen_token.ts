
import { PrismaClient } from '@prisma/client';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
dotenv.config();
const prisma = new PrismaClient();

async function generateToken() {
  if (process.env.NODE_ENV !== 'development') throw new Error('This helper is restricted to NODE_ENV=development.');
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) throw new Error('Set a JWT_SECRET of at least 32 characters.');
  const employeeId = process.argv[2]?.trim();
  if (!employeeId) throw new Error('Usage: NODE_ENV=development npx ts-node gen_token.ts <dean-employee-id>');
  const user = await prisma.faculty.findUnique({ where: { employeeId } });
  if (!user) throw new Error('Faculty account not found.');
  const deanAssignment = await prisma.school.findFirst({ where: { deanFacultyId: user.id }, select: { id: true } });
  if (!deanAssignment) throw new Error('Selected account is not assigned as a Dean.');
  
  const payload = {
    id: user.id,
    employeeId: user.employeeId,
    fullName: user.fullName,
    email: user.email,
    role: 'DEAN'
  };
  const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '1h' });
  console.log(token);
}

generateToken()
  .catch(e => console.error(e))
  .finally(() => prisma.$disconnect());
