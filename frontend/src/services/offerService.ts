import type { Offer } from "../types";
import { offers } from "../mocks/offers";
import { simulateLatency } from "../lib/utils";

export async function getOffers(): Promise<Offer[]> {
  return simulateLatency([...offers]);
}

export interface OfferEligibility {
  eligible: boolean;
  reason?: string;
  discountAmount?: number;
}

/** Server-side-style eligibility check — never trust a client-applied discount. */
export function checkOfferEligibility(offer: Offer, subtotal: number, dishIds: string[]): OfferEligibility {
  const now = new Date();
  if (offer.status === "EXPIRED" || new Date(offer.validTo) < now) return { eligible: false, reason: "This offer has expired." };
  if (offer.status === "SCHEDULED" || new Date(offer.validFrom) > now) return { eligible: false, reason: "This offer isn't active yet." };
  if (offer.usageLimit != null && offer.usedCount >= offer.usageLimit) return { eligible: false, reason: "This offer has reached its usage limit." };
  if (subtotal < offer.minOrderValue) return { eligible: false, reason: `Add ₹${offer.minOrderValue - subtotal} more to use this offer (min. order ₹${offer.minOrderValue}).` };
  if (offer.eligibleDishIds?.length && !dishIds.some((id) => offer.eligibleDishIds!.includes(id))) {
    return { eligible: false, reason: "Your order doesn't include an eligible dish for this offer." };
  }
  const discountAmount = offer.discountType === "FLAT" ? offer.discountValue : Math.round(subtotal * (offer.discountValue / 100));
  return { eligible: true, discountAmount };
}

export async function createOrUpdateOffer(input: Omit<Offer, "id" | "usedCount" | "status"> & { id?: string }): Promise<Offer> {
  await simulateLatency(null, { ms: 450 });
  if (!input.code?.trim()) throw new Error("A promo code is required.");
  if (!input.label?.trim()) throw new Error("A label is required.");
  if (new Date(input.validTo) <= new Date(input.validFrom)) throw new Error("End date must be after the start date.");
  if (input.discountType === "PERCENT" && (input.discountValue <= 0 || input.discountValue > 100)) throw new Error("Percentage discount must be between 1 and 100.");
  if (input.discountType === "FLAT" && input.discountValue <= 0) throw new Error("Flat discount must be greater than 0.");
  if (input.minOrderValue < 0) throw new Error("Minimum order value can't be negative.");
  const duplicate = offers.find((o) => o.code.toLowerCase() === input.code.toLowerCase().trim() && o.id !== input.id);
  if (duplicate) throw new Error(`Code "${input.code}" is already in use by another offer.`);
  const now = new Date();
  const status: Offer["status"] = new Date(input.validTo) < now ? "EXPIRED" : new Date(input.validFrom) > now ? "SCHEDULED" : "ACTIVE";
  if (input.id) {
    const idx = offers.findIndex((o) => o.id === input.id);
    if (idx === -1) throw new Error("Offer not found.");
    offers[idx] = { ...offers[idx], ...input, status };
    return offers[idx];
  }
  const offer: Offer = { ...input, id: `off-${Date.now()}`, usedCount: 0, status };
  offers.push(offer);
  return offer;
}

export async function applyOfferCode(code: string, subtotal: number, dishIds: string[]): Promise<{ offer: Offer; discountAmount: number }> {
  await simulateLatency(null, { ms: 500 });
  const offer = offers.find((o) => o.code.toLowerCase() === code.toLowerCase().trim());
  if (!offer) throw new Error("We couldn't find that offer code.");
  const result = checkOfferEligibility(offer, subtotal, dishIds);
  if (!result.eligible) throw new Error(result.reason ?? "This offer isn't eligible for your order.");
  return { offer, discountAmount: result.discountAmount! };
}
