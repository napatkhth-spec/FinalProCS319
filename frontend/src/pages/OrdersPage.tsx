import { useState } from 'react';
import { Link } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ClipboardList, PackageCheck } from 'lucide-react';
import { ConfirmationModal } from '../components/ConfirmationModal';
import { StatusBadge, getStatusLabel } from '../components/StatusBadge';
import { listOrders, updateOrderStatus } from '../features/orders/order.service';
import { useAuthStore } from '../stores/auth.store';
import { useNotificationStore } from '../stores/notification.store';
import type { Order } from '../types';
import { PageHeader } from '../components/PageHeader';

const farmerNextStatus: Partial<Record<Order['status'], Order['status']>> = {
  PENDING: 'CONFIRMED',
  CONFIRMED: 'PROCESSING',
  PROCESSING: 'SHIPPED',
  SHIPPED: 'DELIVERED',
};

function formatDate(date: string) {
  return new Intl.DateTimeFormat('th-TH', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(date));
}

export function OrdersPage() {
  const user = useAuthStore((state) => state.user);
  const queryClient = useQueryClient();
  const [orderToCancel, setOrderToCancel] = useState<Pick<Order, 'id' | 'orderNumber'> | null>(null);
  const orders = useQuery({ queryKey: ['orders'], queryFn: listOrders });
  const updateMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: Order['status'] }) => updateOrderStatus(id, status),
    onSuccess: async (order) => {
      if (order.status === 'CANCELLED') setOrderToCancel(null);
      await queryClient.invalidateQueries({ queryKey: ['orders'] });
      useNotificationStore
        .getState()
        .notify('success', 'อัปเดตคำสั่งซื้อแล้ว', `สถานะ: ${getStatusLabel('order', order.status)}`);
    },
    onError: () => {
      useNotificationStore
        .getState()
        .notify('error', 'อัปเดตคำสั่งซื้อไม่สำเร็จ', 'ไม่สามารถเปลี่ยนสถานะคำสั่งซื้อได้ กรุณาลองอีกครั้ง');
    },
  });

  return (
    <section className="page-shell page-shell--narrow">
      <PageHeader eyebrow="ติดตามการซื้อของคุณ" title="คำสั่งซื้อ" description="ตรวจสอบสถานะและรายละเอียดคำสั่งซื้อของคุณ" />

      {orders.isPending ? (
        <div role="status" className="surface p-8 text-center text-muted">
          กำลังโหลดคำสั่งซื้อ…
        </div>
      ) : orders.isError ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
          <p role="alert" className="text-red-800">
            โหลดคำสั่งซื้อไม่สำเร็จ
          </p>
          <button
            type="button"
            onClick={() => void orders.refetch()}
            disabled={orders.isFetching}
            className="button-primary mt-3"
          >
            {orders.isFetching ? 'กำลังโหลด…' : 'ลองอีกครั้ง'}
          </button>
        </div>
      ) : orders.data.length === 0 ? (
        <div className="surface px-5 py-14 text-center">
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-forest-50 text-forest-800">
            <ClipboardList size={30} aria-hidden="true" />
          </span>
          <h2 className="mt-4 text-xl font-semibold text-stone-900">ยังไม่มีคำสั่งซื้อ</h2>
          <p className="mt-2 text-sm text-stone-600">เมื่อคุณสั่งซื้อสินค้า รายการและสถานะจะแสดงที่นี่</p>
          <Link
            to="/products"
            className="button-primary mt-5"
          >
            เลือกชมสินค้า
          </Link>
        </div>
      ) : (
        <div className="space-y-5">
          {orders.data.map((order) => {
            const next = farmerNextStatus[order.status];
            const isBuyer = order.buyer.id === user?.id;

            return (
              <article
                key={order.id}
                className="overflow-hidden rounded-[1.35rem] border border-line bg-white shadow-card"
              >
                <header className="flex flex-col gap-3 border-b border-line bg-[#f6f8f3] p-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                  <div className="min-w-0">
                    <p className="text-xs font-medium uppercase tracking-wide text-stone-500">เลขคำสั่งซื้อ</p>
                    <h2 className="mt-1 break-all text-lg font-bold text-stone-900">{order.orderNumber}</h2>
                    <p className="mt-1 text-sm text-stone-600">สั่งซื้อเมื่อ {formatDate(order.createdAt)}</p>
                  </div>
                  <StatusBadge kind="order" status={order.status} />
                </header>

                <div className="space-y-5 p-4 sm:p-5">
                  <div className="flex items-center gap-2 text-sm text-stone-600">
                    <PackageCheck size={17} className="shrink-0 text-green-800" aria-hidden="true" />
                    <span className="min-w-0 break-words">ร้าน {order.farmer.shopName}</span>
                  </div>

                  <section aria-label="รายการสินค้า">
                    <ul className="divide-y divide-stone-100 rounded-xl border border-stone-100">
                      {order.items.map((item) => (
                        <li
                          key={item.id}
                          className="flex flex-wrap items-start justify-between gap-2 p-3 sm:px-4"
                        >
                          <span className="min-w-0 flex-1 text-sm text-stone-800">
                            {item.productName} <span className="text-stone-500">× {item.quantity}</span>
                          </span>
                          <span className="shrink-0 text-sm font-medium tabular-nums text-stone-800">
                            ฿{Number(item.subtotal).toFixed(2)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </section>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="min-w-0 rounded-xl bg-stone-50 p-3 sm:p-4">
                      <h3 className="text-sm font-semibold text-stone-900">ที่อยู่จัดส่ง</h3>
                      <p className="mt-1 break-words text-sm leading-6 text-stone-600">
                        {order.recipientName} · {order.recipientPhone}
                        <br />
                        {order.addressLine} แขวง/ตำบล {order.subDistrict} เขต/อำเภอ {order.district}{' '}
                        {order.province} {order.postalCode}
                      </p>
                    </div>
                    <div className="min-w-0 rounded-xl bg-stone-50 p-3 sm:p-4">
                      <h3 className="text-sm font-semibold text-stone-900">การชำระเงิน</h3>
                      {order.payments.length === 0 ? (
                        <p className="mt-1 text-sm text-stone-600">ยังไม่มีข้อมูลการชำระเงิน</p>
                      ) : (
                        <div className="mt-2 space-y-2">
                          {order.payments.map((payment) => (
                            <div
                              key={payment.id}
                              className="flex flex-wrap items-center justify-between gap-2 text-sm"
                            >
                              <span className="text-stone-600">
                                {payment.method === 'COD' ? 'เก็บเงินปลายทาง' : 'ชำระออนไลน์'} · ฿
                                {Number(payment.amount).toFixed(2)}
                              </span>
                              <StatusBadge kind="payment" status={payment.status} />
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col gap-3 border-t border-stone-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-baseline justify-between gap-3 sm:justify-start">
                      <span className="text-sm text-stone-600">ยอดรวมคำสั่งซื้อ</span>
                      <strong className="text-xl font-extrabold tabular-nums text-forest-900">
                        ฿{Number(order.totalAmount).toFixed(2)}
                      </strong>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {isBuyer && order.status === 'PENDING' && (
                        <button
                          type="button"
                          disabled={updateMutation.isPending}
                          onClick={() => setOrderToCancel({ id: order.id, orderNumber: order.orderNumber })}
                          className="min-h-11 rounded-lg border border-red-300 px-4 py-2 text-sm font-medium text-red-700 transition hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 disabled:opacity-50"
                        >
                          ยกเลิกคำสั่งซื้อ
                        </button>
                      )}
                      {user?.roles.includes('FARMER') && next && (
                        <button
                          type="button"
                          disabled={updateMutation.isPending}
                          onClick={() => updateMutation.mutate({ id: order.id, status: next })}
                          className="button-primary min-h-11 text-sm disabled:opacity-60"
                        >
                          {updateMutation.isPending && updateMutation.variables?.id === order.id
                            ? 'กำลังอัปเดต…'
                            : `เปลี่ยนเป็น ${getStatusLabel('order', next)}`}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {orderToCancel && (
        <ConfirmationModal
          title="ยืนยันยกเลิกคำสั่งซื้อ"
          description={`ต้องการยกเลิกคำสั่งซื้อ ${orderToCancel.orderNumber} ใช่หรือไม่?`}
          confirmLabel="ยืนยันยกเลิก"
          pendingLabel="กำลังยกเลิก…"
          isPending={updateMutation.isPending}
          onCancel={() => setOrderToCancel(null)}
          onConfirm={() => updateMutation.mutate({ id: orderToCancel.id, status: 'CANCELLED' })}
        />
      )}
    </section>
  );
}
