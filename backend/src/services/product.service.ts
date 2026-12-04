import { Prisma } from '../generated/prisma/client.js';
import { FarmerVerificationStatus, ProductStatus } from '../generated/prisma/enums.js';
import { prisma } from '../config/database.js';
import { HttpError } from '../utils/http-error.js';
import type {
  CreateProductInput,
  ProductQueryInput,
  UpdateProductInput,
} from '../validators/product.validator.js';

const productInclude = {
  category: { select: { id: true, name: true } },
  farmer: { select: { id: true, shopName: true, province: true } },
  images: {
    where: { imageData: { not: null } },
    orderBy: { sortOrder: 'asc' as const },
    select: {
      id: true,
      productId: true,
      isPrimary: true,
      sortOrder: true,
      createdAt: true,
      mimeType: true,
      fileSize: true,
    },
  },
  _count: { select: { reviews: true } },
} satisfies Prisma.ProductInclude;

function withImageUrls<T extends { id: string; images: Array<{ id: string; productId: string }> }>(
  product: T,
) {
  return {
    ...product,
    images: product.images.map((image) => ({
      ...image,
      url: `/products/${image.productId}/images/${image.id}/content`,
    })),
  };
}

function mapProductError(error: unknown): never {
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
    throw new HttpError(409, 'The product SKU is already in use');
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2003') {
    throw new HttpError(400, 'The selected category is not available');
  }
  throw error;
}

export async function listProducts(query: ProductQueryInput) {
  const where: Prisma.ProductWhereInput = {
    status: { in: [ProductStatus.ACTIVE, ProductStatus.OUT_OF_STOCK] },
    ...(query.categoryId ? { categoryId: query.categoryId } : {}),
    ...(query.farmerId ? { farmerId: query.farmerId } : {}),
    ...(query.search ? { name: { contains: query.search, mode: 'insensitive' } } : {}),
    ...(query.province ? { farmer: { is: { province: query.province } } } : {}),
  };
  const [items, total] = await prisma.$transaction([
    prisma.product.findMany({
      where,
      include: productInclude,
      orderBy: { createdAt: 'desc' },
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
    }),
    prisma.product.count({ where }),
  ]);
  return {
    items: items.map(withImageUrls),
    pagination: { page: query.page, pageSize: query.pageSize, total },
  };
}

export async function listMyProducts(userId: string) {
  const profile = await prisma.farmerProfile.findUnique({ where: { userId }, select: { id: true } });
  if (!profile) throw new HttpError(404, 'Farmer profile not found');
  const products = await prisma.product.findMany({
    where: { farmerId: profile.id },
    include: productInclude,
    orderBy: { updatedAt: 'desc' },
  });
  return products.map(withImageUrls);
}

export async function getProduct(id: string) {
  const product = await prisma.product.findFirst({
    where: { id, status: { not: ProductStatus.INACTIVE } },
    include: productInclude,
  });
  if (!product) throw new HttpError(404, 'Product not found');
  return withImageUrls(product);
}

async function approvedFarmerId(userId: string): Promise<string> {
  const profile = await prisma.farmerProfile.findUnique({
    where: { userId },
    select: { id: true, verificationStatus: true },
  });
  if (!profile || profile.verificationStatus !== FarmerVerificationStatus.APPROVED) {
    throw new HttpError(403, 'An approved farmer profile is required to manage products');
  }
  return profile.id;
}

export async function createProduct(userId: string, input: CreateProductInput) {
  const farmerId = await approvedFarmerId(userId);
  try {
    const { sku, ...fields } = input;
    const product = await prisma.product.create({
      data: { ...fields, sku: sku || null, farmerId },
      include: productInclude,
    });
    return withImageUrls(product);
  } catch (error) {
    mapProductError(error);
  }
}

export async function updateProduct(userId: string, id: string, input: UpdateProductInput) {
  const farmerId = await approvedFarmerId(userId);
  const existing = await prisma.product.findFirst({ where: { id, farmerId }, select: { id: true } });
  if (!existing) throw new HttpError(404, 'Product not found');
  const { sku, ...fields } = input;
  try {
    const product = await prisma.product.update({
      where: { id },
      data: { ...fields, ...(sku !== undefined ? { sku: sku || null } : {}) },
      include: productInclude,
    });
    return withImageUrls(product);
  } catch (error) {
    mapProductError(error);
  }
}

export async function archiveProduct(userId: string, id: string) {
  const farmerId = await approvedFarmerId(userId);
  const result = await prisma.product.updateMany({
    where: { id, farmerId },
    data: { status: ProductStatus.INACTIVE },
  });
  if (result.count === 0) throw new HttpError(404, 'Product not found');
  return { id, status: ProductStatus.INACTIVE };
}

export async function hardDeleteProduct(userId: string, id: string) {
  const farmerId = await approvedFarmerId(userId);

  try {
    return await prisma.$transaction(
      async (transaction) => {
        const product = await transaction.product.findFirst({
          where: { id, farmerId },
          select: { id: true },
        });
        if (!product) throw new HttpError(404, 'Product not found');

        const [orderItemCount, reviewCount, cartItemCount] = await Promise.all([
          transaction.orderItem.count({ where: { productId: id } }),
          transaction.review.count({ where: { productId: id } }),
          transaction.cartItem.count({ where: { productId: id } }),
        ]);

        if (orderItemCount > 0 || reviewCount > 0) {
          throw new HttpError(
            409,
            'สินค้านี้มีประวัติคำสั่งซื้อหรือรีวิว จึงไม่สามารถลบถาวรได้ กรุณาเก็บเข้าคลังแทน',
            'PRODUCT_HAS_HISTORY',
          );
        }
        if (cartItemCount > 0) {
          throw new HttpError(
            409,
            'สินค้านี้ยังอยู่ในตะกร้าของผู้ใช้ จึงไม่สามารถลบถาวรได้ กรุณาเก็บเข้าคลังแทน',
            'PRODUCT_IN_CART',
          );
        }

        await transaction.productImage.deleteMany({ where: { productId: id } });
        await transaction.product.delete({ where: { id } });
        return { id };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2003') {
      throw new HttpError(
        409,
        'สินค้านี้มีข้อมูลอ้างอิงที่ต้องเก็บไว้ จึงไม่สามารถลบถาวรได้ กรุณาเก็บเข้าคลังแทน',
        'PRODUCT_HAS_HISTORY',
      );
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2034') {
      throw new HttpError(409, 'ข้อมูลสินค้ามีการเปลี่ยนแปลง กรุณาตรวจสอบรายการแล้วลองใหม่', 'PRODUCT_CHANGED');
    }
    throw error;
  }
}
