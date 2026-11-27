import type { StaffUser } from "../types";

/** Where each staff role lands after login, and where a signed-in staff
 * member gets bounced back to if they stray into another role's area. */
export const staffHomeRoute: Record<StaffUser["role"], string> = {
  Receptionist: "/staff/dashboard",
  Kitchen: "/kitchen",
  Admin: "/admin/dashboard",
  Owner: "/admin/dashboard",
};
