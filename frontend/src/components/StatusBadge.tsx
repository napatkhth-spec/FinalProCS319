import type { FarmerProfile, Order, Product } from '../types';

export type StatusKind = 'farmer' | 'product' | 'order' | 'payment';
type FarmerStatus = FarmerProfile['verificationStatus'];
type ProductStatus = Product['status'];
type OrderStatus = Order['status'];
type PaymentStatus = Order['payments'][number]['status'];

interface StatusValues {
  farmer: FarmerStatus;
  product: ProductStatus;
  order: OrderStatus;
  payment: PaymentStatus;
}

const statusAppearance: {
  [Kind in StatusKind]: Record<StatusValues[Kind], { label: string; className: string }>;
} = {
  farmer: {
    PENDING: { label: 'รอตรวจสอบ', className: 'bg-amber-100 text-amber-900' },
    APPROVED: { label: 'อนุมัติแล้ว', className: 'bg-green-100 text-green-900' },
    REJECTED: { label: 'ไม่อนุมัติ', className: 'bg-red-100 text-red-900' },
  },
  product: {
    ACTIVE: { label: 'พร้อมจำหน่าย', className: 'bg-green-100 text-green-900' },
    INACTIVE: { label: 'เก็บเข้าคลัง', className: 'bg-stone-100 text-stone-700' },
    OUT_OF_STOCK: { label: 'สินค้าหมด', className: 'bg-amber-100 text-amber-900' },
  },
  order: {
    PENDING: { label: 'รอยืนยันคำสั่งซื้อ', className: 'bg-amber-100 text-amber-900' },
    CONFIRMED: { label: 'ยืนยันแล้ว', className: 'bg-sky-100 text-sky-900' },
    PROCESSING: { label: 'กำลังเตรียมสินค้า', className: 'bg-sky-100 text-sky-900' },
    SHIPPED: { label: 'จัดส่งแล้ว', className: 'bg-indigo-100 text-indigo-900' },
    DELIVERED: { label: 'ส่งถึงแล้ว', className: 'bg-green-100 text-green-900' },
    CANCELLED: { label: 'ยกเลิกแล้ว', className: 'bg-stone-200 text-stone-800' },
  },
  payment: {
    PENDING: { label: 'รอชำระเงิน', className: 'bg-amber-100 text-amber-900' },
    PAID: { label: 'ชำระแล้ว', className: 'bg-green-100 text-green-900' },
    FAILED: { label: 'ชำระไม่สำเร็จ', className: 'bg-red-100 text-red-900' },
    REFUNDED: { label: 'คืนเงินแล้ว', className: 'bg-violet-100 text-violet-900' },
  },
};

export function getStatusLabel<Kind extends StatusKind>(
  kind: Kind,
  status: StatusValues[Kind],
): string {
  return statusAppearance[kind][status].label;
}

export function StatusBadge<Kind extends StatusKind>({
  kind,
  status,
  paymentMethod,
}: {
  kind: Kind;
  status: StatusValues[Kind];
  paymentMethod?: 'COD' | 'ONLINE';
}) {
  const baseAppearance = statusAppearance[kind][status];
  const appearance = kind === 'payment' && status === 'PENDING' && paymentMethod === 'COD'
    ? { ...baseAppearance, label: 'รอเก็บเงิน' }
    : baseAppearance;

  return (
    <span
      className={`status-pill ${appearance.className}`}
    >
      {appearance.label}
    </span>
  );
}
