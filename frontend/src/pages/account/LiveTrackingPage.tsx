import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import type { Order, OrderStatus } from "../../types";
import { getOrderById, subscribeToOrder } from "../../services/orderService";
import { ErrorState, Skeleton } from "../../design-system/States";
import { formatCurrency, formatTime } from "../../lib/utils";
import { Check, Clock, RefreshCw } from "lucide-react";
import { cn } from "../../lib/utils";
import { IconButton } from "../../design-system/Button";

const STEPS: { status: OrderStatus; label: string; emoji: string }[] = [
  { status: "NEW", label: "Order Received", emoji: "📝" },
  { status: "PREPARING", label: "Preparing", emoji: "🍳" },
  { status: "READY", label: "Ready", emoji: "🔔" },
  { status: "COMPLETED", label: "Completed", emoji: "✅" },
];

export function LiveTrackingPage() {
  const { id } = useParams();
  const [order, setOrder] = useState<Order | undefined | null>(undefined);
  const [lastUpdated, setLastUpdated] = useState(Date.now());
  const [stale, setStale] = useState(false);

  async function load() {
    if (!id) return;
    const o = await getOrderById(id);
    setOrder(o ?? null);
    setLastUpdated(Date.now());
    setStale(false);
  }

  useEffect(() => {
    load();
    if (!id) return;
    const unsubscribe = subscribeToOrder(id, (updated) => { setOrder({ ...updated }); setLastUpdated(Date.now()); setStale(false); });
    const staleTimer = setInterval(() => { if (Date.now() - lastUpdated > 45000) setStale(true); }, 5000);
    return () => { unsubscribe(); clearInterval(staleTimer); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (order === undefined) return <div className="max-w-md mx-auto px-4 py-10"><Skeleton className="h-64 w-full" /></div>;
  if (order === null) return <ErrorState title="Order not found" />;
  if (order.status === "CANCELLED") {
    return <ErrorState title="This order was cancelled" description={order.paymentStatus === "REFUNDED" ? "Your payment has been refunded." : undefined} />;
  }

  const currentIndex = STEPS.findIndex((s) => s.status === order.status);

  return (
    <div className="max-w-md mx-auto px-4 py-8 flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-extrabold text-xl text-espresso">{order.orderNumber}</h1>
          {order.tableLabel && <p className="text-sm text-terracotta-dark font-semibold">{order.tableLabel}</p>}
        </div>
        <IconButton icon={<RefreshCw size={16} />} aria-label="Refresh status" onClick={load} />
      </div>

      {stale && (
        <div className="rounded-xl2 bg-warning/10 border border-warning/30 px-4 py-2.5 text-sm text-warning font-semibold flex items-center justify-between">
          Status may be out of date <button onClick={load} className="underline">Refresh</button>
        </div>
      )}

      <div className="flex flex-col gap-0">
        {STEPS.map((step, i) => {
          const done = i <= currentIndex;
          const active = i === currentIndex;
          return (
            <div key={step.status} className="flex gap-3">
              <div className="flex flex-col items-center">
                <div className={cn(
                  "h-10 w-10 rounded-full flex items-center justify-center text-lg shrink-0 border-2",
                  done ? "bg-sage border-sage" : "bg-surface border-border"
                )}>
                  {done ? (i < currentIndex ? <Check size={18} className="text-espresso" /> : step.emoji) : step.emoji}
                </div>
                {i < STEPS.length - 1 && <div className={cn("w-0.5 h-10", i < currentIndex ? "bg-sage" : "bg-border")} />}
              </div>
              <div className={cn("pt-1.5 pb-6", active && "animate-pulse")}>
                <p className={cn("font-bold", done ? "text-espresso" : "text-muted")}>{step.label}</p>
                {active && <p className="text-xs text-terracotta-dark font-semibold">In progress…</p>}
              </div>
            </div>
          );
        })}
      </div>

      {order.estimatedReadyAt && order.status !== "COMPLETED" && (
        <div className="flex items-center gap-2 text-sm text-muted bg-cream rounded-xl2 px-4 py-3">
          <Clock size={15} /> Estimated ready by <span className="font-bold text-espresso">{formatTime(order.estimatedReadyAt)}</span>
        </div>
      )}

      <div className="rounded-xl2 border border-border bg-surface p-4">
        <p className="font-bold text-espresso mb-2">Order Summary</p>
        {order.items.map((i) => (
          <div key={i.lineId} className="flex justify-between text-sm py-1">
            <span>{i.quantity}× {i.dishName}</span>
            <span className="tabular">{formatCurrency(i.unitPrice * i.quantity)}</span>
          </div>
        ))}
        <div className="flex justify-between font-bold pt-2 border-t border-border mt-2">
          <span>Total</span><span className="tabular">{formatCurrency(order.total)}</span>
        </div>
      </div>
    </div>
  );
}
