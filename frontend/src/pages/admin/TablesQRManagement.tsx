import { useEffect, useState } from "react";
import { addTable, getTables, regenerateQrToken, setQrEnabled } from "../../services/tableService";
import { branches } from "../../mocks/cafe";
import type { TableRecord } from "../../types";
import { DataTable, type Column } from "../../design-system/DataTable";
import { SectionHeading, Select, Toggle } from "../../design-system/Form";
import { Button } from "../../design-system/Button";
import { Modal, ConfirmDialog } from "../../design-system/Modal";
import { Input } from "../../design-system/Input";
import { QrPreview } from "../../design-system/QrPreview";
import { toast } from "../../store/toastStore";
import { Download, Plus } from "lucide-react";

export function TablesQRManagement() {
  const [tables, setTables] = useState<TableRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [regenTarget, setRegenTarget] = useState<TableRecord | null>(null);
  const [form, setForm] = useState({ label: "", branch: branches[0].id, seats: 4 });
  const [error, setError] = useState("");

  useEffect(() => { getTables().then((t) => { setTables(t); setLoading(false); }); }, []);

  async function toggleQr(table: TableRecord) {
    const updated = await setQrEnabled(table.id, !table.qrEnabled);
    setTables((ts) => ts.map((t) => t.id === table.id ? updated : t));
    toast({ variant: "success", title: `QR ${updated.qrEnabled ? "enabled" : "disabled"} for ${table.label}` });
  }

  async function doRegenerate() {
    if (!regenTarget) return;
    const updated = await regenerateQrToken(regenTarget.id);
    setTables((ts) => ts.map((t) => t.id === regenTarget.id ? updated : t));
    toast({ variant: "success", title: "QR regenerated", description: "The old QR code for this table no longer works." });
    setRegenTarget(null);
  }

  async function createTable() {
    setError("");
    if (!form.label.trim()) { setError("Please enter a table name."); return; }
    try {
      const t = await addTable(form);
      setTables((ts) => [...ts, t]);
      toast({ variant: "success", title: `${t.label} added` });
      setCreating(false);
      setForm({ label: "", branch: branches[0].id, seats: 4 });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't create table.");
    }
  }

  const columns: Column<TableRecord>[] = [
    { key: "label", header: "Table", render: (t) => <span className="font-bold">{t.label}</span> },
    { key: "branch", header: "Branch", render: (t) => branches.find((b) => b.id === t.branch)?.name ?? t.branch },
    { key: "seats", header: "Seats", align: "center", render: (t) => t.seats },
    { key: "status", header: "Status", render: (t) => t.status },
    { key: "qr", header: "QR", render: (t) => <QrPreview token={t.qrToken} size={56} /> },
    { key: "toggle", header: "QR Enabled", render: (t) => <Toggle checked={t.qrEnabled} onChange={() => toggleQr(t)} label="" /> },
    {
      key: "actions", header: "Actions", render: (t) => (
        <div className="flex gap-2">
          <Button size="sm" variant="secondary" onClick={() => setRegenTarget(t)}>Regenerate</Button>
          <a href={`#qr-${t.id}`} onClick={(e) => { e.preventDefault(); toast({ variant: "info", title: "Downloaded (demo)", description: `${t.label} QR saved as image.` }); }}>
            <Button size="sm" variant="ghost" icon={<Download size={14} />}>Download</Button>
          </a>
        </div>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-5 max-w-6xl">
      <SectionHeading
        title="Tables & QR Management"
        description="Every QR code resolves to a verified table record — nothing arbitrary."
        action={<Button icon={<Plus size={16} />} onClick={() => setCreating(true)}>Add Table</Button>}
      />
      <DataTable columns={columns} rows={tables} loading={loading} rowKey={(t) => t.id} />

      <Modal open={creating} onClose={() => setCreating(false)} title="Add a new table" footer={<Button onClick={createTable}>Create Table</Button>}>
        <div className="flex flex-col gap-4">
          <Input label="Table name" value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} error={error} placeholder="e.g. Table 11" />
          <Select label="Branch" value={form.branch} onChange={(e) => setForm({ ...form, branch: e.target.value })} options={branches.map((b) => ({ value: b.id, label: b.name }))} />
          <Input label="Seats" type="number" min={1} value={form.seats} onChange={(e) => setForm({ ...form, seats: Number(e.target.value) })} />
        </div>
      </Modal>

      <ConfirmDialog
        open={!!regenTarget}
        onClose={() => setRegenTarget(null)}
        onConfirm={doRegenerate}
        title={`Regenerate QR for ${regenTarget?.label}?`}
        description="The previous QR code (printed or displayed) will stop working immediately. Make sure a replacement is printed before confirming."
        confirmLabel="Regenerate"
        danger
      />
    </div>
  );
}
