/**
 * Maharaja API package root.
 *
 * Prefer the granular subpath imports (`@maharaja/api/factory`,
 * `@maharaja/api/errors`, `@maharaja/api/client`) — this barrel exists for
 * convenience but pulls everything into the consumer's bundle.
 */
export type ApiResult<T> = {
  data: T;
  status: number;
};

export * from "./errors";
export * from "./clients";
export * from "./dto";
export * from "./factory";
