import { describe, expect, it, vi } from "vitest";
import { ApiClient } from "./index";
import {
  ApiError,
  ConflictError,
  UnauthorizedError,
} from "../errors";

type Recorded = { url: string; init: RequestInit };

function makeFetchStub(response: {
  status: number;
  body?: unknown;
  contentType?: string;
}): { fetchImpl: typeof fetch; calls: Recorded[] } {
  const calls: Recorded[] = [];
  const fetchImpl = vi.fn(async (url: RequestInfo | URL, init?: RequestInit) => {
    calls.push({ url: String(url), init: init ?? {} });
    const ct = response.contentType ?? "application/json";
    const body =
      response.body === undefined
        ? null
        : typeof response.body === "string"
          ? response.body
          : JSON.stringify(response.body);
    return new Response(body, {
      status: response.status,
      headers: { "content-type": ct },
    });
  }) as unknown as typeof fetch;
  return { fetchImpl, calls };
}

describe("ApiClient", () => {
  it("trims trailing slash from baseUrl", async () => {
    const { fetchImpl, calls } = makeFetchStub({ status: 204 });
    const client = new ApiClient({ baseUrl: "https://api.example.com/", fetchImpl });
    await client.get<void>("/ping");
    expect(calls[0]!.url).toBe("https://api.example.com/ping");
  });

  it("attaches Authorization when getToken returns a value", async () => {
    const { fetchImpl, calls } = makeFetchStub({ status: 200, body: { ok: true } });
    const client = new ApiClient({
      baseUrl: "https://api.example.com",
      getToken: () => "abc123",
      fetchImpl,
    });
    await client.get("/me");
    const headers = calls[0]!.init.headers as Record<string, string>;
    expect(headers["Authorization"]).toBe("Bearer abc123");
  });

  it("does not attach Authorization when getToken returns null", async () => {
    const { fetchImpl, calls } = makeFetchStub({ status: 204 });
    const client = new ApiClient({
      baseUrl: "https://api.example.com",
      getToken: () => null,
      fetchImpl,
    });
    await client.get("/me");
    const headers = calls[0]!.init.headers as Record<string, string>;
    expect(headers["Authorization"]).toBeUndefined();
  });

  it("stamps Idempotency-Key on every non-GET request", async () => {
    const { fetchImpl, calls } = makeFetchStub({ status: 201, body: { id: 1 } });
    const client = new ApiClient({ baseUrl: "https://api.example.com", fetchImpl });
    await client.post("/items", { name: "x" });
    await client.put("/items/1", { name: "y" });
    await client.patch("/items/1", { name: "z" });
    await client.delete("/items/1");
    for (const call of calls) {
      const headers = call.init.headers as Record<string, string>;
      expect(headers["Idempotency-Key"]).toMatch(/.+/);
    }
  });

  it("does not stamp Idempotency-Key on GET by default", async () => {
    const { fetchImpl, calls } = makeFetchStub({ status: 200, body: [] });
    const client = new ApiClient({ baseUrl: "https://api.example.com", fetchImpl });
    await client.get("/items");
    const headers = calls[0]!.init.headers as Record<string, string>;
    expect(headers["Idempotency-Key"]).toBeUndefined();
  });

  it("reuses explicit idempotencyKey on retry", async () => {
    const { fetchImpl, calls } = makeFetchStub({ status: 201, body: { id: 1 } });
    const client = new ApiClient({ baseUrl: "https://api.example.com", fetchImpl });
    await client.post("/items", { name: "x" }, { idempotencyKey: "fixed-key" });
    await client.post("/items", { name: "x" }, { idempotencyKey: "fixed-key" });
    const k1 = (calls[0]!.init.headers as Record<string, string>)["Idempotency-Key"];
    const k2 = (calls[1]!.init.headers as Record<string, string>)["Idempotency-Key"];
    expect(k1).toBe("fixed-key");
    expect(k2).toBe("fixed-key");
  });

  it("passes FormData through and omits Content-Type", async () => {
    const { fetchImpl, calls } = makeFetchStub({ status: 200, body: { id: 1 } });
    const client = new ApiClient({ baseUrl: "https://api.example.com", fetchImpl });
    const form = new FormData();
    form.append("name", "invoice.pdf");
    form.append("file", new Blob(["pdf-bytes"]), "invoice.pdf");

    await client.post("/uploads", form);

    expect(calls[0]!.init.body).toBe(form);
    const headers = calls[0]!.init.headers as Record<string, string>;
    expect(headers["Content-Type"]).toBeUndefined();
  });

  it("JSON-stringifies plain objects and sets Content-Type", async () => {
    const { fetchImpl, calls } = makeFetchStub({ status: 200, body: { id: 1 } });
    const client = new ApiClient({ baseUrl: "https://api.example.com", fetchImpl });
    await client.post("/items", { name: "abc" });
    expect(calls[0]!.init.body).toBe(JSON.stringify({ name: "abc" }));
    const headers = calls[0]!.init.headers as Record<string, string>;
    expect(headers["Content-Type"]).toBe("application/json");
  });

  it("parses { message } error shape", async () => {
    const { fetchImpl } = makeFetchStub({
      status: 422,
      body: { message: "Validation failed", fieldErrors: { name: ["required"] } },
    });
    const client = new ApiClient({ baseUrl: "https://api.example.com", fetchImpl });
    await expect(client.post("/items", {})).rejects.toMatchObject({
      name: "ValidationError",
      message: "Validation failed",
      fieldErrors: { name: ["required"] },
    });
  });

  it("parses ASP.NET validation problem details", async () => {
    const { fetchImpl } = makeFetchStub({
      status: 400,
      body: {
        title: "One or more validation errors occurred.",
        errors: { Code: ["The Code field is required."] },
      },
    });
    const client = new ApiClient({ baseUrl: "https://api.example.com", fetchImpl });
    await expect(client.post("/items", {})).rejects.toMatchObject({
      name: "ValidationError",
      message: "One or more validation errors occurred.",
      fieldErrors: { Code: ["The Code field is required."] },
    });
  });

  it("surfaces flat backend validation errors", async () => {
    const { fetchImpl } = makeFetchStub({
      status: 400,
      body: { errors: ["Invoice date cannot be in the future."] },
    });
    const client = new ApiClient({ baseUrl: "https://api.example.com", fetchImpl });
    await expect(client.post("/items", {})).rejects.toMatchObject({
      name: "ValidationError",
      message: "Invoice date cannot be in the future.",
    });
  });

  it("parses { error } error shape from alternate backends", async () => {
    const { fetchImpl } = makeFetchStub({
      status: 500,
      body: { error: "Database connection lost" },
    });
    const client = new ApiClient({ baseUrl: "https://api.example.com", fetchImpl });
    await expect(client.get("/items")).rejects.toMatchObject({
      name: "ApiError",
      message: "Database connection lost",
      status: 500,
    });
  });

  it("throws UnauthorizedError on 401 and invokes onUnauthorized", async () => {
    const onUnauthorized = vi.fn();
    const { fetchImpl } = makeFetchStub({ status: 401, body: { message: "no token" } });
    const client = new ApiClient({ baseUrl: "https://api.example.com", fetchImpl, onUnauthorized });
    await expect(client.get("/me")).rejects.toBeInstanceOf(UnauthorizedError);
    expect(onUnauthorized).toHaveBeenCalledOnce();
  });

  it("throws ConflictError on 409", async () => {
    const { fetchImpl } = makeFetchStub({ status: 409, body: { message: "already exists" } });
    const client = new ApiClient({ baseUrl: "https://api.example.com", fetchImpl });
    await expect(client.post("/items", {})).rejects.toBeInstanceOf(ConflictError);
  });

  it("falls back to generic ApiError for unknown status codes", async () => {
    const { fetchImpl } = makeFetchStub({ status: 503, body: { message: "unavailable" } });
    const client = new ApiClient({ baseUrl: "https://api.example.com", fetchImpl });
    await expect(client.get("/items")).rejects.toMatchObject({
      name: "ApiError",
      status: 503,
      message: "unavailable",
    });
  });

  it("returns undefined for 204 No Content", async () => {
    const { fetchImpl } = makeFetchStub({ status: 204 });
    const client = new ApiClient({ baseUrl: "https://api.example.com", fetchImpl });
    const result = await client.delete("/items/1");
    expect(result).toBeUndefined();
  });

  it("returns parsed JSON for 200 responses", async () => {
    const { fetchImpl } = makeFetchStub({ status: 200, body: { id: 7, name: "abc" } });
    const client = new ApiClient({ baseUrl: "https://api.example.com", fetchImpl });
    const result = await client.get<{ id: number; name: string }>("/items/7");
    expect(result).toEqual({ id: 7, name: "abc" });
  });

  it("returns undefined for non-JSON responses", async () => {
    const { fetchImpl } = makeFetchStub({
      status: 200,
      body: "raw text",
      contentType: "text/plain",
    });
    const client = new ApiClient({ baseUrl: "https://api.example.com", fetchImpl });
    const result = await client.get("/items/1");
    expect(result).toBeUndefined();
  });

  it("allows caller headers to override built-in headers", async () => {
    const { fetchImpl, calls } = makeFetchStub({ status: 200, body: {} });
    const client = new ApiClient({
      baseUrl: "https://api.example.com",
      getToken: () => "auto",
      fetchImpl,
    });
    await client.get("/me", { headers: { Authorization: "Bearer override" } });
    const headers = calls[0]!.init.headers as Record<string, string>;
    expect(headers["Authorization"]).toBe("Bearer override");
  });

  it("throws ApiError subclass instances that preserve status", async () => {
    const { fetchImpl } = makeFetchStub({ status: 401, body: { error: "expired" } });
    const client = new ApiClient({
      baseUrl: "https://api.example.com",
      fetchImpl,
      onUnauthorized: () => {},
    });
    try {
      await client.get("/me");
      throw new Error("expected throw");
    } catch (err) {
      expect(err).toBeInstanceOf(ApiError);
      expect(err).toBeInstanceOf(UnauthorizedError);
      expect((err as ApiError).status).toBe(401);
      expect((err as ApiError).message).toBe("expired");
    }
  });
});
