import { useState } from 'react';
import { Link } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Clipboard, ClipboardList, PackageCheck } from 'lucide-react';
import { ConfirmationModal } from '../components/ConfirmationModal';
import { StatusBadge, getStatusLabel } from '../components/StatusBadge';
import {
  confirmOrderDelivery,
  listIncomingOrders,
  listOrders,
  updateOrderStatus,
} from '../features/orders/order.service';
import { useAuthStore } from '../stores/auth.store';
import { useNotificationStore } from '../stores/notification.store';
import type { Order } from '../types';
import { PageHeader } from '../components/PageHeader';
import { ShopReviewModal } from '../features/reviews/ShopReviewModal';
import { listMyShopReviewStatuses } from '../features/reviews/shop-review.service';
import type { ShopReviewStatusEntry } from '../types';
import { getShopReviewAction } from '../features/reviews/shop-review-logic';
import { OrderStatusTimeline } from '../components/OrderStatusTimeline';
import { canBuyerConfirmDelivery } from '../features/orders/delivery-logic';

const farmerNextStatus: Partial<Record<Order['status'], Order['status']>> = {
  PENDING: 'CONFIRMED',
  CONFIRMED: 'PROCESSING',
  PROCESSING: 'SHIPPED',
};

function formatDate(date: string) {
  return new Intl.DateTimeFormat('th-TH', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(date));
}

