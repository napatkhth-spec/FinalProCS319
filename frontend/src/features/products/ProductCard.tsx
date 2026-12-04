import { Link } from 'react-router';
import { productImageUrl } from './product.service';
import { AddToCartButton } from '../cart/AddToCartButton';
import type { Product } from '../../types';
import { StatusBadge } from '../../components/StatusBadge';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const primaryImage = product.images?.find((image) => image.isPrimary) ?? product.images?.[0];

  return (
    <article className="group flex h-full min-w-0 flex-col overflow-hidden rounded-[1.35rem] border border-line bg-white shadow-card transition duration-200 hover:-translate-y-1 hover:shadow-lift">
      <Link
        to={`/products/${product.id}`}
        aria-label={`ดูสินค้า ${product.name}`}
        className="relative block overflow-hidden bg-[#f0f2eb] p-2.5 sm:p-3"
      >
        {primaryImage ? (
          <img
            src={productImageUrl(primaryImage)}
            alt={product.name}
            loading="lazy"
            className="aspect-square w-full rounded-[1rem] object-cover transition duration-500 group-hover:scale-[1.025]"
          />
        ) : (
          <div
            role="img"
            aria-label="ไม่มีรูปสินค้า"
            className="flex aspect-square w-full items-center justify-center rounded-[1rem] bg-forest-50 text-sm font-medium text-forest-700"
          >
            ไม่มีรูปสินค้า
          </div>
        )}
        <span className="absolute bottom-5 left-5 max-w-[70%] truncate rounded-full bg-white/90 px-3 py-1 text-xs font-bold text-forest-900 shadow-sm backdrop-blur">
          {product.category?.name ?? 'สินค้าเกษตร'}
        </span>
      </Link>
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="flex items-start justify-between gap-2">
          <Link
            to={`/products/${product.id}`}
            className="line-clamp-2 min-h-12 text-lg font-bold leading-6 tracking-tight text-forest-950 hover:text-forest-700 hover:underline"
          >
            {product.name}
          </Link>
          {product.status !== 'ACTIVE' && <StatusBadge kind="product" status={product.status} />}
        </div>
        <p className="mt-2 line-clamp-2 min-h-10 text-sm leading-5 text-muted">
          {product.description || 'ไม่มีรายละเอียดสินค้า'}
        </p>
        <p className="mt-4 text-xl font-extrabold tabular-nums tracking-tight text-forest-900">
          ฿
          {Number(product.price).toLocaleString('th-TH', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}
          <span className="ml-1 text-sm font-medium text-muted">/ {product.unit}</span>
        </p>
        <p className="mt-2 min-w-0 truncate text-sm text-muted">
          <Link
            to={`/stores/${product.farmer?.id ?? product.farmerId}`}
            className="font-semibold text-forest-800 underline-offset-2 hover:text-forest-950 hover:underline"
            aria-label={`ดูหน้าร้าน ${product.farmer?.shopName ?? 'เกษตรกร'}`}
          >
            {product.farmer?.shopName ?? 'เกษตรกร'}
          </Link>
          {product.farmer?.province ? ` · ${product.farmer.province}` : ''}
        </p>
        <AddToCartButton product={product} className="mt-auto w-full px-4 py-3" />
      </div>
    </article>
  );
}
