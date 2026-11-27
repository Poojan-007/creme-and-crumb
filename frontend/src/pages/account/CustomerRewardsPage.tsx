import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuthStore } from "../../store/authStore";
import { getAvailableRewards, getRedemptionHistory, redeemReward } from "../../services/rewardsService";
import type { RewardRedemption } from "../../types";
import { Card } from "../../design-system/Card";
import { Button } from "../../design-system/Button";
import { EmptyState, SkeletonRow } from "../../design-system/States";
import { Gift } from "lucide-react";
import { toast } from "../../store/toastStore";
import { formatRelativeTime } from "../../lib/utils";

export function CustomerRewardsPage() {
  const customer = useAuthStore((s) => s.customer);
  const setCustomer = useAuthStore((s) => s.setCustomer);
  const [rewards, setRewards] = useState<{ id: string; label: string; pointsRequired: number }[]>([]);
  const [history, setHistory] = useState<RewardRedemption[]>([]);
  const [loading, setLoading] = useState(true);
  const [redeemingId, setRedeemingId] = useState<string | null>(null);

  useEffect(() => {
    if (!customer) { setLoading(false); return; }
    Promise.all([getAvailableRewards(), getRedemptionHistory(customer.id)]).then(([r, h]) => {
      setRewards(r); setHistory(h); setLoading(false);
    });
  }, [customer]);

  if (!customer) {
    return (
      <EmptyState
        title="Sign in to see your rewards"
        description="Earn points on every order and redeem them for free treats."
        action={<Link to="/login"><Button>Sign In</Button></Link>}
      />
    );
  }

  async function redeem(id: string, points: number, label: string) {
    if (!customer || customer.rewardPoints < points) return;
    setRedeemingId(id);
    try {
      const { redemption, newBalance } = await redeemReward(customer.id, id);
      setCustomer({ ...customer, rewardPoints: newBalance });
      setHistory((h) => [redemption, ...h]);
      toast({ variant: "success", title: `Redeemed: ${label}` });
    } catch (err) {
      toast({ variant: "error", title: "Couldn't redeem", description: err instanceof Error ? err.message : undefined });
    } finally {
      setRedeemingId(null);
    }
  }

  return (
    <div className="max-w-xl mx-auto px-4 py-6 flex flex-col gap-6">
      <h1 className="font-extrabold text-2xl text-espresso">Rewards</h1>

      <Card className="p-6 bg-gradient-to-br from-butter/40 to-strawberry/20 flex items-center gap-4">
        <div className="h-14 w-14 rounded-full bg-surface flex items-center justify-center text-2xl"><Gift size={26} className="text-terracotta" /></div>
        <div>
          <p className="text-3xl font-extrabold text-espresso tabular">{customer.rewardPoints}</p>
          <p className="text-sm text-muted">points available</p>
        </div>
      </Card>

      <div>
        <h2 className="font-bold text-espresso mb-3">Redeem</h2>
        {loading ? <SkeletonRow cols={1} /> : (
          <div className="flex flex-col gap-3">
            {rewards.map((r) => {
              const eligible = customer.rewardPoints >= r.pointsRequired;
              return (
                <Card key={r.id} className="p-4 flex items-center justify-between">
                  <div>
                    <p className="font-bold text-espresso">{r.label}</p>
                    <p className="text-xs text-muted">{r.pointsRequired} points</p>
                  </div>
                  <Button size="sm" disabled={!eligible} loading={redeemingId === r.id} onClick={() => redeem(r.id, r.pointsRequired, r.label)}>
                    Redeem
                  </Button>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      <div>
        <h2 className="font-bold text-espresso mb-3">History</h2>
        {history.length === 0 ? (
          <p className="text-sm text-muted">No redemptions yet.</p>
        ) : (
          <div className="flex flex-col gap-2">
            {history.map((h) => (
              <div key={h.id} className="flex justify-between text-sm py-2 border-b border-border last:border-0">
                <span className="text-espresso">{h.rewardLabel}</span>
                <span className="text-muted">{h.points} pts · {formatRelativeTime(h.redeemedAt)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
