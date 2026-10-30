-- Existing raw tokens cannot be safely transformed without retaining them in plaintext.
-- Invalidate outstanding setup/reset links; new code stores SHA-256 hashes in this column.
UPDATE "Faculty"
SET "passwordResetToken" = NULL,
    "passwordResetExpiresAt" = NULL
WHERE "passwordResetToken" IS NOT NULL;
