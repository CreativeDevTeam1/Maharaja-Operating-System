"use client";

import * as React from "react";
import { GitBranch } from "lucide-react";
import { Badge } from "@maharaja/ui";
import { DetailsDialogSection } from "@maharaja/ui";
import { formatGrams, shortId, useFactoryTranslation } from "@/lib";
import type { KitchenRequestChain } from "../domain/types";
import { kitchenManagerService } from "../infrastructure";

/**
 * The chain answers the question a split request makes hard: of the grams originally asked
 * for, how many ever actually arrived — across the parent and every part request beneath it.
 */
export function KitchenRequestChainSection({ requestId }: { requestId: string }) {
  const { t } = useFactoryTranslation();
  const [chain, setChain] = React.useState<KitchenRequestChain | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    kitchenManagerService
      .getChain(requestId)
      .then((next) => {
        if (!cancelled) setChain(next);
      })
      .catch((cause) => {
        if (!cancelled) setError(cause instanceof Error ? cause.message : "Failed to load the request chain.");
      });
    return () => {
      cancelled = true;
    };
  }, [requestId]);

  // A request that never split is just itself — a one-node "chain" is noise, not information.
  if (error || !chain || chain.nodes.length < 2) return null;

  return (
    <DetailsDialogSection title={t("kitchenChain.title")} icon={GitBranch}>
      <p className="mb-2 text-xs text-muted-foreground">
        {t("kitchenChain.summary", {
          requested: formatGrams(chain.totalRequestedGrams),
          approved: formatGrams(chain.totalApprovedGrams),
          received: formatGrams(chain.totalReceivedGrams),
        })}
      </p>
      <ol className="space-y-2">
        {chain.nodes.map((node) => (
          <li
            key={node.id}
            className="rounded-lg border border-border bg-muted/20 p-3 text-xs"
            // Indented by depth so the parent → child → grandchild shape is visible at a
            // glance rather than having to be read out of the sequence numbers.
            style={{ marginInlineStart: `${Math.min(node.backorderSequence, 4) * 12}px` }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono font-semibold text-foreground">{shortId(node.id, "KR")}</span>
              <div className="flex items-center gap-1.5">
                {node.origin === "Backorder" ? (
                  <Badge variant="outline" className="border-info/30 bg-info/10 text-info-foreground">
                    {t("kitchenChain.partRequest", { sequence: String(node.backorderSequence) })}
                  </Badge>
                ) : (
                  <Badge variant="outline">{t("kitchenChain.original")}</Badge>
                )}
              </div>
            </div>
            <p className="mt-1 text-muted-foreground">
              {t("kitchenChain.node", {
                requested: formatGrams(node.requestedGrams),
                approved: formatGrams(node.approvedGrams),
                received: formatGrams(node.receivedGrams),
              })}
            </p>
          </li>
        ))}
      </ol>
    </DetailsDialogSection>
  );
}
