import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuthStore } from "../../store/authStore";
import { getMyOrders } from "../../services/orderService";
import type { Order } from "../../types";
import { Card } from "../../design-system/Card";
import { Button } from "../../design-system/Button";
import { EmptyState, SkeletonRow } from "../../design-system/States";
import { OrderStatusPill, PaymentStatusPill } from "../../design-system/StatusPill";
import { Tabs } from "../../design-system/Tabs";
import { formatCurrency, formatRelativeTime } from "../../lib/utils";
import { EmptyPlateIllustration } from "../../design-system/Illustrations";
import { useCartStore } from "../../store/cartStore";
import { getDishById } from "../../mocks/dishes";
import { isDishActuallyAvailable } from "../../services/catalogService";
import { toast } from "../../store/toastStore";

const CURRENT_STATUSES = ["NEW", "PREPARING", "READY"];

export function MyOrdersPage() {
  const customer = useAuthStore((s) => s.customer);
  const navigate = useNavigate();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"current" | "past">("current");
  const addItem = useCartStore((s) => s.addItem);

  useEffect(() => {
    if (!customer) { setLoading(false); return; }
    getMyOrders().then((o) => { setOrders(o); setLoading(false); });
  }, [customer]);

  if (!customer) {
    return (
      <EmptyState
        title="Sign in to see your orders"
        description="Your order history and live tracking live here once signed in."
        action={<Link to="/login"><Button>Sign In</Button></Link>}
      />
    );
  }

  const current = orders.filter((o) => CURRENT_STATUSES.includes(o.status));
  const past = orders.filter((o) => !CURRENT_STATUSES.includes(o.status));
  const shown = tab === "current" ? current : past;

  function reorder(order: Order) {
    let anyUnavailable = false;
    order.items.forEach((item) => {
      const dish = getDishById(item.dishId);
      if (!dish || !isDishActuallyAvailable(dish).available) { anyUnavailable = true; return; }
      addItem({ ...item, lineId: `${item.dishId}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}` });
    });
    if (anyUnavailable) toast({ variant: "warning", title: "Some items couldn't be added", description: "They're no longer available — added everything else." });
    else toast({ variant: "success", title: "Added to cart" });
    navigate("/cart");
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 flex flex-col gap-5">
      <h1 className="font-extrabold text-2xl text-espresso">My Orders</h1>
      <Tabs tabs={[{ value: "current", label: "Current", count: current.length }, { value: "past", label: "Past", count: past.length }]} active={tab} onChange={setTab} />

      {loading ? <SkeletonRow cols={1} /> : shown.length === 0 ? (
        <EmptyState icon={<EmptyPlateIllustration />} title={tab === "current" ? "No active orders" : "No past orders yet"} action={<Link to="/discover"><Button>Find My Food</Button></Link>} />
      ) : (
        <div className="flex flex-col gap-3">
          {shown.map((order) => (
            <Card key={order.id} className="p-4 flex flex-col gap-2">
              <div className="flex justify-between items-start">
                <div>
                  <p className="font-bold text-espresso">{order.orderNumber}</p>
                  <p className="text-xs text-muted">{formatRelativeTime(order.createdAt)} · {order.items.length} item{order.items.length > 1 ? "s" : ""}</p>
                </div>
                <span className="font-extrabold text-espresso tabular">{formatCurrency(order.total)}</span>
              </div>
              <p className="text-sm text-muted truncate">{order.items.map((i) => `${i.quantity}× ${i.dishName}`).join(", ")}</p>
              <div className="flex items-center gap-2">
                <OrderStatusPill status={order.status} />
                <PaymentStatusPill status={order.paymentStatus} />
              </div>
              <div className="flex gap-2 mt-1">
                {CURRENT_STATUSES.includes(order.status) ? (
                  <Link to={`/orders/${order.id}/track`} className="flex-1"><Button size="sm" fullWidth>Track Order</Button></Link>
                ) : (
                  <>
                    <Button size="sm" variant="secondary" onClick={() => reorder(order)}>Reorder</Button>
                    {order.status === "COMPLETED" && !order.reviewed && (
                      <Link to={`/orders/${order.id}/review`}><Button size="sm" variant="ghost">Leave a Review</Button></Link>
                    )}
                  </>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
