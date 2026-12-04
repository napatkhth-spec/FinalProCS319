import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createReview,
  deleteReview,
  listProductReviews,
  updateReview,
} from '../features/reviews/review.service';
import { getProduct, productImageUrl } from '../features/products/product.service';
import { useAuthStore } from '../stores/auth.store';
import { AddToCartButton } from '../features/cart/AddToCartButton';
import { ConfirmationModal } from '../components/ConfirmationModal';
import { useNotificationStore } from '../stores/notification.store';
import type { Review } from '../types';
import { PageHeader } from '../components/PageHeader';

export function ProductDetailPage() {
  const { productId = '' } = useParams();
  const user = useAuthStore((state) => state.user);
  const queryClient = useQueryClient();
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [editingReviewId, setEditingReviewId] = useState<string | null>(null);
  const [reviewToDelete, setReviewToDelete] = useState<Review | null>(null);
  const [selectedImageId, setSelectedImageId] = useState<string | null>(null);
  const product = useQuery({
    queryKey: ['product', productId],
    queryFn: () => getProduct(productId),
    enabled: Boolean(productId),
  });
  const reviews = useQuery({
    queryKey: ['reviews', productId],
    queryFn: () => listProductReviews(productId),
    enabled: Boolean(productId),
  });
  const createMutation = useMutation({
    mutationFn: () => createReview({ productId, rating, comment: comment || undefined }),
    onSuccess: async () => {
      setComment('');
      await queryClient.invalidateQueries({ queryKey: ['reviews', productId] });
      useNotificationStore.getState().notify('success', 'ส่งรีวิวแล้ว', 'ขอบคุณที่แบ่งปันความคิดเห็น');
    },
    onError: () => {
      useNotificationStore
        .getState()
        .notify('error', 'ส่งรีวิวไม่สำเร็จ', 'ไม่สามารถส่งรีวิวได้ กรุณาตรวจสอบแล้วลองอีกครั้ง');
    },
  });
  const updateMutation = useMutation({
    mutationFn: () => updateReview(editingReviewId!, { rating, comment }),
    onSuccess: async () => {
      setEditingReviewId(null);
      setComment('');
      await queryClient.invalidateQueries({ queryKey: ['reviews', productId] });
      useNotificationStore.getState().notify('success', 'แก้ไขรีวิวแล้ว', 'บันทึกการเปลี่ยนแปลงเรียบร้อย');
    },
    onError: () => {
      useNotificationStore.getState().notify('error', 'แก้ไขรีวิวไม่สำเร็จ', 'ไม่สามารถบันทึกรีวิวได้ กรุณาลองอีกครั้ง');
    },
  });
  const deleteMutation = useMutation({
    mutationFn: deleteReview,
    onSuccess: async () => {
      setReviewToDelete(null);
      await queryClient.invalidateQueries({ queryKey: ['reviews', productId] });
      useNotificationStore.getState().notify('success', 'ลบรีวิวแล้ว', 'ลบรีวิวของคุณเรียบร้อย');
    },
    onError: () => {
      useNotificationStore.getState().notify('error', 'ลบรีวิวไม่สำเร็จ', 'ไม่สามารถลบรีวิวนี้ได้ กรุณาลองอีกครั้ง');
    },
  });

  if (product.isPending)
    return (
      <p role="status" className="page-shell text-muted">
        กำลังโหลดสินค้า…
      </p>
    );
  if (product.isError)
    return (
      <section className="page-shell">
        <p role="alert" className="surface border-red-200 bg-red-50 p-5 text-red-800">
          โหลดสินค้าไม่สำเร็จ กรุณาลองอีกครั้ง
        </p>
        <Link to="/products" className="mt-3 inline-block underline">
          กลับไปหน้าสินค้า
        </Link>
      </section>
    );
  const item = product.data;
  const mainImage =
    item.images?.find((image) => image.id === selectedImageId) ??
    item.images?.find((image) => image.isPrimary) ??
    item.images?.[0];

  return (
    <section className="page-shell">
      <Link
        to="/products"
        className="mb-5 inline-flex min-h-10 items-center text-sm font-semibold text-forest-800 hover:underline"
      >
        ← สินค้าทั้งหมด
      </Link>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(20rem,0.9fr)] lg:gap-10">
        <div className="min-w-0">
          <div className="flex min-h-[22rem] items-center justify-center overflow-hidden rounded-[1.5rem] border border-line bg-white p-5 sm:min-h-[32rem] sm:p-8">
            {mainImage ? (
              <img
                src={productImageUrl(mainImage)}
                alt={item.name}
                className="max-h-[28rem] w-full rounded-xl object-contain"
              />
            ) : (
              <span>ไม่มีรูปสินค้า</span>
            )}
          </div>
          {(item.images?.length ?? 0) > 1 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {item.images?.map((image, index) => (
                <button
                  key={image.id}
                  type="button"
                  onClick={() => setSelectedImageId(image.id)}
                  aria-label={`แสดงรูปที่ ${index + 1}`}
                  aria-pressed={mainImage?.id === image.id}
                  className={`rounded-xl border-2 bg-white p-1.5 transition ${mainImage?.id === image.id ? 'border-forest-700 shadow-card' : 'border-transparent hover:border-line'}`}
                >
                  <img
                    src={productImageUrl(image)}
                    alt={`${item.name} รูปที่ ${index + 1}`}
                    className="h-16 w-16 rounded-lg object-cover sm:h-20 sm:w-20"
                  />
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="surface min-w-0 p-5 sm:p-7 lg:sticky lg:top-28">
          <p className="page-heading__eyebrow">{item.category?.name ?? 'สินค้าเกษตร'}</p>
          <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-forest-950 sm:text-4xl">
            {item.name}
          </h1>
          <p className="mt-4 whitespace-pre-wrap leading-7 text-muted">
            {item.description || 'ไม่มีรายละเอียดสินค้า'}
          </p>
          <div className="mt-6 rounded-2xl bg-harvest-50 px-4 py-4">
            <p className="text-3xl font-extrabold tabular-nums tracking-tight text-forest-950">
              ฿
              {Number(item.price).toLocaleString('th-TH', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}{' '}
              <span className="text-base font-semibold text-muted">/ {item.unit}</span>
            </p>
            <p className="mt-2 text-sm text-muted">
              คงเหลือ {item.stock} {item.unit}
            </p>
          </div>
          <p className="mt-5 text-sm text-muted">
            จัดจำหน่ายโดย{' '}
            {item.farmer ? (
              <Link
                to={`/stores/${item.farmer.id}`}
                className="font-bold text-forest-800 underline underline-offset-4"
              >
                {item.farmer.shopName}
              </Link>
            ) : (
              'เกษตรกร'
            )}
            {item.farmer?.province ? ` · ${item.farmer.province}` : ''} · คงเหลือ {item.stock}
          </p>
          <AddToCartButton product={item} className="mt-6 w-full !min-h-12" />
        </div>
      </div>
      <section className="mt-12 border-t border-line pt-8 sm:mt-16 sm:pt-10">
        <PageHeader
          eyebrow="เสียงจากผู้ซื้อ"
          title="รีวิวสินค้า"
          description="ความคิดเห็นจากผู้ที่เคยซื้อสินค้านี้"
          aside={
            reviews.isSuccess ? (
              <span className="rounded-full bg-white px-3 py-1.5 text-sm font-semibold text-muted">
                {reviews.data.length} รีวิว
              </span>
            ) : undefined
          }
        />
        {reviews.isPending ? (
          <p role="status" className="mt-4">
            กำลังโหลดรีวิว…
          </p>
        ) : reviews.isError ? (
          <p role="alert" className="mt-4 text-red-700">
            โหลดรีวิวไม่สำเร็จ
          </p>
        ) : reviews.data.length === 0 ? (
          <p className="mt-4 text-stone-600">ยังไม่มีรีวิว</p>
        ) : (
          <div className="mt-4 space-y-3">
            {reviews.data.map((review) => (
              <article key={review.id} className="surface p-4 sm:p-5">
                <div className="flex items-center justify-between">
                  <strong>{review.user.fullName}</strong>
                  <span aria-label={`${review.rating} จาก 5 ดาว`}>
                    {'★'.repeat(review.rating)}
                    {'☆'.repeat(5 - review.rating)}
                  </span>
                </div>
                {review.comment && (
                  <p className="mt-2 whitespace-pre-wrap text-stone-700">{review.comment}</p>
                )}
              </article>
            ))}
          </div>
        )}
        {reviews.data?.some((review) => review.userId === user?.id) && user?.roles.includes('BUYER') && (
          <p className="mt-3 text-xs text-stone-500">คุณมีรีวิวสินค้านี้แล้ว สามารถแก้ไขหรือลบรีวิวเดิมได้</p>
        )}
        {user?.roles.includes('BUYER') && !reviews.data?.some((review) => review.userId === user.id) ? (
          <form
            className="mt-6 max-w-2xl space-y-4 rounded-2xl border border-line bg-white p-5 shadow-card sm:p-6"
            onSubmit={(event) => {
              event.preventDefault();
              createMutation.mutate();
            }}
          >
            <h3 className="font-semibold">เขียนรีวิว</h3>
            <label className="block text-sm">
              คะแนน
              <select
                value={rating}
                onChange={(event) => setRating(Number(event.target.value))}
                className="field-control mt-1 max-w-xs"
              >
                {[5, 4, 3, 2, 1].map((value) => (
                  <option key={value} value={value}>
                    {value} ดาว
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm">
              ความคิดเห็น
              <textarea
                maxLength={2000}
                value={comment}
                onChange={(event) => setComment(event.target.value)}
                className="field-control mt-1"
              />
            </label>
            <button disabled={createMutation.isPending} className="button-primary disabled:opacity-50">
              {createMutation.isPending ? 'กำลังส่ง…' : 'ส่งรีวิว'}
            </button>
          </form>
        ) : null}
        {user?.roles.includes('BUYER') && editingReviewId && (
          <form
            className="mt-6 max-w-2xl space-y-4 rounded-2xl border border-line bg-white p-5 shadow-card sm:p-6"
            onSubmit={(event) => {
              event.preventDefault();
              updateMutation.mutate();
            }}
          >
            <h3 className="font-semibold">แก้ไขรีวิว</h3>
            <label className="block text-sm">
              คะแนน
              <select
                value={rating}
                onChange={(event) => setRating(Number(event.target.value))}
                className="field-control mt-1 max-w-xs"
              >
                {[5, 4, 3, 2, 1].map((value) => (
                  <option key={value} value={value}>
                    {value} ดาว
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm">
              ความคิดเห็น
              <textarea
                maxLength={2000}
                value={comment}
                onChange={(event) => setComment(event.target.value)}
                className="field-control mt-1"
              />
            </label>
            <div className="flex gap-3">
              <button disabled={updateMutation.isPending} className="button-primary">
                บันทึกรีวิว
              </button>
              <button type="button" onClick={() => setEditingReviewId(null)} className="button-secondary">
                ยกเลิก
              </button>
            </div>
          </form>
        )}
        {user?.roles.includes('BUYER') &&
          reviews.data
            ?.filter((review) => review.userId === user.id)
            .map((review) => (
              <div key={`own-review-${review.id}`} className="mt-3 flex gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setEditingReviewId(review.id);
                    setRating(review.rating);
                    setComment(review.comment ?? '');
                  }}
                  className="text-sm text-green-800 underline"
                >
                  แก้ไขรีวิวของฉัน
                </button>
                <button
                  type="button"
                  disabled={deleteMutation.isPending}
                  onClick={() => setReviewToDelete(review)}
                  className="text-sm text-red-700 underline"
                >
                  ลบรีวิวของฉัน
                </button>
              </div>
            ))}
      </section>
      {reviewToDelete && (
        <ConfirmationModal
          title="ยืนยันลบรีวิว"
          description={`ต้องการลบรีวิวคะแนน ${reviewToDelete.rating} ดาว${reviewToDelete.comment ? ` “${reviewToDelete.comment.slice(0, 120)}”` : ''} ใช่หรือไม่?`}
          confirmLabel="ยืนยันลบ"
          pendingLabel="กำลังลบ…"
          isPending={deleteMutation.isPending}
          onCancel={() => setReviewToDelete(null)}
          onConfirm={() => deleteMutation.mutate(reviewToDelete.id)}
        />
      )}
    </section>
  );
}
