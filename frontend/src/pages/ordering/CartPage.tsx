import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useCartStore } from "../../store/cartStore";
import { Button, IconButton } from "../../design-system/Button";
import { EmptyState } from "../../design-system/States";
import { formatCurrency } from "../../lib/utils";
import { Minus, Plus, Trash2 } from "lucide-react";
import { revalidateCart } from "../../services/orderService";
import { Mascot } from "../../design-system/Illustrations";
import { toast } from "../../store/toastStore";
import { PriceBreakdown } from "../../design-system/PriceBreakdown";
import { cafeInfo } from "../../mocks/cafe";

export function CartPage() {
  const { items, updateQuantity, removeItem, setItems, tableLabel } = useCartStore();
  const navigate = useNavigate();
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    (async () => {
      if (items.length === 0) return;
      setChecking(true);
      const { items: valid, issues } = await revalidateCart(items);
      if (issues.length) {
        setItems(valid);
        issues.forEach((msg) => toast({ variant: "warning", title: "Cart updated", description: msg }));
      }
      setChecking(false);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const subtotal = items.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
  const estTax = Math.round(subtotal * (cafeInfo.taxPercent / 100));

  if (items.length === 0) {
    return (
      <EmptyState
        icon={<Mascot size={100} />}
        title="Your order is empty"
        description="Tell the café companion what you're craving and it'll build your order for you."
        action={<Link to="/discover"><Button>Find My Food</Button></Link>}
      />
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 flex flex-col gap-5 pb-32">
      <h1 className="font-extrabold text-2xl text-espresso">Your Order</h1>
      {tableLabel && <p className="text-sm text-terracotta-dark font-semibold">Ordering for {tableLabel}</p>}
      {checking && <p className="text-xs text-muted">Checking latest prices and availability…</p>}

      <div className="flex flex-col gap-3">
        {items.map((item) => (
          <div key={item.lineId} className="flex gap-3 rounded-xl2 border border-border bg-surface p-3">
            <div className="h-16 w-16 rounded-card bg-cream flex items-center justify-center text-3xl shrink-0">{item.image}</div>
            <div className="flex-1 min-w-0">
              <div className="flex justify-between gap-2">
                <p className="font-bold text-espresso leading-tight">{item.dishName}</p>
                <span className="font-extrabold text-espresso tabular shrink-0">{formatCurrency(item.unitPrice * item.quantity)}</span>
              </div>
              <p className="text-xs text-muted mt-0.5">
                {item.portionLabel}
                {item.customizations.map((c) => ` · ${c.optionLabels.join(", ")}`).join("")}
              </p>
              {item.notes && <p className="text-xs text-muted italic mt-0.5">"{item.notes}"</p>}
              <div className="flex items-center justify-between mt-2">
                <div className="flex items-center gap-2">
                  <IconButton size="sm" icon={<Minus size={14} />} aria-label="Decrease quantity" onClick={() => updateQuantity(item.lineId, item.quantity - 1)} />
                  <span className="w-6 text-center font-bold tabular">{item.quantity}</span>
                  <IconButton size="sm" icon={<Plus size={14} />} aria-label="Increase quantity" onClick={() => updateQuantity(item.lineId, item.quantity + 1)} />
                </div>
                <button onClick={() => removeItem(item.lineId)} className="text-muted hover:text-error" aria-label={`Remove ${item.dishName}`}>
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <Link to="/discover" className="text-sm font-semibold text-terracotta-dark w-fit">+ Add more items</Link>

      <div className="rounded-xl2 border border-border bg-surface p-4">
        <PriceBreakdown subtotal={subtotal} tax={estTax} total={subtotal + estTax} taxPercent={cafeInfo.taxPercent} />
        <p className="text-xs text-muted mt-2">Final tax, discounts and total are confirmed at checkout.</p>
      </div>

      <div className="fixed bottom-0 left-0 right-0 bg-surface border-t border-border p-4">
        <div className="max-w-2xl mx-auto">
          <Button size="lg" fullWidth onClick={() => navigate("/checkout/guest-or-login")}>
            Continue to Checkout · {formatCurrency(subtotal + estTax)}
          </Button>
        </div>
      </div>
    </div>
  );
}
