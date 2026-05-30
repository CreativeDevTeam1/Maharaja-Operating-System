"use client";

import * as React from "react";
import { formatDateValue } from "../domain/formatting";
import { validateBranchDispatch, type BranchDispatchValidation } from "../domain/validation";
import type {
  BranchDispatchDraft,
  BranchDispatchRequest,
  BranchDispatchResult,
  DistributionBatch,
} from "../domain/types";
import { BranchDistributionService } from "./branch-distribution-service";
import { MockBranchDistributionRepository } from "../infrastructure/mock-branch-distribution-repository";

const service = new BranchDistributionService(new MockBranchDistributionRepository());

const initialDraft: BranchDispatchDraft = {
  selectedBatchId: "",
  dispatchQuantity: "",
  packageCount: "4",
  handoffNote: "Courier: internal fleet / handoff to branch receiver",
  dispatchDate: "",
  dispatchTime: "",
  attachment: null,
};

function defaultTime() {
  return new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
}

export type BranchDispatchController = {
  loading: boolean;
  request: BranchDispatchRequest | null;
  batches: DistributionBatch[];
  selectedBatch: DistributionBatch | undefined;
  draft: BranchDispatchDraft;
  validation: BranchDispatchValidation;
  confirming: boolean;
  setDraft<K extends keyof BranchDispatchDraft>(key: K, value: BranchDispatchDraft[K]): void;
  setAttachment(file: File | null): void;
  confirm(): Promise<BranchDispatchResult | null>;
};

export function useBranchDispatchDraft(requestId: string): BranchDispatchController {
  const [loading, setLoading] = React.useState(true);
  const [request, setRequest] = React.useState<BranchDispatchRequest | null>(null);
  const [batches, setBatches] = React.useState<DistributionBatch[]>([]);
  const [draft, setDraftState] = React.useState<BranchDispatchDraft>(initialDraft);
  const [confirming, setConfirming] = React.useState(false);

  React.useEffect(() => {
    let cancelled = false;
    service
      .getRequest(requestId)
      .then(({ request: req, batches: bts }) => {
        if (cancelled) return;
        const remaining = req.approvedQuantityGrams - req.alreadyDispatchedGrams;
        setRequest(req);
        setBatches(bts);
        setDraftState({
          ...initialDraft,
          selectedBatchId: bts[0]?.id ?? "",
          dispatchQuantity: String(remaining),
          dispatchDate: formatDateValue(new Date()),
          dispatchTime: defaultTime(),
        });
        setLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [requestId]);

  const selectedBatch = React.useMemo(() => batches.find((b) => b.id === draft.selectedBatchId), [batches, draft.selectedBatchId]);

  const validation = React.useMemo(() => {
    if (!request) {
      return {
        overRemaining: false,
        zeroOrNegative: true,
        notGmApproved: true,
        wrongSource: true,
        overBatch: true,
        canConfirm: false,
        remainingQuantity: 0,
        qty: 0,
        packages: 0,
      };
    }
    return validateBranchDispatch(draft, request, selectedBatch);
  }, [draft, request, selectedBatch]);

  const setDraft = React.useCallback(<K extends keyof BranchDispatchDraft>(key: K, value: BranchDispatchDraft[K]) => {
    setDraftState((current) => ({ ...current, [key]: value }));
  }, []);

  const setAttachment = React.useCallback((file: File | null) => {
    setDraftState((current) => ({
      ...current,
      attachment: file ? { name: file.name, size: file.size } : null,
    }));
  }, []);

  const confirm = React.useCallback(async () => {
    if (!request || !validation.canConfirm) return null;
    setConfirming(true);
    try {
      return await service.confirmDispatch({
        draft,
        request,
        remainingQuantity: validation.remainingQuantity,
        qty: validation.qty,
        packages: validation.packages,
      });
    } finally {
      setConfirming(false);
    }
  }, [draft, request, validation.canConfirm, validation.packages, validation.qty, validation.remainingQuantity]);

  return { loading, request, batches, selectedBatch, draft, validation, confirming, setDraft, setAttachment, confirm };
}
