import { KitchenRequestDispatchService } from "../application/kitchen-dispatch-service";
import { ApiKitchenDispatchRepository } from "./api-kitchen-dispatch-repository";

export const kitchenRequestDispatchService = new KitchenRequestDispatchService(new ApiKitchenDispatchRepository());
