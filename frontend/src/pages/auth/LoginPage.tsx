import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Input } from "../../design-system/Input";
import { Button } from "../../design-system/Button";
import { loginCustomer, loginStaff } from "../../services/authService";
import { useAuthStore } from "../../store/authStore";
import { toast } from "../../store/toastStore";
import { staffHomeRoute } from "../../lib/staffRoutes";

export function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const setCustomer = useAuthStore((s) => s.setCustomer);
  const setStaff = useAuthStore((s) => s.setStaff);
  const navigate = useNavigate();
  const location = useLocation();
  // An explicit `from` (an interrupted checkout, a QR table flow, a guarded
  // staff/kitchen route, etc.) always wins and is honored for both login and
  // guest. With no interrupted flow, a successful customer login goes to
  // Home and a staff login goes to that role's own area; staying a guest
  // still lands on the marketing landing page.
  const explicitFrom = (location.state as { from?: string } | null)?.from;
  const from = explicitFrom ?? "/";

  // One form serves customers and staff alike — try the customer account
  // first (the common case for this page), then fall back to staff, so
  // nobody needs to know in advance which kind of account they have.
  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!email || !password) { setError("Please enter your email and password."); return; }
    setLoading(true);
    try {
      const customer = await loginCustomer(email, password);
      setCustomer(customer);
      toast({ variant: "success", title: `Welcome back, ${customer.name.split(" ")[0]}!` });
      navigate(explicitFrom ?? "/home", { replace: true });
      return;
    } catch {
      // not a customer account — fall through and try staff below
    }
    try {
      const user = await loginStaff(email, password);
      setStaff(user);
      toast({ variant: "success", title: `Signed in as ${user.name}` });
      navigate(explicitFrom ?? staffHomeRoute[user.role], { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-extrabold text-2xl text-espresso">Welcome back</h1>
        <p className="text-muted text-sm mt-1">Sign in to continue — one page for customers and café staff alike.</p>
      </div>
      <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
        <Input label="Email or phone" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" />
        <div>
          <Input label="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" error={error ?? undefined} />
          <Link to="/forgot-password" className="text-xs font-semibold text-terracotta-dark mt-1.5 inline-block">Forgot password?</Link>
        </div>
        <Button type="submit" fullWidth loading={loading}>Sign In</Button>
      </form>
      <div className="flex items-center gap-3">
        <span className="h-px flex-1 bg-border" /><span className="text-xs text-muted">or</span><span className="h-px flex-1 bg-border" />
      </div>
      <Button variant="secondary" fullWidth onClick={() => navigate(from, { replace: true })}>Continue as Guest</Button>
      <p className="text-sm text-center text-muted">
        New here? <Link to="/signup" className="font-bold text-terracotta-dark">Create an account</Link>
      </p>
    </div>
  );
}
