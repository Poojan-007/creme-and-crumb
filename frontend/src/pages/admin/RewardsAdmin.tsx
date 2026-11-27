import { useEffect, useState } from "react";
import { getAvailableRewards, getRedemptionHistory, getRewardRules } from "../../services/rewardsService";
import type { RewardRedemption, RewardRule } from "../../types";
import { Card } from "../../design-system/Card";
import { SectionHeading, Toggle } from "../../design-system/Form";
import { DataTable, type Column } from "../../design-system/DataTable";
import { SkeletonRow } from "../../design-system/States";
import { formatRelativeTime } from "../../lib/utils";
import { toast } from "../../store/toastStore";

export function RewardsAdmin() {
  const [rules, setRules] = useState<RewardRule[]>([]);
  const [rewards, setRewards] = useState<{ id: string; label: string; pointsRequired: number }[]>([]);
  const [history, setHistory] = useState<RewardRedemption[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([getRewardRules(), getAvailableRewards(), getRedemptionHistory()]).then(([r, rw, h]) => {
      setRules(r); setRewards(rw); setHistory(h); setLoading(false);
    });
  }, []);

  function toggleRule(id: string) {
    setRules((rs) => rs.map((r) => r.id === id ? { ...r, active: !r.active } : r));
    toast({ variant: "success", title: "Reward rule updated" });
  }

  const columns: Column<RewardRedemption>[] = [
    { key: "customer", header: "Customer", render: (r) => r.customerName },
    { key: "reward", header: "Reward", render: (r) => r.rewardLabel },
    { key: "points", header: "Points", align: "right", render: (r) => <span className="tabular">{r.points}</span> },
    { key: "when", header: "Redeemed", render: (r) => formatRelativeTime(r.redeemedAt) },
  ];

  return (
    <div className="flex flex-col gap-6 max-w-5xl">
      <SectionHeading title="Rewards Administration" description="Loyalty earning rules and auditable redemption history." />

      {loading ? <SkeletonRow cols={3} /> : (
        <div className="grid sm:grid-cols-2 gap-4">
          {rules.map((r) => (
            <Card key={r.id} className="p-4 flex flex-col gap-3">
              <div className="flex justify-between items-start">
                <div>
                  <p className="font-bold text-espresso">{r.name}</p>
                  <p className="text-xs text-muted">{r.pointsPerCurrency} pts per ₹1 · Min order ₹{r.minOrderValue}</p>
                </div>
                <Toggle checked={r.active} onChange={() => toggleRule(r.id)} label="" />
              </div>
            </Card>
          ))}
        </div>
      )}

      <div>
        <h2 className="font-bold text-espresso mb-3">Eligible Rewards</h2>
        <div className="grid sm:grid-cols-2 gap-3">
          {rewards.map((r) => (
            <Card key={r.id} className="p-4 flex justify-between items-center">
              <span className="font-semibold text-espresso">{r.label}</span>
              <span className="text-sm font-bold text-terracotta-dark">{r.pointsRequired} pts</span>
            </Card>
          ))}
        </div>
      </div>

      <div>
        <h2 className="font-bold text-espresso mb-3">Redemption History</h2>
        <DataTable columns={columns} rows={history} loading={loading} rowKey={(r) => r.id} />
      </div>
    </div>
  );
}
