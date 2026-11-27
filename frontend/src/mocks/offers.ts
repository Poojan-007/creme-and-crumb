import type { Offer } from "../types";

export const offers: Offer[] = [
  {
    id: "off-01", code: "WELCOME10", label: "10% off your first order", description: "New to Crème & Crumb? Enjoy 10% off, up to ₹60.",
    discountType: "PERCENT", discountValue: 10, minOrderValue: 150,
    validFrom: "2026-01-01T00:00:00Z", validTo: "2026-12-31T23:59:59Z", usageLimit: 1, usedCount: 0, status: "ACTIVE",
  },
  {
    id: "off-02", code: "CHAAT50", label: "₹50 off Street Food", description: "Flat ₹50 off on orders with any Street Food dish, min spend ₹200.",
    discountType: "FLAT", discountValue: 50, minOrderValue: 200,
    eligibleDishIds: ["d-pani-puri", "d-bhel-puri"],
    validFrom: "2026-09-01T00:00:00Z", validTo: "2026-10-31T23:59:59Z", usageLimit: 500, usedCount: 212, status: "ACTIVE",
  },
  {
    id: "off-03", code: "WEEKEND15", label: "15% off weekend orders", description: "15% off, up to ₹100, valid Saturdays and Sundays only.",
    discountType: "PERCENT", discountValue: 15, minOrderValue: 300,
    validFrom: "2026-10-01T00:00:00Z", validTo: "2026-11-30T23:59:59Z", usageLimit: undefined, usedCount: 88, status: "ACTIVE",
  },
  {
    id: "off-04", code: "FESTIVE20", label: "Festive Season 20% off", description: "20% off storewide for the festive season.",
    discountType: "PERCENT", discountValue: 20, minOrderValue: 250,
    validFrom: "2026-12-01T00:00:00Z", validTo: "2026-12-31T23:59:59Z", usageLimit: 1000, usedCount: 0, status: "SCHEDULED",
  },
  {
    id: "off-05", code: "SUMMER25", label: "Summer Cooler 25% off", description: "25% off on all beverages.",
    discountType: "PERCENT", discountValue: 25, minOrderValue: 100,
    eligibleDishIds: ["d-cold-coffee", "d-masala-chai"],
    validFrom: "2026-04-01T00:00:00Z", validTo: "2026-06-30T23:59:59Z", usageLimit: 2000, usedCount: 1840, status: "EXPIRED",
  },
];
