-- CreateIndex
CREATE INDEX "production_status_history_productionUnitId_productionJobId_idx" ON "production_status_history"("productionUnitId", "productionJobId");

-- CreateIndex
CREATE INDEX "production_units_replacementOfUnitId_productionJobId_idx" ON "production_units"("replacementOfUnitId", "productionJobId");

-- CreateIndex
CREATE INDEX "shipment_items_orderItemId_orderId_idx" ON "shipment_items"("orderItemId", "orderId");

-- CreateIndex
CREATE INDEX "shipment_items_shipmentId_orderId_idx" ON "shipment_items"("shipmentId", "orderId");

-- CreateIndex
CREATE INDEX "stock_movements_inventoryBalanceId_variantId_idx" ON "stock_movements"("inventoryBalanceId", "variantId");

-- CreateIndex
CREATE INDEX "stock_reservations_inventoryBalanceId_variantId_idx" ON "stock_reservations"("inventoryBalanceId", "variantId");
