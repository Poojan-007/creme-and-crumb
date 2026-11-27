import { useState } from "react";
import { Link } from "react-router-dom";
import { Input } from "../../design-system/Input";
import { Button } from "../../design-system/Button";
import { requestPasswordReset } from "../../services/authService";
import { SuccessState } from "../../design-system/States";
import { ArrowLeft } from "lucide-react";

export function ForgotPasswordPage() {
  const [value, setValue] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!value.trim()) return;
    setLoading(true);
    await requestPasswordReset(value);
    setLoading(false);
    setSent(true);
    setCooldown(30);
    const interval = setInterval(() => {
      setCooldown((c) => {
        if (c <= 1) { clearInterval(interval); return 0; }
        return c - 1;
      });
    }, 1000);
  }

  if (sent) {
    return (
      <SuccessState
        title="Check your email or phone"
        description="If an account matches what you entered, we've sent instructions to reset your password."
        action={
          <div className="flex flex-col gap-2 items-center">
            <Button variant="secondary" disabled={cooldown > 0} onClick={onSubmit}>
              {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend instructions"}
            </Button>
            <Link to="/login" className="text-sm font-bold text-terracotta-dark mt-2">Back to Sign In</Link>
          </div>
        }
      />
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <Link to="/login" className="flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-espresso w-fit">
        <ArrowLeft size={16} /> Back to Sign In
      </Link>
      <div>
        <h1 className="font-extrabold text-2xl text-espresso">Forgot your password?</h1>
        <p className="text-muted text-sm mt-1">Enter your email or phone and we'll send you reset instructions.</p>
      </div>
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <Input label="Email or phone" value={value} onChange={(e) => setValue(e.target.value)} autoComplete="username" />
        <Button type="submit" fullWidth loading={loading}>Send Reset Instructions</Button>
      </form>
    </div>
  );
}
