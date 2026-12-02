import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Minus, Plus } from 'lucide-react';
import { Modal } from '../../components/Modal';
import { getProduct, productImageUrl } from '../products/product.service';
import { useCartStore } from '../../stores/cart.store';
import { useNotificationStore } from '../../stores/notification.store';
import type { Product } from '../../types';
import { useCartModalStore } from './cart-modal.store';
import { formatBaht, getCartQuantityError, parseCartQuantity } from './quantity';

export function AddToCartModalHost() {
  const product = useCartModalStore((state) => state.product);
  const close = useCartModalStore((state) => state.close);
  const cartItems = useCartStore((state) => state.items);
  const addItem = useCartStore((state) => state.addItem);
  const notify = useNotificationStore((state) => state.notify);
  const [quantity, setQuantity] = useState('1');
  const [latestProduct, setLatestProduct] = useState<Product | null>(null);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submittingRef = useRef(false);

  useEffect(() => {
    if (!product) return;
    setQuantity('1');
    setLatestProduct(null);
    setError('');
  }, [product?.id]);

  const cartQuantity = product
    ? (cartItems.find((item) => item.product.id === product.id)?.quantity ?? 0)
    : 0;
  const currentProduct = latestProduct?.id === product?.id ? latestProduct : product;
  const availableStock = Math.max(0, (currentProduct?.stock ?? 0) - cartQuantity);
  const quantityError = product ? getCartQuantityError(quantity, availableStock) : null;
  const parsedQuantity = parseCartQuantity(quantity);
  const primaryImage =
    currentProduct?.images?.find((image) => image.isPrimary) ?? currentProduct?.images?.[0];

  if (!product) return null;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!product || submittingRef.current) return;

    const initialQuantityError = getCartQuantityError(quantity, availableStock);
    if (initialQuantityError) {
      setError(initialQuantityError);
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);
    setError('');
    try {
      // Cart is client-side only in this project. Refresh product data before adding it locally.
      const refreshedProduct = await getProduct(product.id);
      setLatestProduct(refreshedProduct);

      const currentCartQuantity =
        useCartStore.getState().items.find((item) => item.product.id === refreshedProduct.id)?.quantity ?? 0;
      const refreshedAvailableStock = Math.max(0, refreshedProduct.stock - currentCartQuantity);
      const refreshedQuantityError = getCartQuantityError(quantity, refreshedAvailableStock);
      if (refreshedProduct.status !== 'ACTIVE' || refreshedQuantityError) {
        const message =
          refreshedProduct.status !== 'ACTIVE'
            ? 'สินค้านี้ปิดการขายหรือหมดแล้ว กรุณาปิดหน้าต่างนี้'
            : refreshedQuantityError || 'จำนวนสินค้าไม่เพียงพอ';
        setError(message);
        return;
      }

      const amount = parseCartQuantity(quantity);
      if (amount === null || !addItem(refreshedProduct, amount)) {
        const message = 'ไม่สามารถเพิ่มสินค้าได้ กรุณาตรวจสอบจำนวนคงเหลือแล้วลองอีกครั้ง';
        setError(message);
        notify('error', 'เพิ่มสินค้าไม่สำเร็จ', message);
        return;
      }

      close();
      notify('success', 'เพิ่มลงตะกร้าแล้ว', `เพิ่ม ${amount} ${refreshedProduct.unit} · ${refreshedProduct.name}`);
    } catch {
      const message = 'ตรวจสอบสินค้าไม่สำเร็จ กรุณาลองอีกครั้ง';
      setError('');
      notify('error', 'เพิ่มสินค้าไม่สำเร็จ', message);
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  }

  return (
    <Modal
      title="เลือกจำนวนสินค้า"
      description="ตรวจสอบจำนวนและราคารวมก่อนเพิ่มสินค้าเข้าตะกร้า"
      onClose={() => {
        if (!isSubmitting) close();
      }}
      size="lg"
    >
      <form noValidate className="mt-5" onSubmit={handleSubmit}>
        <div className="flex gap-4 rounded-xl bg-stone-50 p-3 sm:gap-5 sm:p-4">
          {primaryImage ? (
            <img
              src={productImageUrl(primaryImage)}
              alt={currentProduct?.name ?? product.name}
              className="h-24 w-24 shrink-0 rounded-lg object-cover sm:h-28 sm:w-28"
            />
          ) : (
            <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-lg bg-green-100 text-xs text-green-900 sm:h-28 sm:w-28">
              ไม่มีรูปสินค้า
            </div>
          )}
          <div className="min-w-0 self-center">
            <h3 className="font-semibold leading-6 text-stone-900">{currentProduct?.name ?? product.name}</h3>
            <p className="mt-2 font-bold text-green-900">
              {formatBaht(Number(currentProduct?.price ?? product.price))} /{' '}
              {currentProduct?.unit ?? product.unit}
            </p>
            <p className="mt-1 text-sm text-stone-600">มีสินค้าในตะกร้าแล้ว {cartQuantity}</p>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-stone-800">จำนวนคงเหลือที่เพิ่มได้</p>
            <p className="mt-1 text-sm text-stone-600" aria-live="polite">
              {availableStock} {currentProduct?.unit ?? product.unit}
            </p>
          </div>
          <div>
            <label htmlFor="cart-quantity" className="mb-1 block text-sm font-medium text-stone-800">
              จำนวน
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="ลดจำนวน"
                disabled={isSubmitting || !parsedQuantity || parsedQuantity <= 1}
                onClick={() => {
                  setQuantity(String(Math.max(1, (parsedQuantity ?? 1) - 1)));
                  setError('');
                }}
                className="rounded-lg border border-stone-300 p-2.5 text-stone-800 disabled:opacity-40"
              >
                <Minus size={17} />
              </button>
              <input
                id="cart-quantity"
                data-modal-initial-focus
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                autoComplete="off"
                value={quantity}
                disabled={isSubmitting}
                onChange={(event) => {
                  setQuantity(event.target.value);
                  setError('');
                }}
                aria-invalid={Boolean(error || quantityError)}
                aria-describedby={error || quantityError ? 'cart-quantity-error' : undefined}
                className="w-20 rounded-lg border border-stone-300 px-3 py-2 text-center text-lg font-semibold disabled:bg-stone-100"
              />
              <button
                type="button"
                aria-label="เพิ่มจำนวน"
                disabled={isSubmitting || !parsedQuantity || parsedQuantity >= availableStock}
                onClick={() => {
                  setQuantity(String(Math.min(availableStock, (parsedQuantity ?? 0) + 1)));
                  setError('');
                }}
                className="rounded-lg border border-stone-300 p-2.5 text-stone-800 disabled:opacity-40"
              >
                <Plus size={17} />
              </button>
            </div>
          </div>
        </div>
        {(error || quantityError) && (
          <p id="cart-quantity-error" role="alert" className="mt-2 text-sm text-red-700">
            {error || quantityError}
          </p>
        )}
        <div className="mt-5 flex items-center justify-between border-t border-stone-200 pt-4">
          <span className="text-sm text-stone-600">ราคารวม</span>
          <strong className="text-xl text-green-900">
            {formatBaht(Number(currentProduct?.price ?? product.price) * (parsedQuantity ?? 0))}
          </strong>
        </div>
        <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={close}
            className="rounded-lg border border-stone-300 px-5 py-2.5 font-medium text-stone-800 disabled:opacity-50"
          >
            ยกเลิก
          </button>
          <button
            type="submit"
            disabled={isSubmitting || Boolean(error || quantityError) || currentProduct?.status !== 'ACTIVE'}
            className="rounded-lg bg-green-700 px-5 py-2.5 font-semibold text-white transition hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSubmitting ? 'กำลังตรวจสอบสินค้า…' : 'ยืนยันเพิ่มลงตะกร้า'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
