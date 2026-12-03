import { apiClient } from '../../lib/axios';
import type {
  ApiResponse,
  ShopReview,
  ShopReviewPage,
  ShopReviewStatusEntry,
} from '../../types';

export async function listShopReviews(
  farmerId: string,
  page = 1,
  pageSize = 10,
): Promise<ShopReviewPage> {
  const response = await apiClient.get<ApiResponse<ShopReviewPage>>('/shop-reviews', {
    params: { farmerId, page, pageSize },
  });
  if (!response.data.data) throw new Error('โหลดรีวิวร้านค้าไม่สำเร็จ');
  return response.data.data;
}

export async function listMyShopReviewStatuses(): Promise<ShopReviewStatusEntry[]> {
  const response = await apiClient.get<ApiResponse<ShopReviewStatusEntry[]>>(
    '/shop-reviews/order-status',
  );
  return response.data.data ?? [];
}

export async function createShopReview(input: {
  orderId: string;
  rating: number;
  comment: string;
}): Promise<ShopReview> {
  const response = await apiClient.post<ApiResponse<ShopReview>>('/shop-reviews', input);
  if (!response.data.data) throw new Error('ส่งรีวิวร้านค้าไม่สำเร็จ');
  return response.data.data;
}

export async function updateShopReview(
  id: string,
  input: { rating: number; comment: string },
): Promise<ShopReview> {
  const response = await apiClient.patch<ApiResponse<ShopReview>>(`/shop-reviews/${id}`, input);
  if (!response.data.data) throw new Error('แก้ไขรีวิวร้านค้าไม่สำเร็จ');
  return response.data.data;
}

export async function deleteShopReview(id: string): Promise<void> {
  await apiClient.delete(`/shop-reviews/${id}`);
}
