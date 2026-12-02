import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  duplicateEmailMessage,
  getRegistrationErrorMessage,
  getRegistrationSuccessMessage,
} from '../src/features/auth/registration-response.ts';

test('registration success response returns the server message', () => {
  assert.equal(getRegistrationSuccessMessage({ success: true, message: 'ได้รับคำขอแล้ว' }), 'ได้รับคำขอแล้ว');
});

test('registration failure response cannot be interpreted as success', () => {
  assert.throws(
    () => getRegistrationSuccessMessage({ success: false, message: 'อีเมลนี้ถูกใช้งานแล้ว' }),
    /อีเมลนี้ถูกใช้งานแล้ว/,
  );
});

test('EMAIL_ALREADY_EXISTS always maps to the requested user-facing Thai message', () => {
  assert.equal(
    getRegistrationErrorMessage({
      response: { data: { code: 'EMAIL_ALREADY_EXISTS', message: 'duplicate' } },
    }),
    duplicateEmailMessage,
  );
});
