import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { BrandMark } from "../design-system/BrandMark";
import { cafeInfo } from "../mocks/cafe";
import { useCartStore } from "../store/cartStore";
import { useAuthStore } from "../store/authStore";
import { ShoppingBag } from "lucide-react";
import { cn } from "../lib/utils";

export function PublicLayout() {
  const count = useCartStore((s) => s.count());
  const customer = useAuthStore((s) => s.customer);
  const logout = useAuthStore((s) => s.logout);
  const navigate = useNavigate();
  return (
    <div className="min-h-screen flex flex-col bg-cream">
      <header className="sticky top-0 z-30 bg-cream/90 backdrop-blur border-b border-border">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <BrandMark heightClass="h-11" withWordmark />
          </Link>
          <nav className="hidden md:flex items-center gap-6 text-sm font-semibold text-espresso">
            <NavLink to="/discover" className={({ isActive }) => cn("hover:text-terracotta-dark", isActive && "text-terracotta-dark")}>Find My Food</NavLink>
            <NavLink to="/orders" className={({ isActive }) => cn("hover:text-terracotta-dark", isActive && "text-terracotta-dark")}>My Orders</NavLink>
            <NavLink to="/rewards" className={({ isActive }) => cn("hover:text-terracotta-dark", isActive && "text-terracotta-dark")}>Rewards</NavLink>
          </nav>
          <div className="flex items-center gap-3">
            <Link to="/cart" className="relative" aria-label="View cart">
              <ShoppingBag size={22} className="text-espresso" />
              {count > 0 && (
                <span className="absolute -top-2 -right-2 bg-terracotta text-white text-[0.625rem] font-bold rounded-full h-4 w-4 flex items-center justify-center">
                  {count}
                </span>
              )}
            </Link>
            {customer ? (
              <div className="hidden sm:flex items-center gap-2">
                <Link to="/profile" className="flex items-center gap-2 hover:opacity-80">
                  <div className="h-8 w-8 rounded-full bg-butter flex items-center justify-center font-bold text-espresso text-sm">
                    {customer.name[0]}
                  </div>
                  <span className="text-sm font-bold text-espresso">{customer.name.split(" ")[0]}</span>
                </Link>
                <button
                  onClick={() => { logout(); navigate("/"); }}
                  className="text-xs font-semibold text-muted hover:text-error"
                >
                  Sign out
                </button>
              </div>
            ) : (
              <Link to="/login" className="hidden sm:inline text-sm font-bold text-espresso hover:text-terracotta-dark">Sign In</Link>
            )}
          </div>
        </div>
      </header>
      <main className="flex-1">
        <Outlet />
      </main>
      <footer className="border-t border-border bg-surface mt-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 sm:grid-cols-3 gap-8 text-sm">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <BrandMark heightClass="h-10" withWordmark wordmarkClassName="text-lg" />
            </div>
            <p className="text-muted">{cafeInfo.tagline}</p>
          </div>
          <div>
            <h4 className="font-bold text-espresso mb-2">Visit us</h4>
            <p className="text-muted">{cafeInfo.address}</p>
            <p className="text-muted">{cafeInfo.hours}</p>
            <p className="text-muted">{cafeInfo.phone}</p>
          </div>
          <div>
            <h4 className="font-bold text-espresso mb-2">Quick links</h4>
            <div className="flex flex-col gap-1.5">
              <Link to="/discover" className="text-muted hover:text-terracotta-dark">Find My Food</Link>
              <Link to="/orders" className="text-muted hover:text-terracotta-dark">My Orders</Link>
              <Link to="/rewards" className="text-muted hover:text-terracotta-dark">Rewards</Link>
              {customer ? (
                <Link to="/profile" className="text-muted hover:text-terracotta-dark">My Profile</Link>
              ) : (
                <Link to="/login" className="text-muted hover:text-terracotta-dark">Sign In</Link>
              )}
            </div>
          </div>
        </div>
        <div className="text-center text-xs text-muted/70 pb-6">© 2026 {cafeInfo.name}. All rights reserved.</div>
      </footer>
    </div>
  );
}
