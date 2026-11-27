import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import type { Dish } from "../../types";
import { computeNutrition, computeUnitPrice, getDish, validateCustomization } from "../../services/catalogService";
import { Button } from "../../design-system/Button";
import { Skeleton, ErrorState } from "../../design-system/States";
import { formatCurrency } from "../../lib/utils";
import { useCartStore } from "../../store/cartStore";
import { toast } from "../../store/toastStore";
import { ArrowLeft, RotateCcw } from "lucide-react";
import { NutritionPanel } from "../../design-system/NutritionBadge";
import { cn } from "../../lib/utils";

export function CustomizationPage() {
  const { dishId } = useParams();
  const navigate = useNavigate();
  const [dish, setDish] = useState<Dish | undefined>();
  const [loading, setLoading] = useState(true);
  const [portionId, setPortionId] = useState<string>("");
  const [selections, setSelections] = useState<Record<string, string[]>>({});
  const [notes, setNotes] = useState("");
  const [attempted, setAttempted] = useState(false);
  const [adding, setAdding] = useState(false);
  const addItem = useCartStore((s) => s.addItem);

  useEffect(() => {
    (async () => {
      if (!dishId) return;
      setLoading(true);
      const d = await getDish(dishId);
      setDish(d);
      if (d) {
        setPortionId(d.portions.find((p) => p.isDefault)?.id ?? d.portions[0]?.id ?? "");
        setSelections({});
      }
      setLoading(false);
    })();
  }, [dishId]);

  const allSelectedIds = useMemo(() => Object.values(selections).flat(), [selections]);
  const unitPrice = dish ? computeUnitPrice(dish, portionId, allSelectedIds) : 0;
  const liveNutrition = dish ? computeNutrition(dish, allSelectedIds) : undefined;

  const missingRequired = useMemo(() => {
    if (!dish) return [];
    return dish.customizations.filter((g) => g.required && !(selections[g.id]?.length));
  }, [dish, selections]);

  function toggleOption(groupId: string, optionId: string, multiSelect: boolean) {
    setSelections((prev) => {
      const current = prev[groupId] ?? [];
      if (multiSelect) {
        const next = current.includes(optionId) ? current.filter((id) => id !== optionId) : [...current, optionId];
        return { ...prev, [groupId]: next };
      }
      return { ...prev, [groupId]: current.includes(optionId) ? [] : [optionId] };
    });
  }

  function reset() {
    if (!dish) return;
    setPortionId(dish.portions.find((p) => p.isDefault)?.id ?? dish.portions[0]?.id ?? "");
    setSelections({});
    setNotes("");
    setAttempted(false);
  }

  async function handleAdd() {
    if (!dish) return;
    setAttempted(true);
    if (missingRequired.length) {
      toast({ variant: "error", title: "A few choices are missing", description: `Please select ${missingRequired.map((g) => g.name).join(", ")}.` });
      return;
    }
    setAdding(true);
    // The locally computed price is just for instant on-screen feedback —
    // the backend recomputes it from the real catalog before anything is
    // actually added, so a stale page or a tampered request can't under-charge.
    let verifiedPrice: number;
    try {
      const result = await validateCustomization(dish.id, portionId, allSelectedIds);
      verifiedPrice = result.unitPrice;
    } catch (err) {
      toast({ variant: "error", title: "Couldn't add this item", description: err instanceof Error ? err.message : "Please try again." });
      setAdding(false);
      return;
    }
    const portion = dish.portions.find((p) => p.id === portionId);
    const customizations = dish.customizations
      .filter((g) => selections[g.id]?.length)
      .map((g) => ({
        groupId: g.id,
        groupName: g.name,
        optionIds: selections[g.id],
        optionLabels: g.options.filter((o) => selections[g.id].includes(o.id)).map((o) => o.label),
        priceDelta: g.options.filter((o) => selections[g.id].includes(o.id)).reduce((s, o) => s + o.price, 0),
      }));
    addItem({
      lineId: `${dish.id}-${Date.now()}`,
      dishId: dish.id,
      dishName: dish.name,
      image: dish.image,
      portionId,
      portionLabel: portion?.label ?? "",
      quantity: 1,
      unitPrice: verifiedPrice,
      customizations,
      notes: notes.trim() || undefined,
    });
    toast({ variant: "success", title: `${dish.name} added to your order` });
    navigate("/cart");
  }

  if (loading) return <div className="max-w-2xl mx-auto px-4 py-8"><Skeleton className="h-96 w-full" /></div>;
  if (!dish) return <ErrorState title="Dish not found" />;

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 flex flex-col gap-6 pb-28">
      <button onClick={() => navigate(-1)} className="flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-espresso w-fit">
        <ArrowLeft size={16} /> Back
      </button>

      <div className="flex items-center gap-4">
        <div className="h-20 w-20 rounded-xl2 bg-cream flex items-center justify-center text-4xl shrink-0">{dish.image}</div>
        <div>
          <h1 className="font-extrabold text-xl text-espresso">{dish.name}</h1>
          <p className="text-sm text-muted">Customize to your taste</p>
        </div>
      </div>

      {dish.portions.length > 1 && (
        <Group title="Portion" required>
          <OptionGrid>
            {dish.portions.map((p) => (
              <OptionPill
                key={p.id}
                label={p.label}
                sublabel={formatCurrency(dish.basePrice + p.priceDelta)}
                selected={portionId === p.id}
                onClick={() => setPortionId(p.id)}
              />
            ))}
          </OptionGrid>
        </Group>
      )}

      {dish.customizations.map((group) => (
        <Group key={group.id} title={group.name} required={group.required} error={attempted && group.required && !selections[group.id]?.length}>
          <OptionGrid>
            {group.options.map((opt) => (
              <OptionPill
                key={opt.id}
                label={opt.label}
                sublabel={opt.price > 0 ? `+${formatCurrency(opt.price)}` : undefined}
                selected={!!selections[group.id]?.includes(opt.id)}
                disabled={!opt.available}
                disabledReason={opt.unavailableReason}
                onClick={() => toggleOption(group.id, opt.id, group.multiSelect)}
              />
            ))}
          </OptionGrid>
        </Group>
      ))}

      <div className="flex flex-col gap-1.5">
        <label className="text-sm font-semibold text-espresso">Special instructions (optional)</label>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          maxLength={140}
          rows={2}
          placeholder="e.g. no onions"
          className="rounded-card border border-border bg-surface px-4 py-2.5 text-sm resize-none focus:outline-none focus:border-terracotta"
        />
      </div>

      {liveNutrition && <NutritionPanel nutrition={liveNutrition} />}

      <button onClick={reset} className="flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-espresso w-fit">
        <RotateCcw size={14} /> Reset selections
      </button>

      <div className="fixed bottom-0 left-0 right-0 bg-surface border-t border-border p-4 flex items-center gap-4">
        <div className="flex-1">
          <p className="text-xs text-muted">Item total</p>
          <p className="font-extrabold text-xl text-espresso tabular">{formatCurrency(unitPrice)}</p>
        </div>
        <Button size="lg" onClick={handleAdd} loading={adding}>Add to Order</Button>
      </div>
    </div>
  );
}

