const TOKEN_STORAGE_KEY = "scruple.session";
const PHARMACY_STORAGE_KEY = "scruple.pharmacy";
const MS_PER_SECOND = 1000;

type Listener = () => void;
const listeners = new Set<Listener>();

export function readSessionToken(): string | null {
  const token = sessionStorage.getItem(TOKEN_STORAGE_KEY);
  if (token && isExpired(token)) {
    sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    sessionStorage.removeItem(PHARMACY_STORAGE_KEY);
    return null;
  }
  return token;
}

export function readSessionPharmacyId(): string | null {
  const token = readSessionToken();
  if (!token) return null;

  const storedPharmacyId = sessionStorage.getItem(PHARMACY_STORAGE_KEY);
  if (storedPharmacyId) return storedPharmacyId;

  const payload = decodeJwtPayload(token);
  if (payload && typeof payload.pharmacy_id === "string" && payload.pharmacy_id.length > 0) {
    return payload.pharmacy_id;
  }
  return null;
}

export function saveSession(token: string, pharmacyId?: string) {
  sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
  if (pharmacyId) {
    sessionStorage.setItem(PHARMACY_STORAGE_KEY, pharmacyId);
  }
  listeners.forEach((listener) => listener());
}

export function clearSession() {
  sessionStorage.removeItem(TOKEN_STORAGE_KEY);
  sessionStorage.removeItem(PHARMACY_STORAGE_KEY);
  listeners.forEach((listener) => listener());
}

export function subscribeToSession(listener: Listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function isExpired(token: string): boolean {
  const payload = decodeJwtPayload(token);
  const exp = payload && typeof payload.exp === "number" ? payload.exp : undefined;
  return exp === undefined || exp * MS_PER_SECOND <= Date.now();
}

function decodeJwtPayload(token: string): Record<string, unknown> | null {
  try {
    const segment = token.split(".")[1];
    if (!segment) return null;
    const normalized = segment.replace(/-/g, "+").replace(/_/g, "/");
    const parsed: unknown = JSON.parse(atob(normalized));
    return typeof parsed === "object" && parsed !== null ? (parsed as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}
