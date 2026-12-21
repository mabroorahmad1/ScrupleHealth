import type { z } from "zod";
import { API_BASE_URL } from "@/lib/env";
import { clearSession, readSessionToken } from "@/lib/session";

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

interface RequestOptions<TSchema extends z.ZodType> {
  schema: TSchema;
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  body?: unknown;
  headers?: Record<string, string>;
}

const NETWORK_ERROR_STATUS = 0;
const UNAUTHORIZED_STATUS = 401;
const REQUEST_TIMEOUT_MS = 10_000;

export async function apiRequest<TSchema extends z.ZodType>(
  path: string,
  { schema, method = "GET", body, headers = {} }: RequestOptions<TSchema>,
): Promise<z.infer<TSchema>> {
  const response = await sendRequest(path, method, body, headers);
  const payload: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    if (response.status === UNAUTHORIZED_STATUS && readSessionToken()) {
      clearSession();
    }
    throw new ApiError(response.status, readErrorDetail(payload) ?? response.statusText);
  }
  return schema.parse(payload);
}

async function sendRequest(path: string, method: string, body: unknown, headers: Record<string, string>): Promise<Response> {
  const token = readSessionToken();
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    return await fetch(`${API_BASE_URL}${path}`, {
      method,
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(NETWORK_ERROR_STATUS, "Cannot reach the server. Check your connection and try again.");
  } finally {
    clearTimeout(timeoutId);
  }
}

function readErrorDetail(payload: unknown): string | undefined {
  if (typeof payload !== "object" || payload === null || !("detail" in payload)) return undefined;
  const { detail } = payload;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) return "Some fields are invalid. Check the form and try again.";
  return undefined;
}

export function describeError(error: unknown): string {
  return error instanceof ApiError ? error.message : "Something went wrong. Try again.";
}
