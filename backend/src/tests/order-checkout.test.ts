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
const farmerC = 'farmer-c';
const productA = 'product-a';
const productB = 'product-b';
const productC = 'product-c';
const productD = 'product-d';
const productRows = [
  { id: productA, farmerId: farmerA, name: 'สินค้า A', price: { toString: () => '10.00' }, stock: 20 },
  { id: productB, farmerId: farmerA, name: 'สินค้า B', price: { toString: () => '25.00' }, stock: 10 },
  { id: productC, farmerId: farmerB, name: 'สินค้า C', price: { toString: () => '50.00' }, stock: 8 },
  { id: productD, farmerId: farmerC, name: 'สินค้า D', price: { toString: () => '5.00' }, stock: 6 },
];
const createdOrderData: any[] = [];
const createdPaymentData: any[] = [];

Object.defineProperty(prisma, '$transaction', {
  configurable: true,
  value: async (callback: (transaction: any) => Promise<unknown>) => {
    let orderIndex = 0;
    const transaction = {
      address: {
        findFirst: async () => ({
          id: 'address-1',
          recipientName: 'Buyer',
          phone: '0800000000',
          addressLine: '1/1',
          subDistrict: 'ตำบล',
          district: 'อำเภอ',
          province: 'จังหวัด',
          postalCode: '10000',
        }),
      },
      product: {
        findMany: async ({ where }: any) => productRows.filter(({ id }) => where.id.in.includes(id)),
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
          farmer: {
            id: [farmerA, farmerB, farmerC][Number(where.id.slice(-1)) - 1],
            shopName: 'ร้านค้า',
            userId: 'farmer-user',
          },
        }),
      },
      payment: {
        create: async ({ data }: any) => {
          createdPaymentData.push(data);
        },
      },
    };
    return callback(transaction);
  },
});

after(() => {
  if (originalTransaction) Object.defineProperty(prisma, '$transaction', originalTransaction);
  else Reflect.deleteProperty(prisma, '$transaction');
});

test('checkout charges ten baht per shop and ignores the client-supplied shipping fee', async () => {
  const productsByShopCount = [
    [productA, productB],
    [productA, productB, productC],
    [productA, productB, productC, productD],
  ];
  for (let shopCount = 1; shopCount <= 3; shopCount += 1) {
    createdOrderData.length = 0;
    createdPaymentData.length = 0;
    const orders = await createOrder('buyer-1', {
      addressId: 'address-1',
      items: productsByShopCount[shopCount - 1].map((productId) => ({ productId, quantity: 1 })),
      paymentMethod: shopCount === 1 ? 'ONLINE' : 'COD',
      shippingFee: 99_999,
    });

    assert.equal(orders.length, shopCount);
    assert.equal(
      createdOrderData.reduce((sum, order) => sum + Number(order.shippingFee), 0),
      shopCount * 10,
    );
    assert.deepEqual(
      createdOrderData.map(({ shippingFee, totalAmount, subtotal }) => ({
        shippingFee,
        subtotal,
        totalAmount,
      })),
      Array.from({ length: shopCount }, (_, index) => {
        const shopProduct = productRows.find(
          ({ farmerId }) => farmerId === [farmerA, farmerB, farmerC][index],
        );
        const shopSubtotal = index === 0 ? 35 : Number(shopProduct!.price.toString());
        return {
          shippingFee: '10.00',
          subtotal: shopSubtotal.toFixed(2),
          totalAmount: (shopSubtotal + 10).toFixed(2),
        };
      }),
    );
    assert.equal(createdPaymentData.length, shopCount);
    assert.ok(createdPaymentData.every(({ status }) => status === 'PENDING'));
    assert.deepEqual(
      createdPaymentData.map(({ amount }) => amount),
      createdOrderData.map(({ totalAmount }) => totalAmount),
    );
  }
});
