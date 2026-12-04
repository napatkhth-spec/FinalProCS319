import { useState } from 'react';
import axios from 'axios';
import { Link, useParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { getPublicStorefront } from '../features/farmers/farmer.service';
import { ProductCard } from '../features/products/ProductCard';
import { listShopReviews } from '../features/reviews/shop-review.service';
import { getRatingPercentage } from '../features/reviews/rating-distribution';

const storePageSize = 24;

export function StorefrontPage() {
  const { farmerId = '' } = useParams();
  const [page, setPage] = useState(1);
  const [reviewPage, setReviewPage] = useState(1);
  const storefront = useQuery({
    queryKey: ['storefront', farmerId, page],
    queryFn: () => getPublicStorefront(farmerId, { page, pageSize: storePageSize }),
    enabled: Boolean(farmerId),
  });
  const shopReviews = useQuery({
    queryKey: ['shop-reviews', farmerId, reviewPage],
    queryFn: () => listShopReviews(farmerId, reviewPage, 10),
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
        <Link
          to="/products"
          className="inline-flex min-h-10 items-center text-sm font-semibold text-forest-800 underline-offset-4 hover:underline"
        >
          ← กลับไปหน้าสินค้า
        </Link>
        <div className="surface mt-6 p-6 sm:p-8">
          <h1 className="text-2xl font-bold">{isUnavailable ? 'ไม่พบหน้าร้าน' : 'โหลดหน้าร้านไม่สำเร็จ'}</h1>
          <p role="alert" className="mt-2 text-stone-600">
            {isUnavailable ? 'ร้านค้านี้ไม่มีข้อมูลสาธารณะหรือยังไม่ได้รับอนุมัติ' : 'เกิดข้อผิดพลาดในการเชื่อมต่อ กรุณาลองอีกครั้ง'}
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

  const { store, products, productCount, pagination, reviewSummary } = storefront.data;
  const pageCount = Math.max(1, Math.ceil(pagination.total / pagination.pageSize));
  const reviewPageCount = Math.max(
    1,
    Math.ceil((shopReviews.data?.pagination.total ?? reviewSummary.totalReviews) / 10),
  );

  return (
    <section className="page-shell">
      <Link
        to="/products"
        className="inline-flex min-h-10 items-center text-sm font-semibold text-forest-800 underline-offset-4 hover:underline"
      >
        ← กลับไปหน้าสินค้า
      </Link>

      <header className="surface mt-4 overflow-hidden">
        <div className="relative h-32 overflow-hidden bg-gradient-to-r from-forest-800 via-forest-700 to-[#829965] sm:h-48">
          <div
            aria-hidden="true"
            className="absolute -right-12 -top-28 h-72 w-72 rounded-full border-[3.5rem] border-white/[0.12] sm:right-16"
          />
          <div
            aria-hidden="true"
            className="absolute bottom-[-5rem] left-[35%] h-48 w-48 rounded-full bg-[#d9e9be]/20 blur-2xl"
          />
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
              <h1 className="text-2xl font-extrabold tracking-tight text-forest-950 sm:text-3xl">
                {store.shopName}
              </h1>
              <span className="status-pill bg-forest-100 text-forest-900">ร้านผ่านการอนุมัติ</span>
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
            <a
              className="mt-2 inline-flex min-h-10 items-center font-bold text-forest-800 underline underline-offset-4"
              href={`tel:${store.contactPhone}`}
            >
              {store.contactPhone}
            </a>
          </div>
        )}
      </section>

      <section aria-labelledby="shop-reviews-heading" className="mt-10 sm:mt-14">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2
              id="shop-reviews-heading"
              className="text-2xl font-extrabold tracking-tight text-forest-950 sm:text-3xl"
            >
              รีวิวจากผู้ซื้อ
            </h2>
            <p className="mt-1 text-sm text-stone-600">ประสบการณ์จากผู้ซื้อที่ได้รับสินค้าแล้ว</p>
          </div>
          <span className="rounded-full bg-white px-3 py-1.5 text-sm font-semibold text-muted">
            {reviewSummary.totalReviews} รีวิว
          </span>
        </div>

        <div className="surface mt-4 grid gap-5 p-5 sm:grid-cols-[minmax(12rem,0.8fr)_minmax(0,1.2fr)] sm:p-6">
          <div className="flex flex-col justify-center rounded-2xl bg-forest-50 p-5 text-center">
            <strong className="text-4xl font-extrabold tabular-nums text-forest-950">
              {reviewSummary.averageRating.toFixed(1)}
            </strong>
            <span
              className="mt-1 text-xl tracking-wide text-harvest-600"
              aria-label={`${reviewSummary.averageRating} จาก 5 ดาว`}
            >
              {'★'.repeat(Math.round(reviewSummary.averageRating))}
              {'☆'.repeat(5 - Math.round(reviewSummary.averageRating))}
            </span>
            <span className="mt-1 text-sm text-muted">จาก {reviewSummary.totalReviews} รีวิว</span>
          </div>
          <div className="space-y-2" aria-label="สัดส่วนคะแนนรีวิว">
            {[5, 4, 3, 2, 1].map((rating) => {
              const count =
                reviewSummary.ratingDistribution[
                  String(rating) as keyof typeof reviewSummary.ratingDistribution
                ] ?? 0;
              const percent = getRatingPercentage(count, reviewSummary.totalReviews);
              return (
                <div
                  key={rating}
                  className="grid grid-cols-[3.5rem_minmax(0,1fr)_2.5rem] items-center gap-3 text-sm"
                >
                  <span className="whitespace-nowrap text-stone-700">{rating} ดาว</span>
                  <div
                    className="h-2.5 w-full min-w-0 overflow-hidden rounded-full bg-stone-100"
                    role="progressbar"
                    aria-label={`${rating} ดาว`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={percent}
                  >
                    <div
                      className="h-full max-w-full rounded-full bg-harvest-500"
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                  <span className="text-right tabular-nums text-muted">{count}</span>
                </div>
              );
            })}
          </div>
        </div>

        {shopReviews.isPending ? (
          <div role="status" className="surface mt-4 space-y-3 p-5">
            <p className="text-sm text-muted">กำลังโหลดรีวิวร้าน…</p>
            <div className="h-20 animate-pulse rounded-xl bg-stone-100" />
          </div>
        ) : shopReviews.isError ? (
          <div className="mt-4 rounded-2xl border border-red-200 bg-red-50 p-5">
            <p role="alert" className="text-sm text-red-800">
              โหลดรีวิวร้านไม่สำเร็จ
            </p>
            <button
              type="button"
              disabled={shopReviews.isFetching}
              onClick={() => void shopReviews.refetch()}
              className="button-secondary mt-3 min-h-10 text-sm"
            >
              {shopReviews.isFetching ? 'กำลังโหลด…' : 'ลองอีกครั้ง'}
            </button>
          </div>
        ) : shopReviews.data.items.length === 0 ? (
          <p className="mt-4 rounded-2xl border border-dashed border-line bg-white p-8 text-center text-muted">
            ร้านนี้ยังไม่มีรีวิว
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            {shopReviews.data.items.map((review) => (
              <article key={review.id} className="surface p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="font-semibold text-stone-900">{review.reviewerName}</h3>
                    <p className="mt-1 text-xs text-muted">
                      รีวิวเมื่อ{' '}
                      {new Intl.DateTimeFormat('th-TH', { dateStyle: 'medium' }).format(
                        new Date(review.createdAt),
                      )}
                    </p>
                    {review.updatedAt !== review.createdAt && (
                      <p className="mt-1 text-xs text-muted">
                        แก้ไขเมื่อ{' '}
                        {new Intl.DateTimeFormat('th-TH', { dateStyle: 'medium' }).format(
                          new Date(review.updatedAt),
                        )}
                      </p>
                    )}
                  </div>
                  <span
                    className="text-lg tracking-wide text-harvest-600"
                    aria-label={`${review.rating} จาก 5 ดาว`}
                  >
                    {'★'.repeat(review.rating)}
                    {'☆'.repeat(5 - review.rating)}
                  </span>
                </div>
                <p className="mt-3 whitespace-pre-wrap break-words leading-6 text-stone-700">
                  {review.comment}
                </p>
              </article>
            ))}
          </div>
        )}

        {shopReviews.isSuccess && reviewPageCount > 1 && (
          <nav aria-label="แบ่งหน้ารีวิวร้าน" className="mt-5 flex items-center justify-center gap-4">
            <button
              type="button"
              disabled={reviewPage <= 1 || shopReviews.isFetching}
              onClick={() => setReviewPage((current) => Math.max(1, current - 1))}
              className="button-secondary min-h-11 disabled:opacity-40"
            >
              ก่อนหน้า
            </button>
            <span className="text-sm text-stone-600">
              หน้า {reviewPage} / {reviewPageCount}
            </span>
            <button
              type="button"
              disabled={reviewPage >= reviewPageCount || shopReviews.isFetching}
              onClick={() => setReviewPage((current) => Math.min(reviewPageCount, current + 1))}
              className="button-secondary min-h-11 disabled:opacity-40"
            >
              ถัดไป
            </button>
          </nav>
        )}
      </section>

      <section className="mt-12 sm:mt-16">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight text-forest-950 sm:text-3xl">
              สินค้าจากร้านนี้
            </h2>
            <p className="mt-1 text-sm text-stone-600">แสดงเฉพาะสินค้าที่เปิดขายอยู่</p>
          </div>
          <span className="rounded-full bg-white px-3 py-1.5 text-sm font-semibold text-muted">
            ทั้งหมด {productCount} รายการ
          </span>
        </div>

        {products.length === 0 ? (
          <p className="mt-5 rounded-2xl border border-dashed border-line bg-white p-10 text-center text-muted">
            ร้านนี้ยังไม่มีสินค้าที่เปิดขาย
          </p>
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
