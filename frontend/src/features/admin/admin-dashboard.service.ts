import { apiClient } from '../../lib/axios';
import type { ApiResponse } from '../../types';

export interface AdminDashboardSummary {
  userCount: number;
  farmerCount: number;
  activeProductCount: number;
  orderCount: number;
  pendingOrderCount: number;
}

export async function getAdminDashboardSummary(): Promise<AdminDashboardSummary> {
  const response = await apiClient.get<ApiResponse<AdminDashboardSummary>>('/admin/dashboard/summary');
  if (!response.data.data) throw new Error('โหลดภาพรวมระบบไม่สำเร็จ');
  return response.data.data;
}
