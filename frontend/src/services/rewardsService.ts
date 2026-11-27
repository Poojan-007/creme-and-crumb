import { availableRewards, redemptions, rewardRules } from "../mocks/rewards";
import { customers } from "../mocks/customers";
import { simulateLatency } from "../lib/utils";

export async function getRewardBalance(customerId: string) {
  const customer = customers.find((c) => c.id === customerId);
  return simulateLatency(customer?.rewardPoints ?? 0);
}

export async function getRedemptionHistory(customerId?: string) {
  const list = customerId ? redemptions.filter((r) => r.customerId === customerId) : redemptions;
  return simulateLatency([...list].sort((a, b) => +new Date(b.redeemedAt) - +new Date(a.redeemedAt)));
}

export async function getAvailableRewards() {
  return simulateLatency(availableRewards);
}

export async function getRewardRules() {
  return simulateLatency(rewardRules);
}

/** Returns the authoritative new balance alongside the redemption record —
 * callers must apply that balance directly rather than recomputing
 * `oldBalance - points` themselves. `customer` here is the same object
 * reference the auth store holds (see authService.loginCustomer), so
 * mutating it here and then having a caller *also* subtract points from
 * its own stale copy would double-deduct. */
export async function redeemReward(customerId: string, rewardId: string) {
  await simulateLatency(null, { ms: 500 });
  const customer = customers.find((c) => c.id === customerId);
  const reward = availableRewards.find((r) => r.id === rewardId);
  if (!customer || !reward) throw new Error("Reward not found.");
  if (customer.rewardPoints < reward.pointsRequired) throw new Error("Not enough points for this reward yet.");
  customer.rewardPoints -= reward.pointsRequired;
  const redemption = {
    id: `rd-${Date.now()}`, customerId, customerName: customer.name,
    points: reward.pointsRequired, rewardLabel: reward.label, redeemedAt: new Date().toISOString(),
  };
  redemptions.unshift(redemption);
  return { redemption, newBalance: customer.rewardPoints };
}
