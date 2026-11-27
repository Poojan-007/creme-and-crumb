import { formatCurrency } from "../lib/utils";
import type { Order } from "../types";

export function PriceBreakdown({
  subtotal, discount, tax, total, taxPercent,
}: { subtotal: number; discount?: Order["discount"]; tax: number; total: number; taxPercent: number }) {
  return (
    <div className="flex flex-col gap-2 text-sm">
      <Row label="Subtotal" value={formatCurrency(subtotal)} />
      {discount && <Row label={`Discount (${discount.label})`} value={`− ${formatCurrency(discount.amount)}`} tone="good" />}
      <Row label={`Tax (${taxPercent}%)`} value={formatCurrency(tax)} />
      <div className="border-t border-border pt-2 mt-1">
        <Row label="Total" value={formatCurrency(total)} bold />
      </div>
    </div>
  );
}

function Row({ label, value, bold, tone }: { label: string; value: string; bold?: boolean; tone?: "good" }) {
  return (
    <div className="flex items-center justify-between">
      <span className={bold ? "font-bold text-espresso" : "text-muted"}>{label}</span>
      <span className={`tabular ${bold ? "font-extrabold text-lg text-espresso" : tone === "good" ? "font-semibold text-success" : "font-semibold text-espresso"}`}>
        {value}
      </span>
    </div>
  );
}
