import { cn } from "../lib/utils";
import type { OrderStatus, PaymentStatus } from "../types";

type Tone = "success" | "warning" | "error" | "info" | "neutral";

const toneClasses: Record<Tone, string> = {
  success: "bg-success/10 text-success",
  warning: "bg-warning/10 text-warning",
  error: "bg-error/10 text-error",
  info: "bg-terracotta/10 text-terracotta-dark",
  neutral: "bg-border/60 text-muted",
};

export function StatusPill({ label, tone = "neutral", className }: { label: string; tone?: Tone; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-pill px-2.5 py-1 text-xs font-bold uppercase tracking-wide", toneClasses[tone], className)}>
      <span className={cn("h-1.5 w-1.5 rounded-full", {
        success: "bg-success", warning: "bg-warning", error: "bg-error", info: "bg-terracotta", neutral: "bg-muted",
      }[tone])} />
      {label}
    </span>
  );
}

const orderStatusTone: Record<OrderStatus, Tone> = {
  NEW: "info", PREPARING: "warning", READY: "success", COMPLETED: "neutral", CANCELLED: "error",
};
export function OrderStatusPill({ status }: { status: OrderStatus }) {
  return <StatusPill label={status} tone={orderStatusTone[status]} />;
}

const paymentStatusTone: Record<PaymentStatus, Tone> = {
  UNPAID: "neutral", PENDING: "warning", PAID: "success", FAILED: "error", REFUNDED: "info",
};
export function PaymentStatusPill({ status }: { status: PaymentStatus }) {
  return <StatusPill label={status} tone={paymentStatusTone[status]} />;
}
