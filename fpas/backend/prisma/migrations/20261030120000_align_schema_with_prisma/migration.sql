-- Bring databases created from the original migration in line with schema.prisma.
-- Preserve legacy appraisals without a cycle by assigning them to a closed archive cycle.

DO $$ BEGIN
  CREATE TYPE "Designation" AS ENUM ('Professor', 'AssociateProfessor', 'AssistantProfessor');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

ALTER TABLE "Faculty"
  ADD COLUMN IF NOT EXISTS "passwordHash" TEXT,
  ADD COLUMN IF NOT EXISTS "passwordResetToken" TEXT,
  ADD COLUMN IF NOT EXISTS "passwordResetExpiresAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "notificationsClearedAt" TIMESTAMP(3);

CREATE UNIQUE INDEX IF NOT EXISTS "Faculty_passwordResetToken_key" ON "Faculty"("passwordResetToken");

ALTER TABLE "Appraisal" ADD COLUMN IF NOT EXISTS "aiGrowthInsights" TEXT;

DO $$
DECLARE legacy_cycle_id TEXT;
BEGIN
  IF EXISTS (SELECT 1 FROM "Appraisal" WHERE "cycleId" IS NULL) THEN
    SELECT "id" INTO legacy_cycle_id FROM "AppraisalCycle" WHERE "academicYear" = 'Legacy (pre-cycle records)' LIMIT 1;
    IF legacy_cycle_id IS NULL THEN
      legacy_cycle_id := gen_random_uuid()::text;
      INSERT INTO "AppraisalCycle" ("id", "academicYear", "startDate", "selfDeadline", "hodDeadline", "deanDeadline", "status")
      VALUES (legacy_cycle_id, 'Legacy (pre-cycle records)', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 'CLOSED');
    END IF;
    UPDATE "Appraisal" SET "cycleId" = legacy_cycle_id WHERE "cycleId" IS NULL;
  END IF;
END $$;

DROP INDEX IF EXISTS "Appraisal_facultyId_key";
CREATE UNIQUE INDEX IF NOT EXISTS "Appraisal_facultyId_cycleId_key" ON "Appraisal"("facultyId", "cycleId");
ALTER TABLE "Appraisal" ALTER COLUMN "cycleId" SET NOT NULL;
ALTER TABLE "Appraisal" DROP CONSTRAINT IF EXISTS "Appraisal_cycleId_fkey";
ALTER TABLE "Appraisal" ADD CONSTRAINT "Appraisal_cycleId_fkey"
  FOREIGN KEY ("cycleId") REFERENCES "AppraisalCycle"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "KpiMaster"
  ADD COLUMN IF NOT EXISTS "description" TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS "targetDesignations" "Designation"[] NOT NULL
    DEFAULT ARRAY['Professor'::"Designation", 'AssociateProfessor'::"Designation", 'AssistantProfessor'::"Designation"];

CREATE TABLE IF NOT EXISTS "ImportLog" (
  "id" TEXT NOT NULL,
  "filename" TEXT NOT NULL,
  "importedBy" TEXT NOT NULL,
  "successCount" INTEGER NOT NULL,
  "failureCount" INTEGER NOT NULL,
  "errors" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ImportLog_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "RateLimitBucket" (
  "key" TEXT NOT NULL,
  "count" INTEGER NOT NULL,
  "resetAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "RateLimitBucket_pkey" PRIMARY KEY ("key")
);
CREATE INDEX IF NOT EXISTS "RateLimitBucket_resetAt_idx" ON "RateLimitBucket"("resetAt");
