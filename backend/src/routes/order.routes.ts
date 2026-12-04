import { Router } from 'express';
import {
  createOrderHandler,
  confirmOrderDeliveryHandler,
  getOrderHandler,
  listAdminBuyerOrdersHandler,
  listAdminIncomingOrdersHandler,
  listIncomingOrdersHandler,
  listOrdersHandler,
  updateOrderStatusHandler,
} from '../controllers/order.controller.js';
import { requireAccessToken, requireRoles } from '../middlewares/auth.middleware.js';
import { validateBody } from '../middlewares/validate.middleware.js';
import { createOrderSchema, updateOrderStatusSchema } from '../validators/order.validator.js';

export const orderRouter = Router();
export const adminOrderRouter = Router();

adminOrderRouter.use(requireAccessToken, requireRoles('ADMIN'));
adminOrderRouter.get('/incoming', listAdminIncomingOrdersHandler);
adminOrderRouter.get('/buyer', listAdminBuyerOrdersHandler);

orderRouter.use(requireAccessToken);
orderRouter.get('/incoming', requireRoles('FARMER'), listIncomingOrdersHandler);
orderRouter.get('/', requireRoles('BUYER', 'FARMER', 'ADMIN'), listOrdersHandler);
orderRouter.get('/:id', requireRoles('BUYER', 'FARMER', 'ADMIN'), getOrderHandler);
orderRouter.post('/', requireRoles('BUYER'), validateBody(createOrderSchema), createOrderHandler);
orderRouter.patch('/:id/confirm-delivery', requireRoles('BUYER'), confirmOrderDeliveryHandler);
orderRouter.patch(
  '/:id/status',
  requireRoles('BUYER', 'FARMER', 'ADMIN'),
  validateBody(updateOrderStatusSchema),
  updateOrderStatusHandler,
);
