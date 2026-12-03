export function getRatingPercentage(count: number, totalReviews: number): number {
  if (!Number.isFinite(count) || !Number.isFinite(totalReviews) || totalReviews <= 0 || count <= 0) return 0;
  return Math.min(100, Math.max(0, (count / totalReviews) * 100));
}
