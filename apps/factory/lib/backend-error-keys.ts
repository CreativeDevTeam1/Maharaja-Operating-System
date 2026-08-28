import { ApiError, ValidationError } from "@maharaja/api/errors";

import { translateKey, type FactoryLocale } from "./i18n";

/**
 * Backend error codes → catalogue keys.
 *
 * `Mahraja.API/Shared/DomainExceptionFilter.cs` derives a stable slug from every
 * English domain message (`"Stock cannot go negative." → STOCK_CANNOT_GO_NEGATIVE`)
 * and ships it as `code` next to the message. Matching on the code rather than the
 * prose means rewording a backend message does not silently break the Arabic copy.
 *
 * Codes absent from this map fall back to the backend's English message — a new
 * backend rule degrades to English rather than to a blank or a raw slug.
 */
export const backendErrorKeys: Record<string, string> = {
  // Thrown client-side by ApiClient.fetchOrThrow when `fetch` itself rejects
  // (offline, DNS failure, dropped connection) — never a code the backend sends.
  NETWORK_ERROR: "backendError.networkError",
  PASSWORD_MUST_BE_AT_LEAST_8_CHARACTERS: "backendError.passwordMinLength",
  ADJUSTMENT_MUST_HAVE_AT_LEAST_ONE_LINE: "backendError.adjustmentNeedsLine",
  AT_LEAST_ONE_ADJUSTMENT_LINE_IS_REQUIRED: "backendError.adjustmentLineRequired",
  AT_LEAST_ONE_BOM_LINE_IS_REQUIRED: "backendError.bomLineRequired",
  AT_LEAST_ONE_EMPLOYEE_CONSUMPTION_LINE_IS_REQUIRED: "backendError.consumptionLineRequired",
  AT_LEAST_ONE_LINE_IS_REQUIRED: "backendError.lineRequired",
  AT_LEAST_ONE_STOCK_MOVEMENT_LINE_IS_REQUIRED: "backendError.stockMovementLineRequired",
  CONSUMPTION_RECORD_MUST_HAVE_AT_LEAST_ONE_LINE: "backendError.consumptionNeedsLine",
  CANNOT_SUBMIT_A_REQUEST_WITH_NO_LINES: "backendError.cannotSubmitEmptyRequest",
  DUPLICATE_SKU_LINES_ARE_NOT_ALLOWED: "backendError.duplicateSkuLines",
  APPROVED_QUANTITY_CANNOT_EXCEED_REQUESTED_QUANTITY: "backendError.approvedExceedsRequested",
  DISPATCHED_QUANTITY_CANNOT_EXCEED_APPROVED_QUANTITY: "backendError.dispatchedExceedsApproved",
  APPROVED_QUANTITIES_ARE_REQUIRED: "backendError.approvedQuantitiesRequired",
  REQUESTEDQTYG_MUST_BE_POSITIVE: "backendError.requestedQtyPositive",
  APPROVER_CANNOT_BE_THE_SAME_USER_WHO_SUBMITTED_THE_REQUEST: "backendError.approverIsSubmitter",
  DISPATCHER_CANNOT_BE_THE_SAME_USER_WHO_SUBMITTED_THE_REQUEST: "backendError.dispatcherIsSubmitter",
  RECEIPT_CANNOT_BE_CONFIRMED_BY_THE_SAME_USER_WHO_DISPATCHED_THE_REQUEST: "backendError.receiverIsDispatcher",
  ONLY_THE_SUBMITTER_CAN_CANCEL_THE_REQUEST: "backendError.onlySubmitterCancels",
  CANNOT_MODIFY_A_REQUEST_THAT_IS_NOT_PENDING_APPROVAL: "backendError.requestNotPending",
  LINES_CAN_ONLY_BE_ADDED_WHILE_THE_REQUEST_IS_IN_DRAFT: "backendError.linesOnlyInDraft",
  CANNOT_DISPATCH_A_LINE_THAT_HAS_NOT_BEEN_APPROVED: "backendError.dispatchUnapprovedLine",
  CANNOT_DISPATCH_A_REQUEST_WITH_NO_APPROVED_QUANTITY: "backendError.dispatchNoApprovedQty",
  CANNOT_RECEIVE_A_LINE_THAT_WAS_NOT_DISPATCHED: "backendError.receiveUndispatchedLine",
  CAN_ONLY_CLOSE_AFTER_DISCREPANCY_REVIEW: "backendError.closeAfterReview",
  ONLY_SUBMITTED_ADJUSTMENTS_CAN_BE_APPROVED: "backendError.onlySubmittedAdjustmentsApproved",
  ONLY_SUBMITTED_ADJUSTMENTS_CAN_BE_CHANGED: "backendError.onlySubmittedAdjustmentsChanged",
  ONLY_SUBMITTED_ADJUSTMENTS_CAN_BE_REJECTED: "backendError.onlySubmittedAdjustmentsRejected",
  ONLY_SUBMITTED_CONSUMPTION_RECORDS_CAN_BE_APPROVED: "backendError.onlySubmittedConsumptionApproved",
  ONLY_SUBMITTED_CONSUMPTION_RECORDS_CAN_BE_CHANGED: "backendError.onlySubmittedConsumptionChanged",
  ONLY_SUBMITTED_CONSUMPTION_RECORDS_CAN_BE_REJECTED: "backendError.onlySubmittedConsumptionRejected",
  CANNOT_FINALIZE_BATCH_HAS_UNACKNOWLEDGED_DEVIATIONS: "backendError.finalizeUnacknowledgedDeviations",
  CANNOT_FINALIZE_NO_INGREDIENTS_HAVE_BEEN_CONSUMED_FOR_THIS_BATCH: "backendError.finalizeNoIngredients",
  CANNOT_FINALIZE_THE_RECEIVING_STAGE_HAS_NOT_BEEN_RECORDED_YET: "backendError.finalizeMissingStageReceiving",
  CANNOT_FINALIZE_THE_PREPARATION_STAGE_HAS_NOT_BEEN_RECORDED_YET: "backendError.finalizeMissingStagePreparation",
  CANNOT_FINALIZE_THE_COOKING_STAGE_HAS_NOT_BEEN_RECORDED_YET: "backendError.finalizeMissingStageCooking",
  CANNOT_FINALIZE_THE_FREEZING_STAGE_HAS_NOT_BEEN_RECORDED_YET: "backendError.finalizeMissingStageFreezing",
  CANNOT_FINALIZE_THE_DEVIATION_IS_STILL_AWAITING_GM_REVIEW: "backendError.finalizeDeviationAwaitingGmReview",
  CANNOT_FINALIZE_THE_DEVIATION_NEEDS_MORE_INFORMATION_BEFORE_IT_CAN_BE_REVIEWED: "backendError.finalizeDeviationNeedsInformation",
  CANNOT_FINALIZE_THE_DEVIATION_IS_ESCALATED_TO_A_SEPARATE_INVESTIGATION_THAT_IS_STILL_OPEN: "backendError.finalizeDeviationEscalated",
  CANNOT_FINALIZE_THE_DEVIATION_S_INVESTIGATION_IS_CLOSED_BUT_THE_DEVIATION_ITSELF_IS_NOT_YET_MARKED_RESOLVED: "backendError.finalizeDeviationInvestigationClosed",
  FINALIZED_PRODUCTION_BATCHES_ARE_IMMUTABLE: "backendError.finalizedBatchImmutable",
  FINALIZATION_TIMESTAMP_CANNOT_BE_BEFORE_BATCH_START: "backendError.finalizeBeforeStart",
  STAGE_TIMESTAMP_CANNOT_BE_BEFORE_BATCH_START: "backendError.stageBeforeStart",
  INGREDIENT_IS_ALREADY_RECORDED_FOR_THIS_PRODUCTION_BATCH: "backendError.ingredientAlreadyRecorded",
  INGREDIENTS_HAVE_ALREADY_BEEN_CONSUMED_FOR_THIS_BATCH: "backendError.ingredientsAlreadyConsumed",
  CANNOT_START_PRODUCTION_FROM_AN_ARCHIVED_RECIPE_VERSION: "backendError.startFromArchivedRecipe",
  CANNOT_START_PRODUCTION_FROM_A_RECIPE_VERSION_WITH_NO_BOM_LINES: "backendError.startFromEmptyRecipe",
  CANNOT_MODIFY_AN_ARCHIVED_RECIPE_VERSION: "backendError.modifyArchivedRecipe",
  VERSION_IS_ALREADY_ARCHIVED: "backendError.versionAlreadyArchived",
  EXACTLY_ONE_BOM_LINE_MUST_BE_DECLARED_AS_THE_LOSS_CARRIER: "backendError.exactlyOneLossCarrier",
  ONLY_ONE_BOM_LINE_CAN_BE_THE_LOSS_CARRIER: "backendError.onlyOneLossCarrier",
  WEIGHT_LOSS_CANNOT_CONSUME_ALL_STOCK_SOMETHING_MUST_REMAIN_TO_CARRY_THE_COST: "backendError.lossConsumesAllStock",
  A_REWEIGH_MUST_REDUCE_THE_REMAINING_QUANTITY: "backendError.reweighMustReduce",
  A_REASON_IS_REQUIRED_TO_ACKNOWLEDGE_DEVIATIONS: "backendError.deviationReasonRequired",
  NO_DEVIATION_TO_ACKNOWLEDGE: "backendError.noDeviationToAcknowledge",
  THE_ACKNOWLEDGMENT_REASON_CANNOT_EXCEED_1000_CHARACTERS: "backendError.acknowledgeReasonTooLong",
  STOCK_CANNOT_GO_NEGATIVE: "backendError.stockNegative",
  STOCK_VALUE_CANNOT_GO_NEGATIVE: "backendError.stockValueNegative",
  CANNOT_VOID_GOODS_RECEIPT_BECAUSE_RECEIVED_STOCK_HAS_ALREADY_BEEN_CONSUMED_OR_TRANSFERRED: "backendError.voidReceiptStockUsed",
  CANNOT_VOID_GOODS_RECEIPT_BECAUSE_STOCK_WOULD_GO_NEGATIVE: "backendError.voidReceiptStockNegative",
  CANNOT_VOID_GOODS_RECEIPT_BECAUSE_STOCK_VALUE_WOULD_GO_NEGATIVE: "backendError.voidReceiptValueNegative",
  PREP_LOSS_CAN_ONLY_BE_RECORDED_AGAINST_STOCK_HELD_AT_A_KITCHEN: "backendError.prepLossKitchenOnly",
  DESTINATION_LOCATION_MUST_BE_A_KITCHEN_LOCATION: "backendError.destinationMustBeKitchen",
  SOURCE_AND_DESTINATION_LOCATIONS_MUST_DIFFER: "backendError.sourceEqualsDestination",
  BRANCHLOCATIONID_MUST_REFERENCE_AN_ACTIVE_BRANCH_LOCATION: "backendError.branchLocationInactive",
  KITCHEN_TRANSFER_CANNOT_EXCEED_200_LINES: "backendError.transferLineLimit",
  STOCK_MOVEMENTS_ARE_APPEND_ONLY_AND_CANNOT_BE_UPDATED_OR_DELETED: "backendError.stockMovementsAppendOnly",
  AUDIT_LOG_RECORDS_ARE_APPEND_ONLY_AND_CANNOT_BE_UPDATED_OR_DELETED: "backendError.auditLogAppendOnly",
  PUNCH_LOGS_ARE_APPEND_ONLY_AND_CANNOT_BE_UPDATED_OR_DELETED: "backendError.punchLogsAppendOnly",
  CLASSIFICATION_IS_NOT_PERMITTED: "backendError.classificationNotPermitted",
  MOVEMENT_TYPE_IS_NOT_PERMITTED: "backendError.movementTypeNotPermitted",
  REASON_CODE_IS_NOT_PERMITTED: "backendError.reasonCodeNotPermitted",
  PERMISSION_CODE_IS_NOT_PERMITTED: "backendError.permissionCodeNotPermitted",
  STAGE_NAME_IS_NOT_PERMITTED: "backendError.stageNameNotPermitted",
  UNSUPPORTED_ATTACHMENT_CONTENT_TYPE: "backendError.unsupportedAttachmentType",
  ATTENDANCE_STATUS_IS_INVALID: "backendError.attendanceStatusInvalid",
  DIRECTION_IS_INVALID: "backendError.directionInvalid",
  EMAIL_FORMAT_IS_INVALID: "backendError.emailInvalid",
  EFFECTIVETO_MUST_BE_ON_OR_AFTER_EFFECTIVEFROM: "backendError.effectiveRangeInvalid",
  INVOICE_IS_ALREADY_CANCELLED: "backendError.invoiceAlreadyCancelled",
  DECISION_REASON_IS_REQUIRED: "backendError.decisionReasonRequired",
  REJECTION_REASON_IS_REQUIRED: "backendError.rejectionReasonRequired",
  CORRECTION_REASON_IS_REQUIRED: "backendError.correctionReasonRequired",
  ACTION_IS_REQUIRED: "backendError.actionRequired",
  NAME_IS_REQUIRED: "backendError.nameRequired",
  NAMEAR_IS_REQUIRED: "backendError.nameArRequired",
  NAMEEN_IS_REQUIRED: "backendError.nameEnRequired",
  CODE_IS_REQUIRED: "backendError.codeRequired",
  CATEGORY_IS_REQUIRED: "backendError.categoryRequired",
  PRIORITY_IS_REQUIRED: "backendError.priorityRequired",
  AREA_IS_REQUIRED: "backendError.areaRequired",
  TYPE_IS_REQUIRED: "backendError.typeRequired",
  USERNAME_IS_REQUIRED: "backendError.usernameRequired",
  PASSWORD_IS_REQUIRED: "backendError.passwordRequired",
  EMAIL_IS_REQUIRED: "backendError.emailRequired",
  FULLNAME_IS_REQUIRED: "backendError.fullNameRequired",
  STAGE_NAME_IS_REQUIRED: "backendError.stageNameRequired",
  STAGENAME_IS_REQUIRED: "backendError.stageNameRequired2",
  INVOICE_NUMBER_IS_REQUIRED: "backendError.invoiceNumberRequired",
  ADJUSTMENT_NUMBER_IS_REQUIRED: "backendError.adjustmentNumberRequired",
  CONSUMPTION_NUMBER_IS_REQUIRED: "backendError.consumptionNumberRequired",
  VOUCHERNUMBER_IS_REQUIRED: "backendError.voucherNumberRequired",
  VOUCHERTYPE_IS_REQUIRED: "backendError.voucherTypeRequired",
  FILENAME_IS_REQUIRED: "backendError.fileNameRequired",
  CONTENTTYPE_IS_REQUIRED: "backendError.contentTypeRequired",
  AUTHENTICATED_USER_IS_REQUIRED: "backendError.authenticatedUserRequired",
  AUTHENTICATED_USER_ID_IS_REQUIRED: "backendError.authenticatedUserIdRequired",
  UNITPRICEPERG_IS_REQUIRED_FOR_RECEIPT_MOVEMENTS: "backendError.unitPriceRequired",
  SOURCELOCATIONID_IS_REQUIRED_FOR_OUTBOUND_MOVEMENTS: "backendError.sourceLocationRequired",
  DESTINATIONLOCATIONID_IS_REQUIRED_FOR_RECEIPT_MOVEMENTS: "backendError.destinationLocationRequired",
  THIS_INVOICE_NUMBER_HAS_ALREADY_BEEN_RECEIVED: "backendError.duplicateInvoiceNumber",
  COULD_NOT_GENERATE_A_UNIQUE_GOODS_RECEIPT_NUMBER: "backendError.receiptNumberGenerationFailed",
  FAILED_TO_GENERATE_ADJUSTMENT_VOUCHER_NUMBER_SEQUENCE_RETURNED_NO_VALUE: "backendError.adjustmentVoucherNumberFailed",
  FAILED_TO_GENERATE_BRANCH_DISPATCH_VOUCHER_NUMBER_SEQUENCE_RETURNED_NO_VALUE: "backendError.branchVoucherNumberFailed",
  FAILED_TO_GENERATE_CONSUMPTION_VOUCHER_NUMBER_SEQUENCE_RETURNED_NO_VALUE: "backendError.consumptionVoucherNumberFailed",
  FAILED_TO_GENERATE_KITCHEN_DISPATCH_VOUCHER_NUMBER_SEQUENCE_RETURNED_NO_VALUE: "backendError.kitchenVoucherNumberFailed",
  FAILED_TO_GENERATE_KITCHEN_TRANSFER_VOUCHER_NUMBER_SEQUENCE_RETURNED_NO_VALUE: "backendError.transferVoucherNumberFailed",
  THE_STOCK_RECORD_WAS_MODIFIED_BY_ANOTHER_OPERATION_REFRESH_AND_RETRY: "backendError.concurrencyConflict",
  AN_UNEXPECTED_ERROR_OCCURRED_PLEASE_TRY_AGAIN_OR_CONTACT_SUPPORT: "backendError.unexpected",
  ONE_OR_MORE_VALIDATION_ERRORS_OCCURRED: "backendError.validation",
  UNAUTHORIZED: "backendError.unauthorized",
  CONFLICT: "backendError.conflict",
};

