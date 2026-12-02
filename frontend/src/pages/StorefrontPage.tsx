import { useState } from 'react';
import axios from 'axios';
import { Link, useParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { getPublicStorefront } from '../features/farmers/farmer.service';
import { ProductCard } from '../features/products/ProductCard';

const storePageSize = 24;

export function StorefrontPage() {
  const { farmerId = '' } = useParams();
  const [page, setPage] = useState(1);
  const storefront = useQuery({
    queryKey: ['storefront', farmerId, page],
    queryFn: () => getPublicStorefront(farmerId, { page, pageSize: storePageSize }),
    enabled: Boolean(farmerId),
  });

  if (storefront.isPending) {
    return (
      <p role="status" className="page-shell text-muted">
        กำลังโหลดหน้าร้าน…
      </p>
    );
  }

  if (storefront.isError) {
    const isUnavailable =
      (axios.isAxiosError(storefront.error) &&
        [400, 403, 404].includes(storefront.error.response?.status ?? 0)) ||
      (!axios.isAxiosError(storefront.error) && storefront.error.message.includes('ไม่พบร้านค้า'));

    return (
      <section className="page-shell">
        <Link to="/products" className="inline-flex min-h-10 items-center text-sm font-semibold text-forest-800 underline-offset-4 hover:underline">
          ← กลับไปหน้าสินค้า
        </Link>
        <div className="surface mt-6 p-6 sm:p-8">
          <h1 className="text-2xl font-bold">
            {isUnavailable ? 'ไม่พบหน้าร้าน' : 'โหลดหน้าร้านไม่สำเร็จ'}
          </h1>
          <p role="alert" className="mt-2 text-stone-600">
            {isUnavailable
              ? 'ร้านค้านี้ไม่มีข้อมูลสาธารณะหรือยังไม่ได้รับอนุมัติ'
              : 'เกิดข้อผิดพลาดในการเชื่อมต่อ กรุณาลองอีกครั้ง'}
          </p>
          {!isUnavailable && (
            <button
              type="button"
              disabled={storefront.isFetching}
              onClick={() => void storefront.refetch()}
              className="button-primary mt-4"
            >
              {storefront.isFetching ? 'กำลังโหลด…' : 'ลองอีกครั้ง'}
            </button>
          )}
        </div>
      </section>
    );
  }

  const { store, products, productCount, pagination } = storefront.data;
  const pageCount = Math.max(1, Math.ceil(pagination.total / pagination.pageSize));

  return (
    <section className="page-shell">
      <Link to="/products" className="inline-flex min-h-10 items-center text-sm font-semibold text-forest-800 underline-offset-4 hover:underline">
        ← กลับไปหน้าสินค้า
      </Link>

      <header className="surface mt-4 overflow-hidden">
        <div className="relative h-32 overflow-hidden bg-gradient-to-r from-forest-800 via-forest-700 to-[#829965] sm:h-48">
          <div aria-hidden="true" className="absolute -right-12 -top-28 h-72 w-72 rounded-full border-[3.5rem] border-white/[0.12] sm:right-16" />
          <div aria-hidden="true" className="absolute bottom-[-5rem] left-[35%] h-48 w-48 rounded-full bg-[#d9e9be]/20 blur-2xl" />
        </div>
        <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-end sm:px-8 sm:pb-7">
          {store.profileImage ? (
            <img
              src={store.profileImage}
              alt={`รูปโปรไฟล์ร้าน ${store.shopName}`}
              className="-mt-16 h-24 w-24 rounded-[1.35rem] border-4 border-white bg-white object-cover shadow-card sm:-mt-20 sm:h-32 sm:w-32"
            />
          ) : (
            <div
              role="img"
              aria-label={`ร้าน ${store.shopName}`}
              className="-mt-16 flex h-24 w-24 items-center justify-center rounded-[1.35rem] border-4 border-white bg-forest-800 text-3xl font-bold text-white shadow-card sm:-mt-20 sm:h-32 sm:w-32"
            >
              {store.shopName.slice(0, 1)}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-extrabold tracking-tight text-forest-950 sm:text-3xl">{store.shopName}</h1>
              <span className="status-pill bg-forest-100 text-forest-900">
                ร้านผ่านการอนุมัติ
              </span>
            </div>
            <p className="mt-2 text-sm text-muted">
              {store.province ? `จังหวัด${store.province}` : 'ไม่ระบุจังหวัด'}
              <span aria-hidden="true"> · </span>
              {productCount} รายการสินค้า
            </p>
          </div>
        </div>
      </header>

      <section className="surface mt-6 grid gap-5 p-5 sm:grid-cols-[minmax(0,1fr)_18rem] sm:p-7">
        <div>
          <h2 className="text-lg font-semibold">เกี่ยวกับร้านและเกษตรกร</h2>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-stone-700">
            {store.description || 'ร้านนี้ยังไม่มีรายละเอียดเพิ่มเติม'}
          </p>
        </div>
        {store.contactPhone && (
          <div className="rounded-2xl bg-harvest-50 p-4">
            <h3 className="text-sm font-semibold">ติดต่อร้าน</h3>
            <a className="mt-2 inline-flex min-h-10 items-center font-bold text-forest-800 underline underline-offset-4" href={`tel:${store.contactPhone}`}>
              {store.contactPhone}
            </a>
          </div>
        )}
      </section>

      <section className="mt-12 sm:mt-16">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight text-forest-950 sm:text-3xl">สินค้าจากร้านนี้</h2>
            <p className="mt-1 text-sm text-stone-600">แสดงเฉพาะสินค้าที่เปิดขายอยู่</p>
          </div>
          <span className="rounded-full bg-white px-3 py-1.5 text-sm font-semibold text-muted">ทั้งหมด {productCount} รายการ</span>
        </div>

        {products.length === 0 ? (
          <p className="mt-5 rounded-2xl border border-dashed border-line bg-white p-10 text-center text-muted">ร้านนี้ยังไม่มีสินค้าที่เปิดขาย</p>
        ) : (
          <div className="mt-5 grid min-w-0 gap-4 sm:grid-cols-2 sm:gap-5 xl:grid-cols-3">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}

        {pageCount > 1 && (
          <nav aria-label="แบ่งหน้าสินค้าในร้าน" className="mt-8 flex items-center justify-center gap-4">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              className="button-secondary min-h-11 disabled:opacity-40"
            >
              ก่อนหน้า
            </button>
            <span className="text-sm text-stone-600">
              หน้า {page} / {pageCount}
            </span>
            <button
              type="button"
              disabled={page >= pageCount}
              onClick={() => setPage((current) => Math.min(pageCount, current + 1))}
              className="button-secondary min-h-11 disabled:opacity-40"
            >
              ถัดไป
            </button>
          </nav>
        )}
      </section>
    </section>
  );
}
