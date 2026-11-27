import type { ReactNode } from "react";
import { cn } from "../lib/utils";
import { SkeletonRow } from "./States";
import { EmptyState } from "./States";

export interface Column<T> {
  key: string;
  header: string;
  render: (row: T) => ReactNode;
  align?: "left" | "right" | "center";
  className?: string;
}

export function DataTable<T>({
  columns, rows, loading, emptyTitle = "No records found", emptyDescription, rowKey, onRowClick,
}: {
  columns: Column<T>[];
  rows: T[];
  loading?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  rowKey: (row: T) => string;
  onRowClick?: (row: T) => void;
}) {
  return (
    <div className="overflow-x-auto rounded-xl2 border border-border bg-surface">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border bg-cream/50">
            {columns.map((c) => (
              <th key={c.key} className={cn("px-4 py-3 text-left text-xs font-bold uppercase tracking-wide text-muted whitespace-nowrap", c.align === "right" && "text-right", c.align === "center" && "text-center")}>
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {loading ? (
            Array.from({ length: 5 }).map((_, i) => (
              <tr key={i}><td colSpan={columns.length} className="px-4"><SkeletonRow cols={columns.length} /></td></tr>
            ))
          ) : rows.length === 0 ? (
            <tr><td colSpan={columns.length}><EmptyState title={emptyTitle} description={emptyDescription} /></td></tr>
          ) : (
            rows.map((row) => (
              <tr
                key={rowKey(row)}
                onClick={() => onRowClick?.(row)}
                className={cn("border-b border-border last:border-0 hover:bg-cream/40 transition-colors", onRowClick && "cursor-pointer")}
              >
                {columns.map((c) => (
                  <td key={c.key} className={cn("px-4 py-3 text-espresso whitespace-nowrap", c.align === "right" && "text-right", c.align === "center" && "text-center", c.className)}>
                    {c.render(row)}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
