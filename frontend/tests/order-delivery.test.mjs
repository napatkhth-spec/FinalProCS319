import assert from 'node:assert/strict';
import { test } from 'node:test';
import { canBuyerConfirmDelivery } from '../src/features/orders/delivery-logic.ts';

test('delivery confirmation is shown only to the owning Buyer for SHIPPED orders', () => {
  assert.equal(canBuyerConfirmDelivery('SHIPPED', true, true), true);
  assert.equal(canBuyerConfirmDelivery('DELIVERED', true, true), false);
  assert.equal(canBuyerConfirmDelivery('PROCESSING', true, true), false);
  assert.equal(canBuyerConfirmDelivery('SHIPPED', false, true), false);
  assert.equal(canBuyerConfirmDelivery('SHIPPED', true, false), false);
});
