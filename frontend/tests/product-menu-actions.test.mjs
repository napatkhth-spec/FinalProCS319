import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getProductMenuActions, getProductMenuActionLabel } from '../src/features/products/product-menu-actions.ts';

test('active product menu separates edit, archive, and permanent delete', () => {
  const actions = getProductMenuActions('ACTIVE');
  assert.deepEqual(actions, ['edit', 'archive', 'delete']);
  assert.deepEqual(actions.map(getProductMenuActionLabel), [
    'แก้ไขข้อมูลสินค้า',
    'เก็บเข้าคลัง',
    'ลบสินค้าถาวร',
  ]);
});

test('archived product menu offers restore instead of another archive action', () => {
  assert.deepEqual(getProductMenuActions('INACTIVE'), ['edit', 'restore', 'delete']);
  assert.equal(getProductMenuActionLabel('restore'), 'นำกลับมาขาย');
});
