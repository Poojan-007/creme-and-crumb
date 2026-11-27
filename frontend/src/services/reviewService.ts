import type { Review } from "../types";
import { reviews } from "../mocks/reviews";
import { orders } from "../mocks/orders";
import { simulateLatency } from "../lib/utils";

export async function getReviews(filter?: { visibleOnly?: boolean }): Promise<Review[]> {
  let list = [...reviews];
  if (filter?.visibleOnly) list = list.filter((r) => r.moderationStatus === "VISIBLE");
  return simulateLatency(list.sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt)));
}

export function isOrderReviewEligible(orderId: string) {
  const order = orders.find((o) => o.id === orderId);
  if (!order) return { eligible: false, reason: "Order not found." };
  if (order.status !== "COMPLETED") return { eligible: false, reason: "You can review an order once it's completed." };
  if (order.reviewed) return { eligible: false, reason: "You've already reviewed this order." };
  return { eligible: true as const };
}

export async function submitReview(input: { orderId: string; customerName: string; rating: number; comment?: string }): Promise<Review> {
  await simulateLatency(null, { ms: 600 });
  const { eligible, reason } = isOrderReviewEligible(input.orderId);
  if (!eligible) throw new Error(reason);
  if (input.rating < 1 || input.rating > 5) throw new Error("Rating must be between 1 and 5.");
  if (input.comment && input.comment.length > 500) throw new Error("Review is too long (max 500 characters).");
  const order = orders.find((o) => o.id === input.orderId)!;
  order.reviewed = true;
  const review: Review = {
    id: `rv-${Date.now()}`, orderId: input.orderId, customerName: input.customerName,
    rating: input.rating, comment: input.comment, dishNames: order.items.map((i) => i.dishName),
    createdAt: new Date().toISOString(), moderationStatus: "VISIBLE",
  };
  reviews.unshift(review);
  return review;
}

export async function setReviewModeration(reviewId: string, status: Review["moderationStatus"]) {
  const review = reviews.find((r) => r.id === reviewId);
  if (!review) throw new Error("Review not found.");
  review.moderationStatus = status;
  return simulateLatency(review, { ms: 300 });
}
