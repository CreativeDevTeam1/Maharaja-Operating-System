import type {
  AcknowledgeDeviationsRequest,
  ProductionBatchConsumeRequest,
  ProductionBatchCreateRequest,
  ProductionBatchFinalizeRequest,
  ProductionBatchStageRequest,
  ProductionBatchSummaryParams,
} from "@maharaja/api/factory";
import { productionBatchesApi } from "@/lib/api";

export class ApiProductionBatchesRepository {
  list(params: ProductionBatchSummaryParams = {}) {
    return productionBatchesApi.list({ limit: 100, offset: 0, ...params });
  }

  get(id: string) {
    return productionBatchesApi.get(id);
  }

  create(body: ProductionBatchCreateRequest) {
    return productionBatchesApi.create(body);
  }

  addStage(id: string, body: ProductionBatchStageRequest) {
    return productionBatchesApi.addStage(id, body);
  }

  consume(id: string, body: ProductionBatchConsumeRequest) {
    return productionBatchesApi.consume(id, body);
  }

  acknowledgeDeviations(id: string, body: AcknowledgeDeviationsRequest = {}) {
    return productionBatchesApi.acknowledgeDeviations(id, body);
  }

  cost(id: string) {
    return productionBatchesApi.cost(id);
  }

  deviations(id: string) {
    return productionBatchesApi.deviations(id);
  }

  finalize(id: string, body: ProductionBatchFinalizeRequest) {
    return productionBatchesApi.finalize(id, body);
  }
}
