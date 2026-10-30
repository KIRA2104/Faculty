import { createHash } from 'crypto';

/** Reset tokens have high entropy, so a one-way SHA-256 digest is suitable at rest. */
export function hashResetToken(token: string): string {
  return createHash('sha256').update(token, 'utf8').digest('hex');
}
