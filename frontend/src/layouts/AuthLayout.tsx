import { Link, Outlet } from "react-router-dom";
import { BrandMark } from "../design-system/BrandMark";
import { SparkleDoodle } from "../design-system/Illustrations";

export function AuthLayout() {
  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-cream">
      <div className="hidden lg:flex flex-col items-center justify-center bg-gradient-to-br from-butter/30 via-cream to-strawberry/20 p-8 relative overflow-hidden">
        <SparkleDoodle className="absolute top-16 left-[18%]" />
        <SparkleDoodle className="absolute bottom-20 right-[20%]" color="#EFA9A0" />
        {/* Clamped to viewport height, not a fixed px size — a short/zoomed
            browser window must never clip the wordmark out of the full logo. */}
        <BrandMark variant="full" heightClass="h-[min(14rem,28vh)]" className="drop-shadow-sm shrink-0" />
        <h2 className="display-heading text-3xl mt-6 text-center max-w-sm">Good food finds you faster here.</h2>
        <p className="text-muted text-center max-w-xs mt-3">Sign in to track orders, earn rewards and let the AI remember what you love.</p>
      </div>
      <div className="flex flex-col items-center justify-center p-6 sm:p-12">
        <Link to="/" className="mb-8">
          <BrandMark heightClass="h-12" withWordmark />
        </Link>
        <div className="w-full max-w-sm">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
