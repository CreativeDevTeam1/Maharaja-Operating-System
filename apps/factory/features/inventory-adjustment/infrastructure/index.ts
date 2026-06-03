import { InventoryAdjustmentService } from "../application/inventory-adjustment-service";
import { ApiInventoryAdjustmentRepository } from "./api-inventory-adjustment-repository";

export const inventoryAdjustmentService = new InventoryAdjustmentService(new ApiInventoryAdjustmentRepository());