function Group({ title, required, error, children }: { title: string; required?: boolean; error?: boolean; children: React.ReactNode }) {
  return (
    <div>
      <div className="flex items-center gap-2 mb-2.5">
        <h3 className="font-bold text-espresso">{title}</h3>
        {required && <span className="text-[0.6875rem] font-bold text-terracotta-dark bg-terracotta/10 rounded-pill px-2 py-0.5">Required</span>}
      </div>
      {children}
      {error && <p className="text-xs font-semibold text-error mt-1.5">Please make a selection.</p>}
    </div>
  );
}

function OptionGrid({ children }: { children: React.ReactNode }) {
  return <div className="flex gap-2 flex-wrap">{children}</div>;
}

function OptionPill({
  label, sublabel, selected, disabled, disabledReason, onClick,
}: { label: string; sublabel?: string; selected?: boolean; disabled?: boolean; disabledReason?: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={disabled ? disabledReason : undefined}
      className={cn(
        "rounded-xl2 border px-4 py-2.5 text-left transition-colors min-w-[110px]",
        disabled ? "border-border bg-cream/60 opacity-50 cursor-not-allowed" :
        selected ? "border-terracotta bg-terracotta/10" : "border-border bg-surface hover:border-terracotta"
      )}
    >
      <div className="text-sm font-bold text-espresso">{label}</div>
      {sublabel && <div className="text-xs text-muted">{sublabel}</div>}
      {disabled && disabledReason && <div className="text-[0.6875rem] text-error mt-0.5">{disabledReason}</div>}
    </button>
  );
}
