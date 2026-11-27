import type { Branch, CafeInfo } from "../types";

export const cafeInfo: CafeInfo = {
  name: "Crème & Crumb",
  tagline: "A little taste of happiness.",
  address: "14 Residency Road, Bengaluru 560025",
  hours: "8:00 AM – 11:00 PM, every day",
  phone: "+91 98450 12345",
  // ₹40 is the minimum eligible order/budget the AI will search against —
  // NOT a price floor applied to individual dishes (see mocks/dishes.ts).
  minEligibleBudget: 40,
  currency: "INR",
  taxPercent: 5,
};

export const branches: Branch[] = [
  { id: "br-residency", name: "Residency Road" },
  { id: "br-indiranagar", name: "Indiranagar" },
];
