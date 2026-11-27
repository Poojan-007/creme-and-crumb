import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { verifyTableToken } from "../../services/tableService";
import type { TableRecord } from "../../types";
import { BrandMark } from "../../design-system/BrandMark";
import { Button } from "../../design-system/Button";
import { Skeleton } from "../../design-system/States";
import { ErrorCloudIllustration } from "../../design-system/Illustrations";
import { useCartStore } from "../../store/cartStore";
import { cafeInfo } from "../../mocks/cafe";

export function QRWelcomePage() {
  const { token } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [table, setTable] = useState<TableRecord | undefined>();
  const [invalidReason, setInvalidReason] = useState<string | null>(null);
  const setCartTable = useCartStore((s) => s.setTable);

  useEffect(() => {
    let active = true;
    (async () => {
      if (!token) { setInvalidReason("Missing table information."); setLoading(false); return; }
      const result = await verifyTableToken(token);
      if (!active) return;
      if (!result.valid) {
        setInvalidReason(result.reason ?? "This QR code could not be verified.");
      } else {
        setTable(result.table);
        setCartTable(result.table!.id, result.table!.label);
      }
      setLoading(false);
    })();
    return () => { active = false; };
  }, [token, setCartTable]);

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-cream px-6">
        <Skeleton className="h-24 w-24 rounded-full" />
        <Skeleton className="h-5 w-48" />
        <Skeleton className="h-4 w-64" />
      </div>
    );
  }

  if (invalidReason) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-cream px-6 text-center">
        <ErrorCloudIllustration size={120} />
        <h1 className="font-extrabold text-xl text-espresso">We couldn't verify this table</h1>
        <p className="text-muted max-w-sm">{invalidReason}</p>
        <Link to="/"><Button variant="secondary">Go to Crème & Crumb</Button></Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-5 bg-gradient-to-b from-butter/20 to-cream px-6 text-center">
      <BrandMark variant="full" heightClass="h-[min(10rem,24vh)]" className="shrink-0" />
      <div>
        <p className="font-bold text-terracotta-dark text-sm mb-1">{table?.label} · {cafeInfo.name}</p>
        <h1 className="display-heading text-3xl">Hungry already?</h1>
      </div>
      <p className="text-muted max-w-sm">
        No app, no waiting for a waiter. Just tell our café companion what you're craving and order straight to your table.
      </p>
      <Button size="lg" onClick={() => navigate(`/table/${token}/order`)}>Let's Find Something Delicious</Button>
      <p className="text-xs text-muted">
        Ordering as guest. <Link to="/login" state={{ from: `/table/${token}/order` }} className="font-semibold text-terracotta-dark">Sign in instead</Link>
      </p>
    </div>
  );
}
