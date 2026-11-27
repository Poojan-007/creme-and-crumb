import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "../../design-system/Button";
import { Input } from "../../design-system/Input";
import { useAuthStore } from "../../store/authStore";
import { useCartStore } from "../../store/cartStore";
import { Mascot } from "../../design-system/Illustrations";
import { Gift, History, User } from "lucide-react";

export function GuestOrLoginPage() {
  const navigate = useNavigate();
  const customer = useAuthStore((s) => s.customer);
  const setGuestName = useCartStore((s) => s.setGuestName);
  const [guestName, setLocalName] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    // Already authenticated earlier in the session — skip straight through.
    if (customer) navigate("/checkout/offers", { replace: true });
  }, [customer, navigate]);

  if (customer) return null;

  function continueAsGuest() {
    if (!guestName.trim()) { setError("Please enter your name for the order."); return; }
    setGuestName(guestName.trim());
    navigate("/checkout/offers");
  }

  return (
    <div className="max-w-md mx-auto px-4 py-10 flex flex-col gap-6">
      <div className="text-center">
        <Mascot size={56} className="mx-auto mb-3" />
        <h1 className="font-extrabold text-2xl text-espresso">Almost there</h1>
        <p className="text-muted text-sm mt-1">Checkout faster as a guest, or sign in to use rewards and save your history.</p>
      </div>

      <div className="rounded-xl2 border border-border bg-surface p-5 flex flex-col gap-3">
        <div className="flex items-center gap-2 font-bold text-espresso"><User size={16} /> Continue as Guest</div>
        <Input label="Your name (for the order)" value={guestName} onChange={(e) => { setLocalName(e.target.value); setError(""); }} error={error} />
        <Button onClick={continueAsGuest}>Continue as Guest</Button>
      </div>

      <div className="flex items-center gap-3">
        <span className="h-px flex-1 bg-border" /><span className="text-xs text-muted">or</span><span className="h-px flex-1 bg-border" />
      </div>

      <div className="rounded-xl2 border border-border bg-surface p-5 flex flex-col gap-3">
        <div className="flex items-center gap-2 font-bold text-espresso">Sign In</div>
        <ul className="text-sm text-muted flex flex-col gap-1.5">
          <li className="flex items-center gap-2"><Gift size={14} className="text-terracotta" /> Earn and redeem reward points</li>
          <li className="flex items-center gap-2"><History size={14} className="text-terracotta" /> Reorder from your past orders</li>
        </ul>
        <Button variant="secondary" onClick={() => navigate("/login", { state: { from: "/checkout/offers" } })}>Sign In</Button>
      </div>
    </div>
  );
}
