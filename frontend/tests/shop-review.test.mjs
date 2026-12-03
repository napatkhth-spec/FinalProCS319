import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getNextShopReviewRating, getShopReviewAction } from '../src/features/reviews/shop-review-logic.ts';
import { getRatingPercentage } from '../src/features/reviews/rating-distribution.ts';

test('only delivered orders show a create or edit shop review action', () => {
  assert.equal(getShopReviewAction('SHIPPED', false), null);
  assert.equal(getShopReviewAction('DELIVERED', false), 'create');
  assert.equal(getShopReviewAction('DELIVERED', true), 'edit');
});

test('keyboard star selection increments, decrements, and respects the 1-5 bounds', () => {
  assert.equal(getNextShopReviewRating(3, 'ArrowRight'), 4);
  assert.equal(getNextShopReviewRating(3, 'ArrowDown'), 2);
  assert.equal(getNextShopReviewRating(1, 'ArrowLeft'), 1);
  assert.equal(getNextShopReviewRating(5, 'ArrowUp'), 5);
  assert.equal(getNextShopReviewRating(4, 'Home'), 1);
  assert.equal(getNextShopReviewRating(2, 'End'), 5);
});

test('rating distribution percentages match real review counts and handle empty totals', () => {
  assert.equal(getRatingPercentage(1, 1), 100);
  assert.equal(getRatingPercentage(0, 1), 0);
  assert.deepEqual([getRatingPercentage(1, 2), getRatingPercentage(1, 2)], [50, 50]);
  assert.equal(getRatingPercentage(0, 0), 0);
  assert.equal(getRatingPercentage(1, 0), 0);
  assert.equal(getRatingPercentage(Number.NaN, 1), 0);
});
