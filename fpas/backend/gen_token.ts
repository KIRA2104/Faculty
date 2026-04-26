
import { PrismaClient } from '@prisma/client';
import jwt from 'jsonwebtoken';
const prisma = new PrismaClient();

async function generateToken() {
  const user = await prisma.faculty.findFirst({
    where: { fullName: { contains: 'John Dean' } }
  });
  if (!user) return;
  
  const payload = {
    id: user.id,
    employeeId: user.employeeId,
    fullName: user.fullName,
    email: user.email,
    role: 'DEAN'
  };
  const token = jwt.sign(payload, process.env.JWT_SECRET || 'secret', { expiresIn: '1h' });
  console.log(token);
}

generateToken()
  .catch(e => console.error(e))
  .finally(() => prisma.$disconnect());
