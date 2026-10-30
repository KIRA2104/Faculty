import test from 'node:test';
import assert from 'node:assert/strict';
import { buildAllowedOrigins } from './corsOrigins';

test('development CORS allows localhost and 127.0.0.1 aliases', () => {
  const origins = buildAllowedOrigins(['http://localhost:5180'], 'development');
  assert.deepEqual([...origins].sort(), ['http://127.0.0.1:5180', 'http://localhost:5180']);
});

test('production CORS does not add loopback aliases', () => {
  const origins = buildAllowedOrigins(['https://fpas.example.edu'], 'production');
  assert.deepEqual([...origins], ['https://fpas.example.edu']);
});