export function OrdersPage({ mode = 'purchases' }: { mode?: 'purchases' | 'incoming' }) {
  const user = useAuthStore((state) => state.user);
  const queryClient = useQueryClient();
  const [orderToCancel, setOrderToCancel] = useState<Pick<Order, 'id' | 'orderNumber'> | null>(null);
  const [orderToConfirmDelivery, setOrderToConfirmDelivery] = useState<Pick<
    Order,
    'id' | 'orderNumber'
  > | null>(null);
  const [orderToReview, setOrderToReview] = useState<Order | null>(null);
  const [copiedOrderId, setCopiedOrderId] = useState<string | null>(null);
  const hasBuyerRole = user?.roles.includes('BUYER') ?? false;
  const hasFarmerRole = user?.roles.includes('FARMER') ?? false;
  const showingIncoming = mode === 'incoming';
  const buyerOrders = useQuery({
    queryKey: ['orders', 'buyer', user?.id],
    queryFn: listOrders,
    enabled: !showingIncoming && Boolean(user?.id),
  });
  const incomingOrders = useQuery({
    queryKey: ['orders', 'incoming', user?.farmerProfile?.id],
    queryFn: listIncomingOrders,
    enabled: showingIncoming && hasFarmerRole && Boolean(user?.farmerProfile?.id),
  });
  const orders = showingIncoming ? incomingOrders : buyerOrders;
  const shopReviewStatuses = useQuery({
    queryKey: ['shop-review-order-status', user?.id],
    queryFn: listMyShopReviewStatuses,
    enabled: hasBuyerRole,
  });
  const reviewStatusByOrder = new Map((shopReviewStatuses.data ?? []).map((entry) => [entry.orderId, entry]));
  const updateMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: Order['status'] }) => updateOrderStatus(id, status),
    onSuccess: async (order) => {
      if (order.status === 'CANCELLED') setOrderToCancel(null);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['orders', 'buyer', user?.id] }),
        queryClient.invalidateQueries({ queryKey: ['orders', 'incoming', user?.farmerProfile?.id] }),
        queryClient.invalidateQueries({ queryKey: ['shop-review-order-status', user?.id] }),
      ]);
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
  const deliveryMutation = useMutation({
    mutationFn: (id: string) => confirmOrderDelivery(id),
    onSuccess: async (updatedOrder) => {
      setOrderToConfirmDelivery(null);
      queryClient.setQueryData<Order[]>(['orders', 'buyer', user?.id], (current) =>
        current?.map((order) => (order.id === updatedOrder.id ? updatedOrder : order)),
      );
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['orders', 'buyer', user?.id] }),
        queryClient.invalidateQueries({ queryKey: ['shop-review-order-status', user?.id] }),
      ]);
      useNotificationStore.getState().notify('success', 'ยืนยันรับสินค้าแล้ว', 'คุณสามารถรีวิวร้านค้าจากคำสั่งซื้อนี้ได้');
    },
    onError: () => {
      useNotificationStore
        .getState()
        .notify('error', 'ยืนยันรับสินค้าไม่สำเร็จ', 'ไม่สามารถยืนยันการรับสินค้าได้ กรุณาตรวจสอบสถานะแล้วลองอีกครั้ง');
    },
  });

  return (
    <section className="page-shell page-shell--narrow">
      <PageHeader
        eyebrow={showingIncoming ? 'จัดการคำสั่งซื้อจากลูกค้า' : 'ติดตามการซื้อของคุณ'}
        title="คำสั่งซื้อ"
        description={
          showingIncoming
            ? 'ดูคำสั่งซื้อสินค้าจากร้านของคุณและอัปเดตสถานะตามสิทธิ์'
            : 'ตรวจสอบสถานะและรายละเอียดคำสั่งซื้อของคุณ'
        }
      />

      {showingIncoming && !user?.farmerProfile?.id ? (
        <div role="alert" className="surface p-6 text-center text-red-800">
          ไม่พบข้อมูลร้านค้าสำหรับบัญชีนี้
        </div>
      ) : orders.isPending ? (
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
          <p className="mt-2 text-sm text-stone-600">
            {showingIncoming
              ? 'เมื่อมีลูกค้าสั่งสินค้าจากร้านของคุณ รายการจะแสดงที่นี่'
              : 'เมื่อคุณสั่งซื้อสินค้า รายการและสถานะจะแสดงที่นี่'}
          </p>
          <Link to="/products" className="button-primary mt-5">
            เลือกชมสินค้า
          </Link>
        </div>
      ) : (
        <div className="space-y-5">
          {orders.data.map((order) => {
            const next = farmerNextStatus[order.status];
            const ownsOrder = !showingIncoming && order.buyer.id === user?.id;
            const shopReview = reviewStatusByOrder.get(order.id)?.review ?? null;
            const shopReviewAction = getShopReviewAction(order.status, Boolean(shopReview));

            return (
              <article
                key={order.id}
                className="overflow-hidden rounded-[1.35rem] border border-line bg-white shadow-card"
              >
                <header className="flex flex-col gap-3 border-b border-line bg-[#f6f8f3] p-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                  <div className="min-w-0">
                    <p className="text-xs font-medium uppercase tracking-wide text-stone-500">เลขคำสั่งซื้อ</p>
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <h2 className="break-all text-lg font-bold text-stone-900">{order.orderNumber}</h2>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await navigator.clipboard.writeText(order.orderNumber);
                            setCopiedOrderId(order.id);
                            useNotificationStore
                              .getState()
                              .notify('success', 'คัดลอกเลขคำสั่งซื้อแล้ว', order.orderNumber);
                          } catch {
                            useNotificationStore
                              .getState()
                              .notify('error', 'คัดลอกไม่สำเร็จ', 'เบราว์เซอร์ไม่อนุญาตให้คัดลอกในขณะนี้');
                          }
                        }}
                        aria-label={`คัดลอกเลขคำสั่งซื้อ ${order.orderNumber}`}
                        className="inline-flex min-h-9 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-forest-800 hover:bg-forest-50 focus-visible:outline-2 focus-visible:outline-forest-700"
                      >
                        <Clipboard size={14} aria-hidden="true" />
                        {copiedOrderId === order.id ? 'คัดลอกแล้ว' : 'คัดลอก'}
                      </button>
                    </div>
                    <p className="mt-1 text-sm text-stone-600">สั่งซื้อเมื่อ {formatDate(order.createdAt)}</p>
                  </div>
                  <StatusBadge kind="order" status={order.status} />
                </header>

                <div className="space-y-5 p-4 sm:p-5">
                  <div className="flex items-center gap-2 text-sm text-stone-600">
                    <PackageCheck size={17} className="shrink-0 text-green-800" aria-hidden="true" />
                    <span className="min-w-0 break-words">ร้าน {order.farmer.shopName}</span>
                  </div>

                  <OrderStatusTimeline status={order.status} />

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
                              <StatusBadge
                                kind="payment"
                                status={payment.status}
                                paymentMethod={payment.method}
                              />
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col gap-3 border-t border-stone-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="grid min-w-52 gap-1 text-sm sm:text-right">
                      <span className="flex justify-between gap-4 text-stone-600 sm:justify-end">
                        <span>ค่าสินค้า</span>
                        <span className="tabular-nums">฿{Number(order.subtotal).toFixed(2)}</span>
                      </span>
                      <span className="flex justify-between gap-4 text-stone-600 sm:justify-end">
                        <span>ค่าจัดส่ง</span>
                        <span className="tabular-nums">฿{Number(order.shippingFee).toFixed(2)}</span>
                      </span>
                      <strong className="flex justify-between gap-4 text-lg font-extrabold tabular-nums text-forest-900 sm:justify-end">
                        <span>ยอดรวม</span>
                        <span>฿{Number(order.totalAmount).toFixed(2)}</span>
                      </strong>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {canBuyerConfirmDelivery(order.status, ownsOrder, hasBuyerRole) && (
                        <button
                          type="button"
                          disabled={deliveryMutation.isPending}
                          onClick={() =>
                            setOrderToConfirmDelivery({ id: order.id, orderNumber: order.orderNumber })
                          }
                          className="button-primary min-h-11 text-sm disabled:opacity-60"
                        >
                          ยืนยันได้รับสินค้า
                        </button>
                      )}
                      {ownsOrder && order.status === 'PENDING' && (
                        <button
                          type="button"
                          disabled={updateMutation.isPending}
                          onClick={() => setOrderToCancel({ id: order.id, orderNumber: order.orderNumber })}
                          className="min-h-11 rounded-lg border border-red-300 px-4 py-2 text-sm font-medium text-red-700 transition hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 disabled:opacity-50"
                        >
                          ยกเลิกคำสั่งซื้อ
                        </button>
                      )}
                      {hasBuyerRole &&
                        ownsOrder &&
                        shopReviewAction &&
                        (shopReviewStatuses.isPending ? (
                          <span role="status" className="min-h-11 px-2 py-3 text-sm text-muted">
                            กำลังตรวจสอบรีวิว…
                          </span>
                        ) : shopReviewStatuses.isError ? (
                          <button
                            type="button"
                            disabled={shopReviewStatuses.isFetching}
                            onClick={() => void shopReviewStatuses.refetch()}
                            className="min-h-11 px-2 text-sm font-semibold text-red-700 underline disabled:opacity-50"
                          >
                            {shopReviewStatuses.isFetching ? 'กำลังตรวจสอบ…' : 'โหลดสถานะรีวิวอีกครั้ง'}
                          </button>
                        ) : (
                          <ShopReviewOrderAction review={shopReview} onOpen={() => setOrderToReview(order)} />
                        ))}
                      {showingIncoming && next && (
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
      {orderToConfirmDelivery && (
        <ConfirmationModal
          title="ยืนยันการรับสินค้า"
          description={`ยืนยันว่าคุณได้รับสินค้าจากคำสั่งซื้อ ${orderToConfirmDelivery.orderNumber} แล้วใช่หรือไม่? การยืนยันนี้จะเปิดสิทธิ์ให้รีวิวร้านค้าได้`}
          confirmLabel="ยืนยันได้รับสินค้า"
          pendingLabel="กำลังยืนยัน…"
          isPending={deliveryMutation.isPending}
          onCancel={() => setOrderToConfirmDelivery(null)}
          onConfirm={() => deliveryMutation.mutate(orderToConfirmDelivery.id)}
          intent="primary"
        />
      )}
      {orderToReview && (
        <ShopReviewModal
          orderId={orderToReview.id}
          farmerId={orderToReview.farmer.id}
          shopName={orderToReview.farmer.shopName}
          review={reviewStatusByOrder.get(orderToReview.id)?.review ?? null}
          onClose={() => setOrderToReview(null)}
        />
      )}
    </section>
  );
}

function ShopReviewOrderAction({
  review,
  onOpen,
}: {
  review: ShopReviewStatusEntry['review'];
  onOpen: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {review && <span className="text-xs font-medium text-green-800">รีวิวแล้ว · {review.rating} ดาว</span>}
      <button type="button" onClick={onOpen} className="button-secondary min-h-11 text-sm">
        {review ? 'แก้ไขรีวิว' : 'รีวิวร้านค้า'}
      </button>
    </div>
  );
}
