import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { after, before, test } from 'node:test';

process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/test?schema=public';
process.env.ACCESS_TOKEN_SECRET = randomBytes(32).toString('base64url');
process.env.ACCESS_TOKEN_ISSUER = 'local-farmer-market-order-isolation-test';
process.env.ACCESS_TOKEN_AUDIENCE = 'local-farmer-market-order-isolation-web-test';

const [{ app }, { prisma }, { signAccessToken }] = await Promise.all([
  import('../app.js'),
  import('../config/database.js'),
  import('../utils/auth-crypto.js'),
]);

const buyerA = '11111111-1111-4111-8111-111111111111';
const buyerB = '22222222-2222-4222-8222-222222222222';
const farmerA = '33333333-3333-4333-8333-333333333333';
const farmerB = '44444444-4444-4444-8444-444444444444';
const farmerOnly = '99999999-9999-4999-8999-999999999999';
const adminId = '88888888-8888-4888-8888-888888888888';
const profileA = '55555555-5555-4555-8555-555555555555';
const profileB = '66666666-6666-4666-8666-666666666666';
const capturedWhere: unknown[] = [];
const capturedFindMany: any[] = [];
const testOrder = {
  id: '77777777-7777-4777-8777-777777777777',
  orderNumber: 'LFM-TEST-ORDER',
  buyerId: buyerA,
  farmerId: profileA,
  status: 'PENDING',
  subtotal: '10.00',
  shippingFee: '0.00',
  totalAmount: '10.00',
  recipientName: 'Test Buyer',
  recipientPhone: '0000000000',
  addressLine: 'Test Address',
  subDistrict: 'Test',
  district: 'Test',
  province: 'Test',
  postalCode: '00000',
  note: null,
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-01T00:00:00.000Z'),
  items: [{ id: 'item-1', productName: 'Test Product', quantity: 1, subtotal: '10.00' }],
  payments: [{ id: 'payment-1', method: 'COD', status: 'PENDING', amount: '10.00' }],
  buyer: { id: buyerA, fullName: 'Buyer A' },
  farmer: { id: profileA, shopName: 'Store A', userId: farmerA },
};
const originalUser = Object.getOwnPropertyDescriptor(prisma, 'user');
const originalOrder = Object.getOwnPropertyDescriptor(prisma, 'order');
const originalTransaction = Object.getOwnPropertyDescriptor(prisma, '$transaction');
let server: ReturnType<typeof app.listen>;
let baseUrl = '';

const users = new Map([
  [
    buyerA,
    {
      id: buyerA,
      fullName: 'Buyer A',
      email: 'a@example.invalid',
      isActive: true,
      roles: [{ role: 'BUYER' }],
      farmerProfile: null,
    },
  ],
  [
    buyerB,
    {
      id: buyerB,
      fullName: 'Buyer B',
      email: 'b@example.invalid',
      isActive: true,
      roles: [{ role: 'BUYER' }],
      farmerProfile: null,
    },
  ],
  [
    farmerA,
    {
      id: farmerA,
      fullName: 'Farmer A',
      email: 'fa@example.invalid',
      isActive: true,
      roles: [{ role: 'BUYER' }, { role: 'FARMER' }],
      farmerProfile: { id: profileA, shopName: 'Store A', verificationStatus: 'APPROVED' },
    },
  ],
  [
    farmerB,
    {
      id: farmerB,
      fullName: 'Farmer B',
      email: 'fb@example.invalid',
      isActive: true,
      roles: [{ role: 'BUYER' }, { role: 'FARMER' }],
      farmerProfile: { id: profileB, shopName: 'Store B', verificationStatus: 'APPROVED' },
    },
  ],
  [
    farmerOnly,
    {
      id: farmerOnly,
      fullName: 'Farmer Only',
      email: 'farmer-only@example.invalid',
      isActive: true,
      roles: [{ role: 'FARMER' }],
      farmerProfile: { id: profileB, shopName: 'Store B', verificationStatus: 'APPROVED' },
    },
  ],
  [
    adminId,
    {
      id: adminId,
      fullName: 'Admin',
      email: 'admin@example.invalid',
      isActive: true,
      roles: [{ role: 'ADMIN' }],
      farmerProfile: null,
    },
  ],
]);

Object.defineProperty(prisma, 'user', {
  configurable: true,
  value: { findUnique: async ({ where }: any) => users.get(where.id) ?? null },
});
Object.defineProperty(prisma, 'order', {
  configurable: true,
  value: {
    findMany: async (args: any) => {
      const { where } = args;
      capturedWhere.push(where);
      capturedFindMany.push(args);
      return [testOrder];
    },
    count: async () => 1,
    findUnique: async () => ({
      id: '77777777-7777-4777-8777-777777777777',
      buyerId: buyerB,
      farmer: { userId: farmerB },
    }),
    updateMany: async () => ({ count: 0 }),
  },
});
Object.defineProperty(prisma, '$transaction', {
  configurable: true,
  value: async (operations: Promise<unknown>[]) => Promise.all(operations),
});

before(async () => {
  server = app.listen(0, '127.0.0.1');
  await new Promise<void>((resolve) => server.once('listening', resolve));
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('Test server did not start');
  baseUrl = `http://127.0.0.1:${address.port}/api`;
});

