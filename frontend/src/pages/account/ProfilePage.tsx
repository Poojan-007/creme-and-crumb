import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuthStore } from "../../store/authStore";
import { Input } from "../../design-system/Input";
import { Button } from "../../design-system/Button";
import { Card } from "../../design-system/Card";
import { DietaryBadge } from "../../design-system/NutritionBadge";
import { EmptyState } from "../../design-system/States";
import { toast } from "../../store/toastStore";
import { simulateLatency } from "../../lib/utils";
import { ShieldCheck } from "lucide-react";
import type { DietaryLabel } from "../../types";

const ALL_DIETARY: DietaryLabel[] = ["Vegetarian", "Vegan", "Egg", "Contains Nuts", "Gluten-Free"];

export function ProfilePage() {
  const customer = useAuthStore((s) => s.customer);
  const setCustomer = useAuthStore((s) => s.setCustomer);
  const logout = useAuthStore((s) => s.logout);
  const navigate = useNavigate();
  const [name, setName] = useState(customer?.name ?? "");
  const [email, setEmail] = useState(customer?.email ?? "");
  const [prefs, setPrefs] = useState<DietaryLabel[]>(customer?.dietaryPreferences ?? []);
  const [saving, setSaving] = useState(false);

  if (!customer) {
    return (
      <EmptyState
        title="Sign in to view your profile"
        description="Your details, order history and rewards all live here once signed in."
        action={<Link to="/login"><Button>Sign In</Button></Link>}
      />
    );
  }

  function togglePref(p: DietaryLabel) {
    setPrefs((prev) => prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p]);
  }

  async function save() {
    if (!customer) return;
    setSaving(true);
    await simulateLatency(null, { ms: 500 });
    setCustomer({ ...customer, name, email, dietaryPreferences: prefs });
    setSaving(false);
    toast({ variant: "success", title: "Profile updated" });
  }

  return (
    <div className="max-w-xl mx-auto px-4 py-8 flex flex-col gap-6">
      <h1 className="font-extrabold text-2xl text-espresso">Your Profile</h1>

      <Card className="p-5 flex flex-col gap-4">
        <Input label="Full name" value={name} onChange={(e) => setName(e.target.value)} />
        <Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <div className="flex items-center gap-2 text-sm text-success font-semibold">
          <ShieldCheck size={15} /> Email verified
        </div>
      </Card>

      <Card className="p-5">
        <p className="font-bold text-espresso mb-3">Dietary Preferences</p>
        <div className="flex gap-2 flex-wrap">
          {ALL_DIETARY.map((p) => (
            <button key={p} onClick={() => togglePref(p)} className={prefs.includes(p) ? "" : "opacity-40"}>
              <DietaryBadge label={p} />
            </button>
          ))}
        </div>
      </Card>

      <Card className="p-5 flex items-center justify-between">
        <div>
          <p className="font-bold text-espresso">{customer.totalOrders} orders · {customer.rewardPoints} points</p>
          <p className="text-xs text-muted">Member since {new Date(customer.joinedAt).toLocaleDateString("en-IN", { month: "long", year: "numeric" })}</p>
        </div>
      </Card>

      <div className="flex gap-3">
        <Button fullWidth loading={saving} onClick={save}>Save Changes</Button>
        <Button variant="secondary" onClick={() => { logout(); navigate("/"); }}>Sign Out</Button>
      </div>
    </div>
  );
}
