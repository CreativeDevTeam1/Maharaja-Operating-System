"use client";

import * as React from "react";
import { Plus, Send, X } from "lucide-react";
import {
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Spinner,
} from "@maharaja/ui";
import { FieldBlock, FormGrid, StatusBanner } from "@/components";
import { formatGrams, shortId, useFactoryTranslation } from "@/lib";
import { useNewKitchenRequest } from "../application/use-new-kitchen-request";

type CreateKitchenRequestDialogProps = {
  trigger?: React.ReactElement;
  onCreated?: (requestId: string) => void | Promise<void>;
  /** Open on mount — used by the retired /kitchen/new-request route's redirect. */
  defaultOpen?: boolean;
  /** Called when the dialog closes, so a deep-link flag can be cleared from the URL. */
  onClosed?: () => void;
};

/**
 * Kitchen Request creation workflow.
 *
 * The feature owns only its data and validation. Modality, focus trapping and
 * restoration, dismissal, responsive sizing, direction, and motion come from
 * the shared Design System Dialog primitives.
 */
export function CreateKitchenRequestDialog({
  trigger,
  onCreated,
  defaultOpen = false,
  onClosed,
}: CreateKitchenRequestDialogProps) {
  const { t, dir, language } = useFactoryTranslation();
  const [open, setOpen] = React.useState(defaultOpen);
  const request = useNewKitchenRequest({ enabled: open });
  const busy = request.status === "loading" || request.status === "saving";
  const complete = request.status === "saved";
  const destination = request.kitchenLocations.find((location) => location.id === request.destinationLocationId);
  const destinationLabel = destination
    ? `${destination.code} - ${language === "ar" ? destination.nameAr || destination.nameEn : destination.nameEn || destination.nameAr}`
    : undefined;

  function changeOpen(nextOpen: boolean) {
    if (!nextOpen && request.status === "saving") return;
    setOpen(nextOpen);
    if (!nextOpen && request.status === "saved") request.discardDraft();
    if (!nextOpen) onClosed?.();
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!request.canSubmit || busy) return;
    const requestId = await request.submit();
    if (requestId) await onCreated?.(requestId);
  }

  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      <DialogTrigger asChild>
        {trigger ?? (
          <Button size="sm">
            <Plus className="size-3.5" aria-hidden="true" />
            {t("kitchenManager.newRequest")}
          </Button>
        )}
      </DialogTrigger>
      <DialogContent
        size="lg"
        aria-busy={busy}
        dir={dir}
        className="grid max-h-[calc(100dvh-2rem)] grid-rows-[auto_minmax(0,1fr)] gap-0 overflow-hidden p-0 sm:p-0"
        // A submit in flight must not be interrupted by an outside press or Esc.
        onInteractOutside={(event) => {
          if (request.status === "saving") event.preventDefault();
        }}
        onEscapeKeyDown={(event) => {
          if (request.status === "saving") event.preventDefault();
        }}
      >
        <DialogHeader className="shrink-0 flex-col items-start gap-1.5 border-b border-border bg-muted/20 px-4 py-3.5 pe-14 text-start">
          <DialogTitle className="font-heading text-base font-semibold leading-tight">
            {t("kitchenManager.newKitchenRequest")}
          </DialogTitle>
          <DialogDescription className="text-xs">
            {t("kitchenManager.allQuantitiesAreCapturedInGrams")}
          </DialogDescription>
        </DialogHeader>

        <DialogClose asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="absolute end-3 top-2.5 z-10"
            disabled={request.status === "saving"}
            aria-label={t("Close request form", "إغلاق نموذج الطلب")}
          >
            <X aria-hidden="true" />
          </Button>
        </DialogClose>

        <form className="flex min-h-0 flex-col" onSubmit={submit} noValidate={false}>
          <div className="min-h-0 space-y-4 overflow-y-auto overscroll-contain p-4">
            {request.error ? (
              <div className="space-y-2">
                <StatusBanner tone="danger" title={t("kitchenManager.requestSubmitFailed")} description={request.error} />
                {request.status === "error" ? (
                  <Button type="button" size="sm" variant="outline" onClick={request.retryLoad}>
                    {t("Try again", "حاول مرة أخرى")}
                  </Button>
                ) : null}
              </div>
            ) : null}
            {complete && request.createdId ? (
              <StatusBanner tone="success" title={t("kitchenManager.requestSubmitted")} description={shortId(request.createdId, "KR")} />
            ) : null}
            {request.draftRestored && !complete ? (
              <StatusBanner
                tone="info"
                title={t("Draft restored", "تمت استعادة المسودة")}
                description={t(
                  "Review the recovered values, then submit or discard the draft.",
                  "راجع القيم المستعادة، ثم أرسل الطلب أو تجاهل المسودة.",
                )}
              />
            ) : null}

            <FormGrid columns={2}>
              <FieldBlock label={t("kitchenManager.destinationKitchen")}>
                <Select
                  value={request.destinationLocationId}
                  disabled={busy || complete}
                  onValueChange={request.setDestinationLocationId}
                >
                  <SelectTrigger aria-label={t("kitchenManager.destinationKitchen")}>
                    <SelectValue placeholder={destinationLabel} />
                  </SelectTrigger>
                  <SelectContent>
                    {request.kitchenLocations.map((location) => (
                      <SelectItem key={location.id} value={location.id}>
                        {location.code} - {language === "ar" ? location.nameAr || location.nameEn : location.nameEn || location.nameAr}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FieldBlock>

              <FieldBlock label={t("kitchenManager.neededBy")} required>
                <Input
                  required
                  type="datetime-local"
                  dir="ltr"
                  value={request.needByDate}
                  disabled={busy || complete}
                  onChange={(event) => request.setNeedByDate(event.target.value)}
                />
              </FieldBlock>

              <FieldBlock label={t("kitchenManager.sku")} required>
                <Select value={request.itemId} disabled={busy || complete} onValueChange={request.setItemId}>
                  <SelectTrigger aria-label={t("kitchenManager.sku")} aria-required="true">
                    <SelectValue placeholder={t("Select an SKU", "اختر صنفًا")} />
                  </SelectTrigger>
                  <SelectContent>
                    {request.skus.map((sku) => (
                      <SelectItem key={sku.id} value={sku.id}>
                        {sku.code} - {language === "ar" ? sku.nameAr || sku.nameEn : sku.nameEn || sku.nameAr}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FieldBlock>

              <FieldBlock label={t("kitchenManager.quantityInGrams")} required>
                <Input
                  required
                  type="number"
                  min="1"
                  step="1"
                  value={request.requestedQtyG}
                  disabled={busy || complete}
                  onChange={(event) => request.setRequestedQtyG(event.target.value)}
                  dir="ltr"
                />
              </FieldBlock>
            </FormGrid>

            <div className="rounded-lg border border-border bg-muted/20 p-3" role="status" aria-live="polite">
              <p className="text-xs font-medium">{t("Main Inventory availability", "توفر المخزون الرئيسي")}</p>
              {request.stockStatus === "loading" ? (
                <p className="mt-1 text-xs text-muted-foreground">{t("Checking Main Inventory stock…", "جارٍ فحص المخزون الرئيسي…")}</p>
              ) : request.stockStatus === "error" ? (
                <p className="mt-1 text-xs text-muted-foreground">{t("Could not load Main Inventory stock for this SKU.", "تعذر تحميل المخزون الرئيسي لهذا الصنف.")}</p>
              ) : request.mainStock ? (
                <div className="mt-1 flex flex-wrap gap-x-6 gap-y-1 text-xs text-muted-foreground">
                  <span dir="ltr">
                    {t("On hand", "المتوفر")}: <strong className="font-mono">{formatGrams(request.mainStock.quantityG)}</strong>
                  </span>
                  <span dir="ltr">
                    {t("Earliest expiry", "أقرب انتهاء صلاحية")}: <strong className="font-mono">{request.mainStock.earliestExpiry ?? t("Not available", "غير متاح")}</strong>
                  </span>
                  {Number(request.requestedQtyG) > request.mainStock.quantityG ? (
                    <span className="font-medium text-destructive">
                      {t("Requested quantity exceeds Main Inventory stock.", "الكمية المطلوبة تتجاوز المخزون الرئيسي.")}
                    </span>
                  ) : null}
                </div>
              ) : (
                <p className="mt-1 text-xs text-muted-foreground">{t("No Main Inventory stock on hand for this SKU.", "لا يوجد مخزون رئيسي متاح لهذا الصنف.")}</p>
              )}
            </div>
          </div>

          <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-border p-4 sm:flex-row sm:justify-between">
            <div>
              {request.draftRestored && !complete ? (
                <Button type="button" variant="ghost" disabled={busy} onClick={request.discardDraft}>
                  {t("Discard recovered draft", "تجاهل المسودة المستعادة")}
                </Button>
              ) : null}
            </div>
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button type="button" variant="outline" disabled={request.status === "saving"} onClick={() => changeOpen(false)}>
                {complete ? t("Close", "إغلاق") : t("kitchenManager.cancel")}
              </Button>
              {!complete ? (
                <Button type="submit" disabled={!request.canSubmit || busy}>
                  {request.status === "saving" ? <Spinner className="size-3.5" /> : <Send className="size-3.5" aria-hidden="true" />}
                  {request.status === "saving" ? t("Submitting…", "جارٍ الإرسال…") : t("kitchenManager.submitRequest")}
                </Button>
              ) : null}
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
