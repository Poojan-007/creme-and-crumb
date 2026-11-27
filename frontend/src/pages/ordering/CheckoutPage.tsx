import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useCartStore } from "../../store/cartStore";
import { useAuthStore } from "../../store/authStore";
import { createOrder } from "../../services/orderService";
import { Button } from "../../design-system/Button";
import { PriceBreakdown } from "../../design-system/PriceBreakdown";
import { Card } from "../../design-system/Card";
import type { PaymentMethod } from "../../types";
import { cafeInfo } from "../../mocks/cafe";
import { formatCurrency } from "../../lib/utils";
import { toast } from "../../store/toastStore";
import { NutritionPanel } from "../../design-system/NutritionBadge";
import { getDishById } from "../../mocks/dishes";
import { CreditCard, Smartphone, Wallet, ChevronDown } from "lucide-react";
import { cn } from "../../lib/utils";

const methods: { id: PaymentMethod; label: string; icon: typeof CreditCard }[] = [
  { id: "UPI", label: "UPI", icon: Smartphone },
  { id: "CARD", label: "Card", icon: CreditCard },
  { id: "CASH", label: "Cash at counter", icon: Wallet },
];

export function CheckoutPage() {
  const navigate = useNavigate();
  const { items, tableId, tableLabel, guestName, appliedOffer, clear } = useCartStore();
  const customer = useAuthStore((s) => s.customer);
  const [method, setMethod] = useState<PaymentMethod>("UPI");
  const [submitting, setSubmitting] = useState(false);
  const [showNutrition, setShowNutrition] = useState(false);
  const orderPlacedRef = useRef(false); // suppresses the empty-cart redirect once clear() fires post-order

  const subtotal = items.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
  const taxable = Math.max(subtotal - (appliedOffer?.amount ?? 0), 0);
  const tax = Math.round(taxable * (cafeInfo.taxPercent / 100));
  const total = taxable + tax;
  const customerName = customer?.name ?? guestName ?? "Guest";

  async function confirmOrder() {
    if (submitting) return; // guard against duplicate submission (double-tap / double-click)
    setSubmitting(true);
    try {
      const order = await createOrder({
        items, tableId, tableLabel,
        customerId: customer?.id, customerName, isGuest: !customer,
        discount: appliedOffer ? { code: appliedOffer.code, label: appliedOffer.label, amount: appliedOffer.amount } : undefined,
        paymentMethod: method,
      });
      orderPlacedRef.current = true; // must flip before clear() so the empty-cart effect below doesn't redirect us back to /cart
      clear();
      navigate(`/payment/${order.id}`, { replace: true });
    } catch (err) {
      toast({ variant: "error", title: "Couldn't confirm order", description: err instanceof Error ? err.message : "Please review your cart and try again.", });
      navigate("/cart");
    } finally {
      setSubmitting(false);
    }
  }

  useEffect(() => {
    if (items.length === 0 && !orderPlacedRef.current) {
      navigate("/cart", { replace: true });
    }
  }, [items.length, navigate]);

  if (items.length === 0) return null;

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 flex flex-col gap-5 pb-32">
      <h1 className="font-extrabold text-2xl text-espresso">Checkout</h1>

      <Card className="p-4 flex flex-col gap-1">
        <p className="text-xs text-muted">Ordering as</p>
        <p className="font-bold text-espresso">{customerName} {!customer && <span className="text-xs font-semibold text-muted">(Guest)</span>}</p>
        {tableLabel && <p className="text-sm text-terracotta-dark font-semibold mt-1">{tableLabel}</p>}
      </Card>

      <Card className="p-4">
        <p className="font-bold text-espresso mb-3">Order Summary ({items.length} item{items.length > 1 ? "s" : ""})</p>
        <div className="flex flex-col gap-2">
          {items.map((i) => (
            <div key={i.lineId} className="flex justify-between text-sm">
              <span className="text-espresso">{i.quantity}× {i.dishName} <span className="text-muted">({i.portionLabel})</span></span>
              <span className="tabular font-semibold">{formatCurrency(i.unitPrice * i.quantity)}</span>
            </div>
          ))}
        </div>
        <button onClick={() => setShowNutrition((s) => !s)} className="flex items-center gap-1 text-xs font-semibold text-terracotta-dark mt-3">
          Nutrition summary <ChevronDown size={14} className={cn("transition-transform", showNutrition && "rotate-180")} />
        </button>
        {showNutrition && (
          <div className="flex flex-col gap-2 mt-2">
            {items.map((i) => {
              const dish = getDishById(i.dishId);
              return dish?.nutrition ? <NutritionPanel key={i.lineId} nutrition={dish.nutrition} /> : null;
            })}
          </div>
        )}
      </Card>

      <Card className="p-4">
        <PriceBreakdown
          subtotal={subtotal}
          discount={appliedOffer ? { code: appliedOffer.code, label: appliedOffer.label, amount: appliedOffer.amount } : undefined}
          tax={tax}
          total={total}
          taxPercent={cafeInfo.taxPercent}
        />
      </Card>

      <div>
        <p className="font-bold text-espresso mb-3">Payment Method</p>
        <div className="grid grid-cols-3 gap-2">
          {methods.map((m) => (
            <button
              key={m.id}
              onClick={() => setMethod(m.id)}
              className={cn(
                "flex flex-col items-center gap-1.5 rounded-xl2 border py-3 transition-colors",
                method === m.id ? "border-terracotta bg-terracotta/10" : "border-border bg-surface hover:border-terracotta"
              )}
            >
              <m.icon size={18} className="text-espresso" />
              <span className="text-xs font-semibold text-espresso">{m.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="fixed bottom-0 left-0 right-0 bg-surface border-t border-border p-4">
        <div className="max-w-2xl mx-auto">
          <Button size="lg" fullWidth loading={submitting} onClick={confirmOrder}>
            Confirm Order · {formatCurrency(total)}
          </Button>
        </div>
      </div>
    </div>
  );
}
