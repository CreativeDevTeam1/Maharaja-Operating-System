import {
  ApiError,
  ConflictError,
  NetworkError,
  UnauthorizedError,
  ValidationError,
} from "../errors";

export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export type ClientConfig = {
  /** Absolute base URL, e.g. http://localhost:5000 */
  baseUrl: string;
  /** Returns the current bearer token, or null if not authenticated. */
  getToken?: () => string | null | undefined;
  /** Called when a 401 lands. Default: redirect browser to /login. */
  onUnauthorized?: (url?: string) => void;
  /** Override fetch — useful for tests. */
  fetchImpl?: typeof fetch;
  /**
   * Last chance to rewrite a thrown `ApiError` before it reaches callers.
   *
   * The backend composes its messages in English. Apps hand in a function that
   * swaps `message` for a translation of `code`, so every `catch` block that
   * renders `error.message` is localised without each one having to know about
   * the error catalogue.
   */
  localizeError?: (error: ApiError) => ApiError;
};

export type RequestOptions = {
  /** When true, attach Idempotency-Key header. Forced true for non-GET. */
  idempotent?: boolean;
  /** Override or supply explicit idempotency key (otherwise crypto.randomUUID). */
  idempotencyKey?: string;
  /** Extra headers — merged AFTER built-in headers, so callers can override. */
  headers?: Record<string, string>;
  /** Request signal. */
  signal?: AbortSignal;
};

const MUTATING_METHODS: HttpMethod[] = ["POST", "PUT", "PATCH", "DELETE"];

