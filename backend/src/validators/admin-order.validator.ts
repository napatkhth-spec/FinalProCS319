import { OrderStatus } from '../generated/prisma/enums.js';
import { z } from 'zod';

const dateSchema = z.iso.date();

export const adminOrderListQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(50).default(10),
    search: z.string().trim().max(120).optional(),
    status: z.enum(OrderStatus).optional(),
    dateFrom: dateSchema.optional(),
    dateTo: dateSchema.optional(),
  })
  .strict()
  .refine(
    ({ dateFrom, dateTo }) => !dateFrom || !dateTo || dateFrom <= dateTo,
    { message: 'dateFrom must not be after dateTo', path: ['dateFrom'] },
  );

export type AdminOrderListQuery = z.infer<typeof adminOrderListQuerySchema>;
