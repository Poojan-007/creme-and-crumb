import type { TableRecord } from "../types";
import { apiGet, apiGetAuthedStaff, apiPatchAuthedStaff, apiPostAuthedStaff } from "./apiClient";

interface ApiTable {
  id: string; label: string; branch: string; seats: number; status: TableRecord["status"];
  qr_enabled: boolean; qr_token: string; active_order_id: string | null;
}
function toTable(api: ApiTable): TableRecord {
  return {
    id: api.id, label: api.label, branch: api.branch, seats: api.seats, status: api.status,
    qrEnabled: api.qr_enabled, qrToken: api.qr_token, activeOrderId: api.active_order_id ?? undefined,
  };
}

export async function getTables(): Promise<TableRecord[]> {
  const list = await apiGetAuthedStaff<ApiTable[]>("/api/staff/tables");
  return list.map(toTable);
}

interface ApiTableVerify { valid: boolean; table: ApiTable | null; reason: string | null }

/** Validates a scanned QR token against the real backend — an unknown or
 * disabled token must never establish an ordering session. No auth: a
 * customer scanning a QR code has no session yet. */
export async function verifyTableToken(token: string): Promise<{ valid: boolean; table?: TableRecord; reason?: string }> {
  const res = await apiGet<ApiTableVerify>(`/api/tables/verify/${encodeURIComponent(token)}`);
  return { valid: res.valid, table: res.table ? toTable(res.table) : undefined, reason: res.reason ?? undefined };
}

export async function regenerateQrToken(tableId: string): Promise<TableRecord> {
  return toTable(await apiPostAuthedStaff<ApiTable>(`/api/staff/tables/${tableId}/regenerate-qr`));
}

export async function setQrEnabled(tableId: string, enabled: boolean): Promise<TableRecord> {
  return toTable(await apiPatchAuthedStaff<ApiTable>(`/api/staff/tables/${tableId}/qr-enabled`, { qr_enabled: enabled }));
}

export async function addTable(input: { label: string; branch: string; seats: number }): Promise<TableRecord> {
  if (!input.label?.trim()) throw new Error("Please enter a table name.");
  if (!Number.isFinite(input.seats) || input.seats < 1) throw new Error("Seats must be at least 1.");
  return toTable(await apiPostAuthedStaff<ApiTable>("/api/staff/tables", input));
}

export async function setTableStatus(tableId: string, status: TableRecord["status"]): Promise<TableRecord> {
  return toTable(await apiPatchAuthedStaff<ApiTable>(`/api/staff/tables/${tableId}/status`, { status }));
}
