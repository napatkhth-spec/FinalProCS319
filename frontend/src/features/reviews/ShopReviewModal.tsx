import { useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { Star } from 'lucide-react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ConfirmationModal } from '../../components/ConfirmationModal';
import { FieldError } from '../../components/FieldError';
import { Modal } from '../../components/Modal';
import { useInlineValidation } from '../../hooks/useInlineValidation';
import { useNotificationStore } from '../../stores/notification.store';
import { useAuthStore } from '../../stores/auth.store';
import type { ShopReview, ShopReviewStatusEntry } from '../../types';
import { getNextShopReviewRating, type ShopReviewRatingKey } from './shop-review-logic';
import { createShopReview, deleteShopReview, updateShopReview } from './shop-review.service';

interface ShopReviewModalProps {
  orderId: string;
  farmerId: string;
  shopName: string;
  review: ShopReviewStatusEntry['review'];
  onClose: () => void;
}

export function ShopReviewModal({ orderId, farmerId, shopName, review, onClose }: ShopReviewModalProps) {
  const queryClient = useQueryClient();
  const userId = useAuthStore((state) => state.user?.id);
  const validation = useInlineValidation();
  const [rating, setRating] = useState(review?.rating ?? 5);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState(review?.comment ?? '');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const submittingRef = useRef(false);
  const starRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const notify = useNotificationStore((state) => state.notify);

  function updateReviewStatus(value: ShopReview | null) {
    queryClient.setQueryData<ShopReviewStatusEntry[]>(['shop-review-order-status', userId], (current) =>
      current?.map((entry) =>
        entry.orderId === orderId
          ? {
              ...entry,
              review: value
                ? {
                    id: value.id,
                    rating: value.rating,
                    comment: value.comment,
                    createdAt: value.createdAt,
                    updatedAt: value.updatedAt,
                  }
                : null,
            }
          : entry,
      ),
    );
  }

  async function refreshRelatedQueries() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['shop-review-order-status', userId] }),
      queryClient.invalidateQueries({ queryKey: ['shop-reviews', farmerId] }),
      queryClient.invalidateQueries({ queryKey: ['storefront', farmerId] }),
    ]);
  }

  const saveMutation = useMutation({
    mutationFn: () =>
      review
        ? updateShopReview(review.id, { rating, comment })
        : createShopReview({ orderId, rating, comment }),
    onSuccess: async (saved) => {
      updateReviewStatus(saved);
      notify('success', review ? 'แก้ไขรีวิวแล้ว' : 'ส่งรีวิวแล้ว', `ขอบคุณที่แบ่งปันความคิดเห็นเกี่ยวกับร้าน ${shopName}`);
      await refreshRelatedQueries();
      onClose();
    },
    onError: () => {
      notify('error', review ? 'แก้ไขรีวิวไม่สำเร็จ' : 'ส่งรีวิวไม่สำเร็จ', 'ไม่สามารถบันทึกรีวิวได้ กรุณาลองอีกครั้ง');
    },
    onSettled: () => {
      submittingRef.current = false;
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => deleteShopReview(review!.id),
    onSuccess: async () => {
      updateReviewStatus(null);
      notify('success', 'ลบรีวิวแล้ว', 'ลบรีวิวร้านค้าของคุณเรียบร้อย');
      await refreshRelatedQueries();
      onClose();
    },
    onError: () => {
      notify('error', 'ลบรีวิวไม่สำเร็จ', 'ไม่สามารถลบรีวิวได้ กรุณาลองอีกครั้ง');
    },
    onSettled: () => {
      submittingRef.current = false;
    },
  });

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submittingRef.current || saveMutation.isPending) return;
    if (!validation.validateForm(event.currentTarget)) return;
    submittingRef.current = true;
    saveMutation.mutate();
  }

  function handleStarKeyDown(event: KeyboardEvent<HTMLButtonElement>, current: number) {
    if (!['ArrowRight', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const next = getNextShopReviewRating(current, event.key as ShopReviewRatingKey);
    setRating(next);
    starRefs.current[next - 1]?.focus();
  }

  function confirmReviewDelete() {
    if (submittingRef.current || deleteMutation.isPending) return;
    submittingRef.current = true;
    deleteMutation.mutate();
  }

  if (confirmDelete && review) {
    return (
      <ConfirmationModal
        title="ยืนยันลบรีวิวร้านค้า"
        description={`ต้องการลบรีวิวร้าน “${shopName}” ใช่หรือไม่? การลบไม่สามารถกู้คืนรีวิวได้`}
        confirmLabel="ยืนยันลบรีวิว"
        pendingLabel="กำลังลบ…"
        isPending={deleteMutation.isPending}
        onCancel={() => setConfirmDelete(false)}
        onConfirm={confirmReviewDelete}
      />
    );
  }

  const shownRating = hoverRating || rating;
  return (
    <Modal
      title={review ? 'แก้ไขรีวิวร้านค้า' : 'รีวิวร้านค้า'}
      description={`แบ่งปันประสบการณ์ของคุณกับร้าน ${shopName}`}
      onClose={onClose}
      closeDisabled={saveMutation.isPending}
      size="lg"
    >
      <form noValidate className="mt-5 space-y-5" onSubmit={handleSubmit}>
        <section className="rounded-2xl bg-forest-50 p-4">
          <p className="text-sm text-muted">ร้านค้า</p>
          <h3 className="mt-1 font-bold text-forest-950">{shopName}</h3>
        </section>

        <fieldset>
          <legend className="text-sm font-semibold text-stone-800">ให้คะแนนร้านค้า</legend>
          <div
            role="radiogroup"
            aria-label="คะแนนร้านค้า 1 ถึง 5 ดาว"
            className="mt-2 flex items-center gap-1"
            onMouseLeave={() => setHoverRating(0)}
          >
            {[1, 2, 3, 4, 5].map((value) => (
              <button
                key={value}
                ref={(element) => {
                  starRefs.current[value - 1] = element;
                }}
                type="button"
                role="radio"
                aria-checked={rating === value}
                aria-label={`${value} ดาว`}
                tabIndex={rating === value ? 0 : -1}
                onMouseEnter={() => setHoverRating(value)}
                onFocus={() => setHoverRating(value)}
                onBlur={() => setHoverRating(0)}
                onClick={() => setRating(value)}
                onKeyDown={(event) => handleStarKeyDown(event, value)}
                disabled={saveMutation.isPending}
                className="rounded-lg p-1 text-harvest-600 transition hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-700 disabled:opacity-60"
              >
                <Star size={32} fill={value <= shownRating ? 'currentColor' : 'none'} aria-hidden="true" />
              </button>
            ))}
            <span className="ml-2 text-sm font-semibold text-forest-900" aria-live="polite">
              {rating} จาก 5 ดาว
            </span>
          </div>
        </fieldset>

        <label className="block text-sm font-semibold text-stone-800">
          ความคิดเห็น
          <textarea
            required
            maxLength={2000}
            rows={4}
            value={comment}
            onChange={(event) => {
              setComment(event.target.value);
              validation.handleChange(event);
            }}
            className="field-control mt-1.5"
            {...validation.fieldProps('shopReviewComment', 'ความคิดเห็น')}
          />
          <FieldError
            id={validation.errorId('shopReviewComment')}
            message={validation.errors.shopReviewComment}
          />
          <span className="mt-1 block text-right text-xs font-normal text-muted">{comment.length}/2000</span>
        </label>

        <div className="flex flex-col-reverse gap-3 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
          {review ? (
            <button
              type="button"
              disabled={saveMutation.isPending}
              onClick={() => setConfirmDelete(true)}
              className="min-h-11 text-sm font-semibold text-red-700 underline-offset-4 hover:underline disabled:opacity-50 sm:mr-auto"
            >
              ลบรีวิว
            </button>
          ) : (
            <span />
          )}
          <div className="flex flex-col-reverse gap-3 sm:flex-row">
            <button
              type="button"
              disabled={saveMutation.isPending}
              onClick={onClose}
              className="button-secondary"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={saveMutation.isPending}
              className="button-primary disabled:opacity-60"
            >
              {saveMutation.isPending ? 'กำลังบันทึก…' : review ? 'บันทึกการแก้ไข' : 'ส่งรีวิว'}
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
