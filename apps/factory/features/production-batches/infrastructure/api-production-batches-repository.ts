import type {
  AcknowledgeDeviationsRequest,
  ProductionBatchConsumeRequest,
  ProductionBatchCreateRequest,
  ProductionRunCreateRequest,
  RecordFrozenOutputRequest,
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

  createRun(body: ProductionRunCreateRequest) {
    return productionBatchesApi.createRun(body);
  }

  consume(id: string, body: ProductionBatchConsumeRequest) {
    return productionBatchesApi.consume(id, body);
  }

  recordFrozenOutput(id: string, body: RecordFrozenOutputRequest) {
    return productionBatchesApi.recordFrozenOutput(id, body);
  }

  acknowledgeDeviations(id: string, body: AcknowledgeDeviationsRequest) {
    return productionBatchesApi.acknowledgeDeviations(id, body);
  }

  cost(id: string) {
    return productionBatchesApi.cost(id);
  }

  deviations(id: string) {
    return productionBatchesApi.deviations(id);
  }

  yield(id: string) {
    return productionBatchesApi.yield(id);
  }

  finalize(id: string) {
    return productionBatchesApi.finalize(id);
  }
}
