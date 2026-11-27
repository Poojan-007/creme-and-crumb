import type { StaffRole, StaffUser } from "../types";
import { staff } from "../mocks/staff";
import { simulateLatency } from "../lib/utils";

export async function getStaff(): Promise<StaffUser[]> {
  return simulateLatency([...staff]);
}

export async function setStaffActive(staffId: string, active: boolean): Promise<StaffUser> {
  const user = staff.find((s) => s.id === staffId);
  if (!user) throw new Error("Staff member not found.");
  user.active = active;
  return simulateLatency(user, { ms: 350 });
}

export async function updateStaffRole(staffId: string, role: StaffRole): Promise<StaffUser> {
  const user = staff.find((s) => s.id === staffId);
  if (!user) throw new Error("Staff member not found.");
  user.role = role;
  return simulateLatency(user, { ms: 350 });
}

export async function addStaff(input: { name: string; email: string; role: StaffRole }): Promise<StaffUser> {
  if (!input.name?.trim()) throw new Error("Please enter the staff member's name.");
  if (!/^\S+@\S+\.\S+$/.test(input.email?.trim() ?? "")) throw new Error("Please enter a valid work email.");
  if (staff.some((s) => s.email.toLowerCase() === input.email.toLowerCase())) throw new Error("A staff account with this email already exists.");
  const user: StaffUser = { id: `stf-${Date.now()}`, name: input.name, email: input.email, role: input.role, active: true };
  staff.push(user);
  return simulateLatency(user, { ms: 450 });
}
