-- Add store-level reviews linked to existing delivered orders.
-- Restrict prevents deleting an order that has a review; no existing rows are changed.
CREATE TABLE "shop_reviews" (
    "id" UUID NOT NULL,
    "orderId" UUID NOT NULL,
    "rating" INTEGER NOT NULL,
    "comment" VARCHAR(2000) NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    CONSTRAINT "shop_reviews_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "shop_reviews_rating_check" CHECK ("rating" >= 1 AND "rating" <= 5)
);

CREATE UNIQUE INDEX "shop_reviews_orderId_key" ON "shop_reviews"("orderId");

ALTER TABLE "shop_reviews"
  ADD CONSTRAINT "shop_reviews_orderId_fkey"
  FOREIGN KEY ("orderId") REFERENCES "orders"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;
