import type { DietaryLabel, NutritionInfo } from "../types";
import { cn } from "../lib/utils";
import { Leaf, ShieldAlert, Sparkle } from "lucide-react";

export function DietaryBadge({ label }: { label: DietaryLabel }) {
  const sageLabels: DietaryLabel[] = ["Vegetarian", "Vegan", "Gluten-Free"];
  const isSage = sageLabels.includes(label);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-pill px-2.5 py-1 text-xs font-bold",
        isSage ? "bg-sage/25 text-espresso" : "bg-strawberry/25 text-espresso"
      )}
    >
      {isSage ? <Leaf size={12} /> : <ShieldAlert size={12} />}
      {label}
    </span>
  );
}

export function NutritionPanel({ nutrition }: { nutrition: NutritionInfo }) {
  return (
    <div className="rounded-xl2 border border-border bg-cream/60 p-4">
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm font-bold text-espresso">Nutrition</span>
        <span
          className={cn(
            "text-[0.6875rem] font-bold uppercase tracking-wide rounded-pill px-2 py-0.5",
            nutrition.source === "verified" ? "bg-success/10 text-success" : "bg-warning/10 text-warning"
          )}
          title={nutrition.source === "verified" ? "Lab/supplier verified" : "Estimated from ingredient & portion data"}
        >
          {nutrition.source === "verified" ? "Verified" : "Estimated"}
        </span>
      </div>
      <div className="grid grid-cols-4 gap-2 text-center">
        {[
          ["Calories", `${nutrition.calories}`],
          ["Protein", `${nutrition.proteinG}g`],
          ["Carbs", `${nutrition.carbsG}g`],
          ["Fat", `${nutrition.fatG}g`],
        ].map(([label, value]) => (
          <div key={label}>
            <div className="text-base font-extrabold text-espresso tabular">{value}</div>
            <div className="text-[0.6875rem] text-muted">{label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AiMatchExplanation({ text }: { text: string }) {
  return (
    <div className="flex items-start gap-2 rounded-xl2 bg-butter/25 border border-butter/50 p-3">
      <Sparkle size={16} className="text-terracotta mt-0.5 shrink-0" />
      <p className="text-sm text-espresso">{text}</p>
    </div>
  );
}
