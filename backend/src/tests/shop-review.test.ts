import assert from 'node:assert/strict';
import { after, beforeEach, test } from 'node:test';

process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/test?schema=public';

const [{ prisma }, service, { Prisma }, { shopReviewListQuerySchema, createShopReviewSchema }] =
  await Promise.all([
    import('../config/database.js'),
    import('../services/shop-review.service.js'),
    import('../generated/prisma/client.js'),
    import('../validators/shop-review.validator.js'),
  ]);

const buyerId = '11111111-1111-4111-8111-111111111111';
const otherBuyerId = '22222222-2222-4222-8222-222222222222';
const farmerId = '33333333-3333-4333-8333-333333333333';
const deliveredOrderId = '44444444-4444-4444-8444-444444444444';
const pendingOrderId = '55555555-5555-4555-8555-555555555555';
const deliveredOrderTwoId = '66666666-6666-4666-8666-666666666666';
const orders = new Map<string, any>([
  [deliveredOrderId, { id: deliveredOrderId, buyerId, farmerId, status: 'DELIVERED' }],
  [pendingOrderId, { id: pendingOrderId, buyerId, farmerId, status: 'SHIPPED' }],
  [deliveredOrderTwoId, { id: deliveredOrderTwoId, buyerId, farmerId, status: 'DELIVERED' }],
]);
const orderItems = new Map([[deliveredOrderId, [{ id: 'item-1', productId: 'product-1', quantity: 2 }]]]);
const reviews = new Map<string, any>();
let reviewNumber = 0;
const originals = new Map<string, PropertyDescriptor | undefined>();

function uniqueError() {
  return new Prisma.PrismaClientKnownRequestError('unique', {
    code: 'P2002',
    clientVersion: '7.10.1',
    meta: { target: ['orderId'] },
  });
}

function selectedReview(review: any) {
  return {
    id: review.id,
    rating: review.rating,
    comment: review.comment,
    createdAt: review.createdAt,
    updatedAt: review.updatedAt,
    order: { buyer: { fullName: 'ผู้ซื้อทดสอบ' }, farmer: { shopName: 'สวนทดสอบ' } },
  };
}

const originalOrder = Object.getOwnPropertyDescriptor(prisma, 'order');
const originalShopReview = Object.getOwnPropertyDescriptor(prisma, 'shopReview');
const originalFarmerProfile = Object.getOwnPropertyDescriptor(prisma, 'farmerProfile');
const originalTransaction = Object.getOwnPropertyDescriptor(prisma, '$transaction');
originals.set('order', originalOrder);
originals.set('shopReview', originalShopReview);
originals.set('farmerProfile', originalFarmerProfile);
originals.set('$transaction', originalTransaction);

Object.defineProperty(prisma, 'order', {
  configurable: true,
  value: {
    findUnique: async ({ where }: any) => {
      const order = orders.get(where.id);
      if (!order) return null;
      const review = [...reviews.values()].find((candidate) => candidate.orderId === order.id);
      return { ...order, shopReview: review ? { id: review.id } : null };
    },
    findMany: async ({ where }: any) =>
      [...orders.values()]
        .filter((order) => !where.buyerId || order.buyerId === where.buyerId)
        .map((order) => {
          const review = [...reviews.values()].find((candidate) => candidate.orderId === order.id);
          return {
            id: order.id,
            status: order.status,
            shopReview: review
              ? {
                  id: review.id,
                  rating: review.rating,
                  comment: review.comment,
                  createdAt: review.createdAt,
                  updatedAt: review.updatedAt,
                }
              : null,
          };
        }),
  },
});
Object.defineProperty(prisma, 'farmerProfile', {
  configurable: true,
  value: {
    findFirst: async ({ where }: any) =>
      where.verificationStatus === 'APPROVED' && where.id === farmerId ? { id: farmerId } : null,
  },
});
Object.defineProperty(prisma, 'shopReview', {
  configurable: true,
  value: {
    findUnique: async ({ where, select }: any) => {
      if (where.orderId) {
        const review = [...reviews.values()].find((candidate) => candidate.orderId === where.orderId);
        return review ? { id: review.id } : null;
      }
      const review = reviews.get(where.id);
      if (!review) return null;
      if (select?.order) return { id: review.id, order: { buyerId: orders.get(review.orderId)?.buyerId } };
      return review;
    },
    create: async ({ data }: any) => {
      if ([...reviews.values()].some((candidate) => candidate.orderId === data.orderId)) throw uniqueError();
      const now = new Date();
      const review = { id: `review-${++reviewNumber}`, ...data, createdAt: now, updatedAt: now };
      reviews.set(review.id, review);
      return selectedReview(review);
    },
    update: async ({ where, data }: any) => {
      const review = reviews.get(where.id);
      if (!review)
        throw new Prisma.PrismaClientKnownRequestError('missing', { code: 'P2025', clientVersion: '7.10.1' });
      Object.assign(review, data, { updatedAt: new Date() });
      return selectedReview(review);
    },
    delete: async ({ where }: any) => {
      const review = reviews.get(where.id);
      if (!review)
        throw new Prisma.PrismaClientKnownRequestError('missing', { code: 'P2025', clientVersion: '7.10.1' });
      reviews.delete(where.id);
      return { id: review.id };
    },
    findMany: async ({ where, skip, take }: any) =>
      [...reviews.values()]
        .filter((review) => orders.get(review.orderId)?.farmerId === where.order.farmerId)
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
        .slice(skip, skip + take)
        .map(selectedReview),
    count: async ({ where }: any) =>
      [...reviews.values()].filter((review) => orders.get(review.orderId)?.farmerId === where.order.farmerId)
        .length,
    groupBy: async ({ where }: any) => {
      const counts = new Map<number, number>();
      for (const review of reviews.values()) {
        if (orders.get(review.orderId)?.farmerId === where.order.farmerId) {
          counts.set(review.rating, (counts.get(review.rating) ?? 0) + 1);
        }
      }
      return [...counts].map(([rating, count]) => ({ rating, _count: { _all: count } }));
    },
  },
});
Object.defineProperty(prisma, '$transaction', {
  configurable: true,
  value: (operations: Promise<unknown>[]) => Promise.all(operations),
});

