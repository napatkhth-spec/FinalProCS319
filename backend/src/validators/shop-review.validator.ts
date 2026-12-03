import { z } from 'zod';

export const createShopReviewSchema = z
  .object({
    orderId: z.uuid(),
    rating: z.number().int().min(1).max(5),
    comment: z.string().trim().min(1).max(2000),
  })
  .strict();

export const updateShopReviewSchema = z
  .object({
    rating: z.number().int().min(1).max(5).optional(),
    comment: z.string().trim().min(1).max(2000).optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, 'At least one field is required');

export const shopReviewListQuerySchema = z
  .object({
    farmerId: z.uuid(),
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(50).default(10),
  })
  .strict();

export type CreateShopReviewInput = z.infer<typeof createShopReviewSchema>;
export type UpdateShopReviewInput = z.infer<typeof updateShopReviewSchema>;
export type ShopReviewListQuery = z.infer<typeof shopReviewListQuerySchema>;
