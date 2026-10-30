import test from 'node:test';
import assert from 'node:assert/strict';
import { handleRouteError } from './httpErrors';

test('internal errors are logged but sanitized in the response', () => {
  const originalError = console.error;
  console.error = () => undefined;
  try {
    let status = 0;
    let body: any;
    const response: any = {
      status(code: number) { status = code; return this; },
      json(value: unknown) { body = value; return this; }
    };
    handleRouteError(response, new Error('database password leaked'), 'test');
    assert.equal(status, 500);
    assert.deepEqual(body, { error: 'An unexpected server error occurred.' });
  } finally {
    console.error = originalError;
  }
});

test('expected client errors preserve their safe status and message', () => {
  const originalError = console.error;
  console.error = () => undefined;
  try {
    let status = 0;
    let body: any;
    const response: any = {
      status(code: number) { status = code; return this; },
      json(value: unknown) { body = value; return this; }
    };
    handleRouteError(response, Object.assign(new Error('Cycle already open'), { statusCode: 409 }), 'test');
    assert.equal(status, 409);
    assert.deepEqual(body, { error: 'Cycle already open' });
  } finally {
    console.error = originalError;
  }
});
