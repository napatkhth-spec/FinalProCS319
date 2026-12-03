import type { Order } from '../../types';

export type ShopReviewAction = 'create' | 'edit' | null;
export type ShopReviewRatingKey = 'ArrowRight' | 'ArrowUp' | 'ArrowLeft' | 'ArrowDown' | 'Home' | 'End';

export function getShopReviewAction(
  orderStatus: Order['status'],
  hasReview: boolean,
): ShopReviewAction {
  if (orderStatus !== 'DELIVERED') return null;
  return hasReview ? 'edit' : 'create';
}

export function getNextShopReviewRating(current: number, key: ShopReviewRatingKey): number {
  if (key === 'Home') return 1;
  if (key === 'End') return 5;
  const increase = key === 'ArrowRight' || key === 'ArrowUp';
  return Math.min(5, Math.max(1, current + (increase ? 1 : -1)));
}
