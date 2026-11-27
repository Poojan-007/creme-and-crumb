import { useEffect, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import {
  getBudgetDistribution, getCuisinePreference, getCustomizationDemand, getInsights, getPreparationTimes, getSalesTrend, getTopDishes,
} from "../../services/analyticsService";
import type { AnalyticsInsight } from "../../types";
import { Card } from "../../design-system/Card";
import { SectionHeading } from "../../design-system/Form";
import { DateRangeFilter, type DatePreset } from "../../design-system/Pagination";
import { SkeletonRow } from "../../design-system/States";
import { Sparkles } from "lucide-react";
import { cn, formatCurrency } from "../../lib/utils";

const PALETTE = ["#D96843", "#F5CB70", "#A8B995", "#EFA9A0", "#82736A", "#38251D"];

export function Analytics() {
  const [range, setRange] = useState<DatePreset>("Last 7 days");
  const [loading, setLoading] = useState(true);
  const [sales, setSales] = useState<{ date: string; revenue: number; orders: number }[]>([]);
  const [dishes, setDishes] = useState<{ name: string; orders: number; revenue: number }[]>([]);
  const [budget, setBudget] = useState<{ range: string; share: number }[]>([]);
  const [cuisine, setCuisine] = useState<{ cuisine: string; share: number }[]>([]);
  const [prep, setPrep] = useState<{ dish: string; avgMins: number }[]>([]);
  const [customization, setCustomization] = useState<{ label: string; count: number }[]>([]);
  const [insights, setInsights] = useState<AnalyticsInsight[]>([]);

  useEffect(() => {
    Promise.all([getSalesTrend(), getTopDishes(), getBudgetDistribution(), getCuisinePreference(), getPreparationTimes(), getCustomizationDemand(), getInsights()])
      .then(([s, d, b, c, p, cu, ins]) => { setSales(s); setDishes(d); setBudget(b); setCuisine(c); setPrep(p); setCustomization(cu); setInsights(ins); setLoading(false); });
  }, []);

  return (
    <div className="flex flex-col gap-6 max-w-6xl">
      <SectionHeading title="Analytics & AI Insights" description="Demand, operations and honestly-labeled AI interpretation." action={<DateRangeFilter value={range} onChange={setRange} />} />

      {loading ? <SkeletonRow cols={3} /> : (
        <div className="grid lg:grid-cols-2 gap-5">
          <Card className="p-5">
            <h3 className="font-bold text-espresso mb-1">Orders & Revenue</h3>
            <p className="text-xs text-muted mb-3">Daily totals, {range.toLowerCase()}</p>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={sales}>
                  <CartesianGrid vertical={false} stroke="#E8DCCF" />
                  <XAxis dataKey="date" tick={{ fontSize: 12, fill: "#82736A" }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: "#82736A" }} axisLine={false} tickLine={false} />
                  <Tooltip formatter={(v) => formatCurrency(Number(v))} contentStyle={{ borderRadius: 12, border: "1px solid #E8DCCF" }} />
                  <Bar dataKey="revenue" fill="#D96843" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card className="p-5">
            <h3 className="font-bold text-espresso mb-1">Budget Distribution</h3>
            <p className="text-xs text-muted mb-3">Share of AI conversations by stated budget</p>
            <div className="h-56 flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={budget} dataKey="share" nameKey="range" innerRadius={50} outerRadius={80} paddingAngle={2}>
                    {budget.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
                  </Pie>
                  <Tooltip formatter={(v) => `${v}%`} contentStyle={{ borderRadius: 12, border: "1px solid #E8DCCF" }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex gap-3 flex-wrap justify-center mt-2">
              {budget.map((b, i) => (
                <span key={b.range} className="text-xs flex items-center gap-1.5"><span className="h-2 w-2 rounded-full" style={{ background: PALETTE[i % PALETTE.length] }} />{b.range} ({b.share}%)</span>
              ))}
            </div>
          </Card>

          <Card className="p-5">
            <h3 className="font-bold text-espresso mb-1">Cuisine Preference</h3>
            <p className="text-xs text-muted mb-3">Share of orders by cuisine, selected range</p>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={cuisine} layout="vertical" margin={{ left: 20 }}>
                  <XAxis type="number" tick={{ fontSize: 11, fill: "#82736A" }} axisLine={false} tickLine={false} unit="%" />
                  <YAxis type="category" dataKey="cuisine" tick={{ fontSize: 12, fill: "#38251D" }} axisLine={false} tickLine={false} width={90} />
                  <Tooltip formatter={(v) => `${v}%`} contentStyle={{ borderRadius: 12, border: "1px solid #E8DCCF" }} />
                  <Bar dataKey="share" fill="#A8B995" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card className="p-5">
            <h3 className="font-bold text-espresso mb-1">Avg. Preparation Time</h3>
            <p className="text-xs text-muted mb-3">Minutes from NEW to READY, by dish</p>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={prep}>
                  <CartesianGrid vertical={false} stroke="#E8DCCF" />
                  <XAxis dataKey="dish" tick={{ fontSize: 10, fill: "#82736A" }} axisLine={false} tickLine={false} interval={0} angle={-15} textAnchor="end" height={50} />
                  <YAxis tick={{ fontSize: 11, fill: "#82736A" }} axisLine={false} tickLine={false} unit="m" />
                  <Tooltip formatter={(v) => `${v} min`} contentStyle={{ borderRadius: 12, border: "1px solid #E8DCCF" }} />
                  <Bar dataKey="avgMins" fill="#F5CB70" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>
      )}

      <div className="grid lg:grid-cols-2 gap-5">
        <Card className="p-5">
          <h3 className="font-bold text-espresso mb-3">Top Dishes by Orders</h3>
          <div className="flex flex-col gap-2">
            {dishes.map((d, i) => (
              <div key={d.name} className="flex justify-between text-sm py-1 border-b border-border last:border-0">
                <span>{i + 1}. {d.name}</span>
                <span className="tabular font-semibold">{d.orders} orders · {formatCurrency(d.revenue)}</span>
              </div>
            ))}
          </div>
        </Card>
        <Card className="p-5">
          <h3 className="font-bold text-espresso mb-3">Most-Requested Customizations</h3>
          <div className="flex flex-col gap-2">
            {customization.map((c) => (
              <div key={c.label} className="flex justify-between text-sm py-1 border-b border-border last:border-0">
                <span>{c.label}</span><span className="tabular font-semibold">{c.count}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div>
        <div className="flex items-center gap-2 mb-3">
          <Sparkles size={16} className="text-terracotta" /><h3 className="font-bold text-espresso">AI Insights</h3>
        </div>
        <div className="grid sm:grid-cols-2 gap-3">
          {insights.map((ins) => (
            <Card key={ins.id} className="p-4 flex flex-col gap-1.5">
              <span className={cn("text-[0.6875rem] font-bold uppercase tracking-wide rounded-pill px-2 py-0.5 w-fit",
                ins.kind === "measured" ? "bg-success/10 text-success" : ins.kind === "calculated" ? "bg-terracotta/10 text-terracotta-dark" : "bg-warning/10 text-warning")}>
                {ins.kind === "measured" ? "Measured" : ins.kind === "calculated" ? "Calculated" : "AI Hypothesis"}
              </span>
              <p className="font-bold text-espresso text-sm">{ins.label}</p>
              <p className="text-xs text-muted">{ins.detail}</p>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