function makeIdempotencyKey(explicit?: string) {
  if (explicit) return explicit;
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function defaultOnUnauthorized() {
  if (typeof window !== "undefined") {
    window.location.href = "/login";
  }
}

function isFormData(body: unknown): body is FormData {
  return typeof FormData !== "undefined" && body instanceof FormData;
}

/**
 * Typed HTTP client.
 *
 * Behaviour:
 * - All non-GET requests carry an `Idempotency-Key` header by default. Pass
 *   `idempotencyKey` to reuse a deterministic key when retrying.
 * - `body: FormData` is passed through untouched; `Content-Type` is intentionally
 *   omitted so the runtime sets the correct multipart boundary.
 * - Non-2xx responses throw a typed `ApiError` subclass. The backend may use
 *   either `{ message }` or `{ error }` for human-readable text — both are
 *   recognised, in that order of preference.
 */
export class ApiClient {
  private readonly config: Required<Pick<ClientConfig, "baseUrl">> &
    Omit<ClientConfig, "baseUrl">;

  constructor(config: ClientConfig) {
    this.config = {
      baseUrl: config.baseUrl.replace(/\/$/, ""),
      getToken: config.getToken,
      onUnauthorized: config.onUnauthorized ?? defaultOnUnauthorized,
      fetchImpl: config.fetchImpl,
      localizeError: config.localizeError,
    };
  }

  private headers(
    method: HttpMethod,
    body: unknown,
    opts?: RequestOptions,
  ): HeadersInit {
    const headers: Record<string, string> = {
      Accept: "application/json",
    };
    // Only set JSON content-type for non-FormData payloads. FormData boundaries
    // are filled in by the runtime; setting Content-Type breaks multipart.
    if (body !== undefined && !isFormData(body)) {
      headers["Content-Type"] = "application/json";
    }

    const token = this.config.getToken?.();
    if (token) headers["Authorization"] = `Bearer ${token}`;

    const mutating = MUTATING_METHODS.includes(method);
    if (mutating || opts?.idempotent) {
      headers["Idempotency-Key"] = makeIdempotencyKey(opts?.idempotencyKey);
    }

    // Caller-supplied headers win; this lets test code force a specific
    // Idempotency-Key or override Authorization for a single call.
    if (opts?.headers) Object.assign(headers, opts.headers);
    return headers;
  }

  /**
   * `fetch` rejects (rather than resolving with a bad status) when the request
   * never reached a server at all — offline, DNS failure, a dropped connection
   * mid-request. Left unwrapped, that's a raw `TypeError: Failed to fetch` —
   * accurate to a browser engineer, meaningless and alarming to everyone else.
   * Every call site below goes through this instead of calling `fetcher`
   * directly, so the whole app gets one clear "can't reach the server"
   * message instead of each page inventing (or forgetting to invent) its own.
   */
  private async fetchOrThrow(url: string, init: RequestInit): Promise<Response> {
    const fetcher = this.config.fetchImpl ?? fetch;
    try {
      return await fetcher(url, init);
    } catch (cause) {
      if (cause instanceof ApiError) throw cause;
      const error = new NetworkError(
        "Could not reach the server. Check your connection and try again.",
      );
      throw this.config.localizeError?.(error) ?? error;
    }
  }

  private async parseError(res: Response): Promise<never> {
    let body: {
      message?: string;
      error?: string;
      title?: string;
      code?: string;
      errorCodes?: string[];
      fieldErrors?: Record<string, string[]>;
      errors?: Record<string, string[]>;
      details?: unknown;
    } = {};
    try {
      body = await res.json();
    } catch {
      /* ignore JSON parse failure */
    }
    const message =
      body.message ?? body.error ?? body.title ??
      (Array.isArray(body.errors) ? body.errors.join("\n") : undefined) ??
      `Request failed (${res.status})`;
    // `code` is the localisation key for non-English clients; the message is only a
    // fallback for codes the client does not know yet. Every branch must carry it
    // through — dropping it on 401/409/422 was what left those paths English-only.
    const code = body.code;

    let error: ApiError;
    if (res.status === 401) {
      this.config.onUnauthorized?.(res.url);
      error = new UnauthorizedError(message, code ?? "UNAUTHORIZED");
    } else if (res.status === 409) {
      error = new ConflictError(message, code ?? "CONFLICT");
    } else if (res.status === 400 || res.status === 422) {
      error = new ValidationError(
        message,
        body.fieldErrors ?? body.errors,
        body.details,
        code ?? "VALIDATION",
        body.errorCodes,
      );
    } else {
      error = new ApiError(message, res.status, code, body.details);
    }

    throw this.config.localizeError?.(error) ?? error;
  }

  async request<T = void>(
    method: HttpMethod,
    path: string,
    init?: { body?: unknown } & RequestOptions,
  ): Promise<T> {
    const body = init?.body;

    const res = await this.fetchOrThrow(`${this.config.baseUrl}${path}`, {
      method,
      headers: this.headers(method, body, init),
      body:
        body === undefined
          ? undefined
          : isFormData(body)
            ? body
            : JSON.stringify(body),
      signal: init?.signal,
    });

    if (!res.ok) return this.parseError(res);

    const ct = res.headers.get("content-type") ?? "";
    if (res.status === 204 || !ct.includes("application/json")) {
      return undefined as T;
    }
    return (await res.json()) as T;
  }

  get<T>(path: string, opts?: RequestOptions) {
    return this.request<T>("GET", path, opts);
  }

  async blob(path: string, opts?: RequestOptions) {
    const res = await this.fetchOrThrow(`${this.config.baseUrl}${path}`, {
      method: "GET",
      headers: this.headers("GET", undefined, opts),
      signal: opts?.signal,
    });

    if (!res.ok) return this.parseError(res);
    return res.blob();
  }

  /**
   * Same as blob(), but also returns the server's filename from Content-Disposition so a
   * download keeps its original name and extension instead of an invented one.
   */
  async blobWithName(path: string, opts?: RequestOptions) {
    const res = await this.fetchOrThrow(`${this.config.baseUrl}${path}`, {
      method: "GET",
      headers: this.headers("GET", undefined, opts),
      signal: opts?.signal,
    });

    if (!res.ok) return this.parseError(res);

    const disposition = res.headers.get("content-disposition") ?? "";
    // RFC 5987 filename*=UTF-8''… wins over the plain filename="…" when both are present.
    const encoded = /filename\*=UTF-8''([^;]+)/i.exec(disposition)?.[1];
    const plain = /filename="?([^";]+)"?/i.exec(disposition)?.[1];
    const fileName = encoded ? decodeURIComponent(encoded) : plain?.trim();

    return { blob: await res.blob(), fileName: fileName || null };
  }

  async postBlob(path: string, body: unknown, opts?: RequestOptions) {
    const res = await this.fetchOrThrow(`${this.config.baseUrl}${path}`, {
      method: "POST",
      headers: this.headers("POST", body, opts),
      body: JSON.stringify(body),
      signal: opts?.signal,
    });

    if (!res.ok) return this.parseError(res);
    return res.blob();
  }

  post<T>(path: string, body: unknown, opts?: RequestOptions) {
    return this.request<T>("POST", path, { ...opts, body });
  }

  put<T>(path: string, body: unknown, opts?: RequestOptions) {
    return this.request<T>("PUT", path, { ...opts, body });
  }

  patch<T>(path: string, body: unknown, opts?: RequestOptions) {
    return this.request<T>("PATCH", path, { ...opts, body });
  }

  delete<T = void>(path: string, opts?: RequestOptions) {
    return this.request<T>("DELETE", path, opts);
  }
}
