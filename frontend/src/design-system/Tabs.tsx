import { cn } from "../lib/utils";

export function Tabs<T extends string>({ tabs, active, onChange }: { tabs: { value: T; label: string; count?: number }[]; active: T; onChange: (v: T) => void }) {
  return (
    <div role="tablist" className="flex gap-1 border-b border-border overflow-x-auto no-scrollbar">
      {tabs.map((t) => (
        <button
          key={t.value}
          role="tab"
          aria-selected={active === t.value}
          onClick={() => onChange(t.value)}
          className={cn(
            "px-4 py-2.5 text-sm font-bold whitespace-nowrap border-b-2 -mb-px transition-colors",
            active === t.value ? "border-terracotta text-terracotta-dark" : "border-transparent text-muted hover:text-espresso"
          )}
        >
          {t.label}
          {t.count != null && <span className="ml-1.5 text-xs opacity-70">({t.count})</span>}
        </button>
      ))}
    </div>
  );
}

export function FilterPills<T extends string>({ options, active, onChange }: { options: readonly { value: T; label: string }[]; active: T; onChange: (v: T) => void }) {
  return (
    <div className="flex gap-2 flex-wrap">
      {options.map((o) => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          aria-pressed={active === o.value}
          className={cn(
            "rounded-pill px-3.5 py-1.5 text-sm font-semibold border transition-colors",
            active === o.value ? "bg-espresso text-cream border-espresso" : "bg-surface text-espresso border-border hover:border-espresso/40"
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
