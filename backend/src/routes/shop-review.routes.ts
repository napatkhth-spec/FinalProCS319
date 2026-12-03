import { Router } from 'express';
import {
  createShopReviewHandler,
  deleteShopReviewHandler,
  listBuyerShopReviewStatusesHandler,
  listShopReviewsHandler,
  updateShopReviewHandler,
} from '../controllers/shop-review.controller.js';
import { requireAccessToken, requireRoles } from '../middlewares/auth.middleware.js';
import { validateBody } from '../middlewares/validate.middleware.js';
import {
  createShopReviewSchema,
  updateShopReviewSchema,
} from '../validators/shop-review.validator.js';

export const shopReviewRouter = Router();

shopReviewRouter.get('/', listShopReviewsHandler);
shopReviewRouter.get(
  '/order-status',
  requireAccessToken,
  requireRoles('BUYER'),
  listBuyerShopReviewStatusesHandler,
);
shopReviewRouter.post(
  '/',
  requireAccessToken,
  requireRoles('BUYER'),
  validateBody(createShopReviewSchema),
  createShopReviewHandler,
);
shopReviewRouter.patch(
  '/:id',
  requireAccessToken,
  requireRoles('BUYER'),
  validateBody(updateShopReviewSchema),
  updateShopReviewHandler,
);
shopReviewRouter.delete('/:id', requireAccessToken, requireRoles('BUYER'), deleteShopReviewHandler);
