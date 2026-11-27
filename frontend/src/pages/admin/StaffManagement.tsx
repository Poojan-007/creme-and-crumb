import { useEffect, useState } from "react";
import { addStaff, getStaff, setStaffActive, updateStaffRole } from "../../services/staffService";
import type { StaffRole, StaffUser } from "../../types";
import { DataTable, type Column } from "../../design-system/DataTable";
import { SectionHeading, Select, Toggle } from "../../design-system/Form";
import { Modal } from "../../design-system/Modal";
import { Input } from "../../design-system/Input";
import { Button } from "../../design-system/Button";
import { StatusPill } from "../../design-system/StatusPill";
import { toast } from "../../store/toastStore";
import { formatRelativeTime } from "../../lib/utils";
import { Plus, ShieldCheck } from "lucide-react";

const roles: StaffRole[] = ["Receptionist", "Kitchen", "Admin", "Owner"];

export function StaffManagement() {
  const [staff, setStaff] = useState<StaffUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", role: "Receptionist" as StaffRole });
  const [error, setError] = useState("");

  useEffect(() => { getStaff().then((s) => { setStaff(s); setLoading(false); }); }, []);

  async function toggleActive(user: StaffUser) {
    const updated = await setStaffActive(user.id, !user.active);
    setStaff((s) => s.map((u) => u.id === user.id ? updated : u));
    toast({ variant: "success", title: `${user.name} ${updated.active ? "activated" : "deactivated"}` });
  }

  async function changeRole(user: StaffUser, role: StaffRole) {
    const updated = await updateStaffRole(user.id, role);
    setStaff((s) => s.map((u) => u.id === user.id ? updated : u));
    toast({ variant: "success", title: `${user.name}'s role updated to ${role}` });
  }

  async function createStaff() {
    setError("");
    try {
      const user = await addStaff(form);
      setStaff((s) => [...s, user]);
      toast({ variant: "success", title: `${user.name} added as ${user.role}` });
      setCreating(false);
      setForm({ name: "", email: "", role: "Receptionist" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't add staff member.");
    }
  }

  const columns: Column<StaffUser>[] = [
    { key: "name", header: "Name", render: (u) => <span className="font-bold">{u.name}</span> },
    { key: "email", header: "Email", render: (u) => u.email },
    { key: "role", header: "Role", render: (u) => <Select value={u.role} onChange={(e) => changeRole(u, e.target.value as StaffRole)} options={roles.map((r) => ({ value: r, label: r }))} className="py-1.5 text-sm" /> },
    { key: "status", header: "Status", render: (u) => <StatusPill label={u.active ? "Active" : "Disabled"} tone={u.active ? "success" : "neutral"} /> },
    { key: "login", header: "Last Login", render: (u) => u.lastLogin ? formatRelativeTime(u.lastLogin) : "Never" },
    { key: "toggle", header: "", render: (u) => <Toggle checked={u.active} onChange={() => toggleActive(u)} label="" /> },
  ];

  return (
    <div className="flex flex-col gap-5 max-w-5xl">
      <SectionHeading title="Staff & Role Management" description="Access is role-based; changes here are audited." action={<Button icon={<Plus size={16} />} onClick={() => setCreating(true)}>Add Staff</Button>} />
      <DataTable columns={columns} rows={staff} loading={loading} rowKey={(u) => u.id} />

      <div className="flex items-center gap-2 text-xs text-muted">
        <ShieldCheck size={14} /> Passwords and session tokens are never shown here — they're managed by the authentication backend.
      </div>

      <Modal open={creating} onClose={() => setCreating(false)} title="Add staff member" footer={<Button onClick={createStaff}>Add Staff</Button>}>
        <div className="flex flex-col gap-4">
          <Input label="Full name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} error={error} />
          <Input label="Work email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <Select label="Role" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as StaffRole })} options={roles.map((r) => ({ value: r, label: r }))} />
        </div>
      </Modal>
    </div>
  );
}
