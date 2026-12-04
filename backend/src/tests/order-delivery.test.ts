import assert from 'node:assert/strict';
import { after, test } from 'node:test';

process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/test?schema=public';

const [{ prisma }, orders, { HttpError }] = await Promise.all([
  import('../config/database.js'),
  import('../services/order.service.js'),
  import('../utils/http-error.js'),
]);

const buyerId = '11111111-1111-4111-8111-111111111111';
const otherBuyerId = '22222222-2222-4222-8222-222222222222';
const orderId = '33333333-3333-4333-8333-333333333333';
const originalOrder = Object.getOwnPropertyDescriptor(prisma, 'order');

let state: any;
const orderDelegate = {
  updateMany: async ({ where, data }: any) => {
    if (state.status !== where.status || state.buyerId !== where.buyerId || state.id !== where.id) {
      return { count: 0 };
    }
    state = { ...state, ...data };
    return { count: 1 };
  },
  findUnique: async ({ where, select }: any) => {
    if (where.id !== state.id) return null;
    if (select) return { buyerId: state.buyerId, status: state.status };
    return {
      ...state,
      items: [],
      payments: [],
      buyer: { id: buyerId, fullName: 'Buyer' },
      farmer: { id: 'farmer-profile', shopName: 'Shop', userId: 'farmer-user' },
    };
  },
};

Object.defineProperty(prisma, 'order', { configurable: true, value: orderDelegate });

function resetOrder(status = 'SHIPPED', owner = buyerId) {
  state = {
    id: orderId,
    buyerId: owner,
    farmerId: 'farmer-profile',
    status,
    deliveredAt: null,
  };
}

after(() => {
  if (originalOrder) Object.defineProperty(prisma, 'order', originalOrder);
  else Reflect.deleteProperty(prisma, 'order');
});

test('buyer owner confirms a shipped order and deliveredAt is stored', async () => {
  resetOrder();
  const result = await orders.confirmOrderDelivery(buyerId, orderId);
  assert.equal(result.status, 'DELIVERED');
  assert.ok(result.deliveredAt instanceof Date);
});

test('another buyer cannot confirm the order', async () => {
  resetOrder();
  await assert.rejects(
    orders.confirmOrderDelivery(otherBuyerId, orderId),
    (error: unknown) => error instanceof HttpError && error.statusCode === 404,
  );
  assert.equal(state.status, 'SHIPPED');
});

test('missing order cannot be confirmed', async () => {
  resetOrder();
  await assert.rejects(
    orders.confirmOrderDelivery(buyerId, 'missing'),
    (error: unknown) => error instanceof HttpError && error.statusCode === 404,
  );
});

test('an order that is not shipped cannot be confirmed', async () => {
  resetOrder('PROCESSING');
  await assert.rejects(
    orders.confirmOrderDelivery(buyerId, orderId),
    (error: unknown) => error instanceof HttpError && error.statusCode === 409,
  );
  assert.equal(state.status, 'PROCESSING');
});

test('repeat confirmation is rejected', async () => {
  resetOrder();
  await orders.confirmOrderDelivery(buyerId, orderId);
  await assert.rejects(
    orders.confirmOrderDelivery(buyerId, orderId),
    (error: unknown) => error instanceof HttpError && error.statusCode === 409,
  );
});

test('concurrent confirmations update only once', async () => {
  resetOrder();
  const results = await Promise.allSettled([
    orders.confirmOrderDelivery(buyerId, orderId),
    orders.confirmOrderDelivery(buyerId, orderId),
  ]);
  assert.equal(results.filter((result) => result.status === 'fulfilled').length, 1);
  assert.equal(results.filter((result) => result.status === 'rejected').length, 1);
  assert.equal(state.status, 'DELIVERED');
});

test('generic status endpoint rejects DELIVERED for Buyer, Farmer, and Admin', async () => {
  resetOrder();
  for (const role of ['BUYER', 'FARMER', 'ADMIN'] as const) {
    await assert.rejects(
      orders.updateOrderStatus(buyerId, [role], orderId, { status: 'DELIVERED' }),
      (error: unknown) => error instanceof HttpError && error.statusCode === 409,
    );
  }
  assert.equal(state.status, 'SHIPPED');
});