after(() => {
  reviews.clear();
  orders.clear();
  for (const [key, descriptor] of originals) {
    if (descriptor) Object.defineProperty(prisma, key, descriptor);
    else delete (prisma as any)[key];
  }
});

beforeEach(() => {
  reviews.clear();
  reviewNumber = 0;
});

test('Buyer can review an owned delivered order and database uniqueness rejects duplicates', async () => {
  const input = { orderId: deliveredOrderId, rating: 5, comment: 'ส่งไวและสินค้าสด' };
  const created = await service.createShopReview(buyerId, input);
  assert.equal(created.rating, 5);
  assert.equal(created.reviewerName, 'ผู้ซื้อทดสอบ');
  await assert.rejects(service.createShopReview(buyerId, input), { statusCode: 409 });
});

test('orders that are not delivered and orders owned by another Buyer are rejected', async () => {
  await assert.rejects(
    service.createShopReview(buyerId, { orderId: pendingOrderId, rating: 4, comment: 'ยังไม่ได้รับ' }),
    { statusCode: 409 },
  );
  await assert.rejects(
    service.createShopReview(otherBuyerId, { orderId: deliveredOrderId, rating: 4, comment: 'ไม่ใช่เจ้าของ' }),
    { statusCode: 403 },
  );
});

test('the unique order constraint handles concurrent review submissions', async () => {
  const input = { orderId: deliveredOrderTwoId, rating: 4, comment: 'คุณภาพดี' };
  const results = await Promise.allSettled([
    service.createShopReview(buyerId, input),
    service.createShopReview(buyerId, input),
  ]);
  assert.equal(results.filter((result) => result.status === 'fulfilled').length, 1);
  const rejected = results.find((result) => result.status === 'rejected') as PromiseRejectedResult;
  assert.equal(rejected.reason.statusCode, 409);
});

test('only the owner can update or delete a review and deleting preserves the order and its items', async () => {
  await service.createShopReview(buyerId, {
    orderId: deliveredOrderId,
    rating: 5,
    comment: 'รีวิวก่อนแก้ไข',
  });
  const review = [...reviews.values()].find((candidate) => candidate.orderId === deliveredOrderId)!;
  const updated = await service.updateShopReview(buyerId, review.id, { rating: 3, comment: 'แก้ไขความคิดเห็น' });
  assert.equal(updated.rating, 3);
  await assert.rejects(service.updateShopReview(otherBuyerId, review.id, { rating: 2 }), { statusCode: 403 });
  await assert.rejects(service.deleteShopReview(otherBuyerId, review.id), { statusCode: 403 });
  await service.deleteShopReview(buyerId, review.id);
  assert.equal(orders.has(deliveredOrderId), true);
  assert.equal(orderItems.get(deliveredOrderId)?.length, 1);
});

test('Buyer review-status lookup returns only status and review fields from the Buyer’s own orders', async () => {
  await service.createShopReview(buyerId, {
    orderId: deliveredOrderId,
    rating: 4,
    comment: 'ครบถ้วน',
  });
  const statuses = await service.listBuyerShopReviewStatuses(buyerId);
  const entry = statuses.find((status) => status.orderId === deliveredOrderId);
  assert.equal(entry?.status, 'DELIVERED');
  assert.equal(entry?.review?.rating, 4);
  assert.equal('email' in (entry?.review ?? {}), false);
});

test('shop review listing paginates newest first and summary computes average and distribution', async () => {
  const input = { orderId: deliveredOrderId, rating: 5, comment: 'ดีมาก' };
  await service.createShopReview(buyerId, input);
  await service.createShopReview(buyerId, { orderId: deliveredOrderTwoId, rating: 3, comment: 'พอใช้' });
  const page = await service.listShopReviews({ farmerId, page: 1, pageSize: 1 });
  assert.equal(page.items.length, 1);
  assert.equal(page.pagination.total, 2);
  assert.equal('email' in page.items[0], false);
  assert.equal('orderId' in page.items[0], false);
  const summary = await service.getShopReviewSummary(farmerId);
  assert.deepEqual(summary, {
    averageRating: 4,
    totalReviews: 2,
    ratingDistribution: { 1: 0, 2: 0, 3: 1, 4: 0, 5: 1 },
  });
});

test('a store without reviews returns an all-zero summary', async () => {
  reviews.clear();
  const summary = await service.getShopReviewSummary(farmerId);
  assert.deepEqual(summary, {
    averageRating: 0,
    totalReviews: 0,
    ratingDistribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
  });
});

test('Shop Review API validation enforces rating 1 to 5, integer values, and a required comment', () => {
  const base = { orderId: deliveredOrderId, rating: 5, comment: 'รีวิวร้าน' };
  assert.equal(createShopReviewSchema.safeParse(base).success, true);
  for (const rating of [0, 6, 3.5]) {
    assert.equal(createShopReviewSchema.safeParse({ ...base, rating }).success, false);
  }
  assert.equal(createShopReviewSchema.safeParse({ ...base, comment: '  ' }).success, false);
  assert.equal(shopReviewListQuerySchema.safeParse({ farmerId, page: '1', pageSize: '10' }).success, true);
});
