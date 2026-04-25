import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const kpiMasterData = [
  // ── SECTION I: TEACHING, LEARNING & EVALUATION (Raw Max: 125) ──
  {
    kpiCode: "1.1", sectionNumber: 1, name: "Teaching Workload Completion", maxMarks: 15, formulaType: "SLAB",
    formulaConfig: {
      inputField: "completionPct",
      slabs: [
        { min: 100, max: 100, score: 15 },
        { min: 90,  max: 99,  score: 13 },
        { min: 80,  max: 89,  score: 11 },
        { min: 70,  max: 79,  score: 8  },
        { min: 0,   max: 69,  score: 5  }
      ]
    },
    proofRequirements: ["Timetable report", "Attendance register", "Workload allocation letter"]
  },
  {
    kpiCode: "1.2", sectionNumber: 1, name: "Innovative Teaching Methods", maxMarks: 15, formulaType: "COUNT_MULTIPLY",
    formulaConfig: { countField: "methodsCount", multiplier: 3, cap: 15 },
    proofRequirements: ["Lesson plans showing method", "Student work samples", "Peer observation report"]
  },
  {
    kpiCode: "1.3", sectionNumber: 1, name: "Extra Teaching / Remedial Classes", maxMarks: 10, formulaType: "COUNT_MULTIPLY",
    formulaConfig: { countField: "sessionsCount", multiplier: 2, cap: 10 },
    proofRequirements: ["Remedial class attendance", "HoD approval", "Slow learner list"]
  },
  {
    kpiCode: "1.4", sectionNumber: 1, name: "Examination Duties", maxMarks: 10, formulaType: "COMPOSITE_CAPPED",
    formulaConfig: {
      cap: 10,
      components: [
        { field: "papersSetting", weight: 3, max: 2 },
        { field: "evalDuties",    weight: 2, max: 2 },
        { field: "invigSlots",    weight: 1, max: 2 },
        { field: "qbSubmitted",   weight: 2, max: 1 }
      ]
    },
    proofRequirements: ["Exam duty memo", "Paper setting letter", "QB submission acknowledgement"]
  },
  {
    kpiCode: "1.5", sectionNumber: 1, name: "Student Pass Percentage", maxMarks: 10, formulaType: "SLAB",
    formulaConfig: {
      inputField: "avgPassPct",
      slabs: [
        { min: 90, max: 100, score: 10 },
        { min: 80, max: 89,  score: 8  },
        { min: 70, max: 79,  score: 6  },
        { min: 60, max: 69,  score: 4  },
        { min: 50, max: 59,  score: 2  },
        { min: 0,  max: 49,  score: 0  }
      ]
    },
    proofRequirements: ["Result sheet from CoE", "Course-wise pass % signed by HoD"]
  },
  {
    kpiCode: "1.6", sectionNumber: 1, name: "Student Feedback Score", maxMarks: 10, formulaType: "SLAB",
    formulaConfig: {
      inputField: "avgFeedback",
      slabs: [
        { min: 4.5, max: 5.0, score: 10 },
        { min: 4.0, max: 4.49, score: 8 },
        { min: 3.5, max: 3.99, score: 6 },
        { min: 3.0, max: 3.49, score: 4 },
        { min: 0,   max: 2.99, score: 2 }
      ]
    },
    proofRequirements: ["ERP feedback report (semester-wise)", "HoD verification"]
  },
  {
    kpiCode: "1.7", sectionNumber: 1, name: "Course Revision / New Courses", maxMarks: 10, formulaType: "COUNT_MULTIPLY",
    formulaConfig: { countField: "coursesCount", multiplier: 5, cap: 10 },
    proofRequirements: ["BoS minutes", "Academic Council resolution", "New/revised syllabus"]
  },
  {
    kpiCode: "1.8", sectionNumber: 1, name: "Stakeholder Feedback Collection", maxMarks: 10, formulaType: "COMPOSITE",
    formulaConfig: {
      components: [
        { field: "studentDone",   value: 5   },
        { field: "alumniDone",    value: 2.5 },
        { field: "industryDone",  value: 2.5 }
      ]
    },
    proofRequirements: ["Min 4 filled forms per type", "Analysis report", "Action taken report"]
  },
  {
    kpiCode: "1.9", sectionNumber: 1, name: "Course File & Lesson Plan Preparation", maxMarks: 25, formulaType: "SLAB",
    formulaConfig: {
      inputField: "completionPct",
      slabs: [
        { min: 100, max: 100, score: 25 },
        { min: 90,  max: 99,  score: 22 },
        { min: 80,  max: 89,  score: 18 },
        { min: 70,  max: 79,  score: 14 },
        { min: 60,  max: 69,  score: 10 },
        { min: 0,   max: 59,  score: 5  }
      ]
    },
    proofRequirements: ["Course file checklist signed by HoD", "Portal upload timestamp"]
  },
  {
    kpiCode: "1.10", sectionNumber: 1, name: "Mentor-Mentee Meetings", maxMarks: 10, formulaType: "COMPOSITE",
    formulaConfig: {
      components: [
        { field: "meetingsHeld",    value: 2.5 },
        { field: "docsMainained",   value: 2.5 },
        { field: "casesHandled",    value: 2.5 },
        { field: "impactEvidence",  value: 2.5 }
      ]
    },
    proofRequirements: ["Meeting register", "Mentee record file", "Referral letters", "Impact records"]
  },

  // ── SECTION II: RESEARCH, PUBLICATIONS & INNOVATION ──
  {
    kpiCode: "2.1", sectionNumber: 2, name: "Research Papers (Indexed Journals)", maxMarks: 50, formulaType: "WEIGHTED_SUM_CAPPED",
    formulaConfig: {
      cap: 50,
      items: "papers",
      weights: { "1st": 25, "2nd": 25, "3rd": 15, "4th": 15, "5th+": 10 }
    },
    proofRequirements: ["Paper first page", "Scopus/WoS proof", "DOI link", "UGC-CARE verification"]
  },
  {
    kpiCode: "2.2", sectionNumber: 2, name: "Books / Book Chapters / Conference Papers", maxMarks: 50, formulaType: "WEIGHTED_SUM_CAPPED",
    formulaConfig: {
      cap: 50,
      components: [
        { field: "books",          weight: 25 },
        { field: "bookChapters",   weight: 15 },
        { field: "editedVolumes",  weight: 15 },
        { field: "confPapers",     weight: 20 }
      ]
    },
    proofRequirements: ["ISBN page", "Publisher letter", "Conference proceedings", "Chapter proof"]
  },
  {
    kpiCode: "2.3", sectionNumber: 2, name: "Funded Research Projects", maxMarks: 50, formulaType: "MAX_CATEGORY",
    formulaConfig: {
      categories: [
        { field: "externalSanctioned", score: 50 },
        { field: "internalSanctioned", score: 25 },
        { field: "externalApplied",    score: 20 },
        { field: "internalApplied",    score: 10 }
      ],
      coPiMultiplier: 0.7
    },
    proofRequirements: ["Sanction letter", "Proposal acknowledgement", "Expenditure certificate"]
  },
  {
    kpiCode: "2.4", sectionNumber: 2, name: "Consultancy / Corporate Training", maxMarks: 50, formulaType: "THRESHOLD",
    formulaConfig: {
      inputField: "revenueInr",
      thresholds: [
        { min: 25000, score: 50 },
        { min: 1,     score: 25 },
        { min: 0,     score: 0  }
      ]
    },
    proofRequirements: ["Consultancy agreement", "Payment receipt", "CA-certified statement"]
  },
  {
    kpiCode: "2.5", sectionNumber: 2, name: "Student Research Outcomes", maxMarks: 50, formulaType: "WEIGHTED_SUM_CAPPED",
    formulaConfig: {
      cap: 50,
      items: "outcomes",
      weights: {
        "Student Patent Filed":           20,
        "Student Paper Published":        15,
        "Hackathon Win (State/National)": 20,
        "Copyright Registered":           5,
        "Seed Funding Received":          20
      }
    },
    proofRequirements: ["Patent receipt", "Student paper", "Hackathon certificate", "Copyright cert", "Funding letter"]
  },
  {
    kpiCode: "2.6", sectionNumber: 2, name: "Professional Development (FDP / MOOC / Certification)", maxMarks: 50, formulaType: "WEIGHTED_SUM_CAPPED",
    formulaConfig: {
      cap: 50,
      items: "programmes",
      weights: {
        "MOOC (≥4 weeks)":        25,
        "FDP (2 weeks)":          20,
        "FDP (1 week)":           10,
        "Global Certification":   20,
        "Refresher/Orientation":  25
      }
    },
    proofRequirements: ["MOOC certificate with dates", "FDP certificate", "Certification verification URL"]
  },
  {
    kpiCode: "2.7", sectionNumber: 2, name: "Invited Talks / Expert Lectures / Reviewer", maxMarks: 50, formulaType: "COUNT_MULTIPLY",
    formulaConfig: { countField: "activitiesCount", multiplier: 5, cap: 50 },
    proofRequirements: ["Invitation letter", "Event brochure", "Certificate", "Reviewer appointment email"]
  },
  {
    kpiCode: "2.8", sectionNumber: 2, name: "Conferences / Workshops Organised", maxMarks: 50, formulaType: "WEIGHTED_SUM_CAPPED",
    formulaConfig: {
      cap: 50,
      components: [
        { field: "intlEvents",      weight: 25 },
        { field: "nationalEvents",  weight: 20 },
        { field: "univEvents",      weight: 10 }
      ]
    },
    proofRequirements: ["Event proceedings", "Organising committee order", "Photos", "Participant list"]
  },
  {
    kpiCode: "2.9", sectionNumber: 2, name: "E-Content / Digital Initiatives", maxMarks: 50, formulaType: "WEIGHTED_SUM_CAPPED",
    formulaConfig: {
      cap: 50,
      components: [
        { field: "swayamCourses",    weight: 25 },
        { field: "automationTools",  weight: 20 },
        { field: "lmsModules",       weight: 10 }
      ]
    },
    proofRequirements: ["Course URL", "LMS screenshots", "YouTube analytics", "Deployment report"]
  },
  {
    kpiCode: "2.10", sectionNumber: 2, name: "Patents / IPR", maxMarks: 50, formulaType: "WEIGHTED_SUM_CAPPED",
    formulaConfig: {
      cap: 50,
      components: [
        { field: "patentsGranted",    weight: 25 },
        { field: "patentsPublished",  weight: 10 },
        { field: "patentsFiled",      weight: 10 },
        { field: "copyrights",        weight: 5  },
        { field: "designReg",         weight: 10 }
      ]
    },
    proofRequirements: ["Patent/copyright/design certificates from IPO"]
  },
  {
    kpiCode: "2.11", sectionNumber: 2, name: "Industry MoUs & Collaborations", maxMarks: 50, formulaType: "WEIGHTED_SUM_CAPPED",
    formulaConfig: {
      cap: 50,
      items: "mous",
      perItemComponents: [
        { field: "signed",          value: 15 },
        { field: "activityDone",    value: 10 }
      ]
    },
    proofRequirements: ["Signed MoU", "Activity report", "Exchange/internship records"]
  },

  // ── SECTION III: CO-CURRICULAR & DEVELOPMENT (Raw Max: 50) ──
  {
    kpiCode: "3.1", sectionNumber: 3, name: "Student Co-curricular Activities", maxMarks: 10, formulaType: "COUNT_MULTIPLY",
    formulaConfig: { countField: "activitiesCount", multiplier: 2, cap: 10 },
    proofRequirements: ["Office order", "Event report with photos", "Student list"]
  },
  {
    kpiCode: "3.2", sectionNumber: 3, name: "Extension & Social Outreach", maxMarks: 10, formulaType: "COUNT_MULTIPLY",
    formulaConfig: { countField: "activitiesCount", multiplier: 2, cap: 10 },
    proofRequirements: ["Activity report with photos", "Community feedback", "Camp report"]
  },
  {
    kpiCode: "3.3", sectionNumber: 3, name: "Sports & Cultural Events", maxMarks: 10, formulaType: "COUNT_MULTIPLY",
    formulaConfig: { countField: "activitiesCount", multiplier: 2, cap: 10 },
    proofRequirements: ["Event certificate", "Photos", "Award certificate"]
  },
  {
    kpiCode: "3.4", sectionNumber: 3, name: "Industry Interaction (Capacity Building)", maxMarks: 10, formulaType: "COUNT_MULTIPLY",
    formulaConfig: { countField: "activitiesCount", multiplier: 2, cap: 10 },
    proofRequirements: ["Guest lecture report", "Visit report", "Internship letters", "VAC certificate"]
  },
  {
    kpiCode: "3.5", sectionNumber: 3, name: "Academic / Administrative Responsibilities", maxMarks: 10, formulaType: "ROLE_BASED",
    formulaConfig: {
      roles: { "Head": 10, "Member": 7, "None": 0 }
    },
    proofRequirements: ["Office order", "Committee minutes", "Annual report"]
  },

  // ── SECTION IV: CONTRIBUTION TO UNIVERSITY & SOCIETY (Raw Max: 30) ──
  {
    kpiCode: "4.1", sectionNumber: 4, name: "Contribution to University", maxMarks: 8, formulaType: "COUNT_MULTIPLY",
    formulaConfig: { countField: "activitiesCount", multiplier: 4, cap: 8 },
    proofRequirements: ["Appointment letter", "Meeting minutes"]
  },
  {
    kpiCode: "4.2", sectionNumber: 4, name: "Contribution to Institute", maxMarks: 8, formulaType: "COUNT_MULTIPLY",
    formulaConfig: { countField: "activitiesCount", multiplier: 4, cap: 8 },
    proofRequirements: ["Department report", "Coordination documentation"]
  },
  {
    kpiCode: "4.3", sectionNumber: 4, name: "Contribution to Trust", maxMarks: 6, formulaType: "COUNT_MULTIPLY",
    formulaConfig: { countField: "initiativesCount", multiplier: 3, cap: 6 },
    proofRequirements: ["Trust communication", "Meeting minutes"]
  },
  {
    kpiCode: "4.4", sectionNumber: 4, name: "Contribution to Society", maxMarks: 8, formulaType: "COUNT_MULTIPLY",
    formulaConfig: { countField: "activitiesCount", multiplier: 4, cap: 8 },
    proofRequirements: ["Activity report with photos", "Beneficiary list"]
  },
  // ── SECTION V: PROFESSIONAL QUALITIES (Raw Max: 45) ──
  {
    kpiCode: "5.1", sectionNumber: 5, name: "Professional Attributes", maxMarks: 45, formulaType: "AVERAGE_AUDITOR",
    formulaConfig: {},
    proofRequirements: ["Auditor verified rating (9 Traits)"]
  },
];

