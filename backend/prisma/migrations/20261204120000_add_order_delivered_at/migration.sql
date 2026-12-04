-- Add the buyer's delivery confirmation timestamp without changing existing rows.
ALTER TABLE "orders"
ADD COLUMN "deliveredAt" TIMESTAMP(3);
