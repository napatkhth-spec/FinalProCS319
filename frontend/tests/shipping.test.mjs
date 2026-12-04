import assert from 'node:assert/strict';
import { test } from 'node:test';
import { calculateShippingTotal } from '../src/features/orders/shipping.ts';

test('cart shipping estimate is ten baht per distinct shop', () => {
  assert.equal(calculateShippingTotal(1), 10);
  assert.equal(calculateShippingTotal(2), 20);
  assert.equal(calculateShippingTotal(3), 30);
});
