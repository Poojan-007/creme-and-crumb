import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Input } from "../../design-system/Input";
import { Button } from "../../design-system/Button";
import { signupCustomer } from "../../services/authService";
import { useAuthStore } from "../../store/authStore";
import { toast } from "../../store/toastStore";
import { Mascot } from "../../design-system/Illustrations";

export function SignupPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const setCustomer = useAuthStore((s) => s.setCustomer);
  const navigate = useNavigate();

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!name.trim()) nextErrors.name = "Please enter your name.";
    if (!/^\S+@\S+\.\S+$/.test(email)) nextErrors.email = "Enter a valid email address.";
    if (phone.replace(/\D/g, "").length < 7) nextErrors.phone = "Enter a valid phone number.";
    if (password.length < 8) nextErrors.password = "Password must be at least 8 characters.";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setLoading(true);
    try {
      const customer = await signupCustomer({ name, email, phone, password });
      setCustomer(customer);
      toast({ variant: "success", title: "Account created!", description: "Welcome to Crème & Crumb." });
      navigate("/discover");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Something went wrong.";
      setErrors({ [message.toLowerCase().includes("phone") ? "phone" : "email"]: message });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-3">
        <Mascot size={40} />
        <div>
          <h1 className="font-extrabold text-2xl text-espresso">Join us</h1>
          <p className="text-muted text-sm">A few details and you're in.</p>
        </div>
      </div>
      <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
        <Input label="Full name" value={name} onChange={(e) => setName(e.target.value)} error={errors.name} autoComplete="name" />
        <Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} error={errors.email} autoComplete="email" />
        <Input label="Mobile number" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} error={errors.phone} autoComplete="tel" placeholder="+91 98765 43210" />
        <Input label="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} error={errors.password} hint="At least 8 characters." autoComplete="new-password" />
        <p className="text-xs text-muted">
          By continuing you agree to our <a href="#" className="underline">Terms</a> and <a href="#" className="underline">Privacy Policy</a>.
        </p>
        <Button type="submit" fullWidth loading={loading}>Create Account</Button>
      </form>
      <p className="text-sm text-center text-muted">
        Already have an account? <Link to="/login" className="font-bold text-terracotta-dark">Sign in</Link>
      </p>
    </div>
  );
}
