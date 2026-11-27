import { Navigate, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuthStore } from "../store/authStore";
import { staffHomeRoute } from "../lib/staffRoutes";
import { LogOut } from "lucide-react";

export function KitchenLayout() {
  const staff = useAuthStore((s) => s.staff);
  const logout = useAuthStore((s) => s.logout);
  const navigate = useNavigate();
  const location = useLocation();

  // Same auth gate as StaffLayout — the kitchen board shows live order
  // details and must not be reachable from the public landing-page link.
  if (!staff) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }
  if (staff.role !== "Kitchen") {
    return <Navigate to={staffHomeRoute[staff.role]} replace />;
  }

  return (
    <div className="kitchen-theme min-h-screen bg-cream text-espresso">
      <header className="h-16 flex items-center justify-between px-6 border-b border-border bg-surface">
        <div className="flex items-center gap-3">
          <span className="text-2xl">🍳</span>
          <h1 className="font-extrabold text-xl tracking-tight">Kitchen Board</h1>
        </div>
        <div className="flex items-center gap-4">
          <span className="font-semibold">{staff?.name ?? "Kitchen Staff"}</span>
          <button
            onClick={() => { logout(); navigate("/login"); }}
            aria-label="Sign out"
            className="flex items-center gap-1.5 text-sm font-semibold hover:text-terracotta"
          >
            <LogOut size={16} /> Sign out
          </button>
        </div>
      </header>
      <main className="p-4 sm:p-6">
        <Outlet />
      </main>
    </div>
  );
}
