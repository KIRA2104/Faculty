import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  console.log('Clearing old test data...');
  // Optional cleanup if cascade is properly set, avoiding unique constraint errors
  await prisma.appraisal.deleteMany();
  await prisma.department.updateMany({ data: { hodFacultyId: null } });
  await prisma.school.updateMany({ data: { deanFacultyId: null } });
  await prisma.faculty.deleteMany();
  await prisma.department.deleteMany();
  await prisma.school.deleteMany();

  console.log('Seeding new complex topology for E2E testing...');

  // 1. Create a School
  const school = await prisma.school.create({
    data: { name: 'School of Engineering & Computing' }
  });

  // 2. Create 3 Departments FIRST since faculty must belong to one
  const deptA = await prisma.department.create({ data: { name: 'Computer Science', schoolId: school.id } });
  const deptB = await prisma.department.create({ data: { name: 'Information Tech', schoolId: school.id } });
  const deptC = await prisma.department.create({ data: { name: 'Software Engineering', schoolId: school.id } });

  const depts = [deptA, deptB, deptC];

  // 3. Create the Dean 
  const dean = await prisma.faculty.create({
    data: {
      employeeId: 'DEAN001',
      fullName: 'Dr. Alan Turing (Dean)',
      email: 'alan.turing@mit.edu',
      designation: 'Professor',
      qualification: 'PhD',
      dateOfJoining: new Date(),
      departmentId: deptA.id
    }
  });

  // Attach Dean to School
  await prisma.school.update({
    where: { id: school.id },
    data: { deanFacultyId: dean.id }
  });

  // 4. Create 3 HoDs (One for each dept)
  const hods = [];
  for (let i = 0; i < 3; i++) {
    const hod = await prisma.faculty.create({
      data: {
        employeeId: `HOD00${i + 1}`,
        fullName: `Dr. Head ${i + 1} (HoD)`,
        email: `hod${i + 1}@mit.edu`,
        designation: 'Professor',
        qualification: 'PhD',
        dateOfJoining: new Date(),
        departmentId: depts[i].id
      }
    });

    await prisma.department.update({
      where: { id: depts[i].id },
      data: { hodFacultyId: hod.id }
    });
    hods.push(hod);
  }

  // 5. Create 6 Faculty (2 Assistant, 2 Associate, 2 Professor)
  const facultyConfigs = [
    { id: 'FAC001', name: 'Asst Prof Alice', desig: 'AssistantProfessor' },
    { id: 'FAC002', name: 'Asst Prof Bob', desig: 'AssistantProfessor' },
    { id: 'FAC003', name: 'Assoc Prof Charlie', desig: 'AssociateProfessor' },
    { id: 'FAC004', name: 'Assoc Prof Diana', desig: 'AssociateProfessor' },
    { id: 'FAC005', name: 'Prof Edward', desig: 'Professor' },
    { id: 'FAC006', name: 'Prof Fiona', desig: 'Professor' }
  ];

  // Assign 2 faculty to each department "at random" -> Shuffle and pop 2 per dept
  // Simple shuffle
  const shuffled = [...facultyConfigs].sort(() => 0.5 - Math.random());

  for (let i = 0; i < depts.length; i++) {
    const assigned = shuffled.splice(0, 2);
    for (const f of assigned) {
      await prisma.faculty.create({
        data: {
          employeeId: f.id,
          fullName: f.name,
          email: `${f.id.toLowerCase()}@mit.edu`,
          designation: f.desig as 'AssistantProfessor' | 'AssociateProfessor' | 'Professor',
          qualification: 'Masters/PhD',
          dateOfJoining: new Date(),
          departmentId: depts[i].id
        }
      });
    }
  }


  await prisma.faculty.update({
    where: { id: dean.id },
    data: { departmentId: deptA.id }
  });

  console.log('Topology successfully built!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
