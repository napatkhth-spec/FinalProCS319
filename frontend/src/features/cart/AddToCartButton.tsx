import { ShoppingCart } from 'lucide-react';
import { useCartModalStore } from './cart-modal.store';
import { useCartStore } from '../../stores/cart.store';
import type { Product } from '../../types';

interface AddToCartButtonProps {
  product: Product;
  className?: string;
}

export function AddToCartButton({ product, className = '' }: AddToCartButtonProps) {
  const openCartModal = useCartModalStore((state) => state.open);
  const cartQuantity = useCartStore(
    (state) => state.items.find((item) => item.product.id === product.id)?.quantity ?? 0,
  );
  const availableStock = Math.max(0, product.stock - cartQuantity);
  const unavailable = product.status !== 'ACTIVE' || availableStock < 1;

  return (
    <button
      type="button"
      disabled={unavailable}
      onClick={() => openCartModal(product)}
      className={`button-primary disabled:cursor-not-allowed disabled:bg-stone-300 ${className}`}
    >
      <ShoppingCart size={18} aria-hidden="true" />
      {product.status !== 'ACTIVE' || product.stock < 1
        ? 'สินค้าหมด'
        : availableStock < 1
          ? 'เพิ่มครบจำนวนคงเหลือแล้ว'
          : 'เพิ่มลงตะกร้า'}
    </button>
  );
}
