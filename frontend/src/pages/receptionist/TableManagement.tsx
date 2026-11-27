import { useEffect, useState } from "react";
import { getTables, setTableStatus } from "../../services/tableService";
import { getOrderById } from "../../services/orderService";
import type { Order, TableRecord } from "../../types";
import { Card } from "../../design-system/Card";
import { FilterPills } from "../../design-system/Tabs";
import { SectionHeading } from "../../design-system/Form";
import { Drawer } from "../../design-system/Modal";
import { QrPreview } from "../../design-system/QrPreview";
import { SkeletonRow } from "../../design-system/States";
import { cn, formatCurrency } from "../../lib/utils";
import { OrderStatusPill } from "../../design-system/StatusPill";
import { Button } from "../../design-system/Button";
import { toast } from "../../store/toastStore";

const FILTERS = [{ value: "ALL", label: "All" }, { value: "AVAILABLE", label: "Available" }, { value: "OCCUPIED", label: "Occupied" }, { value: "DISABLED", label: "Disabled" }] as const;

export function TableManagement() {
  const [tables, setTables] = useState<TableRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<typeof FILTERS[number]["value"]>("ALL");
  const [selected, setSelected] = useState<TableRecord | null>(null);
  const [activeOrder, setActiveOrder] = useState<Order | null>(null);

  useEffect(() => { getTables().then((t) => { setTables(t); setLoading(false); }); }, []);

  async function openTable(t: TableRecord) {
    setSelected(t);
    setActiveOrder(null);
    if (t.activeOrderId) setActiveOrder((await getOrderById(t.activeOrderId)) ?? null);
  }

  async function freeTable(t: TableRecord) {
    try {
      await setTableStatus(t.id, "AVAILABLE");
      setTables((ts) => ts.map((x) => x.id === t.id ? { ...x, status: "AVAILABLE", activeOrderId: undefined } : x));
      toast({ variant: "success", title: `${t.label} marked available` });
      setSelected(null);
    } catch (err) {
      toast({ variant: "error", title: "Can't free this table", description: err instanceof Error ? err.message : undefined });
    }
  }

  const filtered = tables.filter((t) => filter === "ALL" || t.status === filter);

  return (
    <div className="flex flex-col gap-5 max-w-5xl">
      <SectionHeading title="Tables" description="Live occupancy and QR status across the café." />
      <FilterPills options={FILTERS} active={filter} onChange={setFilter} />

      {loading ? <SkeletonRow cols={4} /> : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {filtered.map((t) => (
            <button key={t.id} onClick={() => openTable(t)} className="text-left">
              <Card className={cn(
                "p-4 flex flex-col gap-2 hover:border-terracotta transition-colors",
                t.status === "OCCUPIED" && "bg-strawberry/10 border-strawberry/40",
                t.status === "DISABLED" && "opacity-50"
              )}>
                <div className="flex justify-between items-start">
                  <span className="font-bold text-espresso">{t.label}</span>
                  <span className="text-xs text-muted">{t.seats} seats</span>
                </div>
                <span className={cn(
                  "text-xs font-bold uppercase tracking-wide",
                  t.status === "AVAILABLE" && "text-success", t.status === "OCCUPIED" && "text-warning", t.status === "DISABLED" && "text-muted"
                )}>{t.status}</span>
                {!t.qrEnabled && <span className="text-[0.6875rem] text-error font-semibold">QR disabled</span>}
              </Card>
            </button>
          ))}
        </div>
      )}

      <Drawer open={!!selected} onClose={() => setSelected(null)} title={selected?.label ?? ""}>
        {selected && (
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-4">
              <QrPreview token={selected.qrToken} size={100} />
              <div>
                <p className="text-sm text-muted">Seats: {selected.seats}</p>
                <p className="text-sm text-muted">QR: {selected.qrEnabled ? "Enabled" : "Disabled"}</p>
              </div>
            </div>
            {activeOrder ? (
              <div className="rounded-xl2 border border-border p-3">
                <div className="flex justify-between items-center mb-2">
                  <span className="font-bold text-espresso">{activeOrder.orderNumber}</span>
                  <OrderStatusPill status={activeOrder.status} />
                </div>
                <p className="text-sm text-muted">{activeOrder.items.length} items · {formatCurrency(activeOrder.total)}</p>
              </div>
            ) : selected.status === "OCCUPIED" ? (
              <p className="text-sm text-muted">Loading order…</p>
            ) : (
              <p className="text-sm text-muted">No active order.</p>
            )}
            {selected.status === "OCCUPIED" && (
              <Button variant="secondary" disabled={!!selected.activeOrderId} onClick={() => freeTable(selected)}>
                {selected.activeOrderId ? "Can't free — order still active" : "Mark Available"}
              </Button>
            )}
          </div>
        )}
      </Drawer>
    </div>
  );
}
