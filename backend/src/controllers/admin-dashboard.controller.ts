import type { RequestHandler } from 'express';
import { OrderStatus, ProductStatus } from '../generated/prisma/enums.js';
import { prisma } from '../config/database.js';

export const getAdminDashboardSummary: RequestHandler = async (_request, response) => {
  const [userCount, farmerCount, activeProductCount, orderCount, pendingOrderCount] = await Promise.all([
    prisma.user.count(),
    prisma.farmerProfile.count(),
    prisma.product.count({ where: { status: ProductStatus.ACTIVE } }),
    prisma.order.count(),
    prisma.order.count({ where: { status: OrderStatus.PENDING } }),
  ]);

  response.json({
    success: true,
    data: { userCount, farmerCount, activeProductCount, orderCount, pendingOrderCount },
  });
};
