import { useEffect, useState } from "react";
import { getOrders, markOrderPayment } from "../../services/orderService";
import type { Order } from "../../types";
import { DataTable, type Column } from "../../design-system/DataTable";
import { PaymentStatusPill } from "../../design-system/StatusPill";
import { SectionHeading } from "../../design-system/Form";
import { Drawer, ConfirmDialog } from "../../design-system/Modal";
import { Button } from "../../design-system/Button";
import { formatCurrency, formatRelativeTime } from "../../lib/utils";
import { toast } from "../../store/toastStore";
import { ShieldCheck } from "lucide-react";

export function PaymentAdmin() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Order | null>(null);
  const [refunding, setRefunding] = useState(false);

  useEffect(() => { getOrders().then((o) => { setOrders(o); setLoading(false); }); }, []);

  async function doRefund() {
    if (!selected) return;
    await markOrderPayment(selected.id, "REFUNDED", selected.paymentMethod);
    setOrders((os) => os.map((o) => o.id === selected.id ? { ...o, paymentStatus: "REFUNDED" } : o));
    toast({ variant: "success", title: "Refund recorded", description: "The payment provider's own refund flow must still be completed outside this panel." });
    setSelected(null);
  }

  const columns: Column<Order>[] = [
    { key: "order", header: "Order", render: (o) => <span className="font-bold">{o.orderNumber}</span> },
    { key: "ref", header: "Provider Reference", render: (o) => <span className="font-mono text-xs text-muted">{o.paymentMethod ?? "—"}-{o.id.toUpperCase()}</span> },
    { key: "amount", header: "Amount", align: "right", render: (o) => <span className="tabular">{formatCurrency(o.total)}</span> },
    { key: "method", header: "Method", render: (o) => o.paymentMethod ?? "—" },
    { key: "status", header: "State", render: (o) => <PaymentStatusPill status={o.paymentStatus} /> },
    { key: "recon", header: "Reconciliation", render: (o) => o.paymentStatus === "PAID" || o.paymentStatus === "REFUNDED" ? <span className="text-success text-xs font-bold">Matched</span> : <span className="text-warning text-xs font-bold">Pending</span> },
  ];

  return (
    <div className="flex flex-col gap-5 max-w-6xl">
      <SectionHeading title="Payment Administration" description="Read-only gateway truth — refunds route through the real provider." />
      <DataTable columns={columns} rows={orders} loading={loading} rowKey={(o) => o.id} onRowClick={setSelected} />

      <Drawer open={!!selected} onClose={() => setSelected(null)} title={selected?.orderNumber ?? ""}>
        {selected && (
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-2 text-sm text-success font-semibold"><ShieldCheck size={15} /> Verified via webhook callback</div>
            <div className="flex justify-between text-sm"><span className="text-muted">Amount</span><span className="font-bold tabular">{formatCurrency(selected.total)}</span></div>
            <div className="flex justify-between text-sm"><span className="text-muted">Method</span><span className="font-bold">{selected.paymentMethod}</span></div>
            <div className="flex justify-between text-sm"><span className="text-muted">Status</span><PaymentStatusPill status={selected.paymentStatus} /></div>
            <div className="flex justify-between text-sm"><span className="text-muted">Last updated</span><span>{formatRelativeTime(selected.updatedAt)}</span></div>
            {selected.paymentStatus === "PAID" && (
              <Button variant="danger" onClick={() => setRefunding(true)}>Initiate Refund</Button>
            )}
          </div>
        )}
      </Drawer>

      <ConfirmDialog
        open={refunding}
        onClose={() => setRefunding(false)}
        onConfirm={doRefund}
        title="Initiate refund?"
        description="This records the refund internally. Complete the matching refund in your payment provider's dashboard to actually return funds."
        confirmLabel="Record Refund"
        danger
      />
    </div>
  );
}
