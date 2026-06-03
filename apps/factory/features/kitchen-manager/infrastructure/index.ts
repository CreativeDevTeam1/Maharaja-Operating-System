import { KitchenManagerService } from "../application/kitchen-manager-service";
import { ApiKitchenManagerRepository } from "./api-kitchen-manager-repository";

export const kitchenManagerService = new KitchenManagerService(new ApiKitchenManagerRepository());
