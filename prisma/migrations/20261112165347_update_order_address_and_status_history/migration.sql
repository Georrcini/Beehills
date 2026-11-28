
-- Add the required order status type.
ALTER TABLE "order_status_history"
ADD COLUMN "type" "OrderStatus";

-- Preserve existing status values.
UPDATE "order_status_history"
SET "type" = "newStatus"
WHERE "type" IS NULL;

-- Enforce the required status type.
ALTER TABLE "order_status_history"
ALTER COLUMN "type" SET NOT NULL;

-- Add an index for order address lookup by order and creation date.
CREATE INDEX "order_addresses_orderId_createdAt_idx"
ON "order_addresses"("orderId", "createdAt");
