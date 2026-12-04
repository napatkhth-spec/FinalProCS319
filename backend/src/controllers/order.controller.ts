import type { RequestHandler } from 'express';
import {
  createOrder,
  confirmOrderDelivery,
  getOrder,
  listIncomingOrders,
  listAdminOrders,
  listOrders,
  updateOrderStatus,
} from '../services/order.service.js';
import type { AppRole } from '../generated/prisma/enums.js';
import type { CreateOrderInput, UpdateOrderStatusInput } from '../validators/order.validator.js';
import { HttpError } from '../utils/http-error.js';
import { adminOrderListQuerySchema } from '../validators/admin-order.validator.js';

function orderId(value: unknown): string {
  if (
    typeof value !== 'string' ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)
  ) {
    throw new HttpError(400, 'Invalid order id');
  }
  return value;
}

function identity(request: Parameters<RequestHandler>[0]) {
  if (!request.appUser) throw new HttpError(401, 'Authentication is required');
  return { userId: request.appUser.id, roles: request.appUser.roles as AppRole[] };
}

export const listOrdersHandler: RequestHandler = async (request, response) => {
  const { userId } = identity(request);
  response.json({ success: true, data: await listOrders(userId) });
};

function adminOrderQuery(request: Parameters<RequestHandler>[0]) {
  const result = adminOrderListQuerySchema.safeParse(request.query);
  if (!result.success) throw new HttpError(400, 'Invalid admin order filters');
  return result.data;
}

export const listAdminIncomingOrdersHandler: RequestHandler = async (request, response) => {
  response.json({ success: true, data: await listAdminOrders(adminOrderQuery(request)) });
};

export const listAdminBuyerOrdersHandler: RequestHandler = async (request, response) => {
  response.json({ success: true, data: await listAdminOrders(adminOrderQuery(request)) });
};

export const listIncomingOrdersHandler: RequestHandler = async (request, response) => {
  identity(request);
  const farmerProfileId = request.appUser?.farmerProfile?.id;
  if (!farmerProfileId) throw new HttpError(403, 'Farmer profile is required');
  response.json({ success: true, data: await listIncomingOrders(farmerProfileId) });
};

export const getOrderHandler: RequestHandler = async (request, response) => {
  const { userId } = identity(request);
  response.json({ success: true, data: await getOrder(userId, orderId(request.params.id)) });
};

export const createOrderHandler: RequestHandler = async (request, response) => {
  const { userId } = identity(request);
  response.status(201).json({
    success: true,
    data: await createOrder(userId, request.body as CreateOrderInput),
  });
};

export const updateOrderStatusHandler: RequestHandler = async (request, response) => {
  const { userId, roles } = identity(request);
  response.json({
    success: true,
    data: await updateOrderStatus(
      userId,
      roles,
      orderId(request.params.id),
      request.body as UpdateOrderStatusInput,
    ),
  });
};

export const confirmOrderDeliveryHandler: RequestHandler = async (request, response) => {
  const { userId } = identity(request);
  response.json({ success: true, data: await confirmOrderDelivery(userId, orderId(request.params.id)) });
};
