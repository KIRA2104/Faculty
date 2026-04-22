-- CreateEnum
CREATE TYPE "Designation" AS ENUM ('Professor', 'AssociateProfessor', 'AssistantProfessor');

-- CreateEnum
CREATE TYPE "CycleStatus" AS ENUM ('OPEN', 'REVIEW', 'CLOSED', 'LOCKED');

-- CreateEnum
CREATE TYPE "AppraisalStatus" AS ENUM ('DRAFT', 'SUBMITTED', 'HOD_REVIEW', 'DEAN_REVIEW', 'APPROVED', 'LOCKED');

-- CreateTable
CREATE TABLE "Faculty" (
    "id" TEXT NOT NULL,
    "employeeId" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "departmentId" TEXT NOT NULL,
    "designation" "Designation" NOT NULL,
    "qualification" TEXT NOT NULL,
    "dateOfJoining" TIMESTAMP(3) NOT NULL,
    "phoneNumber" TEXT,
    "dateOfBirth" TIMESTAMP(3),
    "gender" TEXT,
    "specialization" TEXT,
    "experienceYears" DOUBLE PRECISION,
    "metadata" JSONB DEFAULT '{}',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Faculty_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "School" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "deanFacultyId" TEXT,

    CONSTRAINT "School_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Department" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "schoolId" TEXT NOT NULL,
    "hodFacultyId" TEXT,

    CONSTRAINT "Department_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AppraisalCycle" (
    "id" TEXT NOT NULL,
    "academicYear" TEXT NOT NULL,
    "startDate" TIMESTAMP(3) NOT NULL,
    "selfDeadline" TIMESTAMP(3) NOT NULL,
    "hodDeadline" TIMESTAMP(3) NOT NULL,
    "deanDeadline" TIMESTAMP(3) NOT NULL,
    "status" "CycleStatus" NOT NULL DEFAULT 'OPEN',

    CONSTRAINT "AppraisalCycle_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Appraisal" (
    "id" TEXT NOT NULL,
    "facultyId" TEXT NOT NULL,
    "cycleId" TEXT,
    "status" "AppraisalStatus" NOT NULL DEFAULT 'DRAFT',
    "s1Raw" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "s2Raw" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "s3Raw" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "s4Raw" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "s5Raw" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "s1Weighted" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "s2Weighted" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "s3Weighted" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "s4Weighted" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "s5Weighted" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "grandTotal" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "percentage" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "performanceBand" TEXT,
    "aiReportText" TEXT,
    "aiReportPdfPath" TEXT,
    "aiGeneratedAt" TIMESTAMP(3),
    "submissionDeadline" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Appraisal_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "KpiScore" (
    "id" TEXT NOT NULL,
    "appraisalId" TEXT NOT NULL,
    "kpiCode" TEXT NOT NULL,
    "dataInput" JSONB NOT NULL,
    "selfScore" DOUBLE PRECISION,
    "hodScore" DOUBLE PRECISION,
    "deanScore" DOUBLE PRECISION,
    "computedScore" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "remarks" TEXT,

    CONSTRAINT "KpiScore_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EvidenceFile" (
    "id" TEXT NOT NULL,
    "kpiScoreId" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "filePath" TEXT NOT NULL,
    "fileType" TEXT NOT NULL,
    "fileSizeKb" INTEGER NOT NULL,
    "uploadedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EvidenceFile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "KpiMaster" (
    "kpiCode" TEXT NOT NULL,
    "sectionNumber" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "maxMarks" DOUBLE PRECISION NOT NULL,
    "formulaType" TEXT NOT NULL,
    "formulaConfig" JSONB NOT NULL,
    "proofRequirements" TEXT[],
    "isActive" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "KpiMaster_pkey" PRIMARY KEY ("kpiCode")
);

-- CreateTable
CREATE TABLE "DesignationWeight" (
    "designation" TEXT NOT NULL,
    "s1Max" DOUBLE PRECISION NOT NULL,
    "s2Max" DOUBLE PRECISION NOT NULL,
    "s3Max" DOUBLE PRECISION NOT NULL,
    "s4Max" DOUBLE PRECISION NOT NULL,
    "s5Max" DOUBLE PRECISION NOT NULL,

    CONSTRAINT "DesignationWeight_pkey" PRIMARY KEY ("designation")
);

-- CreateTable
CREATE TABLE "SystemAdmin" (
    "id" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SystemAdmin_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Notification" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "type" TEXT NOT NULL DEFAULT 'INFO',
    "read" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Notification_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Faculty_employeeId_key" ON "Faculty"("employeeId");

-- CreateIndex
CREATE UNIQUE INDEX "Faculty_email_key" ON "Faculty"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Appraisal_facultyId_key" ON "Appraisal"("facultyId");

-- CreateIndex
CREATE UNIQUE INDEX "KpiScore_appraisalId_kpiCode_key" ON "KpiScore"("appraisalId", "kpiCode");

-- CreateIndex
CREATE UNIQUE INDEX "SystemAdmin_username_key" ON "SystemAdmin"("username");

-- CreateIndex
CREATE UNIQUE INDEX "SystemAdmin_email_key" ON "SystemAdmin"("email");

-- AddForeignKey
ALTER TABLE "Faculty" ADD CONSTRAINT "Faculty_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "Department"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "School" ADD CONSTRAINT "School_deanFacultyId_fkey" FOREIGN KEY ("deanFacultyId") REFERENCES "Faculty"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Department" ADD CONSTRAINT "Department_hodFacultyId_fkey" FOREIGN KEY ("hodFacultyId") REFERENCES "Faculty"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Department" ADD CONSTRAINT "Department_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Appraisal" ADD CONSTRAINT "Appraisal_cycleId_fkey" FOREIGN KEY ("cycleId") REFERENCES "AppraisalCycle"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Appraisal" ADD CONSTRAINT "Appraisal_facultyId_fkey" FOREIGN KEY ("facultyId") REFERENCES "Faculty"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "KpiScore" ADD CONSTRAINT "KpiScore_appraisalId_fkey" FOREIGN KEY ("appraisalId") REFERENCES "Appraisal"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EvidenceFile" ADD CONSTRAINT "EvidenceFile_kpiScoreId_fkey" FOREIGN KEY ("kpiScoreId") REFERENCES "KpiScore"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_userId_fkey" FOREIGN KEY ("userId") REFERENCES "Faculty"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
