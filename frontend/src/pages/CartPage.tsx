import { useEffect, useRef, useState } from 'react';
import { isAxiosError } from 'axios';
import { Link, useNavigate } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Minus, Plus, ShoppingBasket, Trash2 } from 'lucide-react';
import { ConfirmationModal } from '../components/ConfirmationModal';
import { StatusBadge } from '../components/StatusBadge';
import { listAddresses } from '../features/addresses/address.service';
import { createOrder } from '../features/orders/order.service';
import { calculateShippingTotal, SHIPPING_FEE_PER_SHOP } from '../features/orders/shipping';
import { productImageUrl } from '../features/products/product.service';
import { formatBaht } from '../features/cart/quantity';
import { useCartStore } from '../stores/cart.store';
import { useNotificationStore } from '../stores/notification.store';
import type { Product } from '../types';
import { PageHeader } from '../components/PageHeader';
import { FieldError } from '../components/FieldError';
import { useAuthStore } from '../stores/auth.store';

export function CartPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { items: storedItems, ownerUserId, removeItem, setQuantity, clear } = useCartStore();
  const userId = useAuthStore((state) => state.user?.id);
  const items = ownerUserId && ownerUserId === userId ? storedItems : [];
  const [addressId, setAddressId] = useState('');
  const [addressError, setAddressError] = useState('');
  const addressSelectRef = useRef<HTMLSelectElement>(null);
  const orderSubmittingRef = useRef(false);
  const [paymentMethod, setPaymentMethod] = useState<'COD' | 'ONLINE'>('COD');
  const [productToRemove, setProductToRemove] = useState<Product | null>(null);
  const addresses = useQuery({
    queryKey: ['addresses', userId],
    queryFn: listAddresses,
    enabled: Boolean(userId),
  });
  useEffect(() => {
    if (!addressId && addresses.data?.length) {
      setAddressId(addresses.data.find((address) => address.isDefault)?.id ?? addresses.data[0].id);
    }
  }, [addressId, addresses.data]);
  const orderMutation = useMutation({
    mutationFn: () =>
      ownerUserId === userId && userId
        ? createOrder({
            addressId,
            paymentMethod,
            items: items.map(({ product, quantity }) => ({ productId: product.id, quantity })),
          })
        : Promise.reject(new Error('ไม่พบตะกร้าของบัญชีปัจจุบัน')),
    onSuccess: async (orders) => {
      clear();
      await queryClient.invalidateQueries({ queryKey: ['orders', 'buyer', userId] });
      useNotificationStore
        .getState()
        .notify('success', 'สั่งซื้อสำเร็จ', `สร้าง ${orders.length} คำสั่งซื้อ แยกตามร้านค้า`);
      navigate(`/orders?created=${encodeURIComponent(orders[0]?.orderNumber ?? '')}`);
    },
    onError: (error) => {
      const stockConflict = isAxiosError(error) && error.response?.status === 409;
      useNotificationStore
        .getState()
        .notify(
          'error',
          'สร้างคำสั่งซื้อไม่สำเร็จ',
          stockConflict
            ? 'สินค้า สถานะร้าน หรือจำนวนคงเหลือเปลี่ยนแปลง กรุณาตรวจตะกร้าแล้วลองใหม่'
            : 'ตรวจสอบที่อยู่และสินค้าในตะกร้าแล้วลองอีกครั้ง',
        );
    },
    onSettled: () => {
      orderSubmittingRef.current = false;
    },
  });
  const itemCount = items.reduce((count, item) => count + item.quantity, 0);
  const total = items.reduce((sum, item) => sum + Number(item.product.price) * item.quantity, 0);
  const shopGroups = Array.from(
    items.reduce((groups, item) => {
      const key = item.product.farmer?.id ?? item.product.farmerId;
      const group = groups.get(key) ?? {
        shopName: item.product.farmer?.shopName ?? 'ร้านเกษตรกร',
        items: [] as typeof items,
      };
      group.items.push(item);
      groups.set(key, group);
      return groups;
    }, new Map<string, { shopName: string; items: typeof items }>()),
  );
  const shippingTotal = calculateShippingTotal(shopGroups.length);

  function confirmRemoveProduct() {
    if (!productToRemove) return;
    removeItem(productToRemove.id);
    useNotificationStore
      .getState()
      .notify('success', 'นำสินค้าออกแล้ว', `นำ ${productToRemove.name} ออกจากตะกร้า`);
    setProductToRemove(null);
  }

  function submitOrder() {
    if (orderSubmittingRef.current || orderMutation.isPending) return;
    if (!addressId.trim()) {
      setAddressError('กรุณาเลือกที่อยู่จัดส่ง');
      addressSelectRef.current?.focus();
      return;
    }
    setAddressError('');
    orderSubmittingRef.current = true;
    orderMutation.mutate();
  }

  return (
    <section className="page-shell">
      <PageHeader
        eyebrow="ตรวจสอบก่อนสั่งซื้อ"
        title="ตะกร้าสินค้า"
        description="ตรวจรายการและจำนวนสินค้า ก่อนดำเนินการจัดส่ง"
        aside={
          items.length > 0 ? (
            <span className="rounded-full bg-forest-50 px-3 py-1.5 text-sm font-bold text-forest-900">
              {itemCount} ชิ้น
            </span>
          ) : undefined
        }
      />

      {items.length === 0 ? (
        <div className="surface px-5 py-14 text-center">
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-forest-50 text-forest-800">
            <ShoppingBasket size={30} aria-hidden="true" />
          </span>
          <h2 className="mt-4 text-xl font-semibold text-stone-900">ตะกร้าของคุณยังว่างอยู่</h2>
          <p className="mt-2 text-sm text-stone-600">เลือกสินค้าสดใหม่จากเกษตรกร แล้วกลับมาชำระเงินที่นี่</p>
          <Link to="/products" className="button-primary mt-5">
            เลือกชมสินค้า
          </Link>
        </div>
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <section aria-labelledby="cart-items-heading" className="min-w-0">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 id="cart-items-heading" className="text-lg font-semibold text-stone-900">
                รายการสินค้า
              </h2>
              <Link
                to="/products"
                className="inline-flex min-h-10 items-center text-sm font-bold text-forest-800 underline-offset-2 hover:underline"
              >
                เลือกสินค้าเพิ่ม
              </Link>
            </div>
            <div className="space-y-6">
              {shopGroups.map(([shopId, group]) => (
                <section key={shopId} aria-label={`สินค้าจาก${group.shopName}`}>
                  <h3 className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-forest-50 px-4 py-3 text-sm font-bold text-forest-950">
                    <span>{group.shopName}</span>
                    <span className="tabular-nums">
                      ยอดร้าน{' '}
                      {formatBaht(
                        group.items.reduce(
                          (sum, item) => sum + Number(item.product.price) * item.quantity,
                          0,
                        ),
                      )}
                    </span>
                  </h3>
                  <div className="space-y-3">
                    {group.items.map(({ product, quantity }) => {
                      const image = product.images?.find((entry) => entry.isPrimary) ?? product.images?.[0];
                      const subtotal = Number(product.price) * quantity;

                      return (
                        <article
                          key={product.id}
                          className="grid min-w-0 grid-cols-[5rem_minmax(0,1fr)] gap-3 rounded-[1.25rem] border border-line bg-white p-3 shadow-card sm:grid-cols-[6rem_minmax(0,1fr)_auto] sm:items-center sm:gap-4 sm:p-4"
                        >
                          {image ? (
                            <img
                              src={productImageUrl(image)}
                              alt={product.name}
                              className="h-20 w-20 rounded-xl bg-stone-100 object-cover sm:h-24 sm:w-24"
                            />
                          ) : (
                            <div
                              role="img"
                              aria-label={`ไม่มีรูปสินค้า ${product.name}`}
                              className="flex h-20 w-20 items-center justify-center rounded-xl bg-green-50 px-2 text-center text-xs text-green-900 sm:h-24 sm:w-24"
                            >
                              ไม่มีรูปสินค้า
                            </div>
                          )}

                          <div className="min-w-0 self-center">
                            <Link
                              to={`/products/${product.id}`}
                              className="block truncate font-semibold text-stone-900 hover:text-green-900 hover:underline"
                            >
                              {product.name}
                            </Link>
                            <p className="mt-1 truncate text-sm text-stone-600">
                              {product.farmer ? (
                                <Link
                                  to={`/stores/${product.farmer.id}`}
                                  className="text-green-800 underline-offset-2 hover:underline"
                                >
                                  {product.farmer.shopName}
                                </Link>
                              ) : (
                                'เกษตรกร'
                              )}
                              {product.farmer?.province ? ` · ${product.farmer.province}` : ''}
                            </p>
                            <p className="mt-1 text-sm font-medium text-stone-700">
                              {formatBaht(Number(product.price))} / {product.unit}
                            </p>
                            <p className="mt-1 text-xs text-stone-500">
                              คงเหลือ {product.stock} {product.unit}
                            </p>
                            {product.status !== 'ACTIVE' && (
                              <div className="mt-2">
                                <StatusBadge kind="product" status={product.status} />
                              </div>
                            )}
                          </div>

                          <div className="col-span-2 flex min-w-0 flex-wrap items-center justify-between gap-3 border-t border-stone-100 pt-3 sm:col-span-1 sm:flex-col sm:items-end sm:border-0 sm:pt-0">
                            <div className="inline-flex items-center rounded-xl border border-stone-300 p-1">
                              <button
                                type="button"
                                onClick={() => setQuantity(product.id, quantity - 1)}
                                disabled={quantity <= 1}
                                aria-label={`ลดจำนวน ${product.name}`}
                                className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-lg text-stone-700 transition hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-green-700 disabled:cursor-not-allowed disabled:opacity-40"
                              >
                                <Minus size={17} aria-hidden="true" />
                              </button>
                              <span
                                className="min-w-10 px-2 text-center font-semibold tabular-nums"
                                aria-live="polite"
                              >
                                {quantity}
                              </span>
                              <button
                                type="button"
                                disabled={quantity >= product.stock}
                                onClick={() => setQuantity(product.id, quantity + 1)}
                                aria-label={`เพิ่มจำนวน ${product.name}`}
                                className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-lg text-stone-700 transition hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-green-700 disabled:cursor-not-allowed disabled:opacity-40"
                              >
                                <Plus size={17} aria-hidden="true" />
                              </button>
                            </div>
                            <div className="flex items-center gap-3 sm:flex-col sm:items-end sm:gap-1">
                              <strong className="text-base tabular-nums text-stone-900">
                                {formatBaht(subtotal)}
                              </strong>
                              <button
                                type="button"
                                onClick={() => setProductToRemove(product)}
                                aria-label={`นำ ${product.name} ออกจากตะกร้า`}
                                className="inline-flex min-h-10 items-center gap-1 rounded-lg px-2 text-sm text-red-700 transition hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-red-700"
                              >
                                <Trash2 size={15} aria-hidden="true" />
                                นำออก
                              </button>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
          </section>

          <aside className="surface min-w-0 p-4 sm:p-6 lg:sticky lg:top-28">
            <h2 className="text-lg font-semibold text-stone-900">สรุปคำสั่งซื้อ</h2>
            <div className="mt-4 flex items-center justify-between gap-3 text-sm text-stone-600">
              <span>สินค้า {itemCount} ชิ้น</span>
              <span className="tabular-nums">{formatBaht(total)}</span>
            </div>
            <div className="mt-2 flex items-center justify-between gap-3 text-sm text-stone-600">
              <span>
                ค่าจัดส่ง ({shopGroups.length} ร้าน × ฿{SHIPPING_FEE_PER_SHOP})
              </span>
              <span className="tabular-nums">{formatBaht(shippingTotal)}</span>
            </div>
            <div className="mt-4 border-t border-stone-200 pt-4">
              <div className="flex items-center justify-between gap-3">
                <span className="font-semibold text-stone-900">ยอดรวมโดยประมาณ</span>
                <strong className="text-xl tabular-nums text-green-900">
                  {formatBaht(total + shippingTotal)}
                </strong>
              </div>
              <p className="mt-1 text-xs leading-5 text-stone-500">
                ระบบคิดค่าจัดส่ง 10 บาทต่อร้าน และแยกยอดตามแต่ละคำสั่งซื้อ
              </p>
            </div>

            <div className="mt-6 space-y-5 border-t border-stone-100 pt-5">
              <div>
                <p className="text-sm font-semibold text-stone-900">1. ที่อยู่จัดส่ง</p>
                {addresses.isPending ? (
                  <p role="status" className="mt-2 text-sm text-stone-600">
                    กำลังโหลดที่อยู่…
                  </p>
                ) : addresses.isError ? (
                  <div className="mt-2 rounded-lg bg-red-50 p-3">
                    <p role="alert" className="text-sm text-red-800">
                      โหลดที่อยู่ไม่สำเร็จ
                    </p>
                    <button
                      type="button"
                      onClick={() => void addresses.refetch()}
                      disabled={addresses.isFetching}
                      className="mt-1 min-h-9 rounded-md px-2 text-sm font-medium text-red-800 underline disabled:opacity-50"
                    >
                      {addresses.isFetching ? 'กำลังโหลด…' : 'ลองอีกครั้ง'}
                    </button>
                  </div>
                ) : addresses.data.length === 0 ? (
                  <p className="mt-2 text-sm text-stone-600">
                    ยังไม่มีที่อยู่จัดส่ง{' '}
                    <Link to="/addresses" className="font-medium text-green-800 underline">
                      เพิ่มที่อยู่
                    </Link>
                  </p>
                ) : (
                  <label className="mt-2 block text-sm text-stone-700">
                    เลือกที่อยู่
                    <select
                      ref={addressSelectRef}
                      value={addressId}
                      onChange={(event) => {
                        setAddressId(event.target.value);
                        if (event.target.value) setAddressError('');
                      }}
                      aria-invalid={Boolean(addressError)}
                      aria-describedby={addressError ? 'checkout-address-error' : undefined}
                      className="field-control mt-1 text-sm"
                    >
                      <option value="">เลือกที่อยู่จัดส่ง</option>
                      {addresses.data.map((address) => (
                        <option key={address.id} value={address.id}>
                          {address.recipientName}
                          {address.isDefault ? ' (ค่าเริ่มต้น)' : ''} · {address.addressLine}, {address.district}
                        </option>
                      ))}
                    </select>
                    <FieldError id="checkout-address-error" message={addressError} />
                  </label>
                )}
              </div>

              <div>
                <p className="text-sm font-semibold text-stone-900">2. วิธีชำระเงิน</p>
                <label className="mt-2 block text-sm text-stone-700">
                  เลือกวิธีชำระเงิน
                  <select
                    value={paymentMethod}
                    onChange={(event) => setPaymentMethod(event.target.value as 'COD' | 'ONLINE')}
                    className="field-control mt-1 text-sm"
                  >
                    <option value="COD">เก็บเงินปลายทาง</option>
                    <option value="ONLINE">ชำระเงินออนไลน์ (ยังไม่รองรับ)</option>
                  </select>
                  {paymentMethod === 'ONLINE' && (
                    <p className="mt-1 text-xs leading-5 text-amber-800">
                      ขณะนี้ยังไม่รองรับการชำระเงินออนไลน์ กรุณาเลือกเก็บเงินปลายทาง
                    </p>
                  )}
                </label>
              </div>
            </div>

            <button
              type="button"
              disabled={
                orderMutation.isPending ||
                addresses.isPending ||
                addresses.isError ||
                addresses.data?.length === 0
              }
              onClick={submitOrder}
              className="button-primary mt-6 w-full !min-h-12"
            >
              {orderMutation.isPending ? 'กำลังส่งคำสั่งซื้อ…' : 'ยืนยันคำสั่งซื้อ'}
            </button>
            <p className="mt-3 text-center text-xs leading-5 text-stone-500">
              ตรวจสอบสินค้า ที่อยู่ และวิธีชำระเงินก่อนยืนยัน
            </p>
          </aside>
        </div>
      )}

      {productToRemove && (
        <ConfirmationModal
          title="นำสินค้าออกจากตะกร้า"
          description={`ต้องการนำ “${productToRemove.name}” ออกจากตะกร้าหรือไม่?`}
          confirmLabel="นำออกจากตะกร้า"
          pendingLabel="กำลังนำออก…"
          isPending={false}
          onCancel={() => setProductToRemove(null)}
          onConfirm={confirmRemoveProduct}
        />
      )}
    </section>
  );
}
