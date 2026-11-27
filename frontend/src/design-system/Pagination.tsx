import { ChevronLeft, ChevronRight } from "lucide-react";
import { IconButton } from "./Button";

export function Pagination({ page, totalPages, onChange }: { page: number; totalPages: number; onChange: (p: number) => void }) {
  if (totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-between gap-3 pt-2">
      <span className="text-sm text-muted">Page {page} of {totalPages}</span>
      <div className="flex gap-2">
        <IconButton icon={<ChevronLeft size={16} />} aria-label="Previous page" disabled={page <= 1} onClick={() => onChange(page - 1)} />
        <IconButton icon={<ChevronRight size={16} />} aria-label="Next page" disabled={page >= totalPages} onClick={() => onChange(page + 1)} />
      </div>
    </div>
  );
}

const PRESETS = ["Today", "Last 7 days", "Last 30 days", "This month"] as const;
export type DatePreset = typeof PRESETS[number];

export function DateRangeFilter({ value, onChange }: { value: DatePreset; onChange: (v: DatePreset) => void }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value as DatePreset)}
      aria-label="Date range"
      className="rounded-pill border border-border bg-surface px-3.5 py-2 text-sm font-semibold text-espresso focus:outline-none focus:border-terracotta"
    >
      {PRESETS.map((p) => <option key={p} value={p}>{p}</option>)}
    </select>
  );
}
