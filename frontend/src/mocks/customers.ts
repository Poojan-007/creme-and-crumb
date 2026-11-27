import type { Customer } from "../types";

export const customers: Customer[] = [
  { id: "cu-01", name: "Ananya Rao", email: "ananya.rao@example.com", phone: "+91 90000 11111", joinedAt: "2025-02-14T00:00:00Z", totalOrders: 34, totalSpend: 12840, rewardPoints: 640, dietaryPreferences: ["Vegetarian"], segment: "VIP" },
  { id: "cu-02", name: "Rohit Mehta", email: "rohit.mehta@example.com", phone: "+91 90000 22222", joinedAt: "2025-06-02T00:00:00Z", totalOrders: 11, totalSpend: 4120, rewardPoints: 206, segment: "Regular" },
  { id: "cu-03", name: "Priya Nair", email: "priya.nair@example.com", phone: "+91 90000 33333", joinedAt: "2026-08-20T00:00:00Z", totalOrders: 1, totalSpend: 290, rewardPoints: 14, segment: "New" },
  { id: "cu-04", name: "Karthik Iyer", email: "karthik.iyer@example.com", phone: "+91 90000 44444", joinedAt: "2024-11-30T00:00:00Z", totalOrders: 58, totalSpend: 21650, rewardPoints: 1082, dietaryPreferences: ["Vegan"], segment: "VIP" },
  { id: "cu-05", name: "Sana Sheikh", email: "sana.sheikh@example.com", phone: "+91 90000 55555", joinedAt: "2025-09-11T00:00:00Z", totalOrders: 6, totalSpend: 1890, rewardPoints: 94, segment: "Regular" },
  { id: "cu-06", name: "Devansh Gupta", email: "devansh.g@example.com", phone: "+91 90000 66666", joinedAt: "2025-01-05T00:00:00Z", totalOrders: 22, totalSpend: 7640, rewardPoints: 382, segment: "At Risk" },
];

export function findCustomerByEmail(email: string) {
  return customers.find((c) => c.email?.toLowerCase() === email.toLowerCase());
}
