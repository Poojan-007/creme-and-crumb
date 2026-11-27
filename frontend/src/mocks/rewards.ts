import type { RewardRedemption, RewardRule } from "../types";

export const rewardRules: RewardRule[] = [
  { id: "rr-01", name: "Standard Earning", pointsPerCurrency: 0.1, minOrderValue: 100, active: true },
  { id: "rr-02", name: "VIP Bonus (2x on weekends)", pointsPerCurrency: 0.2, minOrderValue: 100, active: true },
];

export const redemptions: RewardRedemption[] = [
  { id: "rd-01", customerId: "cu-01", customerName: "Ananya Rao", points: 200, rewardLabel: "Free Cold Coffee", redeemedAt: "2026-09-28T10:00:00Z" },
  { id: "rd-02", customerId: "cu-04", customerName: "Karthik Iyer", points: 500, rewardLabel: "₹100 Off Voucher", redeemedAt: "2026-09-15T18:30:00Z" },
  { id: "rd-03", customerId: "cu-02", customerName: "Rohit Mehta", points: 150, rewardLabel: "Free Croissant", redeemedAt: "2026-08-30T09:12:00Z" },
];

export const availableRewards = [
  { id: "rw-01", label: "Free Cold Coffee", pointsRequired: 200 },
  { id: "rw-02", label: "Free Croissant", pointsRequired: 150 },
  { id: "rw-03", label: "₹100 Off Voucher", pointsRequired: 500 },
  { id: "rw-04", label: "Free Dessert of the Day", pointsRequired: 350 },
];
