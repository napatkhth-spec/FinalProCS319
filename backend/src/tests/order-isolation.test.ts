import assert from 'node:assert/strict';
import { after, test } from 'node:test';

process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/test?schema=public';

const [{ prisma }, orders, { HttpError }] = await Promise.all([
  import('../config/database.js'),
  import('../services/order.service.js'),
  import('../utils/http-error.js'),
]);

const originalOrder = Object.getOwnPropertyDescriptor(prisma, 'order');
const originalTransaction = Object.getOwnPropertyDescriptor(prisma, '$transaction');
const findManyCalls: any[] = [];
const orderForBuyerB = {
  id: 'order-b',
  buyerId: 'buyer-b',
  status: 'PENDING',
  payments: [{ status: 'PENDING' }],
  farmer: { userId: 'farmer-b' },
};

Object.defineProperty(prisma, 'order', {
  configurable: true,
  value: {
    findMany: async (args: any) => {
      findManyCalls.push(args);
      return [];
    },
    findUnique: async () => orderForBuyerB,
    count: async () => 0,
  },
});
Object.defineProperty(prisma, '$transaction', {
  configurable: true,
  value: async (operation: any) =>
    Array.isArray(operation)
      ? Promise.all(operation)
      : operation({
          order: {
            findUnique: async () => orderForBuyerB,
            updateMany: async () => ({ count: 1 }),
          },
        }),
});

after(() => {
  if (originalOrder) Object.defineProperty(prisma, 'order', originalOrder);
  else Reflect.deleteProperty(prisma, 'order');
  if (originalTransaction) Object.defineProperty(prisma, '$transaction', originalTransaction);
  else Reflect.deleteProperty(prisma, '$transaction');
});

test('buyer order listing always scopes by the authenticated buyer id', async () => {
  await orders.listOrders('buyer-a');
  assert.deepEqual(findManyCalls.at(-1).where, { buyerId: 'buyer-a' });
});

test('Admin normal order history is still scoped to the authenticated Admin as Buyer', async () => {
  await orders.listOrders('admin-a');
  assert.deepEqual(findManyCalls.at(-1).where, { buyerId: 'admin-a' });
});

test('farmer incoming order listing scopes by authenticated farmer profile id', async () => {
  await orders.listIncomingOrders('farmer-profile-a');
  assert.deepEqual(findManyCalls.at(-1).where, { farmerId: 'farmer-profile-a' });
});

test('buyer cannot read another buyer order by id', async () => {
  await assert.rejects(
    orders.getOrder('buyer-a', 'order-b'),
    (error: unknown) => error instanceof HttpError && error.statusCode === 404,
  );
});

test('buyer cannot cancel another buyers order', async () => {
  await assert.rejects(
    orders.updateOrderStatus('buyer-a', ['BUYER'], 'order-b', { status: 'CANCELLED' }),
    (error: unknown) => error instanceof HttpError && error.statusCode === 404,
  );
});

test('farmer cannot change status of another farmer incoming order', async () => {
  await assert.rejects(
    orders.updateOrderStatus('farmer-a', ['FARMER'], 'order-b', { status: 'CONFIRMED' }),
    (error: unknown) => error instanceof HttpError && error.statusCode === 404,
  );
});

test('Admin global order filters apply search, status, date range, and pagination in the database query', async () => {
  const result = await orders.listAdminOrders({
    page: 2,
    pageSize: 5,
    search: 'Orchard',
    status: 'PENDING',
    dateFrom: '2026-01-01',
    dateTo: '2026-01-31',
  });
  const args = findManyCalls.at(-1);
  assert.equal(args.skip, 5);
  assert.equal(args.take, 5);
  assert.equal(args.where.status, 'PENDING');
  assert.equal(
    args.where.OR.some((entry: any) => entry.farmer?.shopName?.contains === 'Orchard'),
    true,
  );
  assert.equal(args.where.createdAt.gte.toISOString(), '2026-01-01T00:00:00.000Z');
  assert.equal(args.where.createdAt.lte.toISOString(), '2026-01-31T23:59:59.999Z');
  assert.deepEqual(result.pagination, { page: 2, pageSize: 5, total: 0, totalPages: 0 });
});
