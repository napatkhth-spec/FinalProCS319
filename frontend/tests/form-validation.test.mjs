import test from 'node:test';
import assert from 'node:assert/strict';
import { getInlineValidationError } from '../src/lib/form-validation.ts';

const validity = (overrides = {}) => ({
  valueMissing: false,
  typeMismatch: false,
  patternMismatch: false,
  tooShort: false,
  tooLong: false,
  rangeUnderflow: false,
  rangeOverflow: false,
  stepMismatch: false,
  customError: false,
  ...overrides,
});

function control(overrides = {}) {
  return {
    value: '',
    type: 'text',
    required: false,
    checked: false,
    validity: validity(),
    dataset: {},
    ...overrides,
  };
}

test('required fields reject blank and whitespace-only strings', () => {
  assert.equal(getInlineValidationError(control({ required: true }), 'ชื่อผู้รับ'), 'กรุณากรอกชื่อผู้รับ');
  assert.equal(getInlineValidationError(control({ value: '   ', required: true }), 'ชื่อผู้รับ'), 'กรุณากรอกชื่อผู้รับ');
});

test('required selects and checkboxes use Thai action verbs', () => {
  assert.equal(
    getInlineValidationError(control({ type: 'select-one', required: true }), 'จังหวัด'),
    'กรุณาเลือกจังหวัด',
  );
  assert.equal(
    getInlineValidationError(control({ type: 'checkbox', required: true }), 'การยอมรับเงื่อนไข'),
    'กรุณาเลือกการยอมรับเงื่อนไข',
  );
});

test('invalid email and custom checksum errors are shown', () => {
  assert.equal(
    getInlineValidationError(
      control({ value: 'wrong', type: 'email', validity: validity({ typeMismatch: true }) }),
      'อีเมล',
    ),
    'กรุณากรอกอีเมลให้ถูกต้อง',
  );
  assert.equal(
    getInlineValidationError(
      control({
        value: '123',
        validity: validity({ customError: true }),
        validationMessage: 'กรุณากรอกเลขบัตรประชาชนให้ถูกต้อง',
      }),
      'เลขบัตรประชาชน',
    ),
    'กรุณากรอกเลขบัตรประชาชนให้ถูกต้อง',
  );
});

test('pattern, range, and length rules are preserved', () => {
  assert.equal(
    getInlineValidationError(
      control({
        value: 'bad',
        validity: validity({ patternMismatch: true }),
        dataset: { errorPattern: 'กรุณากรอกเบอร์โทรศัพท์ให้ถูกต้อง' },
      }),
      'เบอร์โทรศัพท์',
    ),
    'กรุณากรอกเบอร์โทรศัพท์ให้ถูกต้อง',
  );
  assert.equal(
    getInlineValidationError(
      control({ value: '0', min: '0.01', validity: validity({ rangeUnderflow: true }) }),
      'ราคา',
    ),
    'กรุณากรอกราคาไม่น้อยกว่า 0.01',
  );
  assert.equal(
    getInlineValidationError(
      control({ value: 'short', minLength: 12, validity: validity({ tooShort: true }) }),
      'รหัสผ่าน',
    ),
    'กรุณากรอกรหัสผ่านอย่างน้อย 12 ตัวอักษร',
  );
});

test('valid and optional blank controls do not show errors', () => {
  assert.equal(getInlineValidationError(control(), 'รายละเอียด'), undefined);
  assert.equal(
    getInlineValidationError(control({ value: 'valid@example.com', type: 'email' }), 'อีเมล'),
    undefined,
  );
});
