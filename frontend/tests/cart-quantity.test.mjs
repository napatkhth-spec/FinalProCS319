import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatBaht, getCartQuantityError, parseCartQuantity } from '../src/features/cart/quantity.ts';

test('cart quantity accepts only positive whole numbers', () => {
  assert.equal(parseCartQuantity('1'), 1);
  assert.equal(parseCartQuantity('12'), 12);
  assert.equal(parseCartQuantity('0'), null);
  assert.equal(parseCartQuantity('-1'), null);
  assert.equal(parseCartQuantity('1.5'), null);
  assert.equal(parseCartQuantity(''), null);
});

test('cart quantity validation enforces current remaining stock', () => {
  assert.equal(getCartQuantityError('2', 4), null);
  assert.match(getCartQuantityError('0', 4), /จำนวนเต็ม/);
  assert.match(getCartQuantityError('-2', 4), /จำนวนเต็ม/);
  assert.match(getCartQuantityError('5', 4), /ไม่เกิน 4/);
  assert.match(getCartQuantityError('1', 0), /หมดแล้ว/);
});

test('cart price formatter formats Thai Baht', () => {
  assert.equal(formatBaht(125), '฿125.00');
});
