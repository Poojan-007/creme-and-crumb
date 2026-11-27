import type { StockMovement } from "../types";

export const stockMovements: StockMovement[] = [
  { id: "sm-03", ingredientId: "ing-mozzarella", ingredientName: "Mozzarella", type: "CONSUMPTION", quantity: -1.8, staffName: "Noah Fernandes", timestamp: "2026-10-10T08:05:00Z" },
  { id: "sm-04", ingredientId: "ing-mozzarella", ingredientName: "Mozzarella", type: "RESTOCK", quantity: 2, reason: "PO-2291 delivery", staffName: "Arjun Das", timestamp: "2026-10-08T11:00:00Z" },
  { id: "sm-05", ingredientId: "ing-puri", ingredientName: "Puri Shells", type: "RESTOCK", quantity: 200, reason: "Daily bakery batch", staffName: "Arjun Das", timestamp: "2026-10-10T05:30:00Z" },
  { id: "sm-06", ingredientId: "ing-paneer", ingredientName: "Paneer", type: "ADJUSTMENT", quantity: -0.3, reason: "Manual recount correction", staffName: "Fatima Khan", timestamp: "2026-10-09T15:00:00Z" },
  { id: "sm-07", ingredientId: "ing-coffee-beans", ingredientName: "Coffee Beans", type: "CONSUMPTION", quantity: -0.6, staffName: "Noah Fernandes", timestamp: "2026-10-10T09:00:00Z" },
];
