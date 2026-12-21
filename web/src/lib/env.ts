const DEFAULT_API_BASE_URL = "https://scruple-health.vercel.app/api/v1";

function resolveApiBaseUrl(): string {
  const raw = (import.meta.env.VITE_API_BASE_URL ?? "").trim();
  const base = (raw || DEFAULT_API_BASE_URL).replace(/\/+$/, "");
  return base.endsWith("/api/v1") ? base : `${base}/api/v1`;
}

export const API_BASE_URL: string = resolveApiBaseUrl();

/* Backend does not store a currency yet (PRD BR-16); one constant until it does. */
export const CURRENCY_CODE: string = (import.meta.env.VITE_CURRENCY_CODE ?? "").trim() || "PKR";