after(async () => {
  await new Promise<void>((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())));
  if (originalUser) Object.defineProperty(prisma, 'user', originalUser);
  else Reflect.deleteProperty(prisma, 'user');
  if (originalOrder) Object.defineProperty(prisma, 'order', originalOrder);
  else Reflect.deleteProperty(prisma, 'order');
  if (originalTransaction) Object.defineProperty(prisma, '$transaction', originalTransaction);
  else Reflect.deleteProperty(prisma, '$transaction');
});

async function get(path: string, userId: string, extraHeaders: Record<string, string> = {}) {
  const token = await signAccessToken(userId);
  return fetch(`${baseUrl}${path}`, {
    headers: { Authorization: `Bearer ${token}`, ...extraHeaders },
  });
}

async function patch(path: string, userId?: string) {
  const headers: Record<string, string> = {};
  if (userId) headers.Authorization = `Bearer ${await signAccessToken(userId)}`;
  return fetch(`${baseUrl}${path}`, { method: 'PATCH', headers });
}

test('Buyer API lists are scoped independently to each authenticated buyer', async () => {
  assert.equal((await get('/orders', buyerA)).status, 200);
  assert.deepEqual(capturedWhere.at(-1), { buyerId: buyerA });
  assert.equal((await get('/orders?buyerId=' + buyerB, buyerA)).status, 200);
  assert.deepEqual(capturedWhere.at(-1), { buyerId: buyerA });
  assert.equal((await get('/orders', buyerB)).status, 200);
  assert.deepEqual(capturedWhere.at(-1), { buyerId: buyerB });
  assert.equal((await get('/orders', farmerA)).status, 200);
  assert.deepEqual(capturedWhere.at(-1), { buyerId: farmerA });
});

test('Farmer incoming API lists are scoped to each authenticated farmer profile', async () => {
  assert.equal((await get('/orders/incoming', farmerA)).status, 200);
  assert.deepEqual(capturedWhere.at(-1), { farmerId: profileA });
  assert.equal((await get('/orders/incoming', farmerB)).status, 200);
  assert.deepEqual(capturedWhere.at(-1), { farmerId: profileB });
});

test('Buyer role cannot access farmer incoming order endpoint', async () => {
  const callsBefore = capturedWhere.length;
  assert.equal((await get('/orders/incoming', buyerA)).status, 403);
  assert.equal(capturedWhere.length, callsBefore);
});

test('Admin normal order history is scoped to the Admin user as Buyer', async () => {
  assert.equal((await get('/orders', adminId)).status, 200);
  assert.deepEqual(capturedWhere.at(-1), { buyerId: adminId });
});

test('Admin global Incoming and Buyer endpoints return paginated results with filters', async () => {
  const query = '?page=2&pageSize=5&search=Store%20A&status=PENDING&dateFrom=2026-01-01&dateTo=2026-01-31';
  const incomingResponse = await get(`/admin/orders/incoming${query}`, adminId);
  const buyerResponse = await get(`/admin/orders/buyer${query}`, adminId);
  assert.equal(incomingResponse.status, 200);
  assert.equal(buyerResponse.status, 200);
  const incomingData = (await incomingResponse.json()) as any;
  const buyerData = (await buyerResponse.json()) as any;
  assert.equal(incomingData.data.items[0].id, buyerData.data.items[0].id);
  assert.equal(incomingData.data.pagination.total, 1);
  const args = capturedFindMany.at(-1);
  assert.equal(args.skip, 5);
  assert.equal(args.take, 5);
  assert.equal(args.where.status, 'PENDING');
  assert.equal(
    args.where.OR.some((entry: any) => entry.farmer?.shopName?.contains === 'Store A'),
    true,
  );
  assert.equal(args.where.createdAt.gte.toISOString(), '2026-01-01T00:00:00.000Z');
  assert.equal(args.where.createdAt.lte.toISOString(), '2026-01-31T23:59:59.999Z');
});

test('Admin global orders reject invalid pagination and reversed date ranges', async () => {
  assert.equal((await get('/admin/orders/incoming?page=0', adminId)).status, 400);
  assert.equal((await get('/admin/orders/buyer?dateFrom=2026-02-01&dateTo=2026-01-01', adminId)).status, 400);
});

test('Buyer, Farmer, and client role spoofing cannot access Admin global orders', async () => {
  assert.equal((await get('/admin/orders/incoming', buyerA)).status, 403);
  assert.equal((await get('/admin/orders/buyer', farmerA)).status, 403);
  assert.equal((await get('/admin/orders/incoming', buyerB, { 'X-Role': 'ADMIN' })).status, 403);
});

test('Buyer cannot read another buyer order by its identifier', async () => {
  const token = await signAccessToken(buyerA);
  const response = await fetch(`${baseUrl}/orders/77777777-7777-4777-8777-777777777777`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(response.status, 404);
});

test('Confirm delivery route requires login and the BUYER role', async () => {
  const path = '/orders/77777777-7777-4777-8777-777777777777/confirm-delivery';
  assert.equal((await patch(path)).status, 401);
  assert.equal((await patch(path, farmerOnly)).status, 403);
  assert.equal((await patch(path, adminId)).status, 403);
  assert.equal((await patch(path, buyerA)).status, 404);
});

test('Admin cannot use normal order detail endpoint to read another users order', async () => {
  const token = await signAccessToken(adminId);
  const response = await fetch(`${baseUrl}/orders/77777777-7777-4777-8777-777777777777`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(response.status, 404);
});
