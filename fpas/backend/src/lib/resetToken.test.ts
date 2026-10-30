import test from 'node:test';
import assert from 'node:assert/strict';
import { hashResetToken } from './resetToken';

test('reset token storage uses a one-way fixed-length digest', () => {
  const token = 'a-random-reset-token-that-is-not-stored';
  const digest = hashResetToken(token);
  assert.match(digest, /^[a-f0-9]{64}$/);
  assert.notEqual(digest, token);
  assert.equal(hashResetToken(token), digest);
});

test('different reset tokens produce different digests', () => {
  assert.notEqual(hashResetToken('token-a'), hashResetToken('token-b'));
});
