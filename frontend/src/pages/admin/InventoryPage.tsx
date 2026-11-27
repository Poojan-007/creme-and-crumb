import { useEffect, useState } from "react";
import { getIngredients, getStockMovements, recordStockMovement } from "../../services/inventoryService";
import { dishes } from "../../mocks/dishes";
import type { Ingredient, StockMovement, StockMovementType } from "../../types";
import { DataTable, type Column } from "../../design-system/DataTable";
import { SearchField } from "../../design-system/Input";
import { SectionHeading, Select, Textarea } from "../../design-system/Form";
import { Drawer } from "../../design-system/Modal";
import { Button } from "../../design-system/Button";
import { Input } from "../../design-system/Input";
import { StatusPill } from "../../design-system/StatusPill";
import { formatRelativeTime } from "../../lib/utils";
import { useAuthStore } from "../../store/authStore";
import { toast } from "../../store/toastStore";
import { AlertTriangle } from "lucide-react";

const movementTypes: { value: StockMovementType; label: string; sign: 1 | -1 }[] = [
  { value: "RESTOCK", label: "Restock (+)", sign: 1 },
  { value: "WASTAGE", label: "Wastage / Spoilage (−)", sign: -1 },
  { value: "ADJUSTMENT", label: "Manual Adjustment (+/−)", sign: 1 },
];

export function InventoryPage() {
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Ingredient | null>(null);
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [form, setForm] = useState({ type: "RESTOCK" as StockMovementType, quantity: 0, reason: "" });
  const [error, setError] = useState("");
  const staff = useAuthStore((s) => s.staff);

  useEffect(() => { getIngredients().then((i) => { setIngredients(i); setLoading(false); }); }, []);

  async function open(ing: Ingredient) {
    setSelected(ing);
    setForm({ type: "RESTOCK", quantity: 0, reason: "" });
    setError("");
    setMovements(await getStockMovements(ing.id));
  }

  async function submitMovement() {
    if (!selected) return;
    setError("");
    const signed = form.type === "WASTAGE" ? -Math.abs(form.quantity) : form.quantity;
    if (form.quantity === 0) { setError("Enter a non-zero quantity."); return; }
    if ((form.type === "RESTOCK" || form.type === "WASTAGE") && !form.reason.trim() && form.type === "WASTAGE") {
      setError("Please provide a reason for wastage.");
      return;
    }
    try {
      const updated = await recordStockMovement({ ingredientId: selected.id, type: form.type, quantity: signed, reason: form.reason || undefined, staffName: staff?.name ?? "Admin" });
      setIngredients((is) => is.map((i) => i.id === updated.id ? updated : i));
      setSelected(updated);
      setMovements(await getStockMovements(selected.id));
      setForm({ type: "RESTOCK", quantity: 0, reason: "" });
      toast({ variant: "success", title: "Stock movement recorded" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't record movement.");
    }
  }

  const filtered = ingredients.filter((i) => i.name.toLowerCase().includes(query.toLowerCase()));
  const dependentDishes = selected ? dishes.filter((d) => d.requiredIngredientIds.includes(selected.id)) : [];

  const columns: Column<Ingredient>[] = [
    { key: "name", header: "Ingredient", render: (i) => <span className="font-bold">{i.name}</span> },
    { key: "available", header: "Available", align: "right", render: (i) => <span className="tabular">{i.available} {i.unit}</span> },
    { key: "reserved", header: "Reserved", align: "right", render: (i) => <span className="tabular text-muted">{i.reserved} {i.unit}</span> },
    { key: "threshold", header: "Reorder At", align: "right", render: (i) => <span className="tabular text-muted">{i.reorderThreshold} {i.unit}</span> },
    { key: "supplier", header: "Supplier", render: (i) => i.supplier ?? "—" },
    {
      key: "status", header: "Status", render: (i) => {
        const free = i.available - i.reserved;
        if (free <= 0) return <StatusPill label="Out of Stock" tone="error" />;
        if (free <= i.reorderThreshold) return <StatusPill label="Low Stock" tone="warning" />;
        return <StatusPill label="Healthy" tone="success" />;
      },
    },
  ];

  return (
    <div className="flex flex-col gap-5 max-w-6xl">
      <SectionHeading title="Inventory & Stock Movements" description="Ingredient-level stock that drives dish availability and kitchen warnings." />
      <SearchField value={query} onChange={setQuery} placeholder="Search ingredient…" className="sm:w-72" />
      <DataTable columns={columns} rows={filtered} loading={loading} rowKey={(i) => i.id} onRowClick={open} />

      <Drawer open={!!selected} onClose={() => setSelected(null)} title={selected?.name ?? ""} widthClass="max-w-lg">
        {selected && (
          <div className="flex flex-col gap-5">
            <div className="grid grid-cols-3 gap-3 text-center">
              <div><p className="text-xs text-muted">Available</p><p className="font-bold text-lg tabular">{selected.available}</p></div>
              <div><p className="text-xs text-muted">Reserved</p><p className="font-bold text-lg tabular">{selected.reserved}</p></div>
              <div><p className="text-xs text-muted">Free</p><p className="font-bold text-lg tabular">{(selected.available - selected.reserved).toFixed(1)}</p></div>
            </div>

            {selected.available - selected.reserved <= selected.reorderThreshold && (
              <div className="flex items-center gap-2 bg-warning/10 text-warning text-sm font-semibold rounded-xl2 px-3 py-2">
                <AlertTriangle size={15} /> At or below reorder threshold ({selected.reorderThreshold} {selected.unit})
              </div>
            )}

            <div className="rounded-xl2 border border-border p-3">
              <p className="font-bold text-sm mb-2">Record a stock movement</p>
              <div className="flex flex-col gap-3">
                <Select label="Type" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as StockMovementType })} options={movementTypes.map((m) => ({ value: m.value, label: m.label }))} />
                <Input label={`Quantity (${selected.unit})`} type="number" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })} />
                <Textarea label="Reason (recommended)" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} rows={2} maxLength={140} />
                {error && <p className="text-sm text-error font-semibold">{error}</p>}
                <Button onClick={submitMovement}>Record Movement</Button>
                <p className="text-[0.6875rem] text-muted">Recorded under {staff?.name ?? "your account"} at the time of submission.</p>
              </div>
            </div>

            <div>
              <p className="font-bold text-sm mb-2">Used by {dependentDishes.length} dish(es)</p>
              <div className="flex gap-1.5 flex-wrap">
                {dependentDishes.map((d) => <span key={d.id} className="text-xs bg-cream rounded-pill px-2.5 py-1">{d.image} {d.name}</span>)}
              </div>
            </div>

            <div>
              <p className="font-bold text-sm mb-2">Movement History</p>
              <div className="flex flex-col gap-1.5 max-h-60 overflow-y-auto">
                {movements.map((m) => (
                  <div key={m.id} className="flex justify-between text-xs border-b border-border pb-1.5">
                    <span>{m.type} {m.reason && `· ${m.reason}`}</span>
                    <span className="tabular font-semibold">{m.quantity > 0 ? "+" : ""}{m.quantity} {selected.unit} · {formatRelativeTime(m.timestamp)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}
