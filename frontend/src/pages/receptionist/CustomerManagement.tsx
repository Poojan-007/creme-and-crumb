import { useEffect, useState } from "react";
import { customers } from "../../mocks/customers";
import { getOrders } from "../../services/orderService";
import type { Customer, Order } from "../../types";
import { DataTable, type Column } from "../../design-system/DataTable";
import { SearchField } from "../../design-system/Input";
import { SectionHeading } from "../../design-system/Form";
import { Drawer } from "../../design-system/Modal";
import { StatusPill } from "../../design-system/StatusPill";
import { formatCurrency, formatRelativeTime } from "../../lib/utils";

const segmentTone = { New: "info", Regular: "neutral", VIP: "success", "At Risk": "warning" } as const;

export function CustomerManagement() {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Customer | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);

  useEffect(() => { if (selected) getOrders({ customerId: selected.id }).then(setOrders); }, [selected]);

  const filtered = customers.filter((c) => c.name.toLowerCase().includes(query.toLowerCase()) || c.email?.toLowerCase().includes(query.toLowerCase()));

  const columns: Column<Customer>[] = [
    { key: "name", header: "Name", render: (c) => <span className="font-bold">{c.name}</span> },
    { key: "contact", header: "Contact", render: (c) => <span className="text-muted">{c.phone ?? c.email}</span> },
    { key: "orders", header: "Orders", align: "center", render: (c) => c.totalOrders },
    { key: "spend", header: "Total Spend", align: "right", render: (c) => <span className="tabular">{formatCurrency(c.totalSpend)}</span> },
    { key: "points", header: "Points", align: "right", render: (c) => <span className="tabular">{c.rewardPoints}</span> },
    { key: "segment", header: "Segment", render: (c) => c.segment ? <StatusPill label={c.segment} tone={segmentTone[c.segment]} /> : "—" },
  ];

  return (
    <div className="flex flex-col gap-5 max-w-5xl">
      <SectionHeading title="Customers" description="Guest profiles, order history and loyalty status." />
      <SearchField value={query} onChange={setQuery} placeholder="Search name or email…" className="sm:w-72" />
      <DataTable columns={columns} rows={filtered} rowKey={(c) => c.id} onRowClick={setSelected} />

      <Drawer open={!!selected} onClose={() => setSelected(null)} title={selected?.name ?? ""}>
        {selected && (
          <div className="flex flex-col gap-5">
            <div className="flex flex-col gap-1 text-sm">
              <span className="text-muted">Contact</span>
              <span className="font-semibold text-espresso">{selected.email} · {selected.phone}</span>
              <span className="text-muted mt-1">Member since {new Date(selected.joinedAt).toLocaleDateString("en-IN", { month: "short", year: "numeric" })}</span>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div><p className="text-xs text-muted">Orders</p><p className="font-bold text-lg">{selected.totalOrders}</p></div>
              <div><p className="text-xs text-muted">Spend</p><p className="font-bold text-lg tabular">{formatCurrency(selected.totalSpend)}</p></div>
              <div><p className="text-xs text-muted">Points</p><p className="font-bold text-lg tabular">{selected.rewardPoints}</p></div>
            </div>
            <div>
              <p className="font-bold text-espresso mb-2">Recent Orders</p>
              <div className="flex flex-col gap-2">
                {orders.length === 0 && <p className="text-sm text-muted">No orders yet.</p>}
                {orders.map((o) => (
                  <div key={o.id} className="flex justify-between text-sm border-b border-border pb-2">
                    <span>{o.orderNumber} · {formatRelativeTime(o.createdAt)}</span>
                    <span className="tabular font-semibold">{formatCurrency(o.total)}</span>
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
