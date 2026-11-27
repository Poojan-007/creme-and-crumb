import { useEffect, useState } from "react";
import { getOrders, markOrderPayment } from "../../services/orderService";
import type { Order } from "../../types";
import { DataTable, type Column } from "../../design-system/DataTable";
import { PaymentStatusPill } from "../../design-system/StatusPill";
import { SearchField } from "../../design-system/Input";
import { SectionHeading } from "../../design-system/Form";
import { Drawer, ConfirmDialog } from "../../design-system/Modal";
import { Button } from "../../design-system/Button";
import { formatCurrency, formatRelativeTime } from "../../lib/utils";
import { useAuthStore } from "../../store/authStore";
import { toast } from "../../store/toastStore";

export function PaymentsAndBills() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Order | null>(null);
  const [confirming, setConfirming] = useState(false);
  const staff = useAuthStore((s) => s.staff);

  useEffect(() => { getOrders().then((o) => { setOrders(o); setLoading(false); }); }, []);

  const filtered = orders.filter((o) => o.orderNumber.toLowerCase().includes(query.toLowerCase()));

  async function confirmCash(order: Order) {
    await markOrderPayment(order.id, "PAID", "CASH");
    setOrders((os) => os.map((o) => o.id === order.id ? { ...o, paymentStatus: "PAID" } : o));
    toast({ variant: "success", title: "Cash payment confirmed", description: `Recorded by ${staff?.name ?? "staff"} at ${new Date().toLocaleTimeString()}.` });
    setSelected(null);
  }

  const columns: Column<Order>[] = [
    { key: "order", header: "Order", render: (o) => <span className="font-bold">{o.orderNumber}</span> },
    { key: "amount", header: "Amount", align: "right", render: (o) => <span className="tabular">{formatCurrency(o.total)}</span> },
    { key: "method", header: "Method", render: (o) => o.paymentMethod ?? "—" },
    { key: "status", header: "Status", render: (o) => <PaymentStatusPill status={o.paymentStatus} /> },
    { key: "time", header: "Time", render: (o) => formatRelativeTime(o.createdAt) },
  ];

  return (
    <div className="flex flex-col gap-5 max-w-5xl">
      <SectionHeading title="Payments & Bills" description="Confirm cash payments and review receipts." />
      <SearchField value={query} onChange={setQuery} placeholder="Search order number…" className="sm:w-72" />
      <DataTable columns={columns} rows={filtered} loading={loading} rowKey={(o) => o.id} onRowClick={setSelected} />

      <Drawer open={!!selected} onClose={() => setSelected(null)} title={selected ? `Receipt · ${selected.orderNumber}` : ""}>
        {selected && (
          <div className="flex flex-col gap-4">
            <div className="rounded-xl2 border border-dashed border-border p-4 font-data text-sm">
              <p className="font-bold text-center mb-2">Crème & Crumb</p>
              {selected.items.map((i) => (
                <div key={i.lineId} className="flex justify-between py-0.5">
                  <span>{i.quantity}× {i.dishName}</span>
                  <span className="tabular">{formatCurrency(i.unitPrice * i.quantity)}</span>
                </div>
              ))}
              <div className="border-t border-border mt-2 pt-2 flex justify-between font-bold">
                <span>Total</span><span className="tabular">{formatCurrency(selected.total)}</span>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <PaymentStatusPill status={selected.paymentStatus} />
              <span className="text-sm text-muted">{selected.paymentMethod}</span>
            </div>
            {selected.paymentMethod === "CASH" && selected.paymentStatus !== "PAID" && (
              <Button onClick={() => setConfirming(true)}>Confirm Cash Received</Button>
            )}
            {selected.paymentMethod !== "CASH" && selected.paymentStatus !== "PAID" && (
              <p className="text-xs text-muted">Online payments are confirmed automatically via the gateway webhook — staff cannot mark these paid manually.</p>
            )}
          </div>
        )}
      </Drawer>

      <ConfirmDialog
        open={confirming}
        onClose={() => setConfirming(false)}
        onConfirm={() => selected && confirmCash(selected)}
        title="Confirm cash payment"
        description={`Confirm that ${selected ? formatCurrency(selected.total) : ""} was received in cash for ${selected?.orderNumber}. This will be recorded under your staff account.`}
        confirmLabel="Confirm Payment"
      />
    </div>
  );
}
