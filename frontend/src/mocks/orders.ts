import type { CartItem, Order, OrderStatus, PaymentStatus } from "../types";
import { getDishById } from "./dishes";

function item(dishId: string, portionId: string, portionLabel: string, qty: number, unitPrice: number, customizations: CartItem["customizations"] = []): CartItem {
  const dish = getDishById(dishId)!;
  return {
    lineId: `${dishId}-${portionId}-${Math.random().toString(36).slice(2, 8)}`,
    dishId,
    dishName: dish.name,
    image: dish.image,
    portionId,
    portionLabel,
    quantity: qty,
    unitPrice,
    customizations,
  };
}

const now = Date.now();
const minsAgo = (m: number) => new Date(now - m * 60000).toISOString();

export const orders: Order[] = [
  {
    id: "ord-1042", orderNumber: "CC-1042", tableId: "t-02", tableLabel: "Table 2",
    customerName: "Walk-in Guest", isGuest: true,
    items: [
      item("d-paneer-tikka", "full", "Full (8 pcs)", 1, 220, [{ groupId: "spice", groupName: "Spice Level", optionIds: ["medium"], optionLabels: ["Medium"], priceDelta: 0 }]),
      item("d-cold-coffee", "reg", "Regular", 2, 140),
    ],
    subtotal: 500, tax: 25, total: 525,
    status: "NEW", paymentStatus: "PAID", paymentMethod: "UPI",
    createdAt: minsAgo(4), updatedAt: minsAgo(4), estimatedReadyAt: minsAgo(-11),
  },
  {
    id: "ord-1041", orderNumber: "CC-1041", tableId: "t-03", tableLabel: "Table 3",
    customerName: "Rohit Mehta", customerId: "cu-02", isGuest: false,
    items: [
      item("d-margherita", "10in", "10\" Regular", 1, 320, [{ groupId: "toppings", groupName: "Extra Toppings", optionIds: ["olives"], optionLabels: ["Olives"], priceDelta: 30 }]),
      item("d-bhel-puri", "reg", "Regular", 1, 110),
    ],
    subtotal: 460, tax: 23, total: 483,
    status: "PREPARING", paymentStatus: "PAID", paymentMethod: "UPI",
    createdAt: minsAgo(12), updatedAt: minsAgo(3), estimatedReadyAt: minsAgo(-3),
  },
  {
    id: "ord-1040", orderNumber: "CC-1040", tableId: "t-07", tableLabel: "Table 7",
    customerName: "Walk-in Guest", isGuest: true,
    items: [item("d-pani-puri", "12pc", "12 pcs (Full Plate)", 2, 90, [{ groupId: "water", groupName: "Pani Style", optionIds: ["spicy-water"], optionLabels: ["Spicy Pani"], priceDelta: 0 }])],
    subtotal: 180, tax: 9, total: 189,
    status: "READY", paymentStatus: "PAID", paymentMethod: "CASH",
    createdAt: minsAgo(22), updatedAt: minsAgo(1), estimatedReadyAt: minsAgo(0),
  },
  {
    id: "ord-1039", orderNumber: "CC-1039", tableId: "t-10", tableLabel: "Patio 2",
    customerName: "Sana Sheikh", customerId: "cu-05", isGuest: false,
    items: [item("d-choco-lava", "reg", "Single", 1, 170), item("d-masala-chai", "reg", "Regular", 1, 60)],
    subtotal: 230, tax: 12, total: 242,
    status: "COMPLETED", paymentStatus: "PAID", paymentMethod: "UPI",
    createdAt: minsAgo(70), updatedAt: minsAgo(45), rewardPointsEarned: 24, reviewed: false,
  },
  {
    id: "ord-1038", orderNumber: "CC-1038",
    customerName: "Ananya Rao", customerId: "cu-01", isGuest: false,
    items: [item("d-pasta-alfredo", "full", "Full Plate", 1, 260, [{ groupId: "protein", groupName: "Add Protein", optionIds: ["paneer"], optionLabels: ["Grilled Paneer"], priceDelta: 70 }])],
    subtotal: 330, tax: 17, total: 347,
    status: "COMPLETED", paymentStatus: "PAID", paymentMethod: "CARD",
    createdAt: minsAgo(60 * 26), updatedAt: minsAgo(60 * 25), rewardPointsEarned: 35, reviewed: true,
  },
  {
    id: "ord-1037", orderNumber: "CC-1037",
    customerName: "Karthik Iyer", customerId: "cu-04", isGuest: false,
    items: [item("d-sprout-salad", "reg", "Regular", 1, 130), item("d-croissant", "reg", "Regular", 2, 90)],
    subtotal: 310, tax: 16, total: 326,
    status: "CANCELLED", paymentStatus: "REFUNDED", paymentMethod: "UPI",
    createdAt: minsAgo(60 * 50), updatedAt: minsAgo(60 * 49),
  },
  {
    id: "ord-1036", orderNumber: "CC-1036", tableId: "t-02", tableLabel: "Table 2",
    customerName: "Walk-in Guest", isGuest: true,
    items: [item("d-club-sandwich", "reg", "Regular (6 pcs)", 1, 190, [{ groupId: "addons", groupName: "Add-ons", optionIds: ["fries"], optionLabels: ["Side of Fries"], priceDelta: 60 }])],
    subtotal: 250, tax: 13, total: 263,
    status: "COMPLETED", paymentStatus: "PENDING", paymentMethod: "CASH",
    createdAt: minsAgo(60 * 3), updatedAt: minsAgo(60 * 3 - 5),
  },
];

export function getOrderStatusCounts() {
  const counts: Record<OrderStatus, number> = { NEW: 0, PREPARING: 0, READY: 0, COMPLETED: 0, CANCELLED: 0 };
  orders.forEach((o) => counts[o.status]++);
  return counts;
}

export function getPaymentStatusCounts() {
  const counts: Record<PaymentStatus, number> = { UNPAID: 0, PENDING: 0, PAID: 0, FAILED: 0, REFUNDED: 0 };
  orders.forEach((o) => counts[o.paymentStatus]++);
  return counts;
}
