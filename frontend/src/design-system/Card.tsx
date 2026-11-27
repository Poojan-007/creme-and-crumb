import type { HTMLAttributes } from "react";
import { cn } from "../lib/utils";

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("bg-surface border border-border rounded-xl2 shadow-soft", className)}
      {...props}
    />
  );
}

export function StatPill({ label, value, tone = "neutral" }: { label: string; value: string; tone?: "neutral" | "good" | "warn" | "bad" }) {
  const toneClass = {
    neutral: "text-espresso",
    good: "text-success",
    warn: "text-warning",
    bad: "text-error",
  }[tone];
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-xs text-muted font-medium">{label}</span>
      <span className={cn("text-xl font-extrabold tabular", toneClass)}>{value}</span>
    </div>
  );
}
