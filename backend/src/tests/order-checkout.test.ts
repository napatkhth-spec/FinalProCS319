import assert from 'node:assert/strict';
import { after, test } from 'node:test';

process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/test?schema=public';

const [{ prisma }, { createOrder }] = await Promise.all([
  import('../config/database.js'),
  import('../services/order.service.js'),
]);

const originalTransaction = Object.getOwnPropertyDescriptor(prisma, '$transaction');
const farmerA = 'farmer-a';
const farmerB = 'farmer-b';
const productA = 'product-a';
const productB = 'product-b';
const productC = 'product-c';
const productRows = [
  { id: productA, farmerId: farmerA, name: 'สินค้า A', price: { toString: () => '10.00' }, stock: 20 },
  { id: productB, farmerId: farmerA, name: 'สินค้า B', price: { toString: () => '25.00' }, stock: 10 },
  { id: productC, farmerId: farmerB, name: 'สินค้า C', price: { toString: () => '50.00' }, stock: 8 },
];
const createdOrderData: any[] = [];
const createdPaymentData: any[] = [];

Object.defineProperty(prisma, '$transaction', {
  configurable: true,
  value: async (callback: (transaction: any) => Promise<unknown>) => {
    let orderIndex = 0;
    const transaction = {
      address: { findFirst: async () => ({
        id: 'address-1', recipientName: 'Buyer', phone: '0800000000', addressLine: '1/1',
        subDistrict: 'ตำบล', district: 'อำเภอ', province: 'จังหวัด', postalCode: '10000',
      }) },
      product: {
        findMany: async () => productRows,
        updateMany: async () => ({ count: 1 }),
      },
      order: {
        create: async ({ data }: any) => {
          createdOrderData.push(data);
          orderIndex += 1;
          return { id: `order-${orderIndex}` };
        },
        findUnique: async ({ where }: any) => ({
          id: where.id,
          orderNumber: `LFM-${where.id}`,
          farmer: { id: where.id === 'order-1' ? farmerA : farmerB, shopName: 'ร้านค้า', userId: 'farmer-user' },
        }),
      },
      payment: { create: async ({ data }: any) => { createdPaymentData.push(data); } },
    };
    return callback(transaction);
  },
});

after(() => {
  if (originalTransaction) Object.defineProperty(prisma, '$transaction', originalTransaction);
  else Reflect.deleteProperty(prisma, '$transaction');
});

test('checkout creates isolated per-shop orders with server-defined demo shipping in one transaction', async () => {
  createdOrderData.length = 0;
  createdPaymentData.length = 0;
  const orders = await createOrder('buyer-1', {
    addressId: 'address-1',
    items: [
      { productId: productA, quantity: 2 },
      { productId: productB, quantity: 1 },
      { productId: productC, quantity: 1 },
    ],
    paymentMethod: 'COD',
    shippingFee: 0,
  });

  assert.equal(orders.length, 2);
  assert.deepEqual(createdOrderData.map(({ farmerId, subtotal, shippingFee, totalAmount, items }) => ({
    farmerId,
    subtotal,
    shippingFee,
    totalAmount,
    itemCount: items.create.length,
  })), [
    { farmerId: farmerA, subtotal: '45.00', shippingFee: '40.00', totalAmount: '85.00', itemCount: 2 },
    { farmerId: farmerB, subtotal: '50.00', shippingFee: '40.00', totalAmount: '90.00', itemCount: 1 },
  ]);
  assert.equal(createdPaymentData.length, 2);
  assert.equal(createdPaymentData[0].amount, '85.00');
  assert.equal(createdPaymentData[1].amount, '90.00');
});
