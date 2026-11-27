import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis } from "recharts";
import { getOrders } from "../../services/orderService";
import { getIngredients } from "../../services/inventoryService";
import { getInsights, getSalesTrend, getTopDishes } from "../../services/analyticsService";
import type { AnalyticsInsight, Ingredient, Order } from "../../types";
import { Card, StatPill } from "../../design-system/Card";
import { SectionHeading } from "../../design-system/Form";
import { DateRangeFilter, type DatePreset } from "../../design-system/Pagination";
import { SkeletonRow } from "../../design-system/States";
import { formatCurrency } from "../../lib/utils";
import { AlertTriangle, Sparkles } from "lucide-react";
import { cn } from "../../lib/utils";

export function AdminDashboard() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [trend, setTrend] = useState<{ date: string; revenue: number; orders: number }[]>([]);
  const [topDishes, setTopDishes] = useState<{ name: string; orders: number; revenue: number }[]>([]);
  const [insights, setInsights] = useState<AnalyticsInsight[]>([]);
  const [loading, setLoading] = useState(true);
  const [range, setRange] = useState<DatePreset>("Last 7 days");

  useEffect(() => {
    Promise.all([getOrders(), getIngredients(), getSalesTrend(), getTopDishes(), getInsights()]).then(
      ([o, ing, t, td, ins]) => { setOrders(o); setIngredients(ing); setTrend(t); setTopDishes(td); setInsights(ins); setLoading(false); }
    );
  }, []);

  const todayOrders = orders.filter((o) => new Date(o.createdAt).toDateString() === new Date().toDateString());
  const todayRevenue = todayOrders.filter((o) => o.paymentStatus === "PAID").reduce((s, o) => s + o.total, 0);
  const completed = orders.filter((o) => o.status === "COMPLETED").length;
  const active = orders.filter((o) => ["NEW", "PREPARING", "READY"].includes(o.status)).length;
  const lowStock = ingredients.filter((i) => i.available - i.reserved <= i.reorderThreshold);

  return (
    <div className="flex flex-col gap-6 max-w-6xl">
      <SectionHeading
        title="Admin Dashboard"
        description="A trustworthy snapshot of today's operations."
        action={<DateRangeFilter value={range} onChange={setRange} />}
      />

      {loading ? <SkeletonRow cols={4} /> : (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <Card className="p-4"><StatPill label="Today's Revenue" value={formatCurrency(todayRevenue)} tone="good" /></Card>
          <Card className="p-4"><StatPill label="Completed Orders" value={String(completed)} /></Card>
          <Card className="p-4"><StatPill label="Active Orders" value={String(active)} tone="warn" /></Card>
          <Card className="p-4"><StatPill label="Low Stock Alerts" value={String(lowStock.length)} tone={lowStock.length ? "bad" : "good"} /></Card>
        </div>
      )}

      <div className="grid lg:grid-cols-3 gap-5">
        <Card className="lg:col-span-2 p-5">
          <h3 className="font-bold text-espresso mb-3">Sales Trend</h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trend}>
                <defs>
                  <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#D96843" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#D96843" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="date" tick={{ fontSize: 12, fill: "#82736A" }} axisLine={false} tickLine={false} />
                <Tooltip formatter={(v) => formatCurrency(Number(v))} contentStyle={{ borderRadius: 12, border: "1px solid #E8DCCF" }} />
                <Area type="monotone" dataKey="revenue" stroke="#D96843" strokeWidth={2.5} fill="url(#rev)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5">
          <h3 className="font-bold text-espresso mb-3">Popular Dishes</h3>
          <div className="flex flex-col gap-3">
            {topDishes.slice(0, 5).map((d, i) => (
              <div key={d.name} className="flex justify-between text-sm">
                <span className="text-espresso">{i + 1}. {d.name}</span>
                <span className="font-semibold tabular text-muted">{d.orders} orders</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {lowStock.length > 0 && (
        <Card className="p-4 border-warning/40 bg-warning/5">
          <div className="flex items-center gap-2 font-bold text-warning mb-2"><AlertTriangle size={16} /> Ingredient shortages</div>
          <p className="text-sm text-espresso">{lowStock.map((i) => i.name).join(", ")} running low.</p>
          <Link to="/admin/inventory" className="text-sm font-bold text-terracotta-dark">Review inventory →</Link>
        </Card>
      )}

      <div>
        <h3 className="font-bold text-espresso mb-3">AI Insights</h3>
        <div className="grid sm:grid-cols-2 gap-3">
          {insights.map((ins) => (
            <Card key={ins.id} className="p-4 flex flex-col gap-1.5">
              <div className="flex items-center gap-1.5">
                <Sparkles size={14} className="text-terracotta" />
                <span className={cn("text-[0.6875rem] font-bold uppercase tracking-wide rounded-pill px-2 py-0.5",
                  ins.kind === "measured" ? "bg-success/10 text-success" : ins.kind === "calculated" ? "bg-terracotta/10 text-terracotta-dark" : "bg-warning/10 text-warning")}>
                  {ins.kind === "measured" ? "Measured" : ins.kind === "calculated" ? "Calculated" : "AI Hypothesis"}
                </span>
              </div>
              <p className="font-bold text-espresso text-sm">{ins.label}</p>
              <p className="text-xs text-muted">{ins.detail}</p>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
