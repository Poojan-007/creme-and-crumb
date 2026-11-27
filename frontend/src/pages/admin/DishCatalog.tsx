import { useEffect, useState } from "react";
import { dishes as allDishes } from "../../mocks/dishes";
import { updateDish } from "../../services/catalogService";
import type { Dish } from "../../types";
import { DataTable, type Column } from "../../design-system/DataTable";
import { SearchField } from "../../design-system/Input";
import { SectionHeading, Select, Textarea, Toggle } from "../../design-system/Form";
import { Drawer } from "../../design-system/Modal";
import { Button } from "../../design-system/Button";
import { Input } from "../../design-system/Input";
import { formatCurrency } from "../../lib/utils";
import { toast } from "../../store/toastStore";

export function DishCatalog() {
  const [dishes, setDishes] = useState<Dish[]>(allDishes);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Dish | null>(null);
  const [draft, setDraft] = useState<Dish | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => setDraft(selected ? { ...selected } : null), [selected]);

  const filtered = dishes.filter((d) => d.name.toLowerCase().includes(query.toLowerCase()) || d.cuisine.toLowerCase().includes(query.toLowerCase()));

  const columns: Column<Dish>[] = [
    { key: "dish", header: "Dish", render: (d) => <span className="flex items-center gap-2"><span className="text-xl">{d.image}</span><span className="font-bold">{d.name}</span></span> },
    { key: "cuisine", header: "Cuisine", render: (d) => d.cuisine },
    { key: "price", header: "Price", align: "right", render: (d) => <span className="tabular">{formatCurrency(d.basePrice)}</span> },
    { key: "nutrition", header: "Nutrition", render: (d) => d.nutrition ? <span className={d.nutrition.source === "verified" ? "text-success font-semibold" : "text-warning font-semibold"}>{d.nutrition.source}</span> : "—" },
    { key: "available", header: "Available", render: (d) => d.available ? <span className="text-success font-bold">Yes</span> : <span className="text-error font-bold">No</span> },
  ];

  async function save() {
    if (!draft) return;
    setSaving(true);
    try {
      const updated = await updateDish(draft.id, draft);
      setDishes((ds) => ds.map((d) => d.id === updated.id ? updated : d));
      toast({ variant: "success", title: "Dish updated", description: "AI recommendation cache invalidated for this dish." });
      setSelected(null);
    } catch (err) {
      toast({ variant: "error", title: "Couldn't save", description: err instanceof Error ? err.message : undefined });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex flex-col gap-5 max-w-6xl">
      <SectionHeading title="Dish Catalog" description="This powers the AI recommendation engine — the customer side stays conversational." />
      <SearchField value={query} onChange={setQuery} placeholder="Search dish or cuisine…" className="sm:w-80" />
      <DataTable columns={columns} rows={filtered} rowKey={(d) => d.id} onRowClick={setSelected} />

      <Drawer open={!!selected} onClose={() => setSelected(null)} title={draft?.name ?? ""} widthClass="max-w-lg">
        {draft && (
          <div className="flex flex-col gap-4">
            <Input label="Name" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
            <Textarea label="Description" value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} rows={3} maxLength={220} />
            <div className="grid grid-cols-2 gap-3">
              <Input label="Base Price (₹)" type="number" min={0} value={draft.basePrice} onChange={(e) => setDraft({ ...draft, basePrice: Number(e.target.value) })} />
              <Select
                label="Cuisine"
                value={draft.cuisine}
                onChange={(e) => setDraft({ ...draft, cuisine: e.target.value as Dish["cuisine"] })}
                options={["Indian", "Italian", "Continental", "Street Food", "Bakery", "Beverages"].map((c) => ({ value: c, label: c }))}
              />
            </div>

            <Toggle checked={draft.available} onChange={(v) => setDraft({ ...draft, available: v, unavailableReason: v ? undefined : draft.unavailableReason })} label="Available on menu" />
            {!draft.available && (
              <Input label="Unavailable reason" value={draft.unavailableReason ?? ""} onChange={(e) => setDraft({ ...draft, unavailableReason: e.target.value })} />
            )}

            <div className="rounded-xl2 border border-border p-3">
              <p className="font-bold text-sm mb-2">Portions</p>
              {draft.portions.map((p) => (
                <div key={p.id} className="flex justify-between text-sm py-1">
                  <span>{p.label}</span>
                  <span className="tabular">{formatCurrency(draft.basePrice + p.priceDelta)}</span>
                </div>
              ))}
            </div>

            <div className="rounded-xl2 border border-border p-3">
              <p className="font-bold text-sm mb-2">Nutrition</p>
              {draft.nutrition && (
                <div className="grid grid-cols-2 gap-3">
                  <Input label="Calories" type="number" value={draft.nutrition.calories} onChange={(e) => setDraft({ ...draft, nutrition: { ...draft.nutrition!, calories: Number(e.target.value) } })} />
                  <Input label="Protein (g)" type="number" value={draft.nutrition.proteinG} onChange={(e) => setDraft({ ...draft, nutrition: { ...draft.nutrition!, proteinG: Number(e.target.value) } })} />
                  <Input label="Carbs (g)" type="number" value={draft.nutrition.carbsG} onChange={(e) => setDraft({ ...draft, nutrition: { ...draft.nutrition!, carbsG: Number(e.target.value) } })} />
                  <Input label="Fat (g)" type="number" value={draft.nutrition.fatG} onChange={(e) => setDraft({ ...draft, nutrition: { ...draft.nutrition!, fatG: Number(e.target.value) } })} />
                  <Select
                    label="Source"
                    value={draft.nutrition.source}
                    onChange={(e) => setDraft({ ...draft, nutrition: { ...draft.nutrition!, source: e.target.value as "estimated" | "verified" } })}
                    options={[{ value: "estimated", label: "Estimated (from ingredients)" }, { value: "verified", label: "Verified" }]}
                  />
                </div>
              )}
            </div>

            <p className="text-xs text-muted">Allergens: {draft.allergens.join(", ") || "None listed"}. Depends on {draft.requiredIngredientIds.length} tracked ingredient(s) — availability is computed live from Inventory.</p>

            <Button loading={saving} onClick={save}>Save Changes</Button>
          </div>
        )}
      </Drawer>
    </div>
  );
}
