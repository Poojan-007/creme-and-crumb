import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { cn } from "../lib/utils";
import { Check } from "lucide-react";

export function Chip({
  label, selected, onClick, icon, disabled,
}: { label: string; selected?: boolean; onClick?: () => void; icon?: ReactNode; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={selected}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-pill border px-4 py-2 text-sm font-semibold transition-colors duration-150",
        "disabled:opacity-40 disabled:cursor-not-allowed",
        selected
          ? "bg-butter border-butter text-espresso"
          : "bg-surface border-border text-espresso hover:border-terracotta"
      )}
    >
      {icon}
      {label}
      {selected && <Check size={14} />}
    </button>
  );
}

/** Quick-reply chips rendered inline under an AI message — tapping one sends it as the next user turn. */
export function QuickReplyChip({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-pill border border-terracotta/40 bg-terracotta/5 px-3.5 py-1.5 text-sm font-semibold text-terracotta-dark hover:bg-terracotta/10 transition-colors"
    >
      {label}
    </button>
  );
}

export function BudgetChip({ amount, selected, onClick }: { amount: string; selected?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={cn(
        "flex-1 min-w-[72px] rounded-xl2 border py-3 text-center font-bold transition-all duration-150",
        selected ? "bg-terracotta text-white border-terracotta scale-[1.03] shadow-soft" : "bg-surface border-border text-espresso hover:border-terracotta"
      )}
    >
      {amount}
    </button>
  );
}

function budgetTierIcon(amount: string): string {
  const n = parseInt(amount.replace(/[^\d]/g, ""), 10) || 0;
  if (n < 150) return "☕";
  if (n < 300) return "🥪";
  if (n < 450) return "🍕";
  return "🎉";
}

/** A tappable budget tile with real depth — a food icon, a tilt on hover, and
 * a spring pop on tap — standing in for a plain pill so the very first
 * question in the conversation doesn't read as a bare chatbot menu. */
export function BudgetTile({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      style={{ transformPerspective: 600 }}
      whileHover={{ rotateX: -6, rotateY: 6, y: -2 }}
      whileTap={{ scale: 0.95 }}
      transition={{ type: "spring", stiffness: 350, damping: 18 }}
      className="flex flex-col items-center gap-1 rounded-xl2 border border-border bg-gradient-to-b from-surface to-cream py-4 px-3 shadow-soft hover:border-terracotta hover:shadow-pop"
    >
      <span className="text-2xl">{budgetTierIcon(label)}</span>
      <span className="font-extrabold text-espresso tabular">{label}</span>
    </motion.button>
  );
}
