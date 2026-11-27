import { useEffect, useState } from "react";
import { getSettings, updateSettings, type CafeSettings } from "../../services/settingsService";
import { Card } from "../../design-system/Card";
import { SectionHeading, Toggle, UnsavedChangesBar } from "../../design-system/Form";
import { Input } from "../../design-system/Input";
import { Skeleton } from "../../design-system/States";
import { toast } from "../../store/toastStore";
import { ConfirmDialog } from "../../design-system/Modal";
import { Lock } from "lucide-react";

export function SettingsPage() {
  const [saved, setSaved] = useState<CafeSettings | null>(null);
  const [draft, setDraft] = useState<CafeSettings | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmingBudgetChange, setConfirmingBudgetChange] = useState(false);

  useEffect(() => { getSettings().then((s) => { setSaved(s); setDraft(s); }); }, []);

  const dirty = saved && draft && JSON.stringify(saved) !== JSON.stringify(draft);

  async function save() {
    if (!draft || !saved) return;
    if (draft.minEligibleBudget !== saved.minEligibleBudget) { setConfirmingBudgetChange(true); return; }
    await doSave();
  }

  async function doSave() {
    if (!draft) return;
    setSaving(true);
    try {
      const updated = await updateSettings(draft);
      setSaved(updated); setDraft(updated);
      toast({ variant: "success", title: "Settings saved" });
    } catch (err) {
      toast({ variant: "error", title: "Couldn't save", description: err instanceof Error ? err.message : undefined });
    } finally {
      setSaving(false);
      setConfirmingBudgetChange(false);
    }
  }

  if (!draft || !saved) return <div className="max-w-3xl"><Skeleton className="h-96 w-full" /></div>;

  return (
    <div className="flex flex-col gap-6 max-w-3xl pb-24">
      <SectionHeading title="Settings & Configuration" description="Changes here affect live ordering behavior." />

      <Card className="p-5 flex flex-col gap-4">
        <h3 className="font-bold text-espresso">Café Details</h3>
        <Input label="Café name" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
        <Input label="Address" value={draft.address} onChange={(e) => setDraft({ ...draft, address: e.target.value })} />
        <div className="grid grid-cols-2 gap-3">
          <Input label="Hours" value={draft.hours} onChange={(e) => setDraft({ ...draft, hours: e.target.value })} />
          <Input label="Phone" value={draft.phone} onChange={(e) => setDraft({ ...draft, phone: e.target.value })} />
        </div>
      </Card>

      <Card className="p-5 flex flex-col gap-4">
        <h3 className="font-bold text-espresso">Currency & Tax</h3>
        <div className="grid grid-cols-2 gap-3">
          <Input label="Currency" value={draft.currency} onChange={(e) => setDraft({ ...draft, currency: e.target.value })} />
          <Input label="Tax (%)" type="number" value={draft.taxPercent} onChange={(e) => setDraft({ ...draft, taxPercent: Number(e.target.value) })} hint="Applied at checkout, 0–28%." />
        </div>
      </Card>

      <Card className="p-5 flex flex-col gap-4">
        <h3 className="font-bold text-espresso">Ordering Policy</h3>
        <Input
          label="Minimum eligible order budget (₹)" type="number" value={draft.minEligibleBudget}
          onChange={(e) => setDraft({ ...draft, minEligibleBudget: Number(e.target.value) })}
          hint="The lowest budget the AI will search against — not a per-dish price floor."
        />
        <Toggle checked={draft.allowGuestCheckout} onChange={(v) => setDraft({ ...draft, allowGuestCheckout: v })} label="Allow guest checkout (no account required)" />
        <Toggle checked={draft.allowCashPayment} onChange={(v) => setDraft({ ...draft, allowCashPayment: v })} label="Allow cash payment at counter" />
        <Toggle checked={draft.requireTableVerification} onChange={(v) => setDraft({ ...draft, requireTableVerification: v })} label="Require verified table token for QR ordering" />
      </Card>

      <Card className="p-5 flex flex-col gap-4">
        <h3 className="font-bold text-espresso">AI Behavior</h3>
        <Input label="Max recommendations per message" type="number" min={1} max={8} value={draft.aiMaxRecommendations} onChange={(e) => setDraft({ ...draft, aiMaxRecommendations: Number(e.target.value) })} />
        <Toggle checked={draft.aiAutoSuggestAlternatives} onChange={(v) => setDraft({ ...draft, aiAutoSuggestAlternatives: v })} label="Automatically suggest alternatives for unavailable dishes" />
      </Card>

      <Card className="p-5 flex flex-col gap-4">
        <h3 className="font-bold text-espresso">Notifications</h3>
        <Toggle checked={draft.orderNotificationsEnabled} onChange={(v) => setDraft({ ...draft, orderNotificationsEnabled: v })} label="Send order status notifications" />
      </Card>

      <Card className="p-5 flex items-center gap-2 text-sm text-muted">
        <Lock size={14} /> Payment gateway keys and other secrets are managed server-side and never exposed here.
      </Card>

      {dirty && <UnsavedChangesBar onDiscard={() => setDraft(saved)} onSave={save} saving={saving} />}

      <ConfirmDialog
        open={confirmingBudgetChange}
        onClose={() => setConfirmingBudgetChange(false)}
        onConfirm={doSave}
        title="Change minimum eligible budget?"
        description={`This changes the lowest budget the AI will search against, from ₹${saved.minEligibleBudget} to ₹${draft.minEligibleBudget}. It affects every ordering conversation immediately.`}
        confirmLabel="Save Change"
      />
    </div>
  );
}
