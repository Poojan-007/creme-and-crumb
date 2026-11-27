// Thin fetch wrapper for the real FastAPI backend (see /backend). Only
// auth (register/login/session) is wired through this so far — everything
// else still runs against the mock services until that backend work is asked for.
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8000";
const TOKEN_KEY = "cc_token";
// Separate storage key from the customer session — authStore keeps
// `customer`/`staff` as independent fields, so the same browser could in
// principle hold both a customer and a staff session at once.
const STAFF_TOKEN_KEY = "cc_staff_token";

export class ApiError extends Error {}

export function getToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token: string): void {
  try {
    localStorage.setItem(TOKEN_KEY, token);
  } catch {
    // Private browsing / blocked storage — session just won't survive a refresh.
  }
}

export function clearToken(): void {
  try {
    localStorage.removeItem(TOKEN_KEY);
  } catch {
    // Nothing to clean up if storage was never writable.
  }
}

export function getStaffToken(): string | null {
  try {
    return localStorage.getItem(STAFF_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStaffToken(token: string): void {
  try {
    localStorage.setItem(STAFF_TOKEN_KEY, token);
  } catch {
    // Private browsing / blocked storage — session just won't survive a refresh.
  }
}

export function clearStaffToken(): void {
  try {
    localStorage.removeItem(STAFF_TOKEN_KEY);
  } catch {
    // Nothing to clean up if storage was never writable.
  }
}

async function request<T>(path: string, init: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE_URL}${path}`, init);
  } catch {
    throw new ApiError("Couldn't reach the server. Please try again.");
  }

  if (!res.ok) {
    const data = await res.json().catch(() => null);
    throw new ApiError(extractErrorMessage(data) ?? "Something went wrong. Please try again.");
  }
  return res.json() as Promise<T>;
}

export function apiPost<T>(path: string, body: unknown): Promise<T> {
  return request<T>(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

function authHeaders(): Record<string, string> {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

function staffAuthHeaders(): Record<string, string> {
  const token = getStaffToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

/** Authenticated GET — attaches the stored session token, if any. */
export function apiGetAuthed<T>(path: string): Promise<T> {
  return request<T>(path, { method: "GET", headers: authHeaders() });
}

/** Plain GET for public endpoints (catalog data) — no session required. */
export function apiGet<T>(path: string): Promise<T> {
  return request<T>(path, { method: "GET" });
}

/** Authenticated POST — for anything that creates data on behalf of the signed-in customer. */
export function apiPostAuthed<T>(path: string, body: unknown): Promise<T> {
  return request<T>(path, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeaders() },
    body: JSON.stringify(body),
  });
}

/** Authenticated PATCH — for partial updates to the signed-in customer's own data. */
export function apiPatchAuthed<T>(path: string, body: unknown): Promise<T> {
  return request<T>(path, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", ...authHeaders() },
    body: JSON.stringify(body),
  });
}

/** Staff-session equivalents — separate token, separate endpoints. */
export function apiGetAuthedStaff<T>(path: string): Promise<T> {
  return request<T>(path, { method: "GET", headers: staffAuthHeaders() });
}

export function apiPostAuthedStaff<T>(path: string, body?: unknown): Promise<T> {
  return request<T>(path, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...staffAuthHeaders() },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

export function apiPatchAuthedStaff<T>(path: string, body: unknown): Promise<T> {
  return request<T>(path, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", ...staffAuthHeaders() },
    body: JSON.stringify(body),
  });
}

/** FastAPI's own shapes: a plain string, or a Pydantic validation array. */
function extractErrorMessage(data: unknown): string | null {
  if (!data || typeof data !== "object" || !("detail" in data)) return null;
  const detail = (data as { detail: unknown }).detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail) && detail.length > 0 && typeof detail[0]?.msg === "string") {
    return detail[0].msg;
  }
  return null;
}
