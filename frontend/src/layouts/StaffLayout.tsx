import { Navigate, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuthStore } from "../store/authStore";
import { BrandMark } from "../design-system/BrandMark";
import { cn } from "../lib/utils";
import { staffHomeRoute } from "../lib/staffRoutes";
import {
  LayoutDashboard, ClipboardList, Grid3x3, Wallet, Users, UtensilsCrossed, QrCode, Percent,
  Gift, BarChart3, ShieldCheck, Star, Boxes, Settings, Sparkles, LogOut,
} from "lucide-react";

const receptionistNav = [
  { to: "/staff/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/staff/orders", label: "Orders", icon: ClipboardList },
  { to: "/staff/tables", label: "Tables", icon: Grid3x3 },
  { to: "/staff/payments", label: "Payments & Bills", icon: Wallet },
  { to: "/staff/customers", label: "Customers", icon: Users },
];

const adminNav = [
  { to: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/admin/orders", label: "Orders", icon: ClipboardList },
  { to: "/admin/catalog", label: "Dish Catalog", icon: UtensilsCrossed },
  { to: "/admin/tables", label: "Tables & QR", icon: QrCode },
  { to: "/admin/offers", label: "Offers & Promotions", icon: Percent },
  { to: "/admin/rewards", label: "Rewards", icon: Gift },
  { to: "/admin/crm", label: "CRM & Insights", icon: Users },
  { to: "/admin/transactions", label: "Payment Admin", icon: Wallet },
  { to: "/admin/reviews", label: "Reviews", icon: Star },
  { to: "/admin/analytics", label: "Analytics & AI", icon: BarChart3 },
  { to: "/admin/staff", label: "Staff & Roles", icon: ShieldCheck },
  { to: "/admin/assistant", label: "AI Assistant", icon: Sparkles },
  { to: "/admin/inventory", label: "Inventory", icon: Boxes },
  { to: "/admin/settings", label: "Settings", icon: Settings },
];

const areaRoles: Record<"receptionist" | "admin", string[]> = {
  receptionist: ["Receptionist"],
  admin: ["Admin", "Owner"],
};

export function StaffLayout({ area }: { area: "receptionist" | "admin" }) {
  const staff = useAuthStore((s) => s.staff);
  const logout = useAuthStore((s) => s.logout);
  const navigate = useNavigate();
  const location = useLocation();
  const nav = area === "admin" ? adminNav : receptionistNav;

  // Gate the whole area behind staff auth — these screens hold operational
  // and customer data that the public landing-page link must never expose.
  if (!staff) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }
  if (!areaRoles[area].includes(staff.role)) {
    return <Navigate to={staffHomeRoute[staff.role]} replace />;
  }

  return (
    <div className="min-h-screen flex bg-cream">
      <aside className="hidden md:flex w-60 shrink-0 flex-col border-r border-border bg-surface">
        <div className="flex items-center gap-2 px-5 h-16 border-b border-border">
          <BrandMark heightClass="h-9" withWordmark wordmarkClassName="text-lg" />
        </div>
        <nav className="flex-1 overflow-y-auto py-3 px-2 flex flex-col gap-0.5">
          {nav.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                cn("flex items-center gap-2.5 rounded-card px-3 py-2.5 text-sm font-semibold transition-colors",
                  isActive ? "bg-terracotta/10 text-terracotta-dark" : "text-espresso hover:bg-cream")
              }
            >
              <Icon size={17} /> {label}
            </NavLink>
          ))}
        </nav>
        <div className="p-3 border-t border-border">
          <button
            onClick={() => { logout(); navigate("/login"); }}
            className="flex items-center gap-2.5 rounded-card px-3 py-2.5 text-sm font-semibold text-muted hover:bg-cream hover:text-error w-full"
          >
            <LogOut size={17} /> Sign out
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <StaffTopBar staffName={staff?.name} role={staff?.role} nav={nav} />
        <main className="flex-1 p-4 sm:p-6 min-w-0">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

function StaffTopBar({ staffName, role, nav }: { staffName?: string; role?: string; nav: { to: string; label: string }[] }) {
  return (
    <header className="h-16 border-b border-border bg-surface/80 backdrop-blur flex items-center justify-between px-4 sm:px-6 sticky top-0 z-20">
      <details className="md:hidden relative">
        <summary className="list-none cursor-pointer font-bold text-espresso">☰ Menu</summary>
        <div className="absolute left-0 top-8 bg-surface border border-border rounded-xl2 shadow-pop p-2 w-56 z-30">
          {nav.map((n) => (
            <NavLink key={n.to} to={n.to} className="block px-3 py-2 text-sm font-semibold text-espresso rounded-card hover:bg-cream">
              {n.label}
            </NavLink>
          ))}
        </div>
      </details>
      <span className="hidden md:block" />
      <div className="flex items-center gap-2.5">
        <div className="text-right hidden sm:block">
          <p className="text-sm font-bold text-espresso leading-tight">{staffName ?? "Staff"}</p>
          <p className="text-xs text-muted leading-tight">{role ?? ""}</p>
        </div>
        <div className="h-9 w-9 rounded-full bg-butter flex items-center justify-center font-bold text-espresso">
          {(staffName ?? "S")[0]}
        </div>
      </div>
    </header>
  );
}
