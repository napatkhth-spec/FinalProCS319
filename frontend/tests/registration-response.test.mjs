import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  duplicateEmailMessage,
  getRegistrationErrorMessage,
  getRegistrationSuccessMessage,
  registrationSuccessMessage,
  registrationSuccessTitle,
} from '../src/features/auth/registration-response.ts';

test('registration success uses the requested Thai welcome copy', () => {
  assert.equal(registrationSuccessTitle, 'ยินดีต้อนรับสู่ Local Farmer Market');
  assert.equal(registrationSuccessMessage, 'ขอให้มีความสุขกับการเลือกซื้อสินค้า');
  assert.equal(
    getRegistrationSuccessMessage({ success: true, message: registrationSuccessMessage }),
    registrationSuccessMessage,
  );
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
