import { Prisma } from '../generated/prisma/client.js';
import { FarmerVerificationStatus, OrderStatus } from '../generated/prisma/enums.js';
import { prisma } from '../config/database.js';
import { HttpError } from '../utils/http-error.js';
import type {
  CreateShopReviewInput,
  ShopReviewListQuery,
  UpdateShopReviewInput,
} from '../validators/shop-review.validator.js';

const publicReviewSelect = {
  id: true,
  rating: true,
  comment: true,
  createdAt: true,
  updatedAt: true,
  order: {
    select: {
      buyer: { select: { fullName: true } },
      farmer: { select: { shopName: true } },
    },
  },
} satisfies Prisma.ShopReviewSelect;

function publicReview(review: Prisma.ShopReviewGetPayload<{ select: typeof publicReviewSelect }>) {
  return {
    id: review.id,
    rating: review.rating,
    comment: review.comment,
    createdAt: review.createdAt,
    updatedAt: review.updatedAt,
    reviewerName: review.order.buyer.fullName,
    shopName: review.order.farmer.shopName,
  };
}

export async function getShopReviewSummary(farmerId: string) {
  const groups = await prisma.shopReview.groupBy({
    by: ['rating'],
    where: { order: { farmerId } },
    _count: { _all: true },
  });
  const ratingDistribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  let totalReviews = 0;
  let weightedRating = 0;
  for (const group of groups) {
    const count = group._count._all;
    ratingDistribution[group.rating as 1 | 2 | 3 | 4 | 5] = count;
    totalReviews += count;
    weightedRating += group.rating * count;
  }
  return {
    averageRating: totalReviews === 0 ? 0 : Math.round((weightedRating / totalReviews) * 10) / 10,
    totalReviews,
    ratingDistribution,
  };
}

export async function listShopReviews({ farmerId, page, pageSize }: ShopReviewListQuery) {
  const store = await prisma.farmerProfile.findFirst({
    where: { id: farmerId, verificationStatus: FarmerVerificationStatus.APPROVED },
    select: { id: true },
  });
  if (!store) throw new HttpError(404, 'Store not found');

  const where: Prisma.ShopReviewWhereInput = { order: { farmerId } };
  const [reviews, total] = await prisma.$transaction([
    prisma.shopReview.findMany({
      where,
      select: publicReviewSelect,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.shopReview.count({ where }),
  ]);
  return {
    items: reviews.map(publicReview),
    pagination: { page, pageSize, total },
  };
}

export async function listBuyerShopReviewStatuses(userId: string) {
  const orders = await prisma.order.findMany({
    where: { buyerId: userId },
    select: {
      id: true,
      status: true,
      shopReview: {
        select: { id: true, rating: true, comment: true, createdAt: true, updatedAt: true },
      },
    },
    orderBy: { createdAt: 'desc' },
  });
  return orders.map(({ id, status, shopReview }) => ({ orderId: id, status, review: shopReview }));
}

export async function createShopReview(userId: string, input: CreateShopReviewInput) {
  const order = await prisma.order.findUnique({
    where: { id: input.orderId },
    select: { id: true, buyerId: true, status: true, shopReview: { select: { id: true } } },
  });
  if (!order) throw new HttpError(404, 'Order not found');
  if (order.buyerId !== userId) throw new HttpError(403, 'Only the order buyer can review this store');
  if (order.status !== OrderStatus.DELIVERED) {
    throw new HttpError(409, 'Only delivered orders can be reviewed');
  }
  if (order.shopReview) throw new HttpError(409, 'This order already has a shop review');

  try {
    const now = new Date();
    const review = await prisma.shopReview.create({
      data: { ...input, createdAt: now, updatedAt: now },
      select: publicReviewSelect,
    });
    return publicReview(review);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new HttpError(409, 'This order already has a shop review');
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2003') {
      throw new HttpError(404, 'Order not found');
    }
    throw error;
  }
}

async function getOwnedShopReview(userId: string, reviewId: string) {
  const review = await prisma.shopReview.findUnique({
    where: { id: reviewId },
    select: { id: true, order: { select: { buyerId: true } } },
  });
  if (!review) throw new HttpError(404, 'Shop review not found');
  if (review.order.buyerId !== userId) throw new HttpError(403, 'Only the review owner can manage this review');
  return review;
}

export async function updateShopReview(
  userId: string,
  reviewId: string,
  input: UpdateShopReviewInput,
) {
  await getOwnedShopReview(userId, reviewId);
  try {
    const updated = await prisma.shopReview.update({
      where: { id: reviewId },
      data: input,
      select: publicReviewSelect,
    });
    return publicReview(updated);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
      throw new HttpError(404, 'Shop review not found');
    }
    throw error;
  }
}

export async function deleteShopReview(userId: string, reviewId: string) {
  await getOwnedShopReview(userId, reviewId);
  try {
    await prisma.shopReview.delete({ where: { id: reviewId }, select: { id: true } });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
      throw new HttpError(404, 'Shop review not found');
    }
    throw error;
  }
}
