import assert from 'node:assert/strict';
import { after, test } from 'node:test';

process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/test?schema=public';

const [{ prisma }, { archiveProduct, hardDeleteProduct, updateProduct }, { HttpError }] = await Promise.all([
  import('../config/database.js'),
  import('../services/product.service.js'),
  import('../utils/http-error.js'),
]);

const originalFarmerProfile = Object.getOwnPropertyDescriptor(prisma, 'farmerProfile');
const originalProduct = Object.getOwnPropertyDescriptor(prisma, 'product');
const originalTransaction = Object.getOwnPropertyDescriptor(prisma, '$transaction');
const userId = 'farmer-user';
const farmerId = 'farmer-profile';
const productId = 'product-id';
let references = { orderItems: 0, reviews: 0, cartItems: 0 };
let productFound = true;
const calls: string[] = [];

Object.defineProperty(prisma, 'farmerProfile', {
  configurable: true,
  value: {
    findUnique: async () => ({ id: farmerId, verificationStatus: 'APPROVED' }),
  },
});
Object.defineProperty(prisma, 'product', {
  configurable: true,
  value: {
    findFirst: async ({ where }: any) =>
      where.id === productId && where.farmerId === farmerId ? { id: productId } : null,
    updateMany: async ({ where, data }: any) => {
      calls.push(`updateMany:${where.id}:${data.status}`);
      return { count: 1 };
    },
    update: async ({ where, data }: any) => {
      calls.push(`update:${where.id}:${data.status}`);
      return { id: productId, status: data.status, images: [] };
    },
  },
});

Object.defineProperty(prisma, '$transaction', {
  configurable: true,
  value: async (callback: (transaction: any) => Promise<unknown>) =>
    callback({
      product: {
        findFirst: async ({ where }: any) => {
          assert.deepEqual(where, { id: productId, farmerId });
          return productFound ? { id: productId } : null;
        },
        delete: async ({ where }: any) => {
          calls.push(`product:${where.id}`);
        },
      },
      orderItem: { count: async () => references.orderItems },
      review: { count: async () => references.reviews },
      cartItem: { count: async () => references.cartItems },
      productImage: {
        deleteMany: async ({ where }: any) => {
          calls.push(`images:${where.productId}`);
        },
      },
    }),
});

after(() => {
  if (originalFarmerProfile) Object.defineProperty(prisma, 'farmerProfile', originalFarmerProfile);
  else Reflect.deleteProperty(prisma, 'farmerProfile');
  if (originalProduct) Object.defineProperty(prisma, 'product', originalProduct);
  else Reflect.deleteProperty(prisma, 'product');
  if (originalTransaction) Object.defineProperty(prisma, '$transaction', originalTransaction);
  else Reflect.deleteProperty(prisma, '$transaction');
});

test('archive changes status only and restore reactivates the same product', async () => {
  calls.length = 0;
  assert.deepEqual(await archiveProduct(userId, productId), { id: productId, status: 'INACTIVE' });
  assert.equal(calls[0], `updateMany:${productId}:INACTIVE`);
  calls.length = 0;
  const restored = await updateProduct(userId, productId, { status: 'ACTIVE' });
  assert.equal(restored.status, 'ACTIVE');
  assert.deepEqual(calls, [`update:${productId}:ACTIVE`]);
});

test('hard delete removes only owned product and its images when there are no references', async () => {
  references = { orderItems: 0, reviews: 0, cartItems: 0 };
  productFound = true;
  calls.length = 0;
  assert.deepEqual(await hardDeleteProduct(userId, productId), { id: productId });
  assert.deepEqual(calls, [`images:${productId}`, `product:${productId}`]);
});

test('hard delete preserves products with order history or reviews', async () => {
  for (const blockedBy of [
    { orderItems: 1, reviews: 0, cartItems: 0 },
    { orderItems: 0, reviews: 1, cartItems: 0 },
  ]) {
    references = blockedBy;
    calls.length = 0;
    await assert.rejects(
      hardDeleteProduct(userId, productId),
      (error: unknown) =>
        error instanceof HttpError && error.statusCode === 409 && error.code === 'PRODUCT_HAS_HISTORY',
    );
    assert.deepEqual(calls, []);
  }
});

test('hard delete preserves another users cart items and blocks deletion while a product is in a cart', async () => {
  references = { orderItems: 0, reviews: 0, cartItems: 1 };
  calls.length = 0;
  await assert.rejects(
    hardDeleteProduct(userId, productId),
    (error: unknown) =>
      error instanceof HttpError && error.statusCode === 409 && error.code === 'PRODUCT_IN_CART',
  );
  assert.deepEqual(calls, []);
});

test('farmer cannot hard delete a product that is not owned by their profile', async () => {
  references = { orderItems: 0, reviews: 0, cartItems: 0 };
  productFound = false;
  calls.length = 0;
  await assert.rejects(
    hardDeleteProduct(userId, productId),
    (error: unknown) => error instanceof HttpError && error.statusCode === 404,
  );
  assert.deepEqual(calls, []);
});
