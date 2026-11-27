import { useEffect, useState } from "react";
import { getStaffOrders } from "../../services/orderService";
import type { Order, OrderStatus } from "../../types";
import { DataTable, type Column } from "../../design-system/DataTable";
import { OrderStatusPill, PaymentStatusPill } from "../../design-system/StatusPill";
import { SearchField } from "../../design-system/Input";
import { FilterPills } from "../../design-system/Tabs";
import { Drawer } from "../../design-system/Modal";
import { SectionHeading } from "../../design-system/Form";
import { formatCurrency, formatRelativeTime } from "../../lib/utils";

const STATUS_FILTERS: { value: OrderStatus | "ALL"; label: string }[] = [
  { value: "ALL", label: "All" }, { value: "NEW", label: "New" }, { value: "PREPARING", label: "Preparing" },
  { value: "READY", label: "Ready" }, { value: "COMPLETED", label: "Completed" }, { value: "CANCELLED", label: "Cancelled" },
];

export function ReceptionistOrders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<OrderStatus | "ALL">("ALL");
  const [selected, setSelected] = useState<Order | null>(null);

  useEffect(() => { getStaffOrders().then((o) => { setOrders(o); setLoading(false); }); }, []);

  const filtered = orders.filter((o) =>
    (status === "ALL" || o.status === status) &&
    (o.orderNumber.toLowerCase().includes(query.toLowerCase()) || (o.tableLabel ?? "").toLowerCase().includes(query.toLowerCase()) || o.customerName.toLowerCase().includes(query.toLowerCase()))
  );

  const columns: Column<Order>[] = [
    { key: "order", header: "Order", render: (o) => <span className="font-bold">{o.orderNumber}</span> },
    { key: "table", header: "Table", render: (o) => o.tableLabel ?? "—" },
    { key: "time", header: "Time", render: (o) => formatRelativeTime(o.createdAt) },
    { key: "amount", header: "Amount", align: "right", render: (o) => <span className="tabular font-semibold">{formatCurrency(o.total)}</span> },
    { key: "payment", header: "Payment", render: (o) => <PaymentStatusPill status={o.paymentStatus} /> },
    { key: "status", header: "Kitchen Status", render: (o) => <OrderStatusPill status={o.status} /> },
  ];

  return (
    <div className="flex flex-col gap-5 max-w-6xl">
      <SectionHeading title="Orders" description="All orders across tables and channels." />
      <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
        <FilterPills options={STATUS_FILTERS} active={status} onChange={setStatus} />
        <SearchField value={query} onChange={setQuery} placeholder="Search order, table or customer…" className="sm:w-72" />
      </div>
      <DataTable columns={columns} rows={filtered} loading={loading} rowKey={(o) => o.id} onRowClick={setSelected} emptyDescription="No orders match your filters." />

      <Drawer open={!!selected} onClose={() => setSelected(null)} title={selected?.orderNumber ?? ""}>
        {selected && (
          <div className="flex flex-col gap-4">
            <div className="flex gap-2"><OrderStatusPill status={selected.status} /><PaymentStatusPill status={selected.paymentStatus} /></div>
            <div className="text-sm text-muted">{selected.tableLabel ?? "No table"} · {selected.customerName} · {formatRelativeTime(selected.createdAt)}</div>
            <div className="flex flex-col gap-2">
              {selected.items.map((i) => (
                <div key={i.lineId} className="flex justify-between text-sm border-b border-border pb-2">
                  <div>
                    <p className="font-semibold text-espresso">{i.quantity}× {i.dishName}</p>
                    <p className="text-xs text-muted">{i.portionLabel}{i.customizations.map((c) => ` · ${c.optionLabels.join(", ")}`).join("")}</p>
                  </div>
                  <span className="tabular">{formatCurrency(i.unitPrice * i.quantity)}</span>
                </div>
              ))}
            </div>
            <div className="flex justify-between font-bold text-espresso">
              <span>Total</span><span className="tabular">{formatCurrency(selected.total)}</span>
            </div>
            {selected.paymentMethod && <p className="text-xs text-muted">Paid via {selected.paymentMethod}</p>}
          </div>
        )}
      </Drawer>
    </div>
  );
}
