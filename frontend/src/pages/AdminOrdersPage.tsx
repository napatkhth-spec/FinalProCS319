import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CalendarDays, ChevronLeft, ChevronRight, Eye, Search, X } from 'lucide-react';
import { Modal } from '../components/Modal';
import { PageHeader } from '../components/PageHeader';
import { getStatusLabel, StatusBadge } from '../components/StatusBadge';
import { OrderStatusTimeline } from '../components/OrderStatusTimeline';
import { listAdminOrders } from '../features/orders/order.service';
import { useAuthStore } from '../stores/auth.store';
import type { AdminOrderFilters, AdminOrderView, Order } from '../types';

const pageSize = 10;
const orderStatuses: Order['status'][] = [
  'PENDING',
  'CONFIRMED',
  'PROCESSING',
  'SHIPPED',
  'DELIVERED',
  'CANCELLED',
];

function formatDate(value: string) {
  return new Intl.DateTimeFormat('th-TH', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}

function paymentMethodLabel(method: Order['payments'][number]['method']) {
  return method === 'COD' ? 'เก็บเงินปลายทาง' : 'ชำระออนไลน์';
}

export function AdminOrdersPage() {
  const adminId = useAuthStore((state) => state.user?.id);
  const [activeView, setActiveView] = useState<AdminOrderView>('incoming');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<Order['status'] | ''>('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const validDateRange = !dateFrom || !dateTo || dateFrom <= dateTo;

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timeout);
  }, [searchInput]);

  const filters: AdminOrderFilters = {
    page,
    pageSize,
    ...(search ? { search } : {}),
    ...(status ? { status } : {}),
    ...(dateFrom ? { dateFrom } : {}),
    ...(dateTo ? { dateTo } : {}),
  };

  const incomingOrders = useQuery({
    queryKey: ['admin', adminId, 'orders', 'incoming', filters],
    queryFn: () => listAdminOrders('incoming', filters),
    enabled: Boolean(adminId) && validDateRange,
  });
  const buyerOrders = useQuery({
    queryKey: ['admin', adminId, 'orders', 'buyer', filters],
    queryFn: () => listAdminOrders('buyer', filters),
    enabled: Boolean(adminId) && validDateRange,
  });
  const orders = activeView === 'incoming' ? incomingOrders : buyerOrders;
  const total = orders.data?.pagination.total ?? 0;
  const totalPages = Math.max(1, orders.data?.pagination.totalPages ?? 1);

  function clearFilters() {
    setSearchInput('');
    setSearch('');
    setStatus('');
    setDateFrom('');
    setDateTo('');
    setPage(1);
  }

  return (
    <section className="space-y-5">
      <PageHeader
        eyebrow="ดูแลธุรกรรมทั้งระบบ"
        title="จัดการคำสั่งซื้อ"
        description="ค้นหาและตรวจสอบคำสั่งซื้อจากมุมมองร้านค้าและผู้ซื้อ"
        aside={
          orders.isSuccess ? (
            <span className="rounded-full bg-forest-50 px-3 py-1.5 text-sm font-bold text-forest-900">
              {total.toLocaleString('th-TH')} รายการ
            </span>
          ) : undefined
        }
      />

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="มุมมองคำสั่งซื้อ">
        <button
          type="button"
          role="tab"
          aria-selected={activeView === 'incoming'}
          onClick={() => setActiveView('incoming')}
          className={activeView === 'incoming' ? 'button-primary' : 'button-secondary'}
        >
          คำสั่งซื้อที่ร้านค้าได้รับ
          <span className="ml-2 rounded-full bg-white/20 px-2 py-0.5 text-xs">
            {incomingOrders.isPending
              ? '…'
              : (incomingOrders.data?.pagination.total ?? 0).toLocaleString('th-TH')}
          </span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeView === 'buyer'}
          onClick={() => setActiveView('buyer')}
          className={activeView === 'buyer' ? 'button-primary' : 'button-secondary'}
        >
          คำสั่งซื้อของผู้ซื้อ
          <span className="ml-2 rounded-full bg-white/20 px-2 py-0.5 text-xs">
            {buyerOrders.isPending ? '…' : (buyerOrders.data?.pagination.total ?? 0).toLocaleString('th-TH')}
          </span>
        </button>
      </div>

      <section className="surface space-y-4 p-4 sm:p-5" aria-label="ค้นหาและกรองคำสั่งซื้อ">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          <label className="block text-sm font-semibold text-stone-700 md:col-span-2">
            ค้นหาหมายเลขคำสั่งซื้อ ร้านค้า หรือผู้ซื้อ
            <span className="relative mt-1.5 block">
              <Search
                size={17}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-stone-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="เลขคำสั่งซื้อ, ID, ชื่อร้าน หรือชื่อผู้ซื้อ"
                className="field-control w-full pl-10"
              />
            </span>
          </label>
          <label className="block text-sm font-semibold text-stone-700">
            สถานะคำสั่งซื้อ
            <select
              value={status}
              onChange={(event) => {
                setStatus(event.target.value as Order['status'] | '');
                setPage(1);
              }}
              className="field-control mt-1.5 w-full"
            >
              <option value="">ทุกสถานะ</option>
              {orderStatuses.map((value) => (
                <option key={value} value={value}>
                  {getStatusLabel('order', value)}
                </option>
              ))}
            </select>
          </label>
          <div className="flex items-end">
            <button type="button" onClick={clearFilters} className="button-secondary min-h-11 w-full">
              <X size={16} aria-hidden="true" /> ล้างตัวกรอง
            </button>
          </div>
          <label className="block text-sm font-semibold text-stone-700">
            วันที่เริ่มต้น
            <span className="relative mt-1.5 block">
              <CalendarDays
                size={16}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-stone-400"
                aria-hidden="true"
              />
              <input
                type="date"
                value={dateFrom}
                onChange={(event) => {
                  setDateFrom(event.target.value);
                  setPage(1);
                }}
                className="field-control w-full pl-10"
              />
            </span>
          </label>
          <label className="block text-sm font-semibold text-stone-700">
            วันที่สิ้นสุด
            <span className="relative mt-1.5 block">
              <CalendarDays
                size={16}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-stone-400"
                aria-hidden="true"
              />
              <input
                type="date"
                value={dateTo}
                onChange={(event) => {
                  setDateTo(event.target.value);
                  setPage(1);
                }}
                className="field-control w-full pl-10"
              />
            </span>
          </label>
        </div>
        {dateFrom && dateTo && dateFrom > dateTo && (
          <p className="text-sm text-red-700" role="alert">
            วันที่เริ่มต้นต้องไม่อยู่หลังวันที่สิ้นสุด
          </p>
        )}
      </section>

      {!validDateRange ? (
        <div className="surface p-8 text-center text-red-800" role="alert">
          ช่วงวันที่ไม่ถูกต้อง กรุณาปรับวันที่เริ่มต้นหรือวันที่สิ้นสุด
        </div>
      ) : orders.isPending ? (
        <div className="surface p-8 text-center text-muted" role="status">
          กำลังโหลดคำสั่งซื้อ…
        </div>
      ) : orders.isError ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
          <p className="text-red-800" role="alert">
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
      ) : orders.data.items.length === 0 ? (
        <div className="surface p-10 text-center text-muted">ไม่พบคำสั่งซื้อที่ตรงกับตัวกรอง</div>
      ) : (
        <div className="space-y-4">
          {orders.data.items.map((order) => (
            <article key={order.id} className="surface space-y-4 p-4 sm:p-5">
              <header className="flex flex-col gap-3 border-b border-line pb-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-muted">หมายเลขคำสั่งซื้อ</p>
                  <h2 className="mt-1 break-all text-lg font-bold text-forest-950">{order.orderNumber}</h2>
                  <p className="mt-1 text-sm text-muted">{formatDate(order.createdAt)}</p>
                </div>
                <StatusBadge kind="order" status={order.status} />
              </header>

              <div className="grid gap-3 sm:grid-cols-2">
                <div
                  className={`rounded-xl p-3 ${activeView === 'incoming' ? 'bg-forest-50' : 'bg-stone-50'}`}
                >
                  <p className="text-xs font-semibold text-muted">ร้านค้า</p>
                  <p className="mt-1 break-words font-semibold text-stone-900">{order.farmer.shopName}</p>
                </div>
                <div className={`rounded-xl p-3 ${activeView === 'buyer' ? 'bg-forest-50' : 'bg-stone-50'}`}>
                  <p className="text-xs font-semibold text-muted">ผู้ซื้อ</p>
                  <p className="mt-1 break-words font-semibold text-stone-900">{order.buyer.fullName}</p>
                </div>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-muted">สินค้า {order.items.length} รายการ</p>
                  <ul className="mt-1 space-y-1 text-sm text-stone-700">
                    {order.items.slice(0, 3).map((item) => (
                      <li key={item.id} className="break-words">
                        {item.productName} × {item.quantity}
                      </li>
                    ))}
                    {order.items.length > 3 && (
                      <li className="text-muted">และอีก {order.items.length - 3} รายการ</li>
                    )}
                  </ul>
                </div>
                <div className="flex flex-wrap items-end justify-between gap-3 sm:justify-end">
                  <div className="text-right">
                    <p className="text-xs text-muted">ยอดรวม</p>
                    <p className="text-xl font-extrabold tabular-nums text-forest-950">
                      ฿{Number(order.totalAmount).toFixed(2)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedOrder(order)}
                    className="button-secondary min-h-11"
                  >
                    <Eye size={17} aria-hidden="true" /> ดูรายละเอียด
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {orders.isSuccess && total > 0 && (
        <nav className="flex flex-wrap items-center justify-center gap-3" aria-label="แบ่งหน้าคำสั่งซื้อ">
          <button
            type="button"
            disabled={page <= 1 || orders.isFetching}
            onClick={() => setPage((value) => Math.max(1, value - 1))}
            className="button-secondary min-h-11 disabled:opacity-50"
          >
            <ChevronLeft size={17} aria-hidden="true" /> ก่อนหน้า
          </button>
          <span className="text-sm text-muted">
            หน้า {page} / {totalPages} · {total.toLocaleString('th-TH')} รายการ
          </span>
          <button
            type="button"
            disabled={page >= totalPages || orders.isFetching}
            onClick={() => setPage((value) => Math.min(totalPages, value + 1))}
            className="button-secondary min-h-11 disabled:opacity-50"
          >
            ถัดไป <ChevronRight size={17} aria-hidden="true" />
          </button>
        </nav>
      )}

      {selectedOrder && <AdminOrderDetail order={selectedOrder} onClose={() => setSelectedOrder(null)} />}
    </section>
  );
}

function AdminOrderDetail({ order, onClose }: { order: Order; onClose: () => void }) {
  return (
    <Modal
      title={`คำสั่งซื้อ ${order.orderNumber}`}
      description={`สร้างเมื่อ ${formatDate(order.createdAt)}`}
      onClose={onClose}
      size="lg"
    >
      <div className="mt-5 max-h-[65vh] space-y-5 overflow-y-auto pr-1">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl bg-stone-50 p-3">
            <p className="text-xs text-muted">สถานะคำสั่งซื้อ</p>
            <div className="mt-2">
              <StatusBadge kind="order" status={order.status} />
            </div>
          </div>
          <div className="rounded-xl bg-stone-50 p-3">
            <p className="text-xs text-muted">ร้านค้า</p>
            <p className="mt-1 font-semibold text-stone-900">{order.farmer.shopName}</p>
          </div>
          <div className="rounded-xl bg-stone-50 p-3">
            <p className="text-xs text-muted">ผู้ซื้อ</p>
            <p className="mt-1 font-semibold text-stone-900">{order.buyer.fullName}</p>
          </div>
        </div>

        <OrderStatusTimeline status={order.status} />

        <section>
          <h3 className="font-bold text-stone-900">รายการสินค้า</h3>
          <ul className="mt-2 divide-y divide-line rounded-xl border border-line">
            {order.items.map((item) => (
              <li key={item.id} className="flex flex-wrap justify-between gap-2 p-3 text-sm">
                <span className="min-w-0 break-words">
                  {item.productName} × {item.quantity}
                </span>
                <span className="shrink-0 tabular-nums">฿{Number(item.subtotal).toFixed(2)}</span>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h3 className="font-bold text-stone-900">การชำระเงิน</h3>
          {order.payments.length === 0 ? (
            <p className="mt-2 text-sm text-muted">ไม่มีข้อมูลการชำระเงิน</p>
          ) : (
            <ul className="mt-2 space-y-2">
              {order.payments.map((payment) => (
                <li
                  key={payment.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-stone-50 p-3"
                >
                  <span className="text-sm">
                    {paymentMethodLabel(payment.method)} · ฿{Number(payment.amount).toFixed(2)}
                  </span>
                  <StatusBadge kind="payment" status={payment.status} paymentMethod={payment.method} />
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="space-y-1 border-t border-line pt-4 text-sm">
          <p className="flex justify-between gap-3 text-stone-600">
            <span>ค่าสินค้า</span>
            <span className="tabular-nums">฿{Number(order.subtotal).toFixed(2)}</span>
          </p>
          <p className="flex justify-between gap-3 text-stone-600">
            <span>ค่าจัดส่ง</span>
            <span className="tabular-nums">฿{Number(order.shippingFee).toFixed(2)}</span>
          </p>
          <p className="flex justify-between gap-3 pt-1 font-semibold text-stone-900">
            <span>ยอดรวมคำสั่งซื้อ</span>
            <strong className="text-xl font-extrabold tabular-nums text-forest-950">
              ฿{Number(order.totalAmount).toFixed(2)}
            </strong>
          </p>
        </div>
      </div>
    </Modal>
  );
}
