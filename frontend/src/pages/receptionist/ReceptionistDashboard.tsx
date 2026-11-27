import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getOrders } from "../../services/orderService";
import { getTables } from "../../services/tableService";
import type { Order, TableRecord } from "../../types";
import { Card, StatPill } from "../../design-system/Card";
import { SectionHeading } from "../../design-system/Form";
import { OrderStatusPill, PaymentStatusPill } from "../../design-system/StatusPill";
import { SkeletonRow } from "../../design-system/States";
import { formatCurrency, formatRelativeTime } from "../../lib/utils";
import { ClipboardList, Grid3x3, Users, Wallet } from "lucide-react";

export function ReceptionistDashboard() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [tables, setTables] = useState<TableRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([getOrders(), getTables()]).then(([o, t]) => { setOrders(o); setTables(t); setLoading(false); });
  }, []);

  const todayOrders = orders.filter((o) => new Date(o.createdAt).toDateString() === new Date().toDateString());
  const active = orders.filter((o) => ["NEW", "PREPARING", "READY"].includes(o.status));
  const awaitingPayment = orders.filter((o) => o.paymentStatus === "PENDING");
  const occupied = tables.filter((t) => t.status === "OCCUPIED").length;

  return (
    <div className="flex flex-col gap-6 max-w-5xl">
      <SectionHeading title="Good to see you 👋" description="Here's what's happening at the café right now." />

      {loading ? <SkeletonRow cols={4} /> : (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <Card className="p-4"><StatPill label="Today's Orders" value={String(todayOrders.length)} /></Card>
          <Card className="p-4"><StatPill label="Active Orders" value={String(active.length)} tone="warn" /></Card>
          <Card className="p-4"><StatPill label="Awaiting Payment" value={String(awaitingPayment.length)} tone={awaitingPayment.length ? "bad" : "good"} /></Card>
          <Card className="p-4"><StatPill label="Tables Occupied" value={`${occupied}/${tables.length}`} /></Card>
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <QuickAction to="/staff/orders" icon={<ClipboardList size={18} />} label="Orders" />
        <QuickAction to="/staff/tables" icon={<Grid3x3 size={18} />} label="Tables" />
        <QuickAction to="/staff/payments" icon={<Wallet size={18} />} label="Payments" />
        <QuickAction to="/staff/customers" icon={<Users size={18} />} label="Customers" />
      </div>

      <div>
        <h2 className="font-bold text-espresso mb-3">Recent Activity</h2>
        <Card className="divide-y divide-border">
          {orders.slice(0, 6).map((o) => (
            <div key={o.id} className="flex items-center justify-between px-4 py-3">
              <div>
                <p className="font-semibold text-espresso text-sm">{o.orderNumber} {o.tableLabel && `· ${o.tableLabel}`}</p>
                <p className="text-xs text-muted">{formatRelativeTime(o.createdAt)} · {formatCurrency(o.total)}</p>
              </div>
              <div className="flex gap-2">
                <OrderStatusPill status={o.status} />
                <PaymentStatusPill status={o.paymentStatus} />
              </div>
            </div>
          ))}
        </Card>
      </div>
    </div>
  );
}

function QuickAction({ to, icon, label }: { to: string; icon: React.ReactNode; label: string }) {
  return (
    <Link to={to} className="flex flex-col items-center gap-2 rounded-xl2 border border-border bg-surface p-4 hover:border-terracotta transition-colors">
      <div className="h-9 w-9 rounded-full bg-terracotta/10 text-terracotta-dark flex items-center justify-center">{icon}</div>
      <span className="text-sm font-bold text-espresso">{label}</span>
    </Link>
  );
}
