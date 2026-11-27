import { type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes, useId } from "react";
import { cn } from "../lib/utils";
import { Button } from "./Button";

export function Select({ label, options, className, ...props }: { label?: string; options: { value: string; label: string }[] } & SelectHTMLAttributes<HTMLSelectElement>) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      {label && <label htmlFor={id} className="text-[0.8125rem] font-semibold text-espresso">{label}</label>}
      <select
        id={id}
        className={cn("rounded-card border border-border bg-surface px-4 py-2.5 text-[0.9375rem] text-espresso focus:outline-none focus:border-terracotta", className)}
        {...props}
      >
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  );
}

export function Textarea({ label, hint, maxLength, className, ...props }: { label?: string; hint?: string } & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId();
  const length = typeof props.value === "string" ? props.value.length : 0;
  return (
    <div className="flex flex-col gap-1.5">
      {label && <label htmlFor={id} className="text-[0.8125rem] font-semibold text-espresso">{label}</label>}
      <textarea
        id={id}
        maxLength={maxLength}
        className={cn("rounded-card border border-border bg-surface px-4 py-2.5 text-[0.9375rem] text-espresso resize-none focus:outline-none focus:border-terracotta", className)}
        {...props}
      />
      <div className="flex justify-between text-xs text-muted">
        <span>{hint}</span>
        {maxLength && <span>{length}/{maxLength}</span>}
      </div>
    </div>
  );
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label className="flex items-center justify-between gap-3 cursor-pointer select-none">
      <span className="text-sm font-semibold text-espresso">{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={cn("relative h-6 w-11 rounded-pill transition-colors", checked ? "bg-terracotta" : "bg-border")}
      >
        <span className={cn("absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow-soft transition-transform", checked && "translate-x-5")} />
      </button>
    </label>
  );
}

export function SectionHeading({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 mb-4 flex-wrap">
      <div>
        <h2 className="font-extrabold text-xl text-espresso">{title}</h2>
        {description && <p className="text-sm text-muted mt-0.5">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function UnsavedChangesBar({ onDiscard, onSave, saving }: { onDiscard: () => void; onSave: () => void; saving?: boolean }) {
  return (
    <div className="sticky bottom-4 flex items-center justify-between gap-4 bg-espresso text-cream rounded-xl2 shadow-pop px-5 py-3.5 animate-fade-up">
      <span className="text-sm font-semibold">You have unsaved changes</span>
      <div className="flex gap-2">
        <button onClick={onDiscard} className="text-sm font-semibold text-cream/70 hover:text-cream px-3 py-1.5">Discard</button>
        <Button size="sm" onClick={onSave} loading={saving}>Save changes</Button>
      </div>
    </div>
  );
}