const designationWeights = [
  { designation: "Professor",           s1Max: 100, s2Max: 70, s3Max: 40, s4Max: 30, s5Max: 60 },
  { designation: "AssociateProfessor",  s1Max: 110, s2Max: 60, s3Max: 45, s4Max: 30, s5Max: 55 },
  { designation: "AssistantProfessor",  s1Max: 125, s2Max: 50, s3Max: 50, s4Max: 30, s5Max: 45 }
];

async function main() {
  console.log('Seeding database...');

  for (const kpi of kpiMasterData) {
    await prisma.kpiMaster.upsert({
      where: { kpiCode: kpi.kpiCode },
      update: kpi,
      create: kpi,
    });
  }
  
  for (const weight of designationWeights) {
    await prisma.designationWeight.upsert({
      where: { designation: weight.designation },
      update: weight,
      create: weight,
    });
  }

  // 1. Create Appraisal Cycle
  const cycle = await prisma.appraisalCycle.upsert({
    where: { id: 'test-cycle-2023-24' },
    update: {},
    create: {
      id: 'test-cycle-2023-24',
      academicYear: '2023-24',
      startDate: new Date('2023-07-01'),
      selfDeadline: new Date('2024-05-31'),
      hodDeadline: new Date('2024-06-15'),
      deanDeadline: new Date('2024-06-30'),
      status: 'OPEN'
    }
  });

  // 2. Create School & Department structure
  const school = await prisma.school.upsert({
    where: { id: 'school-eng-001' },
    update: { name: 'School of Engineering' },
    create: {
      id: 'school-eng-001',
      name: 'School of Engineering',
    }
  });

  const department = await prisma.department.upsert({
    where: { id: 'dept-cse-001' },
    update: { name: 'Computer Science & Engineering' },
    create: {
      id: 'dept-cse-001',
      name: 'Computer Science & Engineering',
      schoolId: school.id
    }
  });

  const newDepartments = [
    { id: 'dept-aia-001', name: 'Artificial Intelligence & Analysis' },
    { id: 'dept-aiec-001', name: 'Artificial Intelligence & Edge Computing' },
    { id: 'dept-core-001', name: 'Core Engineering' },
    { id: 'dept-cc-001', name: 'Cloud Computing' },
    { id: 'dept-bdc-001', name: 'Big Data Computing' },
    { id: 'dept-csf-001', name: 'Cyber Security & Forensics' },
    { id: 'dept-bc-001', name: 'BlockChain' }
  ];

  for (const dept of newDepartments) {
    await prisma.department.upsert({
      where: { id: dept.id },
      update: { name: dept.name },
      create: {
        id: dept.id,
        name: dept.name,
        schoolId: school.id
      }
    });
  }

  // 3. Create Dean User
  const dean = await prisma.faculty.upsert({
    where: { employeeId: 'DEAN001' },
    update: {
      fullName: 'Dr. John Dean',
      email: 'dean@mit.local',
      designation: 'Professor',
      departmentId: department.id,
    },
    create: {
      id: 'faculty-dean-001',
      employeeId: 'DEAN001',
      fullName: 'Dr. John Dean',
      email: 'dean@mit.local',
      designation: 'Professor',
      departmentId: department.id,
      qualification: 'Ph.D in AI',
      dateOfJoining: new Date('2010-01-01'),
      dateOfBirth: new Date('1975-05-15'),
      gender: 'Male',
      specialization: 'Artificial Intelligence',
      experienceYears: 20
    }
  });

  // 4. Create HOD User
  const hod = await prisma.faculty.upsert({
    where: { employeeId: 'HOD001' },
    update: {
      fullName: 'Dr. Sarah Smith',
      email: 'hod@mit.local',
      designation: 'AssociateProfessor',
      departmentId: department.id,
    },
    create: {
      id: 'faculty-hod-001',
      employeeId: 'HOD001',
      fullName: 'Dr. Sarah Smith',
      email: 'hod@mit.local',
      designation: 'AssociateProfessor',
      departmentId: department.id,
      qualification: 'Ph.D in Networking',
      dateOfJoining: new Date('2015-06-01'),
      dateOfBirth: new Date('1982-10-20'),
      gender: 'Female',
      specialization: 'Cloud Computing',
      experienceYears: 12
    }
  });

  // 5. Create standard Faculty
  const faculty = await prisma.faculty.upsert({
    where: { employeeId: 'FAC001' },
    update: {
      fullName: 'Mr. Alex Faculty',
      email: 'faculty@mit.local',
      designation: 'AssistantProfessor',
      departmentId: department.id,
    },
    create: {
      id: 'faculty-fac-001',
      employeeId: 'FAC001',
      fullName: 'Mr. Alex Faculty',
      email: 'faculty@mit.local',
      designation: 'AssistantProfessor',
      departmentId: department.id,
      qualification: 'M.Tech in Software Engineering',
      dateOfJoining: new Date('2020-08-01'),
      dateOfBirth: new Date('1992-02-14'),
      gender: 'Male',
      specialization: 'Web Technologies',
      experienceYears: 4
    }
  });

  // 6. Create a Sample Appraisal for FAC001
  const appraisal = await prisma.appraisal.upsert({
    where: { facultyId_cycleId: { facultyId: faculty.id, cycleId: cycle.id } },
    update: {
      status: 'SUBMITTED',
      s1Raw: 15,
      s1Weighted: 15,
      grandTotal: 15,
    },
    create: {
      facultyId: faculty.id,
      cycleId: cycle.id,
      status: 'SUBMITTED',
      s1Raw: 15,
      s1Weighted: 15,
      grandTotal: 15,
      kpiScores: {
        create: [
          {
            kpiCode: '1.1',
            dataInput: { completionPct: 100 },
            selfScore: 15,
            remarks: 'Completed all classes'
          }
        ]
      }
    }
  });

  // 7. Link HOD and Dean positions
  await prisma.school.update({
    where: { id: school.id },
    data: { deanFacultyId: dean.id }
  });

  await prisma.department.update({
    where: { id: department.id },
    data: { hodFacultyId: hod.id }
  });

  console.log('User levels seeded:');
  console.log('- DEAN001 (Dean of School of Engineering)');
  console.log('- HOD001 (HOD of CS&E)');
  console.log('- FAC001 (Faculty of CS&E)');
  console.log(`- Sample Appraisal ID: ${appraisal.id} (Status: SUBMITTED)`);
  console.log('Seeding complete.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
