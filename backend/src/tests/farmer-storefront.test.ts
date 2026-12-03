import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';

process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/test?schema=public';

const [{ app }, { prisma }] = await Promise.all([import('../app.js'), import('../config/database.js')]);

const farmerAId = '11111111-1111-4111-8111-111111111111';
const farmerBId = '22222222-2222-4222-8222-222222222222';
const farmerEmptyId = '33333333-3333-4333-8333-333333333333';
const farmerPendingId = '44444444-4444-4444-8444-444444444444';
const profiles = new Map([
  [
    farmerAId,
    {
      id: farmerAId,
      shopName: 'ร้าน A',
      description: 'สวนของร้าน A',
      province: 'จันทบุรี',
      profileImage: null,
      contactPhone: '0812345678',
      verificationStatus: 'APPROVED',
    },
  ],
  [
    farmerBId,
    {
      id: farmerBId,
      shopName: 'ร้าน B',
      description: null,
      province: 'เชียงใหม่',
      profileImage: null,
      contactPhone: null,
      verificationStatus: 'APPROVED',
    },
  ],
  [
    farmerEmptyId,
    {
      id: farmerEmptyId,
      shopName: 'ร้านว่าง',
      description: null,
      province: null,
      profileImage: null,
      contactPhone: null,
      verificationStatus: 'APPROVED',
    },
  ],
  [
    farmerPendingId,
    {
      id: farmerPendingId,
      shopName: 'ร้านรออนุมัติ',
      description: null,
      province: null,
      profileImage: null,
      contactPhone: null,
      verificationStatus: 'PENDING',
    },
  ],
]);
const products = [
  {
    id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    farmerId: farmerAId,
    name: 'สินค้า A1',
    images: [{ id: 'image-a1', productId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' }],
  },
  { id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', farmerId: farmerAId, name: 'สินค้า A2', images: [] },
  { id: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', farmerId: farmerBId, name: 'สินค้า B1', images: [] },
];

const originalFarmerProfile = Object.getOwnPropertyDescriptor(prisma, 'farmerProfile');
const originalProduct = Object.getOwnPropertyDescriptor(prisma, 'product');
const originalShopReview = Object.getOwnPropertyDescriptor(prisma, 'shopReview');
const originalTransaction = Object.getOwnPropertyDescriptor(prisma, '$transaction');
let server: ReturnType<typeof app.listen>;
let baseUrl = '';

Object.defineProperty(prisma, 'farmerProfile', {
  configurable: true,
  value: {
    findFirst: async ({ where, select }: any) => {
      assert.deepEqual(where, {
        id: where.id,
        verificationStatus: 'APPROVED',
      });
      assert.equal(select.nationalIdCiphertext, undefined);
      assert.equal(select.nationalIdHash, undefined);
      const profile = profiles.get(where.id);
      return profile?.verificationStatus === where.verificationStatus ? profile : null;
    },
  },
});
Object.defineProperty(prisma, 'product', {
  configurable: true,
  value: {
    findMany: async ({ where, skip, take }: any) => {
      assert.deepEqual(where.status, { in: ['ACTIVE', 'OUT_OF_STOCK'] });
      return products.filter((product) => product.farmerId === where.farmerId).slice(skip, skip + take);
    },
    count: async ({ where }: any) => products.filter((product) => product.farmerId === where.farmerId).length,
  },
});
Object.defineProperty(prisma, 'shopReview', {
  configurable: true,
  value: { groupBy: async () => [] },
});
Object.defineProperty(prisma, '$transaction', {
  configurable: true,
  value: (operations: Promise<unknown>[]) => Promise.all(operations),
});

before(async () => {
  server = app.listen(0);
  await new Promise<void>((resolve) => server.once('listening', resolve));
  const address = server.address();
  assert.ok(address && typeof address !== 'string');
  baseUrl = `http://127.0.0.1:${address.port}`;
});

after(async () => {
  await new Promise<void>((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())));
  if (originalFarmerProfile) Object.defineProperty(prisma, 'farmerProfile', originalFarmerProfile);
  if (originalProduct) Object.defineProperty(prisma, 'product', originalProduct);
  if (originalShopReview) Object.defineProperty(prisma, 'shopReview', originalShopReview);
  if (originalTransaction) Object.defineProperty(prisma, '$transaction', originalTransaction);
});

test('public storefront paginates only the requested approved farmer products', async () => {
  const response = await fetch(`${baseUrl}/api/farmers/${farmerAId}/store?page=2&pageSize=1`);
  const body = (await response.json()) as any;

  assert.equal(response.status, 200);
  assert.equal(body.data.store.shopName, 'ร้าน A');
  assert.equal(body.data.store.province, 'จันทบุรี');
  assert.equal(body.data.productCount, 2);
  assert.equal(body.data.products.length, 1);
  assert.equal(body.data.products[0].name, 'สินค้า A2');
  assert.equal(body.data.pagination.page, 2);
  assert.deepEqual(body.data.reviewSummary, {
    averageRating: 0,
    totalReviews: 0,
    ratingDistribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
  });
  const responseText = JSON.stringify(body);
  assert.equal(responseText.includes('nationalId'), false);
  assert.equal(responseText.includes('passwordHash'), false);
  assert.equal(responseText.includes('email'), false);
});

test('different stores return only their own products', async () => {
  const response = await fetch(`${baseUrl}/api/farmers/${farmerBId}/store`);
  const body = (await response.json()) as any;

  assert.equal(response.status, 200);
  assert.equal(body.data.products.length, 1);
  assert.equal(body.data.products[0].name, 'สินค้า B1');
  assert.equal(body.data.products[0].farmerId, farmerBId);
});

test('approved store with no available products returns an empty product list', async () => {
  const response = await fetch(`${baseUrl}/api/farmers/${farmerEmptyId}/store`);
  const body = (await response.json()) as any;

  assert.equal(response.status, 200);
  assert.equal(body.data.productCount, 0);
  assert.deepEqual(body.data.products, []);
});

test('unapproved or unknown stores and malformed IDs are not publicly accessible', async () => {
  const pending = await fetch(`${baseUrl}/api/farmers/${farmerPendingId}/store`);
  const missing = await fetch(`${baseUrl}/api/farmers/55555555-5555-4555-8555-555555555555/store`);
  const invalid = await fetch(`${baseUrl}/api/farmers/not-a-uuid/store`);

  assert.equal(pending.status, 404);
  assert.equal(missing.status, 404);
  assert.equal(invalid.status, 400);
});
