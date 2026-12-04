import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { after, before, test } from 'node:test';

process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/test?schema=public';
process.env.ACCESS_TOKEN_SECRET = randomBytes(32).toString('base64url');
process.env.ACCESS_TOKEN_ISSUER = 'local-farmer-market-shop-review-test';
process.env.ACCESS_TOKEN_AUDIENCE = 'local-farmer-market-shop-review-web-test';

const [{ app }, { prisma }, { signAccessToken }] = await Promise.all([
  import('../app.js'),
  import('../config/database.js'),
  import('../utils/auth-crypto.js'),
]);

const buyerId = '11111111-1111-4111-8111-111111111111';
const farmerId = '22222222-2222-4222-8222-222222222222';
const orderId = '33333333-3333-4333-8333-333333333333';
const userOriginal = Object.getOwnPropertyDescriptor(prisma, 'user');
const orderOriginal = Object.getOwnPropertyDescriptor(prisma, 'order');
const shopReviewOriginal = Object.getOwnPropertyDescriptor(prisma, 'shopReview');
let server: ReturnType<typeof app.listen>;
let baseUrl = '';

Object.defineProperty(prisma, 'user', {
  configurable: true,
  value: {
    findUnique: async ({ where }: any) => {
      if (where.id === buyerId) {
        return {
          id: buyerId,
          fullName: 'ผู้ซื้อทดสอบ',
          email: 'buyer-test@example.invalid',
          isActive: true,
          roles: [{ role: 'BUYER' }],
          farmerProfile: null,
        };
      }
      if (where.id === farmerId) {
        return {
          id: farmerId,
          fullName: 'เกษตรกรทดสอบ',
          email: 'farmer-test@example.invalid',
          isActive: true,
          roles: [{ role: 'FARMER' }],
          farmerProfile: {
            id: '44444444-4444-4444-8444-444444444444',
            shopName: 'สวนทดสอบ',
            verificationStatus: 'APPROVED',
          },
        };
      }
      return null;
    },
  },
});
Object.defineProperty(prisma, 'order', {
  configurable: true,
  value: {
    findUnique: async ({ where }: any) =>
      where.id === orderId ? { id: orderId, buyerId, status: 'DELIVERED', shopReview: null } : null,
    findMany: async () => [],
  },
});
Object.defineProperty(prisma, 'shopReview', {
  configurable: true,
  value: {
    findUnique: async () => null,
    create: async ({ data }: any) => ({
      id: '55555555-5555-4555-8555-555555555555',
      rating: data.rating,
      comment: data.comment,
      createdAt: data.createdAt,
      updatedAt: data.updatedAt,
      order: {
        buyer: { fullName: 'ผู้ซื้อทดสอบ' },
        farmer: { shopName: 'สวนทดสอบ' },
      },
    }),
  },
});

let buyerToken = '';
let farmerToken = '';
before(async () => {
  buyerToken = await signAccessToken(buyerId);
  farmerToken = await signAccessToken(farmerId);
  server = app.listen(0);
  await new Promise<void>((resolve) => server.once('listening', resolve));
  const address = server.address();
  assert.ok(address && typeof address !== 'string');
  baseUrl = `http://127.0.0.1:${address.port}`;
});

after(async () => {
  await new Promise<void>((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())));
  if (userOriginal) Object.defineProperty(prisma, 'user', userOriginal);
  else delete (prisma as any).user;
  if (orderOriginal) Object.defineProperty(prisma, 'order', orderOriginal);
  else delete (prisma as any).order;
  if (shopReviewOriginal) Object.defineProperty(prisma, 'shopReview', shopReviewOriginal);
  else delete (prisma as any).shopReview;
});

async function request(path: string, init: RequestInit = {}, token?: string) {
  const headers = new Headers(init.headers);
  headers.set('content-type', 'application/json');
  if (token) headers.set('authorization', `Bearer ${token}`);
  return fetch(`${baseUrl}${path}`, { ...init, headers });
}

test('order review status endpoint requires a Buyer token', async () => {
  const unauthenticated = await request('/api/shop-reviews/order-status');
  const farmer = await request('/api/shop-reviews/order-status', {}, farmerToken);
  const buyer = await request('/api/shop-reviews/order-status', {}, buyerToken);
  assert.equal(unauthenticated.status, 401);
  assert.equal(farmer.status, 403);
  assert.equal(buyer.status, 200);
  assert.deepEqual(((await buyer.json()) as any).data, []);
});

test('Shop Review API validates request bodies before reaching persistence', async () => {
  const invalidRating = await request(
    '/api/shop-reviews',
    { method: 'POST', body: JSON.stringify({ orderId, rating: 6, comment: 'คะแนนเกิน' }) },
    buyerToken,
  );
  const missingComment = await request(
    '/api/shop-reviews',
    { method: 'POST', body: JSON.stringify({ orderId, rating: 5, comment: '  ' }) },
    buyerToken,
  );
  const farmerCreate = await request(
    '/api/shop-reviews',
    { method: 'POST', body: JSON.stringify({ orderId, rating: 5, comment: 'review' }) },
    farmerToken,
  );
  assert.equal(invalidRating.status, 400);
  assert.equal(missingComment.status, 400);
  assert.equal(farmerCreate.status, 403);
});

test('Buyer can create through the Shop Review API and public payload omits the order ID', async () => {
  const response = await request(
    '/api/shop-reviews',
    { method: 'POST', body: JSON.stringify({ orderId, rating: 5, comment: 'ส่งเร็วและคุณภาพดี' }) },
    buyerToken,
  );
  const body = (await response.json()) as any;
  assert.equal(response.status, 201);
  assert.equal(body.data.rating, 5);
  assert.equal(body.data.reviewerName, 'ผู้ซื้อทดสอบ');
  assert.equal('orderId' in body.data, false);
  assert.equal('email' in body.data, false);
});

test('public review list validates farmer ID and pagination', async () => {
  const invalid = await request('/api/shop-reviews?farmerId=invalid');
  assert.equal(invalid.status, 400);
});
