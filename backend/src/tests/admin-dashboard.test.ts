import assert from 'node:assert/strict';
import { after, test } from 'node:test';

process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/test?schema=public';

const [{ prisma }, { getAdminDashboardSummary }] = await Promise.all([
  import('../config/database.js'),
  import('../controllers/admin-dashboard.controller.js'),
]);

const originalModels = new Map<string, PropertyDescriptor | undefined>(
  ['user', 'farmerProfile', 'product', 'order'].map((key) => [
    key,
    Object.getOwnPropertyDescriptor(prisma, key),
  ]),
);

Object.defineProperty(prisma, 'user', { configurable: true, value: { count: async () => 120 } });
Object.defineProperty(prisma, 'farmerProfile', { configurable: true, value: { count: async () => 30 } });
Object.defineProperty(prisma, 'product', {
  configurable: true,
  value: { count: async ({ where }: any = {}) => (where?.status === 'ACTIVE' ? 80 : 0) },
});
Object.defineProperty(prisma, 'order', {
  configurable: true,
  value: { count: async ({ where }: any = {}) => (where?.status === 'PENDING' ? 4 : 250) },
});

after(() => {
  for (const [key, descriptor] of originalModels) {
    if (descriptor) Object.defineProperty(prisma, key, descriptor);
    else Reflect.deleteProperty(prisma, key);
  }
});

test('Admin dashboard summary returns live count query results without invented values', async () => {
  let responseBody: unknown;
  const response = {
    json: (body: unknown) => {
      responseBody = body;
      return response;
    },
  };
  await getAdminDashboardSummary({} as any, response as any, (() => undefined) as any);
  assert.deepEqual(responseBody, {
    success: true,
    data: { userCount: 120, farmerCount: 30, activeProductCount: 80, orderCount: 250, pendingOrderCount: 4 },
  });
});
