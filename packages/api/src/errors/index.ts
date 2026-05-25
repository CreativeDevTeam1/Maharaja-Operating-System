/**
 * Shared API error types.
 *
 * `ApiError` is thrown for every non-2xx response. Callers branch on `status`
 * or on the type guards below to react appropriately (`isUnauthorized`,
 * `isConflict`, `isValidation`).
 */
export class ApiError extends Error {
  readonly status: number;
  readonly code?: string;
  readonly details?: unknown;

  constructor(message: string, status: number, code?: string, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export class UnauthorizedError extends ApiError {
  constructor(message = "Unauthorized") {
    super(message, 401, "UNAUTHORIZED");
    this.name = "UnauthorizedError";
  }
}

export class ValidationError extends ApiError {
  readonly fieldErrors?: Record<string, string[]>;
  constructor(message: string, fieldErrors?: Record<string, string[]>, details?: unknown) {
    super(message, 422, "VALIDATION", details);
    this.name = "ValidationError";
    this.fieldErrors = fieldErrors;
  }
}

export class ConflictError extends ApiError {
  constructor(message = "Conflict") {
    super(message, 409, "CONFLICT");
    this.name = "ConflictError";
  }
}

export function isApiError(value: unknown): value is ApiError {
  return value instanceof ApiError;
}

export function isUnauthorized(value: unknown): value is UnauthorizedError {
  return value instanceof ApiError && value.status === 401;
}

export function isConflict(value: unknown): value is ConflictError {
  return value instanceof ApiError && value.status === 409;
}

export function isValidation(value: unknown): value is ValidationError {
  return value instanceof ApiError && value.status === 422;
}
