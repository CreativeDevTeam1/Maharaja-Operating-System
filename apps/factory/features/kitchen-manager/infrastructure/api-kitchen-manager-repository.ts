import type { KitchenRequestResponse } from "@maharaja/api/factory";
import { kitchenRequestsApi } from "../../../lib/api";
import type { KitchenManagerRepository } from "../application/kitchen-manager-service";
import type { KitchenDelivery, KitchenManagerWorkspace } from "../domain/types";
import { kitchenManagerWorkspace } from "./mock-kitchen-manager-repository";

function totalApproved(request: KitchenRequestResponse) {
  return request.lines.reduce((sum, line) => sum + (line.approvedQtyG ?? 0), 0);
}

function toDelivery(request: KitchenRequestResponse): KitchenDelivery {
  const dispatchedGrams = totalApproved(request);
  return {
    id: request.dispatchVoucherId ?? request.id,
    requestId: request.id,
    area: "Main Kitchen",
    dispatchedGrams,
    receivedGrams: 0,
    varianceGrams: -dispatchedGrams,
    status: "Ready for confirmation",
    driverNote: "Edit received quantities before confirming.",
    updatedAt: request.dispatchedAt ?? request.approvedAt ?? request.submittedAt,
    lines: request.lines.map((line) => ({
      id: line.id,
      itemId: line.itemId,
      requestedQtyG: line.requestedQtyG,
      approvedQtyG: line.approvedQtyG ?? line.requestedQtyG,
    })),
  };
}

export class ApiKitchenManagerRepository implements KitchenManagerRepository {
  async getWorkspace(): Promise<KitchenManagerWorkspace> {
    const dispatched = await kitchenRequestsApi.list({ status: "DISPATCHED", limit: 100, offset: 0 });
    const deliveries = dispatched.map(toDelivery);
    return {
      ...kitchenManagerWorkspace,
      generatedAt: new Date().toLocaleString("en-GB"),
      deliveries,
      kpis: kitchenManagerWorkspace.kpis.map((kpi) =>
        kpi.id === "deliveries"
          ? { ...kpi, value: String(deliveries.length), sub: "Waiting receipt confirmation", tone: deliveries.length ? "warning" : "success" }
          : kpi,
      ),
    };
  }

  async confirmDelivery(requestId: string, receivedQtyByLineId: Record<string, number>): Promise<void> {
    await kitchenRequestsApi.confirmReceipt(requestId, { receivedQtyByLineId });
  }
}
