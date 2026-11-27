import { useEffect, useState } from "react";
import { getStaffOrders, updateOrderStatus } from "../../services/orderService";
import { getDishById } from "../../mocks/dishes";
import { isDishActuallyAvailable } from "../../services/catalogService";
import type { Order, OrderStatus } from "../../types";
import { useAuthStore } from "../../store/authStore";
import { Button } from "../../design-system/Button";
import { SkeletonDishCard } from "../../design-system/States";
import { toast } from "../../store/toastStore";
import { AlertTriangle, Clock } from "lucide-react";
import { cn } from "../../lib/utils";

const COLUMNS: { status: OrderStatus; title: string; next?: OrderStatus; action?: string }[] = [
  { status: "NEW", title: "New", next: "PREPARING", action: "Start Preparing" },
  { status: "PREPARING", title: "Preparing", next: "READY", action: "Mark Ready" },
  { status: "READY", title: "Ready", next: "COMPLETED", action: "Complete" },
  { status: "COMPLETED", title: "Completed" },
];

function ageMinutes(createdAt: string) {
  return Math.max(0, Math.round((Date.now() - new Date(createdAt).getTime()) / 60000));
}

export function KitchenBoard() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const staff = useAuthStore((s) => s.staff);

  async function load() {
    const o = await getStaffOrders();
    setOrders(o.filter((x) => x.status !== "CANCELLED"));
    setLoading(false);
  }
  useEffect(() => {
    load();
    const t = setInterval(load, 15000); // light polling fallback alongside push-style updates
    return () => clearInterval(t);
  }, []);

  async function advance(order: Order, next: OrderStatus) {
    try {
      await updateOrderStatus(order.id, next, staff?.name ?? "Kitchen");
      setOrders((os) => os.map((o) => o.id === order.id ? { ...o, status: next } : o));
    } catch {
      toast({ variant: "error", title: "Couldn't update order status" });
    }
  }

  return (
    <div className="flex gap-4 overflow-x-auto pb-4 -mx-2 px-2">
      {COLUMNS.map((col) => {
        const colOrders = orders.filter((o) => o.status === col.status);
        return (
          <div key={col.status} className="w-[300px] shrink-0 flex flex-col gap-3">
            <div className="flex items-center justify-between px-1">
              <h2 className="font-extrabold text-lg">{col.title}</h2>
              <span className="bg-border/60 text-sm font-bold rounded-pill px-2.5 py-0.5">{colOrders.length}</span>
            </div>
            <div className="flex flex-col gap-3">
              {loading ? <SkeletonDishCard /> : colOrders.length === 0 ? (
                <p className="text-sm opacity-60 px-1">No orders</p>
              ) : colOrders.map((order) => {
                const age = ageMinutes(order.createdAt);
                const urgent = col.status !== "COMPLETED" && age > 15;
                const shortageItems = order.items.filter((i) => {
                  const dish = getDishById(i.dishId);
                  return dish && !isDishActuallyAvailable(dish).available;
                });
                return (
                  <div key={order.id} className={cn(
                    "rounded-xl2 border-2 bg-surface p-4 flex flex-col gap-2.5",
                    urgent ? "border-error" : "border-border"
                  )}>
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="font-extrabold text-lg">{order.orderNumber}</p>
                        <p className="text-sm font-semibold opacity-70">{order.tableLabel ?? "Takeaway"}</p>
                      </div>
                      <div className={cn("flex items-center gap-1 font-bold text-sm", urgent ? "text-error" : "opacity-70")}>
                        <Clock size={14} /> {age}m
                      </div>
                    </div>
                    <div className="flex flex-col gap-1.5">
                      {order.items.map((i) => (
                        <div key={i.lineId} className="text-base">
                          <span className="font-bold">{i.quantity}× {i.dishName}</span>
                          <span className="opacity-70 text-sm"> · {i.portionLabel}</span>
                          {i.customizations.map((c) => (
                            <div key={c.groupId} className="text-sm opacity-80 pl-4">– {c.optionLabels.join(", ")}</div>
                          ))}
                          {i.notes && <div className="text-sm italic opacity-80 pl-4">Note: {i.notes}</div>}
                        </div>
                      ))}
                    </div>
                    {shortageItems.length > 0 && (
                      <div className="flex items-start gap-1.5 bg-error/10 text-error text-sm font-semibold rounded-card px-2.5 py-1.5">
                        <AlertTriangle size={14} className="mt-0.5 shrink-0" /> Ingredient shortage: {shortageItems.map((i) => i.dishName).join(", ")}
                      </div>
                    )}
                    {col.next && col.action && (
                      <Button size="sm" fullWidth onClick={() => advance(order, col.next!)}>{col.action}</Button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
