ALTER TABLE "Faculty"
  ADD COLUMN IF NOT EXISTS "tokenVersion" INTEGER NOT NULL DEFAULT 0;

ALTER TABLE "SystemAdmin"
  ADD COLUMN IF NOT EXISTS "passwordHash" TEXT,
  ADD COLUMN IF NOT EXISTS "tokenVersion" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "notificationsClearedAt" TIMESTAMP(3);

CREATE TABLE IF NOT EXISTS "AppraisalAuditLog" (
  "id" TEXT NOT NULL,
  "appraisalId" TEXT NOT NULL,
  "actorId" TEXT NOT NULL,
  "actorRole" TEXT NOT NULL,
  "action" TEXT NOT NULL,
  "kpiCode" TEXT,
  "oldValue" JSONB,
  "newValue" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AppraisalAuditLog_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "AppraisalAuditLog_appraisalId_createdAt_idx"
  ON "AppraisalAuditLog"("appraisalId", "createdAt");
CREATE INDEX IF NOT EXISTS "AppraisalAuditLog_actorId_createdAt_idx"
  ON "AppraisalAuditLog"("actorId", "createdAt");
