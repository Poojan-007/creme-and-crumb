import type { AnalyticsInsight } from "../types";

export const salesTrend = [
  { date: "Oct 4", revenue: 18400, orders: 62 },
  { date: "Oct 5", revenue: 21200, orders: 71 },
  { date: "Oct 6", revenue: 19800, orders: 66 },
  { date: "Oct 7", revenue: 23600, orders: 79 },
  { date: "Oct 8", revenue: 25100, orders: 84 },
  { date: "Oct 9", revenue: 27800, orders: 92 },
  { date: "Oct 10", revenue: 14200, orders: 47 },
];

export const topDishes = [
  { name: "Pani Puri", orders: 212, revenue: 19080 },
  { name: "Classic Margherita Pizza", orders: 158, revenue: 50560 },
  { name: "Molten Chocolate Lava Cake", orders: 144, revenue: 24480 },
  { name: "Paneer Tikka Skewers", orders: 121, revenue: 26620 },
  { name: "Iced Cold Coffee", orders: 109, revenue: 15260 },
];

export const budgetDistribution = [
  { range: "₹40–100", share: 18 },
  { range: "₹100–200", share: 34 },
  { range: "₹200–350", share: 31 },
  { range: "₹350+", share: 17 },
];

export const cuisinePreference = [
  { cuisine: "Street Food", share: 29 },
  { cuisine: "Italian", share: 24 },
  { cuisine: "Indian", share: 19 },
  { cuisine: "Bakery", share: 15 },
  { cuisine: "Beverages", share: 8 },
  { cuisine: "Continental", share: 5 },
];

export const insights: AnalyticsInsight[] = [
  { id: "ai-1", label: "Pani Puri is driving Street Food demand", kind: "measured", detail: "212 orders this week — the single most-ordered dish across both branches." },
  { id: "ai-2", label: "Weekend revenue runs ~28% above weekdays", kind: "calculated", detail: "Computed from the last 6 weeks of completed-order revenue, grouped by day of week." },
  { id: "ai-3", label: "Mozzarella running low may be suppressing pizza sales", kind: "ai-hypothesis", detail: "Pizza page views without purchase rose alongside mozzarella stock dropping below 1.5kg — a correlation, not a confirmed cause. Restocking and re-measuring would confirm it." },
  { id: "ai-4", label: "Not enough data to assess Indiranagar dessert demand", kind: "ai-hypothesis", detail: "Fewer than 15 dessert orders recorded at this branch in the selected range — shown as insufficient rather than estimated." },
];

export const preparationTimes = [
  { dish: "Pani Puri", avgMins: 3 },
  { dish: "Classic Margherita Pizza", avgMins: 11 },
  { dish: "Paneer Tikka Skewers", avgMins: 9 },
  { dish: "Creamy Alfredo Pasta", avgMins: 8 },
  { dish: "Molten Chocolate Lava Cake", avgMins: 7 },
];

export const customizationDemand = [
  { label: "Extra Cheese", count: 184 },
  { label: "Spicy Pani", count: 162 },
  { label: "Extra Mint Chutney", count: 98 },
  { label: "Grilled Paneer Add-on", count: 71 },
  { label: "Oat Milk", count: 44 },
];