/** Catalogue key for a backend error code, or null when the code is unmapped. */
export function backendErrorKey(code: string | null | undefined): string | null {
  if (!code) return null;
  return backendErrorKeys[code] ?? null;
}

/**
 * Active UI locale, read outside React.
 *
 * `AppPreferencesProvider` writes the language onto `<html lang>` on every
 * change, so the document is a live source the API layer can read without a
 * hook — API errors are thrown from plain async code, not from a component.
 */
function activeLocale(): FactoryLocale {
  if (typeof document === "undefined") return "en";
  return document.documentElement.lang === "ar" ? "ar" : "en";
}

/** Translate one backend code, falling back to the English message it arrived with. */
function localizeCode(code: string | null | undefined, fallback: string): string {
  const key = backendErrorKey(code);
  return key ? translateKey(activeLocale(), key) : fallback;
}

/** An `ApiError` whose message has been localized, keeping the original for logs. */
export type LocalizedApiError = ApiError & { englishMessage?: string };

/**
 * Swap an `ApiError`'s English message for the active locale's copy.
 *
 * Wired into the client in `lib/api.ts`, so every `catch` block that renders
 * `error.message` is localized without any of them being edited. The original
 * English stays on `englishMessage` for logging and bug reports.
 */
export function localizeApiError(error: ApiError): ApiError {
  const englishMessage = error.message;

  // Validation responses put the useful text in `fieldErrors`, not in `message`
  // ("One or more validation errors occurred."). Rebuild from the per-failure
  // codes so the user sees which rules failed, in their own language.
  if (error instanceof ValidationError && error.errorCodes?.length) {
    // The filter sends `errors` as a flat string[]; the client parks it in
    // `fieldErrors`, which is typed for the keyed shape other endpoints use.
    const failures = Array.isArray(error.fieldErrors)
      ? (error.fieldErrors as unknown as string[])
      : [];
    error.message = error.errorCodes
      .map((code, index) => localizeCode(code, failures[index] ?? englishMessage))
      .join("\n");
  } else {
    error.message = localizeCode(error.code, englishMessage);
  }

  // Non-enumerable so the original text never leaks into a rendered payload dump.
  Object.defineProperty(error, "englishMessage", {
    value: englishMessage,
    enumerable: false,
    configurable: true,
  });
  return error;
}
