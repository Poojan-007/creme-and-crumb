import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "../lib/utils";
import { Loader2 } from "lucide-react";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "sage";
type Size = "sm" | "md" | "lg";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  icon?: ReactNode;
  fullWidth?: boolean;
}

const variantClasses: Record<Variant, string> = {
  primary: "bg-terracotta text-white hover:bg-terracotta-dark active:bg-terracotta-dark shadow-soft disabled:bg-terracotta/50",
  secondary: "bg-surface text-espresso border border-border hover:border-terracotta hover:text-terracotta disabled:opacity-50",
  ghost: "bg-transparent text-espresso hover:bg-black/5 disabled:opacity-40",
  danger: "bg-error text-white hover:bg-error/90 disabled:bg-error/50",
  sage: "bg-sage text-espresso hover:bg-sage/80 disabled:opacity-50",
};

const sizeClasses: Record<Size, string> = {
  sm: "text-sm px-3 py-1.5 gap-1.5",
  md: "text-[0.9375rem] px-4 py-2.5 gap-2",
  lg: "text-base px-6 py-3.5 gap-2",
};

export function Button({
  variant = "primary", size = "md", loading, icon, fullWidth, className, children, disabled, ...props
}: ButtonProps) {
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center font-semibold rounded-pill transition-colors duration-150 select-none",
        "disabled:cursor-not-allowed",
        variantClasses[variant],
        sizeClasses[size],
        fullWidth && "w-full",
        className
      )}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? <Loader2 className="animate-spin" size={size === "sm" ? 14 : 18} /> : icon}
      {children}
    </button>
  );
}

export function IconButton({
  icon, "aria-label": ariaLabel, variant = "secondary", size = "md", className, ...props
}: { icon: ReactNode; "aria-label": string; variant?: Variant; size?: Size } & ButtonHTMLAttributes<HTMLButtonElement>) {
  const dims = size === "sm" ? "h-8 w-8" : size === "lg" ? "h-12 w-12" : "h-10 w-10";
  return (
    <button
      aria-label={ariaLabel}
      className={cn(
        "inline-flex items-center justify-center rounded-full transition-colors duration-150",
        dims,
        variantClasses[variant],
        className
      )}
      {...props}
    >
      {icon}
    </button>
  );
}
