import { useEffect, useState } from "react";
import { cancelOrder, getAuditLog, getOrders, type AuditEntry } from "../../services/orderService";
import type { Order } from "../../types";
import { DataTable, type Column } from "../../design-system/DataTable";
import { OrderStatusPill, PaymentStatusPill } from "../../design-system/StatusPill";
import { SearchField } from "../../design-system/Input";
import { SectionHeading } from "../../design-system/Form";
import { Drawer, ConfirmDialog } from "../../design-system/Modal";
import { Button } from "../../design-system/Button";
import { formatCurrency, formatRelativeTime } from "../../lib/utils";
import { useAuthStore } from "../../store/authStore";
import { toast } from "../../store/toastStore";

export function AdminOrders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Order | null>(null);
  const [audit, setAudit] = useState<AuditEntry[]>([]);
  const [cancelling, setCancelling] = useState(false);
  const staff = useAuthStore((s) => s.staff);

  useEffect(() => { getOrders().then((o) => { setOrders(o); setLoading(false); }); }, []);

  async function open(order: Order) {
    setSelected(order);
    setAudit(await getAuditLog(order.id));
  }

  async function doCancel() {
    if (!selected) return;
    try {
      await cancelOrder(selected.id, staff?.name ?? "Admin", "Cancelled from admin panel");
      setOrders((os) => os.map((o) => o.id === selected.id ? { ...o, status: "CANCELLED" } : o));
      toast({ variant: "success", title: "Order cancelled" });
      setSelected(null);
    } catch (err) {
      toast({ variant: "error", title: "Couldn't cancel", description: err instanceof Error ? err.message : undefined });
    }
  }

  const filtered = orders.filter((o) => o.orderNumber.toLowerCase().includes(query.toLowerCase()) || o.customerName.toLowerCase().includes(query.toLowerCase()));

  const columns: Column<Order>[] = [
    { key: "order", header: "Order", render: (o) => <span className="font-bold">{o.orderNumber}</span> },
    { key: "customer", header: "Customer", render: (o) => <>{o.customerName}{o.tableLabel && <span className="text-muted"> · {o.tableLabel}</span>}</> },
    { key: "amount", header: "Amount", align: "right", render: (o) => <span className="tabular">{formatCurrency(o.total)}</span> },
    { key: "payment", header: "Payment", render: (o) => <PaymentStatusPill status={o.paymentStatus} /> },
    { key: "status", header: "Status", render: (o) => <OrderStatusPill status={o.status} /> },
    { key: "time", header: "Time", render: (o) => formatRelativeTime(o.createdAt) },
  ];

  return (
    <div className="flex flex-col gap-5 max-w-6xl">
      <SectionHeading title="Order Management" description="Full visibility with an auditable history for every change." />
      <SearchField value={query} onChange={setQuery} placeholder="Search order or customer…" className="sm:w-80" />
      <DataTable columns={columns} rows={filtered} loading={loading} rowKey={(o) => o.id} onRowClick={open} />

      <Drawer open={!!selected} onClose={() => setSelected(null)} title={selected?.orderNumber ?? ""} widthClass="max-w-lg">
        {selected && (
          <div className="flex flex-col gap-5">
            <div className="flex gap-2"><OrderStatusPill status={selected.status} /><PaymentStatusPill status={selected.paymentStatus} /></div>
            <div className="flex flex-col gap-2">
              {selected.items.map((i) => (
                <div key={i.lineId} className="flex justify-between text-sm border-b border-border pb-2">
                  <div>
                    <p className="font-semibold">{i.quantity}× {i.dishName}</p>
                    <p className="text-xs text-muted">{i.portionLabel}{i.customizations.map((c) => ` · ${c.optionLabels.join(", ")}`).join("")}</p>
                  </div>
                  <span className="tabular">{formatCurrency(i.unitPrice * i.quantity)}</span>
                </div>
              ))}
            </div>
            <div className="flex justify-between font-bold"><span>Total</span><span className="tabular">{formatCurrency(selected.total)}</span></div>

            <div>
              <p className="font-bold text-sm mb-2">Audit Trail</p>
              {audit.length === 0 ? <p className="text-xs text-muted">No changes recorded yet.</p> : (
                <div className="flex flex-col gap-1.5">
                  {audit.map((a) => (
                    <div key={a.id} className="text-xs text-muted">{formatRelativeTime(a.timestamp)} — {a.action} <span className="font-semibold">({a.staffName})</span></div>
                  ))}
                </div>
              )}
            </div>

            {!["COMPLETED", "CANCELLED"].includes(selected.status) && (
              <Button variant="danger" onClick={() => setCancelling(true)}>Cancel Order</Button>
            )}
          </div>
        )}
      </Drawer>

      <ConfirmDialog
        open={cancelling}
        onClose={() => setCancelling(false)}
        onConfirm={doCancel}
        title="Cancel this order?"
        description="This will cancel the order and, if already paid, mark it for refund. This action is recorded in the audit trail."
        confirmLabel="Cancel Order"
        danger
      />
    </div>
  );
}
