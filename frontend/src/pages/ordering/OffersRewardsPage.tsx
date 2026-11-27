import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import type { Offer } from "../../types";
import { checkOfferEligibility, getOffers } from "../../services/offerService";
import { useCartStore } from "../../store/cartStore";
import { useAuthStore } from "../../store/authStore";
import { Card } from "../../design-system/Card";
import { Button } from "../../design-system/Button";
import { SkeletonRow } from "../../design-system/States";
import { formatCurrency } from "../../lib/utils";
import { Gift, Percent, Tag } from "lucide-react";
import { toast } from "../../store/toastStore";

export function OffersRewardsPage() {
  const navigate = useNavigate();
  const { items, appliedOffer, setAppliedOffer } = useCartStore();
  const customer = useAuthStore((s) => s.customer);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [loading, setLoading] = useState(true);

  const subtotal = items.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
  const dishIds = items.map((i) => i.dishId);

  useEffect(() => {
    getOffers().then((o) => { setOffers(o); setLoading(false); });
  }, []);

  function apply(offer: Offer) {
    const result = checkOfferEligibility(offer, subtotal, dishIds);
    if (!result.eligible) {
      toast({ variant: "error", title: "Not eligible", description: result.reason });
      return;
    }
    setAppliedOffer({ code: offer.code, label: offer.label, amount: result.discountAmount! });
    toast({ variant: "success", title: `${offer.code} applied`, description: `You saved ${formatCurrency(result.discountAmount!)}.` });
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 flex flex-col gap-6 pb-28">
      <h1 className="font-extrabold text-2xl text-espresso">Offers & Rewards</h1>

      {customer && (
        <Card className="p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-butter flex items-center justify-center"><Gift size={18} /></div>
            <div>
              <p className="font-bold text-espresso">{customer.rewardPoints} points</p>
              <p className="text-xs text-muted">Signed in as {customer.name}</p>
            </div>
          </div>
          <Button size="sm" variant="secondary" onClick={() => navigate("/rewards")}>View Rewards</Button>
        </Card>
      )}

      <div className="flex flex-col gap-3">
        <h2 className="font-bold text-espresso">Available Offers</h2>
        {loading ? <SkeletonRow cols={1} /> : offers.filter((o) => o.status === "ACTIVE").map((offer) => {
          const result = checkOfferEligibility(offer, subtotal, dishIds);
          const isApplied = appliedOffer?.code === offer.code;
          return (
            <Card key={offer.id} className="p-4 flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="h-9 w-9 rounded-full bg-terracotta/10 text-terracotta-dark flex items-center justify-center shrink-0">
                  {offer.discountType === "PERCENT" ? <Percent size={16} /> : <Tag size={16} />}
                </div>
                <div>
                  <p className="font-bold text-espresso text-sm">{offer.label}</p>
                  <p className="text-xs text-muted mt-0.5">{offer.description}</p>
                  <p className="text-xs text-muted mt-0.5">Code: <span className="font-mono font-semibold">{offer.code}</span> · Min order {formatCurrency(offer.minOrderValue)}</p>
                  {!result.eligible && <p className="text-xs font-semibold text-error mt-1">{result.reason}</p>}
                </div>
              </div>
              {isApplied ? (
                <Button size="sm" variant="secondary" onClick={() => setAppliedOffer(undefined)}>Remove</Button>
              ) : (
                <Button size="sm" disabled={!result.eligible} onClick={() => apply(offer)}>Apply</Button>
              )}
            </Card>
          );
        })}
        {!loading && offers.filter((o) => o.status === "ACTIVE").length === 0 && (
          <p className="text-sm text-muted">No active offers right now.</p>
        )}
      </div>

      <div className="fixed bottom-0 left-0 right-0 bg-surface border-t border-border p-4">
        <div className="max-w-2xl mx-auto">
          <Button size="lg" fullWidth onClick={() => navigate("/checkout")}>Continue to Checkout</Button>
        </div>
      </div>
    </div>
  );
}
