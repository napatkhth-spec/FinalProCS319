import assert from 'node:assert/strict';
import { test } from 'node:test';

const values = new Map();
globalThis.localStorage = {
  getItem: (key) => values.get(key) ?? null,
  setItem: (key, value) => values.set(key, value),
  removeItem: (key) => values.delete(key),
};

const { useCartStore } = await import('../src/stores/cart.store.ts');

function product(id) {
  return {
    id,
    name: id,
    description: null,
    price: '10.00',
    stock: 5,
    unit: 'ชิ้น',
    status: 'ACTIVE',
    sku: null,
    farmerId: 'farmer-id',
    categoryId: 'category-id',
  };
}

test('cart is isolated by user and restored when returning to the same account', () => {
  const cart = useCartStore.getState();
  cart.setCartOwner('buyer-a');
  assert.equal(cart.addItem(product('product-a')), true);
  assert.equal(cart.addItem(product('product-b')), true);

  useCartStore.getState().setCartOwner(null);
  assert.deepEqual(useCartStore.getState().items, []);
  useCartStore.getState().setCartOwner('buyer-b');
  assert.deepEqual(useCartStore.getState().items, []);
  assert.equal(useCartStore.getState().addItem(product('product-c')), true);

  useCartStore.getState().setCartOwner(null);
  useCartStore.getState().setCartOwner('buyer-a');
  assert.deepEqual(
    useCartStore.getState().items.map(({ product: item }) => item.id),
    ['product-a', 'product-b'],
  );

  useCartStore.getState().setCartOwner(null);
  useCartStore.getState().setCartOwner('buyer-b');
  assert.deepEqual(
    useCartStore.getState().items.map(({ product: item }) => item.id),
    ['product-c'],
  );
  useCartStore.getState().clear();
  useCartStore.getState().setCartOwner(null);
  useCartStore.getState().setCartOwner('buyer-a');
  useCartStore.getState().clear();
  useCartStore.getState().setCartOwner(null);
});

test('cart owner changes synchronously discard previous account items from memory', () => {
  useCartStore.getState().setCartOwner('buyer-a');
  useCartStore.getState().addItem(product('product-a'));
  useCartStore.getState().setCartOwner('buyer-b');
  assert.equal(useCartStore.getState().ownerUserId, 'buyer-b');
  assert.deepEqual(useCartStore.getState().items, []);
  useCartStore.getState().setCartOwner(null);
});
