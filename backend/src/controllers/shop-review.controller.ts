import type { RequestHandler } from 'express';
import { z } from 'zod';
import {
  createShopReview,
  deleteShopReview,
  listBuyerShopReviewStatuses,
  listShopReviews,
  updateShopReview,
} from '../services/shop-review.service.js';
import {
  shopReviewListQuerySchema,
  type CreateShopReviewInput,
  type UpdateShopReviewInput,
} from '../validators/shop-review.validator.js';
import { HttpError } from '../utils/http-error.js';

function reviewId(value: unknown) {
  const result = z.uuid().safeParse(value);
  if (!result.success) throw new HttpError(400, 'Invalid shop review id');
  return result.data;
}

export const listShopReviewsHandler: RequestHandler = async (request, response) => {
  const query = shopReviewListQuerySchema.safeParse(request.query);
  if (!query.success) throw new HttpError(400, 'A valid farmerId and pagination are required');
  response.json({ success: true, data: await listShopReviews(query.data) });
};

export const listBuyerShopReviewStatusesHandler: RequestHandler = async (request, response) => {
  if (!request.appUser) throw new HttpError(401, 'Authentication is required');
  response.json({ success: true, data: await listBuyerShopReviewStatuses(request.appUser.id) });
};

export const createShopReviewHandler: RequestHandler = async (request, response) => {
  if (!request.appUser) throw new HttpError(401, 'Authentication is required');
  response.status(201).json({
    success: true,
    data: await createShopReview(request.appUser.id, request.body as CreateShopReviewInput),
  });
};

export const updateShopReviewHandler: RequestHandler = async (request, response) => {
  if (!request.appUser) throw new HttpError(401, 'Authentication is required');
  response.json({
    success: true,
    data: await updateShopReview(
      request.appUser.id,
      reviewId(request.params.id),
      request.body as UpdateShopReviewInput,
    ),
  });
};

export const deleteShopReviewHandler: RequestHandler = async (request, response) => {
  if (!request.appUser) throw new HttpError(401, 'Authentication is required');
  await deleteShopReview(request.appUser.id, reviewId(request.params.id));
  response.json({ success: true });
};
