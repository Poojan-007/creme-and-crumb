import { Link, Outlet } from "react-router-dom";
import { BrandMark } from "../design-system/BrandMark";

/** Minimal shell for the ordering/checkout funnel (customize → cart →
 * checkout → payment → confirmation) — no marketing nav or long footer to
 * compete with a sticky bottom action bar; just enough brand presence to
 * stay oriented, and a way back to browsing. */
export function FocusedLayout() {
  return (
    <div className="min-h-screen flex flex-col bg-cream">
      <header className="sticky top-0 z-30 bg-cream/90 backdrop-blur border-b border-border">
        <div className="max-w-2xl mx-auto px-4 h-14 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <BrandMark heightClass="h-9" withWordmark wordmarkClassName="text-lg" />
          </Link>
          <Link to="/discover" className="text-xs font-bold text-terracotta-dark">Keep Browsing</Link>
        </div>
      </header>
      <main className="flex-1 flex flex-col">
        <Outlet />
      </main>
    </div>
  );
}
