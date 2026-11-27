import type { TableRecord } from "../types";

export const tables: TableRecord[] = [
  { id: "t-01", label: "Table 1", branch: "br-residency", seats: 2, status: "AVAILABLE", qrEnabled: true, qrToken: "qr-t01-9f3a" },
  { id: "t-02", label: "Table 2", branch: "br-residency", seats: 4, status: "OCCUPIED", qrEnabled: true, qrToken: "qr-t02-7bc1", activeOrderId: "ord-1042" },
  { id: "t-03", label: "Table 3", branch: "br-residency", seats: 4, status: "OCCUPIED", qrEnabled: true, qrToken: "qr-t03-2ad8", activeOrderId: "ord-1041" },
  { id: "t-04", label: "Table 4", branch: "br-residency", seats: 2, status: "AVAILABLE", qrEnabled: true, qrToken: "qr-t04-55de" },
  { id: "t-05", label: "Table 5", branch: "br-residency", seats: 6, status: "AVAILABLE", qrEnabled: true, qrToken: "qr-t05-11fa" },
  { id: "t-06", label: "Table 6", branch: "br-residency", seats: 4, status: "DISABLED", qrEnabled: false, qrToken: "qr-t06-aa90" },
  { id: "t-07", label: "Table 7", branch: "br-residency", seats: 2, status: "OCCUPIED", qrEnabled: true, qrToken: "qr-t07-3c77", activeOrderId: "ord-1040" },
  { id: "t-08", label: "Table 8", branch: "br-residency", seats: 4, status: "AVAILABLE", qrEnabled: true, qrToken: "qr-t08-66b2" },
  { id: "t-09", label: "Patio 1", branch: "br-indiranagar", seats: 4, status: "AVAILABLE", qrEnabled: true, qrToken: "qr-t09-d401" },
  { id: "t-10", label: "Patio 2", branch: "br-indiranagar", seats: 2, status: "OCCUPIED", qrEnabled: true, qrToken: "qr-t10-e812", activeOrderId: "ord-1039" },
];

export function findTableByToken(token: string) {
  return tables.find((t) => t.qrToken === token);
}
