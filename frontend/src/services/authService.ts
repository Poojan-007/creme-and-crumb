import type { Customer, StaffUser } from "../types";
import { simulateLatency } from "../lib/utils";
import {
  apiGetAuthed, apiGetAuthedStaff, apiPost,
  clearStaffToken, clearToken, setStaffToken, setToken,
} from "./apiClient";

interface UserResponse {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  joined_at: string;
  total_orders: number;
  total_spend: number;
  reward_points: number;
  segment: "New" | "Regular" | "VIP" | "At Risk";
}

interface StaffResponse {
  id: string;
  name: string;
  email: string;
  role: StaffUser["role"];
  active: boolean;
  last_login: string | null;
}

function toStaff(res: StaffResponse): StaffUser {
  return {
    id: res.id, name: res.name, email: res.email, role: res.role,
    active: res.active, lastLogin: res.last_login ?? undefined,
  };
}

function toCustomer(res: UserResponse): Customer {
  return {
    id: res.id,
    name: res.name,
    email: res.email,
    phone: res.phone ?? undefined,
    joinedAt: res.joined_at,
    totalOrders: res.total_orders,
    totalSpend: res.total_spend,
    rewardPoints: res.reward_points,
    segment: res.segment,
  };
}

/** Backed by the real FastAPI + database service in /backend. */
export async function loginCustomer(email: string, password: string): Promise<Customer> {
  const res = await apiPost<{ access_token: string; user: UserResponse }>("/api/auth/login", { email, password });
  setToken(res.access_token);
  return toCustomer(res.user);
}

/** Called once on app load to rehydrate a signed-in customer from a stored
 * session token — without this, a page refresh would silently sign everyone
 * out even though the backend session is still valid. */
export async function restoreCustomerSession(): Promise<Customer | null> {
  try {
    const res = await apiGetAuthed<UserResponse>("/api/auth/me");
    return toCustomer(res);
  } catch {
    clearToken();
    return null;
  }
}

export function logoutCustomer(): void {
  clearToken();
}

/** Backed by the real FastAPI + database service in /backend — a separate
 * staff session token, independent of any customer session in the same
 * browser (see apiClient's STAFF_TOKEN_KEY). */
export async function loginStaff(email: string, password: string): Promise<StaffUser> {
  const res = await apiPost<{ access_token: string; staff: StaffResponse }>("/api/staff/auth/login", { email, password });
  setStaffToken(res.access_token);
  return toStaff(res.staff);
}

/** Called once on app load to rehydrate a signed-in staff member from a
 * stored session token — mirrors restoreCustomerSession below. */
export async function restoreStaffSession(): Promise<StaffUser | null> {
  try {
    const res = await apiGetAuthedStaff<StaffResponse>("/api/staff/auth/me");
    return toStaff(res);
  } catch {
    clearStaffToken();
    return null;
  }
}

export function logoutStaff(): void {
  clearStaffToken();
}

/** Backed by the real FastAPI + database service in /backend — the account
 * is persisted for real, not just pushed into the in-memory mock array.
 * Registering also signs the customer in (the backend returns a session
 * token), matching what the sign-up page already does client-side. */
export async function signupCustomer(input: { name: string; email: string; phone: string; password: string }): Promise<Customer> {
  const res = await apiPost<{ access_token: string; user: UserResponse }>("/api/auth/register", input);
  setToken(res.access_token);
  return toCustomer(res.user);
}

/** Deliberately generic response either way, to avoid account enumeration. */
export async function requestPasswordReset(_emailOrPhone: string): Promise<{ sent: true }> {
  await simulateLatency(null, { ms: 650 });
  return { sent: true };
}
