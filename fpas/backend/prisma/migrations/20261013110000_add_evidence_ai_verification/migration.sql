ALTER TABLE "EvidenceFile"
ADD COLUMN "aiVerification" JSONB,
ADD COLUMN "aiVerifiedAt" TIMESTAMP(3);
