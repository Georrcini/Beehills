/*
  Warnings:

  - A unique constraint covering the columns `[id,orderId,variantId]` on the table `order_items` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateEnum
CREATE TYPE "StockMovementType" AS ENUM ('OPENING_STOCK', 'MANUAL_IN', 'MANUAL_OUT', 'ORDER_DISPATCH', 'RETURN_IN', 'DAMAGE_OUT', 'LOSS_OUT', 'CORRECTION_IN', 'CORRECTION_OUT');

-- CreateEnum
CREATE TYPE "StockReservationStatus" AS ENUM ('RESERVED', 'RELEASED', 'CONSUMED', 'EXPIRED');

-- CreateTable
CREATE TABLE "inventory_balances" (
    "id" TEXT NOT NULL,
    "variantId" TEXT NOT NULL,
    "onHandQuantity" INTEGER NOT NULL DEFAULT 0,
    "reservedQuantity" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "inventory_balances_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stock_movements" (
    "id" TEXT NOT NULL,
    "inventoryBalanceId" TEXT NOT NULL,
    "variantId" TEXT NOT NULL,
    "type" "StockMovementType" NOT NULL,
    "quantityDelta" INTEGER NOT NULL,
    "reason" TEXT,
    "referenceType" TEXT,
    "referenceId" TEXT,
    "idempotencyKey" TEXT NOT NULL,
    "createdByUserId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "stock_movements_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stock_reservations" (
    "id" TEXT NOT NULL,
    "inventoryBalanceId" TEXT NOT NULL,
    "variantId" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "orderItemId" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "status" "StockReservationStatus" NOT NULL DEFAULT 'RESERVED',
    "expiresAt" TIMESTAMP(3),
    "reservedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "releasedAt" TIMESTAMP(3),
    "consumedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "stock_reservations_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "inventory_balances_variantId_key" ON "inventory_balances"("variantId");

-- CreateIndex
CREATE UNIQUE INDEX "inventory_balances_id_variantId_key" ON "inventory_balances"("id", "variantId");

-- CreateIndex
CREATE UNIQUE INDEX "stock_movements_idempotencyKey_key" ON "stock_movements"("idempotencyKey");

-- CreateIndex
CREATE INDEX "stock_movements_inventoryBalanceId_createdAt_idx" ON "stock_movements"("inventoryBalanceId", "createdAt");

-- CreateIndex
CREATE INDEX "stock_movements_variantId_createdAt_idx" ON "stock_movements"("variantId", "createdAt");

-- CreateIndex
CREATE INDEX "stock_movements_type_createdAt_idx" ON "stock_movements"("type", "createdAt");

-- CreateIndex
CREATE INDEX "stock_movements_referenceType_referenceId_idx" ON "stock_movements"("referenceType", "referenceId");

-- CreateIndex
CREATE INDEX "stock_movements_createdByUserId_idx" ON "stock_movements"("createdByUserId");

-- CreateIndex
CREATE UNIQUE INDEX "stock_reservations_orderItemId_key" ON "stock_reservations"("orderItemId");

-- CreateIndex
CREATE INDEX "stock_reservations_orderId_idx" ON "stock_reservations"("orderId");

-- CreateIndex
CREATE INDEX "stock_reservations_status_expiresAt_idx" ON "stock_reservations"("status", "expiresAt");

-- CreateIndex
CREATE INDEX "stock_reservations_inventoryBalanceId_status_idx" ON "stock_reservations"("inventoryBalanceId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "stock_reservations_orderItemId_orderId_variantId_key" ON "stock_reservations"("orderItemId", "orderId", "variantId");

-- CreateIndex
CREATE UNIQUE INDEX "order_items_id_orderId_variantId_key" ON "order_items"("id", "orderId", "variantId");

-- AddForeignKey
ALTER TABLE "inventory_balances" ADD CONSTRAINT "inventory_balances_variantId_fkey" FOREIGN KEY ("variantId") REFERENCES "product_variants"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_movements" ADD CONSTRAINT "stock_movements_inventoryBalanceId_variantId_fkey" FOREIGN KEY ("inventoryBalanceId", "variantId") REFERENCES "inventory_balances"("id", "variantId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_movements" ADD CONSTRAINT "stock_movements_createdByUserId_fkey" FOREIGN KEY ("createdByUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_reservations" ADD CONSTRAINT "stock_reservations_inventoryBalanceId_variantId_fkey" FOREIGN KEY ("inventoryBalanceId", "variantId") REFERENCES "inventory_balances"("id", "variantId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_reservations" ADD CONSTRAINT "stock_reservations_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_reservations" ADD CONSTRAINT "stock_reservations_orderItemId_orderId_variantId_fkey" FOREIGN KEY ("orderItemId", "orderId", "variantId") REFERENCES "order_items"("id", "orderId", "variantId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Inventory balance constraints
ALTER TABLE "inventory_balances"
ADD CONSTRAINT "inventory_balances_on_hand_nonnegative"
CHECK ("onHandQuantity" >= 0);

ALTER TABLE "inventory_balances"
ADD CONSTRAINT "inventory_balances_reserved_nonnegative"
CHECK ("reservedQuantity" >= 0);

ALTER TABLE "inventory_balances"
ADD CONSTRAINT "inventory_balances_reserved_lte_on_hand"
CHECK ("reservedQuantity" <= "onHandQuantity");


-- Stock movement constraints
ALTER TABLE "stock_movements"
ADD CONSTRAINT "stock_movements_quantity_nonzero"
CHECK ("quantityDelta" <> 0);

ALTER TABLE "stock_movements"
ADD CONSTRAINT "stock_movements_direction_valid"
CHECK (
    ("type" IN ('OPENING_STOCK', 'MANUAL_IN', 'RETURN_IN', 'CORRECTION_IN')
        AND "quantityDelta" > 0)
    OR
    ("type" IN ('MANUAL_OUT', 'ORDER_DISPATCH', 'DAMAGE_OUT', 'LOSS_OUT', 'CORRECTION_OUT')
        AND "quantityDelta" < 0)
);

ALTER TABLE "stock_movements"
ADD CONSTRAINT "stock_movements_reason_required"
CHECK (
    "type" NOT IN (
        'MANUAL_IN',
        'MANUAL_OUT',
        'DAMAGE_OUT',
        'LOSS_OUT',
        'CORRECTION_IN',
        'CORRECTION_OUT'
    )
    OR NULLIF(TRIM("reason"), '') IS NOT NULL
);


-- Stock reservation constraints
ALTER TABLE "stock_reservations"
ADD CONSTRAINT "stock_reservations_quantity_positive"
CHECK ("quantity" > 0);
