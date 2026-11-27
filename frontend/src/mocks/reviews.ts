import type { Review } from "../types";

export const reviews: Review[] = [
  { id: "rv-01", orderId: "ord-1038", customerName: "Ananya Rao", rating: 5, comment: "The alfredo pasta with extra paneer was incredible — perfectly creamy.", dishNames: ["Creamy Alfredo Pasta"], createdAt: "2026-09-09T12:00:00Z", moderationStatus: "VISIBLE" },
  { id: "rv-02", orderId: "ord-0988", customerName: "Karthik Iyer", rating: 4, comment: "Great pani puri, wish the puris stayed crisp a bit longer.", dishNames: ["Pani Puri"], createdAt: "2026-09-02T17:40:00Z", moderationStatus: "VISIBLE" },
  { id: "rv-03", orderId: "ord-0975", customerName: "Sana Sheikh", rating: 5, comment: "Lava cake is unreal. Also the AI recommended it perfectly for my sweet craving!", dishNames: ["Molten Chocolate Lava Cake"], createdAt: "2026-08-21T20:10:00Z", moderationStatus: "VISIBLE" },
  { id: "rv-04", orderId: "ord-0960", customerName: "Devansh Gupta", rating: 2, comment: "Order took much longer than the estimated time, sandwich arrived lukewarm.", dishNames: ["Grilled Club Sandwich"], createdAt: "2026-08-10T13:15:00Z", moderationStatus: "VISIBLE" },
  { id: "rv-05", orderId: "ord-0942", customerName: "Priya Nair", rating: 1, comment: "Inappropriate test comment flagged by moderation.", dishNames: ["Classic Margherita Pizza"], createdAt: "2026-07-30T11:00:00Z", moderationStatus: "HIDDEN" },
];
