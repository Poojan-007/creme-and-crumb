import { useEffect, useState } from "react";
import { createOrUpdateOffer, getOffers } from "../../services/offerService";
import type { Offer } from "../../types";
import { DataTable, type Column } from "../../design-system/DataTable";
import { StatusPill } from "../../design-system/StatusPill";
import { SectionHeading, Select } from "../../design-system/Form";
import { Modal } from "../../design-system/Modal";
import { Input } from "../../design-system/Input";
import { Button } from "../../design-system/Button";
import { formatCurrency } from "../../lib/utils";
import { toast } from "../../store/toastStore";
import { Plus } from "lucide-react";

const statusTone = { DRAFT: "neutral", SCHEDULED: "info", ACTIVE: "success", EXPIRED: "neutral" } as const;

const emptyForm = {
  id: undefined as string | undefined,
  code: "", label: "", description: "",
  discountType: "PERCENT" as "PERCENT" | "FLAT", discountValue: 10,
  minOrderValue: 100, validFrom: new Date().toISOString().slice(0, 10), validTo: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
  usageLimit: undefined as number | undefined,
};

export function OffersPromotions() {
  const [offers, setOffers] = useState<Offer[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");

  useEffect(() => { getOffers().then((o) => { setOffers(o); setLoading(false); }); }, []);

  function openNew() { setForm(emptyForm); setError(""); setOpen(true); }
  function openEdit(o: Offer) {
    setForm({
      id: o.id, code: o.code, label: o.label, description: o.description, discountType: o.discountType,
      discountValue: o.discountValue, minOrderValue: o.minOrderValue,
      validFrom: o.validFrom.slice(0, 10), validTo: o.validTo.slice(0, 10), usageLimit: o.usageLimit,
    });
    setError(""); setOpen(true);
  }

  async function save() {
    setError("");
    try {
      const saved = await createOrUpdateOffer({
        code: form.code.toUpperCase(), label: form.label, description: form.description,
        discountType: form.discountType, discountValue: form.discountValue, minOrderValue: form.minOrderValue,
        validFrom: new Date(form.validFrom).toISOString(), validTo: new Date(form.validTo).toISOString(),
        usageLimit: form.usageLimit, id: form.id,
      });
      setOffers((os) => form.id ? os.map((o) => o.id === saved.id ? saved : o) : [...os, saved]);
      toast({ variant: "success", title: form.id ? "Offer updated" : "Offer created" });
      setOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save offer.");
    }
  }

  const columns: Column<Offer>[] = [
    { key: "code", header: "Code", render: (o) => <span className="font-mono font-bold">{o.code}</span> },
    { key: "label", header: "Offer", render: (o) => o.label },
    { key: "discount", header: "Discount", render: (o) => o.discountType === "PERCENT" ? `${o.discountValue}%` : formatCurrency(o.discountValue) },
    { key: "min", header: "Min Order", align: "right", render: (o) => <span className="tabular">{formatCurrency(o.minOrderValue)}</span> },
    { key: "usage", header: "Usage", align: "center", render: (o) => `${o.usedCount}${o.usageLimit ? `/${o.usageLimit}` : ""}` },
    { key: "status", header: "Status", render: (o) => <StatusPill label={o.status} tone={statusTone[o.status]} /> },
  ];

  return (
    <div className="flex flex-col gap-5 max-w-6xl">
      <SectionHeading title="Offers & Promotions" description="Rules enforced server-side at checkout, every time." action={<Button icon={<Plus size={16} />} onClick={openNew}>New Offer</Button>} />
      <DataTable columns={columns} rows={offers} loading={loading} rowKey={(o) => o.id} onRowClick={openEdit} />

      <Modal open={open} onClose={() => setOpen(false)} title={form.id ? "Edit Offer" : "New Offer"} size="lg" footer={<Button onClick={save}>{form.id ? "Save Changes" : "Create Offer"}</Button>}>
        <div className="grid sm:grid-cols-2 gap-4">
          <Input label="Code" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />
          <Input label="Label" value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} />
          <div className="sm:col-span-2">
            <Input label="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <Select label="Discount Type" value={form.discountType} onChange={(e) => setForm({ ...form, discountType: e.target.value as "PERCENT" | "FLAT" })} options={[{ value: "PERCENT", label: "Percentage" }, { value: "FLAT", label: "Flat Amount" }]} />
          <Input label={form.discountType === "PERCENT" ? "Discount (%)" : "Discount (₹)"} type="number" value={form.discountValue} onChange={(e) => setForm({ ...form, discountValue: Number(e.target.value) })} />
          <Input label="Min Order Value (₹)" type="number" value={form.minOrderValue} onChange={(e) => setForm({ ...form, minOrderValue: Number(e.target.value) })} />
          <Input label="Usage Limit (optional)" type="number" value={form.usageLimit ?? ""} onChange={(e) => setForm({ ...form, usageLimit: e.target.value ? Number(e.target.value) : undefined })} />
          <Input label="Valid From" type="date" value={form.validFrom} onChange={(e) => setForm({ ...form, validFrom: e.target.value })} />
          <Input label="Valid To" type="date" value={form.validTo} onChange={(e) => setForm({ ...form, validTo: e.target.value })} />
        </div>
        {error && <p className="text-sm text-error font-semibold mt-3">{error}</p>}
      </Modal>
    </div>
  );
}
