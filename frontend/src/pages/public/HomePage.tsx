import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { useAuthStore } from "../../store/authStore";
import { useCartStore } from "../../store/cartStore";
import { getMyOrders } from "../../services/orderService";
import type { Dish, Order } from "../../types";
import { Button } from "../../design-system/Button";
import { DishRecommendationCard } from "../../design-system/DishCard";
import { OrderStatusPill } from "../../design-system/StatusPill";
import { SkeletonRow } from "../../design-system/States";
import { getAllDishes, getDish, isDishActuallyAvailable } from "../../services/catalogService";
import { quickAddOrCustomize } from "../../lib/cartActions";
import { toast } from "../../store/toastStore";
import { asset, formatCurrency, formatRelativeTime } from "../../lib/utils";
import { Sparkles, Gift, ClipboardList, User, QrCode } from "lucide-react";

const fadeUp = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: "easeOut" as const } },
};

export function HomePage() {
  const customer = useAuthStore((s) => s.customer);
  const navigate = useNavigate();
  const addItem = useCartStore((s) => s.addItem);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [featured, setFeatured] = useState<Dish[]>([]);

  useEffect(() => {
    if (customer) getMyOrders().then((o) => { setOrders(o); setLoading(false); });
  }, [customer]);

  useEffect(() => {
    getAllDishes().then((all) => {
      setFeatured(all.filter((d) => d.tags?.includes("Bestseller") || d.tags?.includes("Chef's Pick")));
    });
  }, []);

  // /home is the logged-in customer's page — reachable while logged out via
  // a stale bookmark, back button after sign-out, etc., so it needs its own
  // guard rather than assuming a customer is always present.
  if (!customer) return <Navigate to="/" replace />;

  const lastOrder = orders[0];
  const activeOrder = orders.find((o) => ["NEW", "PREPARING", "READY"].includes(o.status));

  async function reorderLast() {
    if (!lastOrder) return;
    let anyUnavailable = false;
    for (const item of lastOrder.items) {
      const dish = await getDish(item.dishId);
      if (!dish || !isDishActuallyAvailable(dish).available) { anyUnavailable = true; continue; }
      addItem({ ...item, lineId: `${item.dishId}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}` });
    }
    if (anyUnavailable) toast({ variant: "warning", title: "Some items couldn't be added", description: "They're no longer available — added everything else." });
    else toast({ variant: "success", title: "Added to cart" });
    navigate("/cart");
  }

  return (
    <div className="flex flex-col">
      {/* Hero — real café ambience behind the greeting, not a flat panel */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0">
          <img src={asset("food/cafe-interior.jpg")} alt="" className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-espresso/85 via-espresso/55 to-espresso/25" />
        </div>
        <motion.div
          initial="hidden" animate="show" variants={fadeUp}
          className="relative px-4 sm:px-6 pt-14 pb-20 sm:pt-20 sm:pb-28 max-w-6xl mx-auto"
        >
          <p className="text-butter font-bold text-sm mb-2">Welcome back</p>
          <h1 className="display-heading text-4xl sm:text-5xl text-cream">
            Hey {customer.name.split(" ")[0]}, hungry yet?
          </h1>
          <p className="text-cream/80 text-base sm:text-lg mt-3 max-w-md">
            {customer.rewardPoints} reward points on your account. Let's find something good.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 mt-7">
            <Link to="/discover"><Button size="lg" icon={<Sparkles size={18} />}>Find My Food</Button></Link>
            {lastOrder && (
              <Button size="lg" variant="secondary" onClick={reorderLast}>
                Reorder {lastOrder.items[0]?.dishName}{lastOrder.items.length > 1 ? ` +${lastOrder.items.length - 1}` : ""}
              </Button>
            )}
          </div>
        </motion.div>
      </section>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 w-full -mt-10 relative z-10 flex flex-col gap-10 pb-16">
        {/* Active order banner, if any */}
        {activeOrder && (
          <motion.div initial="hidden" animate="show" variants={fadeUp}>
            <Link
              to={`/orders/${activeOrder.id}/track`}
              className="flex items-center justify-between gap-4 bg-surface border border-border rounded-xl2 shadow-pop p-4 hover:border-terracotta transition-colors"
            >
              <div>
                <p className="text-xs text-muted">Order in progress</p>
                <p className="font-bold text-espresso">{activeOrder.orderNumber} · {formatCurrency(activeOrder.total)}</p>
              </div>
              <OrderStatusPill status={activeOrder.status} />
            </Link>
          </motion.div>
        )}

        {/* Quick actions */}
        <motion.div initial="hidden" animate="show" variants={fadeUp} className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <QuickTile to="/discover" icon={<Sparkles size={18} />} label="Find My Food" />
          <QuickTile to="/orders" icon={<ClipboardList size={18} />} label="My Orders" />
          <QuickTile to="/rewards" icon={<Gift size={18} />} label="Rewards" />
          <QuickTile to="/profile" icon={<User size={18} />} label="Profile" />
        </motion.div>

        {/* Recommended carousel */}
        <motion.div initial="hidden" animate="show" variants={fadeUp}>
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-extrabold text-xl text-espresso">Popular right now</h2>
            <Link to="/discover" className="text-sm font-bold text-terracotta-dark">See more →</Link>
          </div>
          <div className="flex gap-4 overflow-x-auto no-scrollbar pb-2">
            {featured.map((dish) => (
              <DishRecommendationCard key={dish.id} dish={dish} onAdd={(d) => quickAddOrCustomize(d, navigate)} />
            ))}
          </div>
        </motion.div>

        {/* Recent order history preview */}
        <motion.div initial="hidden" animate="show" variants={fadeUp}>
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-extrabold text-xl text-espresso">Your recent orders</h2>
            <Link to="/orders" className="text-sm font-bold text-terracotta-dark">View all →</Link>
          </div>
          {loading ? <SkeletonRow cols={3} /> : orders.length === 0 ? (
            <p className="text-sm text-muted">No orders yet — your first one is one tap away.</p>
          ) : (
            <div className="grid sm:grid-cols-3 gap-3">
              {orders.slice(0, 3).map((o) => (
                <div key={o.id} className="rounded-xl2 border border-border bg-surface p-4">
                  <div className="flex justify-between items-start mb-1">
                    <span className="font-bold text-espresso text-sm">{o.orderNumber}</span>
                    <OrderStatusPill status={o.status} />
                  </div>
                  <p className="text-xs text-muted">{formatRelativeTime(o.createdAt)}</p>
                  <p className="text-sm text-muted truncate mt-1">{o.items.map((i) => i.dishName).join(", ")}</p>
                  <p className="font-bold text-espresso mt-2 tabular">{formatCurrency(o.total)}</p>
                </div>
              ))}
            </div>
          )}
        </motion.div>

        {/* QR reminder */}
        <motion.div initial="hidden" animate="show" variants={fadeUp} className="flex items-center gap-3 bg-sage/15 border border-sage/30 rounded-xl2 p-4">
          <QrCode size={20} className="text-espresso shrink-0" />
          <p className="text-sm text-espresso flex-1">At the café? Scan the QR code on your table to order straight to it.</p>
        </motion.div>
      </div>
    </div>
  );
}

function QuickTile({ to, icon, label }: { to: string; icon: React.ReactNode; label: string }) {
  return (
    <Link to={to} className="flex flex-col items-center gap-2 rounded-xl2 border border-border bg-surface p-4 hover:border-terracotta hover:-translate-y-0.5 transition-all shadow-soft">
      <div className="h-10 w-10 rounded-full bg-terracotta/10 text-terracotta-dark flex items-center justify-center">{icon}</div>
      <span className="text-sm font-bold text-espresso">{label}</span>
    </Link>
  );
}
