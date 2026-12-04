export type AppRole = 'BUYER' | 'FARMER' | 'ADMIN';

export interface User {
  id: string;
  name: string;
  email: string;
  roles: AppRole[];
  farmerProfile: Pick<
    FarmerProfile,
    'id' | 'shopName' | 'description' | 'farmAddress' | 'province' | 'profileImage' | 'verificationStatus'
  > | null;
}
export interface AuthResponseData {
  accessToken: string;
  user: User;
}
export interface Category {
  id: string;
  name: string;
  description: string | null;
  imageUrl: string | null;
  parentId: string | null;
  parent?: Pick<Category, 'id' | 'name'> | null;
  _count?: { children: number; products: number };
}

export interface Product {
  id: string;
  name: string;
  description: string | null;
  price: number | string;
  stock: number;
  unit: string;
  status: 'ACTIVE' | 'INACTIVE' | 'OUT_OF_STOCK';
  sku: string | null;
  farmerId: string;
  categoryId: string;
  category?: Pick<Category, 'id' | 'name'>;
  farmer?: { id: string; shopName: string; province: string | null };
  images?: Array<{
    id: string;
    productId: string;
    url: string;
    mimeType: string | null;
    fileSize: number | null;
    isPrimary: boolean;
    sortOrder: number;
    createdAt: string;
  }>;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface Address {
  id: string;
  recipientName: string;
  phone: string;
  addressLine: string;
  subDistrict: string;
  district: string;
  province: string;
  postalCode: string;
  isDefault: boolean;
}

export interface FarmerProfile {
  id: string;
  userId: string;
  shopName: string;
  description: string | null;
  farmAddress: string | null;
  province: string | null;
  profileImage: string | null;
  verificationStatus: 'PENDING' | 'APPROVED' | 'REJECTED';
  _count?: { products: number; orders: number };
}

export interface PublicStorefront {
  id: string;
  shopName: string;
  description: string | null;
  province: string | null;
  profileImage: string | null;
  contactPhone: string | null;
  verificationStatus: 'APPROVED';
}

export interface StorefrontData {
  store: PublicStorefront;
  productCount: number;
  products: Product[];
  pagination: { page: number; pageSize: number; total: number };
  reviewSummary: ShopReviewSummary;
}

export interface ShopReviewSummary {
  averageRating: number;
  totalReviews: number;
  ratingDistribution: Record<'1' | '2' | '3' | '4' | '5', number>;
}

export interface ShopReview {
  id: string;
  rating: number;
  comment: string;
  createdAt: string;
  updatedAt: string;
  reviewerName: string;
  shopName: string;
}

export interface ShopReviewPage {
  items: ShopReview[];
  pagination: { page: number; pageSize: number; total: number };
}

export interface ShopReviewStatusEntry {
  orderId: string;
  status: Order['status'];
  review: Pick<ShopReview, 'id' | 'rating' | 'comment' | 'createdAt' | 'updatedAt'> | null;
}

export interface FarmerApproval {
  id: string;
  shopName: string;
  description: string | null;
  farmAddress: string | null;
  profileImage: string | null;
  verificationStatus: 'PENDING' | 'APPROVED' | 'REJECTED';
  createdAt: string;
  user: { id: string; fullName: string };
}

export interface Review {
  id: string;
  userId: string;
  productId: string;
  rating: number;
  comment: string | null;
  createdAt: string;
  user: { id: string; fullName: string };
}

export interface Order {
  id: string;
  orderNumber: string;
  status: 'PENDING' | 'CONFIRMED' | 'PROCESSING' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';
  deliveredAt?: string | null;
  subtotal: number | string;
  shippingFee: number | string;
  totalAmount: number | string;
  recipientName: string;
  recipientPhone: string;
  addressLine: string;
  subDistrict: string;
  district: string;
  province: string;
  postalCode: string;
  note: string | null;
  createdAt: string;
  items: Array<{
    id: string;
    productName: string;
    unitPrice: number | string;
    quantity: number;
    subtotal: number | string;
  }>;
  payments: Array<{
    id: string;
    method: 'ONLINE' | 'COD';
    status: 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED';
    amount: number | string;
  }>;
  buyer: { id: string; fullName: string };
  farmer: { id: string; shopName: string };
}

export type AdminOrderView = 'incoming' | 'buyer';

export interface AdminOrderFilters {
  page: number;
  pageSize: number;
  search?: string;
  status?: Order['status'];
  dateFrom?: string;
  dateTo?: string;
}

export interface PaginatedOrders {
  items: Order[];
  pagination: { page: number; pageSize: number; total: number; totalPages: number };
}

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data?: T;
}
