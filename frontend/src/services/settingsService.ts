import { cafeInfo } from "../mocks/cafe";
import { simulateLatency } from "../lib/utils";

export interface CafeSettings {
  name: string;
  address: string;
  hours: string;
  phone: string;
  currency: string;
  taxPercent: number;
  minEligibleBudget: number;
  allowCashPayment: boolean;
  allowGuestCheckout: boolean;
  requireTableVerification: boolean;
  aiAutoSuggestAlternatives: boolean;
  aiMaxRecommendations: number;
  orderNotificationsEnabled: boolean;
}

let settings: CafeSettings = {
  name: cafeInfo.name,
  address: cafeInfo.address,
  hours: cafeInfo.hours,
  phone: cafeInfo.phone,
  currency: cafeInfo.currency,
  taxPercent: cafeInfo.taxPercent,
  minEligibleBudget: cafeInfo.minEligibleBudget,
  allowCashPayment: true,
  allowGuestCheckout: true,
  requireTableVerification: true,
  aiAutoSuggestAlternatives: true,
  aiMaxRecommendations: 4,
  orderNotificationsEnabled: true,
};

export async function getSettings(): Promise<CafeSettings> {
  return simulateLatency({ ...settings });
}

export async function updateSettings(patch: Partial<CafeSettings>): Promise<CafeSettings> {
  if (patch.name != null && !patch.name.trim()) throw new Error("Café name cannot be empty.");
  if (patch.taxPercent != null && (!Number.isFinite(patch.taxPercent) || patch.taxPercent < 0 || patch.taxPercent > 28)) throw new Error("Tax percentage must be between 0 and 28.");
  if (patch.minEligibleBudget != null && (!Number.isFinite(patch.minEligibleBudget) || patch.minEligibleBudget < 0)) throw new Error("Minimum eligible budget can't be negative.");
  if (patch.aiMaxRecommendations != null && (!Number.isFinite(patch.aiMaxRecommendations) || patch.aiMaxRecommendations < 1 || patch.aiMaxRecommendations > 8)) throw new Error("Max recommendations must be between 1 and 8.");
  settings = { ...settings, ...patch };
  return simulateLatency({ ...settings }, { ms: 500 });
}
