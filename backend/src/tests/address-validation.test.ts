import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createAddressSchema } from '../validators/address.validator.js';

const address = {
  recipientName: 'ผู้รับ',
  phone: '0812345678',
  addressLine: 'บ้านเลขที่ 1',
  subDistrict: 'ตำบลตัวอย่าง',
  district: 'อำเภอตัวอย่าง',
  province: 'จังหวัดตัวอย่าง',
  postalCode: '10110',
  isDefault: false,
};

test('address creation accepts a manually entered five-digit Thai postal code', () => {
  assert.equal(createAddressSchema.safeParse(address).success, true);
});

test('address creation rejects postal codes that are not exactly five digits', () => {
  assert.equal(createAddressSchema.safeParse({ ...address, postalCode: '1234' }).success, false);
  assert.equal(createAddressSchema.safeParse({ ...address, postalCode: '123456' }).success, false);
  assert.equal(createAddressSchema.safeParse({ ...address, postalCode: '12A45' }).success, false);
});
