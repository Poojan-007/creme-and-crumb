import { customers } from "../../mocks/customers";
import { Card, StatPill } from "../../design-system/Card";
import { SectionHeading } from "../../design-system/Form";
import { StatusPill } from "../../design-system/StatusPill";
import { formatCurrency } from "../../lib/utils";
import { Sparkles, Lock } from "lucide-react";

const segments = ["New", "Regular", "VIP", "At Risk"] as const;
const segmentTone = { New: "info", Regular: "neutral", VIP: "success", "At Risk": "warning" } as const;

const campaignSuggestions = [
  { id: "c1", title: "Win back At Risk customers", detail: "4 customers haven't ordered in 30+ days but previously ordered 10+ times. A personalized 15% offer could re-engage them." },
  { id: "c2", title: "Reward VIP loyalty", detail: "VIP segment drives 38% of recorded revenue from just 2 customers in this sample — consider an exclusive early-access perk." },
  { id: "c3", title: "Convert New to Regular", detail: "New customers with one order in the last 14 days are a good fit for a 'welcome back' nudge within their first month." },
];

export function CRMInsights() {
  return (
    <div className="flex flex-col gap-6 max-w-5xl">
      <SectionHeading title="CRM & Customer Insights" description="Segments and suggestions grounded in recorded order activity." />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {segments.map((seg) => {
          const count = customers.filter((c) => c.segment === seg).length;
          return (
            <Card key={seg} className="p-4 flex flex-col gap-2">
              <StatusPill label={seg} tone={segmentTone[seg]} />
              <StatPill label="Customers" value={String(count)} />
            </Card>
          );
        })}
      </div>

      <div>
        <h2 className="font-bold text-espresso mb-3">Retention Snapshot</h2>
        <div className="grid sm:grid-cols-3 gap-4">
          <Card className="p-4"><StatPill label="Repeat customers (2+ orders)" value={String(customers.filter((c) => c.totalOrders > 1).length)} /></Card>
          <Card className="p-4"><StatPill label="Avg. spend per customer" value={formatCurrency(Math.round(customers.reduce((s, c) => s + c.totalSpend, 0) / customers.length))} /></Card>
          <Card className="p-4"><StatPill label="Avg. reward points" value={String(Math.round(customers.reduce((s, c) => s + c.rewardPoints, 0) / customers.length))} /></Card>
        </div>
      </div>

      <div>
        <div className="flex items-center gap-2 mb-3">
          <Sparkles size={16} className="text-terracotta" />
          <h2 className="font-bold text-espresso">AI Campaign Suggestions</h2>
          <span className="text-[0.6875rem] font-bold uppercase tracking-wide bg-warning/10 text-warning rounded-pill px-2 py-0.5">AI-generated</span>
        </div>
        <div className="flex flex-col gap-3">
          {campaignSuggestions.map((c) => (
            <Card key={c.id} className="p-4">
              <p className="font-bold text-espresso text-sm">{c.title}</p>
              <p className="text-sm text-muted mt-1">{c.detail}</p>
              <div className="flex items-center gap-1.5 text-xs text-muted mt-2">
                <Lock size={12} /> Sending requires a connected messaging integration and marketing permission — not configured in this workspace.
              </div>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
